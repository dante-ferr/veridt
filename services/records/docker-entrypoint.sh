#!/bin/sh
set -eu
cd /app/services/records
DATABASE_URL="${MIGRATE_DATABASE_URL:-$DATABASE_URL}" npx prisma migrate deploy
exec node dist/main.js
