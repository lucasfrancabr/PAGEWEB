-- =====================================================================================
-- 0009 — RLS por condomínio e perfil (escopo "Perfis de acesso"; PLANO.md 3.8).
--   Ler: Administrador vê todos; Engenheiro e Campo só os condomínios vinculados.
--   planejamento: escreve Engenheiro/Administrador.
--   campo: escrevem os três perfis (clima, efetivo, fotos, SMS, solicitações, execução do programa).
--   admin: só o Administrador escreve.
--   Excluir: só quem planeja, e nunca registro fechado (o gatilho bloquear_fechado também impede).
--   anon: nenhuma tabela; só as views do schema publico.
-- =====================================================================================

grant usage on schema app to anon, authenticated;
grant execute on all functions in schema app to anon, authenticated;

-- Supabase concede privilégios ao anon por padrão no schema public: retiramos tudo.
revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon;
alter default privileges in schema public revoke all on tables from anon;
alter default privileges in schema public revoke all on sequences from anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage on all sequences in schema public to authenticated;
revoke execute on function public.retificar(text, uuid, jsonb, text) from anon;
revoke execute on function public.avancar_etapa(uuid, text) from anon;
revoke execute on function public.pendencias_etapa(uuid) from anon;
revoke execute on function public.suspender_por_alteracao(uuid, text) from anon;
revoke execute on function public.retomar_obra(uuid, text) from anon;
revoke execute on function public.aprovar_cronograma(text, uuid, text) from anon;
revoke execute on function public.reabrir_medicao(uuid, text) from anon;

create or replace function app.aplicar_rls(t text, grupo text) returns void language plpgsql as $$
declare
  v_escrita text := case grupo
    when 'planejamento' then 'app.pode_planejar(condominio_id)'
    when 'campo' then 'app.pode_campo(condominio_id)'
    when 'admin' then '(app.eh_admin() and app.tem_acesso(condominio_id))'
  end;
  v_tem_fechado boolean := exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = t and column_name = 'fechado_em');
begin
  execute format('alter table public.%I enable row level security', t);
  execute format('create policy ler on public.%I for select to authenticated using (app.tem_acesso(condominio_id))', t);
  execute format('create policy inserir on public.%I for insert to authenticated with check (%s)', t, v_escrita);
  execute format('create policy alterar on public.%I for update to authenticated using (%s) with check (%s)', t, v_escrita, v_escrita);
  execute format('create policy excluir on public.%I for delete to authenticated using (app.pode_planejar(condominio_id)%s)', t,
                 case when v_tem_fechado then ' and fechado_em is null' else '' end);
end $$;

do $$
declare t text;
begin
  foreach t in array array[
    -- edificação (A2)
    'gestoes', 'locais', 'sistemas', 'componentes', 'contatos', 'garantias',
    -- obra, plano e fluxo (A3, A4)
    'obras', 'obra_sistemas', 'obra_locais', 'obra_diretrizes', 'planos_reforma', 'plano_reforma_itens',
    'comunicados_formais', 'fichas_manutencao', 'alteracoes_escopo',
    -- cronograma (A5)
    'calendarios', 'feriados', 'cronogramas', 'eap_itens', 'eap_equipe', 'dependencias',
    'linhas_base', 'linha_base_itens', 'previsto_mensal', 'reprogramacoes', 'reprogramado_mensal',
    -- liberação (A6)
    'frentes', 'frente_checklist', 'trabalhadores', 'treinamentos', 'autorizacoes_acesso',
    -- acompanhamento
    'medicoes', 'medicao_itens', 'pagamentos', 'desvios', 'premissas', 'fornecimentos', 'fornecimento_atividades',
    'checklists_servico', 'recebimentos_etapa', 'nao_conformidades', 'encerramentos', 'propostas', 'mapa_cotacao', 'avisos',
    -- gestão
    'manual_versoes', 'manual_capitulos', 'manual_encartes', 'programa_versoes', 'programa_atividades',
    'planos_anuais', 'plano_ocorrencias', 'inspecoes', 'inspecao_achados', 'reformas_unidade', 'reforma_unidade_itens',
    'documentos_legais', 'arquivo_registros', 'checklist_7_1', 'dossies', 'dossie_itens',
    -- morador
    'orientacoes_morador', 'publicacoes_obra'
  ] loop
    perform app.aplicar_rls(t, 'planejamento');
  end loop;

  foreach t in array array[
    'efetivo_semanal', 'clima_diario', 'sms_checklists', 'dds', 'epi_entregas', 'incidentes', 'residuos',
    'fotos', 'solicitacoes', 'execucoes'
  ] loop
    perform app.aplicar_rls(t, 'campo');
  end loop;
