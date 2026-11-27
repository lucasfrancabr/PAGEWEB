-- =====================================================================================
-- 0008 — Página do morador (escopo "Página do morador"): orientações, retrato publicado e
-- views do schema `publico` — as ÚNICAS relações legíveis pelo papel anon.
-- Nunca expõe: valores, medição, pagamentos, orçamento, desvios, NCs, solicitações,
-- reformas de unidades, nomes de trabalhadores (escopo "Não aparece").
-- =====================================================================================

create table orientacoes_morador (                       -- 14037 4.1, 5.7.2; 16280 5.2, 6.2; 5674 8.6 i, j
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  secao text not null check (secao in ('emergencia', 'rotas_fuga', 'antes_reformar', 'uso')),
  chave text not null,                                   -- gas, agua, eletrica, incendio, elevador, …
  titulo text not null,
  texto text not null,                                   -- linguagem simples (14037 4.1.1)
  ordem int not null default 0,
  ref_norma text,
  capitulo_manual int,
  publicado boolean not null default true,
  unique (condominio_id, secao, chave)
);
select app.padronizar('orientacoes_morador');

-- Retrato gerado pelo engenheiro ao "Publicar" (perfil Engenheiro: "publica conteúdo para o morador"),
-- calculado por /lib/calculo. Só percentuais, datas e nomes de etapas/atividades.
create table publicacoes_obra (
  id uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condominios(id) on delete cascade,
  obra_id uuid not null references obras(id) on delete cascade,
  data_corte date not null,
  dados jsonb not null,                                  -- {avanco_geral, etapas[], curva_s[], cronograma[], semana_atual[], proxima_semana[]}
  ativa boolean not null default true
);
create unique index publicacao_ativa_por_obra on publicacoes_obra (obra_id) where ativa;
select app.padronizar('publicacoes_obra');

-- Garante que o retrato só tenha as chaves permitidas (defesa em profundidade).
create or replace function app.validar_publicacao() returns trigger language plpgsql as $$
declare k text;
begin
  for k in select jsonb_object_keys(new.dados) loop
    if k not in ('avanco_geral', 'status_geral', 'etapas', 'curva_s', 'cronograma', 'semana_atual', 'proxima_semana') then
      raise exception 'Chave "%" não é permitida na publicação para o morador.', k;
    end if;
  end loop;
  return new;
end $$;
create trigger validar_publicacao before insert or update on publicacoes_obra for each row execute function app.validar_publicacao();

-- ---------- Views públicas (owner = postgres: leem as tabelas sem RLS, filtrando o permitido) --------
create view publico.condominios as
select c.slug, c.nome, c.cidade, c.uf, c.n_torres, c.n_pavimentos, c.n_unidades, c.ano_entrega,
       c.horario_obras_inicio, c.horario_obras_fim, c.horario_obras_sabado,
       app.hoje(c.id) as data_referencia, c.is_demo
  from condominios c where c.link_ativo;

create view publico.obras as
select c.slug, o.id as obra_id, o.titulo,
       case when o.classificacao = 'reforma' then 'Reforma' else 'Manutenção' end as tipo,
       o.responsavel_tecnico, o.art_numero, o.inicio_previsto, o.termino_previsto,
       case o.situacao when 'suspensa' then 'Suspensa' when 'encerrada' then 'Encerrada'
                       when 'em_andamento' then 'Em andamento' else 'Planejada' end as situacao,
       p.data_corte, p.dados
  from obras o
  join condominios c on c.id = o.condominio_id and c.link_ativo
  join publicacoes_obra p on p.obra_id = o.id and p.ativa
 where o.publicar_morador;

create view publico.avisos as
select c.slug, a.id, a.tipo::text as tipo, a.titulo, a.texto, a.inicio, a.fim, a.horario,
       l.nome as local, s.nome as sistema, o.titulo as obra
  from avisos a
  join condominios c on c.id = a.condominio_id and c.link_ativo
  left join locais l on l.id = a.local_id
  left join sistemas s on s.id = a.sistema_id
  left join obras o on o.id = a.obra_id
 where a.publicado;

