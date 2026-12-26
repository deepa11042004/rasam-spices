#!/usr/bin/env bash
# Run the RASAM backend inside WSL2 (Ubuntu), for Windows PCs where Application Control
# blocks the unsigned argon2 binary.
#
#   bash scripts/dev-backend-wsl.sh
#
# The backend is copied to a folder in the Linux home directory and its Linux packages
# are installed there, so the Windows node_modules is never touched. Edits made on the
# Windows side are copied across every 2 seconds. Nothing is written back to Windows.
set -euo pipefail

SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")/../backend" && pwd)"
DEST="${RASAM_WSL_DIR:-$HOME/rasam-backend}"
MARKER="$DEST/.rasam-wsl-copy"

fail() { echo "ERROR: $*" >&2; exit 1; }

NODE_BIN="$(command -v node || true)"
[[ -n "$NODE_BIN" && "$NODE_BIN" != /mnt/* ]] || fail "Install Node.js 24 inside Ubuntu (the Windows Node cannot be used here)."
NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]')"
(( NODE_MAJOR >= 22 )) || fail "Node.js $(node -v) is too old. Install Node.js 24 inside Ubuntu."
command -v rsync >/dev/null || fail "rsync is missing. Run: sudo apt install rsync"
[[ -f "$SRC/.env" ]] || fail "$SRC/.env not found."
[[ "$DEST" != /mnt/* ]] || fail "RASAM_WSL_DIR must be inside the Linux file system."
if [[ -d "$DEST" && ! -f "$MARKER" && -n "$(ls -A "$DEST")" ]]; then
  fail "$DEST already has files this script did not create. Set RASAM_WSL_DIR to another folder."
fi

# Read only the database host and port from .env. No secrets are printed.
env_value() { sed -n "s/^$1=//p" "$SRC/.env" | head -n 1 | tr -d "\r\"'"; }
DB_HOST="$(env_value DATABASE_HOST)"; DB_HOST="${DB_HOST:-127.0.0.1}"
DB_PORT="$(env_value DATABASE_PORT)"; DB_PORT="${DB_PORT:-3306}"

if ! timeout 3 bash -c 'exec 3<>"/dev/tcp/$0/$1"' "$DB_HOST" "$DB_PORT" 2>/dev/null; then
  cat >&2 <<EOF
ERROR: cannot reach MySQL at $DB_HOST:$DB_PORT from Ubuntu.
  1. In Windows, check that the MySQL80 service is running.
  2. To let Ubuntu use 127.0.0.1 for Windows services, add these two lines to
     %USERPROFILE%\\.wslconfig :
         [wsl2]
         networkingMode=mirrored
     then run "wsl --shutdown" in PowerShell and open Ubuntu again.
EOF
  exit 1
fi

sync_source() {
  rsync -a --exclude node_modules "$SRC/" "$DEST/"
}

mkdir -p "$DEST"
touch "$MARKER"
sync_source
chmod 600 "$DEST/.env"
cd "$DEST"

# Install again only when the lock file changes.
LOCK_HASH="$(sha256sum package-lock.json | cut -d' ' -f1)"
if [[ ! -d node_modules || "$(cat .lock-hash 2>/dev/null || true)" != "$LOCK_HASH" ]]; then
  npm ci --no-audit --no-fund
  echo "$LOCK_HASH" > .lock-hash
  sync_source
fi

( while sleep 2; do sync_source || true; done ) &
SYNC_PID=$!
trap 'kill "$SYNC_PID" 2>/dev/null || true' EXIT

npm run dev
