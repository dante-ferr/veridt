#!/bin/sh
set -eu
DIR=/var/lib/veridt
mkdir -p "$DIR"
if [ -z "${MANIFEST_SIGNING_PRIVATE_KEY_PEM_B64:-}" ]; then
  if [ ! -s "$DIR/secrets.env" ]; then
    node /app/services/capture/scripts/generate-secrets.mjs > "$DIR/secrets.env"
    chmod 600 "$DIR/secrets.env"
  fi
  set -a
  # shellcheck disable=SC1090
  . "$DIR/secrets.env"
  set +a
fi
cd /app/services/capture
npx prisma migrate deploy
exec node dist/main.js
