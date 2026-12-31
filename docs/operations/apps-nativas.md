# Apps nativas Android e iOS (Capacitor)

Estado em 2026-12-06: **projeto criado, build Android no CI; nada submetido às lojas.**

## Como funciona
- `mobile/` é um projeto Capacitor 9 separado do site (dependências próprias em
  `mobile/package.json`; a Vercel ignora a pasta via `.vercelignore`).
- As apps abrem **https://approvamais.pt** (`server.url` em `mobile/capacitor.config.json`).
  Cada deploy do site chega logo às apps, sem nova versão nas lojas. Só é preciso nova
  build quando muda algo nativo (plugins, ícones, permissões, configuração).
- O Capacitor injeta a ponte nativa (`window.Capacitor`). O site deteta a app pelo user
  agent (`APProvaApp/1`) e pela ponte: `app/lib/nativeShell.js` e `app/components/NativeShell.js`.
- Pacote / bundle: `pt.approvamais.app`. Android minSdk 26, targetSdk 37. iOS 16+, só iPhone,
  só vertical.

## O que a app faz de diferente do site
| Comportamento | Onde |
|---|---|
| Botão voltar do Android fecha o menu ••• se estiver aberto; senão recua um ecrã; no início, a app vai para segundo plano (não fecha) | `NativeShell.js`, `StudentTop` (`chrome.js`) |
| Ícones da barra de estado claros/escuros conforme o fundo do ecrã | `NativeShell.js` (SystemBars) |
| Ecrã de abertura aprovado (o mesmo da app instalada pelo browser) | `layout.js` (classe `.nativeApp` antes da 1.ª pintura) + `launch-splash.css` |
| Links para outros sites abrem no browser dentro da app | `NativeShell.js` (Browser) |
| Gravação na conta quando a app vai para segundo plano | `NativeShell.js` → `flushCloudNow` |
| Sem cartão «Instala a APProva+» | `installPlatform.js` |
| Sem «Continuar com Google/Microsoft» até haver login nativo | `socialSignIn.js` |
| Ecrã «Sem ligação» quando o site não abre; abre a app sozinho quando o site volta a responder | `mobile/www/offline.html` (`server.errorPath`) na primeira abertura; depois, `public/offline.html` (service worker do site) |
| Áreas do entalhe e teclado | SystemBars do Capacitor (Android ponta a ponta) + `env(safe-area-inset-*)` já usado no CSS |
| Lembrete diário local (pedido depois de uma Missão concluída; hora escolhida pelo aluno) | `DailyReminderLayer.js`, `dailyReminder.js` (LocalNotifications) |
| Vibração leve ao acertar e ao concluir a Missão; som opcional (desligado por defeito) | `studyFeedback.js` (Haptics) |
| Conta → «Nesta app»: lembrete, hora, vibração e sons | `AppPreferences.js`, `devicePreferences.js` |

## Ícones e abertura
Derivados da arte aprovada por `mobile/scripts/derive-native-icons.py`, que só **lê** os
ficheiros bloqueados (AGENTS.md) e escreve cópias em `mobile/android` e `mobile/ios`.
- Android: ícone adaptativo com o `maskable-512` aprovado na zona visível do launcher (como
  o Chrome faz na app instalada); Android 12+ mostra esse ícone sobre `#01133d` ao abrir.
- iOS: AppIcon a partir de `icon_1024_fullbleed`; o ecrã de lançamento é a imagem de
  abertura aprovada.
- Os CI (GitHub Actions e Codemagic) confirmam os hashes dos ícones bloqueados antes de compilar.
- **Pendente:** o product owner confirma o ícone num telemóvel real.

## Builds
### Android — GitHub Actions (`.github/workflows/android-build.yml`)
- Corre em PRs/pushes que mexam em `mobile/**` ou no código do site (`app/**`, `public/**`; a app empacotada leva-o) e à mão (Actions → Android build → Run workflow).
- Gera sempre um APK de depuração (artefacto `approva-android-debug-N`), instalável diretamente.
- Gera o AAB assinado para a Play (artefacto `approva-android-release-N`) quando existem os
  segredos `ANDROID_UPLOAD_KEYSTORE_BASE64`, `ANDROID_UPLOAD_KEYSTORE_PASSWORD`,
  `ANDROID_UPLOAD_KEY_ALIAS`, `ANDROID_UPLOAD_KEY_PASSWORD`. `versionCode` = número da execução.
### iOS — Codemagic (`codemagic.yaml`)
- Workflow «iOS · TestFlight»: `cap sync ios`, assinatura automática, IPA e envio para o TestFlight.
- Precisa da integração «APProva ASC» (chave da API do App Store Connect) e do certificado de
  distribuição, configurados no Codemagic pelo product owner. Nenhum segredo no repositório.

