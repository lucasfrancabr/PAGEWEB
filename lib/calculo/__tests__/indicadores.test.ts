/** Um bloco por indicador da tabela do escopo (13) + alertas de vencimento, ASO e garantia. */
import { describe, expect, it } from "vitest";
import {
  asoValido,
  cpi,
  cumprimentoPrograma,
  custoEstimadoRealizado,
  documentacaoCompleta,
  documentosLegaisEmDia,
  garantiasEmRisco,
  indicadoresSMS,
  lerIndice,
  manualAtualizado,
  prazoTratamentoNC,
  reformasUnidadesRegulares,
  situacaoVencimento,
  spi,
  taxaRetrabalho,
  tempoMedioResposta,
  usoReservaCorretiva,
} from "../index.ts";

const CORTE = "2026-11-25";
const perto = (a: number | null, b: number) => expect(Math.abs((a ?? NaN) - b)).toBeLessThanOrEqual(0.01);

describe("1–2. SPI e CPI (5674 7.5 a)", () => {
  it("SPI e CPI com denominador zero são indefinidos", () => {
    expect(spi(10, 0)).toBeNull();
    expect(cpi(10, 0)).toBeNull();
  });
  it("leitura qualitativa", () => {
    expect(lerIndice(1.02)).toBe("No prazo/custo");
    expect(lerIndice(0.93)).toBe("Atenção");
    expect(lerIndice(0.85)).toBe("Crítico");
  });
});

describe("3. Custo estimado x realizado (5674 4.3.2 e, 7.5 a)", () => {
  it("soma e índice por serviço", () => {
    const r = custoEstimadoRealizado([
      { servico: "SPDA", estimado: 1000, realizado: 1100 },
      { servico: "Reservatórios", estimado: 500, realizado: 400 },
    ]);
    expect(r).toMatchObject({ estimado: 1500, realizado: 1500, indice: 1 });
    perto(r.porServico[0].indice, 1.1);
  });
});

describe("4. Cumprimento do programa (5674 4.1.6 d)", () => {
  it("preventivas no prazo ÷ preventivas vencidas no período", () => {
    const r = cumprimentoPrograma(
      [
        { tipo: "preventiva", dataPrevista: "2026-03-10", dataConclusao: "2026-03-08" },
        { tipo: "preventiva", dataPrevista: "2026-06-10", dataConclusao: "2026-06-22" },
        { tipo: "preventiva", dataPrevista: "2026-11-20", dataConclusao: null },
        { tipo: "preventiva", dataPrevista: "2026-12-10" },
        { tipo: "rotineira", dataPrevista: "2026-05-01" },
      ],
      "2026-01-01",
      CORTE,
    );
    expect(r).toMatchObject({ vencidas: 3, noPrazo: 1, concluidasComAtraso: 1, pendentes: 1 });
    perto(r.indice, 0.333);
  });
});

describe("5. Prazo de tratamento de NC (5674 4.1.6 b)", () => {
  it("média de dias das concluídas", () => {
    const r = prazoTratamentoNC([
      { registradaEm: "2026-08-01", concluidaEm: "2026-08-11" },
      { registradaEm: "2026-09-01", concluidaEm: "2026-09-21" },
      { registradaEm: "2026-11-01" },
    ]);
    expect(r).toEqual({ mediaDias: 15, concluidas: 2, abertas: 1 });
  });
});

describe("6. Tempo médio de resposta (5674 4.1.6 c)", () => {
  it("horas até a primeira resposta, emergências à parte", () => {
    const r = tempoMedioResposta([
      { recebidaEm: "2026-05-04T08:00", primeiraRespostaEm: "2026-05-04T12:00", emergencia: false },
      { recebidaEm: "2026-05-05T08:00", primeiraRespostaEm: "2026-05-06T08:00", emergencia: false },
      { recebidaEm: "2026-07-10T22:00", primeiraRespostaEm: "2026-07-10T22:30", emergencia: true },
      { recebidaEm: "2026-11-20T09:00", primeiraRespostaEm: null, emergencia: false },
    ]);
    expect(r).toEqual({ geralHoras: 14, emergenciaHoras: 0.5, semResposta: 1 });
  });
});

describe("7. Taxa de retrabalho (5674 7.5 b)", () => {
  it("serviços com retrabalho ÷ concluídos", () => {
    const r = taxaRetrabalho([
      { concluido: true, retrabalho: true },
      { concluido: true, retrabalho: false },
      { concluido: true, retrabalho: false },
      { concluido: true, retrabalho: false },
      { concluido: false, retrabalho: true },
    ]);
    expect(r).toEqual({ concluidos: 4, comRetrabalho: 1, indice: 0.25 });
  });
});

describe("8. Uso da reserva corretiva (5674 5.2)", () => {
  it("corretivas ÷ reserva", () => expect(usoReservaCorretiva(7500, 10000).indice).toBe(0.75));
  it("sem reserva é indefinido", () => expect(usoReservaCorretiva(100, 0).indice).toBeNull());
});

describe("9. Documentação completa (5674 7.1)", () => {
  it("presentes ÷ exigidos, com os faltantes", () => {
    const itens = "abcdefghijk".split("").map((l) => ({ item: `7.1 ${l}`, presente: !["7.1 j", "7.1 k"].includes(`7.1 ${l}`) }));
    const r = documentacaoCompleta(itens);
    expect(r.faltantes).toEqual(["7.1 j", "7.1 k"]);
    perto(r.indice, 0.818);
  });
});

