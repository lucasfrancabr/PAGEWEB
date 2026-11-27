/**
 * Caso de teste fixo do escopo ("Regras de cálculo e indicadores — Caso de teste dos cálculos").
 * 3 atividades, 4 meses, status no mês 2. Tolerância 0,01.
 */
import { describe, expect, it } from "vitest";
import {
  acumulado,
  acumuladoAte,
  avancoAcumulado,
  calcularPesos,
  cpi,
  montarReprogramado,
  spi,
  statusAtividade,
  validarReprogramacao,
  valorExecutado,
  type SerieAtividade,
} from "../index.ts";

const TOL = 0.01;
function perto(recebido: number | null, esperado: number) {
  expect(recebido).not.toBeNull();
  expect(Math.abs((recebido as number) - esperado)).toBeLessThanOrEqual(TOL);
}

const atividades = [
  { id: "A", valor: 100_000, previsto: [50, 50, 0, 0], realizado: [40, 30] },
  { id: "B", valor: 300_000, previsto: [0, 50, 50, 0], realizado: [0, 20] },
  { id: "C", valor: 100_000, previsto: [0, 0, 50, 50], realizado: [0, 0] },
];
const MES_2 = 1; // índice

function series(criterio: "igual" | "valor", linha: "previsto" | "realizado"): SerieAtividade[] {
  const pesos = calcularPesos(atividades, criterio);
  return atividades.map((a) => ({ id: a.id, peso: pesos[a.id], mensal: a[linha] }));
}

describe("Caso do escopo — peso igual", () => {
  const previsto = avancoAcumulado(series("igual", "previsto"));
  const realizado = avancoAcumulado(series("igual", "realizado"));

  it("previsto acumulado 16,67 · 50,00 · 83,33 · 100,00", () => {
    [16.67, 50.0, 83.33, 100.0].forEach((v, i) => perto(previsto[i], v));
  });
  it("realizado acumulado 13,33 · 30,00", () => {
    [13.33, 30.0].forEach((v, i) => perto(realizado[i], v));
  });
  it("SPI no mês 2 = 0,60", () => {
    perto(spi(realizado[MES_2], previsto[MES_2]), 0.6);
  });
});

describe("Caso do escopo — peso por valor", () => {
  const previsto = avancoAcumulado(series("valor", "previsto"));
  const realizado = avancoAcumulado(series("valor", "realizado"));

  it("previsto acumulado 10 · 50 · 90 · 100", () => {
    [10, 50, 90, 100].forEach((v, i) => perto(previsto[i], v));
  });
  it("realizado acumulado 8 · 26", () => {
    [8, 26].forEach((v, i) => perto(realizado[i], v));
  });
  it("SPI no mês 2 = 0,52", () => {
    perto(spi(realizado[MES_2], previsto[MES_2]), 0.52);
  });
});

describe("Caso do escopo — status no mês 2", () => {
  const status = Object.fromEntries(
    atividades.map((a) => [a.id, statusAtividade(acumuladoAte(a.previsto, MES_2), acumuladoAte(a.realizado, MES_2))]),
  );
  it("A Atrasado", () => expect(status.A).toBe("Atrasado"));
  it("B Atrasado", () => expect(status.B).toBe("Atrasado"));
  it("C Conforme", () => expect(status.C).toBe("Conforme"));
});

describe("Caso do escopo — CPI", () => {
  const executado = valorExecutado(atividades.map((a) => ({ valor: a.valor, realizadoAcumulado: acumulado(a.realizado).at(-1)! })));
  it("valor executado R$ 130.000", () => perto(executado, 130_000));
  it("com R$ 150.000 desembolsados, CPI 0,867", () => perto(cpi(executado, 150_000), 0.867));
});

describe("Caso do escopo — reprogramação de A (meses 1 e 2 fechados)", () => {
  const A = atividades[0];
  it("40 · 30 · 30 · 0 é aceita", () => {
    const r = validarReprogramacao([40, 30, 30, 0], A.realizado, 2);
    expect(r.ok).toBe(true);
    perto(r.soma, 100);
  });
  it("40 · 30 · 20 · 0 é bloqueada", () => {
    const r = validarReprogramacao([40, 30, 20, 0], A.realizado, 2);
    expect(r.ok).toBe(false);
    expect(r.erros.join(" ")).toMatch(/90\.00%/);
  });
  it("mês fechado diferente do realizado é bloqueado", () => {
    expect(validarReprogramacao([50, 20, 30, 0], A.realizado, 2).ok).toBe(false);
  });
  it("montarReprogramado preserva o realizado nos meses fechados", () => {
    expect(montarReprogramado(A.realizado, [0, 0, 30, 0], 2)).toEqual([40, 30, 30, 0]);
  });
});
