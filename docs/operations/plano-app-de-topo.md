# Plano: APProva+ como app de topo (opção B)

**Estado (2026-12-16):** o product owner aprovou as Fases 0 e 1 (D1) e respondeu às decisões D2–D8 (secção 6).
A Fase 0 está feita e publicada; da Fase 1, o ponto 1 está feito e o ponto 4 foi largado (decisão de 2026-12-15).
**Fase 2 aprovada pelo product owner em 2026-12-15**
(«Não quero que a app abra o site, quero que a app seja uma app normal, top. Faz o que for preciso»): código feito e testado no
computador, falta o teste no telemóvel (estado abaixo). **Fase 3 aprovada em 2026-12-15** («Podes avançar!!»): código feito e
testado no computador e no emulador (estado na Fase 3). A Fase 4 só começa com ordem explícita do product owner.

**Contexto:** o product owner deixou cair o prazo de 7 de janeiro de 2027 (decisão de 2026-12-12: a prioridade é a qualidade). A app das lojas abre hoje o
site https://approvamais.pt dentro de uma WebView (`server.url` no Capacitor). Este plano leva-a a abrir logo, funcionar sem
rede, nunca perder progresso e ter o acabamento de uma app de topo, mantendo um único código para o site e para as apps.

## 1. O que «top» quer dizer aqui (critérios verificáveis)
1. **Abre logo:** a partir da segunda abertura, ecrã utilizável em menos de 1 s num Android de gama baixa (medido, não estimado).
2. **Funciona sem rede:** Missão diária, Treino Livre e Rever matéria funcionam em modo avião.
3. **Nunca perde progresso:** nem sem rede, nem ao fechar a app a meio, nem ao atualizar para uma versão nova.
4. **Traz o aluno de volta sem culpa:** lembrete diário à hora que o aluno escolhe.
5. **Dá prazer a cada resposta:** vibração, som opcional, Apronso animado, transições sem esperas.
6. **Passa na App Store** sem o risco de ser vista como «site embrulhado» (regra 4.2 da Apple).

## 2. O que já existe (levantamento do código, 2026-12-12)
- **A app já corre toda no telemóvel depois de carregada:** `app/page.js` carrega `clientApp` só no browser (`ssr:false`).
  Os motores e o conteúdo estão no JavaScript (`app/data`, ~3,6 MB de código-fonte).
- **O progresso já é guardado primeiro no telemóvel** (`localStorage`, chave `a25`) e sincronizado com a conta por
  `app/lib/cloudAutosync.js`. A escrita usa a revisão conhecida (CAS no servidor), junta o estudo dos dois lados por
  identificadores estáveis e liga o progresso a uma só conta por dispositivo. Ao ir para segundo plano, a app grava já
  (`app/components/NativeShell.js`).
- **O login usa cookies no mesmo domínio:** Neon Auth por trás de `/api/auth`. A proteção CSRF exige a mesma origem
  (`app/lib/server/csrf.js`). Todos os pedidos usam caminhos relativos (`/api/...`).
- **O service worker é mínimo:** só mostra a página «Sem ligação» (`public/sw.js`).
- **O JavaScript é pesado:** ~5,5 MB (1,3 MB comprimido) em `performance-baseline.json` (2026-10-18). Isto pesa no arranque
  num Android barato, mesmo que o código já esteja no telemóvel.
- **A app nativa usa Capacitor 9 com `server.url`.** A documentação do próprio Capacitor (`@capacitor/cli`,
  `declarations.d.ts`) diz sobre `server.url`: «This is intended for use with live-reload servers. **This is not intended
  for use in production.**»
- **O login Google está desligado nas apps** (`app/lib/socialSignIn.js`): o Google recusa o login dentro de uma WebView.

**Conclusão:** a parte que parecia mais difícil (guardar primeiro no telemóvel e sincronizar sem perder nada) já existe e tem
testes. As partes difíceis reais são outras:
- o login quando a app deixa de estar no domínio approvamais.pt;
- a mudança de origem, porque os dados locais dos testadores atuais ficam presos à origem antiga;
- as correções de conteúdo, que deixam de chegar com um deploy.

## 3. Arquitetura alvo
- **Dentro da app (empacotado):**
  - ecrãs, motores, conteúdo base e imagens, num build estático do `clientApp`;
  - abre sem pedir nada ao servidor.
