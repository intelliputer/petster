#!/bin/sh
# Reproducible release checks for the 8039-II first-test image.
set -eu

script_dir=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
asm48_bin=${ASM48:-"$script_dir/../../../../toolchains/mcs-48/toolchains/asm48/asm48"}
ucsim_bin=${UCSIM_I8048:-"$HOME/.local/bin/ucsim_i8048"}

if [ ! -x "$asm48_bin" ] || [ ! -x "$ucsim_bin" ]; then
    echo 'Set ASM48 and UCSIM_I8048 to the native tools described in toolchains/mcs-48.' >&2
    exit 1
fi

work_dir=$(mktemp -d)
cleanup() { rm -rf "$work_dir"; }
trap cleanup EXIT HUP INT TERM

"$script_dir/build-native-asm48-image.sh"
cp "$script_dir/8039-II-SBC-first-test-27C128.bin" "$work_dir/native.bin"

# Independent, manually opcode-emitted cross-check. Rebuild natively afterward
# so the release files always originate with asm48.
node "$script_dir/build-diagnostic-rom.js" >/dev/null
cmp -s "$work_dir/native.bin" "$script_dir/8039-II-SBC-first-test-27C128.bin"
"$script_dir/build-native-asm48-image.sh" >/dev/null

test "$(wc -c < "$script_dir/8039-II-SBC-first-test-27C128.bin")" -eq 16384
(cd "$script_dir" && sha256sum -c 8039-II-SBC-first-test-27C128.bin.sha256)

for bank in 0 1 2 3; do
    marker="8039-II POST BANK $bank"
    # The banner begins with CR/LF at local address 0x300.
    offset=$((bank * 4096 + 770))
    actual=$(dd if="$script_dir/8039-II-SBC-first-test-27C128.bin" bs=1 \
        skip="$offset" count="${#marker}" status=none)
    test "$actual" = "$marker"
done

# uCsim 0.9.12 executes reset and reaches the banner routine after eight
# instructions. Its DJNZ defect means it cannot be used to run delay loops.
"$asm48_bin" -f hex -o "$work_dir/bank0.hex" \
    "$script_dir/8039-II-SBC-first-test-bank0.asm" >/dev/null
printf '%s\n' 'step 8' 'state' 'quit' | "$ucsim_bin" -q "$work_dir/bank0.hex" \
    > "$work_dir/ucsim-entry.txt" 2>&1
grep -q 'Stop at 0x000029' "$work_dir/ucsim-entry.txt"

printf '%s\n' 'PASS: native asm48 build, independent opcode cross-check, four bank IDs, and uCsim reset entry.'
