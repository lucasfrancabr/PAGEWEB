# Escopo — Plataforma de Planejamento e Acompanhamento de Obras Sisteng

Nov 25, 2026 · @Lucas de França

## Objetivo e contexto

A plataforma é o ambiente em que a Sisteng gerencia, para cada condomínio, três coisas que as normas tratam juntas: a manutenção (ABNT NBR 5674:2024), as reformas (ABNT NBR 16280:2024) e o manual de uso, operação e manutenção com a documentação do prédio (ABNT NBR 14037:2011). Os moradores acompanham por uma página pública só de leitura.

As três normas se encaixam num ciclo único:

- **O manual (NBR 14037)** descreve o prédio e traz o modelo do programa de manutenção e a lista de documentos legais.
- **O programa (NBR 5674)** organiza inspeções, preventivas e corretivas.
- **Uma reforma (NBR 16280)** altera a edificação e obriga a atualizar o manual e o programa.

A Sisteng ocupa três papéis previstos nas normas:

- **Empresa responsável pela gestão da manutenção** (NBR 5674, itens 8.5 e 8.6).
- **Profissional habilitado** que elabora o plano de reforma das áreas comuns e supervisiona a obra (NBR 16280, 5.1).
- **Responsável técnico** pela atualização do manual (NBR 14037, 5.7.6 c).

Na prática:

- **Toda obra é classificada.** Pode ser manutenção (rotineira, preventiva ou corretiva) ou reforma, que altera as condições da edificação (NBR 16280, 3.5). A reforma segue o fluxo de gestão da NBR 16280.
- **O cronograma é criado na plataforma**, e o Excel serve só para exportar.
- **A primeira versão roda na obra-piloto** de dezembro de 2026.
- **A demonstração usa um condomínio fictício** com dados que exercitam todas as funções.

## Base normativa

Cada requisito das três normas tem uma função correspondente; o código cita o item em comentários e nas ajudas das telas. As edições de 2024 da NBR 5674 e da NBR 16280 equivalem às anteriores mais a Emenda 1 (23/01/2024), que ligou as garantias à NBR 17170.

**NBR 5674:2024 — Manutenção de edificações**

| Item | Exigência | Função |
| --- | --- | --- |
| 4.1.1 | Considerar tipologia, uso, tamanho e entorno | Cadastro da edificação e dos sistemas |
| 4.1.2 d | Garantias vinculadas à execução do programa | Alerta de garantia em risco quando uma preventiva atrasa |
| 4.1.3 e 4.1.5 | Tipos de manutenção; quem executa | Tipo e executor obrigatórios em atividades e serviços |
| 4.1.6 e 7.5 | Indicadores de eficiência | Painel de indicadores |
| 4.2 | Inspeções com roteiro e relatório | Módulo de inspeções |
| 4.2.2 c | Solicitações dos usuários | Módulo de solicitações |
| 4.3 e Anexo A | Programa com periodicidade, responsável, comprovação, custo | Programa de manutenção com biblioteca da Tabela A.1 |
| 5.1 e 5.2 | Planejamento anual físico x financeiro; orçamento com reserva corretiva e ata | Plano anual e previsão orçamentária |
| 6.1 | Conteúdo das propostas e avaliação | Contratação e mapa de cotação |
| 6.2 | Segurança, proteção dos usuários, saídas livres, cronograma físico-financeiro, controle | Liberação de frente, cronograma, medição, qualidade |
| 7.1 a 7.4 | Documentação, fluxo, registros, arquivo, entrega ao sucessor | Arquivo, registros e dossiê de transferência |
| Anexos B e C | Lista de registros, livro de registro, listas de verificação | Livro de registro digital e checklists |

**NBR 16280:2024 — Reforma em edificações**

| Item | Exigência | Função |
| --- | --- | --- |
| 3.5 | Reforma é diferente de manutenção | Classificação obrigatória de cada obra |
| 4 a) a h) | Plano formal de diretrizes | Checklist de diretrizes da reforma |
| 5.1 a) a n) | Plano de reforma por profissional habilitado, comunicado formalmente ao responsável legal antes do início | Plano de reforma com os 14 itens e registro da ciência do síndico |
| 5.1 c, j e 6.1.1 d | Autorizar circulação de insumos e trabalhadores só após atender o plano | Cadastro de trabalhadores e autorizações de acesso, com horários |
| 5.1 f, g, l, m | Ruído previsto, materiais tóxicos ou inflamáveis, descarte de resíduos, armazenamento | Campos no plano; ruído aparece no calendário do morador |
| 5.2 e 6.2 | Reformas em áreas privativas comunicadas e documentadas antes do início | Módulo de reformas das unidades |
| 5.2.1 e 5.2.2 | Sistemas de segurança funcionando; saídas de emergência livres | Checklist de liberação de frente |
| 5.2.3 | Controle de terminalidade e recebimento das etapas | Recebimento de etapa com checklist |
| 5.2.4 | Alteração de escopo suspende a obra até nova análise e comunicado | Status "Suspensa" com bloqueio de acesso e fluxo de retomada |
| 5.3 | Reformas de áreas comuns alinhadas ao plano de manutenção | Encerramento atualiza o programa de manutenção |
| 6.1.1 e | Comunicar os demais usuários | Avisos na página do morador |
| 6.1.3 | Termo de encerramento, cancelar autorizações, arquivar, atualizar o manual | Encerramento da obra |
| 3.6 | Termo de garantia inicial e definitivo | Termos de garantia no início e no fim da obra |
| Anexo A | Empresa capacitada ou especializada por sistema e atividade | Exigência de executor sugerida automaticamente |
| Anexo B | Fluxo: escopo → requisitos → plano → liberação → execução e encerramento → documentação | Etapas da obra com aprovação em cada passagem |
| 7.1 e 7.2 | Arquivo e registros da reforma | Arquivo da obra com identificação e data |