- **No servidor (approvamais.pt, Vercel, o mesmo projeto):**
  - login, progresso online (`/api/cloud/state`), consentimentos, eliminar conta, reportes, contagens anónimas;
  - páginas legais.
- **No browser:** o site continua igual, com o mesmo código.
- **Correções urgentes de conteúdo sem passar pela loja:** uma lista de perguntas suspensas, servida pelo servidor e guardada
  no telemóvel, esconde uma pergunta errada em minutos. A correção definitiva segue na versão seguinte da app.
- **Atualizações de código passam a ir pela loja** (Google: horas a 1 dia; Apple: ~1 dia). É o preço desta opção.
  Serviços de atualização direta existem, mas são pagos ou exigem alojamento próprio: ficam para decisão futura (D7).

## 4. Fases

### Fase 0 — Credibilidade antes de polir (1–2 dias, depende de decisões)
1. **Índice do Progresso em Português e FQ:** hoje é percentagem simples e mostra 100 depois de 2 respostas certas, o que
   contraria «uma resposta certa nunca prova domínio». Proposta: mostrar «a recolher dados» até haver pelo menos 5 respostas
   por área (D2). É decisão pedagógica.
2. **Notação em bruto em FQ:** aparecem «W_R», «N_A» com o traço de baixo visível. Corrigir a apresentação.

**Aceitação:** nenhum índice aparece com menos evidência do que a regra aprovada; não há notação em bruto nos ecrãs de FQ.

**Estado (2026-12-14): feita e publicada.**
- Regra dos 5 respostas em `app/lib/progressEvidence.js`, usada no Progresso de Português e de FQ A e nos destaques da
  área dos pais. As repetições contam com o peso menor que já tinham na evidência.
- **Encontrado durante a Fase 0:** em FQ A as áreas do Progresso estavam erradas, não só cedo demais. A evidência era
  guardada por competência (5 linhas, cada uma usada em 6–7 domínios) e cada linha ficava com o domínio da última pergunta:
  as respostas de Elementos Químicos podiam aparecer em Energia. Passa a haver evidência por domínio
  (`domainEvidence` em `app/lib/subjectProgress.js`), com os mesmos pesos e exclusões. O progresso já guardado é
  reconstruído a partir das sessões (as últimas 100 de FQ A), por isso os testadores não perdem as áreas.
- Índices de FQ A: `app/lib/scienceNotation.js` e `app/components/ScienceText.js` mostram `N_A` como N com índice A
  em perguntas, opções, correções, critérios, exames e Rever matéria. O conteúdo não mudou (as impressões digitais
  editoriais ficam iguais).
- Testes: `tests/unit/progressEvidence.test.mjs`, `tests/unit/scienceNotation.test.mjs` (contra o banco real) e
  `tests/browser/progress-evidence-and-notation.spec.mjs`.
- **Decisões de 2026-12-13, depois da revisão da Fase 0:** uma Missão principal por disciplina por dia (antes, a primeira
  Missão do dia, em qualquer disciplina, fazia das outras treino sem evidência); o índice global de FQ A passa a usar as
  áreas das linhas. Cada sessão nova guarda `academicEvidence`, para que uma reconstrução siga a regra em vigor quando a
  sessão aconteceu. Teste de browser: `tests/browser/mission-per-subject.spec.mjs`.
- **Mais decisões de 2026-12-13:**
  - *Estimativa prudente («Opção A»):* depois das 5 respostas, cada área de Português e FQ A mostra
    (certas+2)/(respostas+4). 5 certas em 5 dão 78, não 100. O índice global é a média das áreas elegíveis, pesada
    pelas respostas, e fica entre a área mais baixa e a mais alta. Matemática A não muda.
  - *Cartões de competências de FQ A:* a percentagem usa só respostas objetivas e problemas por etapas. Os critérios
    que a correção automática marcou nas respostas abertas aparecem à parte. «Comunicação científica» tem só 3
    perguntas objetivas no banco: por decisão do product owner (opção c), não mostra percentagem, só contagens.
  - *Competição por disciplina:* o XP competitivo de disciplinas diferentes não se soma; cada disciplina tem a sua
    liga e a sua divisão (`docs/RANKINGS_DIVISOES.md`).
  - *XP por disciplina, nunca somado:* também o XP acumulado e o XP do dia são por disciplina. A Conta mostra o XP
    de cada disciplina escolhida, a área dos pais o XP de cada disciplina. A sequência continua a ser uma só.
  - *Objetivo diário = a Missão de cada disciplina:* a Missão dá sempre pelo menos 60 XP; o XP de treinos e exames
    é XP extra e não cumpre o objetivo.

