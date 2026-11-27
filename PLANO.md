# PLANO — Plataforma Sisteng

Legenda: **[F]** funcional (cria, edita, salva) · **[D]** demonstração (só leitura, seed + /lib/calculo, selo "Demonstração — funcionalidade em desenvolvimento") · [ ] a fazer · [x] feito · [~] parcial

Situação: **Ponto de parada 2 — esquema, seed e /lib/calculo prontos; aguardando aprovação.**
Banco: projeto Supabase na nuvem (sem CLI e sem Docker nesta máquina). Migrações aplicadas pelo SQL Editor a partir de
`supabase/.saida/migracoes_completas.sql` (gerado de `supabase/migrations`); regras de banco testadas com
`supabase/tests/regras_sql_editor.sql` (passou, em transação desfeita no final).

---

## 1. Plano da sessão (ordem de prioridade)

| # | Entrega | Ponto de parada |
|---|---|---|
| 1 | Projeto Next.js + Tailwind + Vitest; CLAUDE.md e PLANO.md | — |
| 2 | Migrações (esquema abaixo), RLS, auditoria, views públicas | — |
| 3 | `/lib/calculo` com testes Vitest (caso fixo do escopo + indicadores + histograma + CPM) | — |
| 4 | Seed determinístico em `/supabase/seed` com verificação que falha | **Parada 2**: testes + relatório do seed |
| 5 | A1 login/perfis → A2 edificação → A3 obra → A4 diretrizes/plano/Anexo B → A5 cronograma → A6 liberação | — |
| 6 | A7 página do morador `/c/[slug]` | **Parada 3**: build, testes, roteiro de teste |
| 7 | Telas B: medição e acompanhamento → painel de indicadores → demais | **Parada 4**: lista de telas + roteiro em 8 passos |

Se o tempo acabar, o que ficou de fora é registrado na seção 4 deste arquivo.

## 2. Estrutura de pastas

```
/app
  /login                         A1
  /(interno)/layout.tsx          menu, faixa "Dados fictícios", seletor de condomínio
  /(interno)/admin/usuarios      A1 (Administrador)
  /(interno)/c/[condId]/
     edificacao, sistemas, garantias, contatos            A2
     obras, obras/nova                                    A3
     obras/[obraId]/{resumo, fluxo, diretrizes, plano,
        comunicado, ficha, cronograma, liberacao, acessos}  A3–A6
     obras/[obraId]/{medicao, acompanhamento, desvios, premissas,
        fornecimentos, mao-de-obra, clima, sms, qualidade,
        fotos-avisos, encerramento, contratacao}          [D]
     manual, programa, plano-anual, execucao, livro, inspecoes,
     solicitacoes, reformas-unidades, documentos, arquivo,
     indicadores                                          [D]
     publicacao (link/QR, publicar conteúdo do morador)   A7
  /c/[slug]                       página pública do morador (sem login)  A7
/components   ui/, gantt/ (SVG próprio), graficos/ (Recharts), formularios/
/lib
  /calculo    avanco, pesos, status, indices (SPI/CPI), reprogramacao, distribuicao,
              calendario, cpm, histograma, semana, indicadores  + __tests__/
  /normas     catálogos citáveis: 16280 4 a–h, 5.1 a–n, Anexo A, Anexo B; 5674 A.1, 7.1; 14037 Tabela 1, Anexo A
  /supabase   client.ts, server.ts, middleware.ts
  /excel      exportação do cronograma (SheetJS)
/supabase
  /migrations 0001_base … 00NN_views_publicas.sql
  /seed       index.ts, gerador (PRNG semente fixa), verificacao.ts, svg/ (fotos ilustrativas)
CLAUDE.md · PLANO.md · README.md (sem senhas) · README.local.md (senhas, fora do git)
```

## 3. Esquema do banco (proposto)

