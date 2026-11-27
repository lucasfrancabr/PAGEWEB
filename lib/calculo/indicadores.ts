/**
 * Indicadores de gestão — escopo "Regras de cálculo e indicadores" (tabela com 13 linhas).
 * Base: NBR 5674 4.1.6 e 7.5; NBR 14037 5.7.4; NBR 16280 5.2, 6.1.1 e 6.1.3.
 * Todas as funções são puras: recebem os registros e a data de corte e devolvem números.
 * Razões vêm como fração (0–1) ou null quando o denominador é zero.
 */
import { type DataISO, diferencaDias } from "./calendario.ts";

export { spi, cpi } from "./indices.ts";

const razao = (num: number, den: number): number | null => (den > 0 ? num / den : null);
const media = (v: number[]): number | null => (v.length ? v.reduce((s, x) => s + x, 0) / v.length : null);

/* 3. Custo estimado x realizado — 5674 4.3.2 e, 7.5 a ------------------------------------------ */
export interface CustoServico {
  servico: string;
  estimado: number;
  realizado: number;
}
export function custoEstimadoRealizado(itens: CustoServico[]) {
  const estimado = itens.reduce((s, i) => s + i.estimado, 0);
  const realizado = itens.reduce((s, i) => s + i.realizado, 0);
  return {
    estimado,
    realizado,
    /** realizado ÷ estimado (1 = no orçado; > 1 = acima). */
    indice: razao(realizado, estimado),
    porServico: itens.map((i) => ({ ...i, indice: razao(i.realizado, i.estimado) })),
  };
}

/* 4. Cumprimento do programa — 5674 4.1.6 d --------------------------------------------------- */
export interface Ocorrencia {
  tipo: "preventiva" | "rotineira" | "corretiva" | "inspecao";
  dataPrevista: DataISO;
  dataConclusao?: DataISO | null;
}
/** Preventivas concluídas no prazo ÷ preventivas vencidas no período (data prevista ≤ corte). */
export function cumprimentoPrograma(ocorrencias: Ocorrencia[], inicioPeriodo: DataISO, dataCorte: DataISO) {
  const vencidas = ocorrencias.filter((o) => o.tipo === "preventiva" && o.dataPrevista >= inicioPeriodo && o.dataPrevista <= dataCorte);
  const noPrazo = vencidas.filter((o) => o.dataConclusao && o.dataConclusao <= o.dataPrevista);
  const atrasadas = vencidas.filter((o) => o.dataConclusao && o.dataConclusao > o.dataPrevista);
  const pendentes = vencidas.filter((o) => !o.dataConclusao);
  return { vencidas: vencidas.length, noPrazo: noPrazo.length, concluidasComAtraso: atrasadas.length, pendentes: pendentes.length, indice: razao(noPrazo.length, vencidas.length) };
}

/* 5. Prazo de tratamento de não conformidade — 5674 4.1.6 b ----------------------------------- */
export interface NaoConformidade {
  registradaEm: DataISO;
  concluidaEm?: DataISO | null;
}
/** Média de dias entre o registro e a conclusão do serviço (só as concluídas). */
export function prazoTratamentoNC(ncs: NaoConformidade[]) {
  const concluidas = ncs.filter((n) => n.concluidaEm);
  return {
    mediaDias: media(concluidas.map((n) => diferencaDias(n.registradaEm, n.concluidaEm!))),
    concluidas: concluidas.length,
    abertas: ncs.length - concluidas.length,
  };
}

