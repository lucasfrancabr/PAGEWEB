import { describe, expect, it } from "vitest";
import {
  boletimMedicao,
  calcularCPM,
  duracaoPorProdutividade,
  ErroCiclo,
  histograma,
  produtividade,
  type Calendario,
} from "../index.ts";

describe("CPM — recálculo e caminho crítico", () => {
  const ativs = [
    { id: "A", duracao: 3 },
    { id: "B", duracao: 2 },
    { id: "C", duracao: 1 },
    { id: "D", duracao: 2 },
  ];
  const deps = [
    { predecessora: "A", sucessora: "B", tipo: "TI" as const },
    { predecessora: "A", sucessora: "C", tipo: "TI" as const },
    { predecessora: "B", sucessora: "D", tipo: "TI" as const },
    { predecessora: "C", sucessora: "D", tipo: "TI" as const },
  ];
  const r = calcularCPM(ativs, deps, "2026-11-02");

  it("datas mais cedo", () => {
    expect(r.atividades.A).toMatchObject({ inicio: "2026-11-02", termino: "2026-11-04" });
    expect(r.atividades.B).toMatchObject({ inicio: "2026-11-05", termino: "2026-11-06" });
    expect(r.atividades.C).toMatchObject({ inicio: "2026-11-05", termino: "2026-11-05" });
    expect(r.atividades.D).toMatchObject({ inicio: "2026-11-09", termino: "2026-11-10" });
  });
  it("folga e caminho crítico", () => {
    expect(r.atividades.C.folgaTotal).toBe(1);
    expect(r.caminhoCritico).toEqual(["A", "B", "D"]);
    expect(r.terminoProjeto).toBe("2026-11-10");
    expect(r.duracaoProjeto).toBe(7);
  });
  it("feriado empurra as datas", () => {
    const cal: Calendario = { diasSemana: [1, 2, 3, 4, 5], feriados: ["2026-11-02"] };
    expect(calcularCPM(ativs, deps, "2026-11-02", cal).terminoProjeto).toBe("2026-11-11");
  });
  it("início-início com defasagem e término-término", () => {
    const x = calcularCPM(
      [{ id: "A", duracao: 5 }, { id: "E", duracao: 1 }, { id: "F", duracao: 3 }],
      [
        { predecessora: "A", sucessora: "E", tipo: "II", defasagem: 1 },
        { predecessora: "A", sucessora: "F", tipo: "TT" },
      ],
      "2026-11-02",
    );
    expect(x.atividades.E.inicio).toBe("2026-11-03");
    expect(x.atividades.F).toMatchObject({ inicio: "2026-11-04", termino: "2026-11-06" });
  });
  it("restrição de início mínimo", () => {
    const x = calcularCPM([{ id: "A", duracao: 1, inicioMinimo: "2026-11-07" }], [], "2026-11-02");
    expect(x.atividades.A.inicio).toBe("2026-11-09");
  });
  it("dependência circular é recusada", () => {
    expect(() =>
      calcularCPM(
        [{ id: "A", duracao: 1 }, { id: "B", duracao: 1 }],
        [
          { predecessora: "A", sucessora: "B", tipo: "TI" },
          { predecessora: "B", sucessora: "A", tipo: "TI" },
        ],
        "2026-11-02",
      ),
    ).toThrow(ErroCiclo);
  });
});

describe("histograma de mão de obra previsto x real", () => {
  const atividades = [
    { id: "x", inicio: "2026-11-26", termino: "2026-12-02", equipe: [{ funcao: "Pedreiro", quantidade: 4 }, { funcao: "Servente", quantidade: 2 }] },
    { id: "y", inicio: "2026-11-26", termino: "2026-11-27", equipe: [{ funcao: "Pedreiro", quantidade: 5 }] },
  ];
  const efetivo = [
    { semana: "2026-11-26", funcao: "Pedreiro", quantidade: 5, hh: 200 },
    { semana: "2026-11-26", funcao: "Servente", quantidade: 2, hh: 80 },
  ];
  const [linha] = histograma(atividades, efetivo, "2026-11-26", "2026-12-02");

  it("previsto por função = efetivo médio equivalente na semana", () => {
    expect(linha.previstoPorFuncao).toEqual({ Pedreiro: 6, Servente: 2 });
    expect(linha.totalPrevisto).toBe(8);
  });
  it("HH previsto = pessoas × dias × 8 h", () => expect(linha.hhPrevisto).toBe(320));
  it("real vem do efetivo lançado", () => {
    expect(linha.realPorFuncao).toEqual({ Pedreiro: 5, Servente: 2 });
    expect(linha.totalReal).toBe(7);
    expect(linha.hhReal).toBe(280);
  });
  it("semana sem atividade e sem efetivo fica zerada", () => {
    const linhas = histograma(atividades, efetivo, "2026-11-26", "2026-12-09");
    expect(linhas[1]).toMatchObject({ semana: "2026-12-03", totalPrevisto: 0, totalReal: 0 });
  });
  it("produtividade e duração por produtividade", () => {
    expect(produtividade(120, 240)).toBe(0.5);
    expect(produtividade(10, 0)).toBeNull();
    expect(duracaoPorProdutividade(100, 12, 2)).toBe(5);
  });
});

describe("boletim de medição", () => {
  const itens = [{ id: "1", quantidadeTotal: 100, precoMaterial: 10, precoEquipamento: 2, precoMaoDeObra: 8 }];
  it("acumulado anterior, mês e atual com BDI", () => {
    const b = boletimMedicao(itens, { "1": [30, 20] }, 1, 25);
    expect(b.linhas[0]).toMatchObject({ quantidadeAnterior: 30, quantidadeMes: 20, quantidadeAtual: 50, percentualAtual: 50, valorAnterior: 750, valorMes: 500, valorAtual: 1250 });
    expect(b.totalAtual).toBe(1250);
  });
  it("medição acima do contratado é recusada", () => {
    expect(() => boletimMedicao(itens, { "1": [80, 30] }, 1, 0)).toThrow(/excede/);
  });
});
