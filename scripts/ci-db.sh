#!/usr/bin/env bash
# Sobe o esquema no Postgres do CI: stub do Auth, todas as migrations, seed e testes.
set -euo pipefail

URL="${DATABASE_URL:-postgresql://postgres:postgres@127.0.0.1:5432/postgres}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

echo "AUTH STUB supabase/ci/auth-stub.sql"
psql "$URL" -v ON_ERROR_STOP=1 -f "$ROOT/supabase/ci/auth-stub.sql"

for file in "$ROOT"/supabase/migrations/*.sql; do
  echo "APPLY MIGRATION ${file#"$ROOT"/}"
  psql "$URL" -v ON_ERROR_STOP=1 -f "$file"
done

echo "SEED supabase/seed.sql"
psql "$URL" -v ON_ERROR_STOP=1 -f "$ROOT/supabase/seed.sql"

echo "DB TESTS scripts/test-db.sh"
DATABASE_URL="$URL" bash "$ROOT/scripts/test-db.sh"
echo "DB TESTS OK"
