-- =====================================================================================
-- 0006 — Acompanhamento da obra (escopo Módulos B3, B6–B14). Telas em demonstração na Etapa 1;
-- tabelas criadas agora para o seed ser coerente (realizado ← medição; histograma real ← efetivo).
-- =====================================================================================

-- ---------- B6 Medição -------------------------------------------------------------
create table medicoes (
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  obra_id uuid not null references obras(id) on delete cascade,
  competencia date not null check (extract(day from competencia) = 1),
  periodo_inicio date not null,
  periodo_fim date not null,                             -- fecha no dia cadastrado (padrão 05)
  observacao text,
  unique (obra_id, competencia)
);
select app.padronizar('medicoes', true);                 -- fechado_em = mês travado; só o Administrador reabre

create table medicao_itens (                             -- memória de cálculo: quantidade medida no mês
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  medicao_id uuid not null references medicoes(id) on delete cascade,
  atividade_id uuid not null references eap_itens(id),
  quantidade numeric(14,3) not null check (quantidade >= 0),
  memoria_calculo text,
  unique (medicao_id, atividade_id)
);
select app.padronizar('medicao_itens');

create or replace function app.bloquear_item_medicao_fechada() returns trigger language plpgsql as $$
begin
  if app.restaurando() then return coalesce(new, old); end if;
  if exists (select 1 from medicoes where id = (coalesce(new, old)).medicao_id and fechado_em is not null)
     and coalesce(current_setting('app.retificando', true), '') <> 'on' then
    raise exception 'Mês de medição fechado — só o Administrador reabre (escopo "Fechamento").';
  end if;
  return coalesce(new, old);
end $$;
create trigger medicao_fechada before insert or update or delete on medicao_itens for each row execute function app.bloquear_item_medicao_fechada();

create or replace function public.reabrir_medicao(p_medicao uuid, p_motivo text) returns void
language plpgsql set search_path = public as $$
declare v_cond uuid;
begin
  select condominio_id into v_cond from medicoes where id = p_medicao;
  if not (app.eh_admin() and app.tem_acesso(v_cond)) then raise exception 'Somente o Administrador reabre um mês fechado.'; end if;
  insert into aprovacoes (condominio_id, tipo, entidade, entidade_id, parecer) values (v_cond, 'reabertura', 'medicoes', p_medicao, p_motivo);
  perform set_config('app.retificando', 'on', true);
  perform set_config('app.motivo', p_motivo, true);
  update medicoes set fechado_em = null where id = p_medicao;
  perform set_config('app.retificando', 'off', true);
end $$;

create type tipo_pagamento as enum ('parcela', 'faturamento_direto');
create table pagamentos (                                -- desembolso do condomínio (base do CPI)
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  obra_id uuid not null references obras(id) on delete cascade,
  data date not null,
  tipo tipo_pagamento not null,
  descricao text not null,
  valor numeric(14,2) not null check (valor > 0)
);
select app.padronizar('pagamentos', true);

-- ---------- B8 Desvios, premissas -----------------------------------------------------
create type causa_desvio as enum ('chuva', 'fornecimento', 'liberacao_area', 'retrabalho', 'mao_de_obra', 'projeto', 'outra');
create table desvios (
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  obra_id uuid not null references obras(id) on delete cascade,
  atividade_id uuid not null references eap_itens(id),
  causa causa_desvio not null,
  dias_impacto int not null default 0,
  justificativa text not null,
  plano_recuperacao text not null,                       -- escopo B8: com plano de recuperação
  status text not null default 'aberto' check (status in ('aberto', 'em_recuperacao', 'encerrado'))
);
select app.padronizar('desvios', true);

create table premissas (                                 -- restrições que dependem do condomínio
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  obra_id uuid not null references obras(id) on delete cascade,
  descricao text not null,
  responsavel text not null,
  data_necessaria date not null,
  data_atendida date,
  atividade_id uuid references eap_itens(id)
);
select app.padronizar('premissas');

-- ---------- B9 Fornecimentos (16280 5.1 m) ----------------------------------------------
create table fornecimentos (
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  obra_id uuid not null references obras(id) on delete cascade,
  material text not null,
  fornecedor_id uuid references contatos(id),
  quantidade numeric(14,3), unidade text,
  data_prevista date not null,
  data_entrega date,
  local_armazenamento text                               -- 16280 5.1 m
);
select app.padronizar('fornecimentos');

create table fornecimento_atividades (
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  fornecimento_id uuid not null references fornecimentos(id) on delete cascade,
  atividade_id uuid not null references eap_itens(id) on delete cascade,
  unique (fornecimento_id, atividade_id)
);
select app.padronizar('fornecimento_atividades');

-- ---------- B10 Mão de obra e clima (semana de quinta a quarta) ----------------------------
create table efetivo_semanal (
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  obra_id uuid not null references obras(id) on delete cascade,
  semana date not null check (extract(isodow from semana) = 4),   -- quinta-feira
  empresa_id uuid references contatos(id),
  funcao text not null,
  quantidade numeric(6,2) not null check (quantidade >= 0),
  hh numeric(8,2) not null check (hh >= 0),
  unique (obra_id, semana, empresa_id, funcao)
);
select app.padronizar('efetivo_semanal');

create table clima_diario (
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  obra_id uuid not null references obras(id) on delete cascade,
  data date not null,
  manha text not null check (manha in ('sol', 'nublado', 'chuva')),
  tarde text not null check (tarde in ('sol', 'nublado', 'chuva')),
  chuva_impeditiva boolean not null default false,
  observacao text,
  unique (obra_id, data)
);
select app.padronizar('clima_diario');