/* 6. Tempo médio de resposta — 5674 4.1.6 c --------------------------------------------------- */
export interface Solicitacao {
  /** ISO com hora: 'AAAA-MM-DDTHH:mm'. */
  recebidaEm: string;
  primeiraRespostaEm?: string | null;
  emergencia: boolean;
}
const horasEntre = (a: string, b: string) => (Date.parse(b + "Z") - Date.parse(a + "Z")) / 3_600_000;
/** Média de horas até a primeira resposta; emergências à parte. */
export function tempoMedioResposta(sols: Solicitacao[]) {
  const respondidas = sols.filter((s) => s.primeiraRespostaEm);
  const horas = (lista: Solicitacao[]) => media(lista.map((s) => horasEntre(s.recebidaEm, s.primeiraRespostaEm!)));
  return {
    geralHoras: horas(respondidas.filter((s) => !s.emergencia)),
    emergenciaHoras: horas(respondidas.filter((s) => s.emergencia)),
    semResposta: sols.length - respondidas.length,
  };
}

/* 7. Taxa de retrabalho — 5674 7.5 b ------------------------------------------------------------ */
export interface ServicoConcluido {
  concluido: boolean;
  retrabalho: boolean;
}
export function taxaRetrabalho(servicos: ServicoConcluido[]) {
  const concluidos = servicos.filter((s) => s.concluido);
  const com = concluidos.filter((s) => s.retrabalho).length;
  return { concluidos: concluidos.length, comRetrabalho: com, indice: razao(com, concluidos.length) };
}

/* 8. Uso da reserva corretiva — 5674 5.2 --------------------------------------------------------- */
export function usoReservaCorretiva(corretivasRealizadas: number, reservaPrevista: number) {
  return { corretivasRealizadas, reservaPrevista, indice: razao(corretivasRealizadas, reservaPrevista) };
}

/* 9. Documentação completa — 5674 7.1 ------------------------------------------------------------ */
export interface ItemDocumentacao {
  item: string;
  presente: boolean;
}
export function documentacaoCompleta(itens: ItemDocumentacao[]) {
  const presentes = itens.filter((i) => i.presente).length;
  return { presentes, exigidos: itens.length, faltantes: itens.filter((i) => !i.presente).map((i) => i.item), indice: razao(presentes, itens.length) };
}

/* 10. Documentos legais em dia — 14037 5.7.4 e Anexo A ------------------------------------------ */
export type SituacaoVencimento = "vencido" | "a vencer" | "em dia" | "sem validade" | "ausente";
export const JANELA_A_VENCER_DIAS = 30;

export function situacaoVencimento(validade: DataISO | null | undefined, dataCorte: DataISO, janelaDias = JANELA_A_VENCER_DIAS): SituacaoVencimento {
  if (!validade) return "sem validade";
  const dias = diferencaDias(dataCorte, validade);
  if (dias < 0) return "vencido";
  if (dias <= janelaDias) return "a vencer";
  return "em dia";
}

export interface DocumentoLegal {
  nome: string;
  aplicavel: boolean;
  presente: boolean;
  /** null = sem renovação periódica ("Não há" no Anexo A). */
  validade: DataISO | null;
}
/** Dentro da validade ÷ aplicáveis. "A vencer" ainda conta como em dia; ausente ou vencido não. */
export function documentosLegaisEmDia(docs: DocumentoLegal[], dataCorte: DataISO, janelaDias = JANELA_A_VENCER_DIAS) {
  const aplicaveis = docs.filter((d) => d.aplicavel);
  const situacoes = aplicaveis.map((d) => ({ nome: d.nome, situacao: d.presente ? situacaoVencimento(d.validade, dataCorte, janelaDias) : ("ausente" as const) }));
  const emDia = situacoes.filter((s) => s.situacao === "em dia" || s.situacao === "a vencer" || s.situacao === "sem validade").length;
  return {
    aplicaveis: aplicaveis.length,
    emDia,
    vencidos: situacoes.filter((s) => s.situacao === "vencido").map((s) => s.nome),
    aVencer: situacoes.filter((s) => s.situacao === "a vencer").map((s) => s.nome),
    ausentes: situacoes.filter((s) => s.situacao === "ausente").map((s) => s.nome),
    indice: razao(emDia, aplicaveis.length),
  };
}

