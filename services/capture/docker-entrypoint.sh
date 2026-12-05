#!/bin/sh
set -eu
cd /app/services/capture
npx prisma migrate deploy
exec node dist/main.js
