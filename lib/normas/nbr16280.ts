/**
 * ABNT NBR 16280:2024 — Reforma em edificações. Catálogos resumidos (títulos dos itens, sem transcrição).
 */

export type Executor = "equipe_local" | "capacitada" | "especializada";
export const EXECUTOR_ROTULO: Record<Executor, string> = {
  equipe_local: "Equipe de manutenção local",
  capacitada: "Empresa capacitada",
  especializada: "Empresa especializada",
};

/** 16280 4 a–h — plano formal de diretrizes. */
export const DIRETRIZES_4 = [
  { item: "a", titulo: "Preservação dos sistemas de segurança existentes" },
  { item: "b", titulo: "Modificações que afetem segurança ou sistemas comuns submetidas a análise técnica, com documentos de responsabilidade técnica" },
  { item: "c", titulo: "Meios de proteção dos usuários e da vizinhança contra danos da obra" },
  { item: "d", titulo: "Descrição clara e objetiva dos processos, atendendo aos regulamentos" },
  { item: "e", titulo: "Registro e aprovação nos órgãos competentes, quando aplicável" },
  { item: "f", titulo: "Condições de garantia conforme NBR 17170" },
  { item: "g", titulo: "Previsão de recursos materiais, técnicos, financeiros e humanos e mitigação de riscos" },
  { item: "h", titulo: "Continuidade dos tipos de manutenção após a obra" },
] as const;

/** 16280 5.1 a–n — conteúdo do plano de reforma (escopo B2: os 14 itens). */
export const PLANO_5_1 = [
  { item: "a", titulo: "Legislação e normas técnicas pertinentes" },
  { item: "b", titulo: "Segurança da edificação e dos usuários durante e após a obra" },
  { item: "c", titulo: "Circulação de insumos e funcionários nos horários permitidos" },
  { item: "d", titulo: "Projetos, desenhos, memoriais e referências técnicas" },
  { item: "e", titulo: "Escopo dos serviços" },
  { item: "f", titulo: "Atividades ruidosas e nível máximo de pressão sonora previsto" },
  { item: "g", titulo: "Materiais tóxicos, combustíveis e inflamáveis" },
  { item: "h", titulo: "Localização e implicações no entorno" },
  { item: "i", titulo: "Cronograma da reforma" },
  { item: "j", titulo: "Empresas, profissionais e funcionários envolvidos" },
  { item: "k", titulo: "Responsabilidade técnica por projeto, execução e supervisão" },
  { item: "l", titulo: "Planejamento do descarte de resíduos" },
  { item: "m", titulo: "Local de armazenamento de insumos e resíduos" },
  { item: "n", titulo: "Obrigatoriedade de atualizar o manual (NBR 14037) e implicações nas garantias (NBR 17170)" },
] as const;

/** 16280 Anexo B — fluxo de gestão da obra de reforma (escopo B: etapas com aprovação). */
export const ETAPAS_ANEXO_B = [
  { etapa: "escopo", titulo: "Escopo" },
  { etapa: "requisitos", titulo: "Requisitos" },
  { etapa: "plano", titulo: "Plano" },
  { etapa: "liberacao", titulo: "Liberação" },
  { etapa: "execucao_encerramento", titulo: "Execução e encerramento" },
  { etapa: "documentacao", titulo: "Documentação" },
  { etapa: "concluida", titulo: "Concluída" },
] as const;
export type EtapaObra = (typeof ETAPAS_ANEXO_B)[number]["etapa"];

