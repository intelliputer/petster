# 8039-II SBC diagnostic ROM

See [PROGRAMMING.md](PROGRAMMING.md) for the portable Batronix Barlino II
programming and read-back procedure.

This directory is the source and release area for the first external-ROM
diagnostic fitted to the 8039-II SBC.

The release image will be a 16 KiB binary for the M27C128-10F1. It contains
four independently selected 4 KiB images, chosen by JP1 (A12) and JP2 (A13):

| Bank | JP2 A13 | JP1 A12 | EPROM range |
| --- | --- | --- | --- |
| 0 | GND | GND | `0000`–`0FFF` |
| 1 | GND | +5 V | `1000`–`1FFF` |
| 2 | +5 V | GND | `2000`–`2FFF` |
| 3 | +5 V | +5 V | `3000`–`3FFF` |

Each image must begin execution at local address `0000`, emit a distinct
identification result, and exercise only the documented first-test interfaces.
Do not program or fit a generated image until its source, binary size, and
SHA-256 verification record are present in this directory.

## Build

Run:

```sh
node build-diagnostic-rom.js
```

The build emits a raw 16,384-byte binary for the programmer, an Intel HEX
equivalent, and a SHA-256 sidecar. The diagnostic uses the 11 MHz clock and
transmits 8-N-1 software UART data on P2.7 at a nominal 4,800 baud. The FTDI
terminal must use 4,800 baud, 8 data bits, no parity, and one stop bit.

## Acceptance boundary

`build-diagnostic-rom.js` is a deliberately small, manually opcode-emitting
candidate generator, not a replacement for a production MCS-48 assembler.
Its local structural checks validate image size, branch placement, and the
published hash only. Do **not** program U3 from this candidate until an
independent MCS-48 assembly has produced byte-for-byte identical output (and,
preferably, an 8048 simulator has exercised its reset path and serial/GPIO
code). The repository archives include AS48 at
`tools/8048/as48_111.zip` and an Avocet assembler/simulator set at
`tools/Avocet/asm8048.zip` for that validation.
