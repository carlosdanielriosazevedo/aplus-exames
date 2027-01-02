# AGENTS.md — APP EXAMES NACIONAIS

Read this file before changing code.

## Product mission
Gamified, adaptive preparation app for Portuguese National Exams. Matemática A (635) is the first MVP subject, not the final product scope.

Core principle:
> O aluno não deve ter de saber o que precisa de estudar. A app deve perceber isso por ele e indicar qual é a melhor próxima ação.

Student experience principles:
> A APProva+ pensa muito e mostra pouco.

> Cada ecrã do aluno deve ter uma ação visualmente dominante.

Current version: 5.5.0.

## 🔒 Ícone Android bloqueado (aprovado pelo product owner em 2026-10-31)
O ícone Android da app foi aprovado pelo product owner (Carlos) depois de testado no telemóvel real. **Está bloqueado.**

Ninguém o altera — nenhuma pessoa, nem Claude, nem ChatGPT/Codex, nem outro agente — salvo ordem explícita e direta do product owner a pedir para mudar o ícone. Pedidos genéricos ("melhorar a marca", "limpar assets", "otimizar imagens", "rever o manifest") **não** contam como ordem.

Ficheiros bloqueados (não editar, regenerar, recomprimir, mover nem apagar):
- `assets/brand/icon_1024_fullbleed-20261031.png`
- `assets/brand/icon_1024_transparente-20261030.png`
- `public/icons/icon-192.png`, `public/icons/icon-512.png`
- `public/icons/maskable-192.png`, `public/icons/maskable-512.png` (arte a 81,5%, ajustada à área visível do launcher)
- As entradas destes 4 ícones em `app/manifest.js`. Não acrescentar ícones maskable entre 193 e 1023 px, porque mudariam o ícone escolhido pelo launcher.

Guarda técnica: `tests/unit/androidIconLock.test.mjs` (corre no CI). Se este teste falhar, a alteração está errada: **não atualizar os hashes do teste**, reverter a alteração.

## Non-negotiable product rules
- XP/streak/rankings measure effort/activity, never knowledge.
- Domain/competence scores measure learning.
- Never rank students publicly by Domain, Certainty, grades, weaknesses or exam performance.
- One principal Daily Mission per subject per calendar day (product owner, 2026-12-13). A Mission in one subject never closes or replaces another subject's Mission; a second Mission in the same subject on the same day counts as training (no academic evidence, training XP).
- Daily Mission is frozen once assigned for that day (per subject).
- A Daily Mission is a short study session, normally ~3–5 minutes.
- A Daily Mission must never have fewer than 5 pedagogically useful interactions.
- Session duration and academic evidence quantity are separate concepts.
- Never create or inflate Domain/Certainty merely to prolong a Daily Mission.
- Repeated or near-equivalent items retain diminishing weight and do not count as independent evidence.
- Streak increments at most once per day from meaningful study, never from opening the app.
- Free Training must not directly change Domain/preparation estimates.
- One correct answer never proves mastery.
- Near-identical variants do not count as independent evidence.
- Diagnostic should use few highly informative questions and remains human-reviewed in the current hybrid policy. (Para a beta pública e a Google Play, a revisão humana foi substituída pela decisão do product owner de 2026-11-17, ponto 1.)
- Preparation Index is not a predicted 0–20 National Exam mark.
- Important pedagogical decisions should have short human-readable explanations.

## Content / IAVE
Until explicit authorization/licensing is resolved:
- Do not copy, reproduce or adapt official IAVE exam questions, figures, tables, texts or correction criteria.
- New content must be original.
- Official exams remain restricted/locked.
- **Direitos de autor (decisão do product owner, 2026-12-02):** obras literárias protegidas (autor falecido há menos de 70 anos, p. ex. Saramago, Mário de Carvalho, Jorge de Sena, Eugénio de Andrade, Ana Luísa Amaral, Torga) podem ser referidas e analisadas (título, temas, técnicas), mas **nunca transcritas**, nem em excertos curtos. Excertos só de autores em domínio público (p. ex. Camões, Pessoa, Eça, Cesário) ou textos originais. Estado verificado em 2026-12-02: todos os textos de leitura são originais e as únicas citações reais são de domínio público.

