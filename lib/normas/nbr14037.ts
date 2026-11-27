/**
 * ABNT NBR 14037:2011 — Manual de uso, operação e manutenção. Catálogos resumidos.
 */

/** 14037 4.2, Tabela 1 — 7 capítulos do manual. */
export const CAPITULOS_TABELA_1 = [
  { numero: 1, titulo: "Apresentação", subdivisoes: ["Índice", "Introdução", "Definições"], ref: "5.1" },
  { numero: 2, titulo: "Garantias e assistência técnica", subdivisoes: ["Garantias e assistência técnica"], ref: "5.2" },
  { numero: 3, titulo: "Memorial descritivo", subdivisoes: ["Memorial descritivo"], ref: "5.3" },
  { numero: 4, titulo: "Fornecedores", subdivisoes: ["Relação de fornecedores", "Relação de projetistas", "Serviços de utilidade pública"], ref: "5.4" },
  {
    numero: 5,
    titulo: "Operação, uso e limpeza",
    subdivisoes: [
      "Sistemas hidrossanitários", "Sistemas eletroeletrônicos", "SPDA", "Ar-condicionado, ventilação e calefação", "Automação", "Comunicação",
      "Incêndio", "Fundações e estruturas", "Vedações", "Revestimentos", "Pisos", "Coberturas", "Jardins, paisagismo e lazer", "Esquadrias e vidros", "Ligações públicas",
    ],
    ref: "5.5",
  },
  { numero: 6, titulo: "Manutenção", subdivisoes: ["Programa de manutenção preventiva", "Registros", "Inspeções"], ref: "5.6" },
  {
    numero: 7,
    titulo: "Informações complementares",
    subdivisoes: ["Meio ambiente e sustentabilidade", "Segurança", "Operação dos equipamentos", "Documentação técnica e legal", "Elaboração e entrega", "Atualização do manual"],
    ref: "5.7",
  },
] as const;

/** 14037 5.7.2.1 a — emergências típicas (página do morador). */
export const EMERGENCIAS_5_7_2_1 = [
  { chave: "gas", titulo: "Vazamento de gás" },
  { chave: "agua", titulo: "Vazamento de água" },
  { chave: "eletrica", titulo: "Falha no sistema elétrico" },
  { chave: "incendio", titulo: "Incêndio" },
  { chave: "elevador", titulo: "Elevador parado" },
] as const;

/** 14037 5.7.2.3 a–g — modificações e limitações (página do morador: "Antes de reformar"). */
export const MODIFICACOES_5_7_2_3 = [
  { item: "a", titulo: "Alterações na estrutura exigem análise técnica prévia" },
  { item: "b", titulo: "Alterações em vedações e demais sistemas exigem análise técnica prévia" },
  { item: "c", titulo: "Limitações de uso devem ser consultadas antes" },
  { item: "d", titulo: "Modificações que afetem o desempenho, inclusive do vizinho, exigem análise técnica" },
  { item: "e", titulo: "Toda alteração tem documentação específica (projeto e memorial)" },
  { item: "f", titulo: "O manual vale para as condições originais; alterações exigem atualização" },
  { item: "g", titulo: "Quando aplicável, registro e aprovação nos órgãos competentes" },
] as const;

/**
 * 14037 Anexo A, Tabela A.1 — documentação técnica e legal do condomínio.
 * periodicidadeMeses: null = sem renovação periódica; verificarLegislacao: periodicidade configurável (escopo, decisões pendentes).
 */
