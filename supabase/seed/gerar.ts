/**
 * Gerador determinístico do conjunto fictício (escopo "Dados de demonstração fictícios").
 * Coerência garantida por construção e conferida em verificar.ts:
 *  - datas da linha de base vêm do CPM de /lib/calculo; previsto mensal vem das datas;
 *  - realizado vem das medições (quantidade medida ÷ quantidade total);
 *  - histograma real vem do efetivo semanal lançado;
 *  - desvios = atividades "Atrasado" na data de corte;
 *  - plano anual = ocorrências geradas pelas periodicidades do programa.
 */
import {
  acumulado,
  alinharMeses,
  calcularCPM,
  calcularPesos,
  diasUteisEntre,
  distribuirPorDatas,
  ehDiaUtil,
  histogramaPrevisto,
  inicioSemanaQuinta,
  mesDe,
  mesesEntre,
  periodoMedicao,
  primeiroDiaDoMes,
  semanasEntre,
  somarDias,
  statusAtividade,
  acumuladoAte,
} from "../../lib/calculo/index.ts";
import { ANEXO_A_16280, PLANO_5_1 } from "../../lib/normas/nbr16280.ts";
import { TABELA_A1_5674, PERIODICIDADES, DOCUMENTACAO_7_1, PROPOSTA_6_1_1, CRITERIOS_6_1_2 } from "../../lib/normas/nbr5674.ts";
import { ANEXO_A_14037, CAPITULOS_TABELA_1 } from "../../lib/normas/nbr14037.ts";
import { ATIVIDADES, CALENDARIO, DATA_STATUS, DEPENDENCIAS, DESVIOS, GRUPOS, INICIO_OBRA, MES_CORTE, SLUG } from "./cenario.ts";
import { adicionar, arred2, arred3, criarPrng, idDe, type Conjunto, type Linha } from "./util.ts";

export interface UsuariosDemo {
  administrador: { id: string; nome: string };
  engenheiro: { id: string; nome: string };
  campo: { id: string; nome: string };
}

export const BDI = 25;
export const MESES_OBRA = mesesEntre("2026-06", "2027-02");

const COND = idDe("cond:gaivotas");
const OBRA = idDe("obra:fachada");
const OBRA_ELEV = idDe("obra:elevadores");
const c0 = { condominio_id: COND };

