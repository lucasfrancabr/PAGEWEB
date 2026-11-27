/**
 * Parâmetros do cenário fictício (escopo "Dados de demonstração fictícios").
 * Residencial Jardim das Gaivotas (fictício), Vila Velha/ES. Data de status 25/11/2026.
 * Nomes de pessoas e empresas são inventados.
 */
import type { Calendario } from "../../lib/calculo/index.ts";

export const DATA_STATUS = "2026-11-25";
export const MES_CORTE = "2026-10";           // última medição fechada (data de corte do status, SPI e CPI)
export const INICIO_OBRA = "2026-06-01";
export const TERMINO_OBRA_ESPERADO = "2027-02-26";
export const SLUG = "jardim-das-gaivotas";

export const CALENDARIO: Calendario = {
  diasSemana: [1, 2, 3, 4, 5],
  feriados: [
    "2026-06-04", // Corpus Christi
    "2026-09-07", // Independência
    "2026-09-08", // N. Sra. da Vitória (municipal, fictício para Vila Velha)
    "2026-10-12", // N. Sra. Aparecida
    "2026-11-02", // Finados
    "2026-11-20", // Consciência Negra
    "2026-12-24", "2026-12-25", "2026-12-31",
    "2027-01-01",
    "2027-02-08", "2027-02-09", // Carnaval
  ],
};

export type Grupo = "canteiro" | "fachadaA" | "fachadaB" | "cobertura";
export const GRUPOS: { chave: Grupo; nome: string; local: string }[] = [
  { chave: "canteiro", nome: "Canteiro e mobilização", local: "Térreo / garagem" },
  { chave: "fachadaA", nome: "Fachada — Torre A", local: "Fachada Torre A" },
  { chave: "fachadaB", nome: "Fachada — Torre B", local: "Fachada Torre B" },
  { chave: "cobertura", nome: "Cobertura e piscina", local: "Cobertura" },
];

export interface AtividadeCenario {
  chave: string;
  grupo: Grupo;
  nome: string;
  quantidade: number;
  unidade: string;
  local: string;
  duracao: number; // dias úteis
  valor: number; // R$ com BDI
  executor: "equipe_local" | "capacitada" | "especializada";
  equipe: { funcao: string; quantidade: number }[];
  ruido?: { db: number; horario: string };
  /** realizado acumulado em out/2026 ÷ previsto acumulado em out/2026 */
  fatorRealizado: number;
  /** extensão (dias úteis) usada na reprogramação nº 1 */
  extensaoReprog: number;
  /** % do previsto de novembro executado até a data de status (medição aberta) */
  fatorNovembro: number;
}