/** 16280 Anexo A, Tabela A.1 — executor exigido por sistema e atividade (exemplos não restritivos). */
export const ANEXO_A_16280: { codigo: string; sistema: string; atividade: string; executor: Executor }[] = [
  { codigo: "EQ-1", sistema: "Equipamentos industrializados", atividade: "Instalação de equipamento com características diferentes do projeto original", executor: "especializada" },
  { codigo: "EQ-2", sistema: "Equipamentos industrializados", atividade: "Reforma para continuidade de uso do equipamento", executor: "capacitada" },
  { codigo: "HS-1", sistema: "Hidrossanitário", atividade: "Alteração do sistema ou equipamentos com demanda diferente da projetada", executor: "especializada" },
  { codigo: "HS-2", sistema: "Hidrossanitário", atividade: "Reforma de dispositivos mantendo as características originais", executor: "capacitada" },
  { codigo: "IN-1", sistema: "Prevenção e combate a incêndio", atividade: "Alteração do sistema ou equipamentos com demanda diferente da projetada", executor: "especializada" },
  { codigo: "IN-2", sistema: "Prevenção e combate a incêndio", atividade: "Reforma de dispositivos mantendo as características originais", executor: "capacitada" },
  { codigo: "EL-1", sistema: "Instalações elétricas", atividade: "Alteração do sistema ou equipamentos com demanda diferente da projetada", executor: "especializada" },
  { codigo: "EL-2", sistema: "Instalações elétricas", atividade: "Reforma de dispositivos mantendo as características originais", executor: "capacitada" },
  { codigo: "GA-1", sistema: "Instalações de gás", atividade: "Alteração do sistema ou equipamentos com demanda diferente da projetada", executor: "especializada" },
  { codigo: "GA-2", sistema: "Instalações de gás", atividade: "Reforma de dispositivos mantendo as características originais", executor: "capacitada" },
  { codigo: "DC-1", sistema: "Dados e comunicação", atividade: "Alteração do sistema ou equipamentos com demanda diferente da projetada", executor: "especializada" },
  { codigo: "DC-2", sistema: "Dados e comunicação", atividade: "Reforma de dispositivos mantendo as características originais", executor: "capacitada" },
  { codigo: "AU-1", sistema: "Automação", atividade: "Alteração do sistema ou equipamentos com demanda diferente da projetada", executor: "especializada" },
  { codigo: "AU-2", sistema: "Automação", atividade: "Reforma de dispositivos mantendo as características originais", executor: "capacitada" },
  { codigo: "AC-1", sistema: "Ar-condicionado, exaustão, ventilação", atividade: "Alteração do sistema ou equipamentos com demanda diferente da projetada", executor: "especializada" },
  { codigo: "AC-2", sistema: "Ar-condicionado, exaustão, ventilação", atividade: "Reforma de dispositivos mantendo as características originais", executor: "capacitada" },
  { codigo: "NC-1", sistema: "Novos componentes à edificação", atividade: "Componente não previsto no projeto ou em desacordo com o manual; alteração de áreas", executor: "especializada" },
  { codigo: "RV-1", sistema: "Revestimentos", atividade: "Troca de revestimento sem martelete ou ferramenta de alto impacto", executor: "capacitada" },
  { codigo: "RV-2", sistema: "Revestimentos", atividade: "Troca de revestimento com martelete ou ferramenta de alto impacto", executor: "especializada" },
  { codigo: "IM-1", sistema: "Impermeabilização", atividade: "Substituição ou interferência na integridade ou proteção mecânica", executor: "especializada" },
  { codigo: "VE-1", sistema: "Vedação", atividade: "Interferência na integridade, alteração da disposição, retirada ou inserção de elementos", executor: "especializada" },
  { codigo: "ES-1", sistema: "Esquadrias e fachada cortina", atividade: "Alteração do sistema ou especificação diferente da original", executor: "especializada" },
  { codigo: "ES-2", sistema: "Esquadrias e fachada cortina", atividade: "Reforma ou substituição mantendo as características originais", executor: "capacitada" },
  { codigo: "ET-1", sistema: "Estrutura", atividade: "Qualquer intervenção estrutural (furos, seções, cargas, reforço, recuperação, área, função, remoção ou acréscimo de paredes)", executor: "especializada" },
];

const ORDEM_EXECUTOR: Executor[] = ["equipe_local", "capacitada", "especializada"];

/**
 * Executor exigido sugerido (escopo B1): o mais exigente entre os itens do Anexo A escolhidos.
 * Sem item escolhido, devolve null (o engenheiro decide e justifica).
 */
export function sugerirExecutor(codigosAnexoA: string[]): { executor: Executor; motivo: string } | null {
  const itens = ANEXO_A_16280.filter((i) => codigosAnexoA.includes(i.codigo));
  if (itens.length === 0) return null;
  const maisExigente = itens.reduce((m, i) => (ORDEM_EXECUTOR.indexOf(i.executor) > ORDEM_EXECUTOR.indexOf(m.executor) ? i : m));
  return {
    executor: maisExigente.executor,
    motivo: `NBR 16280 Anexo A — ${maisExigente.sistema}: ${maisExigente.atividade}`,
  };
}