### Fase 1 — Base sem rede e rapidez (~1 semana). Serve o site e a app atual; nada se perde na Fase 2.
1. **Dividir o conteúdo por disciplina:** carregar só a disciplina aberta. Medir o antes e o depois com
   `npm run performance:budget`.
2. **Estudar sem rede:**
   - um aviso discreto: «Sem rede: o progresso fica guardado neste telemóvel e sobe quando voltar»;
   - nunca terminar a sessão nem apagar dados por falta de rede;
   - contagens anónimas e reportes ficam em fila ou são descartados, sem mudar o que se recolhe.
3. **Missão diária sem rede:** a data é a local, a missão continua congelada no dia e o XP não duplica (o CAS já existe).
   Confirmar com testes.
4. **Service worker no site** (browser e app Android atual):
   - guarda o código e as imagens da versão; a página abre com rede primeiro e usa a cópia de reserva sem rede;
   - nunca guarda `/api`;
   - interruptor de emergência: `sw.js` sem cache, mais uma versão que se desregista se algo correr mal.
   - Nota: no iPhone (WKWebView) o service worker só funciona com App-Bound Domains. O iOS não precisa dele, porque sai
     já empacotado (Fase 2).
5. **Testes:** Playwright com `context.setOffline(true)`:
   - abrir a app, fazer uma Missão e repor a rede;
   - confirmar que o progresso sobe e aparece noutro contexto da mesma conta de teste fictícia;
   - nunca usar dados reais de alunos.

**Aceitação:**
- na segunda abertura sem rede, a app abre e deixa completar a Missão;
- ao voltar a rede, o progresso fica na conta;
- o JavaScript do arranque desce de forma medida (meta: metade);
- `TECHNICAL GATE: GO`.

**Decisão de 2026-12-15: o ponto 4 (service worker no site) foi largado pelo product owner.** A app empacotada
(Fase 2) já abre e estuda sem rede sem ele; no browser e na app atual da loja fica só a página «Sem ligação».

**Estado (2026-12-14): ponto 1 feito; pontos 2–5 por fazer.**
- A divisão por disciplina já existia: quem abre FQ A não descarrega Português nem Matemática A, e vice-versa.
  A medição no browser (build de produção, 390 px, todo o JavaScript descarregado até a página ficar parada)
  mostrou dois desperdícios, agora corrigidos:
  - **Com conta**, Português e FQ A descarregavam o motor e o banco de Matemática A (~1,3 MB), porque a
    sincronização da conta (`CloudSyncLayer` → `cloudApply`) importava o motor. Agora o motor só se carrega
    quando é preciso juntar progresso vindo de outro dispositivo (`loadCloudMathEngine` em
    `app/lib/cloudApply.js`); o resultado da junção é o mesmo.
  - **«Rever matéria»** de Português e FQ A vinha com o ecrã inicial. Agora só se descarrega quando o aluno a abre.
- Medição (JavaScript descarregado ao abrir; script de medição fora do repositório, guarda em
  `tests/browser/startup-subject-bundles.spec.mjs`):

  | Ao abrir | Antes | Depois |
  |---|---|---|
  | Português, com conta | 4196 KiB (949 gzip) | 2343 KiB (562 gzip), −44% |
  | FQ A, com conta | 3120 KiB (723 gzip) | 1658 KiB (444 gzip), −47% |
  | Português, sem conta | 2441 KiB | 1908 KiB, −22% |
  | FQ A, sem conta | 1364 KiB | 1224 KiB, −10% |
  | Matemática A, com conta | 2609 KiB | 2609 KiB (sem mudança) |
  | Página de entrada | 512 KiB | 512 KiB |

