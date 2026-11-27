/**
 * ABNT NBR 5674:2024 — Manutenção de edificações. Catálogos resumidos (títulos dos itens, sem transcrição).
 */
import type { Executor } from "./nbr16280.ts";

/** 5674 4.1.3 — tipos de manutenção. */
export const TIPOS_MANUTENCAO = ["rotineira", "preventiva", "corretiva"] as const;

/** 5674 6.2.1–6.2.3 + 16280 5.2.1, 5.2.2, 6.1.1 e — checklist de liberação por frente (escopo B5). */
export const LIBERACAO_FRENTE = [
  { item: "condicoes_seguras", titulo: "Condições para realização segura dos serviços", ref: "5674 6.2.1 a" },
  { item: "protecao_usuarios", titulo: "Proteção dos usuários contra danos da obra", ref: "5674 6.2.1 b; 16280 4 c" },
  { item: "isolamento_sinalizacao", titulo: "Delimitação, informação e sinalização de advertência", ref: "5674 6.2.1 c" },
  { item: "sistemas_seguranca", titulo: "Sistemas de segurança funcionando ou alternativos previstos", ref: "5674 6.2.2; 16280 5.2.1" },
  { item: "saidas_emergencia", titulo: "Saídas de emergência livres ou rota alternativa já implantada (NBR 9077)", ref: "5674 6.2.3; 16280 5.2.2" },
  { item: "aviso_publicado", titulo: "Aviso aos demais usuários publicado", ref: "16280 6.1.1 e" },
] as const;
export type ItemLiberacao = (typeof LIBERACAO_FRENTE)[number]["item"];

/** 5674 6.1.1 a–i — conteúdo mínimo do orçamento/proposta. */
export const PROPOSTA_6_1_1 = [
  { item: "a", titulo: "Dados do cliente" },
  { item: "b", titulo: "Escopo ou objeto" },
  { item: "c", titulo: "Descrição de cada atividade com prazos" },
  { item: "d", titulo: "Especificações técnicas, desenhos, cálculos ou projetos" },
  { item: "e", titulo: "Condições comerciais, valor, pagamento e validade" },
  { item: "f", titulo: "Responsabilidades legais e segurança do trabalho" },
  { item: "g", titulo: "Responsável técnico" },
  { item: "h", titulo: "Garantias e exclusões (NBR 17170)" },
  { item: "i", titulo: "Previsão de seguros" },
] as const;

/** 5674 6.1.2 a–f — critérios de avaliação das propostas (mapa de cotação). */
export const CRITERIOS_6_1_2 = [
  { item: "a", titulo: "Qualificação técnica, recursos humanos e equipamentos" },
  { item: "b", titulo: "Experiência e acervo técnico" },
  { item: "c", titulo: "Referências de outros clientes" },
  { item: "d", titulo: "Proposta técnica e atendimento às normas" },
  { item: "e", titulo: "Habilitação jurídica, regularidade fiscal e capacidade financeira" },
  { item: "f", titulo: "Prazo, preço, pagamento e cronograma físico-financeiro" },
] as const;

/** 5674 7.1 a–k — documentação do programa de manutenção (indicador "Documentação completa"). */
export const DOCUMENTACAO_7_1 = [
  { item: "a", titulo: "Manual de uso, operação e manutenção (NBR 14037)" },
  { item: "b", titulo: "Manuais dos fornecedores de equipamentos e serviços" },
  { item: "c", titulo: "Programa de manutenção" },
  { item: "d", titulo: "Planejamento com previsto e efetivo, cronológico e financeiro" },
  { item: "e", titulo: "Contratos firmados" },
  { item: "f", titulo: "Catálogos, memoriais, projetos, desenhos, procedimentos e propostas técnicas" },
  { item: "g", titulo: "Relatórios de inspeção" },
  { item: "h", titulo: "Documentos do Anexo A da NBR 14037 com qualificação do responsável e comprovantes de renovação" },
  { item: "i", titulo: "Registros dos serviços de manutenção realizados" },
  { item: "j", titulo: "Atas das reuniões sobre manutenção" },
  { item: "k", titulo: "Documentos de atribuição de responsabilidade técnica" },
] as const;

/** 5674 7.2 Figura 1 — fases do fluxo da documentação (organização do arquivo). */
export const FASES_ARQUIVO = [
  { fase: "manual", titulo: "Manual de uso, operação e manutenção" },
  { fase: "programa", titulo: "Programa da manutenção" },
  { fase: "contratacao", titulo: "Registros de contratação" },
  { fase: "execucao", titulo: "Registros de execução" },
  { fase: "arquivo", titulo: "Arquivo" },
] as const;