Principle:
> IA cria variedade; a matemática determina se está certo.

Do not treat an LLM answer as mathematical certification. Prefer deterministic/local validation, independent checks, automated QA and human pedagogical review where required.

## Hybrid validation v5.5
Current closed-beta plan (histórico; para a beta pública vale a decisão do product owner de 2026-11-17, ponto 1):
- 40 human-required reviews;
- 5 teacher-sample reviews;
- 24 machine-lane items;
- 45 human reviews total.

Machine-lane eligibility requires the exact current fingerprint and deterministic oracle evidence. Any content edit invalidates the old machine attestation.

Machine-only validation is allowed only for the current closed-beta policy. Keep productionEligible=false unless the product owner explicitly approves a future policy change.

## Decisões do product owner — 2026-11-17 (auditoria antes da Google Play)
1. **Sem revisão de professores.** A beta pública e a publicação na Google Play avançam sem revisão docente. O product owner confia na IA para a qualidade e a correção do conteúdo das três disciplinas e aceita esse risco. Isto substitui, para a beta pública, a exigência de revisão humana do diagnóstico. Controlos compensatórios obrigatórios: em Matemática, validação determinística das respostas; em Português e FQ A, revisão integral pergunta a pergunta pela IA e uma segunda revisão por outra IA (amostragem); guardas automáticas no CI contra padrões de resposta e pistas de comprimento; botão de reporte com triagem. Os itens mantêm `reviewStatus:"prototype"` e `productionEligible:false` até nova decisão.
2. **Conta obrigatória (fase 2) ligada antes da Google Play.** Primeiro diagnóstico sem conta; antes de continuar, criar conta (13+).
3. **Eliminação de conta.** O aluno elimina a conta na app (Conta → Eliminar conta) ou segue `/eliminar-conta`. Apaga-se tudo o que o identifica: conta Neon Auth, sessões, progresso online e histórico, registo de consentimento, ranking e identidade da app, mais os dados de estudo do dispositivo. Ficam apenas contagens diárias anónimas e reportes sem identificador. Sem revisão jurídica externa (decisão do product owner).

## Decisões do product owner — 2026-12-06 (segunda revisão por IA do Modelo 2)
1. **Português sem correção automática nas respostas abertas.** Missões, treino, mini-exames e Exames Completos: o aluno compara a resposta com a grelha e assinala cada observação ou critério. A app não dá nota a estas respostas, não gera feedback automático e não usa a correção automática como evidência. `PORTUGUESE_OPEN_RESPONSE_AUTOMATIC_GRADING=false` (`app/lib/portugueseEngine.js`). Não voltar a ligar sem ordem explícita. Medição em `docs/content-quality/segunda-revisao-ia-triagem-modelo2.md`. **Desde 2026-12-31, a grelha é a da prova 639** (ordem do product owner: critérios «o mais parecido e coerente» com os do exame nacional): dois tópicos por resposta, ligação das ideias, erros de tipo A e B e, no texto longo, os níveis do Grupo III. A app diz a que nível do exame correspondem as escolhas do aluno, sem somar pontos nem dar nota. Regras, fontes e limites em `docs/PORTUGUESE_639_GRADING.md`. **Desde 2027-01-02**, o Grupo III treina-se no Treino Livre (Escrita → «Texto longo»), nos géneros do exame. Uma proposta nova precisa de `textGenre`, 200 a 350 palavras e um texto de referência com `referenceParts`, no nível mais alto da grelha. Mudar as perguntas de um Exame Completo obriga a guardar as antigas em `previousVersion`, para quem o tem a meio.
2. **O relógio dos exames pausa quando o aluno sai**, em todas as disciplinas (`app/lib/examClock.js`).
3. **Uma revisão por uma única IA não chega antes da Google Play.**
4. **Os Exames Completos de Matemática A seguem a estrutura de 2027** da Informação-Prova 635: a questão 12 tem três versões, uma por tema opcional (`optionalThemeItems` em `app/data/mathFullExamModel1.js`), e só conta a do tema escolhido. Os itens opcionais são só de temas comuns. Hipótese até haver critérios gerais: o item do tema opcional conta como obrigatório.

