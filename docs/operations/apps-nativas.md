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
| Botão voltar do Android recua um ecrã; no início, a app vai para segundo plano (não fecha) | `NativeShell.js` |
| Ícones da barra de estado claros/escuros conforme o fundo do ecrã | `NativeShell.js` (SystemBars) |
| Ecrã de abertura aprovado (o mesmo da app instalada pelo browser) | `layout.js` (classe `.nativeApp` antes da 1.ª pintura) + `launch-splash.css` |
| Links para outros sites abrem no browser dentro da app | `NativeShell.js` (Browser) |
| Gravação na conta quando a app vai para segundo plano | `NativeShell.js` → `flushCloudNow` |
| Sem cartão «Instala a APProva+» | `installPlatform.js` |
| Sem «Continuar com Google/Microsoft» até haver login nativo | `socialSignIn.js` |
| Ecrã «Sem ligação» quando o site não abre | `mobile/www/offline.html` (`server.errorPath`) |
| Áreas do entalhe e teclado | SystemBars do Capacitor (Android ponta a ponta) + `env(safe-area-inset-*)` já usado no CSS |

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
- Corre em PRs/pushes que mexam em `mobile/**` e à mão (Actions → Android build → Run workflow).
- Gera sempre um APK de depuração (artefacto `approva-android-debug-N`), instalável diretamente.
- Gera o AAB assinado para a Play (artefacto `approva-android-release-N`) quando existem os
  segredos `ANDROID_UPLOAD_KEYSTORE_BASE64`, `ANDROID_UPLOAD_KEYSTORE_PASSWORD`,
  `ANDROID_UPLOAD_KEY_ALIAS`, `ANDROID_UPLOAD_KEY_PASSWORD`. `versionCode` = número da execução.
### iOS — Codemagic (`codemagic.yaml`)
- Workflow «iOS · TestFlight»: `cap sync ios`, assinatura automática, IPA e envio para o TestFlight.
- Precisa da integração «APProva ASC» (chave da API do App Store Connect) e do certificado de
  distribuição, configurados no Codemagic pelo product owner. Nenhum segredo no repositório.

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
- Sem rede, a app mostra o ecrã «Sem ligação» (não há modo offline de estudo).
- A app carrega o site com `server.url`, que a documentação do Capacitor diz não se destinar a produção. Plano para empacotar a app e estudar sem rede: `plano-app-de-topo.md` (proposta, à espera de aprovação).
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