**NBR 14037:2011 — Manual de uso, operação e manutenção**

| Item | Exigência | Função |
| --- | --- | --- |
| 4.2 e Tabela 1 | Estrutura em 7 capítulos (apresentação, garantias, memorial, fornecedores, operação e uso, manutenção, informações complementares) | Manual digital das áreas comuns nessa estrutura |
| 4.1 | Linguagem simples, didática, com ilustrações | Orientações da página do morador |
| 5.2 | Prazos de garantia e condições de perda | Cadastro de garantias com condições de perda |
| 5.4 | Fornecedores, projetistas e concessionárias | Cadastro de contatos |
| 5.6 | Programa, registros e inspeções | Ligação com os módulos da NBR 5674 |
| 5.7.2 | Emergências, rotas de fuga, modificações e limitações | Orientações de emergência e "antes de reformar" na página do morador |
| 5.7.4 e Anexo A | Documentos técnicos e legais com responsável e periodicidade de renovação | Quadro de documentos legais com alerta de vencimento |
| 5.7.4.5 a | Entrega do arquivo ao sucessor por protocolo item a item | Protocolo no dossiê de transferência |
| 5.7.6 | Atualização obrigatória após modificações; versões antigas marcadas como fora de uso e guardadas | Versionamento do manual por encartes |

## Planejamento e controle de obras

Além das normas, a plataforma cobre as práticas de planejamento e controle que o mercado exige de um setor de planejamento de obras. Histograma de mão de obra, CPI e SMS são requisitos explícitos do MVP.

| Prática de mercado | Como a plataforma atende | Módulo |
| --- | --- | --- |
| EAP/WBS e caminho crítico (CPM) | EAP em níveis, dependências com folga, recálculo das datas e caminho crítico destacado no Gantt | Cronograma |
| Linha de base e controle de mudanças (PMBOK) | Linha de base congelada; reprogramações numeradas, com motivo e histórico | Cronograma |
| Curva S física e financeira | Previsto, realizado e reprogramado acumulados; financeiro previsto x medido x desembolsado | Acompanhamento |
| **Histograma de recursos e mão de obra** | Equipe prevista por função em cada atividade gera o histograma previsto; o efetivo semanal lançado gera o real; gráfico semanal previsto x real e HH | Mão de obra |
| Produtividade | Duração calculada por produtividade; produtividade real por serviço alimenta os modelos de cronograma | Cronograma, Mão de obra |
| **SPI e CPI (KPIs de prazo e custo)** | SPI = realizado ÷ previsto; CPI = valor executado ÷ valor desembolsado (o "termômetro" da planilha atual); ambos só na área Sisteng | Acompanhamento, Indicadores |
| Desvios e planos de recuperação | Atividade atrasada abre desvio com causa, dias de impacto, justificativa e plano de recuperação; Pareto das causas (ferramenta Six Sigma) | Desvios |
| Restrições e suprimentos | Premissas que dependem do condomínio; fornecimentos com previsão x entrega e atividades dependentes | Premissas, Fornecimentos |
| **SMS (segurança, meio ambiente e saúde)** | Checklists das NRs aplicáveis (NR-18, NR-35, NR-6, NR-10); DDS; EPI por trabalhador; ASO e treinamentos com alerta de vencimento; incidentes e quase acidentes; PGR; descarte de resíduos e materiais perigosos do plano de reforma (NBR 16280, 5.1 g, l, m) | SMS |
| Integração de equipes e cliente | Perfis Sisteng e campo, avisos e página do morador, comunicado formal ao síndico | Perfis, Avisos |
| Painéis no lugar do Power BI | Curva S, histograma, Pareto e indicadores dentro da plataforma; exportação para Excel | Indicadores, Relatórios |

