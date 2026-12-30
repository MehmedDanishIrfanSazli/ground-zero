#!/bin/sh
# Builds groundzero.wasm and the single-file simulator, groundzero.html.
set -eu
cd "$(dirname "$0")"
blood build groundzero.root --emit cdylib --target wasm32-unknown-unknown -o raw.wasm
WASM_OPT="${WASM_OPT:-wasm-opt}"
"$WASM_OPT" -O3 --all-features --strip-debug --strip-producers raw.wasm -o groundzero.wasm
python3 bundle.py
