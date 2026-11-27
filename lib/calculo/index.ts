/** Funções puras de cálculo — ver CLAUDE.md "Regras de cálculo" e escopo "Regras de cálculo e indicadores". */
export * from "./calendario.ts";
export * from "./pesos.ts";
export * from "./distribuicao.ts";
export * from "./avanco.ts";
export * from "./status.ts";
export * from "./indices.ts";
export * from "./cpm.ts";
export * from "./histograma.ts";
export * from "./medicao.ts";
export {
  custoEstimadoRealizado,
  cumprimentoPrograma,
  prazoTratamentoNC,
  tempoMedioResposta,
  taxaRetrabalho,
  usoReservaCorretiva,
  documentacaoCompleta,
  situacaoVencimento,
  documentosLegaisEmDia,
  reformasUnidadesRegulares,
  manualAtualizado,
  indicadoresSMS,
  garantiasEmRisco,
  asoValido,
  JANELA_A_VENCER_DIAS,
  type SituacaoVencimento,
} from "./indicadores.ts";