-- Dias de ruído vindos do cronograma (16280 5.1 f) — só nome da atividade, datas e horário.
create view publico.ruido as
select c.slug, e.nome as atividade, e.inicio, e.termino, e.ruido_horario as horario, e.ruido_db_max as db_max,
       l.nome as local, o.titulo as obra
  from eap_itens e
  join obras o on o.id = e.obra_id and o.publicar_morador and o.situacao <> 'encerrada'
  join condominios c on c.id = e.condominio_id and c.link_ativo
  left join locais l on l.id = e.local_id
 where e.gera_ruido and e.publicar_morador and e.inicio is not null;

create view publico.fotos as
select c.slug, f.id, f.data, f.fase, f.legenda, f.storage_path, l.nome as local, e.nome as atividade, o.titulo as obra
  from fotos f
  join condominios c on c.id = f.condominio_id and c.link_ativo
  left join locais l on l.id = f.local_id
  left join eap_itens e on e.id = f.atividade_id
  left join obras o on o.id = f.obra_id
 where f.publicada;

create view publico.orientacoes as
select c.slug, m.secao, m.chave, m.titulo, m.texto, m.ordem, m.ref_norma
  from orientacoes_morador m
  join condominios c on c.id = m.condominio_id and c.link_ativo
 where m.publicado;

create view publico.contatos as                         -- só concessionárias e emergência marcadas
select c.slug, k.nome, k.especialidade, k.telefone, k.tipo::text as tipo
  from contatos k
  join condominios c on c.id = k.condominio_id and c.link_ativo
 where k.publicar_morador and k.tipo in ('utilidade_publica', 'emergencia');

-- Manutenção em números (escopo): contagens, sem valores.
create view publico.manutencao_numeros as
select c.slug,
  (select count(*) from execucoes e join plano_ocorrencias oc on oc.id = e.ocorrencia_id
    where e.condominio_id = c.id and oc.tipo = 'preventiva'
      and extract(year from e.data_conclusao) = extract(year from app.hoje(c.id))) as preventivas_concluidas_ano,
  (select count(*) from plano_ocorrencias oc
    where oc.condominio_id = c.id and oc.tipo = 'preventiva'
      and extract(year from oc.data_prevista) = extract(year from app.hoje(c.id))) as preventivas_previstas_ano,
  (select count(*) from inspecoes i
    where i.condominio_id = c.id and extract(year from i.data) = extract(year from app.hoje(c.id))) as inspecoes_ano,
  (select count(*) from documentos_legais d where d.condominio_id = c.id and d.aplicavel) as documentos_aplicaveis,
  (select count(*) from documentos_legais d where d.condominio_id = c.id and d.aplicavel and d.presente
      and (d.validade is null or d.validade >= app.hoje(c.id))) as documentos_em_dia
  from condominios c where c.link_ativo;

create view publico.proximas_manutencoes as
select c.slug, oc.descricao, oc.data_prevista, s.nome as sistema, oc.afeta_uso
  from plano_ocorrencias oc
  join condominios c on c.id = oc.condominio_id and c.link_ativo
  left join programa_atividades pa on pa.id = oc.programa_atividade_id
  left join sistemas s on s.id = pa.sistema_id
  left join execucoes e on e.ocorrencia_id = oc.id
 where oc.tipo in ('preventiva', 'inspecao') and e.id is null
   and oc.data_prevista between app.hoje(c.id) and app.hoje(c.id) + 60;

-- Documentos que o condômino pode solicitar ao síndico (5674 7.4; 16280 7.1) — só os nomes.
create view publico.documentos_disponiveis as
select c.slug, r.fase, r.titulo, r.tipo_documento
  from arquivo_registros r
  join condominios c on c.id = r.condominio_id and c.link_ativo
 where r.disponivel_condomino;

-- ---------- Permissões do schema publico ---------------------------------------------------
grant usage on schema publico to anon, authenticated;
grant select on all tables in schema publico to anon, authenticated;
