import { describe, expect, it } from "vitest";
import {
  calcularPesos,
  diaDaSemana,
  diasUteisEntre,
  distribuirPorDatas,
  ErroCalculo,
  inicioSemanaQuinta,
  mesesEntre,
  periodoMedicao,
  semanasEntre,
  somarDiasUteis,
  terminoPorDuracao,
  validarDistribuicao,
  type Calendario,
} from "../index.ts";

const FINADOS: Calendario = { diasSemana: [1, 2, 3, 4, 5], feriados: ["2026-11-02"] };

describe("calendário", () => {
  it("26/11/2026 é quinta-feira", () => expect(diaDaSemana("2026-11-26")).toBe(4));
  it("semana de quinta a quarta (escopo Fechamento)", () => {
    expect(inicioSemanaQuinta("2026-11-26")).toBe("2026-11-26");
    expect(inicioSemanaQuinta("2026-11-25")).toBe("2026-11-19");
    expect(inicioSemanaQuinta("2026-11-30")).toBe("2026-11-26");
    expect(semanasEntre("2026-11-20", "2026-12-03")).toEqual(["2026-11-19", "2026-11-26", "2026-12-03"]);
  });
  it("dias úteis com feriado", () => {
    expect(diasUteisEntre("2026-11-02", "2026-11-06")).toBe(5);
    expect(diasUteisEntre("2026-11-02", "2026-11-06", FINADOS)).toBe(4);
  });
  it("soma de dias úteis pula fim de semana e feriado", () => {
    expect(somarDiasUteis("2026-11-06", 1)).toBe("2026-11-09");
    expect(somarDiasUteis("2026-11-02", 0, FINADOS)).toBe("2026-11-03");
    expect(somarDiasUteis("2026-11-09", -1, FINADOS)).toBe("2026-11-06");
  });
  it("término por duração (inclusive)", () => {
    expect(terminoPorDuracao("2026-11-02", 5)).toBe("2026-11-06");
    expect(terminoPorDuracao("2026-11-02", 5, FINADOS)).toBe("2026-11-09");
  });
  it("meses entre", () => expect(mesesEntre("2026-11", "2027-02")).toEqual(["2026-11", "2026-12", "2027-01", "2027-02"]));
  it("período da medição fecha no dia 05", () => {
    expect(periodoMedicao("2026-06", 5)).toEqual({ inicio: "2026-06-06", fim: "2026-07-05" });
    expect(periodoMedicao("2026-01", 31)).toEqual({ inicio: "2026-02-01", fim: "2026-02-28" });
  });
});

describe("distribuição mensal e validação de 100%", () => {
  it("previsto pelas datas é proporcional aos dias úteis", () => {
    expect(distribuirPorDatas("2026-06-22", "2026-07-03")).toEqual({ "2026-06": 70, "2026-07": 30 });
  });
  it("arredonda em 2 casas e fecha exatamente 100", () => {
    const d = distribuirPorDatas("2026-06-03", "2026-08-20");
    const soma = Object.values(d).reduce((s, v) => s + v, 0);
    expect(Math.round(soma * 100) / 100).toBe(100);
    Object.values(d).forEach((v) => expect(Math.round(v * 100) / 100).toBe(v));
  });
  it("valida soma 100 e negativos", () => {
    expect(validarDistribuicao([50, 50]).ok).toBe(true);
    expect(validarDistribuicao([50, 49.995]).ok).toBe(true);
    expect(validarDistribuicao([50, 49.9]).ok).toBe(false);
    expect(validarDistribuicao([110, -10]).ok).toBe(false);
  });
});

describe("pesos", () => {
  const ativs = [
    { id: "a", valor: 1, pesoManual: 30 },
    { id: "b", valor: 1, pesoManual: 30 },
    { id: "c", valor: 2, pesoManual: 40 },
  ];
  it("manual soma 100", () => expect(calcularPesos(ativs, "manual")).toEqual({ a: 0.3, b: 0.3, c: 0.4 }));
  it("manual que não fecha 100 é bloqueado", () => {
    expect(() => calcularPesos([{ id: "a", pesoManual: 30 }, { id: "b", pesoManual: 30 }], "manual")).toThrow(ErroCalculo);
  });
  it("por valor sem valor é bloqueado", () => {
    expect(() => calcularPesos([{ id: "a" }], "valor")).toThrow(ErroCalculo);
  });
  it("pesos somam 1 em todos os critérios", () => {
    for (const c of ["igual", "valor", "manual"] as const) {
      const s = Object.values(calcularPesos(ativs, c)).reduce((t, v) => t + v, 0);
      expect(Math.abs(s - 1)).toBeLessThan(1e-9);
    }
  });
});
