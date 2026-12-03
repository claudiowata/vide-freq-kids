#!/usr/bin/env bash
set -euo pipefail
URL="${DATABASE_URL:-postgresql://postgres:postgres@127.0.0.1:54322/postgres}"
psql "$URL" -v ON_ERROR_STOP=1 -f supabase/tests/foundation.sql
psql "$URL" -v ON_ERROR_STOP=1 -f supabase/tests/acesso-discipuladora.sql
psql "$URL" -v ON_ERROR_STOP=1 -f supabase/tests/multiplicacao-celula.sql
psql "$URL" -v ON_ERROR_STOP=1 -f supabase/tests/status-guarda.sql
psql "$URL" -v ON_ERROR_STOP=1 -f supabase/tests/funcoes-security-definer.sql
psql "$URL" -v ON_ERROR_STOP=1 -f supabase/tests/chamada-mes.sql
psql "$URL" -v ON_ERROR_STOP=1 -f supabase/tests/fechamento-imutavel.sql
psql "$URL" -v ON_ERROR_STOP=1 -f supabase/tests/campos-planilha.sql
psql "$URL" -v ON_ERROR_STOP=1 -f supabase/tests/setup-papel-conta.sql
