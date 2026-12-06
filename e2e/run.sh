#!/usr/bin/env bash
# UI e2e entry point: Firebase emulators (Auth, Firestore, Storage) from ../linktre,
# then Playwright, which builds and starts the API and this repo (dashboard and public pages).
#   npm run test:e2e                     all tests
#   npm run test:e2e -- e2e/links.spec.ts --headed
set -euo pipefail
APP_DIR="$(cd "$(dirname "$0")/.." && pwd)"
API_DIR="${LINKTRE_API_DIR:-$APP_DIR/../linktre}"

if [[ ! -d "$API_DIR/node_modules" ]]; then
  echo "Missing $API_DIR/node_modules: run 'npm ci' there first." >&2
  exit 1
fi

ARGS=""
for a in "$@"; do ARGS+=" '${a//\'/\'\\\'\'}'"; done
exec "$API_DIR/scripts/with-emulators.sh" auth,firestore,storage "cd '$APP_DIR' && npx playwright test$ARGS"
