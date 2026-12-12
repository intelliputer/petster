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

Build the release image from the native MCS-48 source:

```sh
./build-native-asm48-image.sh
```

This requires `asm48` from the sibling `toolchains/mcs-48` repository (or an
`ASM48=/path/to/asm48` override) and GNU `objcopy`. The build emits a raw
16,384-byte binary for the programmer, an Intel HEX equivalent, and a SHA-256
sidecar. The fitted FOXSLF/111-20 is an **11.000 MHz**
crystal. The diagnostic's bit delays are calculated for that frequency and
transmit 8-N-1 software UART data on P2.7 at nominal 4,800 baud. The FTDI
terminal must use 4,800 baud, 8 data bits, no parity, and one stop bit.

## Acceptance boundary

The bank-specific `.asm` files and shared `.inc` file are the authoritative
source. `build-diagnostic-rom.js` remains as an independent, manual-opcode
cross-check; it must produce an identical image but is not the release build.

Run the complete reproducible release gate with:

```sh
./verify-native-asm48-image.sh
```

It builds natively, compares the independently emitted image byte-for-byte,
checks every bank identifier and image length/hash, and uses uCsim for the
reset/entry path. uCsim 0.9.12 has a `DJNZ` defect that prevents reliable
execution of the diagnostic's intentional delay loops; it is not used here to
validate the UART timing or full loop completion.
