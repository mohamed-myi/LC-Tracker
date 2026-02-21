#!/usr/bin/env bash
# Build script for LC-Tracker Chrome Extension
# Injects secrets from environment variables into source files.
#
# Required env vars - see .env.example

# Usage:
#   cp .env.example .env (fill in values)
#   source .env
#   bash build.sh

set -euo pipefail

if [ -z "${GOOGLE_CLIENT_ID:-}" ]; then
  echo "ERROR: GOOGLE_CLIENT_ID is not set." >&2
  exit 1
fi

if [ -z "${SPREADSHEET_ID:-}" ]; then
  echo "ERROR: SPREADSHEET_ID is not set." >&2
  exit 1
fi

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
DIST_DIR="$SCRIPT_DIR/dist"

rm -rf "$DIST_DIR"
mkdir -p "$DIST_DIR"

cp "$SCRIPT_DIR"/manifest.json "$DIST_DIR/"
cp "$SCRIPT_DIR"/background.js "$DIST_DIR/"
cp "$SCRIPT_DIR"/content.js "$DIST_DIR/"
cp "$SCRIPT_DIR"/popup.html "$DIST_DIR/"
cp "$SCRIPT_DIR"/popup.js "$DIST_DIR/"
cp "$SCRIPT_DIR"/popup.css "$DIST_DIR/"

sed -i.bak "s|__GOOGLE_CLIENT_ID__|${GOOGLE_CLIENT_ID}|g" "$DIST_DIR/manifest.json"
sed -i.bak "s|__SPREADSHEET_ID__|${SPREADSHEET_ID}|g" "$DIST_DIR/background.js"

# Clean up sed backup files
rm -f "$DIST_DIR"/*.bak

echo "Build complete → $DIST_DIR"
echo "Load this folder as an unpacked extension in chrome://extensions"