Primavera P6, ERP/SAP e integração com MS Project ficam fora: a plataforma substitui essas ferramentas no porte das obras da Sisteng.

## Perfis de acesso

O MVP tem três perfis com login e um acesso público por link. Cada usuário vê só os condomínios e obras aos quais foi vinculado.

| Perfil | Acesso | O que pode fazer |
| --- | --- | --- |
| Administrador Sisteng | Login | Cadastra condomínios, usuários e modelos; aprova programa, plano anual, linha de base e reprogramações; reabre períodos fechados |
| Engenheiro / gestor | Login | Monta programa e plano anual, cria cronogramas, lança medição, inspeções, desvios e documentos, publica conteúdo para o morador |
| Campo (técnico, encarregado, zelador) | Login, uso no celular | Executa checklists do programa, lança clima, efetivo, fotos, SMS e solicitações recebidas; não altera cronograma, medição nem programa |
| Morador | Link ou QR Code, sem login | Só visualiza o que foi publicado e usa filtros |

Toda ação fica registrada com usuário, data e hora (item 7.3). Fase 2: perfil Síndico/conselho (aprova previsão orçamentária e medições, consulta o arquivo) e perfil Contratada (lança a própria medição quando a Sisteng for fiscal).

## Módulos A — Gestão do condomínio

Estes nove módulos funcionam o ano todo, com ou sem obra em andamento, e formam o sistema de gestão exigido pelas três normas.

1. **Edificação, sistemas e contatos (5674 4.1.1; 14037 5.2, 5.3 e 5.4).** Tipologia, uso, torres, pavimentos, unidades, ano de entrega, entorno; síndico e gestão vigente; sistemas e componentes no padrão das tabelas das normas; garantias por sistema com prazo e condições de perda (NBR 17170); fornecedores, projetistas e concessionárias.
2. **Manual de uso, operação e manutenção (14037).** Manual digital das áreas comuns nos 7 capítulos da Tabela 1. Cada reforma concluída gera um encarte de atualização (5.7.6 b); versões antigas ficam marcadas "fora de utilização" e guardadas (5.7.6 d). Os trechos de uso e emergência alimentam a página do morador.
3. **Programa de manutenção (5674 4.3).** Por sistema: atividade, periodicidade, tipo, executor (equipe local, empresa capacitada ou especializada), documento de referência, comprovação, modo de verificação e custo. Biblioteca inicial com a Tabela A.1 da NBR 5674. Versionado e com data de aprovação.
4. **Plano anual e previsão orçamentária (5674 5).** Ocorrências do ano geradas pelas periodicidades, mais as obras; calendário físico x financeiro; reserva para corretivas e contingência; ata de aprovação.
5. **Execução do programa e livro de registro (5674 Anexos B e C).** Cada ocorrência vira tarefa com checklist (itens com status, horários, próxima verificação, responsável, empresa). A conclusão grava no livro de registro digital (sistema, atividade, data, responsável, prazo, custo). Tarefa vencida alerta a garantia afetada.
6. **Inspeções (5674 4.2; 14037 5.6.3).** Roteiro por sistema; estado, degradação, perda de desempenho, foto, ação recomendada, prioridade e prognóstico; laudo do profissional habilitado anexado. Um achado pode virar não conformidade, serviço corretivo ou obra.
7. **Solicitações dos usuários (5674 4.2.2 c).** Recebidas por portaria, WhatsApp ou síndico: unidade, sistema, descrição, foto, urgência, responsável, datas de resposta e conclusão. Mede o tempo de resposta.
8. **Reformas das unidades (16280 5.2, 6.1 e 6.2).** O condomínio recebe o plano de reforma do proprietário; a plataforma confere os 14 itens do 5.1 e a ART; a Sisteng analisa como profissional habilitado e dá parecer; o síndico autoriza; trabalhadores e insumos recebem autorização de acesso com horários; vizinhos são avisados. Alteração de escopo suspende a reforma e bloqueia o acesso (5.2.4). No fim: termo de encerramento, cancelamento das autorizações, arquivo e orientação para atualizar o manual do proprietário. Reformas que afetam estrutura, vedações ou sistemas comuns ficam destacadas.
9. **Documentos legais e arquivo (14037 5.7.4 e Anexo A; 5674 7; 16280 7).** Quadro dos documentos do Anexo A da NBR 14037 com quem fornece, quem renova e a periodicidade, e alerta de vencimento (por exemplo: limpeza dos reservatórios a cada 6 meses, atestado do SPDA anual, desratização a cada 6 meses, seguro anual, medição ôhmica a cada 5 anos; itens marcados "verificar legislação" ficam configuráveis). Arquivo organizado pelo fluxo da NBR 5674 (manual → programa → contratação → execução → arquivo); checklist da documentação mínima (5674 7.1); cada registro com identificação, data, responsável, forma de arquivamento e prazo de guarda; busca; dossiê de transferência ao novo síndico com protocolo item a item (14037 5.7.4.5).

