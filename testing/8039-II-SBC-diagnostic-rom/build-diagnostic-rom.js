#!/usr/bin/env node
/*
 * Builds the first-test M27C128 image for the 8039-II SBC.
 *
 * This deliberately small emitter covers the fixed MCS-48 opcodes used by
 * the diagnostic and keeps every emitted byte visible in this source. It has
 * no external assembler or package dependency.
 */

const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const OUT = path.dirname(__filename);
const BANK_SIZE = 0x1000;
const IMAGE_SIZE = 0x4000;

class Emitter {
  constructor() {
    this.bytes = new Uint8Array(BANK_SIZE).fill(0x00); // NOP fill
    this.pc = 0;
    this.labels = new Map();
    this.fixups = [];
  }

  org(address) {
    if (address < this.pc || address >= BANK_SIZE) throw new Error(`bad org ${address.toString(16)}`);
    this.pc = address;
  }

  label(name) {
    if (this.labels.has(name)) throw new Error(`duplicate label ${name}`);
    this.labels.set(name, this.pc);
  }

  emit(...values) {
    for (const value of values) {
      if (this.pc >= BANK_SIZE || value < 0 || value > 0xff) throw new Error(`bad byte at ${this.pc.toString(16)}`);
      this.bytes[this.pc++] = value;
    }
  }

  imm(opcode, value) { this.emit(opcode, value); }
  simple(opcode) { this.emit(opcode); }

  short(opcode, label) {
    const instruction = this.pc;
    this.emit(opcode, 0);
    this.fixups.push({ kind: "short", at: instruction + 1, source: instruction, label });
  }

  long(opcodeBase, label) {
    const instruction = this.pc;
    this.emit(opcodeBase, 0);
    this.fixups.push({ kind: "long", at: instruction, label });
  }

  selfDjnz(register) {
    const instruction = this.pc;
    this.emit(0xe8 + register, instruction & 0xff);
  }

  text(value) {
    for (const char of value) this.emit(char.charCodeAt(0));
    this.emit(0);
  }

  resolve() {
    for (const fixup of this.fixups) {
      const target = this.labels.get(fixup.label);
      if (target === undefined) throw new Error(`unknown label ${fixup.label}`);
      if (fixup.kind === "short") {
        if ((fixup.source & 0xff00) !== (target & 0xff00)) {
          throw new Error(`short branch ${fixup.label} crosses page`);
        }
        this.bytes[fixup.at] = target & 0xff;
      } else {
        if (target >= 0x800) throw new Error(`11-bit call/jump target too high: ${fixup.label}`);
        this.bytes[fixup.at] = (this.bytes[fixup.at] & 0x1f) | ((target >> 8) << 5);
        this.bytes[fixup.at + 1] = target & 0xff;
      }
    }
    return this.bytes;
  }
}

