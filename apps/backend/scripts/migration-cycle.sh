#!/usr/bin/env bash
# Proves every migration and its rollback.sql: apply all, roll back newest first, apply all again.
# Local throwaway databases only.
set -euo pipefail
cd "$(dirname "$0")/.."
node -e 'import("./scripts/local-db-guard.ts").then(m => m.assertLocalDatabase(process.env.DATABASE_URL))'
npx prisma migrate deploy
for dir in $(ls -d prisma/migrations/*/ | sort -r); do
  echo "rollback ${dir}"
  psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -q -f "${dir}rollback.sql"
done
npx prisma migrate deploy
echo "migration cycle passed"