## Módulos B — Obras e reformas das áreas comuns

Cada obra percorre o fluxo do Anexo B da NBR 16280, e cada passagem exige aprovação registrada: escopo → requisitos → plano → liberação → execução e encerramento → documentação. São 14 módulos; os quatro marcados como núcleo precisam estar prontos no início da obra-piloto.

1. **Cadastro e classificação (núcleo).** Manutenção (rotineira, preventiva ou corretiva) ou reforma (16280 3.5); sistemas afetados; origem (inspeção, solicitação, programa); executor exigido, sugerido pelo Anexo A da NBR 16280 (por exemplo, impermeabilização, estrutura e troca de revestimento com martelete exigem empresa especializada); contratada; ART; prazo; dia de fechamento da medição; locais.
2. **Diretrizes e plano de reforma (16280 4 e 5.1, núcleo).** Checklist das 8 diretrizes (4 a a h). Plano com os 14 itens do 5.1: legislação, segurança, circulação e horários, projetos, escopo, ruído previsto, materiais tóxicos ou inflamáveis, entorno, cronograma, empresas e trabalhadores, responsabilidades técnicas, descarte de resíduos, armazenamento e atualização do manual. Comunicado formal ao síndico com registro da ciência. Para manutenção, uma ficha simplificada.
3. **Contratação (5674 6.1).** Propostas com checklist do conteúdo mínimo; mapa de cotação pelos critérios do 6.1.2; contrato e termo de garantia inicial (16280 3.6) no arquivo.
4. **Cronograma (núcleo).** EAP em níveis com código automático; por atividade: quantidade, unidade, local, responsável, executor, datas, duração em dias úteis, peso, equipe prevista por função e indicação de ruído; duração por produtividade; dependências com recálculo e caminho crítico; calendário com feriados e horário do condomínio; tabela tipo planilha + Gantt; previsto mensal pelas datas; cronograma financeiro; linha de base; reprogramações; modelos por tipo de obra.
5. **Liberação para início (5674 6.2.1 a 6.2.3; 16280 5.2.1, 5.2.2 e 6.1.1 d, núcleo).** Por frente: condições seguras, proteção dos usuários, isolamento e sinalização, sistemas de segurança funcionando, saídas de emergência livres ou rota alternativa, aviso publicado. Autorizações de acesso de trabalhadores (com ASO válido) e de entrada de insumos, com horários. Sem tudo completo, a frente não fica liberada.
6. **Medição.** Memória de cálculo; boletim de medição (acumulado anterior, mês, acumulado atual); preços de material, equipamento e mão de obra; BDI; pagamentos do condomínio (parcelas e faturamento direto de material).
7. **Acompanhamento físico-financeiro.** Previsto, realizado e reprogramado por atividade e mês; curva S física e financeira; status automático; programação da semana seguinte; **SPI e CPI**.
8. **Desvios, premissas e mudanças de escopo.** Desvio por atividade atrasada (causa, impacto, justificativa, plano de recuperação) com Pareto; premissas dependentes do condomínio; alteração de escopo muda a obra para "Suspensa", bloqueia acessos e só retoma após nova análise e comunicado (16280 5.2.4).
9. **Fornecimentos.** Material, fornecedor, datas prevista e real, atividades dependentes, local de armazenamento (16280 5.1 m).
10. **Mão de obra, histograma e clima.** Efetivo semanal por empresa e função com HH; **histograma previsto x real**; produtividade real; clima diário com chuva impeditiva.
11. **SMS.** Checklists NR-18, NR-35, NR-6 e NR-10; DDS com participantes e foto; EPI por trabalhador; ASO e treinamentos com alerta de vencimento (trabalhador com ASO vencido perde a autorização de acesso); incidentes e quase acidentes; PGR; controle de resíduos e materiais perigosos.
12. **Qualidade e recebimento de etapas (16280 5.2.3).** Checklists por serviço; recebimento formal de cada etapa; não conformidades com responsável, prazo, evidência e baixa; retrabalho marcado.
13. **Fotos e avisos.** Fotos com data, local e atividade; registro do estado anterior à obra (16280 1 f); avisos ao morador, inclusive dias de ruído; publicação seletiva.
14. **Encerramento (16280 6.1.3; 5674 6.2.5 e 5.3; 14037 5.7.6).** Termo de encerramento; termo de garantia definitivo; cancelamento das autorizações de acesso; ART de execução e laudos; encarte de atualização do manual e dos projetos; novas atividades no programa de manutenção; arquivo completo da obra.

## Regras de cálculo e indicadores

O cálculo das obras segue a lógica da planilha de medição que a Sisteng já usa. Os indicadores de gestão seguem os itens 4.1.6 e 7.5 da norma.

**Três linhas por atividade, por mês**

