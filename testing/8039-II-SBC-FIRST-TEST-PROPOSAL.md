# 8039-II SBC first-test ROM proposal

## Purpose

This is the first powered test of the fabricated 8039-II SBC.  The ROM image
is a board bring-up diagnostic only: it does not contain Petster firmware,
emulate Petster peripherals, or make claims about Petster behaviour.

The initial assembly uses:

| Item | Selection |
| --- | --- |
| U1 | INS8040N-11 in a 40-pin socket |
| Y1 | FOXSLF/111-20, 11 MHz, 20 pF crystal |
| U2 | 74LS373N in a 20-pin socket |
| U3 | M27C128-10F1 in a 28-pin socket |
| Console | DFRobot FTDI Basic Breakout, set for 5 V logic and VCC |

If the FTDI board supplies the SBC, fit JP6 1-2.  When using the regulated
bench supply on J2.18 instead, fit JP6 2-3 and leave the FTDI VCC path
unselected.  Never fit both JP6 shunts.

For all first-ROM tests, set JP5 to EA--+5 V and set JP3 and JP4 to +5 V for
normal 27C128 read mode.

## ROM layout

Program the complete 16 KiB M27C128 image.  It contains four independent 4
KiB diagnostic copies, differing only in their reported bank identifier.

| EPROM range | JP2 A13 | JP1 A12 | Banner |
| --- | --- | --- | --- |
| `0000-0FFF` | GND | GND | `8039-II POST bank 0` |
| `1000-1FFF` | GND | +5 V | `8039-II POST bank 1` |
| `2000-2FFF` | +5 V | GND | `8039-II POST bank 2` |
| `3000-3FFF` | +5 V | +5 V | `8039-II POST bank 3` |

Changing a bank jumper is permitted only with power removed or while U1 is
held in reset.  Each banner is evidence that the A12/A13 strap combination
selects the intended 4 KiB page.

## Diagnostic behaviour

The initial firmware shall be intentionally small and deterministic:

1. Start from the reset vector and initialize a known output state.
2. Emit the bank banner and a periodic `PASS` heartbeat through the FTDI
   adapter at a conservative, documented software-UART rate (initial target:
   4,800 baud).
3. Receive one defined test character on T0 from FTDI TXO and echo it.  This
   validates the receive path without requiring an interactive monitor.
4. Repeatedly drive walking-low patterns over J2 P1.0--P1.7, then J2
   P2.4--P2.6.  These patterns are measured with a logic analyser or suitable
   LED/resistor probes.
5. Preserve P2.0--P2.3 while changing P2.7: P2.0--P2.3 are the external-ROM
   address bits and must not be used as general-purpose outputs.
6. Restart from its reset banner whenever SW1 is pressed.

The console connections in the released PCB are:

| FTDI signal | SBC connection | Use |
| --- | --- | --- |
| TXO | U1 T0 (pin 1) | Software-UART receive |
| RXI | U1 P2.7 (pin 38) | Software-UART transmit |
| CTS, DTR | Not connected | Not used in first test |

There is no DTR-driven automatic reset.

## Acceptance sequence

1. Complete the passive, socket, header, and reset-switch assembly.  Leave
   U1, U2, and U3 out for the power-only checks.
2. Use a current-limited 5 V supply and confirm the board is not shorted.
   Measure +5 V and GND at all three empty IC sockets.
3. Fit U1 and verify the reset waveform and 11 MHz oscillator before fitting
   U2 or U3.
4. Fit U2 and the programmed M27C128, select bank 0, and capture the FTDI
   banner.  Verify `ALE` and `/PSEN` activity with a scope or logic analyser.
5. Send the defined receive-test character and record the echoed character.
6. Record the observed J2 patterns and confirm that SW1 causes a clean
   restart.
7. Power down, select each of banks 1--3, and record its distinct banner.
8. Repeat the bank-0 boot through at least three power cycles.

Record the fitted IC markings, crystal marking, ROM-image SHA-256, jumper
positions, supply source and voltage, current limit, observed current, and
serial capture with the test result.  A later Petster-focused effort begins
only after this SBC-only acceptance test passes.
