-- =====================================================================================
-- 0007 — Gestão do condomínio (escopo Módulos A2–A9). Telas em demonstração na Etapa 1.
-- =====================================================================================

-- ---------- Catálogos globais das normas ------------------------------------------------
create table ref_5674_a1 (                               -- 5674 Anexo A, Tabela A.1
  codigo text primary key,
  periodicidade text not null,
  periodicidade_dias int not null,
  sistema text not null,
  elemento text,
  atividade text not null,
  executores executor_tipo[] not null
);
create table ref_14037_anexo_a (                         -- 14037 Anexo A, Tabela A.1
  codigo text primary key,
  documento text not null,
  fornecimento text not null,
  renovacao text not null,
  periodicidade_meses int,
  verificar_legislacao boolean not null default false
);

-- ---------- A2 Manual (14037 4.2 Tabela 1; 5.7.6) ------------------------------------------
create table manual_versoes (
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  versao text not null,
  data date not null,
  descricao text,
  responsavel_tecnico text not null,                     -- 14037 5.7.6 c
  status text not null default 'vigente' check (status in ('vigente', 'fora_de_utilizacao')),  -- 14037 5.7.6 d
  unique (condominio_id, versao)
);
select app.padronizar('manual_versoes', true);
create unique index manual_uma_vigente on manual_versoes (condominio_id) where status = 'vigente';

create table manual_capitulos (
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  versao_id uuid not null references manual_versoes(id) on delete cascade,
  numero int not null check (numero between 1 and 7),
  titulo text not null,
  subdivisoes jsonb not null default '[]'::jsonb,        -- [{"titulo": "...", "texto": "..."}]
  unique (versao_id, numero)
);
select app.padronizar('manual_capitulos');

create table manual_encartes (                           -- 14037 5.7.6 b; 16280 6.1.3 a, d
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  versao_id uuid not null references manual_versoes(id),
  obra_id uuid references obras(id),
  titulo text not null,
  capitulos_alterados int[] not null,
  itens_revisados text,
  status text not null default 'pendente' check (status in ('pendente', 'emitido')),
  emitido_em date
);
select app.padronizar('manual_encartes', true);
alter table encerramentos add constraint encerramentos_encarte_fk foreign key (encarte_manual_id) references manual_encartes(id);

-- ---------- A3 Programa de manutenção (5674 4.3) ------------------------------------------
create table programa_versoes (
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  versao int not null,
  descricao text,
  unique (condominio_id, versao)
);
select app.padronizar('programa_versoes', true);         -- fechado_em = aprovado (Administrador)

create table programa_atividades (                       -- 5674 4.3.3 a–g
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  versao_id uuid not null references programa_versoes(id) on delete cascade,
  sistema_id uuid not null references sistemas(id),      -- a
  ref_codigo text references ref_5674_a1(codigo),
  elemento text,
  atividade text not null,                               -- b
  periodicidade_dias int not null check (periodicidade_dias > 0),   -- c
  tipo text not null check (tipo in ('rotineira', 'preventiva', 'inspecao')),
  executor executor_tipo not null,                       -- d; 4.1.5
  documento_referencia text,                             -- e
  comprovacao text,                                      -- e
  modo_verificacao text,                                 -- f
  custo_estimado numeric(12,2) not null default 0,       -- g
  inicio_referencia date not null,
  origem_obra_id uuid references obras(id)               -- 16280 5.3: atividades acrescentadas no encerramento
);
select app.padronizar('programa_atividades');

-- ---------- A4 Plano anual e previsão orçamentária (5674 5.1, 5.2) ---------------------------
create table planos_anuais (
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  ano int not null,
  status text not null default 'elaboracao' check (status in ('elaboracao', 'aprovado')),
  reserva_corretiva_pct numeric(5,2) not null,
  contingencia_pct numeric(5,2) not null default 0,     -- 5.1 c
  ata_data date,                                         -- 5.2: deliberações em ata
  ata_descricao text,
  unique (condominio_id, ano)
);
select app.padronizar('planos_anuais', true);

