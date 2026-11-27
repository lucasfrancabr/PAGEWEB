import { describe, expect, it } from "vitest";
import { gerarDemo } from "./gerar.ts";
import { USUARIOS_VERIFICACAO, verificarDemo } from "./verificar.ts";

describe("seed de demonstração", () => {
  const c = gerarDemo(USUARIOS_VERIFICACAO);
  const r = verificarDemo(c);

  it("é determinístico (mesma semente, mesmo conjunto)", () => {
    expect(JSON.stringify(gerarDemo(USUARIOS_VERIFICACAO))).toBe(JSON.stringify(c));
  });
  it("passa em todas as verificações do ponto de parada 2", () => {
    expect(r.itens.filter((i) => !i.ok)).toEqual([]);
  });
});