## App empacotada (Fase 2) — estado e teste no telemóvel
Estado em 2026-12-15: **código feito e testado no computador; falta o teste no telemóvel.**
A app da loja continua a abrir o site até o product owner confirmar a app empacotada.

Como funciona:
- `scripts/build-mobile-web.mjs` gera `mobile/www`: build estático do site, só com o ecrã
  principal. Privacidade, Termos e «O que é apagado» abrem no site, no browser dentro da app.
  Sem service worker (a app empacotada retira o antigo).
- `mobile/scripts/packaged-config.mjs` gera a configuração Capacitor: sem `server.url`;
  Android em `https://approvamais.pt` servido pela própria app (mesma origem da app atual,
  por isso o progresso guardado no telemóvel continua lá); `CapacitorHttp` ligado.
- Servidor da API: `https://aplus-exames.vercel.app` (domínio da Vercel do mesmo projeto; tem
  de ser diferente de approvamais.pt). Os pedidos saem pelo canal nativo do telemóvel, com a
  marca `X-APProva-App: packaged` (`app/lib/appShell.js`).
- O servidor aceita pedidos sem Origin só com essa marca (`app/lib/server/packagedAppRequest.js`,
  usado pela proteção CSRF). Um site de outro domínio não consegue enviar a marca: o browser
  pede autorização CORS e o servidor não a dá. No login, o `middleware.js` dá a esses pedidos a
  origem do site, que o Neon Auth já conhece (verificado em 2026-12-15: o Neon Auth recusa
  origens desconhecidas e aceita approvamais.pt).
- Atualizações do código passam a ir pelas lojas (D7: sem atualizações diretas de código). O
  servidor tem de continuar a aceitar as versões antigas da app que ainda estejam instaladas.

CI: o job `android-packaged` de `.github/workflows/android-build.yml` gera o artefacto
`approva-android-packaged-test-N`: a app «APProva+ Teste» (`pt.approvamais.app.teste`), que se
instala **ao lado** da app da loja, sem a substituir (dados separados).

O deploy de produção com a alteração do servidor (marca da app) foi feito em 2026-12-15.

**Teste automático num emulador Android** (job `android-emulator`, `mobile/e2e/android.spec.mjs`):
corre em cada build Android e verifica, como um aluno faria:
- **migração:** instala a app que abre o site (como a da loja hoje), guarda progresso, e atualiza
  para a empacotada com o mesmo pacote e a mesma assinatura (como a atualização da Play); a
  primeira abertura é **sem rede** e com o service worker antigo ainda registado (o pior caso).
  O progresso tem de lá estar; com rede, pede para entrar na conta;
- Missão completa em modo avião e o resultado continua lá depois de fechar a app;
- tempo de abertura medido no relógio do telemóvel (primeira e segunda abertura);
- toque real no campo da nota: o teclado do Android não o pode tapar;
- botão voltar (nunca fecha a app de repente) e regresso pelo ícone;
- nenhum erro de JavaScript, nenhum crash, e a app nunca deixou de responder.
As capturas de ecrã e o relatório ficam no artefacto `approva-android-emulator-N` (e uma cópia
reduzida no registo do job, passo «Capturas no registo»). Quando um teste falha, fica também uma
captura `falha-…` e, no relatório, o que a página e o Android mostravam.

Em 29 execuções até 2026-12-31, 8 falharam por causa do próprio emulador, sem culpa da app. Desde
então (`mobile/e2e/androidHarness.mjs`):
- **aviso «Pixel Launcher isn't responding»**: tapava a app e ficava com os toques. O teste fecha-o
  no início e manda o Android fechar a app bloqueada sem aviso (`hide_error_dialogs`). Se quem
  bloqueia é a APProva+, o teste falha;
- **queda da ligação adb**: o teste recomeça, uma vez, só quando o adb confirma a queda. O
  relatório diz «ligação adb caiu · teste repetido»;
- **o site não abre à primeira** (só na app que abre o site, com a rede do emulador ainda a
  ligar-se): toca em «Tentar outra vez», como um aluno, até 3 tentativas.
Nenhuma outra falha é repetida: um teste vermelho é para investigar.

**Login real contra produção** (`mobile/e2e/android-login.spec.mjs`, só à mão: Actions → Android
build → Run workflow → marcar «login_e2e»): cria uma conta fictícia (`approva-e2e-…@example.com`,
palavra-passe gerada em cada execução e nunca guardada), confirma a sessão no servidor, o progresso
gravado na conta e a sessão depois de fechar e reabrir a app, e elimina a conta pela própria app
(Conta → Eliminar conta). Se falhar a meio, apaga a conta pelo servidor no fim. Conta uma conta
criada nas contagens anónimas do dia. Passou pela primeira vez em 2026-12-15 (build 15).

