-- =====================================================================================
-- 0004 — Cronograma (escopo B4; 16280 5.1 i; 5674 6.2.4).
-- EAP em níveis com código automático, atividades com executor, peso, equipe e ruído,
-- dependências, calendário, linha de base congelada e reprogramações com trava de 100%.
-- =====================================================================================

create table calendarios (                               -- escopo B4: calendário com feriados e horário do condomínio
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  nome text not null,
  dias_semana int[] not null default '{1,2,3,4,5}',      -- 0 = domingo … 6 = sábado
  hora_inicio time not null default '08:00',
  hora_fim time not null default '17:00',
  check (cardinality(dias_semana) > 0)
);
select app.padronizar('calendarios');

create table feriados (
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  calendario_id uuid not null references calendarios(id) on delete cascade,
  data date not null,
  descricao text not null,
  unique (calendario_id, data)
);
select app.padronizar('feriados');

create table cronogramas (
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  obra_id uuid not null unique references obras(id) on delete cascade,
  calendario_id uuid references calendarios(id),
  data_base date not null
);
select app.padronizar('cronogramas');

create type tipo_eap as enum ('grupo', 'atividade');
create table eap_itens (                                 -- escopo B4 (campos por atividade)
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  obra_id uuid not null references obras(id) on delete cascade,
  parent_id uuid references eap_itens(id) on delete cascade,
  ordem int not null default 0,
  tipo tipo_eap not null default 'atividade',
  nome text not null,
  quantidade numeric(14,3),
  unidade text,
  local_id uuid references locais(id),
  responsavel text,
  executor executor_tipo,                                -- 5674 4.1.5; 16280 Anexo A (obrigatório em atividade)
  inicio date,
  termino date,
  duracao_du int check (duracao_du is null or duracao_du >= 0),   -- dias úteis
  produtividade numeric(14,4),                           -- quantidade por equipe-dia (duração por produtividade)
  equipes int default 1,
  peso_manual numeric(7,4),                              -- % (critério manual)
  preco_material numeric(14,2) not null default 0,       -- escopo B6
  preco_equipamento numeric(14,2) not null default 0,
  preco_mao_obra numeric(14,2) not null default 0,
  valor numeric(14,2) not null default 0,                -- preço total da atividade (peso por valor e financeiro)
  gera_ruido boolean not null default false,             -- 16280 5.1 f
  ruido_db_max numeric(5,1),                             -- 16280 5.1 f: nível máximo previsto
  ruido_horario text,
  publicar_morador boolean not null default true,
  check (tipo = 'grupo' or executor is not null),
  check (termino is null or inicio is null or termino >= inicio),
  check (not gera_ruido or ruido_db_max is not null)
);
create index on eap_itens (obra_id, parent_id, ordem);
select app.padronizar('eap_itens');

-- Código automático (1, 1.1, 1.1.2 …) calculado pela posição — nunca fica dessincronizado.
create view v_eap with (security_invoker = true) as
with recursive numerado as (
  select e.*, row_number() over (partition by e.obra_id, e.parent_id order by e.ordem, e.criado_em) as posicao
    from eap_itens e
), arvore as (
  select n.*, n.posicao::text as codigo, 1 as nivel, lpad(n.posicao::text, 4, '0') as ordenacao
    from numerado n where n.parent_id is null
  union all
  select f.*, a.codigo || '.' || f.posicao, a.nivel + 1, a.ordenacao || '.' || lpad(f.posicao::text, 4, '0')
    from numerado f join arvore a on f.parent_id = a.id
)
select * from arvore;

create table eap_equipe (                                -- histograma previsto: equipe por função
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  atividade_id uuid not null references eap_itens(id) on delete cascade,
  funcao text not null,
  quantidade numeric(6,2) not null check (quantidade > 0),
  unique (atividade_id, funcao)
);
select app.padronizar('eap_equipe');

create type tipo_dependencia as enum ('TI', 'II', 'TT', 'IT');   -- término-início, início-início, término-término, início-término
create table dependencias (
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  predecessora_id uuid not null references eap_itens(id) on delete cascade,
  sucessora_id uuid not null references eap_itens(id) on delete cascade,
  tipo tipo_dependencia not null default 'TI',
  defasagem int not null default 0,                      -- dias úteis
  unique (predecessora_id, sucessora_id),
  check (predecessora_id <> sucessora_id)
);
select app.padronizar('dependencias');

-- ---------- Linha de base (escopo "Linha de base e controle de mudanças") ----------------
create table linhas_base (
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  obra_id uuid not null references obras(id) on delete cascade,
  numero int not null default 0,
  observacao text,
  unique (obra_id, numero)
);
select app.padronizar('linhas_base', true);              -- fechado_em = aprovada e congelada (só Administrador)

create table linha_base_itens (
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  linha_base_id uuid not null references linhas_base(id) on delete cascade,
  atividade_id uuid not null references eap_itens(id) on delete cascade,
  inicio date not null,
  termino date not null,
  peso numeric(9,6),                                     -- fração no momento da aprovação
  valor numeric(14,2),
  unique (linha_base_id, atividade_id)
);
select app.padronizar('linha_base_itens');

