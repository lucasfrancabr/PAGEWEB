/**
 * Verificação do conjunto fictício (pedido do ponto de parada 2). Falha se não atender:
 * SPI 0,80–0,90; CPI 0,90–0,97; ≥ 1 alerta por módulo; 7.1 com exatamente 2 faltantes;
 * 1 documento vencido e 1 vencendo em até 30 dias; 1 reforma de unidade suspensa;
 * 1 trabalhador bloqueado por ASO vencido; linhas de base, previstos e reprogramados somando 100%.
 * Também confere a coerência (realizado ← medição; histograma real ← efetivo; desvios = atrasadas).
 *
 * Uso: npm run seed:verificar  (gera supabase/seed/.saida/demo.json e relatorio.md)
 */
import { mkdirSync, writeFileSync } from "node:fs";
import {
  acumulado,
  acumuladoAte,
  alinharMeses,
  avancoAcumulado,
  calcularPesos,
  cpi,
  cumprimentoPrograma,
  custoEstimadoRealizado,
  diferencaDias,
  documentacaoCompleta,
  documentosLegaisEmDia,
  garantiasEmRisco,
  histograma,
  indicadoresSMS,
  manualAtualizado,
  mesDe,
  prazoTratamentoNC,
  reformasUnidadesRegulares,
  semanasEntre,
  spi,
  statusAtividade,
  taxaRetrabalho,
  tempoMedioResposta,
  usoReservaCorretiva,
  validarDistribuicao,
  validarReprogramacao,
  valorExecutado,
} from "../../lib/calculo/index.ts";
import { CALENDARIO, DATA_STATUS, MES_CORTE } from "./cenario.ts";
import { gerarDemo, IDS, MESES_OBRA, type UsuariosDemo } from "./gerar.ts";
import type { Conjunto, Linha } from "./util.ts";

export interface Item { grupo: string; nome: string; ok: boolean; detalhe: string }
export interface Relatorio { ok: boolean; itens: Item[]; indicadores: Record<string, string> }

const pct = (v: number | null) => (v === null ? "—" : `${(v * 100).toFixed(1)}%`);
const n2 = (v: number | null) => (v === null ? "—" : v.toFixed(3).replace(".", ","));
const ms = (d: unknown) => mesDe(String(d));