- **Previsto (linha de base):** % do serviço em cada mês, gerado pelas datas e ajustável; soma 100%; congelado na aprovação.
- **Realizado:** quantidade medida no mês ÷ quantidade total, direto da medição.
- **Reprogramado:** meses fechados = realizado; meses futuros = nova distribuição. Só salva se fechar 100%.

**Avanço da obra**

```latex
Avanço_{mês} = \sum_{i} \left( p_i \times \%_{i,mês} \right), \quad \sum_{i} p_i = 1
```

O peso p é escolhido por obra: igual (1 ÷ número de atividades), por valor (preço da atividade ÷ preço total) ou manual (soma obrigatória de 100%).

**Status por atividade** na data de corte: Conforme (realizado acumulado ≥ previsto acumulado); Atenção (até 5 p.p. abaixo, tolerância ajustável); Atrasado (abaixo da tolerância, abre desvio).

**Fechamento.** Medição mensal fechando no dia do cadastro (padrão 05); mês fechado fica travado e só o administrador reabre, com registro. Clima, efetivo e status semanal usam semana de quinta a quarta.

**Indicadores**

| Indicador | Cálculo | Base na norma |
| --- | --- | --- |
| SPI (prazo) | Físico realizado acumulado ÷ físico previsto acumulado | 7.5 a |
| CPI (custo) | Valor executado acumulado a preço de contrato ÷ valor desembolsado pelo condomínio | 7.5 a |
| Custo estimado x realizado | Por serviço e no ano, contra a previsão orçamentária | 4.3.2 e, 7.5 a |
| Cumprimento do programa | Ocorrências preventivas concluídas no prazo ÷ ocorrências vencidas no período | 4.1.6 d |
| Prazo de tratamento de não conformidade | Média de dias entre o registro da não conformidade e a conclusão do serviço | 4.1.6 b |
| Tempo médio de resposta | Média de horas entre a solicitação do usuário e a primeira resposta; emergências à parte | 4.1.6 c |
| Taxa de retrabalho | Serviços com retrabalho ÷ serviços concluídos | 7.5 b |
| Uso da reserva corretiva | Corretivas realizadas ÷ reserva prevista no ano | 5.2 |
| Documentação completa | Itens do 7.1 presentes ÷ itens exigidos | 7.1 |
| Documentos legais em dia | Documentos do Anexo A da NBR 14037 dentro da validade ÷ documentos aplicáveis | 14037 5.7.4 |
| Reformas de unidades regulares | Reformas iniciadas com plano aprovado ÷ reformas iniciadas; tempo médio de análise do plano | 16280 5.2 e 6.1.1 |
| Manual atualizado | Reformas encerradas com encarte do manual emitido ÷ reformas encerradas | 14037 5.7.6; 16280 6.1.3 |
| SMS | Dias sem acidente; DDS realizados ÷ previstos; trabalhadores com ASO e treinamentos válidos | NRs; 5674 6.1.1 f |

**Caso de teste dos cálculos** (valores fixos, 3 atividades, 4 meses, status no mês 2):

| Atividade | Valor (R$) | Previsto M1–M4 (%) | Realizado M1–M2 (%) |
| --- | --- | --- | --- |
| A | 100.000 | 50 · 50 · 0 · 0 | 40 · 30 |
| B | 300.000 | 0 · 50 · 50 · 0 | 0 · 20 |
| C | 100.000 | 0 · 0 · 50 · 50 | 0 · 0 |

Resultados esperados: peso igual, previsto acumulado 16,67 · 50,00 · 83,33 · 100,00 e realizado 13,33 · 30,00, SPI 0,60; peso por valor, previsto 10 · 50 · 90 · 100 e realizado 8 · 26, SPI 0,52. Status no mês 2: A e B atrasadas, C conforme. Valor executado R$ 130.000; com R$ 150.000 desembolsados, CPI 0,867. Reprogramação de A com 40 · 30 · 30 · 0 é aceita; com 40 · 30 · 20 · 0, bloqueada.

## Página do morador

Uma página por condomínio, aberta por link ou QR Code, só de leitura e feita para o celular. Ela cumpre os deveres de comunicar as obras aos usuários (16280 6.1.1 e), orientá-los sobre uso e emergências (5674 8.6 i e j; 14037 5.7.2) e reduzir a interferência no uso do prédio (5674 5.1 l). Escrita em linguagem simples, com ilustrações (14037 4.1).

**Conteúdo**