create table plano_ocorrencias (
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  plano_id uuid not null references planos_anuais(id) on delete cascade,
  programa_atividade_id uuid references programa_atividades(id),
  obra_id uuid references obras(id),
  tipo text not null check (tipo in ('rotineira', 'preventiva', 'inspecao', 'corretiva', 'obra')),
  descricao text not null,
  data_prevista date not null,
  custo_previsto numeric(12,2) not null default 0,
  afeta_uso boolean not null default false               -- aparece nos avisos do morador (5674 5.1 l)
);
create index on plano_ocorrencias (condominio_id, data_prevista);
select app.padronizar('plano_ocorrencias');

-- ---------- A5 Execução e livro de registro (5674 Anexos B e C) ----------------------------
create table execucoes (
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  ocorrencia_id uuid not null unique references plano_ocorrencias(id) on delete cascade,
  data_conclusao date not null,
  hora_inicio time, hora_fim time,                       -- C.2–C.4
  itens jsonb not null default '[]'::jsonb,              -- [{"item": "...", "status": "ok|nok|na"}]
  corretivas_decorrentes text,
  proxima_verificacao date,
  responsavel_servico text not null,
  empresa_id uuid references contatos(id),
  responsavel_condominio text,
  custo_real numeric(12,2) not null default 0            -- C.1 custos
);
select app.padronizar('execucoes', true);

create view v_livro_registro with (security_invoker = true) as   -- 5674 Tabela C.1
select e.id, e.condominio_id, s.nome as sistema, oc.descricao as atividade, e.data_conclusao as data_realizacao,
       e.responsavel_servico as responsavel, oc.data_prevista as prazo, e.custo_real as custos, oc.tipo,
       (e.data_conclusao - oc.data_prevista) as dias_atraso
  from execucoes e
  join plano_ocorrencias oc on oc.id = e.ocorrencia_id
  left join programa_atividades pa on pa.id = oc.programa_atividade_id
  left join sistemas s on s.id = pa.sistema_id;

-- ---------- A6 Inspeções (5674 4.2; 14037 5.6.3) ---------------------------------------------
create table inspecoes (
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  tipo text not null check (tipo in ('predial', 'periodica', 'extraordinaria')),
  data date not null,
  profissional text not null,
  art text,
  roteiro jsonb not null default '[]'::jsonb,            -- 4.2.2 a
  laudo_path text,                                       -- 14037 5.6.3.2
  resumo text
);
select app.padronizar('inspecoes', true);

create table inspecao_achados (                          -- 4.2.3 a–d
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  inspecao_id uuid not null references inspecoes(id) on delete cascade,
  sistema_id uuid references sistemas(id),
  local text,
  degradacao text not null,                              -- a
  perda_desempenho text,                                 -- b
  acao_recomendada text not null,                        -- c
  prioridade text not null check (prioridade in ('alta', 'media', 'baixa')),
  prognostico text,                                      -- d
  foto_path text,
  destino text check (destino in ('nao_conformidade', 'corretiva', 'obra', 'monitorar')),
  obra_id uuid references obras(id)
);
select app.padronizar('inspecao_achados');

-- ---------- A7 Solicitações (5674 4.2.2 c; 4.1.6 c) — LGPD: só a unidade, sem nome ------------
create table solicitacoes (
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  unidade text not null,
  sistema_id uuid references sistemas(id),
  descricao text not null,
  canal text not null check (canal in ('portaria', 'whatsapp', 'sindico', 'outro')),
  urgencia text not null check (urgencia in ('baixa', 'media', 'alta')),
  emergencia boolean not null default false,
  recebida_em timestamptz not null,
  primeira_resposta_em timestamptz,
  concluida_em timestamptz,
  responsavel text,
  foto_path text
);
select app.padronizar('solicitacoes', true);

-- ---------- A8 Reformas das unidades (16280 5.2, 6.1, 6.2) ------------------------------------
create table reformas_unidade (
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  unidade text not null,
  descricao text not null,
  afeta_estrutura boolean not null default false,        -- destacadas (escopo A8)
  afeta_vedacao boolean not null default false,
  afeta_sistemas boolean not null default false,
  status text not null default 'recebida' check (status in ('recebida', 'em_analise', 'aprovada', 'em_andamento', 'suspensa', 'encerrada', 'reprovada')),
  plano_recebido_em date not null,
  art text,
  profissional_proprietario text,
  parecer_em date,
  parecer text,
  autorizacao_sindico_em date,
  inicio date, fim date,
  termo_encerramento_em date,
  orientacao_manual_em date                              -- 16280 6.2.3
);
select app.padronizar('reformas_unidade', true);

