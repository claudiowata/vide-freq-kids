#!/usr/bin/env bash
set -euo pipefail
URL="${DATABASE_URL:-postgresql://postgres:postgres@127.0.0.1:54322/postgres}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

run() {
  echo "TEST $1"
  psql "$URL" -v ON_ERROR_STOP=1 -f "$ROOT/$1"
}

run supabase/tests/foundation.sql
run supabase/tests/acesso-discipuladora.sql
run supabase/tests/multiplicacao-celula.sql
run supabase/tests/status-guarda.sql
run supabase/tests/funcoes-security-definer.sql
run supabase/tests/chamada-mes.sql
run supabase/tests/fechamento-imutavel.sql
run supabase/tests/campos-planilha.sql
run supabase/tests/setup-papel-conta.sql
run supabase/tests/admin-acesso.sql
