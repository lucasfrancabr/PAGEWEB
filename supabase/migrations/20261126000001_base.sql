-- =====================================================================================
-- 0001 — Base: tipos, perfis e vínculos, condomínios, auditoria, aprovações, retificação.
-- Escopo "Perfis de acesso"; NBR 5674 7.3 (registros); NBR 16280 7.2 (registros da reforma).
-- =====================================================================================

create schema if not exists app;      -- funções internas (não expostas pela API)
create schema if not exists publico;  -- views da página do morador (únicas legíveis pelo papel anon)

-- ---------- Tipos -------------------------------------------------------------------
create type papel_usuario as enum ('administrador', 'engenheiro', 'campo');                     -- escopo "Perfis de acesso"
create type forma_arquivamento as enum ('digital', 'fisico', 'digital_e_fisico');              -- 5674 7.3 c; 16280 7.2 b
create type executor_tipo as enum ('equipe_local', 'capacitada', 'especializada');             -- 5674 4.1.5, 3.2–3.4; 16280 Anexo A
create type classificacao_obra as enum ('manutencao_rotineira', 'manutencao_preventiva', 'manutencao_corretiva', 'reforma'); -- 5674 4.1.3; 16280 3.5
create type etapa_obra as enum ('escopo', 'requisitos', 'plano', 'liberacao', 'execucao_encerramento', 'documentacao', 'concluida'); -- 16280 Anexo B
create type situacao_obra as enum ('planejada', 'em_andamento', 'suspensa', 'encerrada');      -- 16280 5.2.4
create type criterio_peso as enum ('igual', 'valor', 'manual');                                -- escopo "Avanço da obra"
create type origem_obra as enum ('inspecao', 'solicitacao', 'programa', 'outra');              -- escopo B1
create type tipo_aprovacao as enum ('etapa_obra', 'linha_base', 'reprogramacao', 'programa', 'plano_anual', 'reabertura', 'retomada_obra', 'plano_reforma');
create type acao_auditoria as enum ('criar', 'alterar', 'excluir', 'aprovar', 'retificar', 'reabrir');

-- ---------- Regras desligáveis só durante "Restaurar demonstração" -------------------
create or replace function app.restaurando() returns boolean language sql stable as $$
  select coalesce(current_setting('app.restaurando', true), '') = 'on'
$$;

-- ---------- Condomínios (5674 4.1.1; 14037 5.3) ----------------------------------------
create table condominios (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  slug text not null unique,                          -- endereço da página do morador /c/[slug]; trocar = novo link
  link_ativo boolean not null default true,           -- escopo "Página do morador": o link pode ser desativado
  cidade text, uf char(2),
  endereco text,
  tipologia text,                                     -- 5674 4.1.1 a
  uso text,                                           -- 5674 4.1.1 b
  n_torres int, n_pavimentos int, n_unidades int,     -- 5674 4.1.1 c (tamanho)
  ano_entrega int,                                    -- 5674 4.3.2 c (idade)
  entorno text,                                       -- 5674 4.1.1 d
  areas_comuns text[],                                -- escopo A1
  sistema_construtivo text,                           -- 14037 5.3 a
  horario_obras_inicio time default '08:00',          -- 16280 5.1 c (horários permitidos)
  horario_obras_fim time default '17:00',
  horario_obras_sabado text default '08:00–12:00',
  reserva_corretiva_pct numeric(5,2) not null default 10,   -- 5674 5.2; escopo "Decisões pendentes" (10%, ajustável)
  tolerancia_atencao_pp numeric(5,2) not null default 5,    -- escopo "Status por atividade" (5 p.p., ajustável)
  dia_fechamento_medicao int not null default 5 check (dia_fechamento_medicao between 1 and 31), -- escopo "Fechamento"
  is_demo boolean not null default false,             -- escopo "Modo demonstração separado dos dados reais"
  data_referencia date,                               -- demo: data de status fixa (25/11/2026); null = hoje
  criado_em timestamptz not null default now(),
  criado_por uuid default auth.uid(),
  alterado_em timestamptz, alterado_por uuid
);
comment on table condominios is 'Edificação gerida. NBR 5674 4.1.1 (tipologia, uso, tamanho, entorno); NBR 14037 5.3.';

-- "Hoje" do condomínio: a data de status na demonstração, a data real nos dados reais.
create or replace function app.hoje(c uuid) returns date
language sql stable security definer set search_path = public as $$
  select coalesce((select data_referencia from condominios where id = c), current_date)
$$;

