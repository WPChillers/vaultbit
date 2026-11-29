#!/usr/bin/env bash

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT"

PLUGIN_NAME="vaultbit-for-google-drive"
VERSION="${1:-$(sed -n 's/^Stable tag:[[:space:]]*//p' readme.txt | head -n 1 | tr -d '\r')}"
VERSION="${VERSION:-1.0.0}"
if [[ ! "$VERSION" =~ ^[0-9]+(\.[0-9]+){0,3}([A-Za-z0-9.-]*)$ ]]; then
	echo "Error: Invalid release version: $VERSION" >&2
	exit 1
fi
OUTPUT="$ROOT/${PLUGIN_NAME}-${VERSION}.zip"

echo "Installing dependencies..."
npm ci

echo "Building release assets..."
npm run build

echo "Creating $OUTPUT..."

if command -v py >/dev/null 2>&1; then
	PYTHON="py"
elif command -v python3 >/dev/null 2>&1; then
	PYTHON="python3"
elif command -v python >/dev/null 2>&1; then
	PYTHON="python"
else
	echo "Error: Python is required to create the ZIP archive." >&2
	exit 1
fi

if [[ "$PYTHON" == "py" ]]; then
	PYTHON_ARGS=(-3)
else
	PYTHON_ARGS=()
fi

"$PYTHON" "${PYTHON_ARGS[@]}" - "$ROOT" "$PLUGIN_NAME" "$VERSION" "$OUTPUT" <<'PY'
import os
import sys
import zipfile

root, plugin_name, version, output = sys.argv[1:]

excluded_dirs = {
    ".git",
    ".idea",
    ".vscode",
    "node_modules",
    "resource",
}
excluded_files = {
    ".DS_Store",
    "Thumbs.db",
    ".gitignore",
    "build-release.sh",
    ".env",
    ".env.local",
    ".mcp.json",
    "dev-note.md",
    "resubmit-email.txt",
    "error_log",
    "php_errorlog",
    "CLAUDE.md",
    "postcss.config.js",
    "tailwind.config.js",
}

with zipfile.ZipFile(output, "w", zipfile.ZIP_DEFLATED) as archive:
    for current_root, dirnames, filenames in os.walk(root):
        dirnames[:] = [
            name for name in dirnames
            if name not in excluded_dirs
            and not name.endswith((".min", "_notes"))
            and os.path.relpath(os.path.join(current_root, name), root).replace("\\", "/")
                not in {
                    "admin/app/src",
                    "blocks/gallery/src",
                    "blocks/file-browser/src",
                }
        ]

        for filename in filenames:
            if filename in excluded_files:
                continue
            if filename in {"package.json", "package-lock.json"}:
                continue
            if filename.endswith((".zip", ".log", ".map")):
                continue
            if filename.startswith(".env."):
                continue

            source = os.path.join(current_root, filename)
            relative = os.path.relpath(source, root)
            arcname = os.path.join(plugin_name, relative).replace("\\", "/")
            archive.write(source, arcname)

print(output)
PY

echo "Release package ready: ${PLUGIN_NAME}-${VERSION}.zip"