- Obra em andamento: tipo (manutenção ou reforma), responsável técnico e ART, prazo, avanço geral e por etapa com status, curva S simplificada, cronograma por etapa, o que acontece nesta e na próxima semana.
- Avisos e calendário: dias de ruído (16280 5.1 f), falta de água, elevador parado, áreas interditadas e manutenções preventivas que afetam o uso, com data e horário.
- Linha do tempo com fotos publicadas (antes, durante, depois).
- Manutenção em números: preventivas do ano concluídas, próximas manutenções, inspeções realizadas, documentos legais em dia.
- Em caso de emergência (14037 5.7.2.1 e 5.7.2.2): o que fazer em vazamento de gás ou de água, falha elétrica, incêndio e elevador parado; rotas de fuga; contatos.
- Antes de reformar sua unidade (16280 5.2 e 6.2; 14037 5.7.2.3): quando é preciso plano de reforma e profissional habilitado, documentos a entregar ao síndico, horários permitidos, o que nunca pode ser alterado sem análise técnica.
- Lista dos documentos do arquivo que o condômino pode solicitar ao síndico (5674 7.4; 16280 7.1), sem os arquivos.

**Filtros:** período, etapa, local, sistema e tipo de aviso.

**Não aparece:** valores, medição, pagamentos, previsão orçamentária, desvios, não conformidades, solicitações e reformas de outras unidades, nomes de trabalhadores. O link pode ser trocado ou desativado, e a página não coleta dados pessoais.

## Relatórios, termos e exportações

Os documentos seguem os modelos das normas quando elas trazem um, para servirem de evidência do sistema de gestão.

| Saída | Formato | Conteúdo |
| --- | --- | --- |
| Plano de reforma | PDF | Os 14 itens do 16280 5.1, diretrizes e responsabilidades técnicas |
| Comunicado formal ao responsável legal | PDF com registro de ciência | Plano encaminhado antes do início (16280 5.1) |
| Autorização de acesso | PDF para a portaria | Trabalhadores, empresas, insumos e horários autorizados |
| Termo de recebimento de etapa | PDF | Checklist e aceite da etapa (16280 5.2.3) |
| Termo de encerramento e termo de garantia definitivo | PDF | Encerramento da obra (16280 6.1.3 e 3.6) |
| Encarte de atualização do manual | PDF | Capítulos alterados pela obra, no formato da Tabela 1 da NBR 14037 |
| Manual de uso das áreas comuns | PDF | Versão vigente com os encartes |
| Programa de manutenção | PDF e Excel | Formato do Anexo A da NBR 5674 |
| Plano anual e previsão orçamentária | PDF | Para aprovação em assembleia |
| Relatório de inspeção | PDF | Degradação, perda de desempenho, ações, prognóstico, fotos (5674 4.2.3) |
| Livro de registro de manutenção | PDF e Excel | Tabela C.1 da NBR 5674 |
| Quadro de documentos legais | PDF e Excel | Validades e próximos vencimentos (Anexo A da NBR 14037) |
| Relatório mensal da obra | PDF com carimbo Sisteng | Boletim de medição, memória de cálculo, previsto x realizado x reprogramado, curva S, SPI e CPI, status, desvios, fotos |
| Relatório semanal da obra | PDF | Avanço, clima, histograma e HH, SMS, fornecimentos, premissas, programação |
| Relatório de indicadores | PDF | Indicadores do ano para a assembleia |
| Dossiê de transferência de síndico | PDF + pasta compactada | Arquivo completo e protocolo item a item (14037 5.7.4.5; 5674 7.4; 16280 7.1) |
| Cronograma e medição | Excel | Para quem continuar usando planilha |

## Dados de demonstração fictícios

A demonstração usa um condomínio inventado, com data de status em 25/11/2026. Toda função tem dados e pelo menos uma situação de alerta. Nenhum dado de cliente real é usado, e todas as telas mostram a faixa "Dados fictícios de demonstração".

**Condomínio:** Residencial Jardim das Gaivotas (fictício), Vila Velha/ES, na orla. Duas torres de 15 pavimentos, 120 unidades, entregue em 2009, com piscina, quadra, salão de festas, gerador, 4 elevadores e SPDA. Síndico e conselho fictícios, gestão 2026–2027.