export const ATIVIDADES: AtividadeCenario[] = [
  { chave: "1.1", grupo: "canteiro", nome: "Mobilização e montagem do canteiro", quantidade: 1, unidade: "vb", local: "Térreo / garagem", duracao: 14, valor: 45_000, executor: "especializada", equipe: [{ funcao: "Montador", quantidade: 2 }, { funcao: "Servente", quantidade: 2 }], fatorRealizado: 1, extensaoReprog: 0, fatorNovembro: 0 },
  { chave: "1.2", grupo: "canteiro", nome: "Instalação de balancins, bandejas e telas de proteção", quantidade: 8, unidade: "un", local: "Fachada Torre A", duracao: 17, valor: 60_000, executor: "especializada", equipe: [{ funcao: "Montador", quantidade: 3 }], fatorRealizado: 1, extensaoReprog: 0, fatorNovembro: 0 },
  { chave: "2.1", grupo: "fachadaA", nome: "Remoção do revestimento cerâmico com martelete — Torre A", quantidade: 2400, unidade: "m²", local: "Fachada Torre A", duracao: 44, valor: 180_000, executor: "especializada", equipe: [{ funcao: "Pedreiro", quantidade: 2 }, { funcao: "Servente", quantidade: 2 }], ruido: { db: 95, horario: "09:00–12:00 e 13:30–16:30" }, fatorRealizado: 1, extensaoReprog: 0, fatorNovembro: 0 },
  { chave: "2.2", grupo: "fachadaA", nome: "Tratamento de fissuras e recuperação do emboço — Torre A", quantidade: 2400, unidade: "m²", local: "Fachada Torre A", duracao: 55, valor: 150_000, executor: "especializada", equipe: [{ funcao: "Pedreiro", quantidade: 2 }, { funcao: "Servente", quantidade: 1 }], fatorRealizado: 0.97, extensaoReprog: 5, fatorNovembro: 1 },
  { chave: "2.3", grupo: "fachadaA", nome: "Assentamento de pastilhas — Torre A", quantidade: 2400, unidade: "m²", local: "Fachada Torre A", duracao: 62, valor: 420_000, executor: "especializada", equipe: [{ funcao: "Azulejista", quantidade: 3 }, { funcao: "Servente", quantidade: 2 }], fatorRealizado: 0.68, extensaoReprog: 15, fatorNovembro: 0.7 },
  { chave: "2.4", grupo: "fachadaA", nome: "Rejuntamento e selante das juntas — Torre A", quantidade: 2400, unidade: "m²", local: "Fachada Torre A", duracao: 46, valor: 90_000, executor: "especializada", equipe: [{ funcao: "Rejuntador", quantidade: 2 }], fatorRealizado: 0.4, extensaoReprog: 10, fatorNovembro: 0.6 },
  { chave: "3.1", grupo: "fachadaB", nome: "Remoção do revestimento cerâmico com martelete — Torre B", quantidade: 2400, unidade: "m²", local: "Fachada Torre B", duracao: 44, valor: 180_000, executor: "especializada", equipe: [{ funcao: "Pedreiro", quantidade: 2 }, { funcao: "Servente", quantidade: 2 }], ruido: { db: 95, horario: "09:00–12:00 e 13:30–16:30" }, fatorRealizado: 0.8, extensaoReprog: 12, fatorNovembro: 1 },
  { chave: "3.2", grupo: "fachadaB", nome: "Tratamento de fissuras e recuperação do emboço — Torre B", quantidade: 2400, unidade: "m²", local: "Fachada Torre B", duracao: 55, valor: 150_000, executor: "especializada", equipe: [{ funcao: "Pedreiro", quantidade: 2 }, { funcao: "Servente", quantidade: 1 }], fatorRealizado: 0.94, extensaoReprog: 10, fatorNovembro: 0.7 },
  { chave: "3.3", grupo: "fachadaB", nome: "Assentamento de pastilhas — Torre B", quantidade: 2400, unidade: "m²", local: "Fachada Torre B", duracao: 62, valor: 420_000, executor: "especializada", equipe: [{ funcao: "Azulejista", quantidade: 3 }, { funcao: "Servente", quantidade: 2 }], ruido: { db: 85, horario: "09:00–12:00 (corte de peças)" }, fatorRealizado: 1, extensaoReprog: 12, fatorNovembro: 0.5 },
  { chave: "3.4", grupo: "fachadaB", nome: "Rejuntamento e selante das juntas — Torre B", quantidade: 2400, unidade: "m²", local: "Fachada Torre B", duracao: 46, valor: 90_000, executor: "especializada", equipe: [{ funcao: "Rejuntador", quantidade: 2 }], fatorRealizado: 1, extensaoReprog: 12, fatorNovembro: 0 },
  { chave: "1.3", grupo: "canteiro", nome: "Desmobilização e limpeza final", quantidade: 1, unidade: "vb", local: "Térreo / garagem", duracao: 9, valor: 15_000, executor: "especializada", equipe: [{ funcao: "Montador", quantidade: 2 }, { funcao: "Servente", quantidade: 2 }], fatorRealizado: 1, extensaoReprog: 12, fatorNovembro: 0 },
  { chave: "4.1", grupo: "cobertura", nome: "Remoção da impermeabilização existente da cobertura", quantidade: 900, unidade: "m²", local: "Cobertura", duracao: 22, valor: 40_000, executor: "especializada", equipe: [{ funcao: "Impermeabilizador", quantidade: 2 }, { funcao: "Servente", quantidade: 2 }], ruido: { db: 90, horario: "09:00–12:00" }, fatorRealizado: 1, extensaoReprog: 0, fatorNovembro: 0 },
  { chave: "4.2", grupo: "cobertura", nome: "Regularização e impermeabilização com manta asfáltica", quantidade: 900, unidade: "m²", local: "Cobertura", duracao: 42, valor: 160_000, executor: "especializada", equipe: [{ funcao: "Impermeabilizador", quantidade: 2 }, { funcao: "Servente", quantidade: 1 }], fatorRealizado: 1, extensaoReprog: 0, fatorNovembro: 0 },
  { chave: "4.3", grupo: "cobertura", nome: "Teste de estanqueidade e proteção mecânica", quantidade: 900, unidade: "m²", local: "Cobertura", duracao: 21, valor: 50_000, executor: "especializada", equipe: [{ funcao: "Pedreiro", quantidade: 2 }, { funcao: "Servente", quantidade: 1 }], fatorRealizado: 1, extensaoReprog: 0, fatorNovembro: 0 },
  { chave: "4.4", grupo: "cobertura", nome: "Impermeabilização do entorno da piscina", quantidade: 250, unidade: "m²", local: "Piscina", duracao: 40, valor: 55_000, executor: "especializada", equipe: [{ funcao: "Impermeabilizador", quantidade: 2 }], fatorRealizado: 0.4, extensaoReprog: 20, fatorNovembro: 0.3 },
];

