# CLAUDE.md — Plataforma Sisteng

Plataforma web da SISTENG (gestão de obras e manutenção em condomínios, Vitória/ES): manutenção (NBR 5674:2024), reformas (NBR 16280:2024) e manual de uso com documentação (NBR 14037:2011), com página pública só leitura para moradores.

## Fontes da verdade (nesta pasta)
- `Escopo — Plataforma de Planejamento e Acompanhamento de Obras Sisteng.md` (= "escopo.md") — escopo aprovado.
- `NBR_5674-2024_Manutencao_de_edificacoes.md`, `NBR_14037-2011_Manual_de_uso_operacao_e_manutencao.md`.
- NBR 16280:2024 e NBR 17170 (garantias): `../Sisteng/NORMA - NBR16280-2024 - Reforma em Edificações.md` e `../Sisteng/NORMA - NBR17170 ….md`.
- PLANO.md — checklist das etapas, esquema aprovado e o que ficou de fora.

## Regras de trabalho
- Toda tabela, campo e tela cita o item de norma ou do escopo (ex.: `5674 4.3.3`, `16280 5.2.4`, `14037 5.7.6`) em comentários do SQL e nas ajudas das telas.
- Não reabrir as decisões fixas abaixo. Perguntar antes de: dependência fora da stack, alterar esquema aprovado, apagar arquivos, deploy, push.
- Nenhum dado de cliente real. Demo = "Residencial Jardim das Gaivotas" (fictício), data de status 25/11/2026.
- Nunca escrever valores de chaves em código ou commits. Senhas de teste só em `README.local.md` (fora do git).
- Mesmo erro após 2 tentativas: parar e relatar.

## Decisões fixas
- Sisteng = gestora da manutenção (5674 8.5/8.6), profissional habilitado do plano de reforma (16280 5.1), responsável técnico pela atualização do manual (14037 5.7.6 c).
- Toda obra é manutenção (rotineira | preventiva | corretiva — 5674 4.1.3) ou reforma (16280 3.5). Reforma segue o Anexo B da 16280: escopo → requisitos → plano → liberação → execução e encerramento → documentação, com aprovação registrada em cada passagem.
- Cronograma nasce na plataforma; Excel só exporta.
- Página do morador `/c/[slug]`: sem login, só leitura, lê apenas views do schema `publico`. Nunca mostra valores, medição, pagamentos, orçamento, desvios, NCs, solicitações, reformas de outras unidades, nomes de trabalhadores.
- "Frente liberada" e "autorização de acesso efetiva" são calculadas (views), nunca campos editáveis.
- Interface pt-BR, mobile-first. Cores: laranja #F47A20, azul #1B5FC1, preto #000000, dourado #C89B3C, branco.

## Stack
Next.js (App Router, TypeScript) · Tailwind CSS · Supabase (Postgres, Auth, Storage, RLS) · Recharts · SheetJS/xlsx · date-fns · Vitest · Gantt em SVG próprio.

Variáveis: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (só no seed), `NEXT_PUBLIC_MODO_DEMO`.