| Módulo | O que os dados mostram |
| --- | --- |
| Edificação, sistemas e contatos | 14 sistemas; garantias com condições de perda; fornecedores, projetistas e concessionárias |
| Manual de uso | Manual de 2009 nos 7 capítulos; encarte de 2025 pela modernização dos elevadores; versão anterior marcada "fora de utilização"; pendência de encarte para a obra em andamento |
| Programa de manutenção | Cerca de 30 atividades adaptadas da Tabela A.1 da NBR 5674, com os três tipos de executor e custos |
| Plano anual e orçamento | Plano 2026 aprovado em ata de dez/2025; proposta 2027 em elaboração; reserva corretiva de 10%, já 75% consumida |
| Execução do programa | Ocorrências de jan a nov/2026; uma limpeza de reservatório feita 12 dias atrasada; portas corta-fogo vencidas; verificação da impermeabilização da piscina vencida, com alerta de garantia em risco |
| Inspeções | Inspeção predial de mar/2026 (destacamento de pastilhas, fissuras na fachada, infiltração na cobertura), que originou a obra; inspeção trimestral de set/2026 |
| Solicitações | 12 em 2026, duas emergências (vazamento em shaft, elevador parado), uma ainda aberta |
| Reformas das unidades | Quatro: uma encerrada com termo; uma aprovada em andamento, com autorizações de acesso; uma com plano em análise e dois itens do 5.1 faltando; uma suspensa por remoção de parede fora do plano (5.2.4) |
| Documentos legais e arquivo | Quadro do Anexo A da NBR 14037 com um documento vencido (certificado de desratização) e um vencendo em 20 dias (limpeza dos reservatórios); arquivo nas cinco fases do fluxo; checklist do 5674 7.1 com dois itens faltando |
| Obra concluída | Modernização dos elevadores (2025), reforma encerrada com termo de encerramento, termo de garantia definitivo, encarte do manual, programa atualizado e um retrabalho registrado |
| Obra em andamento | "Troca do revestimento da fachada e substituição da impermeabilização da cobertura", reforma (empresa especializada pelo Anexo A da NBR 16280), de 01/06/2026 a 26/02/2027; cerca de 14 atividades em 4 grupos (canteiro, fachada torre A, fachada torre B, cobertura) |
| Plano de reforma e liberação | Plano com os 14 itens e ciência do síndico; 18 trabalhadores autorizados; termo de garantia inicial; 4 frentes, uma bloqueada até haver rota alternativa para a saída de emergência |
| Contratação | 3 propostas e mapa de cotação; uma proposta sem o item de garantias (5674 6.1.1 h) |
| Cronograma | Linha de base aprovada em 20/05/2026; reprogramação nº 1 em 10/09/2026 por chuvas; dias de ruído marcados |
| Medição e acompanhamento | Medições de jun a out fechadas, novembro aberto; SPI entre 0,80 e 0,90; CPI entre 0,90 e 0,97 pelo faturamento direto antecipado de material |
| Desvios e premissas | 4 desvios (chuva, atraso de pastilhas, liberação da área da piscina, retrabalho de rejunte) com Pareto; 3 premissas, uma pendente |
| Fornecimentos | 6 materiais, um entregue 18 dias atrasado |
| Mão de obra e clima | Efetivo semanal desde junho; histograma real abaixo do previsto em setembro; 14 dias de chuva impeditiva entre setembro e outubro |
| SMS | DDS semanais; checklists NR-35 do balancim; um ASO vencendo em 10 dias e um vencido, com o trabalhador bloqueado; um quase acidente com área isolada e sem vítimas |
| Qualidade e recebimento | Fachada norte da torre A recebida; 3 não conformidades (duas encerradas, uma com retrabalho, uma aberta) |
| Fotos e avisos | Imagens ilustrativas geradas (sem fotos reais), incluindo o estado anterior; 12 publicadas; 5 avisos, 2 ativos |
| Usuários | Um usuário de teste por perfil |

## Requisitos não funcionais, tecnologia e hospedagem

A plataforma precisa de banco de dados, login e armazenamento de arquivos, porque tudo é criado e editado nela.

**Requisitos**

