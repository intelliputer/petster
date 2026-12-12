# Barlino II programming handoff

This procedure will program the first-test image for the 8039-II SBC into the
M27C128-10F1 (U3). It validates the transfer and EPROM contents; it does not
by itself prove that the firmware runs correctly on the board.

**Hold point:** the present image is a manually opcode-emitted candidate. Do
not proceed until it has been independently assembled and compared
byte-for-byte, as described in the diagnostic directory README.

## Image to transfer

Transfer these two files together to the machine running the Batronix Barlino
II software:

- `8039-II-SBC-first-test-27C128.bin`
- `8039-II-SBC-first-test-27C128.bin.sha256`

The `.bin` is the file to load into the programmer. It is a raw, full 16 KiB
(16,384-byte) image, organized as four 4 KiB diagnostic banks.

Expected SHA-256:

```text
0a79f3ad90c3369d2591552cd8acb71e5fdea826769fbb0c64111552b1670f8c
```

Check it before programming:

```powershell
certutil -hashfile 8039-II-SBC-first-test-27C128.bin SHA256
```

or, on Linux:

```sh
sha256sum -c 8039-II-SBC-first-test-27C128.bin.sha256
```

The reported length must be exactly **16,384 bytes** and the hash must match.

## Barlino II sequence

1. With the board unpowered, remove the EPROM and place it in the Barlino II
   ZIF socket with the correct orientation.
2. Select the exact device marking: **M27C128-10F1**, or the matching 27C128
   profile offered by the software. Do not select a 27C256/27C512 or merely
   force a compatible larger-device profile.
3. If this is a reused UV EPROM, erase it, then run **Blank check**. A new,
   pre-erased part should also blank-check successfully.
4. Load `8039-II-SBC-first-test-27C128.bin` as a **binary** file at buffer
   address `0000h`. Confirm that the buffer contains 16,384 bytes.
5. Program the device, then run the programmer's **Verify** operation.
6. Independently read the entire EPROM back to a new file, for example
   `8039-II-SBC-first-test-27C128-readback.bin`, and hash that file. Its
   SHA-256 must be the expected value above.

Keep the device marking, selected Barlino profile, blank-check result, verify
result, and read-back SHA-256 with the bring-up record.

Only after a matching read-back hash should U3 be reinstalled in the SBC. Keep
the external-ROM jumper configuration unchanged: JP1/JP2 to GND, JP3/JP4/JP5
to +5 V. Fit it with power off.
