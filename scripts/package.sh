#!/usr/bin/env bash
# Build a zip for the Chrome Web Store / Firefox Add-ons: ./scripts/package.sh
set -euo pipefail
cd "$(dirname "$0")/.."
VERSION=$(python3 -c "import json;print(json.load(open('manifest.json'))['version'])")
mkdir -p dist
OUT="dist/topictube-$VERSION.zip"
rm -f "$OUT"
zip -qr "$OUT" manifest.json src popup icons -x '*.DS_Store'
echo "Built $OUT"