## Decisões do product owner — 2026-12-12 (plano «app de topo»)
Plano em `docs/operations/plano-app-de-topo.md`.
- **Sem prazo.** O prazo de 7 de janeiro de 2027 deixou de valer. A prioridade é a qualidade.
- **D1.** Aprovadas as Fases 0 e 1. A Fase 2 e a Fase 3 foram aprovadas em 2026-12-15 (ver «Decisões do product owner — 2026-12-15»). A Fase 4 continua a precisar de ordem explícita.
- **D2.** Em Português e FQ A, cada área mostra «A recolher dados» até ter pelo menos 5 respostas que contam como evidência (as repetições valem menos, como na evidência académica). O índice global usa só as áreas que já passaram esse limiar. Regra em `app/lib/progressEvidence.js`.
- **D3** (Fase 3, aprovada em 2026-12-15; regra em `app/lib/dailyReminder.js`). Lembrete local pedido depois da primeira Missão concluída, nunca ao abrir; hora escolhida pelo aluno (sugestão 19:00); no máximo 1 por dia. Regra decidida em 2026-12-13: o lembrete avisa das Missões por fazer nesse dia nas disciplinas que o aluno escolheu (uma só notificação, com as disciplinas em falta); não aparece se estiverem todas feitas.
- **D4** (Fase 3). Som desligado por defeito; vibração ligada.
- **D5.** Ainda não está decidido quem faz as animações do Apronso. Não contratar, comprar nem gerar animações sem ordem. (Até lá, só movimento em CSS sobre a arte que existe; piscar os olhos precisa de arte em camadas.)
- **D6.** Aprovado medir o tempo de abertura da app de forma anónima: só duração e plataforma, sem identificadores.
- **D7.** Não usar serviços de atualização direta de código.
- **D8.** Não usar notificações remotas (Firebase/APNs). Só lembretes locais.

## Decisões do product owner — 2026-12-13
- **Uma Missão principal por disciplina por dia.** Substitui «uma Missão principal por dia» em toda a app. A Missão de uma disciplina não fecha a de outra; conta como evidência e dá o XP de Missão (e o XP competitivo, que é por disciplina). Uma segunda Missão na mesma disciplina, no mesmo dia, conta como treino. Regra em `subjectMissionCompletedToday` (`app/lib/engagement.js`). A sequência continua a subir no máximo uma vez por dia.
- **Índice global de FQ A pelas áreas.** O número grande do Progresso de FQ A usa as mesmas áreas (domínios) que o aluno vê nas linhas, com a regra dos 5 (D2). As competências continuam no detalhe.
- **Estimativa prudente em Português e FQ A («Opção A»).** Depois das 5 respostas (D2), cada área mostra (certas+2)/(respostas+4), não a proporção simples: 5 certas em 5 dão 78, não 100. O índice global é a média das áreas que já passaram o limiar, pesada pelo número de respostas, e fica sempre entre a área mais baixa e a mais alta. Matemática A não muda. Regra em `app/lib/progressEvidence.js`.
- **Cartões de competências de FQ A só com evidência verificável.** A percentagem de cada cartão usa só respostas objetivas e problemas por etapas (verificação numérica). As respostas escritas aparecem à parte, só como contagem («sem nota», desde 2026-12-14), e não entram na percentagem, nem a autoavaliação do aluno. «Comunicação científica» não mostra percentagem, só contagens (opção c).
- **Uma competição de XP por disciplina.** O XP competitivo de disciplinas diferentes não se soma: cada disciplina tem a sua liga, o seu grupo e a sua divisão, e não existe total nem divisão global. O 🏆 do cabeçalho mostra o XP desta semana da disciplina ativa. O bónus do primeiro diagnóstico conta uma vez por disciplina. Regras em `app/lib/competition.js` e `docs/RANKINGS_DIVISOES.md`. Antes de ligar o ranking real, as tabelas `ranking_*` têm de ganhar `subject_id`.
- **XP por disciplina em todo o lado, nunca somado.** Cada disciplina acumula o seu XP (`state.xpBySubject`, regras em `app/lib/subjectXp.js`). Nenhum ecrã mostra XP somado entre disciplinas: a Conta mostra o XP de cada disciplina escolhida (sem o índice de preparação, que lá era sempre o de Matemática A), a área dos pais mostra o XP de cada disciplina. O XP do dia guarda-se por disciplina (`engagement.days[dia].xpBySubject`). `state.xp` fica só como contador técnico de compatibilidade e nunca é mostrado. A sequência continua a ser uma só.
- **Objetivo diário = a Missão de cada disciplina.** A Missão principal dá sempre XP suficiente para o objetivo diário: 25 XP por pergunta respondida e nunca menos de 60 (`missionEffortXp`). O XP de Treino Livre, Mini-exames e Exames Completos é XP extra e não cumpre o objetivo. O Diagnóstico conta para a sequência, não para o objetivo. Regra em `app/lib/engagement.js` (`missionsBySubject` em cada dia).
- **Correção por IA das respostas abertas: não** (decisão final de 2026-12-14, sem custos extras de IA). Medição e opções em `docs/content-quality/correcao-respostas-abertas-fqa.md`. (Em 2026-12-14 as explicações escritas de FQ A passaram a «sem nota», com autoavaliação fora de toda a evidência: ver abaixo.)

