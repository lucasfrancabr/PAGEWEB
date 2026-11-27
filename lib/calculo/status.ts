/**
 * Status por atividade na data de corte.
 * Escopo "Regras de cálculo": Conforme (realizado acumulado ≥ previsto acumulado);
 * Atenção (até 5 p.p. abaixo, tolerância ajustável); Atrasado (abaixo da tolerância, abre desvio).
 */

export type StatusAtividade = "Conforme" | "Atenção" | "Atrasado";

export const TOLERANCIA_ATENCAO_PP = 5;
const EPS = 1e-9;

export function statusAtividade(
  previstoAcumulado: number,
  realizadoAcumulado: number,
  toleranciaPP: number = TOLERANCIA_ATENCAO_PP,
): StatusAtividade {
  const diferenca = previstoAcumulado - realizadoAcumulado;
  if (diferenca <= EPS) return "Conforme";
  if (diferenca <= toleranciaPP + EPS) return "Atenção";
  return "Atrasado";
}

/** Atividade atrasada abre desvio (escopo B8). */
export function exigeDesvio(status: StatusAtividade): boolean {
  return status === "Atrasado";
}