### 3.1 Convenções
- `condominio_id` em **toda** tabela de dados (preenchido por trigger a partir do pai) → RLS simples e uniforme.
- **Colunas de registro (R)** — 5674 7.3 a–d; 16280 7.2 a–c: `codigo` (7.3 a / 16280 7.2 a — identificação legível, ex. `OBR-2026-002`), `data_registro` (16280 7.2 a), `responsavel_id` + `funcao_responsavel` (7.3 b — "funções dos responsáveis pela coleta"), `forma_arquivamento` (7.3 c / 16280 7.2 b: digital | físico | digital+físico), `prazo_guarda` (7.3 d; padrão "vida útil da edificação" — decisão pendente do escopo), `fechado_em`, `criado_por/em`, `alterado_por/em`.
- **Registro fechado** (`fechado_em` preenchido): trigger bloqueia UPDATE/DELETE; só a função `retificar(tabela, id, alteracoes, motivo)` altera, gravando a versão anterior em `retificacoes`.
- **`auditoria`** (todas as tabelas, por trigger): tabela, registro, ação (criar | alterar | excluir | aprovar | retificar | reabrir), usuário, data/hora, antes/depois (jsonb), motivo — escopo "Perfis" e 5674 7.3.
- **`aprovacoes`** genérica: entidade, id, tipo, aprovado_por, aprovado_em, parecer — usada por linha de base, reprogramação, etapas do Anexo B, programa, plano anual, reabertura de medição.
- Valores do 100%: triggers de restrição **adiados** (validados no COMMIT), para permitir salvar a distribuição inteira numa transação.

### 3.2 Acesso e condomínio (A1, A2)
| Tabela | Campos principais | Base |
|---|---|---|
| `perfis` | usuario_id → auth.users, nome, papel (administrador \| engenheiro \| campo), ativo | Escopo "Perfis de acesso" |
| `vinculos` | usuario_id, condominio_id | Escopo "Perfis" (vê só o vinculado) |
| `condominios` | nome, slug, token_publico, link_ativo, cidade/UF, tipologia, uso, nº torres, pavimentos, unidades, ano_entrega, entorno, áreas comuns, horário permitido de obras, reserva_corretiva_pct (10), tolerancia_atencao_pp (5), dia_fechamento (5), is_demo | 5674 4.1.1; 14037 5.3; 16280 5.1 c |
| `gestoes` | síndico, conselho (nomes), início, fim | Escopo A1 |
| `locais` | parent_id, tipo (torre, pavimento, fachada, área comum), nome | 5674 4.1.1; filtros do morador |
| `sistemas` / `componentes` | nome, categoria (subdivisões do cap. 5 da Tabela 1 da 14037 / sistemas da Tabela A.1 da 5674), descrição, sistema construtivo, cargas máximas (elétrica e estrutural), especificações de acabamento | 5674 4.1.1 c; 14037 3.7, 5.3 a–g |
| `garantias` | sistema_id, componente, prazo (meses), início, fim, **condições de perda** (obrigatório), contrato preexistente, assistência técnica, fornecedor_id, termo (arquivo) | 14037 5.2.1, 5.2.1.1, 5.2.2, 5.2.3; NBR 17170; 5674 4.1.2 d |
| `contatos` | tipo (fornecedor \| projetista \| utilidade pública/concessionária \| contratada \| emergência), nome, especialidade, sistemas, telefone, e-mail, publicar_morador | 14037 5.4.1, 5.4.2, 5.4.3 |

### 3.3 Obra, classificação e fluxo (A3, A4)
| Tabela | Campos principais | Base |
|---|---|---|
| `ref_16280_anexo_a` (catálogo global) | sistema, atividade, executor exigido (capacitada \| especializada) — texto da Tabela A.1 | 16280 Anexo A |
| `obras` (R) | título, classificação (manutenção rotineira \| preventiva \| corretiva \| reforma), origem (inspeção \| solicitação \| programa \| outra) + origem_id, executor_exigido + sugestão e justificativa, contratada_id, ART (nº, profissional), resp. técnico, datas previstas, dia_fechamento, critério de peso (igual \| valor \| manual), valor do contrato, **etapa** (escopo → requisitos → plano → liberação → execução e encerramento → documentação → concluída), **situação** (planejada \| em andamento \| suspensa \| encerrada) | 16280 3.5, Anexo A, Anexo B, 5.2.4; 5674 4.1.3, 4.1.5 |
| `obra_sistemas` | obra, sistema, item do Anexo A escolhido | 16280 Anexo A |
| `obra_locais` | obra, local | Escopo B1 |
| `obra_diretrizes` | obra, item a–h, atendido, evidência, observação | 16280 4 a–h |
| `planos_reforma` (R) | obra, versão, profissional habilitado, ART, status (rascunho \| completo \| comunicado) | 16280 5.1 |
| `plano_reforma_itens` | plano, item a–n, conteúdo, dados estruturados (ex.: f → dB máx.; g → materiais; m → local de armazenamento), completo | 16280 5.1 a–n |
| `comunicados_formais` (R) | obra ou reforma de unidade, plano, tipo (plano \| retomada após alteração de escopo), destinatário, enviado_em, meio, **ciência_em**, ciência_por | 16280 5.1, 5.2.4 |
| `fichas_manutencao` (R) | obra, escopo, sistema, riscos, isolamento, executor | Escopo B2 (ficha simplificada); 5674 6.2 |
| `alteracoes_escopo` (R) | obra ou reforma de unidade, descrição, constatada_em, nova análise, retomada (aprovação + comunicado) | 16280 5.2.4 |