export function gerarDemo(u: UsuariosDemo): Conjunto {
  const rnd = criarPrng();
  const c: Conjunto = {};
  const ENG = u.engenheiro.id;
  const ADM = u.administrador.id;
  const CAMPO = u.campo.id;
  const reg = (codigo: string, data: string, resp = ENG, funcao = "Engenheiro responsável", fechado: string | null = null): Linha => ({
    codigo, data_registro: data, responsavel_id: resp, funcao_responsavel: funcao, fechado_em: fechado,
  });

  // ---------- Catálogos das normas -----------------------------------------------------
  c.ref_16280_anexo_a = ANEXO_A_16280.map((i) => ({ codigo: i.codigo, sistema: i.sistema, atividade: i.atividade, executor: i.executor }));
  c.ref_5674_a1 = TABELA_A1_5674.map((i) => ({
    codigo: i.codigo, periodicidade: PERIODICIDADES[i.periodicidade].rotulo, periodicidade_dias: PERIODICIDADES[i.periodicidade].dias,
    sistema: i.sistema, elemento: i.elemento, atividade: i.atividade, executores: i.executores,
  }));
  c.ref_14037_anexo_a = ANEXO_A_14037.map((d) => ({
    codigo: d.codigo, documento: d.documento, fornecimento: d.fornecimento, renovacao: d.renovacao,
    periodicidade_meses: d.periodicidadeMeses, verificar_legislacao: !!d.verificarLegislacao,
  }));

  // ---------- Usuários (perfis e vínculos) ----------------------------------------------
  c.perfis = [
    { id: ADM, nome: u.administrador.nome, papel: "administrador", funcao: "Administrador Sisteng" },
    { id: ENG, nome: u.engenheiro.nome, papel: "engenheiro", funcao: "Engenheiro responsável" },
    { id: CAMPO, nome: u.campo.nome, papel: "campo", funcao: "Técnico de campo" },
  ];
  c.vinculos = [ENG, CAMPO, ADM].map((id) => ({ usuario_id: id, condominio_id: COND }));

  // ---------- Condomínio e edificação (5674 4.1.1; 14037 5.3) ----------------------------
  c.condominios = [{
    id: COND, nome: "Residencial Jardim das Gaivotas (fictício)", slug: SLUG, link_ativo: true, cidade: "Vila Velha", uf: "ES",
    endereco: "Av. das Gaivotas, 1000 — Orla (endereço fictício)", tipologia: "Residencial multifamiliar vertical", uso: "Residencial",
    n_torres: 2, n_pavimentos: 15, n_unidades: 120, ano_entrega: 2009,
    entorno: "Orla marítima: névoa salina, vento forte e corrosão acelerada (5674 4.1.1 d; 4.3.2 k).",
    areas_comuns: ["Piscina", "Quadra poliesportiva", "Salão de festas", "Playground", "Garagem"],
    sistema_construtivo: "Estrutura em concreto armado, vedação em blocos cerâmicos, fachada em pastilhas cerâmicas.",
    horario_obras_inicio: "08:00", horario_obras_fim: "17:00", horario_obras_sabado: "08:00–12:00",
    reserva_corretiva_pct: 10, tolerancia_atencao_pp: 5, dia_fechamento_medicao: 5, is_demo: true, data_referencia: DATA_STATUS,
  }];
  c.gestoes = [
    { ...c0, id: idDe("gestao:2024"), sindico: "Otávio Maresia (fictício)", conselho: ["Lia Correnteza", "Beto Areal"], inicio: "2024-01-01", fim: "2025-12-31" },
    { ...c0, id: idDe("gestao:2026"), sindico: "Helena Gaivota (fictícia)", conselho: ["Caio Ressaca", "Nina Restinga", "Davi Quebra-Mar"], inicio: "2026-01-01", fim: "2027-12-31" },
  ];
  const SINDICA = "Helena Gaivota (fictícia)";

  const local = (chave: string, tipo: string, nome: string, parent: string | null, ordem: number): Linha =>
    ({ ...c0, id: idDe("local:" + chave), tipo, nome, parent_id: parent ? idDe("local:" + parent) : null, ordem });
  c.locais = [
    local("torreA", "torre", "Torre A", null, 1), local("torreB", "torre", "Torre B", null, 2),
    local("fachadaA", "fachada", "Fachada Torre A", "torreA", 1), local("fachadaB", "fachada", "Fachada Torre B", "torreB", 1),
    local("cobertura", "cobertura", "Cobertura", null, 3), local("piscina", "area_comum", "Piscina", null, 4),
    local("salao", "area_comum", "Salão de festas", null, 5), local("quadra", "area_comum", "Quadra poliesportiva", null, 6),
    local("garagem", "subsolo", "Térreo / garagem", null, 7), local("maquinas", "outro", "Casa de máquinas", null, 8),
  ];
  const localPorNome = (nome: string) => c.locais.find((l) => l.nome === nome)!.id as string;

  const SISTEMAS: [string, string, string][] = [
    ["estrutura", "Estrutura", "Fundações e estruturas"],
    ["vedacoes", "Vedações", "Vedações"],
    ["fachada", "Revestimento de fachada", "Revestimentos internos e externos"],
    ["impermeabilizacao", "Impermeabilização", "Coberturas"],
    ["cobertura", "Cobertura", "Coberturas"],
    ["hidro", "Sistemas hidrossanitários", "Sistemas hidrossanitários"],
    ["eletrica", "Instalações elétricas", "Sistemas eletroeletrônicos"],
    ["spda", "SPDA", "SPDA"],
    ["elevadores", "Elevadores", "Sistemas eletroeletrônicos"],
    ["incendio", "Prevenção e combate a incêndio", "Incêndio"],
    ["gerador", "Grupo gerador", "Sistemas eletroeletrônicos"],
    ["esquadrias", "Esquadrias e vidros", "Esquadrias e vidros"],
    ["lazer", "Piscina e lazer", "Jardins, paisagismo e lazer"],
    ["automacao", "Automação, CFTV e portões", "Automação"],
  ];
  c.sistemas = SISTEMAS.map(([k, nome, categoria], i) => ({
    ...c0, id: idDe("sis:" + k), nome, categoria, ordem: i + 1,
    descricao: `Sistema ${nome.toLowerCase()} das áreas comuns (dados fictícios).`,
    carga_maxima: k === "eletrica" ? "Quadros gerais: 225 A por torre" : k === "estrutura" ? "Lajes de cobertura: 300 kgf/m²" : null,
    especificacoes: k === "fachada" ? "Pastilha cerâmica 5x5 cm, argamassa colante AC-III, rejunte flexível" : null,
  }));
  const sis = (k: string) => idDe("sis:" + k);
  c.componentes = [
    { ...c0, id: idDe("comp:elev1"), sistema_id: sis("elevadores"), nome: "Elevadores sociais (2) e de serviço (2)", fabricante: "Elevadores Brisa (fictícia)", especificacao: "Modernizados em 2025" },
    { ...c0, id: idDe("comp:gerador"), sistema_id: sis("gerador"), nome: "Grupo gerador 180 kVA", fabricante: "Energia Orla (fictícia)", especificacao: "Diesel, partida automática" },
    { ...c0, id: idDe("comp:pcf"), sistema_id: sis("incendio"), nome: "Portas corta-fogo P90 (60 un.)", fabricante: null, especificacao: "NBR 11742" },
    { ...c0, id: idDe("comp:bombas"), sistema_id: sis("hidro"), nome: "Bombas de recalque (4)", fabricante: null, especificacao: "Rodízio quinzenal" },
  ];

  const contato = (k: string, tipo: string, nome: string, especialidade: string, telefone: string, publicar = false, sistemas: string[] = []): Linha =>
    ({ ...c0, id: idDe("ct:" + k), tipo, nome, especialidade, cnpj: null, telefone, email: publicar ? null : `${k}@exemplo.invalid`, sistemas: sistemas.map(sis), publicar_morador: publicar });
  c.contatos = [
    contato("construtora", "contratada", "Construtora Maré Alta Ltda. (fictícia)", "Recuperação de fachadas e impermeabilização", "(27) 0000-1001", false, ["fachada", "impermeabilizacao"]),
    contato("proposta2", "fornecedor", "Fachadas Litoral Ltda. (fictícia)", "Revestimentos de fachada", "(27) 0000-1002", false, ["fachada"]),
    contato("proposta3", "fornecedor", "Reforma Capixaba Ltda. (fictícia)", "Reformas prediais", "(27) 0000-1003", false, ["fachada"]),
    contato("elevadores", "fornecedor", "Elevadores Brisa (fictícia)", "Manutenção de elevadores", "(27) 0000-1004", false, ["elevadores"]),
    contato("gerador", "fornecedor", "Energia Orla Serviços (fictícia)", "Manutenção de gerador", "(27) 0000-1005", false, ["gerador"]),
    contato("incendio", "fornecedor", "Proteção Total Incêndio (fictícia)", "Extintores, hidrantes e alarme", "(27) 0000-1006", false, ["incendio"]),
    contato("pragas", "fornecedor", "Controle Restinga (fictícia)", "Desratização e desinsetização", "(27) 0000-1007", false, ["lazer"]),
    contato("reservatorios", "fornecedor", "Águas Claras Higienização (fictícia)", "Limpeza de reservatórios", "(27) 0000-1008", false, ["hidro"]),
    contato("arquitetura", "projetista", "Atelier Duna Arquitetura (fictício)", "Projeto de arquitetura (2007)", "(27) 0000-1009"),
    contato("estrutural", "projetista", "Cálculo Farol Engenharia (fictícia)", "Projeto estrutural (2007)", "(27) 0000-1010"),
    contato("energia", "utilidade_publica", "Concessionária de energia", "Falta de energia", "0800 000 0001 (fictício)", true),
    contato("agua", "utilidade_publica", "Concessionária de água e esgoto", "Falta de água / vazamento na rua", "0800 000 0002 (fictício)", true),
    contato("gas", "utilidade_publica", "Distribuidora de gás", "Vazamento de gás", "0800 000 0003 (fictício)", true),
    contato("bombeiros", "emergencia", "Corpo de Bombeiros", "Incêndio e resgate", "193", true),
    contato("samu", "emergencia", "SAMU", "Emergência médica", "192", true),
    contato("defesa", "emergencia", "Defesa Civil", "Riscos estruturais", "199", true),
    contato("portaria", "emergencia", "Portaria do condomínio", "24 horas", "(27) 0000-1000 (fictício)", true),
  ];
  const ct = (k: string) => idDe("ct:" + k);

  const garantia = (k: string, s: string, componente: string, meses: number, inicio: string, perda: string, origem: string, fornecedor: string | null): Linha =>
    ({ ...c0, id: idDe("gar:" + k), sistema_id: sis(s), componente, prazo_meses: meses, inicio, condicoes_perda: perda, contrato_preexistente: false,
       assistencia_tecnica: "Abrir chamado pelo síndico com fotos; atendimento em até 5 dias úteis.", fornecedor_id: fornecedor ? ct(fornecedor) : null, origem, termo_path: null });
  c.garantias = [
    garantia("estrutura", "estrutura", "Estrutura (segurança e estabilidade)", 60, "2009-06-30", "Alteração estrutural sem análise técnica; sobrecarga acima da prevista no memorial.", "Construtora (2009)", null),
    garantia("fachada-orig", "fachada", "Revestimento cerâmico original", 60, "2009-06-30", "Falta de lavagem trienal e de inspeção da fachada (5674 Tabela A.1).", "Construtora (2009)", null),
    garantia("piscina", "impermeabilizacao", "Impermeabilização da piscina (refeita em 2022)", 60, "2022-04-01", "Falta da verificação anual da impermeabilização e da proteção mecânica (5674 Tabela A.1); perfuração para fixação de equipamentos.", "Serviço de 2022", "construtora"),
    garantia("elevadores", "elevadores", "Modernização dos elevadores", 60, "2025-09-30", "Manutenção mensal fora da empresa habilitada; intervenção de terceiros no quadro de comando.", "Obra de 2025", "elevadores"),
    garantia("gerador", "gerador", "Grupo gerador (motor e alternador)", 24, "2025-03-01", "Falta dos testes quinzenais e da manutenção do contrato.", "Equipamento", "gerador"),
    garantia("spda", "spda", "Captores e descidas do SPDA", 24, "2025-08-01", "Falta da inspeção anual e da medição ôhmica.", "Serviço de 2025", null),
  ];

  // ---------- Calendário ---------------------------------------------------------------
  const CAL = idDe("cal:obra");
  c.calendarios = [{ ...c0, id: CAL, nome: "Calendário de obras do condomínio", dias_semana: CALENDARIO.diasSemana, hora_inicio: "08:00", hora_fim: "17:00" }];
  c.feriados = CALENDARIO.feriados.map((d) => ({ ...c0, id: idDe("fer:" + d), calendario_id: CAL, data: d, descricao: "Feriado" }));

  // ---------- Obras --------------------------------------------------------------------
  const valorContrato = ATIVIDADES.reduce((s, a) => s + a.valor, 0);
  c.obras = [
    {
      ...c0, id: OBRA, ...reg("OBR-2026-001", "2026-03-20"),
      titulo: "Troca do revestimento da fachada e substituição da impermeabilização da cobertura",
      descricao: "Originada pela inspeção predial de mar/2026: destacamento de pastilhas, fissuras na fachada e infiltração na cobertura.",
      classificacao: "reforma", origem: "inspecao", origem_id: idDe("insp:predial"),
      executor_exigido: "especializada", executor_sugerido: "especializada", executor_justificativa: null,
      contratada_id: ct("construtora"), responsavel_tecnico: u.engenheiro.nome + " (Sisteng)", art_numero: "ART-ES 0000001-FICT",
      inicio_previsto: INICIO_OBRA, termino_previsto: "2027-02-26", dia_fechamento_medicao: 5, criterio_peso: "valor",
      valor_contrato: valorContrato, bdi_pct: BDI, etapa: "execucao_encerramento", situacao: "em_andamento", publicar_morador: true,
    },
    {
      ...c0, id: OBRA_ELEV, ...reg("OBR-2025-003", "2025-03-10", ENG, "Engenheiro responsável", "2025-10-20T12:00:00Z"),
      titulo: "Modernização dos elevadores", descricao: "Substituição de quadros de comando, máquinas e botoeiras dos 4 elevadores.",
      classificacao: "reforma", origem: "programa", origem_id: null,
      executor_exigido: "especializada", executor_sugerido: "especializada", executor_justificativa: null,
      contratada_id: ct("elevadores"), responsavel_tecnico: u.engenheiro.nome + " (Sisteng)", art_numero: "ART-ES 0000002-FICT",
      inicio_previsto: "2025-05-05", termino_previsto: "2025-09-26", dia_fechamento_medicao: 5, criterio_peso: "valor",
      valor_contrato: 640_000, bdi_pct: 20, etapa: "concluida", situacao: "encerrada", publicar_morador: false,
    },
  ];
  c.obra_sistemas = [
    { ...c0, id: idDe("os:1"), obra_id: OBRA, sistema_id: sis("fachada"), anexo_a_codigo: "RV-2" },
    { ...c0, id: idDe("os:2"), obra_id: OBRA, sistema_id: sis("impermeabilizacao"), anexo_a_codigo: "IM-1" },
    { ...c0, id: idDe("os:3"), obra_id: OBRA, sistema_id: sis("cobertura"), anexo_a_codigo: "IM-1" },
    { ...c0, id: idDe("os:4"), obra_id: OBRA_ELEV, sistema_id: sis("elevadores"), anexo_a_codigo: "EQ-1" },
  ];
  c.obra_locais = ["fachadaA", "fachadaB", "cobertura", "piscina"].map((l, i) => ({ ...c0, id: idDe("ol:" + i), obra_id: OBRA, local_id: idDe("local:" + l) }));

  const EVIDENCIAS_4 = [
    "Sistemas de incêndio e SPDA mantidos; desligamento só com sistema alternativo.",
    "Sem alteração estrutural; ART de projeto e execução apresentadas.",
    "Bandejas, telas, isolamento do perímetro e passarela coberta nas entradas.",
    "Memorial executivo e procedimentos de remoção, assentamento e impermeabilização.",
    "Não exige aprovação em órgão público (sem alteração de área ou fachada aprovada).",
    "Termo de garantia inicial da contratada conforme NBR 17170.",
    "Recursos previstos no orçamento aprovado em assembleia; plano de riscos (PGR).",
    "Novas atividades de manutenção da fachada e da manta incluídas no programa.",
  ];
  c.obra_diretrizes = [OBRA, OBRA_ELEV].flatMap((o) =>
    "abcdefgh".split("").map((item, i) => ({ ...c0, id: idDe(`dir:${o}:${item}`), obra_id: o, item, atendido: true, evidencia: EVIDENCIAS_4[i], observacao: null })),
  );

  const PLANO = idDe("plano:fachada");
  const PLANO_ELEV = idDe("plano:elevadores");
  c.planos_reforma = [
    { ...c0, id: PLANO, ...reg("PLR-2026-001", "2026-05-15", ENG, "Profissional habilitado", "2026-05-20T15:00:00Z"), obra_id: OBRA, versao: 1, profissional: u.engenheiro.nome + " — Sisteng", art_numero: "ART-ES 0000001-FICT", status: "comunicado" },
    { ...c0, id: PLANO_ELEV, ...reg("PLR-2025-002", "2025-04-10", ENG, "Profissional habilitado", "2025-04-15T15:00:00Z"), obra_id: OBRA_ELEV, versao: 1, profissional: u.engenheiro.nome + " — Sisteng", art_numero: "ART-ES 0000002-FICT", status: "comunicado" },
  ];
  const CONTEUDO_5_1: Record<string, { texto: string; dados?: Record<string, unknown> }> = {
    a: { texto: "NBR 16280, NBR 5674, NBR 13755 (revestimento cerâmico), NBR 9575 (impermeabilização), NR-18 e NR-35, regimento interno." },
    b: { texto: "Bandejas de proteção, telas, isolamento do perímetro, passarela coberta nas entradas, sinalização e vigia de solo." },
    c: { texto: "Acesso pela garagem G1; seg. a sex. 08h–17h e sáb. 08h–12h; insumos com autorização da portaria.", dados: { horario: "08:00–17:00" } },
    d: { texto: "Memorial executivo, mapa de fachada com áreas de remoção, detalhe da manta e da proteção mecânica." },
    e: { texto: "Remoção e reposição de 4.800 m² de pastilhas nas duas torres; troca da impermeabilização de 900 m² de cobertura e 250 m² do entorno da piscina." },
    f: { texto: "Remoção com martelete: até 95 dB(A) a 1 m, das 09h às 12h e das 13h30 às 16h30.", dados: { db_max: 95 } },
    g: { texto: "Primer asfáltico e solventes (inflamáveis) em quantidades diárias; fichas de segurança na obra.", dados: { materiais: ["Primer asfáltico", "Solvente", "Gás GLP do maçarico"] } },
    h: { texto: "Calçada da orla e jardins; proteção dos veículos na garagem descoberta; aviso aos vizinhos de divisa." },
    i: { texto: "Cronograma na plataforma: 01/06/2026 a 26/02/2027, linha de base aprovada em 20/05/2026." },
    j: { texto: "Construtora Maré Alta (fictícia); 18 trabalhadores cadastrados com ASO e NR-35." },
    k: { texto: "Projeto, supervisão e plano: Sisteng (ART-ES 0000001-FICT); execução: responsável técnico da contratada (ART própria)." },
    l: { texto: "Caçambas de 5 m³ com CTR/MTR; entulho classe A para reciclagem; resíduos de manta como classe B." },
    m: { texto: "Depósito fechado na garagem G1 para pastilhas e manta; inflamáveis em armário ventilado.", dados: { local: "Garagem G1" } },
    n: { texto: "Encarte do manual (capítulos 3, 5 e 6) e atualização do programa de manutenção ao fim da obra; garantias NBR 17170." },
  };
  c.plano_reforma_itens = [PLANO, PLANO_ELEV].flatMap((p) =>
    PLANO_5_1.map((it) => ({ ...c0, id: idDe(`pi:${p}:${it.item}`), plano_id: p, item: it.item, conteudo: CONTEUDO_5_1[it.item].texto, dados: CONTEUDO_5_1[it.item].dados ?? {}, completo: true })),
  );

  // ---------- Cronograma: CPM → linha de base → previsto mensal --------------------------
  const cpm = calcularCPM(
    ATIVIDADES.map((a) => ({ id: a.chave, duracao: a.duracao })),
    DEPENDENCIAS.map((d) => ({ predecessora: d.de, sucessora: d.para, tipo: d.tipo, defasagem: d.defasagem })),
    INICIO_OBRA, CALENDARIO,
  );
  c.cronogramas = [{ ...c0, id: idDe("crono:fachada"), obra_id: OBRA, calendario_id: CAL, data_base: INICIO_OBRA }];
  const ativId = (k: string) => idDe("eap:" + k);
  const grupoId = (g: string) => idDe("eap:grupo:" + g);
  const pesos = calcularPesos(ATIVIDADES.map((a) => ({ id: a.chave, valor: a.valor })), "valor");
  c.eap_itens = [
    ...GRUPOS.map((g, i) => ({
      ...c0, id: grupoId(g.chave), obra_id: OBRA, parent_id: null, ordem: i + 1, tipo: "grupo", nome: g.nome,
      quantidade: null, unidade: null, local_id: null, responsavel: null, executor: null, inicio: null, termino: null, duracao_du: null,
      produtividade: null, equipes: 1, peso_manual: null, preco_material: 0, preco_equipamento: 0, preco_mao_obra: 0, valor: 0,
      gera_ruido: false, ruido_db_max: null, ruido_horario: null, publicar_morador: true,
    })),
    ...ATIVIDADES.map((a) => {
      const r = cpm.atividades[a.chave];
      const pu = a.valor / a.quantidade / (1 + BDI / 100);
      const ordem = Number(a.chave.split(".")[1]);
      return {
        ...c0, id: ativId(a.chave), obra_id: OBRA, parent_id: grupoId(a.grupo), ordem, tipo: "atividade", nome: a.nome,
        quantidade: a.quantidade, unidade: a.unidade, local_id: localPorNome(a.local), responsavel: "Encarregado da contratada", executor: a.executor,
        inicio: r.inicio, termino: r.termino, duracao_du: a.duracao,
        produtividade: arred3(a.quantidade / a.duracao), equipes: 1, peso_manual: arred2(pesos[a.chave] * 100),
        preco_material: arred2(pu * 0.5), preco_equipamento: arred2(pu * 0.1), preco_mao_obra: arred2(pu * 0.4), valor: a.valor,
        gera_ruido: !!a.ruido, ruido_db_max: a.ruido?.db ?? null, ruido_horario: a.ruido?.horario ?? null, publicar_morador: true,
      };
    }),
  ];
  c.eap_equipe = ATIVIDADES.flatMap((a) => a.equipe.map((e) => ({ ...c0, id: idDe(`eq:${a.chave}:${e.funcao}`), atividade_id: ativId(a.chave), funcao: e.funcao, quantidade: e.quantidade })));
  c.dependencias = DEPENDENCIAS.map((d) => ({ ...c0, id: idDe(`dep:${d.de}:${d.para}`), predecessora_id: ativId(d.de), sucessora_id: ativId(d.para), tipo: d.tipo, defasagem: d.defasagem }));

  const LB = idDe("lb:fachada:0");
  c.linhas_base = [{ ...c0, id: LB, ...reg("LB-0", "2026-05-20", ADM, "Administrador Sisteng", "2026-05-20T18:00:00Z"), obra_id: OBRA, numero: 0, observacao: "Linha de base aprovada antes do início." }];
  c.linha_base_itens = ATIVIDADES.map((a) => ({
    ...c0, id: idDe("lbi:" + a.chave), linha_base_id: LB, atividade_id: ativId(a.chave),
    inicio: cpm.atividades[a.chave].inicio, termino: cpm.atividades[a.chave].termino, peso: arred3(pesos[a.chave] * 1000) / 1000, valor: a.valor,
  }));

  const previsto: Record<string, number[]> = {};
  for (const a of ATIVIDADES) {
    previsto[a.chave] = alinharMeses(distribuirPorDatas(cpm.atividades[a.chave].inicio, cpm.atividades[a.chave].termino, CALENDARIO), MESES_OBRA);
  }
  c.previsto_mensal = ATIVIDADES.flatMap((a) =>
    MESES_OBRA.map((m, i) => ({ m, i })).filter(({ i }) => previsto[a.chave][i] > 0).map(({ m, i }) => ({
      ...c0, id: idDe(`pm:${a.chave}:${m}`), linha_base_id: LB, atividade_id: ativId(a.chave), mes: primeiroDiaDoMes(m), pct: previsto[a.chave][i],
    })),
  );

  // ---------- Realizado (medições) ---------------------------------------------------------
  const iCorte = MESES_OBRA.indexOf(MES_CORTE);
  const iNov = iCorte + 1;
  const realizado: Record<string, number[]> = {};
  const qtdMedida: Record<string, number[]> = {};
  for (const a of ATIVIDADES) {
    const prevAc = acumulado(previsto[a.chave]);
    const realAc = MESES_OBRA.map((_, i) => (i <= iCorte ? prevAc[i] * a.fatorRealizado : NaN));
    const mensal = MESES_OBRA.map((_, i) => (i <= iCorte ? realAc[i] - (i > 0 ? realAc[i - 1] : 0) : 0));
    const restante = 100 - realAc[iCorte];
    mensal[iNov] = Math.min(restante, previsto[a.chave][iNov] * a.fatorNovembro);
    // quantidades medidas (3 casas) → o realizado oficial é recalculado delas
    qtdMedida[a.chave] = mensal.map((p) => arred3((p / 100) * a.quantidade));
    realizado[a.chave] = qtdMedida[a.chave].map((q) => (q / a.quantidade) * 100);
  }
  c.medicoes = MESES_OBRA.slice(0, iNov + 1).map((m, i) => {
    const p = periodoMedicao(m, 5);
    const inicio = i === 0 ? INICIO_OBRA : p.inicio;
    const fechada = i <= iCorte;
    return {
      ...c0, id: idDe("med:" + m), ...reg(`MED-${m}`, fechada ? p.fim : DATA_STATUS, ENG, "Engenheiro responsável", fechada ? `${somarDias(p.fim, 1)}T12:00:00Z` : null),
      obra_id: OBRA, competencia: primeiroDiaDoMes(m), periodo_inicio: inicio, periodo_fim: p.fim,
      observacao: fechada ? "Medição fechada e enviada ao síndico." : "Medição em aberto (lançamentos parciais).",
    };
  });
  c.medicao_itens = MESES_OBRA.slice(0, iNov + 1).flatMap((m, i) =>
    ATIVIDADES.filter((a) => qtdMedida[a.chave][i] > 0).map((a) => ({
      ...c0, id: idDe(`mi:${m}:${a.chave}`), medicao_id: idDe("med:" + m), atividade_id: ativId(a.chave), quantidade: qtdMedida[a.chave][i],
      memoria_calculo: `${qtdMedida[a.chave][i].toLocaleString("pt-BR")} ${a.unidade} medidos em campo (${a.local}).`,
    })),
  );

  // ---------- Pagamentos: parcelas (60%) + faturamento direto antecipado (CPI ≈ 0,93) -----------
  const valorMes = (i: number) => ATIVIDADES.reduce((s, a) => s + (a.valor * realizado[a.chave][i]) / 100, 0);
  const executadoCorte = MESES_OBRA.slice(0, iCorte + 1).reduce((s, _, i) => s + valorMes(i), 0);
  const CPI_ALVO = 0.93;
  const faturamentoDireto = 0.4 * executadoCorte + executadoCorte * (1 / CPI_ALVO - 1);
  c.pagamentos = [
    ...MESES_OBRA.slice(0, iCorte + 1).map((m, i) => ({
      ...c0, id: idDe("pag:parcela:" + m), ...reg(`PAG-${m}`, somarDias(periodoMedicao(m, 5).fim, 10)), obra_id: OBRA,
      data: somarDias(periodoMedicao(m, 5).fim, 10), tipo: "parcela", descricao: `Parcela da medição ${m} (60% — material faturado direto)`, valor: arred2(valorMes(i) * 0.6),
    })),
    ...[["2026-06-10", "Manta asfáltica, primer e argamassas", 0.22], ["2026-08-05", "Pastilhas — lote 1 (Torre A)", 0.38], ["2026-09-25", "Pastilhas — lote 2 (Torre B), antecipado", 0.4]].map(([data, desc, fr], i) => ({
      ...c0, id: idDe("pag:fd:" + i), ...reg(`FD-${i + 1}`, data as string), obra_id: OBRA,
      data, tipo: "faturamento_direto", descricao: desc, valor: arred2(faturamentoDireto * (fr as number)),
    })),
  ];

  // ---------- Reprogramação nº 1 (10/09/2026, chuvas): meses fechados = realizado -------------
  const REP = idDe("rep:1");
  const fechadosRep = MESES_OBRA.indexOf("2026-09"); // jun, jul, ago fechados
  c.reprogramacoes = [{ ...c0, id: REP, ...reg("REP-1", "2026-09-10", ENG, "Engenheiro responsável", "2026-09-11T14:00:00Z"), obra_id: OBRA, numero: 1, motivo: "Chuvas de início de setembro e atraso das pastilhas do lote 1.", data: "2026-09-10", meses_fechados: fechadosRep }];
  const reprogramado: Record<string, number[]> = {};
  for (const a of ATIVIDADES) {
    const linha = MESES_OBRA.map((_, i) => (i < fechadosRep ? arred2(realizado[a.chave][i]) : 0));
    const feito = linha.reduce((s, v) => s + v, 0);
    const r = cpm.atividades[a.chave];
    const ini = r.inicio > "2026-09-01" ? r.inicio : "2026-09-01";
    let fim = r.termino;
    for (let k = 0; k < a.extensaoReprog; k++) { fim = somarDias(fim, 1); while (!ehDiaUtil(fim, CALENDARIO)) fim = somarDias(fim, 1); }
    if (fim > "2027-02-26") fim = "2027-02-26";
    const restante = arred2(100 - feito);
    if (restante > 0.001) {
      const dist = alinharMeses(distribuirPorDatas(ini > fim ? fim : ini, fim, CALENDARIO), MESES_OBRA);
      MESES_OBRA.forEach((_, i) => { if (i >= fechadosRep) linha[i] = arred2((dist[i] * restante) / 100); });
      const ultimo = linha.reduce((u, v, i) => (v > 0 && i >= fechadosRep ? i : u), -1);
      const dif = arred2(100 - linha.reduce((s, v) => s + v, 0));
      if (ultimo >= 0) linha[ultimo] = arred2(linha[ultimo] + dif);
    }
    reprogramado[a.chave] = linha;
  }
  c.reprogramado_mensal = ATIVIDADES.flatMap((a) =>
    MESES_OBRA.map((m, i) => ({ m, i })).filter(({ i }) => reprogramado[a.chave][i] > 0).map(({ m, i }) => ({
      ...c0, id: idDe(`rm:${a.chave}:${m}`), reprogramacao_id: REP, atividade_id: ativId(a.chave), mes: primeiroDiaDoMes(m), pct: reprogramado[a.chave][i],
    })),
  );

  // ---------- Desvios = atividades atrasadas na data de corte --------------------------------
  c.desvios = DESVIOS.map((d, i) => ({
    ...c0, id: idDe("desvio:" + d.atividade), ...reg(`DSV-${i + 1}`, "2026-10-06"), obra_id: OBRA, atividade_id: ativId(d.atividade),
    causa: d.causa, dias_impacto: d.dias, justificativa: d.justificativa, plano_recuperacao: d.plano, status: d.causa === "retrabalho" ? "em_recuperacao" : "aberto",
  }));
  c.premissas = [
    { ...c0, id: idDe("prem:1"), obra_id: OBRA, descricao: "Liberação da área da piscina pelo condomínio (assembleia e rota alternativa da saída de emergência).", responsavel: "Síndica", data_necessaria: "2026-08-31", data_atendida: null, atividade_id: ativId("4.4") },
    { ...c0, id: idDe("prem:2"), obra_id: OBRA, descricao: "Aprovação da cor das pastilhas em assembleia.", responsavel: "Conselho", data_necessaria: "2026-07-31", data_atendida: "2026-07-28", atividade_id: ativId("2.3") },
    { ...c0, id: idDe("prem:3"), obra_id: OBRA, descricao: "Liberação de vaga na garagem G1 para depósito de materiais.", responsavel: "Síndica", data_necessaria: "2026-05-29", data_atendida: "2026-05-27", atividade_id: ativId("1.1") },
  ];
  const forn = (k: string, material: string, fornecedor: string, qtd: number, un: string, prev: string, entrega: string | null, local: string, ativs: string[]) => {
    adicionar(c, "fornecimentos", { ...c0, id: idDe("forn:" + k), obra_id: OBRA, material, fornecedor_id: ct(fornecedor), quantidade: qtd, unidade: un, data_prevista: prev, data_entrega: entrega, local_armazenamento: local });
    ativs.forEach((a) => adicionar(c, "fornecimento_atividades", { ...c0, id: idDe(`fa:${k}:${a}`), fornecimento_id: idDe("forn:" + k), atividade_id: ativId(a) }));
  };
  forn("balancins", "Balancins e bandejas (locação)", "construtora", 8, "un", "2026-06-05", "2026-06-04", "Montados na fachada", ["1.2"]);
  forn("manta", "Manta asfáltica 4 mm e primer", "construtora", 1000, "m²", "2026-07-27", "2026-07-24", "Depósito G1 — armário ventilado (inflamáveis)", ["4.2", "4.4"]);
  forn("pastilhaA", "Pastilhas cerâmicas — lote 1 (Torre A)", "construtora", 2500, "m²", "2026-08-24", "2026-09-11", "Depósito G1", ["2.3"]);
  forn("argamassa", "Argamassa colante AC-III", "construtora", 60, "t", "2026-08-25", "2026-08-25", "Depósito G1", ["2.3", "3.3"]);
  forn("selante", "Selante PU e rejunte flexível", "construtora", 900, "kg", "2026-10-08", "2026-10-06", "Depósito G1", ["2.4", "3.4"]);
  forn("pastilhaB", "Pastilhas cerâmicas — lote 2 (Torre B)", "construtora", 2500, "m²", "2026-10-20", "2026-10-19", "Depósito G1", ["3.3"]);

  // ---------- Clima: 14 dias de chuva impeditiva entre setembro e outubro ------------------------
  const diasObra: string[] = [];
  for (let d = INICIO_OBRA; d <= DATA_STATUS; d = somarDias(d, 1)) if (ehDiaUtil(d, CALENDARIO)) diasObra.push(d);
  const candidatosChuva = diasObra.filter((d) => d >= "2026-09-01" && d <= "2026-10-23");
  const chuvaImpeditiva = new Set<string>();
  ["2026-09-01", "2026-09-02", "2026-09-03", "2026-09-04"].forEach((d) => chuvaImpeditiva.add(d)); // motivaram a reprogramação de 10/09
  while (chuvaImpeditiva.size < 14) chuvaImpeditiva.add(rnd.escolher(candidatosChuva));
  c.clima_diario = diasObra.map((d) => {
    const imp = chuvaImpeditiva.has(d);
    const garoa = !imp && rnd.chance(0.12);
    return { ...c0, id: idDe("clima:" + d), obra_id: OBRA, data: d, manha: imp ? "chuva" : garoa ? "nublado" : "sol", tarde: imp ? "chuva" : garoa ? "chuva" : rnd.chance(0.3) ? "nublado" : "sol", chuva_impeditiva: imp, observacao: imp ? "Balancins parados por chuva." : null };
  });

  // ---------- Efetivo semanal (real) a partir do previsto: abaixo do previsto em setembro -----------
  const semanas = semanasEntre(INICIO_OBRA, DATA_STATUS).filter((q) => somarDias(q, 6) <= DATA_STATUS || q <= DATA_STATUS);
  const histPrev = histogramaPrevisto(
    ATIVIDADES.map((a) => ({ id: a.chave, inicio: cpm.atividades[a.chave].inicio, termino: cpm.atividades[a.chave].termino, equipe: a.equipe })),
    semanas, CALENDARIO,
  );
  c.efetivo_semanal = histPrev.flatMap((h) => {
    const mes = mesDe(h.semana);
    const fator = mes === "2026-09" ? 0.68 : mes === "2026-10" ? 0.82 : 0.93;
    const diasUteis = diasUteisEntre(h.semana, somarDias(h.semana, 6), CALENDARIO);
    const chuva = [...chuvaImpeditiva].filter((d) => inicioSemanaQuinta(d) === h.semana).length;
    return Object.entries(h.porFuncao).filter(([, q]) => q > 0).map(([funcao, q]) => {
      const qtd = Math.max(1, Math.round(q * fator));
      return { ...c0, id: idDe(`ef:${h.semana}:${funcao}`), obra_id: OBRA, semana: h.semana, empresa_id: ct("construtora"), funcao, quantidade: qtd, hh: arred2(qtd * Math.max(0, diasUteis - chuva) * 8) };
    });
  });

  // ---------- Trabalhadores, treinamentos, autorizações (16280 5.1 c, j; 6.1.1 d) ---------------
  const FUNCOES = ["Encarregado", "Técnico de segurança", "Pedreiro", "Pedreiro", "Pedreiro", "Pedreiro", "Azulejista", "Azulejista", "Azulejista",
    "Servente", "Servente", "Servente", "Servente", "Servente", "Impermeabilizador", "Impermeabilizador", "Montador", "Rejuntador"];
  const NOMES = ["Ariel Costeira", "Bruno Enseada", "Caio Salinas", "Dênis Recife", "Edu Maresia", "Fábio Lagamar", "Gil Arrecife", "Hugo Duna", "Ivo Baía",
    "Jonas Praia", "Kauê Pontal", "Léo Barra", "Mauro Cais", "Noel Farol", "Otto Píer", "Paulo Mangue", "Quim Restinga", "Rui Areia"];
  c.trabalhadores = FUNCOES.map((f, i) => {
    let aso = `2027-0${1 + (i % 8)}-15`;
    if (i === 6) aso = "2026-12-05";  // vence em 10 dias
    if (i === 10) aso = "2026-11-18"; // vencido → autorização bloqueada
    return { ...c0, id: idDe("trab:" + i), empresa_id: ct("construtora"), nome: NOMES[i] + " (fictício)", funcao: f, aso_validade: aso, ativo: true };
  });
  c.treinamentos = c.trabalhadores.flatMap((t, i) => [
    { ...c0, id: idDe(`tr:${i}:18`), trabalhador_id: t.id, nr: "NR-18", descricao: "Integração e segurança em obra", validade: "2027-05-30" },
    ...(["Encarregado", "Servente"].includes(t.funcao as string) ? [] : [{ ...c0, id: idDe(`tr:${i}:35`), trabalhador_id: t.id, nr: "NR-35", descricao: "Trabalho em altura", validade: "2028-05-25" }]),
  ]);
  const autoriz = (k: string, campos: Linha): Linha => ({
    ...c0, id: idDe("aut:" + k), ...reg(`AUT-${k}`, "2026-05-28"), obra_id: null, reforma_unidade_id: null, tipo: "trabalhador", trabalhador_id: null, insumo: null,
    dias_semana: [1, 2, 3, 4, 5], hora_inicio: "08:00", hora_fim: "17:00", validade_inicio: "2026-06-01", validade_fim: "2027-02-26",
    status: "ativa", cancelada_em: null, motivo_cancelamento: null, ...campos,
  });
  c.autorizacoes_acesso = [
    ...c.trabalhadores.map((t, i) => autoriz("obra-t" + i, { obra_id: OBRA, trabalhador_id: t.id })),
    autoriz("obra-i1", { obra_id: OBRA, tipo: "insumo", insumo: "Pastilhas, argamassas e manta (caminhão até 3/4) — entrada pela garagem", hora_inicio: "09:00", hora_fim: "11:00" }),
    autoriz("obra-i2", { obra_id: OBRA, tipo: "insumo", insumo: "Caçambas de entulho (troca)", dias_semana: [2, 4], hora_inicio: "08:00", hora_fim: "10:00" }),
  ];
  c.epi_entregas = c.trabalhadores.flatMap((t, i) =>
    ["Capacete com jugular", "Óculos de proteção", "Luvas", "Calçado de segurança", ...(t.funcao === "Servente" || t.funcao === "Encarregado" ? [] : ["Cinto paraquedista com talabarte duplo"])]
      .map((epi, j) => ({ ...c0, id: idDe(`epi:${i}:${j}`), trabalhador_id: t.id, epi, ca: `CA ${10000 + j * 7} (fictício)`, data: "2026-06-01" })),
  );

  // ---------- Frentes de liberação (uma bloqueada: saída de emergência) ------------------------
  const FRENTES = [
    { k: "nA", nome: "Fachada norte — Torre A", local: "fachadaA", bloqueio: null },
    { k: "sA", nome: "Fachadas sul, leste e oeste — Torre A", local: "fachadaA", bloqueio: null },
    { k: "B", nome: "Fachada — Torre B", local: "fachadaB", bloqueio: null },
    { k: "pisc", nome: "Cobertura e entorno da piscina", local: "piscina", bloqueio: "saidas_emergencia" },
  ];
  const ITENS_LIB = ["condicoes_seguras", "protecao_usuarios", "isolamento_sinalizacao", "sistemas_seguranca", "saidas_emergencia", "aviso_publicado"];
  const EVID_LIB: Record<string, string> = {
    condicoes_seguras: "Balancins inspecionados (checklist NR-35) e linha de vida certificada.",
    protecao_usuarios: "Bandejas e telas instaladas; passarela coberta na entrada.",
    isolamento_sinalizacao: "Perímetro isolado com tapume e placas de advertência.",
    sistemas_seguranca: "Hidrantes, alarme e SPDA mantidos em funcionamento.",
    saidas_emergencia: "Saída de emergência livre; rota sinalizada.",
    aviso_publicado: "Aviso publicado na página do morador e nos elevadores.",
  };
  c.frentes = FRENTES.map((f) => ({ ...c0, id: idDe("frente:" + f.k), obra_id: OBRA, nome: f.nome, local_id: idDe("local:" + f.local), observacao: f.bloqueio ? "Bloqueada até haver rota alternativa para a saída de emergência da piscina." : null }));
  c.frente_checklist = FRENTES.flatMap((f) => ITENS_LIB.map((item) => {
    const ok = f.bloqueio !== item;
    return { ...c0, id: idDe(`fc:${f.k}:${item}`), frente_id: idDe("frente:" + f.k), item, ok, evidencia: ok ? EVID_LIB[item] : "Pendente: saída de emergência da piscina obstruída pela área de trabalho; rota alternativa em projeto.", verificado_por: ok ? ENG : null, verificado_em: ok ? "2026-05-29T10:00:00Z" : null };
  }));

  // ---------- SMS --------------------------------------------------------------------------
  const segundas = diasObra.filter((d) => new Date(d + "T00:00:00Z").getUTCDay() === 1);
  c.dds = segundas.filter((_, i) => i !== 14).map((d, i) => ({
    ...c0, id: idDe("dds:" + d), ...reg(`DDS-${i + 1}`, d, CAMPO, "Técnico de campo"), obra_id: OBRA, data: d,
    tema: rnd.escolher(["Trabalho em altura e ancoragem", "Uso correto do cinto paraquedista", "Isolamento de área e queda de materiais", "EPI e conservação", "Ruído e protetor auricular", "Manuseio de inflamáveis (primer)", "Ordem e limpeza do canteiro"]),
    participantes: 14 + rnd.inteiro(0, 4), foto_path: null,
  }));
  c.sms_checklists = [
    ...segundas.map((d, i) => ({ ...c0, id: idDe("nr35:" + d), ...reg(`NR35-${i + 1}`, d, CAMPO, "Técnico de campo"), obra_id: OBRA, nr: "NR-35", data: d, objeto: "Balancins e linha de vida", itens: [{ item: "Cabos de aço e travas", ok: true }, { item: "Linha de vida independente", ok: true }, { item: "Cintos e talabartes", ok: i !== 11 }, { item: "Isolamento da projeção", ok: true }], conforme: i !== 11 })),
    ...["2026-06-15", "2026-07-15", "2026-08-14", "2026-09-15", "2026-10-15", "2026-11-16"].map((d, i) => ({ ...c0, id: idDe("nr18:" + d), ...reg(`NR18-${i + 1}`, d, CAMPO, "Técnico de campo"), obra_id: OBRA, nr: "NR-18", data: d, objeto: "Canteiro", itens: [{ item: "Instalações provisórias", ok: true }, { item: "Proteções coletivas", ok: true }], conforme: true })),
    { ...c0, id: idDe("nr10:1"), ...reg("NR10-1", "2026-06-03", CAMPO, "Técnico de campo"), obra_id: OBRA, nr: "NR-10", data: "2026-06-03", objeto: "Quadro provisório do canteiro", itens: [{ item: "DR e aterramento", ok: true }], conforme: true },
    { ...c0, id: idDe("nr6:1"), ...reg("NR6-1", "2026-06-01", CAMPO, "Técnico de campo"), obra_id: OBRA, nr: "NR-6", data: "2026-06-01", objeto: "Entrega de EPI", itens: [{ item: "Fichas de EPI assinadas", ok: true }], conforme: true },
  ];
  c.incidentes = [{ ...c0, id: idDe("inc:1"), ...reg("INC-1", "2026-08-19", CAMPO, "Técnico de campo"), obra_id: OBRA, data: "2026-08-19", tipo: "quase_acidente", descricao: "Queda de uma talhadeira do balancim da Torre A dentro da área isolada.", acoes: "Área já isolada; sem vítimas. Ferramentas passaram a ser amarradas ao balancim; DDS extraordinário.", houve_vitima: false }];
  c.residuos = ["2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11"].map((m, i) => ({ ...c0, id: idDe("res:" + m), ...reg(`RES-${i + 1}`, `${m}-20`, CAMPO, "Técnico de campo"), obra_id: OBRA, data: `${m}-20`, classe: i === 1 ? "B" : "A", descricao: i === 1 ? "Retalhos de manta asfáltica" : "Entulho de pastilhas e argamassa", quantidade: 10 + i * 5, unidade: "m³", destino: "Usina de reciclagem licenciada (fictícia)", mtr: `MTR-${2026000 + i} (fictício)` }));

  // ---------- Qualidade e recebimento (16280 5.2.3) -----------------------------------------
  c.checklists_servico = [
    { ...c0, id: idDe("cs:1"), ...reg("CS-1", "2026-09-29"), obra_id: OBRA, atividade_id: ativId("2.2"), data: "2026-09-29", itens: [{ item: "Fissuras tratadas com tela", ok: true }, { item: "Prumo e planeza do emboço", ok: true }], conforme: true },
    { ...c0, id: idDe("cs:2"), ...reg("CS-2", "2026-10-28"), obra_id: OBRA, atividade_id: ativId("2.4"), data: "2026-10-28", itens: [{ item: "Cura do rejunte", ok: false }, { item: "Juntas de movimentação", ok: true }], conforme: false },
    { ...c0, id: idDe("cs:3"), ...reg("CS-3", "2026-10-30"), obra_id: OBRA, atividade_id: ativId("4.3"), data: "2026-10-30", itens: [{ item: "Lâmina d'água 72 h sem infiltração", ok: true }], conforme: true },
  ];
  c.recebimentos_etapa = [{ ...c0, id: idDe("rec:1"), ...reg("REC-1", "2026-11-10", ENG, "Engenheiro responsável", "2026-11-10T16:00:00Z"), obra_id: OBRA, etapa: "Fachada norte — Torre A (revestimento e rejunte)", local_id: idDe("local:fachadaA"), data: "2026-11-10", aceite: true, observacao: "Recebida após o retrabalho do rejunte." }];
  c.nao_conformidades = [
    { ...c0, id: idDe("nc:1"), ...reg("NC-1", "2026-08-10"), obra_id: OBRA, origem: "obra", descricao: "Desplacamento de emboço no 7º pavimento da Torre A durante a remoção.", responsavel: "Construtora Maré Alta (fictícia)", prazo: "2026-08-24", evidencia: "Fotos antes/depois e checklist de recuperação.", registrada_em: "2026-08-10", concluida_em: "2026-08-21", retrabalho: false },
    { ...c0, id: idDe("nc:2"), ...reg("NC-2", "2026-10-28"), obra_id: OBRA, origem: "obra", descricao: "Rejunte com falha de cura na fachada norte da Torre A.", responsavel: "Construtora Maré Alta (fictícia)", prazo: "2026-11-06", evidencia: "Trecho refeito; checklist de rejunte conforme.", registrada_em: "2026-10-28", concluida_em: "2026-11-05", retrabalho: true },
    { ...c0, id: idDe("nc:3"), ...reg("NC-3", "2026-11-18"), obra_id: OBRA, origem: "obra", descricao: "Desalinhamento de juntas no 12º pavimento da Torre A (fachada sul).", responsavel: "Construtora Maré Alta (fictícia)", prazo: "2026-12-02", evidencia: null, registrada_em: "2026-11-18", concluida_em: null, retrabalho: false },
    { ...c0, id: idDe("nc:elev"), ...reg("NC-E1", "2025-08-20", ENG, "Engenheiro responsável", "2025-09-10T12:00:00Z"), obra_id: OBRA_ELEV, origem: "obra", descricao: "Nivelamento de parada do elevador social B fora da tolerância.", responsavel: "Elevadores Brisa (fictícia)", prazo: "2025-09-05", evidencia: "Ajuste e novo teste de nivelamento.", registrada_em: "2025-08-20", concluida_em: "2025-09-02", retrabalho: true },
  ];

  // ---------- Contratação (5674 6.1) ---------------------------------------------------------
  const conteudo = (semH = false) => Object.fromEntries(PROPOSTA_6_1_1.map((i) => [i.item, !(semH && i.item === "h")]));
  c.propostas = [
    { ...c0, id: idDe("prop:1"), ...reg("PROP-1", "2026-04-10"), obra_id: OBRA, fornecedor_id: ct("construtora"), valor: valorContrato, prazo_dias: 270, conteudo_6_1_1: conteudo(), escolhida: true, termo_garantia_inicial: true },
    { ...c0, id: idDe("prop:2"), ...reg("PROP-2", "2026-04-12"), obra_id: OBRA, fornecedor_id: ct("proposta2"), valor: 1_980_000, prazo_dias: 300, conteudo_6_1_1: conteudo(true), escolhida: false, termo_garantia_inicial: false },
    { ...c0, id: idDe("prop:3"), ...reg("PROP-3", "2026-04-15"), obra_id: OBRA, fornecedor_id: ct("proposta3"), valor: 2_290_000, prazo_dias: 240, conteudo_6_1_1: conteudo(), escolhida: false, termo_garantia_inicial: false },
  ];
  const NOTAS = [[9, 9, 8, 9, 9, 8], [7, 6, 7, 6, 8, 9], [8, 7, 8, 8, 7, 6]];
  c.mapa_cotacao = c.propostas.flatMap((p, i) => CRITERIOS_6_1_2.map((cr, j) => ({ ...c0, id: idDe(`mapa:${i}:${cr.item}`), proposta_id: p.id, criterio: cr.item, nota: NOTAS[i][j] })));

  // ---------- Manual (14037): 2009 fora de utilização; 2025 vigente; encarte pendente -----------
  const MV09 = idDe("manual:2009");
  const MV25 = idDe("manual:2025");
  c.manual_versoes = [
    { ...c0, id: MV09, ...reg("MAN-2009", "2009-06-30", ADM, "Administrador Sisteng", "2009-06-30T12:00:00Z"), versao: "2009", data: "2009-06-30", descricao: "Manual das áreas comuns entregue pela construtora.", responsavel_tecnico: "Construtora original (fictícia)", status: "fora_de_utilizacao" },
    { ...c0, id: MV25, ...reg("MAN-2025", "2025-10-20", ENG, "Responsável técnico", "2025-10-20T12:00:00Z"), versao: "2025 (encarte elevadores)", data: "2025-10-20", descricao: "Versão 2009 + encarte da modernização dos elevadores.", responsavel_tecnico: u.engenheiro.nome + " — Sisteng", status: "vigente" },
  ];
  c.manual_capitulos = [MV09, MV25].flatMap((v) => CAPITULOS_TABELA_1.map((cap) => ({
    ...c0, id: idDe(`cap:${v}:${cap.numero}`), versao_id: v, numero: cap.numero, titulo: cap.titulo,
    subdivisoes: cap.subdivisoes.map((s) => ({ titulo: s, texto: `Conteúdo fictício de demonstração — ${s.toLowerCase()}.` + (v === MV25 && cap.numero === 5 && s === "Sistemas eletroeletrônicos" ? " [Revisado pelo encarte de 2025: elevadores modernizados.]" : "") })),
  })));
  c.manual_encartes = [
    { ...c0, id: idDe("enc:elev"), ...reg("ENC-2025-1", "2025-10-20", ENG, "Responsável técnico", "2025-10-20T12:00:00Z"), versao_id: MV25, obra_id: OBRA_ELEV, titulo: "Encarte — modernização dos elevadores", capitulos_alterados: [2, 4, 5, 6], itens_revisados: "Garantias dos elevadores, fornecedor, operação e programa de manutenção.", status: "emitido", emitido_em: "2025-10-20" },
    { ...c0, id: idDe("enc:fachada"), ...reg("ENC-2026-1", "2026-11-25"), versao_id: MV25, obra_id: OBRA, titulo: "Encarte — fachada e impermeabilização da cobertura", capitulos_alterados: [2, 3, 5, 6], itens_revisados: "A emitir no encerramento da obra (16280 6.1.3).", status: "pendente", emitido_em: null },
  ];
  c.encerramentos = [{ ...c0, id: idDe("encer:elev"), ...reg("TE-2025-1", "2025-10-15", ENG, "Profissional habilitado", "2025-10-20T12:00:00Z"), obra_id: OBRA_ELEV, termo_encerramento_em: "2025-10-15", garantia_definitiva_em: "2025-10-15", art_execucao: "ART-ES 0000003-FICT", laudos: "Laudo de inspeção de comissionamento dos 4 elevadores.", autorizacoes_canceladas_em: "2025-10-16", encarte_manual_id: idDe("enc:elev"), programa_atualizado: true }];

  // ---------- Programa de manutenção (5674 4.3; Tabela A.1) -------------------------------------
  const PV = idDe("programa:v1");
  c.programa_versoes = [{ ...c0, id: PV, ...reg("PRG-1", "2025-12-05", ADM, "Administrador Sisteng", "2025-12-10T12:00:00Z"), versao: 1, descricao: "Programa a partir da Tabela A.1 da NBR 5674, com as atividades da modernização dos elevadores." }];
  type Prog = { k: string; ref: string | null; sistema: string; elemento: string; atividade: string; dias: number; executor: string; custo: number; ini: string; tipo?: string; obra?: string };
  const PROG: Prog[] = [
    { k: "reserv-nivel", ref: "A1-03", sistema: "hidro", elemento: "Reservatórios", atividade: "Verificar nível dos reservatórios e boias", dias: 7, executor: "equipe_local", custo: 0, ini: "2026-01-05" },
    { k: "bombas", ref: "A1-05", sistema: "hidro", elemento: "Bombas de recalque", atividade: "Verificar e alternar bombas em rodízio", dias: 14, executor: "equipe_local", custo: 0, ini: "2026-01-07" },
    { k: "ilum-15", ref: "A1-06", sistema: "incendio", elemento: "Iluminação de emergência", atividade: "Teste de funcionamento", dias: 14, executor: "equipe_local", custo: 0, ini: "2026-01-09" },
    { k: "gerador-15", ref: "A1-07", sistema: "gerador", elemento: "Grupo gerador", atividade: "Teste de funcionamento em carga", dias: 14, executor: "equipe_local", custo: 0, ini: "2026-01-08" },
    { k: "jardim", ref: "A1-08", sistema: "lazer", elemento: "Jardins", atividade: "Manutenção geral dos jardins", dias: 30, executor: "capacitada", custo: 1_800, ini: "2026-01-12" },
    { k: "pressuriz", ref: "A1-09", sistema: "incendio", elemento: "Pressurização de escada", atividade: "Teste do sistema de ventilação", dias: 30, executor: "equipe_local", custo: 0, ini: "2026-01-14" },
    { k: "portoes", ref: "A1-13", sistema: "automacao", elemento: "Portões automáticos", atividade: "Manutenção geral", dias: 30, executor: "especializada", custo: 650, ini: "2026-01-16" },
    { k: "cftv", ref: "A1-14", sistema: "automacao", elemento: "CFTV e interfones", atividade: "Verificar funcionamento", dias: 30, executor: "capacitada", custo: 400, ini: "2026-01-19" },
    { k: "calhas", ref: "A1-16", sistema: "hidro", elemento: "Ralos, calhas e canaletas", atividade: "Limpar sistema de águas pluviais", dias: 30, executor: "equipe_local", custo: 0, ini: "2026-01-21" },
    { k: "bomba-inc", ref: "A1-17", sistema: "incendio", elemento: "Bombas de incêndio", atividade: "Testar funcionamento", dias: 30, executor: "equipe_local", custo: 0, ini: "2026-01-23" },
    { k: "elevadores", ref: null, sistema: "elevadores", elemento: "Elevadores", atividade: "Manutenção preventiva mensal (contrato)", dias: 30, executor: "especializada", custo: 2_400, ini: "2026-01-10", obra: OBRA_ELEV },
    { k: "piscina", ref: null, sistema: "lazer", elemento: "Piscina", atividade: "Tratamento e verificação de equipamentos da piscina", dias: 30, executor: "capacitada", custo: 900, ini: "2026-01-06" },
    { k: "baterias", ref: "A1-19", sistema: "incendio", elemento: "Iluminação de emergência", atividade: "Verificar baterias e central", dias: 60, executor: "equipe_local", custo: 0, ini: "2026-01-26" },
    { k: "pcf-lub", ref: "A1-20", sistema: "incendio", elemento: "Portas corta-fogo", atividade: "Lubrificar dobradiças e maçanetas", dias: 90, executor: "equipe_local", custo: 0, ini: "2026-02-13" },
    { k: "pcf-45", ref: "A1-21", sistema: "incendio", elemento: "Portas corta-fogo", atividade: "Verificar abertura e fechamento a 45°", dias: 90, executor: "equipe_local", custo: 0, ini: "2026-02-13" },
    { k: "esquadrias", ref: "A1-22", sistema: "esquadrias", elemento: "Esquadrias de alumínio", atividade: "Limpeza geral das esquadrias", dias: 90, executor: "capacitada", custo: 1_200, ini: "2026-02-20" },
    { k: "caixas", ref: "A1-23", sistema: "hidro", elemento: "Caixas de esgoto e gordura", atividade: "Limpeza geral", dias: 90, executor: "equipe_local", custo: 600, ini: "2026-02-25" },
    { k: "reserv-limp", ref: null, sistema: "hidro", elemento: "Reservatórios", atividade: "Limpeza e desinfecção dos reservatórios (certificado)", dias: 182, executor: "especializada", custo: 3_800, ini: "2026-06-03" },
    { k: "desratizacao", ref: "A1-27", sistema: "lazer", elemento: "Áreas comuns", atividade: "Desratização e desinsetização (certificado semestral)", dias: 182, executor: "especializada", custo: 1_500, ini: "2026-04-20" },
    { k: "estrutura", ref: "A1-24", sistema: "estrutura", elemento: "Lajes, vigas e pilares", atividade: "Verificar integridade estrutural", dias: 365, executor: "especializada", custo: 4_500, ini: "2026-03-12", tipo: "inspecao" },
    { k: "seguranca", ref: "A1-25", sistema: "automacao", elemento: "Sistema de segurança", atividade: "Manutenção recomendada pelo fornecedor", dias: 365, executor: "especializada", custo: 2_200, ini: "2026-05-18" },
    { k: "spda", ref: "A1-26", sistema: "spda", elemento: "SPDA", atividade: "Inspeção e medição de resistência", dias: 365, executor: "especializada", custo: 2_600, ini: "2026-03-20" },
    { k: "imper-piscina", ref: "A1-28", sistema: "impermeabilizacao", elemento: "Piscina", atividade: "Verificar integridade da impermeabilização e proteção mecânica", dias: 365, executor: "especializada", custo: 1_900, ini: "2026-10-15" },
    { k: "rejuntes", ref: "A1-29", sistema: "vedacoes", elemento: "Rejuntes e vedações", atividade: "Verificar e reconstituir rejuntes", dias: 365, executor: "capacitada", custo: 2_800, ini: "2026-07-13" },
    { k: "quadros", ref: "A1-32", sistema: "eletrica", elemento: "Quadros de distribuição", atividade: "Reapertar conexões", dias: 365, executor: "capacitada", custo: 1_600, ini: "2026-08-10" },
    { k: "guarda-corpos", ref: "A1-33", sistema: "esquadrias", elemento: "Esquadrias e guarda-corpos", atividade: "Verificar vedação, fixação e guarda-corpos", dias: 365, executor: "especializada", custo: 2_100, ini: "2026-09-14" },
    { k: "tubulacoes", ref: "A1-35", sistema: "hidro", elemento: "Tubulações", atividade: "Verificar obstruções, falhas e fixação", dias: 365, executor: "especializada", custo: 2_400, ini: "2026-06-22" },
    { k: "extintores", ref: "A1-37", sistema: "incendio", elemento: "Extintores", atividade: "Recarregar extintores", dias: 365, executor: "especializada", custo: 3_200, ini: "2026-04-06" },
    { k: "cobertura", ref: "A1-38", sistema: "cobertura", elemento: "Cobertura", atividade: "Verificar componentes, vedações e fixações", dias: 365, executor: "especializada", custo: 1_400, ini: "2026-02-09" },
    { k: "fachada", ref: "A1-41", sistema: "fachada", elemento: "Fachada", atividade: "Lavar a fachada e solicitar inspeção", dias: 1095, executor: "especializada", custo: 18_000, ini: "2026-03-12", tipo: "inspecao" },
  ];
  c.programa_atividades = PROG.map((p) => ({
    ...c0, id: idDe("pa:" + p.k), versao_id: PV, sistema_id: sis(p.sistema), ref_codigo: p.ref, elemento: p.elemento, atividade: p.atividade,
    periodicidade_dias: p.dias, tipo: p.tipo ?? "preventiva", executor: p.executor,
    documento_referencia: p.ref ? `NBR 5674 Tabela A.1 (${p.ref})` : "Manual do fornecedor", comprovacao: p.executor === "equipe_local" ? "Checklist no livro de registro" : "Relatório/certificado da empresa",
    modo_verificacao: p.executor === "equipe_local" ? "Inspeção visual e teste funcional" : "Relatório técnico com fotos", custo_estimado: p.custo, inicio_referencia: p.ini, origem_obra_id: p.obra ?? null,
  }));

  // ---------- Plano anual 2026 (ocorrências pelas periodicidades) e execução --------------------
  const P26 = idDe("plano:2026");
  const ocorrencias: Linha[] = [];
  for (const p of PROG) {
    let n = 0;
    for (let d = p.ini; d <= "2026-12-31"; d = somarDias(d, p.dias)) {
      if (d < "2026-01-01") continue;
      ocorrencias.push({ ...c0, id: idDe(`oc:${p.k}:${n}`), plano_id: P26, programa_atividade_id: idDe("pa:" + p.k), obra_id: null, tipo: p.tipo ?? "preventiva", descricao: p.atividade, data_prevista: d, custo_previsto: p.custo, afeta_uso: ["elevadores", "reserv-limp", "piscina"].includes(p.k) });
      n++;
    }
  }
  const custoPreventivo = ocorrencias.reduce((s, o) => s + (o.custo_previsto as number), 0);
  const reserva = arred2(custoPreventivo * 0.1);
  const CORRETIVAS = [
    { k: "shaft", desc: "Corretiva — vazamento em shaft da Torre B (emergência)", data: "2026-03-09", fr: 0.4 },
    { k: "elevador", desc: "Corretiva — elevador social A parado (emergência)", data: "2026-07-20", fr: 0.2 },
    { k: "bomba", desc: "Corretiva — troca de selo mecânico da bomba de recalque 2", data: "2026-09-22", fr: 0.15 },
  ];
  for (const k of CORRETIVAS) ocorrencias.push({ ...c0, id: idDe("oc:corr:" + k.k), plano_id: P26, programa_atividade_id: null, obra_id: null, tipo: "corretiva", descricao: k.desc, data_prevista: k.data, custo_previsto: 0, afeta_uso: false });
  ocorrencias.push({ ...c0, id: idDe("oc:obra"), plano_id: P26, programa_atividade_id: null, obra_id: OBRA, tipo: "obra", descricao: "Obra: fachada e impermeabilização da cobertura", data_prevista: INICIO_OBRA, custo_previsto: valorContrato, afeta_uso: true });
  c.plano_ocorrencias = ocorrencias;
  c.planos_anuais = [
    { ...c0, id: P26, ...reg("PA-2026", "2025-12-10", ADM, "Administrador Sisteng", "2025-12-10T20:00:00Z"), ano: 2026, status: "aprovado", reserva_corretiva_pct: 10, contingencia_pct: 5, ata_data: "2025-12-10", ata_descricao: "AGO de 10/12/2025 aprovou o plano 2026, a reserva corretiva de 10% e a contratação da obra da fachada (ata fictícia)." },
    { ...c0, id: idDe("plano:2027"), ...reg("PA-2027", "2026-11-20"), ano: 2027, status: "elaboracao", reserva_corretiva_pct: 10, contingencia_pct: 5, ata_data: null, ata_descricao: null },
  ];

  const EXCECOES: Record<string, string | null> = {};
  for (const o of ocorrencias) {
    const k = String(o.id);
    if (o.descricao === "Verificar abertura e fechamento a 45°" || o.descricao === "Lubrificar dobradiças e maçanetas") {
      if ((o.data_prevista as string) >= "2026-11-01") EXCECOES[k] = null; // portas corta-fogo vencidas
    }
  }
  c.execucoes = ocorrencias.filter((o) => (o.data_prevista as string) <= DATA_STATUS && o.tipo !== "obra").flatMap((o) => {
    const k = String(o.id);
    const desc = o.descricao as string;
    if (k in EXCECOES) return [];
    if (desc.startsWith("Verificar integridade da impermeabilização")) return []; // vencida → garantia em risco
    if (desc.startsWith("Desratização") && (o.data_prevista as string) > "2026-06-01") return []; // 2ª aplicação não feita → certificado vencido
    let conclusao = o.data_prevista as string;
    if (desc.startsWith("Limpeza e desinfecção")) conclusao = somarDias(conclusao, 12); // 12 dias atrasada
    else if (o.tipo !== "corretiva" && rnd.chance(0.06)) conclusao = somarDias(conclusao, rnd.inteiro(1, 4));
    const corretiva = CORRETIVAS.find((x) => idDe("oc:corr:" + x.k) === k);
    const custo = corretiva ? arred2(reserva * corretiva.fr) : arred2((o.custo_previsto as number) * (1 + (rnd.proximo() - 0.4) * 0.2));
    const local = (o.programa_atividade_id && PROG.find((p) => idDe("pa:" + p.k) === o.programa_atividade_id)?.executor === "equipe_local");
    return [{
      ...c0, id: idDe("ex:" + k), ...reg(`EX-${k.slice(0, 8)}`, conclusao, local ? CAMPO : ENG, local ? "Técnico de campo" : "Engenheiro responsável", `${conclusao}T18:00:00Z`),
      ocorrencia_id: o.id, data_conclusao: conclusao, hora_inicio: "08:30", hora_fim: "10:00",
      itens: [{ item: "Verificação conforme roteiro", status: "ok" }, { item: "Registro fotográfico", status: "ok" }],
      corretivas_decorrentes: null, proxima_verificacao: o.programa_atividade_id ? somarDias(o.data_prevista as string, PROG.find((p) => idDe("pa:" + p.k) === o.programa_atividade_id)!.dias) : null,
      responsavel_servico: local ? u.campo.nome : "Técnico da empresa contratada", empresa_id: local ? null : ct("construtora"), responsavel_condominio: "Zelador (fictício)", custo_real: custo,
    }];
  });

  // ---------- Inspeções (5674 4.2) -------------------------------------------------------------
  c.inspecoes = [
    { ...c0, id: idDe("insp:predial"), ...reg("INSP-2026-1", "2026-03-12", ENG, "Profissional habilitado", "2026-03-20T12:00:00Z"), tipo: "predial", data: "2026-03-12", profissional: u.engenheiro.nome + " — Sisteng", art: "ART-ES 0000004-FICT", roteiro: ["Fachadas", "Cobertura", "Estrutura aparente", "Esquadrias", "Áreas de lazer"], laudo_path: null, resumo: "Inspeção predial anual: destacamento de pastilhas, fissuras na fachada e infiltração na cobertura." },
    { ...c0, id: idDe("insp:set"), ...reg("INSP-2026-2", "2026-09-15", ENG, "Profissional habilitado", "2026-09-18T12:00:00Z"), tipo: "periodica", data: "2026-09-15", profissional: u.engenheiro.nome + " — Sisteng", art: null, roteiro: ["Portas corta-fogo", "Guarda-corpos", "Casa de máquinas"], laudo_path: null, resumo: "Inspeção trimestral de rotina." },
  ];
  const achado = (k: string, insp: string, s: string, local: string, deg: string, perda: string, acao: string, prio: string, prog: string, destino: string, obra: string | null): Linha =>
    ({ ...c0, id: idDe("ach:" + k), inspecao_id: idDe("insp:" + insp), sistema_id: sis(s), local, degradacao: deg, perda_desempenho: perda, acao_recomendada: acao, prioridade: prio, prognostico: prog, foto_path: null, destino, obra_id: obra });
  c.inspecao_achados = [
    achado("pastilhas", "predial", "fachada", "Fachadas das Torres A e B", "Destacamento de pastilhas em ~18% da área (teste de percussão).", "Perda de estanqueidade e risco de queda de placas.", "Substituir o revestimento com remoção mecânica (empresa especializada).", "alta", "Agravamento rápido pela névoa salina; risco aos usuários.", "obra", OBRA),
    achado("fissuras", "predial", "vedacoes", "Fachadas, 5º ao 12º pavimento", "Fissuras horizontais na interface alvenaria-estrutura.", "Infiltração nas unidades.", "Tratar fissuras com tela e selante antes do novo revestimento.", "alta", "Infiltrações crescentes nas unidades de fachada.", "obra", OBRA),
    achado("cobertura", "predial", "impermeabilizacao", "Cobertura das duas torres", "Manta com bolhas e rasgos; proteção mecânica fissurada.", "Infiltração no último pavimento.", "Substituir a impermeabilização da cobertura.", "alta", "Danos ao forro e à estrutura do último pavimento.", "obra", OBRA),
    achado("pcf", "set", "incendio", "Escadas da Torre B", "Duas portas corta-fogo não fecham sozinhas.", "Compartimentação comprometida em incêndio.", "Regular molas aéreas (empresa especializada).", "media", "Risco em caso de incêndio.", "corretiva", null),
    achado("guarda", "set", "esquadrias", "Terraço do salão de festas", "Pontos de corrosão nos montantes do guarda-corpo.", "Redução da seção a longo prazo.", "Tratar a corrosão e pintar na próxima manutenção bienal.", "baixa", "Estável por 12 meses.", "monitorar", null),
  ];

  // ---------- Solicitações (5674 4.2.2 c) — só a unidade ------------------------------------------
  const SOL: [string, string, string, string, string, boolean, string, number | null, number | null][] = [
    ["2026-01-14T09:10", "A-304", "hidro", "Gotejamento no teto do banheiro vindo da unidade de cima.", "portaria", false, "media", 6, 72],
    ["2026-02-03T14:20", "B-1101", "esquadrias", "Janela do hall do 11º andar não fecha.", "whatsapp", false, "baixa", 20, 96],
    ["2026-03-08T22:10", "B-Shaft", "hidro", "Vazamento forte no shaft da Torre B, água descendo pela escada.", "portaria", true, "alta", 0.5, 18],
    ["2026-04-02T08:00", "A-1502", "impermeabilizacao", "Mancha de umidade no teto da sala (último andar).", "sindico", false, "alta", 4, 30 * 24],
    ["2026-05-11T11:45", "Garagem", "eletrica", "Lâmpadas queimadas na rampa da garagem.", "portaria", false, "baixa", 3, 24],
    ["2026-06-19T16:30", "A-702", "fachada", "Pedaço de pastilha caiu na varanda.", "whatsapp", false, "alta", 2, 6],
    ["2026-07-19T18:05", "Torre A", "elevadores", "Elevador social parado entre andares com morador dentro.", "portaria", true, "alta", 0.33, 3],
    ["2026-08-07T10:00", "B-905", "hidro", "Baixa pressão de água no chuveiro.", "sindico", false, "media", 26, 120],
    ["2026-09-02T07:40", "Portaria", "automacao", "Portão da garagem abrindo devagar.", "portaria", false, "media", 5, 48],
    ["2026-10-13T13:15", "Salão", "lazer", "Infiltração no teto do salão de festas após chuva.", "sindico", false, "media", 22, 9 * 24],
    ["2026-11-04T09:30", "A-1203", "fachada", "Poeira entrando pela janela durante a remoção de pastilhas.", "whatsapp", false, "baixa", 3, 30],
    ["2026-11-21T19:20", "B-602", "hidro", "Vazamento na prumada de água fria da cozinha.", "portaria", false, "alta", 14, null],
  ];
  const somarHoras = (iso: string, h: number) => new Date(Date.parse(iso + ":00Z") + h * 3_600_000).toISOString().slice(0, 16);
  c.solicitacoes = SOL.map(([rec, un, s, desc, canal, emerg, urg, resp, concl], i) => ({
    ...c0, id: idDe("sol:" + i), ...reg(`SOL-${i + 1}`, rec.slice(0, 10), CAMPO, "Técnico de campo", concl !== null ? somarHoras(rec, concl) + ":00Z" : null),
    unidade: un, sistema_id: sis(s), descricao: desc, canal, urgencia: urg, emergencia: emerg,
    recebida_em: rec + ":00Z", primeira_resposta_em: resp !== null ? somarHoras(rec, resp) + ":00Z" : null, concluida_em: concl !== null ? somarHoras(rec, concl) + ":00Z" : null,
    responsavel: u.campo.nome, foto_path: null,
  }));

  // ---------- Reformas das unidades (16280 5.2, 6.1, 6.2) ---------------------------------------
  const RU = [
    { k: "A502", unidade: "A-502", desc: "Troca de piso e revestimento da cozinha", est: false, ved: false, sis_: false, status: "encerrada", rec: "2026-02-02", parecer: "2026-02-12", aut: "2026-02-14", ini: "2026-03-02", fim: "2026-04-17", termo: "2026-04-20", faltam: [] as string[] },
    { k: "B1203", unidade: "B-1203", desc: "Reforma de cozinha com troca de tubulação de água fria", est: false, ved: false, sis_: true, status: "em_andamento", rec: "2026-09-28", parecer: "2026-10-08", aut: "2026-10-09", ini: "2026-10-19", fim: "2026-12-18", termo: null, faltam: [] as string[] },
    { k: "A807", unidade: "A-807", desc: "Integração de varanda e troca de esquadrias", est: false, ved: true, sis_: false, status: "em_analise", rec: "2026-11-16", parecer: null, aut: null, ini: null, fim: null, termo: null, faltam: ["j", "k"] as string[] },
    { k: "B304", unidade: "B-304", desc: "Troca de revestimentos do banheiro", est: true, ved: true, sis_: false, status: "suspensa", rec: "2026-10-05", parecer: "2026-10-15", aut: "2026-10-16", ini: "2026-10-26", fim: "2026-12-11", termo: null, faltam: [] as string[] },
  ];
  c.reformas_unidade = RU.map((r, i) => ({
    ...c0, id: idDe("ru:" + r.k), ...reg(`RU-${i + 1}`, r.rec, ENG, "Profissional habilitado", r.termo ? `${r.termo}T12:00:00Z` : null),
    unidade: r.unidade, descricao: r.desc, afeta_estrutura: r.est, afeta_vedacao: r.ved, afeta_sistemas: r.sis_, status: r.status,
    plano_recebido_em: r.rec, art: r.status === "em_analise" ? null : `ART-ES 10${i}0-FICT`, profissional_proprietario: "Profissional do proprietário (fictício)",
    parecer_em: r.parecer, parecer: r.parecer ? "Plano atende aos itens 5.1 a–n; sem interferência em sistemas comuns." : null,
    autorizacao_sindico_em: r.aut, inicio: r.ini, fim: r.fim, termo_encerramento_em: r.termo, orientacao_manual_em: r.termo,
  }));
  c.reforma_unidade_itens = RU.flatMap((r) => PLANO_5_1.map((it) => ({ ...c0, id: idDe(`rui:${r.k}:${it.item}`), reforma_id: idDe("ru:" + r.k), item: it.item, entregue: !r.faltam.includes(it.item), observacao: r.faltam.includes(it.item) ? "Pendente de entrega pelo proprietário." : null })));
  c.alteracoes_escopo = [{ ...c0, id: idDe("alt:B304"), ...reg("ALT-1", "2026-11-12"), obra_id: null, reforma_unidade_id: idDe("ru:B304"), descricao: "Remoção de parede entre banheiro e quarto, fora do plano aprovado (constatada em vistoria).", constatada_em: "2026-11-12T10:00:00Z", nova_analise: null, analisada_em: null, comunicado_id: null, retomada_em: null }];
  const trabRU = [["ru-t1", "B1203", "Encanador da reforma B-1203 (fictício)", "Encanador"], ["ru-t2", "B1203", "Pedreiro da reforma B-1203 (fictício)", "Pedreiro"], ["ru-t3", "B304", "Pedreiro da reforma B-304 (fictício)", "Pedreiro"]];
  c.trabalhadores.push(...trabRU.map(([k, , nome, funcao]) => ({ ...c0, id: idDe("trab:" + k), empresa_id: null, nome, funcao, aso_validade: "2027-03-31", ativo: true })));
  c.autorizacoes_acesso.push(
    ...trabRU.map(([k, ru]) => autoriz(k, { reforma_unidade_id: idDe("ru:" + ru), trabalhador_id: idDe("trab:" + k), validade_inicio: ru === "B1203" ? "2026-10-19" : "2026-10-26", validade_fim: ru === "B1203" ? "2026-12-18" : "2026-12-11" })),
    autoriz("ru-i1", { reforma_unidade_id: idDe("ru:B1203"), tipo: "insumo", insumo: "Tubos e revestimentos (carga manual pelo elevador de serviço)", hora_inicio: "09:00", hora_fim: "11:00", validade_inicio: "2026-10-19", validade_fim: "2026-12-18" }),
    autoriz("ru-a502", { reforma_unidade_id: idDe("ru:A502"), tipo: "insumo", insumo: "Pisos e argamassa", validade_inicio: "2026-03-02", validade_fim: "2026-04-17", status: "cancelada", cancelada_em: "2026-04-20T12:00:00Z", motivo_cancelamento: "Termo de encerramento (16280 6.1.3 b)." }),
  );
  c.comunicados_formais = [
    { ...c0, id: idDe("com:fachada"), ...reg("COM-2026-1", "2026-05-20"), obra_id: OBRA, reforma_unidade_id: null, plano_id: PLANO, tipo: "plano_reforma", destinatario: SINDICA, enviado_em: "2026-05-20T15:00:00Z", meio: "Plataforma (PDF) e e-mail", ciencia_em: "2026-05-22T10:30:00Z", ciencia_por: SINDICA },
    { ...c0, id: idDe("com:elev"), ...reg("COM-2025-1", "2025-04-15"), obra_id: OBRA_ELEV, reforma_unidade_id: null, plano_id: PLANO_ELEV, tipo: "plano_reforma", destinatario: "Otávio Maresia (fictício)", enviado_em: "2025-04-15T15:00:00Z", meio: "Plataforma (PDF)", ciencia_em: "2025-04-16T09:00:00Z", ciencia_por: "Otávio Maresia (fictício)" },
  ];

  // ---------- Documentos legais (14037 Anexo A) e arquivo (5674 7) -------------------------------
  const emissoes: Record<string, string> = { D22: "2026-06-15", D40: "2026-04-20", D26: "2026-03-20", D27: "2024-03-20", D31: "2026-02-01", D32: "2026-02-10", D33: "2026-02-10", D34: "2026-05-05", D35: "2026-04-15", D37: "2026-03-01", D38: "2026-04-06", D39: "2026-04-06", D10: "2025-07-01", D21: "2025-06-01", D23: "2026-06-25", D24: "2026-08-01", D25: "2026-08-10" };
  const somarMesesData = (d: string, m: number) => { const [a, mm, dd] = d.split("-").map(Number); const t = new Date(Date.UTC(a, mm - 1 + m, dd)); return t.toISOString().slice(0, 10); };
  c.documentos_legais = ANEXO_A_14037.map((d) => {
    const em = d.periodicidadeMeses ? emissoes[d.codigo] ?? "2026-01-15" : null;
    return {
      ...c0, id: idDe("doc:" + d.codigo), ...reg(`DOC-${d.codigo}`, em ?? "2009-06-30", ENG, "Engenheiro responsável"), ref_codigo: d.codigo, documento: d.documento,
      aplicavel: d.codigo !== "D19", presente: d.codigo !== "D19", emissao: em, validade: em && d.periodicidadeMeses ? somarMesesData(em, d.periodicidadeMeses) : null,
      periodicidade_meses: d.periodicidadeMeses, responsavel_renovacao: d.renovacao, qualificacao_responsavel: d.periodicidadeMeses ? "Empresa especializada com responsável técnico (fictício)" : null, arquivo_path: null,
    };
  });
  c.checklist_7_1 = DOCUMENTACAO_7_1.map((i) => ({ ...c0, id: idDe("c71:" + i.item), item: i.item, presente: !["b", "j"].includes(i.item), evidencia: ["b", "j"].includes(i.item) ? null : "Arquivo digital na plataforma" }));
  const ARQ: [string, string, string, string | null][] = [
    ["manual", "Manual das áreas comuns 2009 (fora de utilização)", "Manual", null], ["manual", "Encarte 2025 — elevadores", "Encarte do manual", OBRA_ELEV],
    ["programa", "Programa de manutenção v1", "Programa", null], ["programa", "Plano anual 2026 e previsão orçamentária", "Plano anual", null], ["programa", "Ata da AGO de 10/12/2025", "Ata", null],
    ["contratacao", "Propostas da obra da fachada (3)", "Propostas", OBRA], ["contratacao", "Mapa de cotação da fachada", "Mapa de cotação", OBRA], ["contratacao", "Contrato com a Construtora Maré Alta (fictícia)", "Contrato", OBRA], ["contratacao", "Termo de garantia inicial", "Termo de garantia", OBRA],
    ["execucao", "ART de execução da fachada", "ART", OBRA], ["execucao", "Laudo da inspeção predial 2026", "Laudo", null], ["execucao", "Relatórios mensais da obra (jun–out)", "Relatório", OBRA], ["execucao", "Termo de encerramento — elevadores", "Termo de encerramento", OBRA_ELEV], ["execucao", "Termo de garantia definitivo — elevadores", "Termo de garantia", OBRA_ELEV],
    ["arquivo", "Livro de registro de manutenção 2025", "Livro de registro", null], ["arquivo", "Dossiê recebido da gestão 2024–2025", "Dossiê", null],
  ];
  c.arquivo_registros = ARQ.map(([fase, titulo, tipo, obra], i) => ({ ...c0, id: idDe("arq:" + i), ...reg(`ARQ-${String(i + 1).padStart(3, "0")}`, "2026-11-20"), fase, titulo, tipo_documento: tipo, obra_id: obra, arquivo_path: null, disponivel_condomino: true }));
  c.dossies = [{ ...c0, id: idDe("dossie:2025"), ...reg("DOS-2025", "2025-12-28", ENG, "Engenheiro responsável", "2026-01-05T12:00:00Z"), sindico_anterior: "Otávio Maresia (fictício)", sindico_sucessor: SINDICA, gerado_em: "2025-12-28", recebido_em: "2026-01-05" }];
  c.dossie_itens = ARQ.slice(0, 12).map(([, titulo], i) => ({ ...c0, id: idDe("di:" + i), dossie_id: idDe("dossie:2025"), ordem: i + 1, descricao: titulo, entregue: true, recebido: true }));

  // ---------- Fotos e avisos ---------------------------------------------------------------
  const FOTOS: [string, string, string, string | null, string, boolean][] = [
    ["2026-03-12", "antes", "Pastilhas destacadas na fachada da Torre A (inspeção predial)", null, "fachadaA", true],
    ["2026-03-12", "antes", "Fissuras horizontais na fachada", null, "fachadaA", true],
    ["2026-03-12", "antes", "Manta da cobertura com bolhas", null, "cobertura", true],
    ["2026-06-12", "durante", "Canteiro montado na garagem", "1.1", "garagem", true],
    ["2026-06-30", "durante", "Balancins e telas instalados na Torre A", "1.2", "fachadaA", true],
    ["2026-07-20", "durante", "Remoção das pastilhas na Torre A", "2.1", "fachadaA", true],
    ["2026-08-20", "durante", "Manta aplicada na cobertura", "4.2", "cobertura", true],
    ["2026-09-24", "durante", "Recuperação do emboço da Torre A", "2.2", "fachadaA", true],
    ["2026-10-05", "durante", "Remoção na Torre B", "3.1", "fachadaB", true],
    ["2026-10-29", "durante", "Teste de estanqueidade da cobertura", "4.3", "cobertura", true],
    ["2026-11-10", "depois", "Fachada norte da Torre A recebida", "2.4", "fachadaA", true],
    ["2026-11-18", "durante", "Assentamento das pastilhas na Torre A", "2.3", "fachadaA", true],
    ["2026-10-28", "durante", "Trecho de rejunte com falha (NC-2)", "2.4", "fachadaA", false],
    ["2026-08-19", "durante", "Área isolada após quase acidente", "1.2", "fachadaA", false],
  ];
  c.fotos = FOTOS.map(([data, fase, legenda, ativ, loc, pub], i) => ({
    ...c0, id: idDe("foto:" + i), ...reg(`FOT-${String(i + 1).padStart(2, "0")}`, data, CAMPO, "Técnico de campo"),
    obra_id: OBRA, atividade_id: ativ ? ativId(ativ) : null, local_id: idDe("local:" + loc), data, fase, legenda, storage_path: `${COND}/fotos/foto-${String(i + 1).padStart(2, "0")}.svg`, publicada: pub,
  }));
  c.avisos = [
    { ...c0, id: idDe("av:1"), obra_id: OBRA, tipo: "ruido", titulo: "Remoção de pastilhas na Torre B", texto: "Ruído alto de martelete na fachada da Torre B. Mantenha as janelas fechadas nesse horário.", inicio: "2026-08-17", fim: "2026-10-20", horario: "09h–12h e 13h30–16h30", local_id: idDe("local:fachadaB"), sistema_id: sis("fachada"), publicado: true },
    { ...c0, id: idDe("av:2"), obra_id: null, tipo: "falta_agua", titulo: "Limpeza dos reservatórios", texto: "Falta de água nas duas torres durante a limpeza e desinfecção dos reservatórios.", inicio: "2026-06-15", fim: "2026-06-15", horario: "08h–16h", local_id: null, sistema_id: sis("hidro"), publicado: true },
    { ...c0, id: idDe("av:3"), obra_id: OBRA, tipo: "area_interditada", titulo: "Piscina interditada", texto: "A piscina e o deck ficam fechados durante a impermeabilização do entorno.", inicio: "2026-11-03", fim: "2026-12-20", horario: "Dia todo", local_id: idDe("local:piscina"), sistema_id: sis("lazer"), publicado: true },
    { ...c0, id: idDe("av:4"), obra_id: OBRA, tipo: "ruido", titulo: "Corte de pastilhas na Torre B", texto: "Ruído de serra para corte de peças na fachada da Torre B.", inicio: "2026-11-16", fim: "2026-12-18", horario: "09h–12h", local_id: idDe("local:fachadaB"), sistema_id: sis("fachada"), publicado: true },
    { ...c0, id: idDe("av:5"), obra_id: null, tipo: "elevador_parado", titulo: "Preventiva dos elevadores da Torre A", texto: "Um elevador por vez ficará parado para a manutenção preventiva mensal.", inicio: "2026-12-02", fim: "2026-12-02", horario: "09h–12h", local_id: idDe("local:torreA"), sistema_id: sis("elevadores"), publicado: true },
  ];

  // ---------- Orientações da página do morador (14037 5.7.2; 16280 5.2, 6.2) ---------------------
  const ori = (secao: string, chave: string, titulo: string, texto: string, ordem: number, ref: string, cap: number | null): Linha =>
    ({ ...c0, id: idDe(`ori:${secao}:${chave}`), secao, chave, titulo, texto, ordem, ref_norma: ref, capitulo_manual: cap, publicado: true });
  c.orientacoes_morador = [
    ori("emergencia", "gas", "Cheiro de gás", "Não acenda luzes nem use interruptores. Feche o registro de gás da sua unidade, abra as janelas, saia do apartamento e avise a portaria. Ligue para a distribuidora de gás.", 1, "14037 5.7.2.1 a", 7),
    ori("emergencia", "agua", "Vazamento de água", "Feche o registro geral da unidade (área de serviço). Se o vazamento vier de área comum ou de outro apartamento, avise a portaria imediatamente.", 2, "14037 5.7.2.1 a", 7),
    ori("emergencia", "eletrica", "Falha elétrica", "Desligue o disjuntor geral do seu quadro. Não mexa em fios expostos. Se a falta de energia for no prédio todo, o gerador atende elevadores, bombas e iluminação de emergência.", 3, "14037 5.7.2.1 a", 7),
    ori("emergencia", "incendio", "Incêndio", "Acione o alarme mais próximo, ligue 193 e desça pelas escadas, fechando as portas corta-fogo atrás de você. Nunca use o elevador.", 4, "14037 5.7.2.1 a; 5.7.2.2", 7),
    ori("emergencia", "elevador", "Elevador parado", "Mantenha a calma e use o botão de alarme ou o interfone da cabina. Não tente abrir a porta. A portaria aciona a empresa de manutenção.", 5, "14037 5.7.2.1 a", 7),
    ori("rotas_fuga", "rotas", "Rotas de fuga", "Cada torre tem uma escada enclausurada com portas corta-fogo que levam ao térreo. Durante a obra, a saída de emergência da piscina está com rota alternativa sinalizada pelo salão de festas.", 1, "14037 5.7.2.2; 16280 5.2.2", 7),
    ori("antes_reformar", "quando", "Quando preciso de plano de reforma?", "Sempre que a reforma mexer em estrutura, paredes, instalações (água, esgoto, gás, elétrica), impermeabilização ou fachada. Troca simples de pintura não precisa.", 1, "16280 5.2; 14037 5.7.2.3", 7),
    ori("antes_reformar", "documentos", "O que entregar ao síndico", "Plano de reforma assinado por profissional habilitado com ART/RRT, cronograma, lista de trabalhadores e empresas, e local de descarte do entulho — antes de começar.", 2, "16280 5.1; 6.2.1", 7),
    ori("antes_reformar", "horarios", "Horários permitidos", "Segunda a sexta, das 8h às 17h; sábado, das 8h às 12h. Barulho alto só das 9h às 12h e das 13h30 às 16h30.", 3, "16280 5.1 c, f", 7),
    ori("antes_reformar", "nunca", "O que nunca pode ser alterado sem análise técnica", "Pilares, vigas e lajes; paredes entre unidades; prumadas de água, esgoto e gás; impermeabilização de varandas e banheiros; fachada e esquadrias externas.", 4, "14037 5.7.2.3 a–d; 16280 Anexo A", 7),
  ];

  // ---------- Publicação para o morador (calculada por /lib/calculo) -----------------------------
  c.publicacoes_obra = [{ ...c0, id: idDe("pub:fachada"), obra_id: OBRA, data_corte: DATA_STATUS, dados: montarPublicacao(cpm, previsto, realizado, pesos), ativa: true }];

  // ---------- Aprovações (Anexo B, linha de base, reprogramação, programa, plano) -----------------
  const apr = (k: string, tipo: string, entidade: string, ent: string, de: string | null, para: string | null, parecer: string, por: string, em: string): Linha =>
    ({ ...c0, id: idDe("apr:" + k), tipo, entidade, entidade_id: ent, de, para, parecer, aprovado_por: por, aprovado_em: em });
  const ETAPAS = ["escopo", "requisitos", "plano", "liberacao", "execucao_encerramento", "documentacao", "concluida"];
  const datasFachada = ["2026-03-25T14:00:00Z", "2026-04-15T14:00:00Z", "2026-05-22T16:00:00Z", "2026-05-29T17:00:00Z"];
  const datasElev = ["2025-03-20T14:00:00Z", "2025-04-08T14:00:00Z", "2025-04-16T14:00:00Z", "2025-05-02T14:00:00Z", "2025-10-15T14:00:00Z", "2025-10-20T14:00:00Z"];
  c.aprovacoes = [
    ...datasFachada.map((d, i) => apr(`fach:${i}`, "etapa_obra", "obras", OBRA, ETAPAS[i], ETAPAS[i + 1], ["Escopo e classificação aprovados.", "Diretrizes 4 a–h atendidas.", "Plano completo e ciência da síndica em 22/05.", "Frentes liberadas (exceto piscina)."][i], ENG, d)),
    ...datasElev.map((d, i) => apr(`elev:${i}`, "etapa_obra", "obras", OBRA_ELEV, ETAPAS[i], ETAPAS[i + 1], "Passagem aprovada.", ENG, d)),
    apr("lb", "linha_base", "linhas_base", LB, null, null, "Linha de base aprovada.", ADM, "2026-05-20T18:00:00Z"),
    apr("rep1", "reprogramacao", "reprogramacoes", REP, null, null, "Reprogramação nº 1 aprovada (chuvas).", ADM, "2026-09-11T14:00:00Z"),
    apr("prog", "programa", "programa_versoes", PV, null, null, "Programa v1 aprovado.", ADM, "2025-12-10T12:00:00Z"),
    apr("pa26", "plano_anual", "planos_anuais", P26, null, null, "Plano 2026 aprovado em AGO.", ADM, "2025-12-10T20:00:00Z"),
  ];
  c.retificacoes = [];

  return c;
}

