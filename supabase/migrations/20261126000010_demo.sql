-- =====================================================================================
-- 0010 — Modo demonstração (escopo "Requisitos": modo demonstração separado dos dados reais,
-- com faixa de aviso e botão para restaurar o conjunto fictício).
--  - public.carregar_demo(dados): usado só pelo seed (service_role). Guarda o conjunto e carrega.
--  - public.restaurar_demo(): botão do Administrador; recarrega o conjunto guardado.
-- Só mexe em condomínios marcados is_demo. A chave de serviço nunca vai para o app.
-- =====================================================================================

create table app.demo_dataset (
  id int primary key default 1 check (id = 1),
  dados jsonb not null,
  carregado_em timestamptz not null default now()
);

-- Ordem de carga (pais antes dos filhos). A exclusão usa a ordem inversa.
create or replace function app.tabelas_demo() returns text[] language sql immutable as $$
  select array[
    'condominios', 'gestoes', 'locais', 'sistemas', 'componentes', 'contatos', 'garantias', 'calendarios', 'feriados',
    'obras', 'obra_sistemas', 'obra_locais', 'obra_diretrizes', 'planos_reforma', 'plano_reforma_itens',
    'reformas_unidade', 'reforma_unidade_itens', 'comunicados_formais', 'fichas_manutencao', 'alteracoes_escopo',
    'cronogramas', 'eap_itens', 'eap_equipe', 'dependencias', 'linhas_base', 'linha_base_itens', 'previsto_mensal',
    'reprogramacoes', 'reprogramado_mensal', 'frentes', 'frente_checklist', 'trabalhadores', 'treinamentos', 'autorizacoes_acesso',
    'medicoes', 'medicao_itens', 'pagamentos', 'desvios', 'premissas', 'fornecimentos', 'fornecimento_atividades',
    'efetivo_semanal', 'clima_diario', 'sms_checklists', 'dds', 'epi_entregas', 'incidentes', 'residuos',
    'checklists_servico', 'recebimentos_etapa', 'nao_conformidades',
    'manual_versoes', 'manual_capitulos', 'manual_encartes', 'encerramentos', 'propostas', 'mapa_cotacao', 'fotos', 'avisos',
    'programa_versoes', 'programa_atividades', 'planos_anuais', 'plano_ocorrencias', 'execucoes',
    'inspecoes', 'inspecao_achados', 'solicitacoes', 'documentos_legais', 'arquivo_registros', 'checklist_7_1',
    'dossies', 'dossie_itens', 'orientacoes_morador', 'publicacoes_obra', 'aprovacoes', 'retificacoes'
  ]
$$;