export function verificarDemo(c: Conjunto): Relatorio {
  const itens: Item[] = [];
  const conf = (grupo: string, nome: string, ok: boolean, detalhe: string) => itens.push({ grupo, nome, ok, detalhe });
  const T = (t: string) => (c[t] ?? []) as Linha[];
  const iCorte = MESES_OBRA.indexOf(MES_CORTE);

  // ---------- Integridade do conjunto (necessária para a carga) ----------
  const ids = new Map<string, string>();
  let dup = 0;
  let chavesInconsistentes: string[] = [];
  for (const [t, linhas] of Object.entries(c)) {
    const assinatura = linhas.length ? Object.keys(linhas[0]).sort().join(",") : "";
    if (linhas.some((l) => Object.keys(l).sort().join(",") !== assinatura)) chavesInconsistentes.push(t);
    if (["perfis", "vinculos", "ref_16280_anexo_a", "ref_5674_a1", "ref_14037_anexo_a"].includes(t)) continue;
    for (const l of linhas) {
      const id = String(l.id);
      if (ids.has(id)) dup++;
      ids.set(id, t);
    }
  }
  conf("Integridade", "IDs únicos", dup === 0, `${ids.size} registros, ${dup} duplicados`);
  conf("Integridade", "Mesmas colunas em todas as linhas de cada tabela", chavesInconsistentes.length === 0, chavesInconsistentes.join(", ") || "ok");
  conf("Integridade", "Só condomínio fictício (is_demo)", T("condominios").every((x) => x.is_demo === true), T("condominios").map((x) => x.nome).join(", "));

  // ---------- Cronograma: 100% ----------
  const ativs = T("eap_itens").filter((e) => e.tipo === "atividade" && e.obra_id === IDS.OBRA);
  const porAtiv = (t: string) => {
    const m: Record<string, number[]> = {};
    for (const a of ativs) m[String(a.id)] = alinharMeses(Object.fromEntries(T(t).filter((r) => r.atividade_id === a.id).map((r) => [ms(r.mes), Number(r.pct)])), MESES_OBRA);
    return m;
  };
  const previsto = porAtiv("previsto_mensal");
  const reprog = porAtiv("reprogramado_mensal");
  const falhasPrev = ativs.filter((a) => !validarDistribuicao(previsto[String(a.id)]).ok).map((a) => a.nome);
  const falhasRep = ativs.filter((a) => !validarDistribuicao(reprog[String(a.id)]).ok).map((a) => a.nome);
  conf("Cronograma", "Linha de base: previsto de cada atividade soma 100%", falhasPrev.length === 0, falhasPrev.join("; ") || `${ativs.length} atividades`);
  conf("Cronograma", "Reprogramação nº 1 soma 100%", falhasRep.length === 0, falhasRep.join("; ") || `${ativs.length} atividades`);
  const lbi = T("linha_base_itens");
  const somaPesosLB = lbi.reduce((s, x) => s + Number(x.peso), 0);
  conf("Cronograma", "Pesos da linha de base somam 100%", Math.abs(somaPesosLB - 1) < 0.005, `${(somaPesosLB * 100).toFixed(2)}%`);

  // ---------- Realizado vem das medições ----------
  const medPorMes = new Map(T("medicoes").map((m) => [String(m.id), ms(m.competencia)]));
  const realizado: Record<string, number[]> = {};
  for (const a of ativs) {
    const linha = MESES_OBRA.map(() => 0);
    for (const mi of T("medicao_itens").filter((x) => x.atividade_id === a.id)) {
      linha[MESES_OBRA.indexOf(medPorMes.get(String(mi.medicao_id))!)] += (Number(mi.quantidade) / Number(a.quantidade)) * 100;
    }
    realizado[String(a.id)] = linha;
  }
  const fechadosRep = Number(T("reprogramacoes")[0]?.meses_fechados ?? 0);
  const repInvalidas = ativs.filter((a) => !validarReprogramacao(reprog[String(a.id)], realizado[String(a.id)], fechadosRep, 0.02).ok).map((a) => a.nome);
  conf("Cronograma", "Reprogramado = realizado nos meses fechados", repInvalidas.length === 0, repInvalidas.join("; ") || `${fechadosRep} meses fechados`);
  const fechadas = T("medicoes").filter((m) => m.fechado_em);
  const abertas = T("medicoes").filter((m) => !m.fechado_em);
  conf("Medição", "Jun–out fechadas e novembro aberto", fechadas.length === 5 && abertas.length === 1 && ms(abertas[0].competencia) === "2026-11", `${fechadas.length} fechadas, aberta: ${abertas.map((m) => ms(m.competencia)).join(", ")}`);

  // ---------- SPI, CPI, status ----------
  const pesos = calcularPesos(ativs.map((a) => ({ id: String(a.id), valor: Number(a.valor) })), "valor");
  const serie = (fonte: Record<string, number[]>) => ativs.map((a) => ({ id: String(a.id), peso: pesos[String(a.id)], mensal: fonte[String(a.id)] }));
  const prevAc = avancoAcumulado(serie(previsto));
  const realAc = avancoAcumulado(serie(realizado.constructor ? Object.fromEntries(Object.entries(realizado).map(([k, v]) => [k, v.map((x, i) => (i <= iCorte ? x : 0))])) : realizado));
  const vSpi = spi(realAc[iCorte], prevAc[iCorte]);
  conf("Indicadores", "SPI entre 0,80 e 0,90", vSpi !== null && vSpi >= 0.8 && vSpi <= 0.9, `SPI ${n2(vSpi)} (realizado ${realAc[iCorte].toFixed(2)}% ÷ previsto ${prevAc[iCorte].toFixed(2)}% em ${MES_CORTE})`);
  const executado = valorExecutado(ativs.map((a) => ({ valor: Number(a.valor), realizadoAcumulado: acumuladoAte(realizado[String(a.id)], iCorte) })));
  const desembolsado = T("pagamentos").filter((p) => String(p.data) <= DATA_STATUS).reduce((s, p) => s + Number(p.valor), 0);
  const vCpi = cpi(executado, desembolsado);
  conf("Indicadores", "CPI entre 0,90 e 0,97", vCpi !== null && vCpi >= 0.9 && vCpi <= 0.97, `CPI ${n2(vCpi)} (executado R$ ${executado.toFixed(0)} ÷ desembolsado R$ ${desembolsado.toFixed(0)})`);

  const status = Object.fromEntries(ativs.map((a) => [String(a.id), statusAtividade(acumuladoAte(previsto[String(a.id)], iCorte), acumuladoAte(realizado[String(a.id)], iCorte))]));
  const atrasadas = new Set(Object.entries(status).filter(([, s]) => s === "Atrasado").map(([k]) => k));
  const comDesvio = new Set(T("desvios").map((d) => String(d.atividade_id)));
  const iguais = atrasadas.size === comDesvio.size && [...atrasadas].every((x) => comDesvio.has(x));
  const nomeAtiv = (id: string) => String(ativs.find((a) => a.id === id)?.nome ?? id);
  conf("Desvios", "Desvios = atividades atrasadas na data de corte", iguais, `atrasadas: ${[...atrasadas].map(nomeAtiv).join("; ")}`);

  // ---------- Histograma real vem do efetivo; abaixo do previsto em setembro ----------
  const hist = histograma(
    ativs.map((a) => ({ id: String(a.id), inicio: String(a.inicio), termino: String(a.termino), equipe: T("eap_equipe").filter((e) => e.atividade_id === a.id).map((e) => ({ funcao: String(e.funcao), quantidade: Number(e.quantidade) })) })),
    T("efetivo_semanal").map((e) => ({ semana: String(e.semana), funcao: String(e.funcao), quantidade: Number(e.quantidade), hh: Number(e.hh) })),
    "2026-06-01", DATA_STATUS, CALENDARIO,
  );
  const set = hist.filter((h) => ms(h.semana) === "2026-09");
  const prevSet = set.reduce((s, h) => s + h.totalPrevisto, 0);
  const realSet = set.reduce((s, h) => s + h.totalReal, 0);
  conf("Mão de obra", "Histograma real abaixo do previsto em setembro", realSet < prevSet, `setembro: real ${realSet.toFixed(0)} × previsto ${prevSet.toFixed(0)} pessoas-semana`);
  conf("Mão de obra", "Efetivo semanal desde junho", hist.filter((h) => h.totalReal > 0)[0]?.semana <= "2026-06-04", `${T("efetivo_semanal").length} lançamentos em ${new Set(T("efetivo_semanal").map((e) => e.semana)).size} semanas`);
  const chuva = T("clima_diario").filter((d) => d.chuva_impeditiva);
  conf("Clima", "14 dias de chuva impeditiva entre setembro e outubro", chuva.length === 14 && chuva.every((d) => ["2026-09", "2026-10"].includes(ms(d.data))), `${chuva.length} dias`);

  // ---------- Pedidos explícitos ----------
  const c71 = documentacaoCompleta(T("checklist_7_1").map((x) => ({ item: `7.1 ${x.item}`, presente: !!x.presente })));
  conf("Documentos", "Checklist 5674 7.1 com exatamente 2 itens faltantes", c71.faltantes.length === 2, `faltam: ${c71.faltantes.join(", ")}`);
  const docs = documentosLegaisEmDia(T("documentos_legais").map((d) => ({ nome: String(d.documento), aplicavel: !!d.aplicavel, presente: !!d.presente, validade: (d.validade as string) ?? null })), DATA_STATUS);
  conf("Documentos", "Exatamente 1 documento legal vencido (desratização)", docs.vencidos.length === 1 && docs.vencidos[0].includes("desratização"), docs.vencidos.join("; "));
  const aVencer = T("documentos_legais").filter((d) => d.validade && String(d.validade) >= DATA_STATUS && diferencaDias(DATA_STATUS, String(d.validade)) <= 30);
  conf("Documentos", "Exatamente 1 documento vencendo em até 30 dias (reservatórios, 20 dias)", aVencer.length === 1 && diferencaDias(DATA_STATUS, String(aVencer[0].validade)) === 20, aVencer.map((d) => `${d.documento} (${diferencaDias(DATA_STATUS, String(d.validade))} dias)`).join("; "));
  const suspensas = T("reformas_unidade").filter((r) => r.status === "suspensa");
  conf("Reformas das unidades", "1 reforma de unidade suspensa", suspensas.length >= 1, suspensas.map((r) => `${r.unidade}: ${r.descricao}`).join("; "));
  const trab = new Map(T("trabalhadores").map((t) => [String(t.id), t]));
  const bloqueados = T("autorizacoes_acesso").filter((a) => a.status === "ativa" && a.tipo === "trabalhador" && a.obra_id && String(trab.get(String(a.trabalhador_id))?.aso_validade) < DATA_STATUS);
  conf("Liberação e acessos", "1 trabalhador bloqueado por ASO vencido", bloqueados.length >= 1, bloqueados.map((a) => String(trab.get(String(a.trabalhador_id))?.nome)).join("; "));

  // ---------- Pelo menos um alerta por módulo ----------
  const garRisco = garantiasEmRisco(
    T("garantias").map((g) => ({ sistema: String(g.sistema_id), fim: addMeses(String(g.inicio), Number(g.prazo_meses)) })),
    T("plano_ocorrencias").filter((o) => o.tipo === "preventiva" && o.programa_atividade_id).map((o) => ({
      sistema: String(T("programa_atividades").find((p) => p.id === o.programa_atividade_id)?.sistema_id),
      dataPrevista: String(o.data_prevista),
      dataConclusao: (T("execucoes").find((e) => e.ocorrencia_id === o.id)?.data_conclusao as string) ?? null,
    })),
    DATA_STATUS,
  );
  const execPorOc = new Map(T("execucoes").map((e) => [String(e.ocorrencia_id), e]));
  const vencidasPend = T("plano_ocorrencias").filter((o) => o.tipo !== "obra" && String(o.data_prevista) < DATA_STATUS && !execPorOc.has(String(o.id)));
  const atrasoReserv = T("execucoes").find((e) => String(T("plano_ocorrencias").find((o) => o.id === e.ocorrencia_id)?.descricao).startsWith("Limpeza e desinfecção"));
  const diasReserv = atrasoReserv ? diferencaDias(String(T("plano_ocorrencias").find((o) => o.id === atrasoReserv.ocorrencia_id)!.data_prevista), String(atrasoReserv.data_conclusao)) : 0;
  const custoPrev26 = T("plano_ocorrencias").filter((o) => o.tipo !== "obra" && o.tipo !== "corretiva").reduce((s, o) => s + Number(o.custo_previsto), 0);
  const reserva = custoPrev26 * Number(T("planos_anuais").find((p) => p.ano === 2026)?.reserva_corretiva_pct) / 100;
  const corretivas = T("execucoes").filter((e) => T("plano_ocorrencias").find((o) => o.id === e.ocorrencia_id)?.tipo === "corretiva").reduce((s, e) => s + Number(e.custo_real), 0);
  const reservaUso = usoReservaCorretiva(corretivas, reserva);
  const fornAtraso = T("fornecimentos").filter((f) => f.data_entrega && String(f.data_entrega) > String(f.data_prevista));
  const avisosAtivos = T("avisos").filter((a) => a.publicado && String(a.inicio) <= DATA_STATUS && String(a.fim) >= DATA_STATUS);
  const fotosPub = T("fotos").filter((f) => f.publicada);
  const frentesBloq = T("frentes").filter((f) => T("frente_checklist").some((x) => x.frente_id === f.id && !x.ok));
  const asoVencendo = T("trabalhadores").filter((t) => String(t.aso_validade) >= DATA_STATUS && diferencaDias(DATA_STATUS, String(t.aso_validade)) <= 10);

  const alerta = (modulo: string, ok: boolean, detalhe: string) => conf("Alerta por módulo", modulo, ok, detalhe);
  alerta("Edificação e garantias", garRisco.length > 0, `garantia em risco (5674 4.1.2 d): ${garRisco.map((g) => T("sistemas").find((s) => s.id === g.sistema)?.nome).join(", ")}`);
  alerta("Manual de uso", T("manual_encartes").some((e) => e.status === "pendente") && T("manual_versoes").some((v) => v.status === "fora_de_utilizacao"), "encarte pendente da obra em andamento; versão 2009 fora de utilização");
  alerta("Programa de manutenção", vencidasPend.some((o) => String(o.descricao).includes("45°")), "portas corta-fogo vencidas");
  alerta("Plano anual e orçamento", (reservaUso.indice ?? 0) >= 0.7, `reserva corretiva ${pct(reservaUso.indice)} consumida`);
  alerta("Execução e livro de registro", diasReserv === 12 && vencidasPend.length > 0, `limpeza de reservatório ${diasReserv} dias atrasada; ${vencidasPend.length} ocorrências vencidas pendentes`);
  alerta("Inspeções", T("inspecao_achados").some((x) => x.prioridade === "alta"), `${T("inspecao_achados").filter((x) => x.prioridade === "alta").length} achados de prioridade alta`);
  alerta("Solicitações", T("solicitacoes").some((s) => !s.concluida_em), `${T("solicitacoes").filter((s) => !s.concluida_em).length} aberta(s) de ${T("solicitacoes").length}`);
  alerta("Reformas das unidades", suspensas.length > 0 && T("reforma_unidade_itens").some((x) => !x.entregue), "1 suspensa (5.2.4); plano em análise com itens do 5.1 faltando");
  alerta("Documentos legais", docs.vencidos.length > 0, `vencido: ${docs.vencidos.join(", ")}`);
  alerta("Arquivo e dossiê", c71.faltantes.length > 0, `7.1 incompleto (${c71.presentes}/${c71.exigidos})`);
  alerta("Cronograma", atrasadas.size > 0, `${atrasadas.size} atividades atrasadas`);
  alerta("Medição", abertas.length > 0, "medição de novembro aberta");
  alerta("Desvios e premissas", T("desvios").some((d) => d.status === "aberto") && T("premissas").some((p) => !p.data_atendida && String(p.data_necessaria) < DATA_STATUS), "desvios abertos; premissa vencida pendente");
  alerta("Fornecimentos", fornAtraso.some((f) => diferencaDias(String(f.data_prevista), String(f.data_entrega)) === 18), fornAtraso.map((f) => `${f.material} (+${diferencaDias(String(f.data_prevista), String(f.data_entrega))} dias)`).join("; "));
  alerta("Mão de obra e clima", realSet < prevSet && chuva.length > 0, "efetivo abaixo do previsto em setembro; chuva impeditiva");
  alerta("SMS", bloqueados.length > 0 && asoVencendo.length > 0 && T("incidentes").length > 0, `ASO vencido (bloqueado), ASO vencendo em ≤ 10 dias: ${asoVencendo.length}; quase acidente registrado`);
  alerta("Qualidade e recebimento", T("nao_conformidades").some((n) => !n.concluida_em), `${T("nao_conformidades").filter((n) => !n.concluida_em).length} NC aberta`);
  alerta("Liberação e acessos", frentesBloq.length === 1, `frente bloqueada: ${frentesBloq.map((f) => f.nome).join(", ")}`);
  alerta("Contratação", T("propostas").some((p) => (p.conteudo_6_1_1 as Record<string, boolean>).h === false), "proposta sem o item de garantias (5674 6.1.1 h)");
  alerta("Fotos e avisos", avisosAtivos.length === 2 && fotosPub.length === 12, `${fotosPub.length} fotos publicadas; ${T("avisos").length} avisos, ${avisosAtivos.length} ativos`);
  alerta("Encerramento", T("encerramentos").length > 0 && T("nao_conformidades").some((n) => n.obra_id === IDS.OBRA_ELEV && n.retrabalho), "obra concluída com termo, garantia definitiva, encarte e retrabalho registrado");

  // ---------- Quantidades do escopo ----------
  const q = (nome: string, real: number, esperado: number | [number, number]) => conf("Quantidades do escopo", nome, Array.isArray(esperado) ? real >= esperado[0] && real <= esperado[1] : real === esperado, `${real}`);
  q("Sistemas", T("sistemas").length, 14);
  q("Atividades do programa (~30)", T("programa_atividades").length, [28, 32]);
  q("Atividades da obra (~14)", ativs.length, [13, 15]);
  q("Solicitações em 2026", T("solicitacoes").length, 12);
  q("Solicitações de emergência", T("solicitacoes").filter((s) => s.emergencia).length, 2);
  q("Reformas de unidades", T("reformas_unidade").length, 4);
  q("Propostas", T("propostas").length, 3);
  q("Desvios", T("desvios").length, 4);
  q("Premissas (1 pendente)", T("premissas").filter((p) => !p.data_atendida).length, 1);
  q("Fornecimentos", T("fornecimentos").length, 6);
  q("Trabalhadores autorizados na obra", T("autorizacoes_acesso").filter((a) => a.obra_id === IDS.OBRA && a.tipo === "trabalhador").length, 18);
  q("Frentes", T("frentes").length, 4);
  q("NCs da obra em andamento (2 encerradas, 1 aberta)", T("nao_conformidades").filter((n) => n.obra_id === IDS.OBRA).length, 3);
  q("Avisos", T("avisos").length, 5);

  // ---------- 13 indicadores ----------
  const ocorrencias = T("plano_ocorrencias").filter((o) => o.tipo === "preventiva").map((o) => ({ tipo: "preventiva" as const, dataPrevista: String(o.data_prevista), dataConclusao: (execPorOc.get(String(o.id))?.data_conclusao as string) ?? null }));
  const custo = custoEstimadoRealizado(T("execucoes").map((e) => {
    const o = T("plano_ocorrencias").find((x) => x.id === e.ocorrencia_id)!;
    return { servico: String(o.descricao), estimado: Number(o.custo_previsto), realizado: o.tipo === "corretiva" ? 0 : Number(e.custo_real) };
  }));
  const ncs = prazoTratamentoNC(T("nao_conformidades").map((n) => ({ registradaEm: String(n.registrada_em), concluidaEm: (n.concluida_em as string) ?? null })));
  const resp = tempoMedioResposta(T("solicitacoes").map((s) => ({ recebidaEm: String(s.recebida_em).slice(0, 16), primeiraRespostaEm: s.primeira_resposta_em ? String(s.primeira_resposta_em).slice(0, 16) : null, emergencia: !!s.emergencia })));
  // 5674 7.5 b — serviços concluídos em 2026: execuções do programa + atividades da obra concluídas;
  // com retrabalho: os que tiveram NC com retrabalho no ano.
  const ncRetrab2026 = T("nao_conformidades").filter((n) => n.retrabalho && String(n.registrada_em) >= "2026-01-01");
  const servicos = [
    ...T("execucoes").filter((e) => String(e.data_conclusao) >= "2026-01-01").map(() => ({ concluido: true, retrabalho: false })),
    ...ativs.filter((a) => acumuladoAte(realizado[String(a.id)], iCorte) >= 99.99).map(() => ({ concluido: true, retrabalho: false })),
    ...ncRetrab2026.map(() => ({ concluido: true, retrabalho: true })),
  ];
  const retrab = taxaRetrabalho(servicos);
  const reformas = reformasUnidadesRegulares(T("reformas_unidade").map((r) => ({ iniciada: !!r.inicio, planoAprovadoAntesDoInicio: !!r.autorizacao_sindico_em && (!r.inicio || String(r.autorizacao_sindico_em) <= String(r.inicio)), planoRecebidoEm: String(r.plano_recebido_em), parecerEm: (r.parecer_em as string) ?? null })));
  const manual = manualAtualizado(T("obras").filter((o) => o.classificacao === "reforma").map((o) => ({ encerrada: o.situacao === "encerrada", encarteEmitido: T("manual_encartes").some((e) => e.obra_id === o.id && e.status === "emitido") })));
  const sms = indicadoresSMS({
    dataCorte: DATA_STATUS, inicioObra: "2026-06-01", acidentes: T("incidentes").filter((i) => i.tipo === "acidente").map((i) => String(i.data)),
    ddsPrevistos: semanasEntre("2026-06-01", DATA_STATUS).length, ddsRealizados: T("dds").length,
    trabalhadores: T("trabalhadores").filter((t) => T("autorizacoes_acesso").some((a) => a.trabalhador_id === t.id && a.obra_id === IDS.OBRA)).map((t) => ({ asoValidade: String(t.aso_validade), treinamentosValidade: T("treinamentos").filter((x) => x.trabalhador_id === t.id).map((x) => String(x.validade)) })),
  });
  const cumpr = cumprimentoPrograma(ocorrencias, "2026-01-01", DATA_STATUS);
  const indicadores: Record<string, string> = {
    "1. SPI (prazo)": n2(vSpi),
    "2. CPI (custo)": n2(vCpi),
    "3. Custo estimado × realizado (programa)": `${pct(custo.indice)} do estimado`,
    "4. Cumprimento do programa": `${pct(cumpr.indice)} (${cumpr.noPrazo}/${cumpr.vencidas}; ${cumpr.pendentes} pendentes)`,
    "5. Prazo de tratamento de NC": `${ncs.mediaDias?.toFixed(1)} dias (${ncs.abertas} aberta)`,
    "6. Tempo médio de resposta": `${resp.geralHoras?.toFixed(1)} h; emergências ${resp.emergenciaHoras?.toFixed(2)} h`,
    "7. Taxa de retrabalho": pct(retrab.indice),
    "8. Uso da reserva corretiva": pct(reservaUso.indice),
    "9. Documentação completa (7.1)": `${pct(c71.indice)} (${c71.presentes}/${c71.exigidos})`,
    "10. Documentos legais em dia": `${pct(docs.indice)} (${docs.emDia}/${docs.aplicaveis})`,
    "11. Reformas de unidades regulares": `${pct(reformas.indice)}; análise média ${reformas.tempoMedioAnaliseDias?.toFixed(0)} dias`,
    "12. Manual atualizado": `${pct(manual.indice)} (${manual.comEncarte}/${manual.encerradas})`,
    "13. SMS": `${sms.diasSemAcidente} dias sem acidente; DDS ${pct(sms.dds)}; trabalhadores regulares ${sms.trabalhadoresRegulares}/${sms.trabalhadoresTotal}`,
  };
  const todosCalculados = Object.values(indicadores).every((v) => !v.includes("undefined") && !v.startsWith("—"));
  conf("Indicadores", "13 indicadores calculados sobre os dados fictícios", todosCalculados, `${Object.keys(indicadores).length} indicadores`);

  return { ok: itens.every((i) => i.ok), itens, indicadores };
}

