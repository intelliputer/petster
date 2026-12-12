; 8039-II SBC external-ROM first-test diagnostic common source.
; BANK_CHAR is supplied by the bank-specific wrapper and is ASCII '0'..'3'.
;
; Interfaces used: P1, P2.4-P2.6, P2.7 (soft UART TX), and T0 (soft UART RX).
; The UART is nominal 4800 8-N-1 with the board's 11.000 MHz crystal.
; An MCS-48 instruction cycle is 15 oscillator periods, so the target bit
; period is 11,000,000 / (15 * 4800) = 152.78 instruction cycles.

.org 0x0000
        jmp entry

.org 0x0003
        retr                    ; external interrupt vector

.org 0x0007
        retr                    ; timer-overflow vector

.org 0x0010
entry:
        dis i
        dis tcnti
        orl p2, #0x80           ; UART idle mark
        mov a, #0xff
        outl p1, a
        call banner

main:
        call heartbeat
        call walk_p1
        call walk_p2
        jt0 main                ; input high: no start bit
        call getch
        call putch              ; echo received byte
        jmp main

banner:
        mov r0, #0x00
        call putstr
        ret

heartbeat:
        mov r0, #0x40
        call putstr
        ret

; Strings are kept on page 3 because MOVP3 reads that page using A as offset.
putstr:
        mov a, r0
        movp3 a, @a
        anl a, #0x7f
        jz putstr_done
        call putch
        inc r0
        jmp putstr
putstr_done:
        ret

; P1 walking-low: FE, FD, FB, F7, EF, DF, BF, 7F.
walk_p1:
        mov a, #0xfe
        mov r6, #8
p1_bit:
        outl p1, a
        call delay
        rl a
        djnz r6, p1_bit
        ret

; P2.4-P2.6 walking-high; retain P2.0-P2.3 and P2.7.
walk_p2:
        anl p2, #0x8f
        orl p2, #0x10
        call delay
        anl p2, #0x8f
        orl p2, #0x20
        call delay
        anl p2, #0x8f
        orl p2, #0x40
        call delay
        ret

; Approx. 180 ms at 11 MHz, only for observable GPIO dwell time.
delay:
        mov r4, #0xff
delay_outer:
        mov r5, #0xff
delay_inner:
        djnz r5, delay_inner
        djnz r4, delay_outer
        ret

; 4800 baud, 8-N-1 transmit on P2.7.  The delay values below give 152 or
; 154 instruction cycles per data bit (data-dependent branch skew), i.e.
; +0.51% / -0.80% from 4800 baud at 11 MHz.
putch:
        anl p2, #0x7f           ; start bit low
        mov r6, #8
        mov r7, #73             ; 153 cycles from start edge to first data bit
        djnz r7, $
        nop
tx_bit:
        jb0 tx_one
        anl p2, #0x7f
        jmp tx_shift
tx_one:
        orl p2, #0x80
tx_shift:
        rr a
        mov r7, #72             ; 152/154 cycles between data-bit edges
        djnz r7, $
        djnz r6, tx_bit
        nop
        nop
        orl p2, #0x80           ; stop bit high
        mov r7, #73             ; at least one full stop-bit interval
        djnz r7, $
        ret

; Wait for start on T0, receive 8-N-1 at 4800 baud, and return byte in A.
; The first sample is 1.5 bit periods after detecting the start edge.
getch:
        jt0 getch
        clr a
        mov r6, #8
        mov r7, #111            ; first data-bit centre: 229 cycles from edge
        djnz r7, $
rx_bit:
        mov r7, #72             ; 154/156 cycles between samples
        djnz r7, $
        jnt0 rx_zero
        orl a, #0x01
        jmp rx_shift
rx_zero:
        anl a, #0xfe
rx_shift:
        rr a
        djnz r6, rx_bit
        mov r7, #73             ; consume the stop-bit interval before return
        djnz r7, $
        ret

.org 0x0300
        .db 13, 10, 0x38, 0x30, 0x33, 0x39, 0x2d, 0x49, 0x49, 0x20
        .db 0x50, 0x4f, 0x53, 0x54, 0x20, 0x42, 0x41, 0x4e, 0x4b, 0x20
        .db BANK_CHAR, 13, 10, 0

.org 0x0340
        .db 0x50, 0x41, 0x53, 0x53, 0x20, 0x42, BANK_CHAR, 13, 10, 0