export type Periodicidade = { rotulo: string; dias: number };
export const PERIODICIDADES: Record<string, Periodicidade> = {
  semanal: { rotulo: "A cada semana", dias: 7 },
  quinzenal: { rotulo: "A cada 15 dias", dias: 15 },
  mensal: { rotulo: "A cada mês", dias: 30 },
  bimestral: { rotulo: "A cada dois meses", dias: 60 },
  trimestral: { rotulo: "A cada três meses", dias: 90 },
  semestral: { rotulo: "A cada seis meses", dias: 182 },
  anual: { rotulo: "A cada ano", dias: 365 },
  bienal: { rotulo: "A cada dois anos", dias: 730 },
  trienal: { rotulo: "A cada três anos", dias: 1095 },
};

/** 5674 Anexo A, Tabela A.1 — biblioteca do programa de manutenção (resumo das linhas). */
export const TABELA_A1_5674: { codigo: string; periodicidade: keyof typeof PERIODICIDADES; sistema: string; elemento: string; atividade: string; executores: Executor[] }[] = [
  { codigo: "A1-01", periodicidade: "semanal", sistema: "Equipamentos industrializados", elemento: "Sauna úmida", atividade: "Drenar a água do equipamento", executores: ["equipe_local"] },
  { codigo: "A1-02", periodicidade: "semanal", sistema: "Equipamentos industrializados", elemento: "Grupo gerador", atividade: "Verificar nível de combustível e ventilação após uso", executores: ["equipe_local"] },
  { codigo: "A1-03", periodicidade: "semanal", sistema: "Sistemas hidrossanitários", elemento: "Reservatórios de água potável", atividade: "Verificar nível dos reservatórios e boias", executores: ["equipe_local"] },
  { codigo: "A1-04", periodicidade: "semanal", sistema: "Sistemas hidrossanitários", elemento: "Sistema de irrigação", atividade: "Verificar funcionamento dos dispositivos", executores: ["equipe_local"] },
  { codigo: "A1-05", periodicidade: "quinzenal", sistema: "Sistemas hidrossanitários", elemento: "Bombas de água potável, servida e piscinas", atividade: "Verificar funcionamento e alternar bombas em rodízio", executores: ["equipe_local"] },
  { codigo: "A1-06", periodicidade: "quinzenal", sistema: "Equipamentos industrializados", elemento: "Iluminação de emergência", atividade: "Teste de funcionamento", executores: ["equipe_local"] },
  { codigo: "A1-07", periodicidade: "quinzenal", sistema: "Equipamentos industrializados", elemento: "Grupo gerador", atividade: "Teste de funcionamento", executores: ["equipe_local"] },
  { codigo: "A1-08", periodicidade: "mensal", sistema: "Jardim", elemento: "—", atividade: "Manutenção geral", executores: ["equipe_local", "capacitada"] },
  { codigo: "A1-09", periodicidade: "mensal", sistema: "Equipamentos industrializados", elemento: "Pressurização de escada", atividade: "Teste do sistema de ventilação", executores: ["equipe_local"] },
  { codigo: "A1-10", periodicidade: "mensal", sistema: "Equipamentos industrializados", elemento: "Pressurização de escada", atividade: "Manutenção geral", executores: ["especializada"] },
  { codigo: "A1-11", periodicidade: "mensal", sistema: "Equipamentos industrializados", elemento: "Ar-condicionado", atividade: "Manutenção do fabricante e legislação", executores: ["especializada"] },
  { codigo: "A1-12", periodicidade: "mensal", sistema: "Equipamentos industrializados", elemento: "Iluminação de emergência", atividade: "Teste de todo o sistema", executores: ["equipe_local"] },
  { codigo: "A1-13", periodicidade: "mensal", sistema: "Sistema de automação", elemento: "Automação de portões", atividade: "Manutenção geral", executores: ["especializada"] },
  { codigo: "A1-14", periodicidade: "mensal", sistema: "Sistema de automação", elemento: "Dados, telefonia, CFTV e segurança perimetral", atividade: "Verificar funcionamento", executores: ["equipe_local", "capacitada"] },
  { codigo: "A1-15", periodicidade: "mensal", sistema: "Revestimentos de parede, piso e teto", elemento: "Pedras naturais", atividade: "Verificar e encerar peças polidas", executores: ["equipe_local"] },
  { codigo: "A1-16", periodicidade: "mensal", sistema: "Sistemas hidrossanitários", elemento: "Ralos, grelhas, calhas e canaletas", atividade: "Limpar o sistema de águas pluviais", executores: ["equipe_local"] },
  { codigo: "A1-17", periodicidade: "mensal", sistema: "Sistemas hidrossanitários", elemento: "Bombas de incêndio", atividade: "Testar funcionamento", executores: ["equipe_local"] },
  { codigo: "A1-18", periodicidade: "bimestral", sistema: "Equipamentos industrializados", elemento: "Gerador de água quente", atividade: "Limpar e regular queimadores e filtros", executores: ["capacitada"] },
  { codigo: "A1-19", periodicidade: "bimestral", sistema: "Equipamentos industrializados", elemento: "Iluminação de emergência", atividade: "Verificar fusíveis, carga e eletrólito das baterias", executores: ["equipe_local"] },
  { codigo: "A1-20", periodicidade: "trimestral", sistema: "Equipamentos industrializados", elemento: "Porta corta-fogo", atividade: "Lubrificar dobradiças e maçanetas", executores: ["equipe_local"] },
  { codigo: "A1-21", periodicidade: "trimestral", sistema: "Equipamentos industrializados", elemento: "Porta corta-fogo", atividade: "Verificar abertura e fechamento a 45°", executores: ["equipe_local"] },
  { codigo: "A1-22", periodicidade: "trimestral", sistema: "Esquadrias de alumínio", elemento: "—", atividade: "Limpeza geral das esquadrias", executores: ["equipe_local", "capacitada"] },
  { codigo: "A1-23", periodicidade: "trimestral", sistema: "Sistemas hidrossanitários", elemento: "Caixas de esgoto, gordura e águas servidas", atividade: "Limpeza geral", executores: ["equipe_local"] },
  { codigo: "A1-24", periodicidade: "anual", sistema: "Estrutural", elemento: "Lajes, vigas e pilares", atividade: "Verificar integridade estrutural", executores: ["especializada"] },
  { codigo: "A1-25", periodicidade: "anual", sistema: "Equipamentos industrializados", elemento: "Sistema de segurança", atividade: "Manutenção recomendada pelo fornecedor", executores: ["capacitada", "especializada"] },
  { codigo: "A1-26", periodicidade: "anual", sistema: "Equipamentos industrializados", elemento: "SPDA", atividade: "Inspecionar integridade e medir resistência", executores: ["especializada"] },
  { codigo: "A1-27", periodicidade: "anual", sistema: "Desratização e desinsetização", elemento: "—", atividade: "Aplicação de produtos químicos", executores: ["especializada"] },
  { codigo: "A1-28", periodicidade: "anual", sistema: "Impermeabilização", elemento: "Áreas molhadas, piscinas, reservatórios, coberturas", atividade: "Verificar integridade e proteção mecânica", executores: ["especializada"] },
  { codigo: "A1-29", periodicidade: "anual", sistema: "Rejuntamentos e vedações", elemento: "—", atividade: "Verificar e reconstituir rejuntes", executores: ["equipe_local", "capacitada"] },
  { codigo: "A1-30", periodicidade: "anual", sistema: "Revestimentos de parede, piso e teto", elemento: "Fachadas e muros", atividade: "Verificar integridade e reconstituir", executores: ["equipe_local", "especializada"] },
  { codigo: "A1-31", periodicidade: "anual", sistema: "Revestimentos de parede, piso e teto", elemento: "Pisos, paredes e tetos", atividade: "Verificar integridade e reconstituir", executores: ["equipe_local", "especializada"] },
  { codigo: "A1-32", periodicidade: "anual", sistema: "Instalações elétricas", elemento: "Quadros de distribuição", atividade: "Reapertar conexões", executores: ["equipe_local", "capacitada", "especializada"] },
  { codigo: "A1-33", periodicidade: "anual", sistema: "Esquadrias em geral", elemento: "—", atividade: "Verificar vedação, fixação e guarda-corpos", executores: ["equipe_local", "especializada"] },
  { codigo: "A1-34", periodicidade: "anual", sistema: "Vidros e fixações", elemento: "—", atividade: "Verificar fissuras, vedação e fixação", executores: ["equipe_local", "especializada"] },
  { codigo: "A1-35", periodicidade: "anual", sistema: "Sistemas hidrossanitários", elemento: "Tubulações", atividade: "Verificar obstruções, falhas e fixação", executores: ["equipe_local", "especializada"] },
  { codigo: "A1-36", periodicidade: "anual", sistema: "Sistemas hidrossanitários", elemento: "Metais, acessórios e registros", atividade: "Verificar vedações", executores: ["equipe_local"] },
  { codigo: "A1-37", periodicidade: "anual", sistema: "Equipamentos de incêndio", elemento: "Extintores", atividade: "Recarregar extintores", executores: ["especializada"] },
  { codigo: "A1-38", periodicidade: "anual", sistema: "Sistema de cobertura", elemento: "—", atividade: "Verificar componentes, vedações e fixações", executores: ["equipe_local", "especializada"] },
  { codigo: "A1-39", periodicidade: "bienal", sistema: "Esquadrias e elementos de ferro", elemento: "—", atividade: "Verificar e pintar ou tratar", executores: ["equipe_local", "especializada"] },
  { codigo: "A1-40", periodicidade: "bienal", sistema: "Instalações elétricas", elemento: "Tomadas, interruptores e pontos de luz", atividade: "Verificar conexões e contatos", executores: ["equipe_local", "capacitada", "especializada"] },
  { codigo: "A1-41", periodicidade: "trienal", sistema: "Fachada", elemento: "—", atividade: "Lavar e verificar; solicitar inspeção se necessário", executores: ["equipe_local", "capacitada", "especializada"] },
];
