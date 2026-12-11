# 8039-II SBC — one-board pick list

This list is for one first-test 8039-II SBC assembled around an
INS8040N-11, 11 MHz crystal, M27C128 EPROM, and DFRobot FTDI Basic Breakout.
It is a physical pick list, not the programming or acceptance procedure; see
[`8039-II-SBC-FIRST-TEST-PROPOSAL.md`](8039-II-SBC-FIRST-TEST-PROPOSAL.md)
for the latter.

Inventory quantities below are the recorded quantities on 2026-12-11.  Items
marked **gather/source** were not found in `parts-is-parts/inventory` and
should be physically located or obtained before assembly.

## Board assembly

| Refs. | Qty. | Part to gather | Stock / action | Notes |
| --- | ---: | --- | --- | --- |
| — | 1 | Fabricated 8039-II SBC PCB | Gather | Inspect for fabrication damage before fitting parts. |
| U1 | 1 | INS8040N-11, PDIP-40 | 5 in hand (reported) | Fit into the socket only after power-only checks. |
| U1 socket | 1 | 40-pin, 0.600 in-wide machined DIP socket | `123-47-640-41-001000`, 9 | Board requires the wide 40-pin footprint. |
| U2 | 1 | SN74LS373N, PDIP-20 | 30 | Do not substitute a different latch family for first bring-up. |
| U2 socket | 1 | 20-pin, 0.300 in-wide machined DIP socket | `123-93-320-41-001000`, 5 | |
| U3 | 1 | M27C128-10F1, PDIP-28 | 40 | Program the four-bank first-test image before fitting. |
| U3 socket | 1 | 28-pin, 0.600 in-wide machined DIP socket | `123-47-628-41-001000`, 8 | Required for the 27C128 footprint. |
| Y1 | 1 | FOXSLF/111-20, 11 MHz, 20 pF crystal | 25 | Use this passive two-pin crystal, not a canned oscillator. |
| C1 | 1 | 1 uF, polarized, radial, 2.5 mm pitch | **Gather/source** | Positive lead goes to `RESET`; negative lead goes to GND.  The BOM calls for 50 V tantalum. |
| C2, C3 | 2 | 20 pF C0G/NP0, radial, 2.5 mm pitch | `C315C200J3G5TA`, 50 | Recorded stock is 25 V rather than the BOM's conservative 50 V minimum; it is suitable for the 5 V test board if accepted. |
| C4–C6 | 3 | 100 nF X7R, radial, 2.5 mm pitch | **Gather/source** | One bypass capacitor at each IC.  Select 50 V parts to match the BOM. |
| D1 | 1 | 1N4148, DO-35 | 100 | Cathode band faces +5 V. |
| R1 | 1 | 100 kOhm axial resistor | **Gather/source** | Reset pull-up; 1/4 W is suitable. |
| SW1 | 1 | 6 × 6 mm through-hole tactile reset switch | `TS02-66-50-BK-100-LCR-D`, 10 | Verify its actuator height is acceptable; the BOM's selected part is the 4.3 mm version. |

## Headers and jumpers

| Refs. | Qty. | Part to gather | Stock / action | Notes |
| --- | ---: | --- | --- | --- |
| J1 | 1 | 1×6, 2.54 mm straight header | **Gather/source** | FTDI order: GND, CTS, VCC, TXO, RXI, DTR. |
| J2 | 1 | 2×10, 2.54 mm straight header | **Gather/source** | Expansion/test header.  Fit it for the first-test GPIO measurements. |
| JP1–JP6 | 6 | 1×3, 2.54 mm straight headers | **Gather/source** | Bank, ROM-mode, EA, and power selection. |
| JP1–JP6 | 6 | 2.54 mm jumper shunts | **Gather/source** | One shunt per jumper; never fit more than one JP6 shunt. |

## External bring-up equipment

| Qty. | Item | Use |
| ---: | --- | --- |
| 1 | DFRobot FTDI Basic Breakout and USB data cable | Set for 5 V; serial transmit uses P2.7 and receive uses T0. |
| 1 | Regulated 5 V bench supply with current limit | Preferred for initial power-only and oscillator checks. |
| 1 | M27C128-capable EPROM programmer and verified first-test image | Program and verify the full 16 KiB test image before fitting U3. |
| 1 | Logic analyser or oscilloscope with high-impedance probe | Check reset, 11 MHz clock, `ALE`, `/PSEN`, and J2 patterns. |
| 1 | Multimeter | Check resistance before power and verify each rail. |
| 1 | LED/resistor probe set (optional) | Visual alternative for the J2 walking-pattern test. |

## First-test configuration after assembly

| Setting | Position |
| --- | --- |
| JP1 A12 | GND (bank 0) |
| JP2 A13 | GND (bank 0) |
| JP3 A14/PGM | +5 V |
| JP4 A15/VPP | +5 V |
| JP5 EA | +5 V |
| JP6 power | 2–3 for bench 5 V, or 1–2 for FTDI 5 V — never both |

Do not install U1, U2, or U3 until the passive assembly passes the power-off
and power-only checks in the first-test proposal.
