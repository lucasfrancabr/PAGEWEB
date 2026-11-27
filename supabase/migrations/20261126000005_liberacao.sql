-- =====================================================================================
-- 0005 — Liberação para início e autorizações de acesso (escopo B5, núcleo).
-- NBR 5674 6.2.1–6.2.3; NBR 16280 5.2.1, 5.2.2, 5.1 c, j, 6.1.1 d, e, 6.1.3 b.
-- "Liberada" e "efetiva" são calculadas em views — não existem como campo editável.
-- =====================================================================================

create table frentes (
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  obra_id uuid not null references obras(id) on delete cascade,
  nome text not null,
  local_id uuid references locais(id),
  observacao text
);
select app.padronizar('frentes');

create type item_liberacao as enum (
  'condicoes_seguras',       -- 5674 6.2.1 a
  'protecao_usuarios',       -- 5674 6.2.1 b; 16280 4 c
  'isolamento_sinalizacao',  -- 5674 6.2.1 c
  'sistemas_seguranca',      -- 5674 6.2.2; 16280 5.2.1
  'saidas_emergencia',       -- 5674 6.2.3; 16280 5.2.2 (NBR 9077)
  'aviso_publicado'          -- 16280 6.1.1 e
);
create table frente_checklist (
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  frente_id uuid not null references frentes(id) on delete cascade,
  item item_liberacao not null,
  ok boolean not null default false,
  evidencia text,
  verificado_por uuid references perfis(id),
  verificado_em timestamptz,
  unique (frente_id, item),
  check (not ok or (verificado_em is not null and length(trim(coalesce(evidencia, ''))) > 0))
);
select app.padronizar('frente_checklist');

create or replace function app.criar_checklist_frente() returns trigger language plpgsql as $$
begin
  if app.restaurando() then return null; end if;
  insert into frente_checklist (condominio_id, frente_id, item)
  select new.condominio_id, new.id, i from unnest(enum_range(null::item_liberacao)) i
  on conflict do nothing;
  return null;
end $$;
create trigger criar_checklist after insert on frentes for each row execute function app.criar_checklist_frente();

-- Frente liberada ⇔ 6 itens ok, obra não suspensa e etapa ≥ liberação.
create view v_frentes_status with (security_invoker = true) as
select f.id, f.condominio_id, f.obra_id, f.nome, f.local_id,
       count(*) filter (where c.ok) as itens_ok,
       count(c.id) as itens_total,
       (count(*) filter (where c.ok) = cardinality(enum_range(null::item_liberacao))
         and o.situacao <> 'suspensa' and o.etapa >= 'liberacao') as liberada,
       array_remove(array_agg(case when not c.ok then c.item::text end), null) as pendentes,
       o.situacao = 'suspensa' as obra_suspensa
  from frentes f
  join obras o on o.id = f.obra_id
  left join frente_checklist c on c.frente_id = f.id
 group by f.id, o.situacao, o.etapa;

-- ---------- Trabalhadores e treinamentos (16280 5.1 j; escopo B11) -----------------------
create table trabalhadores (                             -- LGPD: sem CPF; dados só na área interna
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  empresa_id uuid references contatos(id),
  nome text not null,
  funcao text not null,
  aso_validade date,                                     -- ASO vencido ⇒ perde a autorização
  ativo boolean not null default true
);
select app.padronizar('trabalhadores');

create table treinamentos (
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  trabalhador_id uuid not null references trabalhadores(id) on delete cascade,
  nr text not null check (nr in ('NR-6', 'NR-10', 'NR-18', 'NR-35', 'Outro')),
  descricao text,
  validade date
);
select app.padronizar('treinamentos');

