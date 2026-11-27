-- Testes das regras críticas para o SQL Editor do Supabase. Tudo é desfeito no final (rollback).
-- Gerado de supabase/tests/regras.sql.
begin;
-- Toda tabela do schema public precisa estar com RLS ligada.
do $$ declare v text; begin
  select string_agg(relname, ', ') into v from pg_class
   where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity;
  if v is not null then raise exception 'Tabelas sem RLS: %', v; end if;
end $$;
-- Testes das regras críticas no banco (rodados por validar_migracoes.sh, como papéis reais).
set client_min_messages = warning;

create or replace function public.zz_teste_deve_falhar(sql text, trecho text) returns void language plpgsql as $$
begin
  begin
    execute sql;
  exception when others then
    if sqlerrm ilike '%' || trecho || '%' then raise notice 'OK (recusado): %', trecho; return; end if;
    raise exception 'Falhou com mensagem inesperada: % | esperado: %', sqlerrm, trecho;
  end;
  raise exception 'Deveria ter falhado: % (esperado: %)', sql, trecho;
end $$;
grant execute on function public.zz_teste_deve_falhar(text, text) to authenticated, anon;

-- ---------- Preparação (superusuário) ------------------------------------------------
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'admin@teste.local'),
  ('00000000-0000-0000-0000-0000000000e1', 'eng@teste.local'),
  ('00000000-0000-0000-0000-0000000000c1', 'campo@teste.local'),
  ('00000000-0000-0000-0000-0000000000e2', 'eng2@teste.local');
insert into perfis (id, nome, papel) values
  ('00000000-0000-0000-0000-0000000000a1', 'Admin', 'administrador'),
  ('00000000-0000-0000-0000-0000000000e1', 'Eng', 'engenheiro'),
  ('00000000-0000-0000-0000-0000000000c1', 'Campo', 'campo'),
  ('00000000-0000-0000-0000-0000000000e2', 'Eng sem vínculo', 'engenheiro');
insert into condominios (id, nome, slug, data_referencia) values
  ('11111111-1111-1111-1111-111111111111', 'Cond Teste', 'teste', '2026-11-25');
insert into vinculos values
  ('00000000-0000-0000-0000-0000000000e1', '11111111-1111-1111-1111-111111111111'),
  ('00000000-0000-0000-0000-0000000000c1', '11111111-1111-1111-1111-111111111111');

-- ---------- Como Engenheiro -------------------------------------------------------------
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000e1';