function buildBank(bank) {
  const a = new Emitter();

  // Reset, external interrupt, and timer-overflow vectors.
  a.long(0x04, "entry");
  a.org(0x03); a.simple(0x93); // RETR
  a.org(0x07); a.simple(0x93); // RETR

  a.org(0x10);
  a.label("entry");
  a.simple(0x15);                 // DIS I
  a.simple(0x35);                 // DIS TCNTI
  a.imm(0x8a, 0x80);              // ORL P2,#80h: UART idle mark
  a.imm(0x23, 0xff);              // MOV A,#ffh
  a.simple(0x39);                 // OUTL P1,A: known idle state
  a.long(0x14, "banner");

  a.label("main");
  a.long(0x14, "heartbeat");
  a.long(0x14, "walkP1");
  a.long(0x14, "walkP2");
  a.short(0x36, "main");          // JT0 main: T0 high means no start bit
  a.long(0x14, "getch");
  a.long(0x14, "putch");          // echo a received byte
  a.long(0x04, "main");

  // Strings live in the current bank's page 3 and are read by MOVP3.
  a.label("banner");
  a.imm(0xb8, 0x00);              // MOV R0,#00h
  a.long(0x14, "putstr");
  a.simple(0x83);                 // RET
  a.label("heartbeat");
  a.imm(0xb8, 0x40);              // MOV R0,#40h
  a.long(0x14, "putstr");
  a.simple(0x83);                 // RET
  a.label("putstr");
  a.simple(0xf8);                 // MOV A,R0
  a.simple(0xe3);                 // MOVP3 A,@A
  a.imm(0x53, 0x7f);              // ANL A,#7fh
  a.short(0xc6, "putstrDone");   // JZ
  a.long(0x14, "putch");
  a.simple(0x18);                 // INC R0
  a.long(0x04, "putstr");
  a.label("putstrDone");
  a.simple(0x83);                 // RET

  // P1 walking-low pattern: FE, FD, FB, F7, EF, DF, BF, 7F.
  a.label("walkP1");
  a.imm(0x23, 0xfe);
  a.imm(0xbe, 0x08);              // MOV R6,#8
  a.label("p1Bit");
  a.simple(0x39);                 // OUTL P1,A
  a.long(0x14, "delay");
  a.simple(0xe7);                 // RL A
  a.short(0xee, "p1Bit");        // DJNZ R6
  a.simple(0x83);                 // RET

  // P2.4--P2.6 walking-high pattern; retain P2.0--P2.3 and P2.7.
  a.label("walkP2");
  for (const bit of [0x10, 0x20, 0x40]) {
    a.imm(0x9a, 0x8f);            // ANL P2,#8fh
    a.imm(0x8a, bit);             // ORL P2,#bit
    a.long(0x14, "delay");
  }
  a.simple(0x83);                 // RET

  // Approx. 180 ms at 11 MHz; used only for observable GPIO dwell time.
  a.label("delay");
  a.imm(0xbc, 0xff);              // MOV R4,#ffh
  a.label("delayOuter");
  a.imm(0xbd, 0xff);              // MOV R5,#ffh
  a.label("delayInner");
  a.short(0xed, "delayInner");   // DJNZ R5
  a.short(0xec, "delayOuter");   // DJNZ R4
  a.simple(0x83);                 // RET

  // 4800 baud, 8-N-1 transmit at the board's 11.000 MHz crystal. An MCS-48
  // instruction cycle is 15 oscillator periods, so one bit is 152.78 cycles.
  a.label("putch");
  a.imm(0x9a, 0x7f);              // start bit low: ANL P2,#7fh
  a.imm(0xbe, 0x08);              // MOV R6,#8
  a.imm(0xbf, 73); a.selfDjnz(7); // 153 cycles to first data-bit edge
  a.simple(0x00);                 // NOP
  a.label("txBit");
  a.short(0x12, "txOne");        // JB0
  a.imm(0x9a, 0x7f);
  a.long(0x04, "txShift");
  a.label("txOne");
  a.imm(0x8a, 0x80);
  a.label("txShift");
  a.simple(0x77);                 // RR A
  a.imm(0xbf, 72); a.selfDjnz(7); // 152/154 cycles per data bit
  a.short(0xee, "txBit");        // DJNZ R6
  a.simple(0x00); a.simple(0x00);
  a.imm(0x8a, 0x80);              // stop bit high
  a.imm(0xbf, 73); a.selfDjnz(7); // at least one full stop-bit interval
  a.simple(0x83);

  // Wait for a start bit on T0, receive 8-N-1 at 4800 baud, then return A.
  a.label("getch");
  a.short(0x36, "getch");        // JT0: wait while input idles high
  a.simple(0x27);                 // CLR A
  a.imm(0xbe, 0x08);
  a.imm(0xbf, 111); a.selfDjnz(7); // first data-bit centre, 1.5 bits later
  a.label("rxBit");
  a.imm(0xbf, 72); a.selfDjnz(7); // 154/156 cycles between samples
  a.short(0x26, "rxZero");       // JNT0
  a.imm(0x43, 0x01);              // ORL A,#01h
  a.long(0x04, "rxShift");
  a.label("rxZero");
  a.imm(0x53, 0xfe);              // ANL A,#feh
  a.label("rxShift");
  a.simple(0x77);                 // RR A
  a.short(0xee, "rxBit");
  a.imm(0xbf, 73); a.selfDjnz(7); // finish stop-bit interval
  a.simple(0x83);

  a.org(0x300);
  a.text(`\r\n8039-II POST BANK ${bank}\r\n`);
  a.org(0x340);
  a.text(`PASS B${bank}\r\n`);
  return a.resolve();
}

function intelHex(bytes) {
  const lines = [];
  for (let offset = 0; offset < bytes.length; offset += 16) {
    const chunk = bytes.subarray(offset, offset + 16);
    const sum = (chunk.length + (offset >> 8) + (offset & 0xff) + [...chunk].reduce((a, b) => a + b, 0)) & 0xff;
    lines.push(`:${chunk.length.toString(16).padStart(2, "0").toUpperCase()}${offset.toString(16).padStart(4, "0").toUpperCase()}00${Buffer.from(chunk).toString("hex").toUpperCase()}${((0x100 - sum) & 0xff).toString(16).padStart(2, "0").toUpperCase()}`);
  }
  lines.push(":00000001FF");
  return `${lines.join("\n")}\n`;
}

const banks = [0, 1, 2, 3].map(buildBank);
const image = Buffer.concat(banks.map((bank) => Buffer.from(bank)));
if (image.length !== IMAGE_SIZE) throw new Error(`image size ${image.length}, expected ${IMAGE_SIZE}`);

const digest = crypto.createHash("sha256").update(image).digest("hex");
fs.writeFileSync(path.join(OUT, "8039-II-SBC-first-test-27C128.bin"), image);
fs.writeFileSync(path.join(OUT, "8039-II-SBC-first-test-27C128.hex"), intelHex(image));
fs.writeFileSync(path.join(OUT, "8039-II-SBC-first-test-27C128.bin.sha256"), `${digest}  8039-II-SBC-first-test-27C128.bin\n`);
console.log(`built 8039-II-SBC-first-test-27C128.bin (${image.length} bytes)`);
console.log(`sha256 ${digest}`);
