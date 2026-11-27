-- =====================================================================================
-- 0002 — Edificação, gestões, locais, sistemas, componentes, garantias, contatos.
-- Escopo Módulos A1; NBR 5674 4.1.1, 4.1.2 d; NBR 14037 5.2, 5.3, 5.4; NBR 17170.
-- =====================================================================================

create table gestoes (                                   -- escopo A1: síndico e gestão vigente
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  sindico text not null,
  conselho text[],
  inicio date not null,
  fim date,
  check (fim is null or fim >= inicio)
);
select app.padronizar('gestoes');

create type tipo_local as enum ('torre', 'pavimento', 'fachada', 'area_comum', 'cobertura', 'subsolo', 'outro');
create table locais (                                    -- 5674 4.1.1; filtros "local" da página do morador
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  parent_id uuid references locais(id) on delete cascade,
  tipo tipo_local not null,
  nome text not null,
  ordem int not null default 0
);
select app.padronizar('locais');

create table sistemas (                                  -- 5674 4.1.1 c; 14037 3.7, 5.3 c, f
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  nome text not null,
  categoria text not null,                               -- subdivisões do cap. 5 da Tabela 1 (14037) / sistemas da Tabela A.1 (5674)
  descricao text,
  carga_maxima text,                                     -- 14037 5.3 d, e (cargas elétricas/estruturais admissíveis)
  especificacoes text,                                   -- 14037 5.3 g (componentes de acabamento)
  ordem int not null default 0,
  unique (condominio_id, nome)
);
select app.padronizar('sistemas');

create table componentes (                               -- 14037 3.1; 5674 4.3.1 (elementos, componentes, equipamentos)
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  sistema_id uuid not null references sistemas(id) on delete cascade,
  nome text not null,
  fabricante text,
  especificacao text
);
select app.padronizar('componentes');

create type tipo_contato as enum ('fornecedor', 'projetista', 'utilidade_publica', 'contratada', 'emergencia');
create table contatos (                                  -- 14037 5.4.1 fornecedores, 5.4.2 projetistas, 5.4.3 concessionárias
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  tipo tipo_contato not null,
  nome text not null,
  especialidade text,
  cnpj text,
  telefone text,
  email text,
  sistemas uuid[],                                       -- sistemas atendidos
  publicar_morador boolean not null default false        -- só concessionárias/emergência vão para a página do morador
);
select app.padronizar('contatos');

create table garantias (                                 -- 14037 5.2.1, 5.2.2 (perda), 5.2.3; NBR 17170; 5674 4.1.2 d
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  sistema_id uuid not null references sistemas(id) on delete cascade,
  componente text,
  prazo_meses int not null check (prazo_meses > 0),
  inicio date not null,
  fim date generated always as ((inicio + make_interval(months => prazo_meses))::date) stored,
  condicoes_perda text not null check (length(trim(condicoes_perda)) > 0),  -- 14037 5.2.2: "deve conter explicitamente"
  contrato_preexistente boolean not null default false,  -- 14037 5.2.1.1
  assistencia_tecnica text,                              -- 14037 5.2.3
  fornecedor_id uuid references contatos(id),
  origem text,                                           -- construtora, obra de reforma, equipamento novo
  termo_path text                                        -- termo de garantia (16280 3.6)
);
select app.padronizar('garantias');
comment on column garantias.condicoes_perda is 'NBR 14037 5.2.2 — condições de perda de garantia, explícitas.';