- Navegador do computador e do celular, sem instalação; telas de campo feitas para o celular.
- Login por e-mail e senha, com permissão por perfil e por condomínio.
- Registros (7.3): identificação, responsável, forma de arquivamento e prazo de guarda; trilha de auditoria de quem criou, alterou ou aprovou; registros fechados não são apagados, só retificados com histórico.
- Arquivo recuperável por busca e exportável por inteiro (7.4).
- Fotos comprimidas no envio (cerca de 300 KB).
- Backup semanal exportado para o Google Drive da Sisteng.
- Identidade visual da Sisteng (laranja #F47A20, azul #1B5FC1, preto, dourado #C89B3C), em português.
- LGPD: a página do morador não coleta dados pessoais; solicitações guardam só a unidade, sem nome; dados de trabalhadores ficam na área interna.
- Modo demonstração separado dos dados reais, com faixa de aviso e botão para restaurar o conjunto fictício.

**Pilha sugerida**

| Camada | Ferramenta | Custo |
| --- | --- | --- |
| Aplicação web | Next.js (React, TypeScript) + Tailwind | Gratuito |
| Banco, login e arquivos | [Supabase](https://supabase.com/pricing) (Postgres) | Free: 500 MB de banco por projeto, 1 GB de arquivos, 2 projetos ativos; Pro: US$ 25/mês |
| Hospedagem | Cloudflare Pages (grátis) ou Vercel Pro (US$ 20/mês) | O plano Hobby da Vercel não permite uso comercial |
| Endereço | Subdomínio grátis ou domínio próprio .com.br (registro.br, pago) |  |

No Supabase Free, [projetos com pouca atividade pausam após uma semana](https://supabase.com/kb/faqs/platform/free-project-pausing), e 1 GB comporta cerca de 3.000 fotos comprimidas. Recomendação: demonstração e piloto em Cloudflare Pages + Supabase Free; com mais de um condomínio, Supabase Pro e domínio próprio. Usar dois projetos Supabase separados: um para a demonstração e outro para os dados reais.

## Etapas de desenvolvimento

A Etapa 1 entrega o núcleo funcionando e, junto, telas de demonstração de todos os módulos alimentadas pelos dados fictícios; as etapas seguintes tornam essas telas funcionais. Os prazos em semanas são estimativas e serão ajustados com a data de início da obra-piloto.

&#91;embedded content: etapas de desenvolvimento · 5 etapas, 3 marcos\]

Cada etapa termina com testes da equipe da Sisteng antes da próxima.

## Critérios de aceite

A plataforma está pronta para a demonstração e para o piloto quando:

- [ ] O caso de teste dos cálculos passa nos testes automatizados, com tolerância de 0,01.
- [ ] Uma obra classificada como reforma só avança de etapa no fluxo do Anexo B da NBR 16280 com a aprovação registrada; sem plano completo e ciência do síndico, não há liberação.
- [ ] Frente sem checklist de liberação completo não aparece como liberada; trabalhador com ASO vencido perde a autorização de acesso.
- [ ] Alteração de escopo muda a obra ou a reforma de unidade para "Suspensa" e bloqueia os acessos até a retomada aprovada.
- [ ] O cronograma tem linha de base; reprogramação que não fecha 100% é bloqueada; atividade atrasada abre desvio com plano de recuperação.
- [ ] Uma medição é fechada e o relatório mensal em PDF sai com curva S, SPI e CPI.
- [ ] O histograma de mão de obra previsto x real e os registros de SMS (DDS, NRs, ASO) aparecem na obra.
- [ ] O encerramento gera termo de encerramento, termo de garantia definitivo e encarte do manual, cancela as autorizações e acrescenta as novas atividades ao programa.
- [ ] Um programa é criado a partir da Tabela A.1 da NBR 5674 e gera o plano anual com previsão orçamentária e reserva corretiva.
- [ ] Um checklist do programa é executado pelo celular e aparece no livro de registro.
- [ ] Uma inspeção gera relatório em PDF com degradação, perda de desempenho, ações e prognóstico.
- [ ] O quadro de documentos legais mostra vencidos e a vencer; o dossiê de transferência sai com protocolo item a item.
- [ ] O painel mostra os treze indicadores calculados sobre os dados fictícios.
- [ ] A página do morador abre por link e QR Code no celular, traz orientações de emergência e de reforma e não mostra valores nem dados internos.
- [ ] Todo módulo tem dados de demonstração, a faixa "dados fictícios" aparece em todas as telas e o botão restaurar demonstração funciona.

## Fora do escopo e fases seguintes

- **Fase 2:** área do síndico com login (aprovações, consulta ao arquivo); perfil da contratada; envio de solicitações e de planos de reforma das unidades pela página do morador; notificações por e-mail ou WhatsApp.
- **Fase 3:** Linha de Balanço; nivelamento de recursos; painel com vários condomínios; aplicativo instalável com uso sem internet.
- **Não previsto:** composição de custos (CPU), financeiro da empresa, emissão de notas, integração com MS Project, BIM.

## Decisões pendentes

| Decisão | Opções | Sugestão |
| --- | --- | --- |
| Papel da Sisteng na obra-piloto | Executora ou fiscal | Define quem lança a medição e quem aprova |
| Critério de peso do avanço | Igual, por valor, manual | Por valor, com "igual" disponível |
| Tipo, escopo e data de início da obra-piloto | A confirmar (dezembro/2026) | Define locais, modelo de cronograma e prazos das etapas |
| Reserva corretiva padrão (5.2) | % do orçamento anual de preventivas | 10%, ajustável por condomínio |
| Prazo de guarda dos registros (7.3 d) | Por tipo de registro | Confirmar com o jurídico; enquanto isso, guardar tudo pela vida útil da edificação |
| Solicitação aberta pelo morador | Registro interno no MVP ou formulário na página pública | Interno no MVP; formulário na fase 2 |
| Hospedagem e endereço | Gratuito ou pago | Gratuito na demonstração e no piloto |
| Responsável interno | Quem testa e cadastra na Sisteng | Nomear antes da Etapa 1 |
| Análise dos planos de reforma das unidades | Sisteng analisa e emite parecer como profissional habilitado, ou só confere a documentação | Parecer técnico como serviço adicional, com preço por análise |
| Periodicidades "verificar legislação" do Anexo A da NBR 14037 | AVCB, atestados de instalações, certificado de teste de equipamentos de incêndio | Confirmar com a legislação do ES e de Vila Velha/Vitória e deixar configurável |