create or replace function app.carregar_dados(p_dados jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_ids uuid[];
  v_tabs text[] := app.tabelas_demo();
  t text;
  v_cols text;
  v_n int;
  v_contagem jsonb := '{}'::jsonb;
  v_ref text;
begin
  perform set_config('app.restaurando', 'on', true);
  v_ids := array(select (x->>'id')::uuid from jsonb_array_elements(p_dados->'condominios') x);
  if cardinality(v_ids) = 0 then raise exception 'Conjunto sem condomínios.'; end if;
  if exists (select 1 from jsonb_array_elements(p_dados->'condominios') x where not coalesce((x->>'is_demo')::boolean, false)) then
    raise exception 'O conjunto de demonstração só pode conter condomínios is_demo.';
  end if;
  if exists (select 1 from condominios where id = any(v_ids) and not is_demo) then
    raise exception 'Recusado: há condomínio real com o mesmo id.';
  end if;

  -- Ref. catálogos globais das normas (upsert).
  for v_ref in select unnest(array['ref_16280_anexo_a', 'ref_5674_a1', 'ref_14037_anexo_a']) loop
    if p_dados ? v_ref then
      select string_agg(quote_ident(column_name), ', ' order by ordinal_position) into v_cols
        from information_schema.columns where table_schema = 'public' and table_name = v_ref;
      execute format('insert into public.%I (%s) select %s from jsonb_populate_recordset(null::public.%I, $1) on conflict do nothing',
                     v_ref, v_cols, v_cols, v_ref) using p_dados->v_ref;
    end if;
  end loop;

  -- Exclusão na ordem inversa.
  delete from auditoria where condominio_id = any(v_ids);
  foreach t in array (select array_agg(x order by i desc) from unnest(v_tabs) with ordinality u(x, i)) loop
    if t = 'condominios' then
      delete from condominios where id = any(v_ids);
    else
      execute format('delete from public.%I where condominio_id = any($1)', t) using v_ids;
    end if;
  end loop;

  -- Perfis e vínculos dos usuários de teste (não são apagados na restauração).
  if p_dados ? 'perfis' then
    insert into perfis (id, nome, papel, funcao, ativo)
    select id, nome, papel, funcao, true from jsonb_populate_recordset(null::perfis, p_dados->'perfis')
    on conflict (id) do update set nome = excluded.nome, papel = excluded.papel, funcao = excluded.funcao, ativo = true;
  end if;

  -- Carga na ordem; só as colunas presentes no conjunto (as demais ficam com o padrão).
  foreach t in array v_tabs loop
    if p_dados ? t and jsonb_array_length(p_dados->t) > 0 then
      select string_agg(quote_ident(c.column_name), ', ' order by c.ordinal_position) into v_cols
        from information_schema.columns c
       where c.table_schema = 'public' and c.table_name = t and c.is_generated = 'NEVER'
         and c.column_name in (select distinct k from jsonb_array_elements(p_dados->t) r, jsonb_object_keys(r) k);
      execute format('insert into public.%I (%s) select %s from jsonb_populate_recordset(null::public.%I, $1)', t, v_cols, v_cols, t)
        using p_dados->t;
      get diagnostics v_n = row_count;
      v_contagem := v_contagem || jsonb_build_object(t, v_n);
    end if;
  end loop;

  if p_dados ? 'vinculos' then
    insert into vinculos (usuario_id, condominio_id)
    select usuario_id, condominio_id from jsonb_populate_recordset(null::vinculos, p_dados->'vinculos')
    on conflict do nothing;
  end if;

  insert into app.demo_dataset (id, dados) values (1, p_dados)
  on conflict (id) do update set dados = excluded.dados, carregado_em = now();
  perform set_config('app.restaurando', 'off', true);
  return v_contagem;
end $$;

-- Seed (service_role) ou conexão direta ao banco.
create or replace function public.carregar_demo(p_dados jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(auth.role(), 'service_role') <> 'service_role' then
    raise exception 'Somente o seed (service_role) carrega a demonstração.';
  end if;
  return app.carregar_dados(p_dados);
end $$;
revoke execute on function public.carregar_demo(jsonb) from public, anon, authenticated;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    execute 'grant execute on function public.carregar_demo(jsonb) to service_role';
  end if;
end $$;

-- Botão "Restaurar demonstração": só Administrador; o app ainda exige NEXT_PUBLIC_MODO_DEMO=true.
create or replace function public.restaurar_demo() returns jsonb
language plpgsql security definer set search_path = public as $$
declare v jsonb;
begin
  if not app.eh_admin() then raise exception 'Somente o Administrador restaura a demonstração.'; end if;
  select dados into v from app.demo_dataset where id = 1;
  if v is null then raise exception 'Nenhum conjunto de demonstração guardado — rode o seed.'; end if;
  return app.carregar_dados(v);
end $$;
revoke execute on function public.restaurar_demo() from public, anon;
grant execute on function public.restaurar_demo() to authenticated;

-- Funções internas que fazem DDL/carga não são executáveis pela API.
revoke execute on function app.carregar_dados(jsonb) from public, anon, authenticated;
revoke execute on function app.padronizar(regclass, boolean) from public, anon, authenticated;
revoke execute on function app.aplicar_rls(text, text) from public, anon, authenticated;
