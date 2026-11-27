#!/usr/bin/env bash
# Aplica as migrações num Postgres limpo (Docker) com o stub do Supabase e roda os testes de regras.
# Uso: bash supabase/tests/validar_migracoes.sh   (requer Docker em execução)
set -euo pipefail
cd "$(dirname "$0")/../.."
NOME=sisteng-pg-validacao
IMAGEM=postgres:17-alpine

docker rm -f "$NOME" >/dev/null 2>&1 || true
docker run -d --name "$NOME" -e POSTGRES_PASSWORD=validacao -e POSTGRES_DB=sisteng "$IMAGEM" >/dev/null
trap 'docker rm -f "$NOME" >/dev/null 2>&1 || true' EXIT
for _ in $(seq 1 60); do docker exec "$NOME" pg_isready -U postgres -d sisteng >/dev/null 2>&1 && break; sleep 1; done
sleep 2

psql_run() { docker exec -i "$NOME" psql -U postgres -d sisteng -v ON_ERROR_STOP=1 -q "$@"; }

echo "== stub do Supabase"
psql_run < supabase/tests/stub_supabase.sql
for f in supabase/migrations/*.sql; do
  echo "== $f"
  psql_run < "$f"
done
echo "== regras"
psql_run < supabase/tests/regras.sql
if [ -f supabase/seed/.saida/demo.json ]; then
  echo "== carga do seed (carregar_demo)"
  docker cp supabase/seed/.saida/demo.json "$NOME":/tmp/demo.json
  psql_run <<'SQL'
\set conteudo `cat /tmp/demo.json`
select jsonb_pretty(public.carregar_demo(:'conteudo'::jsonb));
SQL
  psql_run < supabase/tests/verificar_carga.sql
fi
echo "== OK"