insert into sistemas (id, condominio_id, nome, categoria) values ('22222222-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'Fachada', 'Revestimentos');
insert into obras (id, condominio_id, titulo, classificacao, executor_exigido, executor_sugerido, inicio_previsto, termino_previsto)
values ('33333333-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'Fachada', 'reforma', 'especializada', 'especializada', '2026-06-01', '2027-02-26');

do $$ begin
  assert (select count(*) from obra_diretrizes where obra_id = '33333333-0000-0000-0000-000000000001') = 8, 'reforma cria 8 diretrizes';
end $$;

select public.zz_teste_deve_falhar($$update obras set etapa = 'plano' where id = '33333333-0000-0000-0000-000000000001'$$, 'avancar_etapa');
select public.zz_teste_deve_falhar($$select avancar_etapa('33333333-0000-0000-0000-000000000001', 'Parecer de teste')$$, 'sistema afetado');

insert into obra_sistemas (condominio_id, obra_id, sistema_id) values ('11111111-1111-1111-1111-111111111111', '33333333-0000-0000-0000-000000000001', '22222222-0000-0000-0000-000000000001');
select avancar_etapa('33333333-0000-0000-0000-000000000001', 'Escopo aprovado');
select public.zz_teste_deve_falhar($$select avancar_etapa('33333333-0000-0000-0000-000000000001', 'Parecer de teste')$$, 'diretrizes');
update obra_diretrizes set atendido = true where obra_id = '33333333-0000-0000-0000-000000000001';
select avancar_etapa('33333333-0000-0000-0000-000000000001', 'Requisitos atendidos');

-- Plano sem ciência não libera.
insert into planos_reforma (id, condominio_id, obra_id, profissional) values ('44444444-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '33333333-0000-0000-0000-000000000001', 'Eng. Fictício');
update plano_reforma_itens set conteudo = 'Atendido', completo = true where plano_id = '44444444-0000-0000-0000-000000000001';
insert into eap_itens (id, condominio_id, obra_id, nome, executor, quantidade, unidade) values ('55555555-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '33333333-0000-0000-0000-000000000001', 'Remoção', 'especializada', 100, 'm²');
select public.zz_teste_deve_falhar($$select avancar_etapa('33333333-0000-0000-0000-000000000001', 'Parecer de teste')$$, 'ciência');

-- Autorização antes da ciência é recusada (16280 6.1.1 d).
insert into contatos (id, condominio_id, tipo, nome) values ('66666666-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'contratada', 'Construtora Fictícia');
insert into trabalhadores (id, condominio_id, empresa_id, nome, funcao, aso_validade) values
  ('77777777-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '66666666-0000-0000-0000-000000000001', 'Trabalhador A', 'Pedreiro', '2026-12-05'),
  ('77777777-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', '66666666-0000-0000-0000-000000000001', 'Trabalhador B', 'Pedreiro', '2026-11-10');
select public.zz_teste_deve_falhar($$insert into autorizacoes_acesso (condominio_id, obra_id, tipo, trabalhador_id, hora_inicio, hora_fim, validade_inicio, validade_fim)
  values ('11111111-1111-1111-1111-111111111111', '33333333-0000-0000-0000-000000000001', 'trabalhador', '77777777-0000-0000-0000-000000000001', '08:00', '17:00', '2026-06-01', '2027-02-26')$$, 'ciência');

insert into comunicados_formais (condominio_id, obra_id, plano_id, tipo, destinatario, enviado_em, ciencia_em, ciencia_por)
values ('11111111-1111-1111-1111-111111111111', '33333333-0000-0000-0000-000000000001', '44444444-0000-0000-0000-000000000001', 'plano_reforma', 'Síndico', '2026-05-20', '2026-05-21', 'Síndico');
select avancar_etapa('33333333-0000-0000-0000-000000000001', 'Plano completo e comunicado');

-- ASO vencido não é autorizado; ASO válido é.
select public.zz_teste_deve_falhar($$insert into autorizacoes_acesso (condominio_id, obra_id, tipo, trabalhador_id, hora_inicio, hora_fim, validade_inicio, validade_fim)
  values ('11111111-1111-1111-1111-111111111111', '33333333-0000-0000-0000-000000000001', 'trabalhador', '77777777-0000-0000-0000-000000000002', '08:00', '17:00', '2026-06-01', '2027-02-26')$$, 'ASO');
insert into autorizacoes_acesso (id, condominio_id, obra_id, tipo, trabalhador_id, hora_inicio, hora_fim, validade_inicio, validade_fim)
values ('88888888-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '33333333-0000-0000-0000-000000000001', 'trabalhador', '77777777-0000-0000-0000-000000000001', '08:00', '17:00', '2026-06-01', '2027-02-26');

-- Frente incompleta não fica liberada; completa fica.
insert into frentes (id, condominio_id, obra_id, nome) values ('99999999-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '33333333-0000-0000-0000-000000000001', 'Fachada norte');
update frente_checklist set ok = true, evidencia = 'Foto', verificado_em = now() where frente_id = '99999999-0000-0000-0000-000000000001' and item <> 'saidas_emergencia';
do $$ begin
  assert not (select liberada from v_frentes_status where id = '99999999-0000-0000-0000-000000000001'), 'frente com item pendente não pode estar liberada';
end $$;
select public.zz_teste_deve_falhar($$select avancar_etapa('33333333-0000-0000-0000-000000000001', 'Parecer de teste')$$, 'frente liberada');
update frente_checklist set ok = true, evidencia = 'Rota alternativa', verificado_em = now() where frente_id = '99999999-0000-0000-0000-000000000001';
do $$ begin
  assert (select liberada from v_frentes_status where id = '99999999-0000-0000-0000-000000000001'), 'frente completa deve estar liberada';
end $$;
select avancar_etapa('33333333-0000-0000-0000-000000000001', 'Liberada para execução');

-- Previsto mensal que não fecha 100% é recusado no COMMIT.
insert into linhas_base (id, condominio_id, obra_id) values ('aaaaaaaa-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '33333333-0000-0000-0000-000000000001');
select public.zz_teste_deve_falhar($$
  insert into previsto_mensal (condominio_id, linha_base_id, atividade_id, mes, pct) values
    ('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-0000-0000-0000-000000000001', '55555555-0000-0000-0000-000000000001', '2026-06-01', 50),
    ('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-0000-0000-0000-000000000001', '55555555-0000-0000-0000-000000000001', '2026-07-01', 40);
  set constraints all immediate;
$$, '100%');
insert into previsto_mensal (condominio_id, linha_base_id, atividade_id, mes, pct) values
  ('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-0000-0000-0000-000000000001', '55555555-0000-0000-0000-000000000001', '2026-06-01', 50),
  ('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-0000-0000-0000-000000000001', '55555555-0000-0000-0000-000000000001', '2026-07-01', 50);

-- Engenheiro não aprova linha de base.
select public.zz_teste_deve_falhar($$select aprovar_cronograma('linhas_base', 'aaaaaaaa-0000-0000-0000-000000000001', 'ok')$$, 'Administrador');

-- Suspensão bloqueia o acesso (16280 5.2.4).
select suspender_por_alteracao('33333333-0000-0000-0000-000000000001', 'Remoção de parede fora do plano');
do $$ begin
  assert not (select efetiva from v_autorizacoes_efetivas where id = '88888888-0000-0000-0000-000000000001'), 'obra suspensa bloqueia acesso';
  assert (select motivo_bloqueio from v_autorizacoes_efetivas where id = '88888888-0000-0000-0000-000000000001') like 'Obra suspensa%';
end $$;

-- ---------- Como Administrador ---------------------------------------------------------
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a1';
select aprovar_cronograma('linhas_base', 'aaaaaaaa-0000-0000-0000-000000000001', 'Linha de base aprovada');
select public.zz_teste_deve_falhar($$update previsto_mensal set pct = 50 where linha_base_id = 'aaaaaaaa-0000-0000-0000-000000000001'$$, 'congelada');
select public.zz_teste_deve_falhar($$update linhas_base set observacao = 'x' where id = 'aaaaaaaa-0000-0000-0000-000000000001'$$, 'retificação');
select retificar('linhas_base', 'aaaaaaaa-0000-0000-0000-000000000001', '{"observacao": "Retificado"}', 'Correção de digitação');
do $$ begin
  assert (select observacao from linhas_base where id = 'aaaaaaaa-0000-0000-0000-000000000001') = 'Retificado';
  assert (select count(*) from retificacoes) = 1;
  assert (select count(*) from auditoria where acao = 'retificar') = 1, 'retificação auditada';
  assert (select count(*) from auditoria where acao = 'aprovar') >= 5, 'aprovações auditadas';
end $$;

-- ---------- Como Campo -----------------------------------------------------------------
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c1';
insert into clima_diario (condominio_id, obra_id, data, manha, tarde, chuva_impeditiva)
values ('11111111-1111-1111-1111-111111111111', '33333333-0000-0000-0000-000000000001', '2026-11-25', 'chuva', 'chuva', true);
select public.zz_teste_deve_falhar($$insert into eap_itens (condominio_id, obra_id, nome, executor) values ('11111111-1111-1111-1111-111111111111', '33333333-0000-0000-0000-000000000001', 'X', 'capacitada')$$, 'row-level security');
do $$ begin
  assert (select count(*) from eap_itens) = 1, 'campo lê o cronograma';
end $$;

-- ---------- Engenheiro sem vínculo não vê nada ------------------------------------------
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000e2';
do $$ begin
  assert (select count(*) from obras) = 0, 'sem vínculo não vê obras';
  assert (select count(*) from condominios) = 0, 'sem vínculo não vê condomínios';
end $$;

-- ---------- Anônimo (página do morador) ------------------------------------------------
reset role;
set role anon;
reset request.jwt.claim.sub;
select public.zz_teste_deve_falhar($$select count(*) from obras$$, 'permission denied');
select public.zz_teste_deve_falhar($$select count(*) from pagamentos$$, 'permission denied');
select public.zz_teste_deve_falhar($$select count(*) from trabalhadores$$, 'permission denied');
select public.zz_teste_deve_falhar($$select count(*) from v_autorizacoes_efetivas$$, 'permission denied');
do $$ begin
  assert (select count(*) from publico.condominios where slug = 'teste') = 1, 'anon lê a view pública';
end $$;
select public.zz_teste_deve_falhar($$select restaurar_demo()$$, 'permission denied');
reset role;

rollback;
select 'TODAS AS REGRAS PASSARAM — nada foi gravado (rollback)' as resultado;