create table reforma_unidade_itens (                     -- 16280 5.1 a–n conferidos
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  reforma_id uuid not null references reformas_unidade(id) on delete cascade,
  item char(1) not null check (item between 'a' and 'n'),
  entregue boolean not null default false,
  observacao text,
  unique (reforma_id, item)
);
select app.padronizar('reforma_unidade_itens');

alter table comunicados_formais add constraint comunicados_reforma_fk foreign key (reforma_unidade_id) references reformas_unidade(id) on delete cascade;
alter table alteracoes_escopo add constraint alteracoes_reforma_fk foreign key (reforma_unidade_id) references reformas_unidade(id) on delete cascade;
alter table autorizacoes_acesso add constraint autorizacoes_reforma_fk foreign key (reforma_unidade_id) references reformas_unidade(id) on delete cascade;

-- Autorização efetiva também considera a reforma de unidade suspensa (16280 5.2.4).
create or replace view v_autorizacoes_efetivas with (security_invoker = true) as
select a.*,
       t.nome as trabalhador_nome, t.funcao as trabalhador_funcao, t.aso_validade, t.empresa_id,
       (a.status = 'ativa'
         and app.hoje(a.condominio_id) between a.validade_inicio and a.validade_fim
         and coalesce(o.situacao::text, '') <> 'suspensa'
         and coalesce(ru.status, '') <> 'suspensa'
         and (a.tipo = 'insumo' or (t.aso_validade is not null and t.aso_validade >= app.hoje(a.condominio_id)))) as efetiva,
       case
         when a.status = 'cancelada' then 'Cancelada'
         when coalesce(o.situacao::text, '') = 'suspensa' or coalesce(ru.status, '') = 'suspensa' then 'Obra suspensa (16280 5.2.4)'
         when a.tipo = 'trabalhador' and (t.aso_validade is null or t.aso_validade < app.hoje(a.condominio_id)) then 'ASO vencido'
         when app.hoje(a.condominio_id) < a.validade_inicio then 'Ainda não vigente'
         when app.hoje(a.condominio_id) > a.validade_fim then 'Validade encerrada'
         else null
       end as motivo_bloqueio
  from autorizacoes_acesso a
  left join obras o on o.id = a.obra_id
  left join reformas_unidade ru on ru.id = a.reforma_unidade_id
  left join trabalhadores t on t.id = a.trabalhador_id;

-- ---------- A9 Documentos legais e arquivo (14037 5.7.4; 5674 7; 16280 7) ------------------------
create table documentos_legais (
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  ref_codigo text references ref_14037_anexo_a(codigo),
  documento text not null,
  aplicavel boolean not null default true,
  presente boolean not null default false,
  emissao date,
  validade date,
  periodicidade_meses int,                               -- configurável ("verificar legislação")
  responsavel_renovacao text,
  qualificacao_responsavel text,                         -- 5674 7.1 h
  arquivo_path text
);
select app.padronizar('documentos_legais', true);

create table arquivo_registros (                         -- 5674 7.2 Figura 1; 7.4
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  fase text not null check (fase in ('manual', 'programa', 'contratacao', 'execucao', 'arquivo')),
  titulo text not null,
  tipo_documento text not null,
  obra_id uuid references obras(id),
  arquivo_path text,
  disponivel_condomino boolean not null default true    -- 5674 7.4; 16280 7.1: lista na página do morador (sem o arquivo)
);
select app.padronizar('arquivo_registros', true);

create table checklist_7_1 (                             -- 5674 7.1 a–k
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  item char(1) not null check (item between 'a' and 'k'),
  presente boolean not null default false,
  evidencia text,
  unique (condominio_id, item)
);
select app.padronizar('checklist_7_1');

create table dossies (                                   -- 14037 5.7.4.5 a; 5674 7.4; 16280 7.1
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  sindico_anterior text not null,
  sindico_sucessor text not null,
  gerado_em date not null,
  recebido_em date
);
select app.padronizar('dossies', true);

create table dossie_itens (                              -- protocolo item a item
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  dossie_id uuid not null references dossies(id) on delete cascade,
  ordem int not null,
  descricao text not null,
  entregue boolean not null default true,
  recebido boolean not null default false
);
select app.padronizar('dossie_itens');