## Decisões do product owner — 2026-12-14 (respostas abertas)
Medição e decisão em `docs/content-quality/correcao-respostas-abertas-fqa.md`.
- **As respostas abertas mantêm-se em todas as disciplinas.** O problema era a nota falsa, não a pergunta aberta. Matemática A não muda (verificação determinística). Português não muda (sem nota desde 2026-12-06).
- **Explicações escritas de FQ A «sem nota».** Em Missões, Treino, Mini-exames e Exames Completos, a app não dá pontos, não marca critérios, não mostra feedback nem diagnóstico automático e não usa estas respostas como evidência (Domínio, cartões de competências). O aluno vê a grelha ao lado da resposta. `PHYSICS_CHEMISTRY_WRITTEN_AUTOMATIC_GRADING=false` (`app/lib/physicsChemistryRubric.js`); o aluno recebe `gradePhysicsChemistryStudentResponse`. Não voltar a ligar sem ordem explícita. Os problemas por etapas não mudam.
- **Autoavaliação em todas as respostas abertas que a app não corrige** (segunda decisão do dia). Português já a tinha (desde 2026-12-06). Em FQ A, depois de responder, o aluno escolhe em cada critério da grelha «Cumpri», «Parcial» ou «Ainda não»; nas Missões e no Treino só avança depois de avaliar todos os critérios, nos Mini-exames e Exames Completos avalia na revisão. Para o risco de o aluno a adulterar não valer nada, a autoavaliação continua sem nota: não dá pontos e não entra no Domínio, nas percentagens, no XP, no ranking, na memória de erros nem na nota dos exames, e a área dos pais não a mostra. Matemática A não tem respostas abertas sem verificação determinística, por isso não muda. Regra em `physicsChemistrySelfAssessmentResult` (`app/lib/physicsChemistryRubric.js`).
- **Exames Completos de FQ A: nota só sobre os pontos que a app corrige** (Modelo 1: 162; Modelo 2: 170), nos opcionais os 4 melhores entre esses. Nunca apresentar este resultado como nota em 200 pontos, nem somar a autoavaliação.
- **Mínimo de 8 palavras nas respostas escritas** (respostas restritas e textos) de Português e FQ A: com menos, a resposta não conta como dada e não dá XP. Respostas curtas de Português, escolha múltipla, problemas por etapas e Matemática A ficam de fora. Regra em `app/lib/writtenAnswerMinimum.js`.
- **Sem custos extras de IA: o aluno apenas se autoavalia** (última decisão do dia). Não há correção por IA das respostas abertas, nem respostas-modelo ou guias novos que precisem de revisão por outra IA. Não propor correção por IA sem ordem explícita do product owner.