/** Dependências (CPM recalcula as datas da linha de base a partir delas). */
export const DEPENDENCIAS: { de: string; para: string; tipo: "TI" | "II" | "TT" | "IT"; defasagem: number }[] = [
  { de: "1.1", para: "1.2", tipo: "II", defasagem: 5 },
  { de: "1.2", para: "2.1", tipo: "II", defasagem: 5 },
  { de: "2.1", para: "2.2", tipo: "II", defasagem: 22 },
  { de: "2.2", para: "2.3", tipo: "II", defasagem: 33 },
  { de: "2.3", para: "2.4", tipo: "II", defasagem: 32 },
  { de: "2.1", para: "3.1", tipo: "TI", defasagem: 0 },
  { de: "3.1", para: "3.2", tipo: "II", defasagem: 21 },
  { de: "3.2", para: "3.3", tipo: "II", defasagem: 33 },
  { de: "3.3", para: "3.4", tipo: "II", defasagem: 20 },
  { de: "3.4", para: "1.3", tipo: "TI", defasagem: 0 },
  { de: "1.2", para: "4.1", tipo: "TI", defasagem: 0 },
  { de: "4.1", para: "4.2", tipo: "TI", defasagem: 0 },
  { de: "4.2", para: "4.3", tipo: "TI", defasagem: 0 },
  { de: "4.2", para: "4.4", tipo: "II", defasagem: 20 },
];

export const DESVIOS = [
  { atividade: "4.4", causa: "liberacao_area", dias: 21, justificativa: "Área da piscina não liberada pelo condomínio; frente bloqueada até a rota alternativa da saída de emergência.", plano: "Implantar rota alternativa sinalizada pelo salão de festas e liberar a frente; reforçar equipe com 2 impermeabilizadores." },
  { atividade: "2.3", causa: "fornecimento", dias: 18, justificativa: "Pastilhas do lote 1 entregues 18 dias após o previsto.", plano: "Segundo turno de assentamento aos sábados (08h–12h) até recuperar o atraso; antecipar pedido do lote da Torre B." },
  { atividade: "3.1", causa: "chuva", dias: 14, justificativa: "14 dias de chuva impeditiva entre setembro e outubro (balancim parado).", plano: "Reprogramação nº 1 aprovada em 10/09; frente dupla de remoção quando houver janela seca." },
  { atividade: "2.4", causa: "retrabalho", dias: 6, justificativa: "Retrabalho do rejunte na fachada norte por falha de cura (NC registrada).", plano: "Refazer o trecho com controle de cura; checklist de rejunte antes de liberar o balancim." },
] as const;
