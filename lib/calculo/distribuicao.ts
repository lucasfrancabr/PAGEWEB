/**
 * Distribuição mensal (% do serviço em cada mês) e validação de 100%.
 * Escopo "Três linhas por atividade, por mês":
 *  - Previsto (linha de base): gerado pelas datas e ajustável; soma 100%; congelado na aprovação.
 *  - Reprogramado: meses fechados = realizado; meses futuros = nova distribuição; só salva se fechar 100%.
 */
import { type Calendario, CALENDARIO_PADRAO, type DataISO, type Mes, diasUteisEntre, mesDe, mesesEntre, primeiroDiaDoMes, ultimoDiaDoMes } from "./calendario.ts";
import { TOLERANCIA_100 } from "./pesos.ts";

export interface ResultadoValidacao {
  ok: boolean;
  soma: number;
  erros: string[];
}

export function soma(valores: number[]): number {
  return valores.reduce((s, v) => s + v, 0);
}

export function acumulado(valores: number[]): number[] {
  let s = 0;
  return valores.map((v) => (s += v));
}

/** Uma distribuição só é válida se somar 100% (tolerância 0,01) e não tiver valores negativos. */
export function validarDistribuicao(percentuais: number[], tolerancia = TOLERANCIA_100): ResultadoValidacao {
  const erros: string[] = [];
  const s = soma(percentuais);
  if (percentuais.some((p) => p < 0)) erros.push("Há mês com percentual negativo.");
  if (Math.abs(s - 100) > tolerancia) erros.push(`A distribuição soma ${s.toFixed(2)}%; deve fechar 100%.`);
  return { ok: erros.length === 0, soma: s, erros };
}

/**
 * Previsto mensal gerado pelas datas: proporcional aos dias úteis da atividade em cada mês.
 * Arredonda em 2 casas e ajusta o último mês com valor para fechar exatamente 100.
 */
export function distribuirPorDatas(inicio: DataISO, fim: DataISO, cal: Calendario = CALENDARIO_PADRAO): Record<Mes, number> {
  const meses = mesesEntre(mesDe(inicio), mesDe(fim));
  const dias = meses.map((m) => {
    const a = primeiroDiaDoMes(m) < inicio ? inicio : primeiroDiaDoMes(m);
    const b = ultimoDiaDoMes(m) > fim ? fim : ultimoDiaDoMes(m);
    return diasUteisEntre(a, b, cal);
  });
  const total = soma(dias);
  const r: Record<Mes, number> = {};
  if (total === 0) {
    // Atividade sem dia útil (ex.: marco num feriado): tudo no mês de início.
    r[meses[0]] = 100;
    return r;
  }
  let acum = 0;
  let ultimoComValor = -1;
  meses.forEach((m, i) => {
    const v = Math.round(((dias[i] / total) * 100) * 100) / 100;
    r[m] = v;
    acum += v;
    if (dias[i] > 0) ultimoComValor = i;
  });
  const ajuste = Math.round((100 - acum) * 100) / 100;
  if (ajuste !== 0) r[meses[ultimoComValor]] = Math.round((r[meses[ultimoComValor]] + ajuste) * 100) / 100;
  return r;
}

/** Alinha um registro mês → % numa lista de meses (meses ausentes = 0). */
export function alinharMeses(dist: Record<Mes, number>, meses: Mes[]): number[] {
  return meses.map((m) => dist[m] ?? 0);
}

/** Linha reprogramada: meses fechados recebem o realizado; os demais, a nova distribuição. */
export function montarReprogramado(realizado: number[], futuros: number[], mesesFechados: number): number[] {
  const n = Math.max(futuros.length, mesesFechados);
  return Array.from({ length: n }, (_, i) => (i < mesesFechados ? realizado[i] ?? 0 : futuros[i] ?? 0));
}

/**
 * Valida uma reprogramação proposta (linha completa, mês a mês).
 * Bloqueia se os meses fechados divergirem do realizado ou se a linha não fechar 100%.
 */
export function validarReprogramacao(
  linha: number[],
  realizado: number[],
  mesesFechados: number,
  tolerancia = TOLERANCIA_100,
): ResultadoValidacao {
  const base = validarDistribuicao(linha, tolerancia);
  const erros = [...base.erros];
  for (let i = 0; i < mesesFechados; i++) {
    if (Math.abs((linha[i] ?? 0) - (realizado[i] ?? 0)) > tolerancia) {
      erros.push(`Mês ${i + 1} está fechado: o reprogramado deve ser igual ao realizado (${(realizado[i] ?? 0).toFixed(2)}%).`);
    }
  }
  return { ok: erros.length === 0, soma: base.soma, erros };
}
