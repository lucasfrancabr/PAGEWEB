/**
 * Peso de cada atividade no avanço da obra.
 * Escopo "Regras de cálculo — Avanço da obra": o peso p é escolhido por obra:
 *  - igual: 1 ÷ número de atividades;
 *  - por valor: preço da atividade ÷ preço total;
 *  - manual: informado em %, soma obrigatória de 100%.
 * Σ pᵢ = 1.
 */

export type CriterioPeso = "igual" | "valor" | "manual";

export interface AtividadePeso {
  id: string;
  /** Preço da atividade (R$) — usado no critério "valor". */
  valor?: number;
  /** Peso manual em % — usado no critério "manual". */
  pesoManual?: number;
}

export const TOLERANCIA_100 = 0.01;

export class ErroCalculo extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = "ErroCalculo";
  }
}

/** Devolve o peso de cada atividade como fração (0–1), somando 1. */
export function calcularPesos(atividades: AtividadePeso[], criterio: CriterioPeso): Record<string, number> {
  const n = atividades.length;
  if (n === 0) return {};
  const r: Record<string, number> = {};

  if (criterio === "igual") {
    for (const a of atividades) r[a.id] = 1 / n;
    return r;
  }

  if (criterio === "valor") {
    const total = atividades.reduce((s, a) => s + (a.valor ?? 0), 0);
    if (total <= 0) throw new ErroCalculo("Peso por valor exige atividades com valor maior que zero.");
    for (const a of atividades) r[a.id] = (a.valor ?? 0) / total;
    return r;
  }

  const soma = atividades.reduce((s, a) => s + (a.pesoManual ?? 0), 0);
  if (Math.abs(soma - 100) > TOLERANCIA_100) {
    throw new ErroCalculo(`Pesos manuais somam ${soma.toFixed(2)}%; a soma deve ser 100%.`);
  }
  for (const a of atividades) r[a.id] = (a.pesoManual ?? 0) / 100;
  return r;
}
