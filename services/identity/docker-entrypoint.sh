#!/bin/sh
set -eu
DIR=/var/lib/veridt
mkdir -p "$DIR"
if [ -z "${JWT_PRIVATE_KEY_PEM_B64:-}" ]; then
  # Instances start together on a first run; only one makes the keys.
  (
    flock 9
    if [ ! -s "$DIR/secrets.env" ]; then
      node /app/services/identity/scripts/generate-secrets.mjs > "$DIR/secrets.env.tmp"
      chmod 600 "$DIR/secrets.env.tmp"
      mv "$DIR/secrets.env.tmp" "$DIR/secrets.env"
    fi
  ) 9>"$DIR/.lock"
  set -a
  # shellcheck disable=SC1090
  . "$DIR/secrets.env"
  set +a
fi
cd /app/services/identity
npx prisma migrate deploy
exec node dist/main.js
