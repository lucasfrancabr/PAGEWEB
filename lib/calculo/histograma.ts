/**
 * Histograma de mão de obra previsto x real e HH.
 * Escopo "Planejamento e controle": "Equipe prevista por função em cada atividade gera o histograma
 * previsto; o efetivo semanal lançado gera o real; gráfico semanal previsto x real e HH".
 * Escopo B10: efetivo semanal por empresa e função com HH. Semana de quinta a quarta.
 *
 * Efetivo previsto na semana = Σ (pessoas da função × dias úteis da atividade na semana ÷ dias úteis da semana),
 * isto é, o efetivo médio equivalente. HH previsto = pessoas × dias × horas por dia.
 */
import { type Calendario, CALENDARIO_PADRAO, type DataISO, diasUteisEntre, semanasEntre, somarDias } from "./calendario.ts";

export interface AtividadeHistograma {
  id: string;
  inicio: DataISO;
  termino: DataISO;
  equipe: { funcao: string; quantidade: number }[];
}

export interface EfetivoSemanal {
  /** Quinta-feira de início da semana. */
  semana: DataISO;
  funcao: string;
  /** Efetivo médio da semana. */
  quantidade: number;
  /** Homem-hora lançado. */
  hh: number;
}

export interface LinhaHistograma {
  semana: DataISO;
  previstoPorFuncao: Record<string, number>;
  realPorFuncao: Record<string, number>;
  totalPrevisto: number;
  totalReal: number;
  hhPrevisto: number;
  hhReal: number;
}

const arred = (v: number) => Math.round(v * 100) / 100;

export function histogramaPrevisto(
  atividades: AtividadeHistograma[],
  semanas: DataISO[],
  cal: Calendario = CALENDARIO_PADRAO,
  horasPorDia = 8,
): { semana: DataISO; porFuncao: Record<string, number>; hh: number }[] {
  return semanas.map((q) => {
    const fimSemana = somarDias(q, 6);
    const diasSemana = diasUteisEntre(q, fimSemana, cal);
    const porFuncao: Record<string, number> = {};
    let hh = 0;
    for (const a of atividades) {
      const ini = a.inicio > q ? a.inicio : q;
      const fim = a.termino < fimSemana ? a.termino : fimSemana;
      const dias = diasUteisEntre(ini, fim, cal);
      if (dias === 0 || diasSemana === 0) continue;
      for (const e of a.equipe) {
        porFuncao[e.funcao] = (porFuncao[e.funcao] ?? 0) + (e.quantidade * dias) / diasSemana;
        hh += e.quantidade * dias * horasPorDia;
      }
    }
    for (const f of Object.keys(porFuncao)) porFuncao[f] = arred(porFuncao[f]);
    return { semana: q, porFuncao, hh: arred(hh) };
  });
}

/** Junta previsto (pelas atividades) e real (efetivo lançado) semana a semana. */
export function histograma(
  atividades: AtividadeHistograma[],
  efetivo: EfetivoSemanal[],
  inicio: DataISO,
  fim: DataISO,
  cal: Calendario = CALENDARIO_PADRAO,
  horasPorDia = 8,
): LinhaHistograma[] {
  const semanas = semanasEntre(inicio, fim);
  const previsto = histogramaPrevisto(atividades, semanas, cal, horasPorDia);
  return previsto.map((p) => {
    const reais = efetivo.filter((e) => e.semana === p.semana);
    const realPorFuncao: Record<string, number> = {};
    let hhReal = 0;
    for (const r of reais) {
      realPorFuncao[r.funcao] = (realPorFuncao[r.funcao] ?? 0) + r.quantidade;
      hhReal += r.hh;
    }
    const somaValores = (o: Record<string, number>) => arred(Object.values(o).reduce((s, v) => s + v, 0));
    return {
      semana: p.semana,
      previstoPorFuncao: p.porFuncao,
      realPorFuncao,
      totalPrevisto: somaValores(p.porFuncao),
      totalReal: somaValores(realPorFuncao),
      hhPrevisto: p.hh,
      hhReal: arred(hhReal),
    };
  });
}

/** Produtividade real (escopo "Produtividade"): quantidade executada ÷ HH gasto. */
export function produtividade(quantidadeExecutada: number, hh: number): number | null {
  if (hh <= 0) return null;
  return quantidadeExecutada / hh;
}

/** Duração em dias úteis pela produtividade (escopo B4): quantidade ÷ (produção por equipe-dia × equipes). */
export function duracaoPorProdutividade(quantidade: number, producaoPorEquipeDia: number, equipes = 1): number {
  if (producaoPorEquipeDia <= 0 || equipes <= 0) throw new Error("Produtividade e número de equipes devem ser maiores que zero.");
  return Math.ceil(quantidade / (producaoPorEquipeDia * equipes));
}
