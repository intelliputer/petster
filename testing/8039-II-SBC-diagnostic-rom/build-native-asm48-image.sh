#!/bin/sh
# Build the 8039-II first-test EPROM image using the native asm48 source.
# Optional: set ASM48=/absolute/path/to/asm48 to select the assembler.
set -eu

script_dir=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
default_asm48="$script_dir/../../../../toolchains/mcs-48/toolchains/asm48/asm48"

if [ -n "${ASM48:-}" ]; then
    asm48_bin=$ASM48
elif command -v asm48 >/dev/null 2>&1; then
    asm48_bin=$(command -v asm48)
else
    asm48_bin=$default_asm48
fi

if [ ! -x "$asm48_bin" ]; then
    echo "asm48 not found; build toolchains/mcs-48 first or set ASM48=/path/to/asm48" >&2
    exit 1
fi

work_dir=$(mktemp -d)
cleanup() { rm -rf "$work_dir"; }
trap cleanup EXIT HUP INT TERM

for bank in 0 1 2 3; do
    "$asm48_bin" -f bin -o "$work_dir/bank$bank.bin" \
        "$script_dir/8039-II-SBC-first-test-bank$bank.asm"
    truncate -s 4096 "$work_dir/bank$bank.bin"
done

output_bin="$script_dir/8039-II-SBC-first-test-27C128.bin"
output_hex="$script_dir/8039-II-SBC-first-test-27C128.hex"
output_sum="$script_dir/8039-II-SBC-first-test-27C128.bin.sha256"

cat "$work_dir/bank0.bin" "$work_dir/bank1.bin" \
    "$work_dir/bank2.bin" "$work_dir/bank3.bin" > "$output_bin"
# GNU objcopy emits CRLF records; normalize to LF for clean version control.
objcopy -I binary -O ihex "$output_bin" "$work_dir/image.hex"
tr -d '\r' < "$work_dir/image.hex" > "$output_hex"
(cd "$script_dir" && sha256sum "$(basename "$output_bin")") > "$output_sum"

test "$(wc -c < "$output_bin")" -eq 16384
printf 'Built %s\n' "$(basename "$output_bin")"
cat "$output_sum"