## Decisões do product owner — 2026-12-15 (app nativa)
Detalhes em `docs/operations/plano-app-de-topo.md` (secções 6b e Fase 3).
- **Ecrã de arranque fica.** Autorizado subir até 2 s; mantém-se em 1,1 s. Subir só se o teste no telemóvel mostrar que faz falta.
- **Service worker no site (Fase 1, ponto 4): largado.**
- **Fase 3 aprovada** («Podes avançar!!»): lembrete diário local, vibração, som opcional, Apronso com movimento em CSS e transições curtas. Lembrete, vibração, som e transições só na app (no browser não mudam); o movimento do Apronso (recurso temporário em CSS do compromisso do Apronso) vale na app e no site.
  - Lembrete: `app/lib/dailyReminder.js` e `app/components/DailyReminderLayer.js`. Não é exato: não pedir a autorização de alarmes exatos (retirada em `mobile/android/app/src/main/AndroidManifest.xml`). Uma notificação por dia, com as disciplinas em falta; 7 dias agendados de cada vez.
  - Vibração e som: `app/lib/studyFeedback.js`. Sons gerados pela app, sem ficheiros nem licenças.
  - Preferências do telemóvel (`app/lib/devicePreferences.js`): hora do lembrete, vibração e som ficam só no telemóvel, nunca na conta nem nas contagens; apagadas com a conta e com o recomeço.
  - Abrir a app ou tocar num lembrete nunca conta para a sequência.

## Decisões do product owner — 2026-12-31 (pontuação das etapas de Matemática A)
- **Cada etapa pontua como no exame nacional**, pelos critérios gerais da prova 635. Uma conta errada ou um número mal copiado tira 1 ponto à etapa onde acontece, mesmo com o resultado certo; o que a etapa não pede não conta; duas respostas diferentes para a mesma grandeza não pontuam. Só se desconta o que se prova por cálculo. Regra, fonte e limites em `docs/RESPONSE_VALIDATION.md` («Step boxes»).
- **Um erro desconta onde acontece e não volta a descontar nas etapas seguintes** (Nota 2 dos mesmos critérios): cada etapa dependente é corrigida com os valores do próprio aluno. Aplicam-se também o dado mal copiado (menos 1 no total), a regra mal aplicada (metade, no máximo) e a passagem final em falta (menos 1). Ao criar uma pergunta por etapas de Matemática A, acrescentar as suas dependências em `app/data/mathStepChains.js`. Regra em `docs/RESPONSE_VALIDATION.md` («Errors carried to later steps»).
- **Critérios «o mais parecido e coerente» possível com os dos exames nacionais, nas três disciplinas.** Em Matemática A, a resolução numa só caixa (mini-exames e exames) lê-se como uma folha de prova: uma etapa que se vê noutra parte conta por inteiro (situação 5), só o resultado vale zero (situação 3), um engano isolado tira 1 ponto e o resto conta (situações 7 e 8), e um erro de conceito nunca passa por engano. Regra, fontes e medidas em `docs/RESPONSE_VALIDATION.md` («Whole resolutions and everyday writing»).
  - Uma pergunta nova por etapas precisa de: dependências em `app/data/mathStepChains.js`; o que se vê noutras etapas em `app/data/mathStepViews.js` (e em `MATH_FINAL_RESULTS`, se o resultado não for a última etapa); uma regra em `app/lib/answerSentences.js` para cada etapa de texto; e pelo menos duas resoluções certas, uma longa e uma curta, em `tests/unit/mathPaperResolutions.fixture.mjs`.
  - Antes de mexer no corretor, escrever primeiro resoluções novas e registar quantas passam à primeira. Uma resposta certa de um testador que perca pontos entra nos testes antes da correção.

