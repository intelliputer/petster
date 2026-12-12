# 8039-II SBC diagnostic ROM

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