/* 11. Reformas de unidades regulares — 16280 5.2 e 6.1.1 ---------------------------------------- */
export interface ReformaUnidade {
  iniciada: boolean;
  /** Plano aprovado (parecer + autorização) antes do início. */
  planoAprovadoAntesDoInicio: boolean;
  planoRecebidoEm: DataISO;
  parecerEm?: DataISO | null;
}
export function reformasUnidadesRegulares(reformas: ReformaUnidade[]) {
  const iniciadas = reformas.filter((r) => r.iniciada);
  const regulares = iniciadas.filter((r) => r.planoAprovadoAntesDoInicio).length;
  const analisadas = reformas.filter((r) => r.parecerEm);
  return {
    iniciadas: iniciadas.length,
    regulares,
    indice: razao(regulares, iniciadas.length),
    tempoMedioAnaliseDias: media(analisadas.map((r) => diferencaDias(r.planoRecebidoEm, r.parecerEm!))),
  };
}

/* 12. Manual atualizado — 14037 5.7.6; 16280 6.1.3 ---------------------------------------------- */
export interface ReformaEncerrada {
  encerrada: boolean;
  encarteEmitido: boolean;
}
export function manualAtualizado(reformas: ReformaEncerrada[]) {
  const encerradas = reformas.filter((r) => r.encerrada);
  const com = encerradas.filter((r) => r.encarteEmitido).length;
  return { encerradas: encerradas.length, comEncarte: com, indice: razao(com, encerradas.length) };
}

/* 13. SMS — NRs; 5674 6.1.1 f -------------------------------------------------------------------- */
export interface EntradaSMS {
  dataCorte: DataISO;
  inicioObra: DataISO;
  /** Datas de acidentes com afastamento ou lesão (quase acidentes não zeram o contador). */
  acidentes: DataISO[];
  ddsPrevistos: number;
  ddsRealizados: number;
  trabalhadores: { asoValidade: DataISO | null; treinamentosValidade: (DataISO | null)[] }[];
}
export function indicadoresSMS(e: EntradaSMS) {
  const ultimo = e.acidentes.filter((d) => d <= e.dataCorte).sort().at(-1);
  const diasSemAcidente = diferencaDias(ultimo ?? e.inicioObra, e.dataCorte);
  const valido = (d: DataISO | null) => d !== null && d >= e.dataCorte;
  const regulares = e.trabalhadores.filter((t) => valido(t.asoValidade) && t.treinamentosValidade.every(valido)).length;
  return {
    diasSemAcidente,
    dds: razao(e.ddsRealizados, e.ddsPrevistos),
    trabalhadoresRegulares: regulares,
    trabalhadoresTotal: e.trabalhadores.length,
    documentacaoTrabalhadores: razao(regulares, e.trabalhadores.length),
  };
}

/* Alerta de garantia em risco — 5674 4.1.2 d (garantias vinculadas à execução do programa) ------- */
export interface GarantiaSistema {
  sistema: string;
  fim: DataISO;
}
export interface PreventivaSistema {
  sistema: string;
  dataPrevista: DataISO;
  dataConclusao?: DataISO | null;
}
/** Sistemas com garantia vigente e preventiva vencida sem conclusão na data de corte. */
export function garantiasEmRisco(garantias: GarantiaSistema[], preventivas: PreventivaSistema[], dataCorte: DataISO) {
  return garantias
    .filter((g) => g.fim >= dataCorte)
    .map((g) => ({
      sistema: g.sistema,
      preventivasVencidas: preventivas.filter((p) => p.sistema === g.sistema && p.dataPrevista < dataCorte && !p.dataConclusao).length,
    }))
    .filter((r) => r.preventivasVencidas > 0);
}

/** Validade do ASO: trabalhador com ASO vencido perde a autorização de acesso (escopo B5, B11). */
export function asoValido(asoValidade: DataISO | null | undefined, data: DataISO): boolean {
  return !!asoValidade && asoValidade >= data;
}