- **Por fazer no ponto 1:** Matemática A continua a descarregar o banco inteiro (Missões, Exames, Diagnóstico e
  piloto, ~1,2 MB) porque o motor o importa todo. Dividi-lo exige mexer no motor; fica para um passo próprio.
  Os 404 KiB do login (Neon Auth) são precisos para quem tem conta.

**Ponto 2, correção de 2026-12-16 (sem rede ao abrir, com conta):**
- Problema encontrado: se a app abria sem rede, a sessão da conta não ficava confirmada e nada voltava a tentar.
  O progresso ficava guardado no telemóvel, mas só subia para a conta depois de fechar e reabrir a app.
- Agora a app volta a confirmar a sessão sozinha (5 s, 15 s, 30 s e depois de minuto a minuto), quando a rede volta
  e quando a app volta ao primeiro plano; depois sobe o progresso, sem reabrir (`app/components/CloudSyncLayer.js`).
- O aviso «Sem ligação» passou a ser só informativo: aparece uns segundos, nunca recebe toques e não aparece nos
  ecrãs de estudo. Antes podia ficar por cima do botão «Próxima pergunta» numa Missão sem rede.
- Guarda: `tests/browser/offline-session-retry.spec.mjs`. Testado também na app empacotada no Chromium (abrir sem
  rede, fazer a Missão, voltar a rede: a sessão e o progresso sobem sem reabrir).

**D6 (medir o tempo de abertura): por fazer.** As contagens anónimas guardam-se em `funnel_daily`, que só aceita
os passos que existem; medir a duração precisa de uma migração da base de dados de produção, que fica para o
product owner aprovar.

### Fase 2 — App empacotada (~2–3 semanas; o estudo inicial pode mudar a estimativa)
1. **Estudo de viabilidade (2 dias, num ambiente de pré-visualização, nunca em produção):**
   - gerar um build estático do `clientApp` para `mobile/www`;
   - testar o login a partir da app por um de dois caminhos: (a) pedidos nativos (`CapacitorHttp`) com cookies nativos,
     sem CORS; ou (b) token de sessão no cabeçalho, se o Neon Auth o permitir (a verificar);
   - investigar se os dados locais dos testadores atuais podem passar da origem approvamais.pt para a origem da app.
   - **Travão:** se o login não funcionar de forma segura, parar e reportar ao product owner antes de continuar.
2. **Servidor:**
   - aceitar pedidos da app (`https://localhost` no Android, `capacitor://localhost` no iOS) só nas rotas necessárias
     (`/api/auth`, `/api/cloud/state`, `/api/account/*`, consentimentos, reportes);
   - CORS restrito e CSRF ajustado com uma lista explícita, nunca «qualquer origem»;
   - testes unitários para cada origem aceite e recusada.
3. **Build:**
   - um script gera `mobile/www` a partir do código do site e corre no GitHub Actions (Android) e no Codemagic (iOS);
   - `server.url` sai da configuração;
   - a versão do código aparece em Conta, para os testadores reportarem.
4. **Migração dos testadores Android (o ponto de maior risco de perder progresso):**
   - antes de publicar a versão empacotada, um deploy do site (que chega logo à app atual) força a gravação na conta e
     mostra «Progresso guardado na conta»;
   - a versão nova, sem dados locais, pede login e puxa o progresso da conta;
   - o risco que sobra é o progresso de convidado ainda sem conta (só o primeiro diagnóstico): transferir os dados se o
     estudo do passo 1 mostrar que dá; senão, avisar antes de atualizar.
   - **Se houver risco de perder progresso, adia-se** (regra do product owner).
5. **Conteúdo:**
   - lista de perguntas suspensas no servidor, guardada para uso sem rede;
   - «versão mínima da app» para pedir atualização quando for indispensável;
   - as impressões digitais editoriais continuam a valer (qualquer edição invalida a aprovação antiga).
6. **iOS:** a primeira submissão à Apple já sai empacotada (Codemagic, TestFlight).

**Aceitação:**
- instalada e com sessão iniciada, a app abre em modo avião;
- a lista de verificação em telemóvel real de `docs/operations/apps-nativas.md` passa em Android e iPhone;
- a migração foi testada com contas de teste fictícias, de ponta a ponta;
- `TECHNICAL GATE: GO`.