-- ---------- Perfis e vínculos (escopo "Perfis de acesso") ----------------------------------
create table perfis (
  id uuid primary key references auth.users(id) on delete cascade,
  nome text not null,
  papel papel_usuario not null,
  funcao text,                                        -- 5674 7.3 b: função de quem coleta o registro
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);
comment on table perfis is 'Usuários Sisteng: Administrador, Engenheiro/gestor, Campo. Escopo "Perfis de acesso".';

create table vinculos (
  usuario_id uuid not null references perfis(id) on delete cascade,
  condominio_id uuid not null references condominios(id) on delete cascade,
  primary key (usuario_id, condominio_id)
);
comment on table vinculos is 'Cada usuário vê só os condomínios aos quais foi vinculado (escopo "Perfis de acesso").';

-- ---------- Funções de acesso (usadas pela RLS) --------------------------------------------
create or replace function app.papel() returns papel_usuario
language sql stable security definer set search_path = public as $$
  select papel from perfis where id = auth.uid() and ativo
$$;

create or replace function app.eh_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(app.papel() = 'administrador', false)
$$;

create or replace function app.tem_acesso(c uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select app.eh_admin() or exists (
    select 1 from vinculos v join perfis p on p.id = v.usuario_id
    where v.usuario_id = auth.uid() and v.condominio_id = c and p.ativo)
$$;

-- Engenheiro e administrador: planejamento, cadastro, cronograma, liberação, medição, programa.
create or replace function app.pode_planejar(c uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select app.tem_acesso(c) and app.papel() in ('administrador', 'engenheiro')
$$;

-- Campo também lança: clima, efetivo, fotos, SMS, solicitações, execução de checklists do programa.
create or replace function app.pode_campo(c uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select app.tem_acesso(c) and app.papel() is not null
$$;

-- ---------- Auditoria (escopo: "Toda ação fica registrada com usuário, data e hora"; 5674 7.3) --
create table auditoria (
  id bigint generated always as identity primary key,
  condominio_id uuid,
  tabela text not null,
  registro_id uuid,
  acao acao_auditoria not null,
  usuario_id uuid default auth.uid(),
  em timestamptz not null default now(),
  antes jsonb,
  depois jsonb,
  motivo text
);
create index on auditoria (condominio_id, em desc);
create index on auditoria (tabela, registro_id);
comment on table auditoria is 'Trilha de quem criou, alterou, aprovou, retificou ou reabriu. Escopo "Requisitos"; NBR 5674 7.3.';

create or replace function app.auditar() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_antes jsonb := case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end;
  v_depois jsonb := case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end;
  v_reg jsonb := coalesce(v_depois, v_antes);
begin
  if app.restaurando() then return null; end if;
  insert into auditoria (condominio_id, tabela, registro_id, acao, antes, depois, motivo)
  values (
    case when tg_table_name = 'condominios' then (v_reg->>'id')::uuid else (v_reg->>'condominio_id')::uuid end,
    tg_table_name,
    (v_reg->>'id')::uuid,
    case tg_op when 'INSERT' then 'criar'::acao_auditoria when 'UPDATE' then
      case when coalesce(current_setting('app.retificando', true), '') = 'on' then 'retificar'::acao_auditoria else 'alterar'::acao_auditoria end
    else 'excluir'::acao_auditoria end,
    v_antes, v_depois,
    nullif(current_setting('app.motivo', true), '')
  );
  return null;
end $$;

-- Carimbo de alteração
create or replace function app.carimbar() returns trigger language plpgsql as $$
begin
  new.alterado_em := now();
  new.alterado_por := auth.uid();
  return new;
end $$;

-- Registro fechado não é alterado nem excluído; só retificado com histórico (escopo "Requisitos").
create or replace function app.bloquear_fechado() returns trigger language plpgsql as $$
begin
  if app.restaurando() then return coalesce(new, old); end if;
  if old.fechado_em is not null and coalesce(current_setting('app.retificando', true), '') <> 'on' then
    raise exception 'Registro fechado em % não pode ser % — use a retificação com motivo.',
      to_char(old.fechado_em, 'DD/MM/YYYY'), case tg_op when 'DELETE' then 'excluído' else 'alterado' end
      using errcode = 'P0001';
  end if;
  return coalesce(new, old);
end $$;

-- ---------- Padronização de tabelas ----------------------------------------------------
-- Colunas de controle + (opcional) colunas de registro (5674 7.3 a–d; 16280 7.2 a–b) + gatilhos.
create or replace function app.padronizar(t regclass, registro boolean default false) returns void
language plpgsql as $$
begin
  execute format('alter table %s add column if not exists criado_em timestamptz not null default now()', t);
  execute format('alter table %s add column if not exists criado_por uuid default auth.uid()', t);
  execute format('alter table %s add column if not exists alterado_em timestamptz', t);
  execute format('alter table %s add column if not exists alterado_por uuid', t);
  if registro then
    execute format('alter table %s add column if not exists codigo text', t);                                        -- 7.3 a identificação
    execute format('alter table %s add column if not exists data_registro date not null default current_date', t);   -- 16280 7.2 a data
    execute format('alter table %s add column if not exists responsavel_id uuid references perfis(id)', t);
    execute format('alter table %s add column if not exists funcao_responsavel text', t);                            -- 7.3 b
    execute format('alter table %s add column if not exists forma_arquivamento forma_arquivamento not null default ''digital''', t); -- 7.3 c
    execute format('alter table %s add column if not exists prazo_guarda text not null default ''Vida útil da edificação''', t);      -- 7.3 d
    execute format('alter table %s add column if not exists fechado_em timestamptz', t);
    execute format('create trigger bloquear_fechado before update or delete on %s for each row execute function app.bloquear_fechado()', t);
  end if;
  execute format('create trigger carimbar before update on %s for each row execute function app.carimbar()', t);
  execute format('create trigger auditar after insert or update or delete on %s for each row execute function app.auditar()', t);
end $$;

select app.padronizar('condominios');

-- ---------- Aprovações (Anexo B; linha de base; reprogramação; programa; plano anual; reabertura) -----
create table aprovacoes (
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id),
  tipo tipo_aprovacao not null,
  entidade text not null,                 -- tabela aprovada
  entidade_id uuid not null,
  de text, para text,                     -- passagem de etapa (Anexo B)
  parecer text,
  aprovado_por uuid not null default auth.uid() references perfis(id),
  aprovado_em timestamptz not null default now()
);
create index on aprovacoes (entidade, entidade_id);
comment on table aprovacoes is 'Aprovação registrada em cada passagem (16280 Anexo B) e nas aprovações do Administrador (escopo "Perfis").';

create or replace function app.auditar_aprovacao() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if app.restaurando() then return null; end if;
  insert into auditoria (condominio_id, tabela, registro_id, acao, depois, motivo)
  values (new.condominio_id, new.entidade, new.entidade_id, 'aprovar', to_jsonb(new), new.parecer);
  return null;
end $$;
create trigger auditar_aprovacao after insert on aprovacoes for each row execute function app.auditar_aprovacao();

-- ---------- Retificação de registro fechado (escopo: "registros fechados só são retificados com histórico") --
create table retificacoes (
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id),
  tabela text not null,
  registro_id uuid not null,
  versao_anterior jsonb not null,
  alteracoes jsonb not null,
  motivo text not null check (length(trim(motivo)) >= 5),
  retificado_por uuid not null default auth.uid(),
  retificado_em timestamptz not null default now()
);

create or replace function public.retificar(p_tabela text, p_id uuid, p_alteracoes jsonb, p_motivo text) returns void
language plpgsql set search_path = public as $$
declare
  v_antes jsonb;
  v_cond uuid;
  v_sets text;
begin
  if p_tabela !~ '^[a-z_]+$' then raise exception 'Tabela inválida'; end if;
  execute format('select to_jsonb(t) from public.%I t where id = $1', p_tabela) into v_antes using p_id;
  if v_antes is null then raise exception 'Registro não encontrado ou sem acesso.'; end if;
  v_cond := (v_antes->>'condominio_id')::uuid;
  if not app.pode_planejar(v_cond) then raise exception 'Sem permissão para retificar.'; end if;
  select string_agg(format('%I = n.%I', k, k), ', ') into v_sets
    from jsonb_object_keys(p_alteracoes) k
   where k not in ('id', 'condominio_id', 'fechado_em', 'criado_em', 'criado_por');
  if v_sets is null then raise exception 'Nada a retificar.'; end if;
  insert into retificacoes (condominio_id, tabela, registro_id, versao_anterior, alteracoes, motivo)
  values (v_cond, p_tabela, p_id, v_antes, p_alteracoes, p_motivo);
  perform set_config('app.retificando', 'on', true);
  perform set_config('app.motivo', p_motivo, true);
  execute format('update public.%I t set %s from jsonb_populate_record(null::public.%I, $1) n where t.id = $2', p_tabela, v_sets, p_tabela)
    using p_alteracoes, p_id;
  perform set_config('app.retificando', 'off', true);
end $$;
