/**
 * Seed da demonstração (npm run seed). Usa SUPABASE_SERVICE_ROLE_KEY — só aqui, nunca no app.
 *  1. Recusa rodar sem NEXT_PUBLIC_MODO_DEMO=true.
 *  2. Cria/atualiza os 3 usuários de teste (um por perfil) com senhas novas aleatórias.
 *  3. Gera o conjunto determinístico, verifica (falha se reprovar) e carrega com carregar_demo().
 *  4. Envia as fotos ilustrativas (SVG) para o bucket privado "arquivos".
 *  5. Grava as senhas em README.local.md (fora do git) — nunca no terminal de CI nem em commits.
 */
import { randomBytes } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { SLUG } from "./cenario.ts";
import { gerarDemo, type UsuariosDemo } from "./gerar.ts";
import { svgFoto } from "./svg.ts";
import { relatorioMarkdown, verificarDemo } from "./verificar.ts";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const chave = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !chave) {
  console.error("Preencha NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no .env.local.");
  process.exit(1);
}
if (process.env.NEXT_PUBLIC_MODO_DEMO !== "true") {
  console.error("Recusado: o seed só roda com NEXT_PUBLIC_MODO_DEMO=true (projeto de demonstração).");
  process.exit(1);
}

const sb = createClient(url, chave, { auth: { persistSession: false, autoRefreshToken: false } });

const USUARIOS = [
  { papel: "administrador", email: "administrador@sisteng-demo.test", nome: "Administrador Demo (fictício)" },
  { papel: "engenheiro", email: "engenheiro@sisteng-demo.test", nome: "Eng. Marina Farol (fictícia)" },
  { papel: "campo", email: "campo@sisteng-demo.test", nome: "Téc. Rafael Píer (fictício)" },
] as const;

async function garantirUsuario(email: string, nome: string) {
  const senha = randomBytes(9).toString("base64url") + "a1!";
  const { data: lista, error: e1 } = await sb.auth.admin.listUsers({ perPage: 1000 });
  if (e1) throw e1;
  const existente = lista.users.find((u) => u.email === email);
  if (existente) {
    const { error } = await sb.auth.admin.updateUserById(existente.id, { password: senha, email_confirm: true, user_metadata: { nome } });
    if (error) throw error;
    return { id: existente.id, senha };
  }
  const { data, error } = await sb.auth.admin.createUser({ email, password: senha, email_confirm: true, user_metadata: { nome } });
  if (error) throw error;
  return { id: data.user.id, senha };
}

async function main() {
  console.log("1/5 Usuários de teste…");
  const criados = [];
  for (const u of USUARIOS) criados.push({ ...u, ...(await garantirUsuario(u.email, u.nome)) });
  const ids: UsuariosDemo = {
    administrador: { id: criados[0].id, nome: criados[0].nome },
    engenheiro: { id: criados[1].id, nome: criados[1].nome },
    campo: { id: criados[2].id, nome: criados[2].nome },
  };

  console.log("2/5 Gerando e verificando o conjunto fictício…");
  const conjunto = gerarDemo(ids);
  const rel = verificarDemo(conjunto);
  mkdirSync(new URL("./.saida/", import.meta.url), { recursive: true });
  writeFileSync(new URL("./.saida/relatorio.md", import.meta.url), relatorioMarkdown(rel));
  if (!rel.ok) {
    for (const i of rel.itens.filter((x) => !x.ok)) console.error(`FALHA [${i.grupo}] ${i.nome} — ${i.detalhe}`);
    process.exit(1);
  }

  console.log("3/5 Carregando no banco (carregar_demo)…");
  const { data: contagem, error } = await sb.rpc("carregar_demo", { p_dados: conjunto });
  if (error) throw error;
  const total = Object.values(contagem as Record<string, number>).reduce((s, n) => s + n, 0);
  console.log(`   ${total} registros em ${Object.keys(contagem as object).length} tabelas.`);

  console.log("4/5 Enviando fotos ilustrativas (SVG)…");
  for (const f of conjunto.fotos) {
    const legenda = String(f.legenda);
    const tema = /cobertura|manta|estanqueidade/i.test(legenda) ? "cobertura" : /canteiro/i.test(legenda) ? "canteiro" : "fachada";
    const svg = svgFoto(Number(String(f.storage_path).match(/(\d+)\.svg$/)![1]), f.fase as "antes" | "durante" | "depois", legenda, tema);
    const { error: eUp } = await sb.storage.from("arquivos").upload(String(f.storage_path), new Blob([svg], { type: "image/svg+xml" }), { upsert: true, contentType: "image/svg+xml" });
    if (eUp) throw eUp;
  }

  console.log("5/5 Gravando README.local.md (fora do git)…");
  writeFileSync(new URL("../../README.local.md", import.meta.url), [
    "# README local — NÃO VERSIONAR",
    "",
    "Usuários de teste da demonstração (senhas geradas a cada `npm run seed`):",
    "",
    "| Perfil | E-mail | Senha |",
    "|---|---|---|",
    ...criados.map((c) => `| ${c.papel} | ${c.email} | \`${c.senha}\` |`),
    "",
    `Página do morador: http://localhost:3000/c/${SLUG}`,
    "",
  ].join("\n"));

  console.log(`\nSeed concluído. Verificação: ${rel.itens.length}/${rel.itens.length} itens aprovados. Senhas em README.local.md.`);
}

main().catch((e) => {
  console.error("Erro no seed:", e?.message ?? e);
  process.exit(1);
});
