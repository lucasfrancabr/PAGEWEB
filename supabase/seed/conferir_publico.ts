/** Confere, com a chave pública (sem login), o que a página do morador enxerga. Uso: node --env-file=.env.local --experimental-strip-types supabase/seed/conferir_publico.ts */
import { createClient } from "@supabase/supabase-js";
const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } });
const pub = sb.schema("publico");
const { data: cond, error: e1 } = await pub.from("condominios").select("slug, nome").eq("slug", "jardim-das-gaivotas");
console.log("view publico.condominios:", e1 ? "ERRO " + e1.message : cond);
const { data: obras, error: e2 } = await pub.from("obras").select("titulo, situacao, dados").eq("slug", "jardim-das-gaivotas");
console.log("view publico.obras:", e2 ? "ERRO " + e2.message : obras?.map((o) => `${o.titulo} — ${o.situacao}; avanço ${o.dados.avanco_geral.realizado}%`));
const { count: nAvisos } = await pub.from("avisos").select("*", { count: "exact", head: true });
const { count: nFotos } = await pub.from("fotos").select("*", { count: "exact", head: true });
console.log(`avisos publicados: ${nAvisos} · fotos publicadas: ${nFotos}`);
for (const t of ["obras", "pagamentos", "trabalhadores", "medicoes", "desvios"]) {
  const { data, error } = await sb.from(t).select("id").limit(1);
  console.log(`tabela interna ${t}:`, error ? `bloqueada (${error.code})` : data && data.length === 0 ? "0 linhas" : "VISÍVEL — PROBLEMA");
}