Não substitui o teste no telemóvel (Custom Tabs, Google/Microsoft, telemóvel lento, WebView
recente), mas apanha as regressões antes de chegarem a ele.

Teste no telemóvel Android:
1. GitHub → Actions → «Android build» → última execução verde → Artifacts →
   `approva-android-packaged-test-N` → extrair `app-debug.apk` → abrir no telemóvel
   (autorizar a instalação desta fonte).
2. Abrir «APProva+ Teste» com rede: abre logo, sem ecrã «Sem ligação».
3. Criar conta ou entrar com email e palavra-passe. Fechar a app (deslizar para fora) e reabrir:
   continua com sessão iniciada. **Se o login falhar, parar aqui** (travão do plano) e reportar.
4. Fazer uma Missão. No site, com a mesma conta, o progresso aparece.
5. Modo avião → abrir a app → a Missão e o Treino funcionam. Repor a rede: o progresso sobe
   para a conta (Conta → Detalhes e cópias de segurança).
6. Privacidade, Termos e «O que é apagado e o que fica» abrem no browser dentro da app; voltar
   regressa à app.
7. Botão voltar do Android recua ecrã a ecrã.
8. Conta → Detalhes e cópias de segurança → «Versão da app: …» aparece.
9. (Só com uma conta de teste) Eliminar conta → a app volta ao início com «A tua conta foi eliminada».

Depois de passar: a build da loja passa a usar a configuração empacotada (mudança pequena no
job `android`) e segue para o teste fechado. Nessa atualização pela Play, os testadores mantêm o
progresso guardado no telemóvel, mas têm de **voltar a entrar na conta uma vez** (a sessão antiga
era do site).

### Perguntas suspensas e versão mínima
Na app empacotada, uma correção de conteúdo só chega com uma versão nova na loja. Até lá:
- **Suspender uma pergunta:** acrescentar o id a `suspendedItemIds` em `app/data/contentStatus.js`
  (e atualizar `updatedAt`), PR e deploy. Em minutos, a app empacotada deixa de a mostrar no
  Diagnóstico, nas Missões, no Treino e nos exames gerados, nas três disciplinas. A lista fica
  guardada no telemóvel e vale sem rede. Aceita o id da pergunta ou o `templateId` das variantes.
- **Tirar a suspensão:** retirar o id quando a versão corrigida estiver na loja. As versões antigas
  da app continuam a escondê-la (a cópia que trazem dentro), o que é de propósito: nelas a
  pergunta ainda tem o erro.
- **Limite:** uma Missão já atribuída nesse dia (congelada) mantém as perguntas que tinha; a
  suspensão vale a partir da sessão seguinte.
- **Versão mínima:** `minAppBuild.android` / `minAppBuild.ios` (número da build da loja; no Android
  é o `versionCode` = número da execução do workflow). Abaixo dela a app mostra «Atualiza a
  APProva+» com o botão para a Google Play, e não deixa continuar. Usar só quando for
  indispensável (por exemplo, o servidor deixar de aceitar uma versão antiga). O progresso fica
  no telemóvel.
- Servido em `/api/app/content-status` (público, igual para todos, cache de 5 minutos).

Por fazer: iOS empacotado no Codemagic (mesmos dois scripts antes do `cap sync ios`); a primeira
submissão à Apple sai já empacotada.

## Lembrete diário, vibração e som (Fase 3) — estado e teste no telemóvel
Estado em 2026-12-16: **código feito, testado no computador e no emulador; falta o teste no telemóvel.**
Regras e decisões em `plano-app-de-topo.md` (Fase 3) e no AGENTS.md (2026-12-15).

Nativo:
- Plugins `@capacitor/local-notifications` e `@capacitor/haptics` (gratuitos, versões fixas em
  `mobile/package.json`). Só chegam aos alunos numa **build nova da loja**; a app atual da loja não
  os tem e não mostra nada sobre lembretes.
- Permissões que entram no Android: notificações (pedida ao aluno só quando ativa o lembrete),
  vibração, arranque do telemóvel (para repor os lembretes depois de reiniciar) e `WAKE_LOCK`.
  **A de alarmes exatos é retirada** no `AndroidManifest.xml` (`tools:node="remove"`): com ela, o
  Android 12+ abriria uma página de definições ao aluno. O lembrete pode chegar uns minutos depois
  da hora.
- Canal de notificações «Lembrete diário». Ícone pequeno: `res/drawable/ic_stat_approva.xml` (o «+»
  da marca em branco, desenhado à parte; os ícones bloqueados não mudam). Cor `#F59E0B`.
- iOS: `cap sync ios` acrescenta os dois plugins (`mobile/ios/App/CapApp-SPM/Package.swift`). O
  iPhone pede autorização da mesma forma.
- Play Console: a segurança dos dados não muda (nada sai do telemóvel). As preferências ficam só
  no telemóvel.