**Estado da Fase 2 (2026-12-15):**
- Feito: build estático (`scripts/build-mobile-web.mjs`), configuração empacotada (`mobile/scripts/packaged-config.mjs`),
  pedidos ao servidor por endereço absoluto com a marca da app (`app/lib/appShell.js`), servidor e CSRF
  (`app/lib/server/packagedAppRequest.js`, `middleware.js`), versão da app em Conta, APK de teste no CI
  (`android-packaged`). Detalhes e guia de teste: `apps-nativas.md`, «App empacotada (Fase 2)».
- Decisões técnicas: a app Android usa a origem `https://approvamais.pt` servida por ela própria (os dados locais dos
  testadores continuam lá, sem migração); o servidor da API é `https://aplus-exames.vercel.app`. No ponto 2, em vez de uma
  lista de origens com CORS, os pedidos nativos não têm Origin e trazem a marca da app (mais simples e sem CORS).
- Testado no computador: Missão completa sem rede, conta pedida com sessão terminada, arranque com a API pendurada
  (abre ao fim de 4 s), marca só nos pedidos à API, aviso de conta eliminada; servidor de ponta a ponta com um Neon Auth
  falso; Neon Auth de produção recusa origens desconhecidas e aceita approvamais.pt.
- Deploy de produção com a alteração do servidor: feito em 2026-12-15.
- **Testado num emulador Android no CI (2026-12-15)** (job `android-emulator`, `mobile/e2e/`): a app que abre o site
  atualiza para a empacotada sem perder o progresso, incluindo a primeira abertura já sem rede; Missão completa sem
  rede; arranque a frio; teclado sobre o campo da nota; botão voltar; modo avião; sem erros de JavaScript nem crashes.
  À mão (`login_e2e`), o **login real contra produção** com uma conta fictícia: criar conta, sessão no servidor,
  progresso gravado na conta, sessão depois de fechar e reabrir, eliminar a conta pela app (sessão termina e os dados
  de estudo do telemóvel são apagados). O travão do ponto 1 («se o login não funcionar de forma segura, parar») passou.
- Corrigido com o que o emulador mostrou: o aviso «Estamos a confirmar o teu progresso» piscava ao começar cada
  diagnóstico; a página de entrada pública podia aparecer um instante a quem já tinha progresso; «A preparar
  Matemática A…» ao abrir o diagnóstico (o motor passa a descarregar durante o onboarding).
- Ponto 5 feito: lista de perguntas suspensas e versão mínima da app (`app/data/contentStatus.js`,
  `/api/app/content-status`; como usar em `apps-nativas.md`). A rota nova só existe em produção depois do próximo deploy;
  até lá a app usa a lista que leva dentro.
- iOS: `codemagic.yaml` já gera a app empacotada (primeira submissão à TestFlight sai assim). Falta a conta Apple
  Developer e a configuração do Codemagic pelo product owner.
- Falta: teste do product owner no telemóvel; depois, passar a build da loja Android para a empacotada.
- Na migração, a sessão não passa (era do site): cada testador volta a entrar uma vez. O progresso local fica.

### Fase 3 — Hábito e prazer (~1–2 semanas; partes podem avançar em paralelo com a Fase 2)
1. **Lembrete diário local** (`@capacitor/local-notifications`, gratuito, sem servidor de notificações):
   - o aluno escolhe a hora e desliga com um toque;
   - não toca se a Missão do dia já está feita; no máximo 1 por dia;
   - texto útil e sem culpa, por exemplo: «A Missão de hoje tem 4 minutos.»;
   - no Android 13+ a autorização é pedida depois da primeira Missão concluída, nunca ao abrir (D3);
   - abrir a app nunca conta para a sequência (regra do produto).
2. **Vibração** (`@capacitor/haptics`): leve ao acertar, mais marcada ao concluir a Missão. Pode desligar-se.
3. **Som:** sons curtos originais (licença verificada), com interruptor (D4).
4. **Apronso animado** (compromisso pendente no AGENTS.md):
   - quatro estados: respirar e piscar, pensar, celebrar um acerto, celebrar o fim;
   - runtime web do Rive (gratuito), ficheiros leves, respeito por `prefers-reduced-motion`, sem ar infantil;
   - é preciso quem desenhe as animações (D5).
