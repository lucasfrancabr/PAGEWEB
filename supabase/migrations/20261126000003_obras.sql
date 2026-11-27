-- =====================================================================================
-- 0003 — Obras: classificação, executor (Anexo A), diretrizes (4 a–h), plano de reforma (5.1 a–n),
-- comunicado formal com ciência, ficha simplificada de manutenção, alteração de escopo (5.2.4),
-- e o fluxo do Anexo B com bloqueio de avanço sem aprovação.
-- =====================================================================================

create table ref_16280_anexo_a (                         -- 16280 Anexo A, Tabela A.1 (catálogo global)
  codigo text primary key,
  sistema text not null,
  atividade text not null,
  executor executor_tipo not null
);

create table obras (
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete restrict,
  titulo text not null,
  descricao text,
  classificacao classificacao_obra not null,             -- 16280 3.5; 5674 4.1.3 (classificação obrigatória)
  origem origem_obra not null default 'outra',           -- escopo B1
  origem_id uuid,                                        -- inspeção/solicitação/ocorrência de origem
  executor_exigido executor_tipo,                        -- 5674 4.1.5; 16280 Anexo A
  executor_sugerido executor_tipo,                       -- sugestão automática pelo Anexo A
  executor_justificativa text,                           -- obrigatório quando diverge da sugestão
  contratada_id uuid references contatos(id),
  responsavel_tecnico text,                              -- 16280 5.1 k
  art_numero text,                                       -- 16280 5.1 k
  inicio_previsto date,
  termino_previsto date,
  dia_fechamento_medicao int not null default 5,         -- escopo "Fechamento" (padrão 05)
  criterio_peso criterio_peso not null default 'valor',  -- escopo "Decisões pendentes": por valor, com igual disponível
  valor_contrato numeric(14,2),
  bdi_pct numeric(6,2) not null default 0,               -- escopo B6
  etapa etapa_obra not null default 'escopo',            -- 16280 Anexo B
  situacao situacao_obra not null default 'planejada',   -- 16280 5.2.4 (Suspensa)
  publicar_morador boolean not null default false,       -- 16280 6.1.1 e
  check (termino_previsto is null or inicio_previsto is null or termino_previsto >= inicio_previsto),
  check (executor_exigido is null or executor_sugerido is null or executor_exigido = executor_sugerido
         or length(coalesce(executor_justificativa, '')) > 0)
);
select app.padronizar('obras', true);
comment on table obras is 'Obra de manutenção ou reforma (16280 3.5). Etapas do Anexo B só avançam por avancar_etapa().';

create table obra_sistemas (                             -- sistemas afetados + item do Anexo A escolhido
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  obra_id uuid not null references obras(id) on delete cascade,
  sistema_id uuid not null references sistemas(id),
  anexo_a_codigo text references ref_16280_anexo_a(codigo),
  unique (obra_id, sistema_id, anexo_a_codigo)
);
select app.padronizar('obra_sistemas');

create table obra_locais (                               -- escopo B1: locais
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  obra_id uuid not null references obras(id) on delete cascade,
  local_id uuid not null references locais(id),
  unique (obra_id, local_id)
);
select app.padronizar('obra_locais');

create table obra_diretrizes (                           -- 16280 4 a–h
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  obra_id uuid not null references obras(id) on delete cascade,
  item char(1) not null check (item between 'a' and 'h'),
  atendido boolean not null default false,
  evidencia text,
  observacao text,
  unique (obra_id, item)
);
select app.padronizar('obra_diretrizes');

create type status_plano as enum ('rascunho', 'completo', 'comunicado');
create table planos_reforma (                            -- 16280 5.1 (elaborado por profissional habilitado)
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  obra_id uuid not null references obras(id) on delete cascade,
  versao int not null default 1,
  profissional text not null,                            -- profissional habilitado (Sisteng)
  art_numero text,
  status status_plano not null default 'rascunho',
  unique (obra_id, versao)
);
select app.padronizar('planos_reforma', true);

create table plano_reforma_itens (                       -- 16280 5.1 a–n
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  plano_id uuid not null references planos_reforma(id) on delete cascade,
  item char(1) not null check (item between 'a' and 'n'),
  conteudo text,
  dados jsonb not null default '{}'::jsonb,              -- f: {"db_max": 85}; g: {"materiais": [...]}; m: {"local": "..."}
  completo boolean not null default false,
  unique (plano_id, item),
  check (not completo or length(trim(coalesce(conteudo, ''))) > 0)
);
select app.padronizar('plano_reforma_itens');

create type tipo_comunicado as enum ('plano_reforma', 'retomada', 'ficha_manutencao');
create table comunicados_formais (                       -- 16280 5.1 (comunicado ao responsável legal antes do início); 5.2.4 (retomada)
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  obra_id uuid references obras(id) on delete cascade,
  reforma_unidade_id uuid,                               -- FK adicionada em 0007
  plano_id uuid references planos_reforma(id),
  tipo tipo_comunicado not null,
  destinatario text not null,                            -- síndico / responsável legal
  enviado_em timestamptz not null default now(),
  meio text not null default 'Plataforma (PDF)',
  ciencia_em timestamptz,                                -- registro da ciência
  ciencia_por text,
  check (num_nonnulls(obra_id, reforma_unidade_id) = 1),
  check (ciencia_em is null or ciencia_em >= enviado_em)
);
select app.padronizar('comunicados_formais', true);