describe("10. Documentos legais em dia (14037 5.7.4, Anexo A)", () => {
  it("situação de vencimento com janela de 30 dias", () => {
    expect(situacaoVencimento("2026-11-24", CORTE)).toBe("vencido");
    expect(situacaoVencimento(CORTE, CORTE)).toBe("a vencer");
    expect(situacaoVencimento("2026-12-25", CORTE)).toBe("a vencer");
    expect(situacaoVencimento("2026-12-26", CORTE)).toBe("em dia");
    expect(situacaoVencimento(null, CORTE)).toBe("sem validade");
  });
  it("em dia ÷ aplicáveis", () => {
    const r = documentosLegaisEmDia(
      [
        { nome: "Desratização", aplicavel: true, presente: true, validade: "2026-10-30" },
        { nome: "Reservatórios", aplicavel: true, presente: true, validade: "2026-12-15" },
        { nome: "SPDA", aplicavel: true, presente: true, validade: "2027-05-01" },
        { nome: "Habite-se", aplicavel: true, presente: true, validade: null },
        { nome: "AVCB", aplicavel: true, presente: false, validade: null },
        { nome: "Gás", aplicavel: false, presente: false, validade: null },
      ],
      CORTE,
    );
    expect(r).toMatchObject({ aplicaveis: 5, emDia: 3, vencidos: ["Desratização"], aVencer: ["Reservatórios"], ausentes: ["AVCB"], indice: 0.6 });
  });
});

describe("11. Reformas de unidades regulares (16280 5.2, 6.1.1)", () => {
  it("iniciadas com plano aprovado ÷ iniciadas; tempo médio de análise", () => {
    const r = reformasUnidadesRegulares([
      { iniciada: true, planoAprovadoAntesDoInicio: true, planoRecebidoEm: "2026-03-01", parecerEm: "2026-03-11" },
      { iniciada: true, planoAprovadoAntesDoInicio: true, planoRecebidoEm: "2026-05-01", parecerEm: "2026-05-21" },
      { iniciada: false, planoAprovadoAntesDoInicio: false, planoRecebidoEm: "2026-11-10" },
      { iniciada: true, planoAprovadoAntesDoInicio: false, planoRecebidoEm: "2026-09-01" },
    ]);
    expect(r).toMatchObject({ iniciadas: 3, regulares: 2, tempoMedioAnaliseDias: 15 });
    perto(r.indice, 0.667);
  });
});

describe("12. Manual atualizado (14037 5.7.6; 16280 6.1.3)", () => {
  it("encerradas com encarte ÷ encerradas", () => {
    expect(
      manualAtualizado([
        { encerrada: true, encarteEmitido: true },
        { encerrada: true, encarteEmitido: false },
        { encerrada: false, encarteEmitido: false },
      ]),
    ).toEqual({ encerradas: 2, comEncarte: 1, indice: 0.5 });
  });
});

describe("13. SMS (NRs; 5674 6.1.1 f)", () => {
  const base = {
    dataCorte: CORTE,
    inicioObra: "2026-06-01",
    ddsPrevistos: 22,
    ddsRealizados: 20,
    trabalhadores: [
      { asoValidade: "2027-01-01", treinamentosValidade: ["2027-03-01"] },
      { asoValidade: "2026-11-15", treinamentosValidade: ["2027-03-01"] },
      { asoValidade: "2027-01-01", treinamentosValidade: [null] },
    ],
  };
  it("dias sem acidente desde o início da obra", () => expect(indicadoresSMS({ ...base, acidentes: [] }).diasSemAcidente).toBe(177));
  it("dias sem acidente desde o último acidente", () => expect(indicadoresSMS({ ...base, acidentes: ["2026-10-01"] }).diasSemAcidente).toBe(55));
  it("DDS realizados ÷ previstos e trabalhadores regulares", () => {
    const r = indicadoresSMS({ ...base, acidentes: [] });
    perto(r.dds, 0.909);
    expect(r.trabalhadoresRegulares).toBe(1);
    perto(r.documentacaoTrabalhadores, 0.333);
  });
});

describe("Alertas", () => {
  it("ASO vencido perde a autorização (escopo B5)", () => {
    expect(asoValido("2026-11-24", CORTE)).toBe(false);
    expect(asoValido(CORTE, CORTE)).toBe(true);
    expect(asoValido(null, CORTE)).toBe(false);
  });
  it("garantia em risco quando preventiva atrasa (5674 4.1.2 d)", () => {
    const r = garantiasEmRisco(
      [
        { sistema: "Impermeabilização", fim: "2029-01-01" },
        { sistema: "Elevadores", fim: "2026-01-01" },
      ],
      [
        { sistema: "Impermeabilização", dataPrevista: "2026-10-15" },
        { sistema: "Elevadores", dataPrevista: "2026-10-15" },
        { sistema: "Impermeabilização", dataPrevista: "2026-12-15" },
      ],
      CORTE,
    );
    expect(r).toEqual([{ sistema: "Impermeabilização", preventivasVencidas: 1 }]);
  });
});