5. **Micro-animações e transições** entre ecrãs, sem bibliotecas pesadas.

**Aceitação:**
- o lembrete respeita a hora escolhida e não toca depois de a Missão estar feita;
- vibração e som obedecem às definições;
- as animações não atrasam o arranque e param com «reduzir movimento».

**Estado da Fase 3 (2026-12-16): código feito; testado no computador e no emulador Android; falta o teste no telemóvel.**
- **Lembrete diário** (`app/lib/dailyReminder.js`, `app/components/DailyReminderLayer.js`):
  - só na app (no browser não aparece nada);
  - o pedido aparece depois de uma Missão concluída, uma vez, nunca ao abrir;
  - o aluno escolhe a hora (19:00 sugerido) ou diz «Agora não»; muda a hora ou desliga em Conta → «Nesta app»;
  - uma notificação por dia, com as disciplinas cuja Missão falta; hoje só as que faltam e nenhuma se estiverem todas
    feitas. Ao concluir a última, o lembrete de hoje é cancelado e retirado da gaveta;
  - texto: «Português: a tua Missão de hoje demora 3 a 5 minutos.» ou «Ainda por fazer: A e B. Cada Missão demora 3 a
    5 minutos.»;
  - tocar no lembrete abre a app na disciplina em falta;
  - não é exato: a app não pede a autorização de alarmes exatos (retirada do manifesto), porque o Android 12+ abriria
    uma página de definições ao aluno. O Android pode atrasá-lo alguns minutos;
  - a app agenda os próximos 7 dias de cada vez que abre ou volta ao primeiro plano. **Escolha técnica:** quem não abrir
    a app durante 7 dias deixa de receber lembretes até voltar. Dá para mudar (mais dias), se o product owner quiser;
  - abrir a app ou tocar no lembrete nunca conta para a sequência.
- **Vibração** (`@capacitor/haptics`, `app/lib/studyFeedback.js`): leve ao acertar, mais marcada ao concluir a Missão.
  Ligada por defeito (D4); desliga-se em Conta.
- **Som** (D4, desligado por defeito): três sons curtos (acerto, erro, Missão concluída) gerados pela própria app, sem
  ficheiros de áudio nem licenças. Liga-se em Conta.
- **Preferências do telemóvel** (`app/lib/devicePreferences.js`, chave `approva-device-preferences`): hora do lembrete,
  vibração e som ficam só neste telemóvel, fora do progresso de estudo; não vão para a conta nem para contagens. São
  apagadas com «Eliminar conta», ao terminar sessão com limpeza e ao recomeçar do zero.
- **Apronso (D5 continua em aberto):** nada foi encomendado, comprado nem gerado. Com a arte que já existe, e só em CSS
  (o recurso temporário que o AGENTS.md permite), na app e também no site: respiração mais natural, três pontos de «a pensar» na Missão de hoje,
  um pequeno salto ao lado de «Muito bem!» e um brilho curto ao concluir. Tudo para com «reduzir movimento». **Piscar os
  olhos não é possível** com a arte atual (é uma imagem só); precisa de arte em camadas, e isso é a decisão D5.
- **Transições** (só na app): cada ecrã entra com um desvanecimento de 0,18 s (só opacidade, sem bibliotecas); para com «reduzir
  movimento».
- Testes: `tests/unit/dailyReminder.test.mjs`, `tests/unit/studyFeedbackAndPreferences.test.mjs`,
  `tests/browser/native-habit-delight.spec.mjs` (app com ponte nativa simulada e browser sem nada) e, no emulador,
  o teste «lembrete diário» de `mobile/e2e/android.spec.mjs` (pedido depois da Missão, autorização do Android,
  notificação entregue à hora escolhida, toque abre Português).
- **Nova build nas lojas:** os plugins são nativos. A app atual da loja não os tem e continua igual até à próxima build.

### Fase 4 — Depois
- **Widget no ecrã inicial** com a Missão do dia e a sequência. Exige código nativo: Kotlin/Glance no Android e WidgetKit
  no iOS, ~1 semana por plataforma.
- **Login Google e Apple nativos** (tarefa 25). Na App Store, oferecer login Google pode obrigar a oferecer também uma
  opção equivalente com proteção de privacidade, como «Iniciar sessão com a Apple» (regra 4.8; confirmar a versão em vigor).