## Mapa normas → módulos
| Módulo | Itens |
|---|---|
| Edificação, sistemas, garantias, contatos | 5674 4.1.1, 4.1.2 d; 14037 5.2, 5.3, 5.4 |
| Classificação e executor | 16280 3.5, Anexo A; 5674 4.1.3, 4.1.5, 3.2–3.4 |
| Diretrizes e plano de reforma | 16280 4 a–h, 5.1 a–n; comunicado 5.1; ficha de manutenção 5674 6.2 |
| Fluxo da obra | 16280 Anexo B |
| Cronograma | 16280 5.1 f, i; 5674 6.2.4; escopo B4 |
| Liberação e acessos | 5674 6.2.1–6.2.3; 16280 5.2.1, 5.2.2, 5.1 c, j, 6.1.1 d, e |
| Alteração de escopo / suspensão | 16280 5.2.4 |
| Medição e acompanhamento | 5674 6.2.4, 6.2.6, 7.5 a |
| Qualidade e recebimento | 16280 5.2.3; 5674 4.1.6 b, 7.5 b |
| Encerramento | 16280 6.1.3, 3.6, 5.3; 5674 6.2.5; 14037 5.7.6 |
| Contratação | 5674 6.1.1 a–i, 6.1.2 a–f |
| Manual digital | 14037 4.1, 4.2 Tabela 1, 5.7.6 a–d |
| Programa | 5674 4.3, Anexo A (Tabela A.1) |
| Plano anual e orçamento | 5674 5.1 a–l, 5.2 |
| Execução e livro de registro | 5674 Anexos B e C |
| Inspeções | 5674 4.2; 14037 5.6.3 |
| Solicitações | 5674 4.2.2 c, 4.1.6 c |
| Reformas das unidades | 16280 5.2, 6.1, 6.2 |
| Documentos legais e arquivo | 14037 5.7.4, Anexo A; 5674 7.1–7.4; 16280 7 |
| Indicadores | 5674 4.1.6, 7.5 |
| Página do morador | 16280 6.1.1 e, 5.1 f; 5674 5.1 l, 8.6 i, j; 14037 4.1, 5.7.2 |
| Registros e auditoria | 5674 7.3; 16280 7.2 |

## Regras de cálculo (`/lib/calculo`, funções puras)
- Três linhas por atividade e mês: **previsto** (linha de base, soma 100%, congelado na aprovação); **realizado** = qtd medida no mês ÷ qtd total; **reprogramado** = meses fechados iguais ao realizado + meses futuros redistribuídos; só salva se fechar 100%.
- Avanço_mês = Σ pᵢ × %ᵢ,mês, Σ pᵢ = 1. Peso: igual (1/n), por valor (preçoᵢ/total) ou manual (soma 100%).
- Status na data de corte: Conforme (realizado acum ≥ previsto acum); Atenção (até 5 p.p. abaixo, ajustável); Atrasado (abaixo da tolerância → abre desvio).
- SPI = físico realizado acum ÷ físico previsto acum. CPI = valor executado acum a preço de contrato ÷ valor desembolsado.
- Fechamento de medição no dia cadastrado (padrão 05); mês fechado só reabre pelo administrador. Clima, efetivo e status semanal: semana de quinta a quarta.
- Histograma: previsto = equipe por função × dias úteis da atividade na semana; real = efetivo semanal lançado; HH.
- Indicadores (13): SPI; CPI; custo estimado × realizado; cumprimento do programa; prazo de tratamento de NC; tempo médio de resposta (emergências à parte); retrabalho; uso da reserva corretiva; documentação completa (7.1); documentos legais em dia; reformas de unidades regulares + tempo médio de análise; manual atualizado; SMS.
- Caso fixo de teste (tolerância 0,01): ver escopo, seção "Caso de teste dos cálculos".

## Comandos
- `npm test` — Vitest (/lib/calculo + verificação do seed).
- `npm run typecheck` — TypeScript.
- `npm run seed:verificar` — gera o conjunto fictício em memória e o relatório `supabase/seed/.saida/relatorio.md` (sem banco).
- `npm run seed` — carrega a demonstração no Supabase (lê `.env.local`; exige `NEXT_PUBLIC_MODO_DEMO=true`; grava senhas em `README.local.md`).
- Migrações: sem CLI do Supabase. Gere `supabase/.saida/migracoes_completas.sql` (concatenação em transação) e cole no SQL Editor.
  Regras de banco: `supabase/tests/regras_sql_editor.sql` (roda em transação e desfaz).
- `npm run dev` / `npm run build` — Next.js.

## Notas de implementação
- Datas como 'AAAA-MM-DD' em UTC; meses 'AAAA-MM'. "Hoje" do condomínio = `app.hoje(condominio_id)` (data de status na demo).
- Imports relativos com extensão `.ts` (o seed roda com `node --experimental-strip-types`). Sem `enum`/namespaces em TS.
- Etapa da obra só muda por `avancar_etapa()`; situação só por avançar/suspender/retomar. Registros fechados só por `retificar()`.