## Decisões do product owner — 2026-12-31 (critérios como no exame nacional)
Ordem do product owner: «É EXTREMAMENTE IMPORTANTE, termos os nossos critérios de avaliação o mais parecido e coerente com os critérios de correção dos exames nacionais», nas três disciplinas.
- **Problemas de cálculo de FQ A corrigidos pelos critérios gerais da prova 715.** O processo confirma-se por cálculo, com um modelo por problema (`app/data/physicsChemistryProblemModels.js`), e não por listas de frases. Erros de tipo 1 e 2 descontam uma só vez ao total. O que a app não lê fica por rever, sem apagar os pontos das outras etapas. Desde 2027-01-02, um método certo que não esteja no modelo também conta: a conta refaz-se com outros dados (`app/lib/physicsDerivation.js`). Regras, fonte, medidas e limites em `docs/FQA_STEPWISE_GRADING.md`. Antes de mexer no corretor, escrever primeiro resoluções novas e registar quantas passam à primeira. Mudar um modelo é mudar a política de correção: exige nova revisão no registo `content/reviews/ai/physics-chemistry-a.json`.
- **Cotações da prova 715:** 12 pontos cada problema de cálculo, 10 os outros itens, 5 problemas nos 15 obrigatórios. Para isso, no Modelo 1 um problema de ondas substitui uma explicação escrita, e os pontos que a app corrige passam de 162 para 180; no Modelo 2 continuam 170. Mantém-se tudo o resto da decisão de 2026-12-14: as explicações escritas não têm nota e o resultado nunca se apresenta em 200 pontos.

## Teacher/editorial workflow
Editorial states include prototype, pending, reviewed and blocked.
A reviewed question changed later must lose the old approval automatically via version/fingerprint integrity.
Do not silently overwrite contradictory teacher decisions.
Reverting content creates a new version and does not resurrect an old approval automatically.

## Stable pedagogy
Taxonomy:
Tema → Submatéria → Competência → Microcompetência → Tipo cognitivo → Dificuldade → Pré-requisitos.

Stable pedagogical IDs are important. Never casually rename or reuse them.
Prerequisite reasoning is central.

## Privacy
Many users may be minors. Minimize data collection.
Keep product telemetry conceptually separate from academic state.
Do not add names, emails, passwords or concrete student answers to analytics without explicit approval.

## Secrets / external services
Never commit .env, .env.local, API keys, database passwords, auth secrets or private tokens.
.env.example may contain empty placeholders only.
Never activate paid/external services or create costs without explicit approval.

## Apps nativas (Google Play e App Store)
Objetivo do product owner: publicadas nas duas lojas. **Sem prazo:** o prazo de 7 de janeiro de 2027 deixou de valer (decisão de 2026-12-12). A prioridade é a qualidade; não cortar qualidade para chegar a uma data.
- `mobile/` é um projeto Capacitor. A app da loja ainda abre https://approvamais.pt (`server.url`): um deploy do site chega logo a ela; só há nova build nas lojas quando muda algo nativo.
- **App empacotada (Fase 2, ordem do product owner de 2026-12-15: «Não quero que a app abra o site, quero que a app seja uma app normal, top. Faz o que for preciso»).** O código do site vai dentro da app e funciona sem rede (`scripts/build-mobile-web.mjs`, `mobile/scripts/packaged-config.mjs`, `app/lib/appShell.js`). Fala com o servidor em `https://aplus-exames.vercel.app` com a marca `X-APProva-App: packaged`; o servidor aceita pedidos sem Origin só com essa marca (`app/lib/server/packagedAppRequest.js`). Só substitui a app da loja depois de o product owner a testar no telemóvel (guia em `docs/operations/apps-nativas.md`). Na app empacotada, as atualizações do código passam a ir pelas lojas: o servidor tem de continuar a aceitar as versões antigas da app.
- O site deteta a app em `app/lib/nativeShell.js` (user agent `APProvaApp/1` + `window.Capacitor`). Comportamento nativo em `app/components/NativeShell.js`. No browser nada pode mudar.
- Ícones nativos: só derivados da arte bloqueada por `mobile/scripts/derive-native-icons.py`; nunca editar os originais.
- Builds: Android no GitHub Actions (`.github/workflows/android-build.yml`); iOS no Codemagic (`codemagic.yaml`). Chaves e certificados nunca no repositório.
- Cada build Android testa a app empacotada num emulador (job `android-emulator`, `mobile/e2e/`): migração sem perder progresso, sem rede, teclado, botão voltar, arranque. O login real contra produção, com uma conta fictícia criada e apagada pela app, só corre à mão (input `login_e2e`). Uma regressão aqui bloqueia a passagem da loja para a app empacotada.
- Pagamentos só pelas lojas dentro das apps (RevenueCat). Nunca mostrar nem ligar a pagamentos fora da loja dentro da app iOS.
- Detalhes: `docs/operations/apps-nativas.md`.
- **Teste fechado da Google Play (pedido do product owner, 2026-12-12):** sempre que se falar do teste fechado ou dos testadores, lembrar-lhe os passos para adicionar os emails dos testadores (secção «Teste fechado da Google Play — testadores» em `docs/operations/apps-nativas.md`). Sem o email na lista, o testador não consegue instalar.
- **Plano «app de topo» (2026-12-12):** `docs/operations/plano-app-de-topo.md` — empacotar a app no telemóvel, estudo sem rede, lembretes, vibração, som e Apronso animado. Fases 0 e 1 aprovadas em 2026-12-12; Fases 2 e 3 aprovadas em 2026-12-15; a Fase 4 (widget, login Google/Apple nativo, Premium) só começa com ordem explícita do product owner. Decisões D1–D8 na secção «Decisões do product owner — 2026-12-12». O Capacitor avisa que `server.url` (a configuração atual) não se destina a produção.