end $$;

-- Condomínios: ler se vinculado; criar/excluir só Administrador; dados da edificação: quem planeja.
alter table condominios enable row level security;
create policy ler on condominios for select to authenticated using (app.tem_acesso(id));
create policy inserir on condominios for insert to authenticated with check (app.eh_admin());
create policy alterar on condominios for update to authenticated using (app.pode_planejar(id)) with check (app.pode_planejar(id));
create policy excluir on condominios for delete to authenticated using (app.eh_admin());

-- Perfis e vínculos: cada um lê o próprio; Administrador gerencia.
alter table perfis enable row level security;
create policy ler on perfis for select to authenticated using (id = auth.uid() or app.eh_admin()
  or exists (select 1 from vinculos v1 join vinculos v2 on v1.condominio_id = v2.condominio_id where v1.usuario_id = auth.uid() and v2.usuario_id = perfis.id));
create policy gerenciar on perfis for all to authenticated using (app.eh_admin()) with check (app.eh_admin());

alter table vinculos enable row level security;
create policy ler on vinculos for select to authenticated using (usuario_id = auth.uid() or app.eh_admin());
create policy gerenciar on vinculos for all to authenticated using (app.eh_admin()) with check (app.eh_admin());

-- Auditoria e retificações: leitura por condomínio; escrita só pelos gatilhos/funções.
alter table auditoria enable row level security;
create policy ler on auditoria for select to authenticated using (condominio_id is not null and app.tem_acesso(condominio_id));
alter table retificacoes enable row level security;
create policy ler on retificacoes for select to authenticated using (app.tem_acesso(condominio_id));
create policy inserir on retificacoes for insert to authenticated with check (app.pode_planejar(condominio_id));

-- Aprovações: passagem de etapa e retomada por quem planeja; as demais só Administrador.
alter table aprovacoes enable row level security;
create policy ler on aprovacoes for select to authenticated using (app.tem_acesso(condominio_id));
create policy inserir on aprovacoes for insert to authenticated with check (
  aprovado_por = auth.uid() and
  case when tipo in ('etapa_obra', 'retomada_obra', 'plano_reforma') then app.pode_planejar(condominio_id)
       else app.eh_admin() and app.tem_acesso(condominio_id) end);

-- Catálogos das normas: leitura para usuários autenticados.
do $$
declare t text;
begin
  foreach t in array array['ref_16280_anexo_a', 'ref_5674_a1', 'ref_14037_anexo_a'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy ler on %I for select to authenticated using (true)', t);
  end loop;
end $$;

-- Linha de base e reprogramação só são fechadas (aprovadas) por aprovar_cronograma(); programa e plano anual pelo Administrador.
create or replace function app.fechamento_por_admin() returns trigger language plpgsql as $$
begin
  if app.restaurando() then return new; end if;
  if new.fechado_em is not null and old.fechado_em is null and not app.eh_admin() then
    raise exception 'Somente o Administrador aprova (fecha) este registro.';
  end if;
  return new;
end $$;
create trigger fechamento_admin before update on linhas_base for each row execute function app.fechamento_por_admin();
create trigger fechamento_admin before update on reprogramacoes for each row execute function app.fechamento_por_admin();
create trigger fechamento_admin before update on programa_versoes for each row execute function app.fechamento_por_admin();
create trigger fechamento_admin before update on planos_anuais for each row execute function app.fechamento_por_admin();

-- Views internas usam security_invoker (respeitam a RLS das tabelas) e não são legíveis pelo anon.
revoke all on v_eap, v_frentes_status, v_autorizacoes_efetivas, v_livro_registro from anon;
grant select on v_eap, v_frentes_status, v_autorizacoes_efetivas, v_livro_registro to authenticated;

-- ---------- Storage: bucket privado; anon só lê fotos publicadas -----------------------------
insert into storage.buckets (id, name, public) values ('arquivos', 'arquivos', false) on conflict (id) do nothing;

create or replace function app.foto_publica(p_nome text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from fotos f join condominios c on c.id = f.condominio_id
                  where f.storage_path = p_nome and f.publicada and c.link_ativo)
$$;

create policy arquivos_ler_publico on storage.objects for select to anon
  using (bucket_id = 'arquivos' and app.foto_publica(name));
create policy arquivos_ler on storage.objects for select to authenticated
  using (bucket_id = 'arquivos' and app.tem_acesso((storage.foldername(name))[1]::uuid));
create policy arquivos_enviar on storage.objects for insert to authenticated
  with check (bucket_id = 'arquivos' and app.pode_campo((storage.foldername(name))[1]::uuid));