create table fichas_manutencao (                         -- escopo B2: ficha simplificada; 5674 6.2.1
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  obra_id uuid not null unique references obras(id) on delete cascade,
  escopo text not null,
  riscos text,
  isolamento text,
  interferencia_uso text,                                -- 5674 5.1 l
  observacoes text
);
select app.padronizar('fichas_manutencao', true);

create table alteracoes_escopo (                         -- 16280 5.2.4
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  obra_id uuid references obras(id) on delete cascade,
  reforma_unidade_id uuid,                               -- FK em 0007
  descricao text not null,
  constatada_em timestamptz not null default now(),
  nova_analise text,
  analisada_em timestamptz,
  comunicado_id uuid references comunicados_formais(id),
  retomada_em timestamptz,
  check (num_nonnulls(obra_id, reforma_unidade_id) = 1)
);
select app.padronizar('alteracoes_escopo', true);

-- Cria os 8 itens de diretriz ao cadastrar uma reforma.
create or replace function app.criar_diretrizes() returns trigger language plpgsql as $$
begin
  if app.restaurando() then return null; end if;
  if new.classificacao = 'reforma' then
    insert into obra_diretrizes (condominio_id, obra_id, item)
    select new.condominio_id, new.id, chr(x) from generate_series(ascii('a'), ascii('h')) x
    on conflict do nothing;
  end if;
  return null;
end $$;
create trigger criar_diretrizes after insert on obras for each row execute function app.criar_diretrizes();

-- Cria os 14 itens ao criar um plano.
create or replace function app.criar_itens_plano() returns trigger language plpgsql as $$
begin
  if app.restaurando() then return null; end if;
  insert into plano_reforma_itens (condominio_id, plano_id, item)
  select new.condominio_id, new.id, chr(x) from generate_series(ascii('a'), ascii('n')) x
  on conflict do nothing;
  return null;
end $$;
create trigger criar_itens_plano after insert on planos_reforma for each row execute function app.criar_itens_plano();

-- ---------- Condições do fluxo (Anexo B) -----------------------------------------------
create or replace function app.plano_completo_com_ciencia(p_obra uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from planos_reforma p
    where p.obra_id = p_obra
      and (select count(*) from plano_reforma_itens i where i.plano_id = p.id and i.completo) = 14
      and exists (select 1 from comunicados_formais c
                  where c.plano_id = p.id and c.tipo = 'plano_reforma' and c.ciencia_em is not null))
$$;

-- Pendências para a próxima passagem; vazio = pode avançar.
create or replace function public.pendencias_etapa(p_obra uuid) returns text[]
language plpgsql stable set search_path = public as $$
declare
  o obras;
  r text[] := '{}';
  v_reforma boolean;
begin
  select * into o from obras where id = p_obra;
  if not found then raise exception 'Obra não encontrada ou sem acesso.'; end if;
  v_reforma := o.classificacao = 'reforma';
  if o.situacao = 'suspensa' then r := r || 'Obra suspensa por alteração de escopo (16280 5.2.4): retome antes de avançar.'::text; end if;

  case o.etapa
  when 'escopo' then
    if not exists (select 1 from obra_sistemas where obra_id = p_obra) then r := r || 'Informe ao menos um sistema afetado.'::text; end if;
    if o.executor_exigido is null then r := r || 'Defina o executor exigido (5674 4.1.5; 16280 Anexo A).'::text; end if;
    if o.inicio_previsto is null or o.termino_previsto is null then r := r || 'Informe o prazo previsto.'::text; end if;
  when 'requisitos' then
    if v_reforma then
      if exists (select 1 from obra_diretrizes where obra_id = p_obra and not atendido) then
        r := r || 'Há diretrizes do item 4 (a–h) não atendidas.'::text;
      end if;
    elsif not exists (select 1 from fichas_manutencao where obra_id = p_obra) then
      r := r || 'Preencha a ficha simplificada de manutenção.'::text;
    end if;
  when 'plano' then
    if v_reforma then
      if not app.plano_completo_com_ciencia(p_obra) then
        r := r || 'Plano de reforma sem os 14 itens completos ou sem ciência do síndico (16280 5.1).'::text;
      end if;
    elsif not exists (select 1 from fichas_manutencao where obra_id = p_obra and fechado_em is not null) then
      r := r || 'Feche (aprove) a ficha de manutenção.'::text;
    end if;
    if not exists (select 1 from eap_itens where obra_id = p_obra and tipo = 'atividade') then
      r := r || 'Monte o cronograma (16280 5.1 i).'::text;
    end if;
  when 'liberacao' then
    if not exists (select 1 from v_frentes_status where obra_id = p_obra and liberada) then
      r := r || 'Nenhuma frente liberada (5674 6.2.1–6.2.3; 16280 5.2.1, 5.2.2).'::text;
    end if;
  when 'execucao_encerramento' then
    if v_reforma and not exists (select 1 from encerramentos where obra_id = p_obra and termo_encerramento_em is not null) then
      r := r || 'Emita o termo de encerramento (16280 6.1.3).'::text;
    end if;
  when 'documentacao' then
    null;
  when 'concluida' then
    r := r || 'A obra já está concluída.'::text;
  end case;
  return r;
