# 8039-II SBC bring-up log — 2026-12-12

This is the working record for first power-up of the assembled 8039-II SBC.

## Diagnostic EPROM release gate

The first-test external-ROM image is now built from native `asm48` source and
is ready for programming only after the reproducible gate in
[`8039-II-SBC-diagnostic-rom/`](8039-II-SBC-diagnostic-rom/) passes:

```sh
cd testing/8039-II-SBC-diagnostic-rom
./verify-native-asm48-image.sh
```

The gate confirms a 16,384-byte four-bank image, its per-bank POST identifiers,
the native-assembler/manual-emitter byte comparison, and the uCsim reset path.
The release hash is:

```text
bfd6230959b80972e820262f85d04cd1b2a5a9d25e0737b2398c2d0242e6b415
```

The fitted FOXSLF/111-20 is an **11.000 MHz** crystal. The P2.7 software UART
is calculated for 4,800 baud at this actual crystal frequency; use 4,800 8-N-1
at the FTDI terminal. uCsim 0.9.12 validates reset and entry but has a `DJNZ`
simulation defect, so it cannot validate completion of the firmware's delay
loops. Timing must be confirmed on the physical board at the first EPROM run.
Add measurements, photographs, and scope captures as they are taken.

## Configuration

| Item | Recorded setting |
| --- | --- |
| CPU fitted | U1: INS8040N-11 |
| Latch fitted | U2: 74LS373 |
| EPROM | U3 27C128 not yet fitted or programmed |
| Program mode | External ROM |
| EPROM-bank jumpers | JP1 A12 to GND; JP2 A13 to GND |
| EPROM read-mode jumpers | JP3 A14/PGM to +5 V; JP4 A15/VPP to +5 V |
| EA jumper | JP5 EA to +5 V |
| Power selection | JP6 2-3; external supply at J2.18 (+5 V) and J2.19 (GND) |
| External supply | Korad KA3005PS; checked with Digilent Analog Discovery 2 at approximately 5.00 V |
| Current limit | 100 mA |

The FTDI supply was observed at approximately 4.50 V and is not used for
this test.

## Power-only result

With U1 and U2 fitted and U3 absent, the board draws **64.6 mA** from the
5 V Korad supply. The supply remains in constant-voltage mode. Neither fitted
IC becomes hot.

Status: pass for the current power-only stage.

The board was powered down after completing the reset and oscillator checks.

## Measurement arrangement

The Digilent Analog Discovery 2 Scope is used differentially:

| AD2 connection | Board connection |
| --- | --- |
| Scope `1+` | Signal under test |
| Scope `1-` | U1 pin 20 / board GND |

The reset node is U1 pin 4. Crystal oscillator pins are U1 pins 2 and 3.

## Reset test

**Figure 1 — reset release at U1 pin 4.**
[`reset-test.jpg`](8039-II-SBC-bring-up-figures/reset-test.jpg) records the
scope capture. The trace is initially high, is pulled cleanly to
approximately 0 V for a reset event, then rises with the expected RC curve to
the approximately 5 V rail over about 150–200 ms. This is consistent with
normal operation of the R1/C1/D1/SW1 reset network.

## Oscillator test

The 11 MHz crystal is oscillating. The observed amplitude at the oscillator
pins is modest, which is expected.

**Figure 2 — crystal output at U1 pin 2.**
[`clock-capture.jpg`](8039-II-SBC-bring-up-figures/clock-capture.jpg) is the
Analog Discovery 2 capture. It
shows about 5.5 cycles across a 500 ns display span, corresponding to
approximately 11 MHz (about 91 ns period). The waveform is approximately
1 V peak-to-peak and centred near 1.5 V. This is a valid oscillator result;
the amplitude and waveform shape are not acceptance criteria because the AD2
input loads the crystal node.

**Figure 3 — crystal output at U1 pin 3.**
[`clock-capture-pin3.jpg`](8039-II-SBC-bring-up-figures/clock-capture-pin3.jpg)
shows the corresponding oscillator node. Its cycle spacing is again about
90 ns, consistent with approximately 11 MHz. Its amplitude is lower and its
shape differs from pin 2, which is normal for the two oscillator pins and for
this direct AD2 measurement.

## Next steps

1. Power down.
2. Create or obtain the known-good 16 KiB four-bank diagnostic image; it is
   specified by `8039-II-SBC-FIRST-TEST-PROPOSAL.md` but is not present in
   this repository at this checkpoint.
3. Program and verify the diagnostic image in the 27C128.
4. Fit U3, retaining the jumper settings above, and perform the first
   external-ROM execution test.

## Diagnostic-ROM preparation

A candidate image is now built in
[`8039-II-SBC-diagnostic-rom/`](8039-II-SBC-diagnostic-rom/):
`8039-II-SBC-first-test-27C128.bin` is 16,384 bytes and contains four
independently addressed 4 KiB images. Its source and SHA-256 sidecar are in
the same directory. The image has passed structural checks only; an
independent MCS-48 assembly and byte-for-byte comparison, programmer read-back
verification, and the first external-ROM execution test remain required before
it is accepted.