/** Retrato da obra para a página do morador: só percentuais, datas, nomes e status. */
export function montarPublicacao(
  cpm: ReturnType<typeof calcularCPM>,
  previsto: Record<string, number[]>,
  realizado: Record<string, number[]>,
  pesos: Record<string, number>,
) {
  const iCorte = MESES_OBRA.indexOf(MES_CORTE);
  const prevAc = (ids: string[], i: number) => {
    const p = ids.reduce((s, k) => s + pesos[k], 0);
    return ids.reduce((s, k) => s + (pesos[k] / p) * acumuladoAte(previsto[k], i), 0);
  };
  const realAc = (ids: string[], i: number) => {
    const p = ids.reduce((s, k) => s + pesos[k], 0);
    return ids.reduce((s, k) => s + (pesos[k] / p) * acumuladoAte(realizado[k], i), 0);
  };
  const todas = ATIVIDADES.map((a) => a.chave);
  const etapas = GRUPOS.map((g) => {
    const ids = ATIVIDADES.filter((a) => a.grupo === g.chave).map((a) => a.chave);
    const inicio = ids.map((k) => cpm.atividades[k].inicio).sort()[0];
    const termino = ids.map((k) => cpm.atividades[k].termino).sort().at(-1)!;
    const previstoPct = arred2(prevAc(ids, iCorte));
    const realizadoPct = arred2(realAc(ids, iCorte));
    return { nome: g.nome, local: g.local, inicio, termino, previsto: previstoPct, realizado: realizadoPct, status: statusAtividade(previstoPct, realizadoPct) };
  });
  const semana = (ini: string) => {
    const fim = somarDias(ini, 6);
    return ATIVIDADES.filter((a) => cpm.atividades[a.chave].inicio <= fim && cpm.atividades[a.chave].termino >= ini)
      .map((a) => ({ atividade: a.nome, local: a.local, ruido: a.ruido ? a.ruido.horario : null }));
  };
  const semanaAtual = inicioSemanaQuinta(DATA_STATUS);
  const geralPrev = arred2(prevAc(todas, iCorte));
  const geralReal = arred2(realAc(todas, iCorte));
  return {
    avanco_geral: { previsto: geralPrev, realizado: geralReal, referencia: MES_CORTE },
    status_geral: statusAtividade(geralPrev, geralReal),
    etapas,
    curva_s: MESES_OBRA.map((m, i) => ({ mes: m, previsto: arred2(prevAc(todas, i)), realizado: i <= iCorte ? arred2(realAc(todas, i)) : null })),
    cronograma: etapas.map((e) => ({ etapa: e.nome, inicio: e.inicio, termino: e.termino })),
    semana_atual: { inicio: semanaAtual, atividades: semana(semanaAtual) },
    proxima_semana: { inicio: somarDias(semanaAtual, 7), atividades: semana(somarDias(semanaAtual, 7)) },
  };
}

export const IDS = { COND, OBRA, OBRA_ELEV };