- **Premium com RevenueCat** (tarefa 26). Obriga a refazer o questionário IARC e a segurança dos dados na Play Console.

## 5. Riscos e travões
| Risco | Travão |
|---|---|
| Perder progresso na mudança de origem | Gravação forçada antes da atualização, testes de ponta a ponta com contas fictícias; adiar se houver dúvida |
| Login fora do domínio inseguro | Estudo de 2 dias com travão; origens explícitas; testes de recusa |
| Service worker a servir código partido | Largado (2026-12-15): o site não ganha service worker novo; a app empacotada retira o antigo |
| Pergunta errada já publicada | Lista de suspensas no servidor, ativa em minutos |
| Telemóveis baratos lentos | Dividir conteúdo (Fase 1) e medir; só se continuar mau se reavalia React Native |
| Apple recusar | iOS só sai empacotado, com funções nativas reais (lembretes, vibração, sem rede) |

## 6. Decisões do product owner (respondidas em 2026-12-12)
- **D1. Plano por fases:** aprovado começar pelas Fases 0 e 1. As restantes precisam de nova ordem.
- **D2. Progresso:** sim. «A recolher dados» até pelo menos 5 respostas por área, em Português e FQ A. Desde
  2026-12-13, depois desse limiar, o valor é a estimativa prudente (certas+2)/(respostas+4).
- **D3. Lembretes:** pedir autorização depois da primeira Missão concluída; hora escolhida pelo aluno, com 19:00 sugerido;
  1 por dia, só se a Missão não estiver feita.
  *Regra decidida em 2026-12-13 (há uma Missão por disciplina):* o lembrete avisa das Missões por fazer nesse dia nas
  disciplinas que o aluno escolheu, numa só notificação com as disciplinas em falta; não aparece se estiverem todas
  feitas. Limite técnico: o lembrete fica agendado no telemóvel, por isso uma Missão feita noutro dispositivo (site)
  não o cancela até a app voltar a abrir.
- **D4. Som e vibração:** som desligado por defeito, vibração ligada.
- **D5. Animações do Apronso:** ainda sem decisão sobre quem as desenha. Nada avança nesta parte sem ordem.
- **D6. Tempo de abertura:** sim, medido de forma anónima (só duração e plataforma, sem identificadores).
- **D7. Atualizações diretas de código** (serviço pago): não.
- **D8. Notificações remotas** (Firebase/APNs): não. Os lembretes locais chegam.

## 6b. Decisões do product owner (2026-12-15)
- **Fase 2 aprovada:** «Não quero que a app abra o site, quero que a app seja uma app normal, top. Faz o que for preciso».
- **Ecrã de arranque:** fica. O product owner autorizou subi-lo até 2 s; mantém-se em 1,1 s (0,8 s + 0,3 s a desaparecer),
  porque cada décima soma a todas as aberturas e quem já tem progresso fica com a imagem de abertura até a app estar
  pronta. Subir só se o teste no telemóvel mostrar que faz falta.
- **Fase 1, ponto 4 (service worker no site):** largado.
- **Fase 3 aprovada:** «Podes avançar!!». A Fase 4 (widget, login Google/Apple nativo, Premium) não está incluída.

## 7. O que não muda
- As regras do produto: XP, sequência e rankings medem esforço; uma Missão principal por disciplina por dia (decisão de
  2026-12-13), congelada; a sequência nunca sobe por
  abrir a app nem por tocar num lembrete.
- O ícone Android bloqueado e os seus ficheiros.
- A privacidade: não se recolhe nada novo sem aprovação.
- Os pagamentos só pelas lojas dentro das apps.

## 8. Teste fechado e iOS
- O teste fechado da Google Play continua com a versão atual. A versão empacotada entra na mesma faixa (Alpha) quando a
  Fase 2 passar, e os 14 dias seguidos com 12 testadores continuam a contar.
- Para adicionar testadores, seguir a secção «Teste fechado da Google Play — testadores» em
  `docs/operations/apps-nativas.md`. Sem o email na lista, o testador não consegue instalar.
- iOS: a inscrição no Apple Developer pode avançar já (demora dias). A primeira submissão só acontece depois da Fase 2.