**Bloqueios do Anexo B (função `avancar_etapa(obra, parecer)` + trigger que impede alterar `etapa` direto):**
- exige registro em `aprovacoes` (engenheiro ou administrador) a cada passagem;
- requisitos → plano: diretrizes a–h todas atendidas (reforma) ou ficha preenchida (manutenção);
- plano → liberação: 14 itens completos **e** comunicado com ciência do síndico (reforma); ficha aprovada (manutenção);
- liberação → execução: ao menos uma frente liberada;
- obra "suspensa" não avança e não tem acessos efetivos.

### 3.4 Cronograma (A5)
| Tabela | Campos principais | Base |
|---|---|---|
| `calendarios` / `feriados` | dias úteis da semana, horário do condomínio; data, descrição | Escopo B4 |
| `cronogramas` | obra, calendário, data base | Escopo B4; 16280 5.1 i |
| `eap_itens` | parent_id, código automático (1.2.3), ordem, tipo (grupo \| atividade), nome, quantidade, unidade, local, responsável, **executor** (equipe local \| capacitada \| especializada), início, fim, duração (dias úteis), produtividade, peso manual, valor (R$), **ruído** (sim/não, dB, horário) | Escopo B4; 5674 4.1.5; 16280 5.1 f |
| `eap_equipe` | atividade, função, quantidade | Histograma previsto (escopo) |
| `dependencias` | predecessora, sucessora, tipo (TI, II, TT, IT), defasagem (dias úteis) | CPM (escopo) |
| `linhas_base` (R) | cronograma, número, aprovada (via `aprovacoes`, só administrador), congelada | Escopo "Linha de base" |
| `linha_base_itens` | atividade, início, fim, peso, valor | idem |
| `previsto_mensal` | linha de base, atividade, mês, % — **soma 100% por atividade** | Escopo "Três linhas" |
| `reprogramacoes` (R) | número, data, motivo, aprovação (administrador) | Escopo "Controle de mudanças" |
| `reprogramado_mensal` | reprogramação, atividade, mês, % — meses fechados = realizado; soma 100% senão bloqueia | idem |

O recálculo de datas e o caminho crítico rodam em `/lib/calculo/cpm.ts` (servidor) e gravam as datas; o Gantt lê o resultado. Exportação Excel por SheetJS.

### 3.5 Liberação e acessos (A6)
| Tabela | Campos principais | Base |
|---|---|---|
| `frentes` | obra, nome, local | Escopo B5 |
| `frente_checklist` | frente, item, ok, evidência, verificado_por/em. Itens fixos: (1) condições de realização segura — 5674 6.2.1 a; (2) proteção dos usuários — 5674 6.2.1 b; 16280 4 c; (3) delimitação e sinalização de advertência — 5674 6.2.1 c; (4) sistemas de segurança funcionando ou alternativos — 5674 6.2.2; 16280 5.2.1; (5) saídas de emergência livres ou rota alternativa já implantada (NBR 9077) — 5674 6.2.3; 16280 5.2.2; (6) aviso aos usuários publicado — 16280 6.1.1 e | ver itens |
| `trabalhadores` | empresa (contato), nome, função, **validade do ASO** (sem CPF — LGPD) | 16280 5.1 j |
| `treinamentos` | trabalhador, NR (18, 35, 10, 6), validade | Escopo SMS |
| `autorizacoes_acesso` (R) | obra ou reforma de unidade, tipo (trabalhador \| insumo), trabalhador ou descrição do insumo, dias da semana, hora início/fim, validade, status (ativa \| cancelada), motivo | 16280 5.1 c, j; 6.1.1 d; 6.1.3 b |

**"Liberada" e "autorização efetiva" não são campos editáveis — são views calculadas:**
- `v_frentes_status`: liberada ⇔ todos os itens ok **e** obra não suspensa **e** etapa ≥ liberação.
- `v_autorizacoes_efetivas`: efetiva ⇔ status ativa **e** dentro da validade **e** (insumo **ou** ASO ≥ hoje) **e** obra/reforma não suspensa. Trigger também recusa criar autorização com ASO vencido ou antes do plano completo com ciência (6.1.1 d).