function addMeses(d: string, m: number) {
  const [a, mm, dd] = d.split("-").map(Number);
  return new Date(Date.UTC(a, mm - 1 + m, dd)).toISOString().slice(0, 10);
}

export function relatorioMarkdown(r: Relatorio): string {
  const linhas = [`# Relatório de verificação do seed — ${r.ok ? "APROVADO" : "REPROVADO"}`, "", `Data de status: ${DATA_STATUS} · corte (última medição fechada): ${MES_CORTE}`, ""];
  let grupo = "";
  for (const i of r.itens) {
    if (i.grupo !== grupo) { linhas.push("", `## ${i.grupo}`, "", "| | Verificação | Resultado |", "|---|---|---|"); grupo = i.grupo; }
    linhas.push(`| ${i.ok ? "✅" : "❌"} | ${i.nome} | ${i.detalhe.replace(/\|/g, "/")} |`);
  }
  linhas.push("", "## Os 13 indicadores", "", "| Indicador | Valor |", "|---|---|", ...Object.entries(r.indicadores).map(([k, v]) => `| ${k} | ${v} |`));
  return linhas.join("\n") + "\n";
}

/** Usuários fictícios só para a verificação em memória (o seed real usa os ids do Supabase Auth). */
export const USUARIOS_VERIFICACAO: UsuariosDemo = {
  administrador: { id: "00000000-0000-4000-8000-0000000000a1", nome: "Administrador Demo" },
  engenheiro: { id: "00000000-0000-4000-8000-0000000000e1", nome: "Eng. Demo" },
  campo: { id: "00000000-0000-4000-8000-0000000000c1", nome: "Técnico Demo" },
};

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, "/").replace(/^([A-Za-z]):/, "/$1:")}` || process.argv[1]?.endsWith("verificar.ts")) {
  const c = gerarDemo(USUARIOS_VERIFICACAO);
  const r = verificarDemo(c);
  const dir = new URL("./.saida/", import.meta.url);
  mkdirSync(dir, { recursive: true });
  writeFileSync(new URL("demo.json", dir), JSON.stringify(c));
  writeFileSync(new URL("relatorio.md", dir), relatorioMarkdown(r));
  for (const i of r.itens) console.log(`${i.ok ? "OK  " : "FALHA"} [${i.grupo}] ${i.nome} — ${i.detalhe}`);
  console.log("\nIndicadores:");
  for (const [k, v] of Object.entries(r.indicadores)) console.log(`  ${k}: ${v}`);
  console.log(`\n${r.ok ? "VERIFICAÇÃO APROVADA" : "VERIFICAÇÃO REPROVADA"} — ${r.itens.filter((i) => i.ok).length}/${r.itens.length} itens`);
  process.exit(r.ok ? 0 : 1);
}