-- ---------- Autorizações de acesso (16280 5.1 c, j; 6.1.1 d; 6.1.3 b) -----------------------
create type tipo_autorizacao as enum ('trabalhador', 'insumo');
create type status_autorizacao as enum ('ativa', 'cancelada');
create table autorizacoes_acesso (
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  obra_id uuid references obras(id) on delete cascade,
  reforma_unidade_id uuid,                               -- FK em 0007
  tipo tipo_autorizacao not null,
  trabalhador_id uuid references trabalhadores(id),
  insumo text,
  dias_semana int[] not null default '{1,2,3,4,5}',
  hora_inicio time not null,
  hora_fim time not null,
  validade_inicio date not null,
  validade_fim date not null,
  status status_autorizacao not null default 'ativa',
  cancelada_em timestamptz,
  motivo_cancelamento text,
  check (num_nonnulls(obra_id, reforma_unidade_id) = 1),
  check ((tipo = 'trabalhador' and trabalhador_id is not null) or (tipo = 'insumo' and length(trim(coalesce(insumo, ''))) > 0)),
  check (hora_fim > hora_inicio),
  check (validade_fim >= validade_inicio),
  check (status = 'ativa' or cancelada_em is not null)
);
select app.padronizar('autorizacoes_acesso', true);

-- Antes de ativar: plano completo com ciência (16280 6.1.1 d), obra não suspensa, ASO válido.
create or replace function app.validar_autorizacao() returns trigger language plpgsql security definer set search_path = public as $$
declare o obras; v_aso date;
begin
  if app.restaurando() or new.status <> 'ativa' then return new; end if;
  if tg_op = 'UPDATE' and old.status = 'ativa' and new.trabalhador_id is not distinct from old.trabalhador_id
     and new.validade_fim <= old.validade_fim then
    return new;  -- edição sem ampliar acesso
  end if;
  if new.obra_id is not null then
    select * into o from obras where id = new.obra_id;
    if o.situacao = 'suspensa' then raise exception 'Obra suspensa: acessos bloqueados (16280 5.2.4).'; end if;
    if o.classificacao = 'reforma' and not app.plano_completo_com_ciencia(o.id) then
      raise exception 'Autorização só após o plano de reforma completo e a ciência do síndico (16280 6.1.1 d).';
    end if;
  end if;
  if new.tipo = 'trabalhador' then
    select aso_validade into v_aso from trabalhadores where id = new.trabalhador_id;
    if v_aso is null or v_aso < app.hoje(new.condominio_id) then
      raise exception 'Trabalhador com ASO vencido ou ausente não pode ser autorizado.';
    end if;
  end if;
  return new;
end $$;
create trigger validar_autorizacao before insert or update on autorizacoes_acesso for each row execute function app.validar_autorizacao();

-- Autorização efetiva hoje: ativa, na validade, obra/reforma não suspensa, ASO válido.
create view v_autorizacoes_efetivas with (security_invoker = true) as
select a.*,
       t.nome as trabalhador_nome, t.funcao as trabalhador_funcao, t.aso_validade, t.empresa_id,
       (a.status = 'ativa'
         and app.hoje(a.condominio_id) between a.validade_inicio and a.validade_fim
         and coalesce(o.situacao, 'em_andamento') <> 'suspensa'
         and coalesce(ru_suspensa, false) = false
         and (a.tipo = 'insumo' or (t.aso_validade is not null and t.aso_validade >= app.hoje(a.condominio_id)))) as efetiva,
       case
         when a.status = 'cancelada' then 'Cancelada'
         when coalesce(o.situacao, 'em_andamento') = 'suspensa' or coalesce(ru_suspensa, false) then 'Obra suspensa (16280 5.2.4)'
         when a.tipo = 'trabalhador' and (t.aso_validade is null or t.aso_validade < app.hoje(a.condominio_id)) then 'ASO vencido'
         when app.hoje(a.condominio_id) < a.validade_inicio then 'Ainda não vigente'
         when app.hoje(a.condominio_id) > a.validade_fim then 'Validade encerrada'
         else null
       end as motivo_bloqueio
  from autorizacoes_acesso a
  left join obras o on o.id = a.obra_id
  left join trabalhadores t on t.id = a.trabalhador_id
  left join lateral (select false as ru_suspensa) ru on true;  -- substituída em 0007 com reformas de unidades
