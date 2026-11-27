/**
 * Boletim de medição (escopo B6): acumulado anterior, mês e acumulado atual; preços de material,
 * equipamento e mão de obra; BDI. NBR 5674 6.2.4: a execução segue o cronograma físico-financeiro.
 */

export interface ItemContrato {
  id: string;
  quantidadeTotal: number;
  /** Preços unitários sem BDI (R$). */
  precoMaterial: number;
  precoEquipamento: number;
  precoMaoDeObra: number;
}

export interface LinhaBoletim {
  id: string;
  quantidadeAnterior: number;
  quantidadeMes: number;
  quantidadeAtual: number;
  percentualAtual: number;
  valorAnterior: number;
  valorMes: number;
  valorAtual: number;
}

export function precoUnitarioComBdi(item: ItemContrato, bdiPercentual: number): number {
  return (item.precoMaterial + item.precoEquipamento + item.precoMaoDeObra) * (1 + bdiPercentual / 100);
}

export function valorContratoItem(item: ItemContrato, bdiPercentual: number): number {
  return precoUnitarioComBdi(item, bdiPercentual) * item.quantidadeTotal;
}

/**
 * Monta o boletim de uma competência.
 * `medicoes` = quantidades medidas por mês (índice 0 = primeira medição) para cada item; `mes` = índice da competência.
 * Bloqueia quantidade acumulada acima do total do contrato.
 */
export function boletimMedicao(
  itens: ItemContrato[],
  medicoes: Record<string, number[]>,
  mes: number,
  bdiPercentual: number,
): { linhas: LinhaBoletim[]; totalAnterior: number; totalMes: number; totalAtual: number } {
  const linhas = itens.map((it) => {
    const serie = medicoes[it.id] ?? [];
    const anterior = serie.slice(0, mes).reduce((s, v) => s + v, 0);
    const doMes = serie[mes] ?? 0;
    const atual = anterior + doMes;
    if (atual - it.quantidadeTotal > 1e-9) {
      throw new Error(`Item ${it.id}: medição acumulada (${atual}) excede a quantidade contratada (${it.quantidadeTotal}).`);
    }
    const pu = precoUnitarioComBdi(it, bdiPercentual);
    return {
      id: it.id,
      quantidadeAnterior: anterior,
      quantidadeMes: doMes,
      quantidadeAtual: atual,
      percentualAtual: it.quantidadeTotal > 0 ? (atual / it.quantidadeTotal) * 100 : 0,
      valorAnterior: anterior * pu,
      valorMes: doMes * pu,
      valorAtual: atual * pu,
    };
  });
  const soma = (k: "valorAnterior" | "valorMes" | "valorAtual") => linhas.reduce((s, l) => s + l[k], 0);
  return { linhas, totalAnterior: soma("valorAnterior"), totalMes: soma("valorMes"), totalAtual: soma("valorAtual") };
}