Teste no telemóvel (Android e iPhone):
1. Fazer a Missão de uma disciplina: no fim aparece «Queres que a app te lembre da Missão?».
   Abrir a app sem fazer a Missão nunca o mostra.
2. Escolher uma hora daqui a 3 minutos → «Ativar lembrete» → o telemóvel pede autorização →
   permitir → «Combinado: às HH:MM.».
3. Sair da app. À hora (ou uns minutos depois) chega uma notificação com a(s) disciplina(s) cuja
   Missão falta hoje. Confirmar o ícone pequeno na barra de estado (um «+» branco).
4. Tocar na notificação: abre a app nessa disciplina.
5. Fazer todas as Missões do dia: o lembrete de hoje não chega.
6. Conta → «Nesta app»: mudar a hora, desligar o lembrete (deixa de chegar), desligar a vibração
   (acertar deixa de vibrar), ligar os sons (ouve-se um som curto).
7. Recusar a autorização no passo 2: a app diz que o telemóvel não deixou; em Conta o interruptor
   fica desligado, com «As notificações estão desligadas nas definições do telemóvel.». Ligar o
   interruptor volta a pedir (depois de duas recusas o Android já não pergunta: é nas definições).
8. Reiniciar o telemóvel com o lembrete ligado: continua a chegar.

Automático: `tests/browser/native-habit-delight.spec.mjs` (ponte nativa simulada) e o teste
«lembrete diário» de `mobile/e2e/android.spec.mjs` no emulador (autorização real do Android e
notificação entregue).

## Teste fechado da Google Play — testadores
**Pedido do product owner (2026-12-12): lembrar-lhe isto sempre que se falar do teste
fechado ou dos testadores, em qualquer conversa.**

Sem o email na lista, o link de adesão diz «não disponível» e a pessoa não consegue instalar.
Quando houver emails de testadores:
1. Play Console → Testar e lançar → Testes → Testes fechados → **Alpha** → separador **Testadores**.
2. **Criar lista de correio** → nome `Testadores beta` → colar os Gmails (separados por vírgulas) → Guardar.
3. Marcar a lista e **Guardar**. Não precisa de nova revisão; tem efeito em minutos.
4. Mandar aos testadores o **link de adesão na Web**, que só aparece depois de a Google aprovar o teste.

Notas:
- O email certo é o da conta Google que a pessoa usa na **Play Store do telemóvel Android**, não
  o da conta na app. Pedir: «manda-me o Gmail que usas na Play Store do teu telemóvel Android».
- Só entram pessoas que aceitaram ser testadoras. Nunca usar emails de contas da app (privacidade,
  muitos são menores).
- Para pedir acesso à produção: pelo menos **12 testadores inscritos durante 14 dias seguidos**.
  Os 14 dias só contam depois de o teste estar aprovado e com os testadores inscritos.
- A lista «Equipa APProva+» (emails do product owner) fica sempre marcada.

## Limitações conhecidas (2026-12-06)
- Sem rede, a app da loja mostra o ecrã «Sem ligação» (não há modo offline de estudo). A app
  empacotada (secção acima) já estuda sem rede; falta o teste no telemóvel.
- A app da loja carrega o site com `server.url`, que a documentação do Capacitor diz não se destinar a produção. A app empacotada (Fase 2 de `plano-app-de-topo.md`) substitui-a depois do teste no telemóvel.
- Login Google e Entrar com a Apple ainda não existem na app (só email). Ver o plano no relatório.
- Compras (RevenueCat) ainda não estão na app.
- O Android 8–11 mostra a imagem de abertura esticada ao ecrã (imagem de fundo do tema).
- Testado: testes unitários e build do site. **Não testado em telemóveis reais** — isso é feito
  no teste fechado (lista de verificação abaixo).

## Lista de verificação em telemóvel real (Android e iPhone)
1. Abrir: abertura aprovada, sem ecrã branco; ícone correto no launcher.
2. Criar conta por email, entrar, sair, voltar a entrar: o progresso mantém-se.
3. Diagnóstico → Missão diária: botões fáceis de tocar, nada escondido pelo entalhe nem pela barra de gestos.
4. Resposta aberta: o teclado não tapa o campo nem o botão de enviar.
5. Mini-exame: responder a 2 perguntas, fechar a app (deslizar para fora), reabrir → «Continuar» volta à mesma pergunta.
6. Terminar o mini-exame e abrir a mesma conta noutro dispositivo: o resultado aparece e o XP não duplica.
7. Android: botão voltar recua ecrã a ecrã; no ecrã inicial a app vai para segundo plano.
8. Modo avião ao abrir: aparece «Sem ligação»; ao repor a rede, «Tentar outra vez» abre a app.
9. Links de Privacidade/Termos abrem e o botão de voltar regressa à app.
10. Conta → Eliminar conta funciona dentro da app.
