/**
 * Datas, meses, dias úteis e semanas.
 * Escopo B4: "calendário com feriados e horário do condomínio"; durações em dias úteis.
 * Escopo "Fechamento": clima, efetivo e status semanal usam semana de quinta a quarta.
 *
 * Datas são strings ISO 'AAAA-MM-DD' e meses 'AAAA-MM', tratadas em UTC para não
 * depender do fuso do servidor ou do navegador.
 */

export type DataISO = string;
export type Mes = string;

const MS_DIA = 86_400_000;

export interface Calendario {
  /** Dias da semana trabalhados: 0 = domingo … 6 = sábado. Padrão: segunda a sexta. */
  diasSemana: number[];
  /** Feriados e dias sem obra (AAAA-MM-DD). */
  feriados: DataISO[];
}

export const CALENDARIO_PADRAO: Calendario = { diasSemana: [1, 2, 3, 4, 5], feriados: [] };

export function paraNumero(d: DataISO): number {
  const [a, m, dia] = d.split("-").map(Number);
  return Date.UTC(a, m - 1, dia) / MS_DIA;
}

export function deNumero(n: number): DataISO {
  return new Date(n * MS_DIA).toISOString().slice(0, 10);
}

export function somarDias(d: DataISO, n: number): DataISO {
  return deNumero(paraNumero(d) + n);
}

export function diferencaDias(inicio: DataISO, fim: DataISO): number {
  return paraNumero(fim) - paraNumero(inicio);
}

/** 0 = domingo … 6 = sábado */
export function diaDaSemana(d: DataISO): number {
  return new Date(paraNumero(d) * MS_DIA).getUTCDay();
}

export function mesDe(d: DataISO): Mes {
  return d.slice(0, 7);
}

export function primeiroDiaDoMes(m: Mes): DataISO {
  return `${m}-01`;
}

export function ultimoDiaDoMes(m: Mes): DataISO {
  const [a, mm] = m.split("-").map(Number);
  return deNumero(Date.UTC(a, mm, 0) / MS_DIA);
}

export function somarMeses(m: Mes, n: number): Mes {
  const [a, mm] = m.split("-").map(Number);
  const total = a * 12 + (mm - 1) + n;
  const novoAno = Math.floor(total / 12);
  const novoMes = (total % 12) + 1;
  return `${novoAno}-${String(novoMes).padStart(2, "0")}`;
}

/** Lista de meses de `inicio` a `fim`, inclusive. */
export function mesesEntre(inicio: Mes, fim: Mes): Mes[] {
  const r: Mes[] = [];
  for (let m = inicio; m <= fim; m = somarMeses(m, 1)) r.push(m);
  return r;
}

const cacheFeriados = new WeakMap<Calendario, Set<DataISO>>();
function feriadosDe(cal: Calendario): Set<DataISO> {
  let s = cacheFeriados.get(cal);
  if (!s) {
    s = new Set(cal.feriados);
    cacheFeriados.set(cal, s);
  }
  return s;
}

export function ehDiaUtil(d: DataISO, cal: Calendario = CALENDARIO_PADRAO): boolean {
  return cal.diasSemana.includes(diaDaSemana(d)) && !feriadosDe(cal).has(d);
}

function garantirCalendarioValido(cal: Calendario) {
  if (cal.diasSemana.length === 0) throw new Error("Calendário sem dias úteis na semana.");
}

/** Primeiro dia útil igual ou posterior a `d`. */
export function proximoDiaUtil(d: DataISO, cal: Calendario = CALENDARIO_PADRAO): DataISO {
  garantirCalendarioValido(cal);
  let x = d;
  while (!ehDiaUtil(x, cal)) x = somarDias(x, 1);
  return x;
}

/** Dia útil `n` dias úteis depois de `d` (n = 0 devolve o próprio dia, se útil, ou o próximo). */
export function somarDiasUteis(d: DataISO, n: number, cal: Calendario = CALENDARIO_PADRAO): DataISO {
  let x = proximoDiaUtil(d, cal);
  if (n >= 0) {
    for (let i = 0; i < n; i++) x = proximoDiaUtil(somarDias(x, 1), cal);
  } else {
    for (let i = 0; i < -n; i++) {
      x = somarDias(x, -1);
      while (!ehDiaUtil(x, cal)) x = somarDias(x, -1);
    }
  }
  return x;
}

/** Quantidade de dias úteis entre `inicio` e `fim`, inclusive. */
export function diasUteisEntre(inicio: DataISO, fim: DataISO, cal: Calendario = CALENDARIO_PADRAO): number {
  if (fim < inicio) return 0;
  let n = 0;
  for (let x = inicio; x <= fim; x = somarDias(x, 1)) if (ehDiaUtil(x, cal)) n++;
  return n;
}

/** Duração em dias úteis → data de término (inclusive) a partir do início. */
export function terminoPorDuracao(inicio: DataISO, duracaoDiasUteis: number, cal: Calendario = CALENDARIO_PADRAO): DataISO {
  if (duracaoDiasUteis <= 0) return proximoDiaUtil(inicio, cal);
  return somarDiasUteis(inicio, duracaoDiasUteis - 1, cal);
}

/** Escopo "Fechamento": a semana começa na quinta-feira (dia 4) e termina na quarta. */
export function inicioSemanaQuinta(d: DataISO): DataISO {
  const deslocamento = (diaDaSemana(d) - 4 + 7) % 7;
  return somarDias(d, -deslocamento);
}

/** Inícios (quintas-feiras) de todas as semanas que tocam o intervalo. */
export function semanasEntre(inicio: DataISO, fim: DataISO): DataISO[] {
  const r: DataISO[] = [];
  for (let q = inicioSemanaQuinta(inicio); q <= fim; q = somarDias(q, 7)) r.push(q);
  return r;
}

/**
 * Período de uma medição mensal (escopo "Fechamento": fecha no dia cadastrado, padrão 05).
 * A competência 'AAAA-MM' cobre do dia seguinte ao fechamento do mês anterior até o dia de fechamento.
 */
export function periodoMedicao(competencia: Mes, diaFechamento = 5): { inicio: DataISO; fim: DataISO } {
  const dia = (m: Mes) => {
    const ultimo = Number(ultimoDiaDoMes(m).slice(8));
    return `${m}-${String(Math.min(diaFechamento, ultimo)).padStart(2, "0")}`;
  };
  const fim = dia(somarMeses(competencia, 1));
  const inicio = somarDias(dia(competencia), 1);
  return { inicio, fim };
}