## Repository / deployment
Repository: carlosdanielriosazevedo/aplus-exames
Default branch: main
Existing Vercel project: aplus-exames
Do not create a second Vercel project.
Do not claim something is live merely because code/schema exists.

## Codex decision authority
You may autonomously handle internal engineering decisions such as refactors, bug fixes, tests, reliability, performance, analytics plumbing, internal security and code organization when product behavior is preserved.

Stop and ask before changing:
- final/public branding;
- pricing/business model;
- major student-facing UX or product direction;
- IAVE/legal/licensing policy;
- paid/external services;
- school/B2B direction;
- social-network features;
- native mobile rewrite;
- collection of new personal data from minors;
- hybrid human/machine validation policy materially.

## Operational autonomy
Codex has high autonomy for engineering work inside the `aplus-exames` repository.

For technical, reversible work confined to this repository, act autonomously instead of asking for command-by-command approval.

You may autonomously:
- inspect, create, edit, move and delete project files when required by the task;
- run terminal/PowerShell commands inside the repository;
- install and use declared project dependencies;
- add free/local development dependencies when clearly justified;
- run tests, audits, builds, linters and local development servers;
- clean generated caches/build artefacts;
- create `codex/*` branches;
- use Git normally, including add, commit, fetch, pull/rebase and push on `codex/*` branches;
- create and update Pull Requests;
- inspect CI, GitHub checks and logs;
- autonomously fix bugs, regressions, failing tests, reliability, performance, accessibility, internal security and technical debt;
- repeat implementation → testing → adversarial review → correction until the task is complete.

Do not stop merely because a test fails. Investigate, fix and rerun it.

Do not ask the product owner to manually run commands you can execute yourself.

Stop and ask before:
- merging to `main`, unless the task explicitly authorizes it;
- pushing directly to `main`;
- manually deploying to production;
- materially changing student-facing product direction or UX;
- changing final/public branding;
- changing pricing or business model;
- changing pedagogical policy;
- materially changing hybrid validation policy;
- making IAVE/legal/licensing decisions;
- activating paid/external services or creating costs;
- accessing or modifying real credentials/secrets;
- changing `.env` / `.env.local` with real values;
- collecting new personal data;
- modifying files outside `aplus-exames`;
- performing destructive actions outside the project scope.

Default rule:

**If a decision is technical, reversible and confined to the repository, decide and execute autonomously. If it affects product, pedagogy, legal, costs, personal data or production, ask first.**

