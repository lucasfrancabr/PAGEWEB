/**
 * Recálculo de datas e caminho crítico (CPM).
 * Escopo "Planejamento e controle": "EAP em níveis, dependências com folga, recálculo das datas e
 * caminho crítico destacado no Gantt". Escopo B4: duração em dias úteis; calendário com feriados.
 *
 * Trabalha em índices de dias úteis a partir da data base; término exclusivo internamente
 * (f = s + duração) e inclusivo na saída (data do último dia útil trabalhado).
 *
 * Tipos de dependência (nomenclatura brasileira):
 *  TI término-início (FS) · II início-início (SS) · TT término-término (FF) · IT início-término (SF)
 */
import { type Calendario, CALENDARIO_PADRAO, type DataISO, diasUteisEntre, proximoDiaUtil, somarDiasUteis } from "./calendario.ts";

export type TipoDependencia = "TI" | "II" | "TT" | "IT";

export interface AtividadeCPM {
  id: string;
  /** Duração em dias úteis (0 = marco). */
  duracao: number;
  /** Restrição "não iniciar antes de" (opcional). */
  inicioMinimo?: DataISO;
}

export interface DependenciaCPM {
  predecessora: string;
  sucessora: string;
  tipo: TipoDependencia;
  /** Defasagem em dias úteis (pode ser negativa). */
  defasagem?: number;
}

export interface ResultadoAtividadeCPM {
  id: string;
  inicio: DataISO;
  termino: DataISO;
  inicioMaisTarde: DataISO;
  terminoMaisTarde: DataISO;
  /** Folga total em dias úteis. */
  folgaTotal: number;
  critica: boolean;
}

export interface ResultadoCPM {
  atividades: Record<string, ResultadoAtividadeCPM>;
  /** Ids críticos em ordem topológica. */
  caminhoCritico: string[];
  terminoProjeto: DataISO;
  duracaoProjeto: number;
}

export class ErroCiclo extends Error {
  constructor(ids: string[]) {
    super(`Dependências circulares entre: ${ids.join(", ")}.`);
    this.name = "ErroCiclo";
  }
}

function ordemTopologica(ids: string[], deps: DependenciaCPM[]): string[] {
  const grau = new Map(ids.map((id) => [id, 0]));
  const saidas = new Map<string, string[]>(ids.map((id) => [id, []]));
  for (const d of deps) {
    if (!grau.has(d.predecessora) || !grau.has(d.sucessora)) {
      throw new Error(`Dependência com atividade inexistente: ${d.predecessora} → ${d.sucessora}.`);
    }
    grau.set(d.sucessora, grau.get(d.sucessora)! + 1);
    saidas.get(d.predecessora)!.push(d.sucessora);
  }
  const fila = ids.filter((id) => grau.get(id) === 0);
  const ordem: string[] = [];
  while (fila.length) {
    const id = fila.shift()!;
    ordem.push(id);
    for (const s of saidas.get(id)!) {
      grau.set(s, grau.get(s)! - 1);
      if (grau.get(s) === 0) fila.push(s);
    }
  }
  if (ordem.length !== ids.length) throw new ErroCiclo(ids.filter((id) => !ordem.includes(id)));
  return ordem;
}

export function calcularCPM(
  atividades: AtividadeCPM[],
  dependencias: DependenciaCPM[],
  dataBase: DataISO,
  cal: Calendario = CALENDARIO_PADRAO,
): ResultadoCPM {
  const ids = atividades.map((a) => a.id);
  const porId = new Map(atividades.map((a) => [a.id, a]));
  const ordem = ordemTopologica(ids, dependencias);
  const base = proximoDiaUtil(dataBase, cal);
  const indiceDe = (d: DataISO) => (d <= base ? 0 : diasUteisEntre(base, d, cal) - (proximoDiaUtil(d, cal) === d ? 1 : 0));
  const dataDe = (i: number) => somarDiasUteis(base, i, cal);

  const preds = new Map<string, DependenciaCPM[]>(ids.map((id) => [id, []]));
  const succs = new Map<string, DependenciaCPM[]>(ids.map((id) => [id, []]));
  for (const d of dependencias) {
    preds.get(d.sucessora)!.push(d);
    succs.get(d.predecessora)!.push(d);
  }

  // Ida: início e término mais cedo.
  const es = new Map<string, number>();
  const ef = new Map<string, number>();
  for (const id of ordem) {
    const a = porId.get(id)!;
    let s = a.inicioMinimo ? indiceDe(proximoDiaUtil(a.inicioMinimo, cal)) : 0;
    for (const d of preds.get(id)!) {
      const lag = d.defasagem ?? 0;
      const ps = es.get(d.predecessora)!;
      const pf = ef.get(d.predecessora)!;
      const req =
        d.tipo === "TI" ? pf + lag :
        d.tipo === "II" ? ps + lag :
        d.tipo === "TT" ? pf + lag - a.duracao :
        /* IT */          ps + lag - a.duracao;
      s = Math.max(s, req);
    }
    s = Math.max(s, 0);
    es.set(id, s);
    ef.set(id, s + a.duracao);
  }

  const fimProjeto = Math.max(0, ...ids.map((id) => ef.get(id)!));

  // Volta: término e início mais tarde.
  const lf = new Map<string, number>();
  const ls = new Map<string, number>();
  for (const id of [...ordem].reverse()) {
    const a = porId.get(id)!;
    let f = fimProjeto;
    for (const d of succs.get(id)!) {
      const lag = d.defasagem ?? 0;
      const sls = ls.get(d.sucessora)!;
      const slf = lf.get(d.sucessora)!;
      const lim =
        d.tipo === "TI" ? sls - lag :
        d.tipo === "II" ? sls - lag + a.duracao :
        d.tipo === "TT" ? slf - lag :
        /* IT */          slf - lag + a.duracao;
      f = Math.min(f, lim);
    }
    lf.set(id, f);
    ls.set(id, f - a.duracao);
  }

  const resultado: Record<string, ResultadoAtividadeCPM> = {};
  for (const id of ids) {
    const a = porId.get(id)!;
    const s = es.get(id)!;
    const folga = ls.get(id)! - s;
    resultado[id] = {
      id,
      inicio: dataDe(s),
      termino: dataDe(a.duracao > 0 ? s + a.duracao - 1 : s),
      inicioMaisTarde: dataDe(ls.get(id)!),
      terminoMaisTarde: dataDe(a.duracao > 0 ? lf.get(id)! - 1 : ls.get(id)!),
      folgaTotal: folga,
      critica: folga <= 0,
    };
  }

  return {
    atividades: resultado,
    caminhoCritico: ordem.filter((id) => resultado[id].critica),
    terminoProjeto: dataDe(Math.max(0, fimProjeto - 1)),
    duracaoProjeto: fimProjeto,
  };
}