end $$;

-- Única forma de mudar a etapa: registra a aprovação e avança uma posição.
create or replace function public.avancar_etapa(p_obra uuid, p_parecer text) returns etapa_obra
language plpgsql set search_path = public as $$
declare
  o obras;
  v_pend text[];
  v_para etapa_obra;
begin
  select * into o from obras where id = p_obra for update;
  if not found then raise exception 'Obra não encontrada ou sem acesso.'; end if;
  if not app.pode_planejar(o.condominio_id) then raise exception 'Somente Engenheiro ou Administrador aprova passagem de etapa.'; end if;
  if length(trim(coalesce(p_parecer, ''))) < 3 then raise exception 'Informe o parecer da aprovação.'; end if;
  v_pend := public.pendencias_etapa(p_obra);
  if array_length(v_pend, 1) > 0 then
    raise exception 'Não é possível avançar: %', array_to_string(v_pend, ' | ') using errcode = 'P0001';
  end if;
  v_para := (enum_range(o.etapa, null))[2];
  insert into aprovacoes (condominio_id, tipo, entidade, entidade_id, de, para, parecer)
  values (o.condominio_id, 'etapa_obra', 'obras', p_obra, o.etapa::text, v_para::text, p_parecer);
  perform set_config('app.avancando_etapa', 'on', true);
  update obras set etapa = v_para,
    situacao = case when v_para = 'execucao_encerramento' then 'em_andamento'
                    when v_para in ('documentacao', 'concluida') then 'encerrada'
                    else situacao end
  where id = p_obra;
  perform set_config('app.avancando_etapa', 'off', true);
  return v_para;
end $$;

create or replace function app.proteger_etapa() returns trigger language plpgsql as $$
begin
  if app.restaurando() then return new; end if;
  if new.etapa is distinct from old.etapa and coalesce(current_setting('app.avancando_etapa', true), '') <> 'on' then
    raise exception 'A etapa só muda por avancar_etapa(), com aprovação registrada (16280 Anexo B).';
  end if;
  if new.situacao is distinct from old.situacao and coalesce(current_setting('app.avancando_etapa', true), '') <> 'on'
     and coalesce(current_setting('app.suspensao', true), '') <> 'on' then
    raise exception 'A situação da obra muda pelo fluxo (avançar etapa, suspender ou retomar).';
  end if;
  return new;
end $$;
create trigger proteger_etapa before update on obras for each row execute function app.proteger_etapa();

-- 16280 5.2.4: alteração de escopo suspende a obra imediatamente.
create or replace function public.suspender_por_alteracao(p_obra uuid, p_descricao text) returns uuid
language plpgsql set search_path = public as $$
declare o obras; v_id uuid;
begin
  select * into o from obras where id = p_obra for update;
  if not found or not app.pode_planejar(o.condominio_id) then raise exception 'Sem acesso.'; end if;
  insert into alteracoes_escopo (condominio_id, obra_id, descricao) values (o.condominio_id, p_obra, p_descricao) returning id into v_id;
  perform set_config('app.suspensao', 'on', true);
  update obras set situacao = 'suspensa' where id = p_obra;
  perform set_config('app.suspensao', 'off', true);
  return v_id;
end $$;

-- Retomada: exige nova análise e comunicado com ciência (16280 5.2.4).
create or replace function public.retomar_obra(p_alteracao uuid, p_parecer text) returns void
language plpgsql set search_path = public as $$
declare a alteracoes_escopo; o obras;
begin
  select * into a from alteracoes_escopo where id = p_alteracao for update;
  if not found or a.obra_id is null then raise exception 'Alteração não encontrada.'; end if;
  select * into o from obras where id = a.obra_id for update;
  if not app.pode_planejar(o.condominio_id) then raise exception 'Sem acesso.'; end if;
  if a.analisada_em is null or a.nova_analise is null then raise exception 'Registre a nova análise do profissional habilitado.'; end if;
  if a.comunicado_id is null or not exists (select 1 from comunicados_formais where id = a.comunicado_id and ciencia_em is not null) then
    raise exception 'A retomada exige comunicado formal com ciência do responsável legal (16280 5.2.4).';
  end if;
  insert into aprovacoes (condominio_id, tipo, entidade, entidade_id, parecer) values (o.condominio_id, 'retomada_obra', 'obras', o.id, p_parecer);
  update alteracoes_escopo set retomada_em = now() where id = p_alteracao;
  perform set_config('app.suspensao', 'on', true);
  update obras set situacao = case when etapa >= 'execucao_encerramento' then 'em_andamento'::situacao_obra else 'planejada'::situacao_obra end where id = o.id;
  perform set_config('app.suspensao', 'off', true);
end $$;