### 3.6 Página do morador (A7)
| Tabela | Campos principais | Base |
|---|---|---|
| `avisos` | tipo (ruído, falta de água, elevador parado, área interditada, preventiva, geral), título, texto, início/fim, horário, local, sistema, obra, publicado | 16280 6.1.1 e, 5.1 f; 5674 5.1 l |
| `fotos` (R) | obra, atividade, local, data, fase (antes \| durante \| depois), legenda, arquivo, publicada | 16280 1 f |
| `orientacoes_morador` | seção (emergência: gás, água, elétrica, incêndio, elevador, rotas de fuga; antes de reformar), texto, ordem, capítulo do manual de origem | 14037 5.7.2.1–5.7.2.3, 4.1; 16280 5.2, 6.2; 5674 8.6 i, j |
| `publicacoes_obra` | obra, data de corte, avanço geral, etapas (avanço %, status), curva S (% acumulado), cronograma por etapa, semana atual/próxima — **gerada pelo engenheiro ao "Publicar"**, calculada por `/lib/calculo` | Escopo "Página do morador"; perfil Engenheiro "publica conteúdo" |

**Views públicas (schema `publico`, única coisa que o papel `anon` pode ler):** `v_condominio` (nome, cidade), `v_obras`, `v_publicacao`, `v_avisos`, `v_fotos`, `v_manutencao_numeros` (contagens), `v_documentos_disponiveis` (só nomes), `v_orientacoes`, `v_contatos_emergencia`. Todas filtram `link_ativo` + `publicado`. Nenhuma tem valor, medição, pagamento, orçamento, desvio, NC, solicitação, reforma de unidade ou nome de trabalhador. Trocar o link = gerar novo `slug`/token.

### 3.7 Tabelas que alimentam as telas de demonstração (B) — criadas hoje para o seed ser coerente
| Grupo | Tabelas | Base |
|---|---|---|
| Medição | `medicoes` (competência, fechamento, aberta/fechada, reaberta por), `medicao_itens` (qtd do mês, preços material/equipamento/MO), `bdi`, `pagamentos` (parcela \| faturamento direto) | Escopo B6; 5674 6.2 |
| Desvios e escopo | `desvios` (atividade, causa, dias, justificativa, plano de recuperação), `premissas` | Escopo B8 |
| Suprimentos | `fornecimentos`, `fornecimento_atividades` | Escopo B9; 16280 5.1 m |
| Mão de obra e clima | `efetivo_semanal` (semana qui–qua, empresa, função, qtd, HH), `clima_diario` (chuva impeditiva) | Escopo B10 |
| SMS | `sms_checklists` (NR), `dds`, `epi_entregas`, `incidentes`, `residuos` (16280 5.1 g, l) | Escopo B11 |
| Qualidade | `checklists_servico`, `recebimentos_etapa`, `nao_conformidades` (responsável, prazo, evidência, baixa, retrabalho) | 16280 5.2.3; 5674 4.1.6 b |
| Encerramento | `encerramentos` (termo de encerramento, garantia definitivo, ART, encarte) | 16280 6.1.3, 3.6; 5674 5.3 |
| Contratação | `propostas` (+ checklist do conteúdo mínimo a–i; o item h é "garantias e exclusões"), `mapa_cotacao` (critérios a–f) | 5674 6.1.1 a–i, 6.1.2 a–f |
| Manual | `manual_versoes` (vigente \| fora de utilização), `manual_capitulos` (7 capítulos + subdivisões da Tabela 1), `manual_encartes` (itens revisados) | 14037 4.2, Tabela 1, 5.7.6 a–d |
| Programa | `ref_5674_a1` (biblioteca com as ~50 linhas da Tabela A.1), `programa_versoes`, `programa_atividades` (sistema, elemento, atividade, periodicidade, tipo, executor(es), documentação e comprovação, modo de verificação, custo) | 5674 4.3.1, 4.3.3 a–g, Anexo A |
| Plano anual | `planos_anuais` (ano, reserva corretiva %, contingência, ata), `plano_ocorrencias` | 5674 5.1 a–l, 5.2 |
| Execução | `execucoes` (itens com status, hora início/fim, data, próxima verificação, responsável pelo serviço, empresa, responsável pelo condomínio, corretivas decorrentes) → view `v_livro_registro` (sistema, atividade, data, responsável, prazo, custos) | 5674 Anexo B (B.1, B.2), Anexo C (C.1 a C.4) |
| Inspeções | `inspecoes` (roteiro, laudo do profissional habilitado), `inspecao_achados` (degradação, perda de desempenho, ação recomendada, prioridade, prognóstico, foto) | 5674 4.2.2 a–c, 4.2.3 a–d; 14037 5.6.3 |
| Solicitações | `solicitacoes` (só unidade, sem nome; canal, urgência, emergência, recebida/1ª resposta/conclusão) | 5674 4.2.2 c, 4.1.6 c |
| Reformas de unidades | `reformas_unidade` (status, afeta estrutura/vedação/sistemas, parecer Sisteng, autorização do síndico), `reforma_unidade_itens` (5.1 a–n entregue) | 16280 5.2, 6.1, 6.2 |
| Documentos e arquivo | `ref_14037_anexo_a` (≈58 documentos: fornecimento inicial, renovação, periodicidade; periodicidade numérica em meses ou "verificar legislação" configurável), `documentos_legais`, `ref_5674_b1` (lista de registros), `arquivo_registros` (fase da Figura 1: manual → programa → contratação → execução → arquivo), `checklist_7_1` (11 itens a–k), `dossies` + `dossie_itens` (protocolo item a item) | 14037 5.7.4.1, 5.7.4.5 a–c, Anexo A; 5674 7.1 a–k, 7.2 Figura 1, 7.4, Anexo B; 16280 7.1 |