export const ANEXO_A_14037: { codigo: string; documento: string; fornecimento: "construtora" | "condominio"; renovacao: string; periodicidadeMeses: number | null; verificarLegislacao?: boolean }[] = [
  { codigo: "D01", documento: "Manual do proprietário", fornecimento: "construtora", renovacao: "Proprietário, quando houver alteração", periodicidadeMeses: null },
  { codigo: "D02", documento: "Manual das áreas comuns", fornecimento: "construtora", renovacao: "Condomínio, quando houver alteração", periodicidadeMeses: null },
  { codigo: "D03", documento: "Certificados de garantia dos equipamentos", fornecimento: "construtora", renovacao: "Condomínio, a cada aquisição/manutenção", periodicidadeMeses: null },
  { codigo: "D04", documento: "Notas fiscais dos equipamentos", fornecimento: "construtora", renovacao: "Condomínio, a cada aquisição/manutenção", periodicidadeMeses: null },
  { codigo: "D05", documento: "Manuais técnicos dos equipamentos", fornecimento: "construtora", renovacao: "Condomínio, a cada aquisição/manutenção", periodicidadeMeses: null },
  { codigo: "D06", documento: "Auto de conclusão (habite-se)", fornecimento: "construtora", renovacao: "Não há", periodicidadeMeses: null },
  { codigo: "D07", documento: "Alvará de aprovação e execução", fornecimento: "construtora", renovacao: "Não há", periodicidadeMeses: null },
  { codigo: "D08", documento: "Alvará de instalação de elevadores", fornecimento: "construtora", renovacao: "Não há", periodicidadeMeses: null },
  { codigo: "D09", documento: "Alvará de funcionamento de elevadores", fornecimento: "construtora", renovacao: "Condomínio", periodicidadeMeses: null },
  { codigo: "D10", documento: "Auto de vistoria do corpo de bombeiros (AVCB)", fornecimento: "construtora", renovacao: "Condomínio", periodicidadeMeses: 36, verificarLegislacao: true },
  { codigo: "D11", documento: "Projetos legais aprovados (arquitetura e incêndio)", fornecimento: "construtora", renovacao: "Não há", periodicidadeMeses: null },
  { codigo: "D12", documento: "Projetos aprovados em concessionárias", fornecimento: "construtora", renovacao: "Não há", periodicidadeMeses: null },
  { codigo: "D13", documento: "Projetos executivos", fornecimento: "construtora", renovacao: "Não há", periodicidadeMeses: null },
  { codigo: "D14", documento: "Memorial de incorporação", fornecimento: "construtora", renovacao: "Não há", periodicidadeMeses: null },
  { codigo: "D15", documento: "Especificação e instituição de condomínio", fornecimento: "condominio", renovacao: "Não há", periodicidadeMeses: null },
  { codigo: "D16", documento: "Ata da assembleia de instalação (registrada)", fornecimento: "condominio", renovacao: "A cada alteração do síndico", periodicidadeMeses: null },
  { codigo: "D17", documento: "Convenção condominial", fornecimento: "condominio", renovacao: "Quando necessário", periodicidadeMeses: null },
  { codigo: "D18", documento: "Regulamento interno", fornecimento: "condominio", renovacao: "Quando necessário", periodicidadeMeses: null },
  { codigo: "D19", documento: "Licenças ambientais", fornecimento: "construtora", renovacao: "Quando necessário", periodicidadeMeses: null },
  { codigo: "D20", documento: "Atestado de start-up do gerador", fornecimento: "construtora", renovacao: "Não há", periodicidadeMeses: null },
  { codigo: "D21", documento: "Certificado de abrangência do grupo gerador", fornecimento: "construtora", renovacao: "Condomínio, a cada 3 anos (residencial)", periodicidadeMeses: 36 },
  { codigo: "D22", documento: "Certificado de limpeza e potabilidade dos reservatórios", fornecimento: "construtora", renovacao: "Condomínio", periodicidadeMeses: 6 },
  { codigo: "D23", documento: "Declaração de limpeza de poços e caixas de esgoto e drenagem", fornecimento: "construtora", renovacao: "Condomínio", periodicidadeMeses: 12 },
  { codigo: "D24", documento: "Atestado de instalação de gás e instalações hidráulicas", fornecimento: "construtora", renovacao: "Condomínio", periodicidadeMeses: 12, verificarLegislacao: true },
  { codigo: "D25", documento: "Atestado de instalações elétricas", fornecimento: "construtora", renovacao: "Condomínio", periodicidadeMeses: 12, verificarLegislacao: true },
  { codigo: "D26", documento: "Atestado do SPDA", fornecimento: "construtora", renovacao: "Condomínio", periodicidadeMeses: 12 },
  { codigo: "D27", documento: "Medição ôhmica", fornecimento: "construtora", renovacao: "Condomínio, a cada 5 anos (residencial)", periodicidadeMeses: 60 },
  { codigo: "D28", documento: "Modelo do programa de manutenção preventiva", fornecimento: "construtora", renovacao: "Não há", periodicidadeMeses: null },
  { codigo: "D29", documento: "Livro de atas de assembleias", fornecimento: "condominio", renovacao: "A cada alteração", periodicidadeMeses: null },
  { codigo: "D30", documento: "Inscrição no CNPJ", fornecimento: "condominio", renovacao: "A cada alteração do síndico", periodicidadeMeses: null },
  { codigo: "D31", documento: "Apólice de seguro de incêndio (obrigatório)", fornecimento: "condominio", renovacao: "Condomínio", periodicidadeMeses: 12 },
  { codigo: "D32", documento: "PPRA/PGR", fornecimento: "condominio", renovacao: "Condomínio", periodicidadeMeses: 12 },
  { codigo: "D33", documento: "PCMSO", fornecimento: "condominio", renovacao: "Condomínio", periodicidadeMeses: 12 },
  { codigo: "D34", documento: "Atestado de brigada de incêndio", fornecimento: "condominio", renovacao: "Condomínio", periodicidadeMeses: 12 },
  { codigo: "D35", documento: "Relatório de inspeção anual dos elevadores (RIA)", fornecimento: "condominio", renovacao: "Condomínio", periodicidadeMeses: 12 },
  { codigo: "D36", documento: "Contrato de manutenção de elevadores", fornecimento: "condominio", renovacao: "Validade do contrato", periodicidadeMeses: 12 },
  { codigo: "D37", documento: "Contrato de manutenção do gerador", fornecimento: "condominio", renovacao: "Condomínio", periodicidadeMeses: 12 },
  { codigo: "D38", documento: "Contrato de prevenção e combate a incêndio", fornecimento: "condominio", renovacao: "Condomínio", periodicidadeMeses: 12 },
  { codigo: "D39", documento: "Certificado de teste dos equipamentos de incêndio", fornecimento: "construtora", renovacao: "Condomínio", periodicidadeMeses: 12, verificarLegislacao: true },
  { codigo: "D40", documento: "Certificado de desratização e desinsetização", fornecimento: "condominio", renovacao: "Condomínio", periodicidadeMeses: 6 },
];
