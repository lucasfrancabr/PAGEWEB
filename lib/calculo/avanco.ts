/**
 * Avanço físico e financeiro da obra.
 * Escopo "Avanço da obra": Avanço_mês = Σ (pᵢ × %ᵢ,mês), Σ pᵢ = 1.
 * Escopo "Três linhas": realizado = quantidade medida no mês ÷ quantidade total.
 * Escopo "Planejamento e controle": curva S física e financeira (previsto x medido x desembolsado).
 */
import { acumulado } from "./distribuicao.ts";

export interface SerieAtividade {
  id: string;
  /** Peso como fração (0–1). */
  peso: number;
  /** % do serviço em cada mês, alinhado à lista de meses da obra. */
  mensal: number[];
}

/** Avanço ponderado em cada mês (não acumulado), em %. */
export function avancoMensal(series: SerieAtividade[]): number[] {
  const n = Math.max(0, ...series.map((s) => s.mensal.length));
  return Array.from({ length: n }, (_, i) => series.reduce((t, s) => t + s.peso * (s.mensal[i] ?? 0), 0));
}

/** Avanço acumulado mês a mês, em % — a curva S física. */
export function avancoAcumulado(series: SerieAtividade[]): number[] {
  return acumulado(avancoMensal(series));
}

/** Realizado do mês (%) a partir da medição. */
export function percentualRealizado(quantidadeMedidaNoMes: number, quantidadeTotal: number): number {
  if (quantidadeTotal <= 0) return 0;
  return (quantidadeMedidaNoMes / quantidadeTotal) * 100;
}

/** % acumulado de uma atividade até o índice de mês `ate` (inclusive). */
export function acumuladoAte(mensal: number[], ate: number): number {
  let s = 0;
  for (let i = 0; i <= ate && i < mensal.length; i++) s += mensal[i];
  return s;
}

export interface ItemFinanceiro {
  /** Preço da atividade no contrato (R$). */
  valor: number;
  /** % realizado acumulado da atividade. */
  realizadoAcumulado: number;
}

/** Valor executado acumulado a preço de contrato (base do CPI). */
export function valorExecutado(itens: ItemFinanceiro[]): number {
  return itens.reduce((s, it) => s + (it.valor * it.realizadoAcumulado) / 100, 0);
}

export interface EntradaCurvaFinanceira {
  atividades: { valor: number; previstoMensal: number[]; realizadoMensal: number[] }[];
  /** Desembolso do condomínio em cada mês (parcelas + faturamento direto), R$. */
  desembolsoMensal: number[];
}

/** Curva S financeira acumulada: previsto, executado (medido) e desembolsado, em R$. */
export function curvaSFinanceira(e: EntradaCurvaFinanceira): { previsto: number[]; executado: number[]; desembolsado: number[] } {
  const n = Math.max(e.desembolsoMensal.length, ...e.atividades.map((a) => a.previstoMensal.length));
  const porMes = (f: (a: EntradaCurvaFinanceira["atividades"][number], i: number) => number) =>
    Array.from({ length: n }, (_, i) => e.atividades.reduce((s, a) => s + f(a, i), 0));
  return {
    previsto: acumulado(porMes((a, i) => (a.valor * (a.previstoMensal[i] ?? 0)) / 100)),
    executado: acumulado(porMes((a, i) => (a.valor * (a.realizadoMensal[i] ?? 0)) / 100)),
    desembolsado: acumulado(Array.from({ length: n }, (_, i) => e.desembolsoMensal[i] ?? 0)),
  };
}