### 3.8 RLS por perfil
| Ação | Administrador | Engenheiro | Campo | Morador (anon) |
|---|---|---|---|---|
| Ler | todos os condomínios | só vinculados | só vinculados | só views `publico.*` |
| Condomínios, usuários, modelos | sim | não | não | — |
| Edificação, obra, plano, cronograma, liberação, acessos, medição, programa | sim | sim | **não** | — |
| Clima, efetivo, fotos, SMS, solicitações, execução de checklist do programa | sim | sim | sim | — |
| Aprovar linha de base, reprogramação, programa, plano anual; reabrir mês | sim | não | não | — |
| Aprovar passagem de etapa (Anexo B) | sim | sim | não | — |
| Excluir | só rascunho não fechado | só rascunho não fechado | não | — |

Storage: bucket privado `arquivos`; política de leitura anônima só para objetos ligados a `fotos.publicada = true`.

### 3.9 Restaurar demonstração
O seed grava os dados e uma cópia no schema `demo_snapshot`. O botão chama `restaurar_demo()` (SECURITY DEFINER, só administrador, só se o condomínio é `is_demo`), que recarrega do snapshot. Assim a chave de serviço fica só no seed.

---

## 4. Checklist das etapas

### Etapa 0 — Base
- [~] Projeto, CLAUDE.md, PLANO.md (README pendente)
- [x] Migrações (10), RLS, auditoria, retificação, views públicas — aplicadas no Supabase; regras críticas testadas
- [x] `/lib/calculo` + testes (61 testes: caso fixo do escopo, calendário, CPM, histograma, medição, 13 indicadores)
- [x] Seed determinístico + verificação (55/55 itens; teste Vitest garante que continua aprovado)
- [ ] Carga do seed no Supabase (`npm run seed`) — aguardando `.env.local`

### Etapa 1 — Núcleo [F] + todas as telas [D]
- [ ] A1 Login e perfis [F]
- [ ] A2 Edificação, sistemas, garantias, contatos [F]
- [ ] A3 Cadastro e classificação da obra [F]
- [ ] A4 Diretrizes, plano de reforma, comunicado, ficha, etapas do Anexo B [F]
- [ ] A5 Cronograma completo + Excel [F]
- [ ] A6 Liberação e autorizações de acesso [F]
- [ ] A7 Página do morador [F]
- [ ] Telas B (lista na seção 3.7) [D]
- [ ] Painel com 13 indicadores [D]

### Etapas 2, 3 e 4 — tornar funcionais as telas [D] (fora de hoje)
### Fase 2 — área do síndico, perfil contratada, formulários na página do morador, notificações (fora de hoje)

## 5. Ficou de fora / pendências
- Anexo A da NBR 14037: catálogo com 40 documentos (os aplicáveis a condomínio residencial, alguns agrupados), não os ~58 da tabela.
- Validação local das migrações (`supabase/tests/validar_migracoes.sh`) exige Docker, que não subiu nesta máquina; a validação foi feita no Supabase.
- Dependências não aprovadas: CLI do Supabase, `tsx` e `qrcode`. Seed roda com o TypeScript nativo do Node; QR Code terá gerador próprio (A7).
- Data de corte do status, SPI e CPI = última medição fechada (out/2026); data de status 25/11/2026 vale para documentos, ASO e avisos.
