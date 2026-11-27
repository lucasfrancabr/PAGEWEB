/**
 * Utilitários determinísticos do seed: PRNG com semente fixa e UUIDs estáveis derivados de chaves.
 * Mesma semente ⇒ mesmo conjunto de dados, byte a byte.
 */

export const SEMENTE = 20261125;

/** mulberry32 — PRNG pequeno e determinístico. */
export function criarPrng(semente = SEMENTE) {
  let a = semente >>> 0;
  const proximo = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    proximo,
    inteiro: (min: number, max: number) => min + Math.floor(proximo() * (max - min + 1)),
    escolher: <T,>(lista: readonly T[]): T => lista[Math.floor(proximo() * lista.length)],
    chance: (p: number) => proximo() < p,
  };
}
export type Prng = ReturnType<typeof criarPrng>;

/** Hash de 128 bits (cyrb128) para gerar UUIDs estáveis a partir de uma chave textual. */
function cyrb128(str: string): [number, number, number, number] {
  let h1 = 1779033703, h2 = 3144134277, h3 = 1013904242, h4 = 2773480762;
  for (let i = 0, k; i < str.length; i++) {
    k = str.charCodeAt(i);
    h1 = h2 ^ Math.imul(h1 ^ k, 597399067);
    h2 = h3 ^ Math.imul(h2 ^ k, 2869860233);
    h3 = h4 ^ Math.imul(h3 ^ k, 951274213);
    h4 = h1 ^ Math.imul(h4 ^ k, 2716044179);
  }
  h1 = Math.imul(h3 ^ (h1 >>> 18), 597399067);
  h2 = Math.imul(h4 ^ (h2 >>> 22), 2869860233);
  h3 = Math.imul(h1 ^ (h3 >>> 17), 951274213);
  h4 = Math.imul(h2 ^ (h4 >>> 19), 2716044179);
  return [(h1 ^ h2 ^ h3 ^ h4) >>> 0, (h2 ^ h1) >>> 0, (h3 ^ h1) >>> 0, (h4 ^ h1) >>> 0];
}

/** UUID v4-formatado e estável para a chave (ex.: "obra:fachada"). */
export function idDe(chave: string): string {
  const hex = cyrb128("sisteng-demo:" + chave).map((n) => n.toString(16).padStart(8, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-${((parseInt(hex[16], 16) & 0x3) | 0x8).toString(16)}${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

export const arred2 = (v: number) => Math.round(v * 100) / 100;
export const arred3 = (v: number) => Math.round(v * 1000) / 1000;

export type Linha = Record<string, unknown>;
export type Conjunto = Record<string, Linha[]>;

/** Acrescenta linhas a uma tabela do conjunto. */
export function adicionar(c: Conjunto, tabela: string, ...linhas: Linha[]) {
  (c[tabela] ??= []).push(...linhas);
}
