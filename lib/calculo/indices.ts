/**
 * Índices de prazo e custo (escopo "Indicadores"; NBR 5674 7.5 a).
 *  - SPI = físico realizado acumulado ÷ físico previsto acumulado.
 *  - CPI = valor executado acumulado a preço de contrato ÷ valor desembolsado pelo condomínio.
 * Ambos aparecem só na área Sisteng (nunca na página do morador).
 */

/** null quando não há previsto (divisão indefinida). */
export function spi(realizadoAcumulado: number, previstoAcumulado: number): number | null {
  if (previstoAcumulado <= 0) return null;
  return realizadoAcumulado / previstoAcumulado;
}

/** null quando ainda não houve desembolso. */
export function cpi(valorExecutadoAcumulado: number, valorDesembolsado: number): number | null {
  if (valorDesembolsado <= 0) return null;
  return valorExecutadoAcumulado / valorDesembolsado;
}

export type LeituraIndice = "No prazo/custo" | "Atenção" | "Crítico";

/** Leitura qualitativa para os painéis: ≥ 1 ok; 0,90–1 atenção; < 0,90 crítico. */
export function lerIndice(valor: number | null): LeituraIndice | null {
  if (valor === null) return null;
  if (valor >= 1) return "No prazo/custo";
  if (valor >= 0.9) return "Atenção";
  return "Crítico";
}