## Standing merge authorization
The product owner has granted standing authorization for Codex to merge APProva+ pull requests into `main` without asking again when all of the following are true:
- the work is confined to this repository and within an already requested direction;
- required CI checks, relevant tests and the production build are green;
- the pull request has no unresolved conflicts or blocking review findings;
- the change does not cross any product, pedagogy, legal/licensing, cost, privacy, credentials or external-service boundary that otherwise requires confirmation.

This standing authorization covers normal integration work, bug fixes, content batches and technical improvements. It does not authorize bypassing failed checks, force-pushing `main`, or making decisions in the protected categories above.

## Development workflow
Use a **single rolling integration branch** for normal repository work: `codex/integration-next`.

Do not create a new task branch for every small feature, content wave, bug fix or polish pass. Reset/update `codex/integration-next` to current `main`, accumulate the next coherent batch there, open one PR, merge it, then reuse the same branch for the following batch.

Create another branch only when there is a concrete isolation reason, such as:
- a long-running experiment that must coexist with the integration flow;
- a security migration that needs independent review;
- a release/hotfix that cannot wait for the current integration batch;
- genuinely parallel work with a separate active PR.

Closed/merged task branches are disposable. The branch-hygiene workflow removes stale closed-PR branches automatically while preserving `main`, `codex/integration-next` and heads of open PRs.


Before coding:
1. Read AGENTS.md.
2. Inspect relevant code/docs.
3. Preserve current architecture unless explicitly asked otherwise.
4. Define acceptance criteria.

Before declaring completion:
1. Run relevant focused audits.
2. Run npm run syntax:audit when JS/JSX changes.
3. Run npm run technical:gate.
4. Expected result: TECHNICAL GATE: GO.
5. Report anything that could not be run; never pretend it passed.

Do not delete valid failing tests merely to get a green gate.

Automated-testing direction is documented in `docs/testing-strategy.md`. Keep custom audits for architecture/content invariants, but progressively move behavioural correctness into Vitest/React Testing Library/Playwright and isolated database/RLS integration tests.

## Current priority
Do not add major features indiscriminately.
Highest priority is a real Beta Candidate for secondary-school students:
- polish existing experience;
- mobile usability;
- onboarding → diagnostic → plan → Daily Mission reliability;
- session/reload recovery;
- hide developer/internal UI from student beta;
- clear provisional-content messaging;
- trustworthy analytics;
- no dead ends;
- no fake production claims.


## Modelo gratuito / premium (decisão do product owner, 2026-12-04)
Todas as disciplinas são grátis no ciclo base (diagnóstico, Missão diária, Rever matéria). Gratuito: 1 Missão e 1 Treino Livre por disciplina por dia, 1 Mini-exame por semana por disciplina; Rever matéria livre; Exames Completos só no premium; os pais recebem esforço no gratuito e aprendizagem no premium. Preços aceites: 7,99 €/mês, 49,99 €/ano letivo, 34,99 € fundador. Detalhes, propostas pendentes e regras invioláveis em `docs/MODELO_PREMIUM.md`. **Ainda não implementado:** não ativar limites nem pagamentos sem ordem explícita.

## Explicit deferred product commitments
These decisions were approved by the product owner and must remain visible in future planning.
Do not silently drop them when reprioritizing the Beta Candidate.

- **Animate Apronso contextually (pending):** create real mascot animations for idle/soft breathing and blinking, thinking, celebrating a correct answer, and celebrating completion. Motion must be short, meaningful and suitable for students aged 14–18, without making the experience feel childish or visually noisy. Keep assets lightweight on mobile and respect `prefers-reduced-motion`. Until those assets exist, restrained whole-image CSS motion may be used only as a temporary fallback.

Do not pivot into schools, payments, full social networking, native mobile or multi-subject expansion unless explicitly requested.

## Completion report
When finishing a task, state:
- what changed;
- files/areas affected;
- important design choices;
- tests/audits and results;
- known limitations;
- whether deployment was performed or only prepared;
- any external/manual steps still required.

Be precise about implemented vs prepared vs simulated vs tested vs live.