-- ---------- B11 SMS --------------------------------------------------------------------
create table sms_checklists (                            -- NR-18, NR-35, NR-6, NR-10
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  obra_id uuid not null references obras(id) on delete cascade,
  nr text not null check (nr in ('NR-6', 'NR-10', 'NR-18', 'NR-35')),
  data date not null,
  objeto text,                                           -- ex.: balancim torre A
  itens jsonb not null default '[]'::jsonb,              -- [{"item": "...", "ok": true}]
  conforme boolean not null
);
select app.padronizar('sms_checklists', true);

create table dds (
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  obra_id uuid not null references obras(id) on delete cascade,
  data date not null,
  tema text not null,
  participantes int not null check (participantes >= 0),
  foto_path text
);
select app.padronizar('dds', true);

create table epi_entregas (
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  trabalhador_id uuid not null references trabalhadores(id) on delete cascade,
  epi text not null,
  ca text,
  data date not null
);
select app.padronizar('epi_entregas');

create table incidentes (
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  obra_id uuid not null references obras(id) on delete cascade,
  data date not null,
  tipo text not null check (tipo in ('acidente', 'quase_acidente')),
  descricao text not null,
  acoes text not null,
  houve_vitima boolean not null default false
);
select app.padronizar('incidentes', true);

create table residuos (                                  -- 16280 5.1 g, l
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  obra_id uuid not null references obras(id) on delete cascade,
  data date not null,
  classe text not null,                                  -- CONAMA 307
  descricao text,
  quantidade numeric(10,2), unidade text,
  destino text not null,
  mtr text
);
select app.padronizar('residuos', true);

-- ---------- B12 Qualidade e recebimento (16280 5.2.3) ---------------------------------------
create table checklists_servico (
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  obra_id uuid not null references obras(id) on delete cascade,
  atividade_id uuid references eap_itens(id),
  data date not null,
  itens jsonb not null default '[]'::jsonb,
  conforme boolean not null
);
select app.padronizar('checklists_servico', true);

create table recebimentos_etapa (
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  obra_id uuid not null references obras(id) on delete cascade,
  etapa text not null,
  local_id uuid references locais(id),
  data date not null,
  aceite boolean not null,
  observacao text
);
select app.padronizar('recebimentos_etapa', true);

create table nao_conformidades (                         -- 5674 4.1.6 b; 7.5 b (retrabalho)
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  obra_id uuid references obras(id) on delete cascade,
  origem text not null check (origem in ('obra', 'inspecao', 'execucao_programa')),
  descricao text not null,
  responsavel text not null,
  prazo date not null,
  evidencia text,
  registrada_em date not null,
  concluida_em date,
  retrabalho boolean not null default false
);
select app.padronizar('nao_conformidades', true);

-- ---------- B14 Encerramento (16280 6.1.3, 3.6; 5674 6.2.5, 5.3; 14037 5.7.6) ------------
create table encerramentos (
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  obra_id uuid not null unique references obras(id) on delete cascade,
  termo_encerramento_em date,
  garantia_definitiva_em date,
  art_execucao text,
  laudos text,
  autorizacoes_canceladas_em date,
  encarte_manual_id uuid,                                -- FK em 0007
  programa_atualizado boolean not null default false
);
select app.padronizar('encerramentos', true);

-- ---------- B3 Contratação (5674 6.1) --------------------------------------------------------
create table propostas (
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  obra_id uuid not null references obras(id) on delete cascade,
  fornecedor_id uuid not null references contatos(id),
  valor numeric(14,2) not null,
  prazo_dias int,
  conteudo_6_1_1 jsonb not null default '{}'::jsonb,     -- {"a": true, …, "h": false}
  escolhida boolean not null default false,
  termo_garantia_inicial boolean not null default false  -- 16280 3.6
);
select app.padronizar('propostas', true);

create table mapa_cotacao (                              -- 5674 6.1.2 a–f
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  proposta_id uuid not null references propostas(id) on delete cascade,
  criterio char(1) not null check (criterio between 'a' and 'f'),
  nota numeric(4,1) not null check (nota between 0 and 10),
  unique (proposta_id, criterio)
);
select app.padronizar('mapa_cotacao');

-- ---------- B13 Fotos e avisos (16280 1 f; 6.1.1 e; 5.1 f; 5674 5.1 l) ----------------------
create table fotos (
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  obra_id uuid references obras(id) on delete cascade,
  atividade_id uuid references eap_itens(id),
  local_id uuid references locais(id),
  data date not null,
  fase text not null check (fase in ('antes', 'durante', 'depois')),   -- 16280 1 f: estado anterior
  legenda text not null,
  storage_path text not null,
  publicada boolean not null default false
);
select app.padronizar('fotos', true);

create type tipo_aviso as enum ('ruido', 'falta_agua', 'elevador_parado', 'area_interditada', 'preventiva', 'geral');
create table avisos (
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  obra_id uuid references obras(id) on delete cascade,
  tipo tipo_aviso not null,
  titulo text not null,
  texto text not null,
  inicio date not null,
  fim date not null,
  horario text,
  local_id uuid references locais(id),
  sistema_id uuid references sistemas(id),
  publicado boolean not null default false,
  check (fim >= inicio)
);
select app.padronizar('avisos');
