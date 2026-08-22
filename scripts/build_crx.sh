#!/usr/bin/env bash
# Package src/ into a versioned CRX (unsigned zip + CRX3 via openssl if key present).
# Usage: scripts/build_crx.sh [version]   (defaults to manifest version)
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
VERSION="${1:-$(python3 -c "import json;print(json.load(open('$ROOT/src/manifest.json'))['version'])")}"
DIST="$ROOT/dist"
STAGE="$DIST/stage"
CRX_KEY="${CRX_KEY:-$ROOT/crx_test.pem}"

rm -rf "$STAGE"
mkdir -p "$DIST"
cp -r "$ROOT/src" "$STAGE"
find "$STAGE" -name '*.DS_Store' -delete 2>/dev/null || true

ZIP="$DIST/browser-extension-delay-$VERSION.zip"
( cd "$STAGE" && zip -qr "$ZIP" . )

CRX="$DIST/browser-extension-delay-$VERSION.crx"
if command -v chromium >/dev/null 2>&1; then
  chromium --headless --no-sandbox --disable-gpu \
    --pack-extension="$STAGE" ${CRX_KEY:+--pack-extension-key="$CRX_KEY"} >/dev/null 2>&1
  mv "$STAGE.crx" "$CRX"
  [ -f "$STAGE.pem" ] && mv "$STAGE.pem" "$CRX_KEY"
else
  echo "chromium not found; produced zip only" >&2
fi

rm -rf "$STAGE"
ls -la "$DIST" | grep -v '^total' || true
echo "Built version $VERSION"
