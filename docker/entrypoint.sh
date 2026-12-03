#!/bin/sh
set -eu

DATA_DIR="${DATA_DIR:-/data}"
DB_FILE="${DATA_DIR}/prod.db"
export DATABASE_URL="${DATABASE_URL:-file:${DB_FILE}}"

mkdir -p "$DATA_DIR" /app/uploads

echo "[rosibel-erp] prisma db push…"
npx prisma db push --skip-generate

# Seed once when empty (no usuarios)
NEED_SEED="$(node -e "
const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();
p.usuario.count().then(n => { console.log(n === 0 ? 'yes' : 'no'); p.\$disconnect(); }).catch(() => { console.log('yes'); p.\$disconnect(); });
")"

if [ "$NEED_SEED" = "yes" ]; then
  echo "[rosibel-erp] seeding demo data…"
  npx tsx prisma/seed.ts
else
  echo "[rosibel-erp] db already has users — skip seed"
fi

echo "[rosibel-erp] starting Next.js on :${PORT:-3000}"
exec node server.js