create table previsto_mensal (                           -- escopo "Previsto": % por mês, soma 100%
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  linha_base_id uuid not null references linhas_base(id) on delete cascade,
  atividade_id uuid not null references eap_itens(id) on delete cascade,
  mes date not null check (extract(day from mes) = 1),
  pct numeric(7,4) not null check (pct >= 0 and pct <= 100),
  unique (linha_base_id, atividade_id, mes)
);
select app.padronizar('previsto_mensal');

create table reprogramacoes (                            -- reprogramações numeradas, com motivo e histórico
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  obra_id uuid not null references obras(id) on delete cascade,
  numero int not null check (numero >= 1),
  motivo text not null,
  data date not null default current_date,
  meses_fechados int not null default 0,                 -- meses que recebem o realizado
  unique (obra_id, numero)
);
select app.padronizar('reprogramacoes', true);           -- fechado_em = aprovada (só Administrador)

create table reprogramado_mensal (
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  reprogramacao_id uuid not null references reprogramacoes(id) on delete cascade,
  atividade_id uuid not null references eap_itens(id) on delete cascade,
  mes date not null check (extract(day from mes) = 1),
  pct numeric(7,4) not null check (pct >= 0 and pct <= 100),
  unique (reprogramacao_id, atividade_id, mes)
);
select app.padronizar('reprogramado_mensal');

-- Trava de 100% por atividade, conferida no COMMIT (permite salvar a distribuição inteira numa transação).
create or replace function app.conferir_100() returns trigger language plpgsql as $$
declare
  v_pai uuid; v_ativ uuid; v_soma numeric; v_n int; v_col text;
begin
  if app.restaurando() then return null; end if;
  v_col := case tg_table_name when 'previsto_mensal' then 'linha_base_id' else 'reprogramacao_id' end;
  v_pai := (to_jsonb(coalesce(new, old))->>v_col)::uuid;
  v_ativ := (coalesce(new, old)).atividade_id;
  execute format('select coalesce(sum(pct), 0), count(*) from %I where %I = $1 and atividade_id = $2', tg_table_name, v_col)
    into v_soma, v_n using v_pai, v_ativ;
  if v_n > 0 and abs(v_soma - 100) > 0.01 then
    raise exception 'A distribuição mensal da atividade soma %; deve fechar 100%%.', round(v_soma, 2)::text || '%' using errcode = 'P0001';
  end if;
  return null;
end $$;
create constraint trigger conferir_100 after insert or update or delete on previsto_mensal
  deferrable initially deferred for each row execute function app.conferir_100();
create constraint trigger conferir_100 after insert or update or delete on reprogramado_mensal
  deferrable initially deferred for each row execute function app.conferir_100();

-- Linha de base aprovada e reprogramação aprovada ficam congeladas.
create or replace function app.bloquear_filho_congelado() returns trigger language plpgsql as $$
declare v_pai uuid; v_fechado timestamptz;
begin
  if app.restaurando() then return coalesce(new, old); end if;
  if tg_table_name in ('previsto_mensal', 'linha_base_itens') then
    v_pai := (coalesce(new, old)).linha_base_id;
    select fechado_em into v_fechado from linhas_base where id = v_pai;
  else
    v_pai := (coalesce(new, old)).reprogramacao_id;
    select fechado_em into v_fechado from reprogramacoes where id = v_pai;
  end if;
  if v_fechado is not null then raise exception 'Linha de base ou reprogramação aprovada está congelada.'; end if;
  return coalesce(new, old);
end $$;
create trigger congelado before insert or update or delete on previsto_mensal for each row execute function app.bloquear_filho_congelado();
create trigger congelado before insert or update or delete on linha_base_itens for each row execute function app.bloquear_filho_congelado();
create trigger congelado before insert or update or delete on reprogramado_mensal for each row execute function app.bloquear_filho_congelado();

-- Aprovação (só Administrador — escopo "Perfis"): congela a linha de base ou a reprogramação.
create or replace function public.aprovar_cronograma(p_tabela text, p_id uuid, p_parecer text) returns void
language plpgsql set search_path = public as $$
declare v_cond uuid; v_obra uuid;
begin
  if p_tabela not in ('linhas_base', 'reprogramacoes') then raise exception 'Tabela inválida.'; end if;
  execute format('select condominio_id, obra_id from %I where id = $1', p_tabela) into v_cond, v_obra using p_id;
  if v_cond is null then raise exception 'Registro não encontrado.'; end if;
  if not (app.eh_admin() and app.tem_acesso(v_cond)) then raise exception 'Somente o Administrador aprova linha de base e reprogramação.'; end if;
  insert into aprovacoes (condominio_id, tipo, entidade, entidade_id, parecer)
  values (v_cond, case when p_tabela = 'linhas_base' then 'linha_base'::tipo_aprovacao else 'reprogramacao'::tipo_aprovacao end, p_tabela, p_id, p_parecer);
  execute format('update %I set fechado_em = now() where id = $1 and fechado_em is null', p_tabela) using p_id;
end $$;
