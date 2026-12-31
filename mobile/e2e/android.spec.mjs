// APProva+ num emulador Android: a app empacotada (Fase 2) testada como um aluno a usaria.
//
// Corre no job android-emulator de .github/workflows/android-build.yml (funções comuns em
// androidHarness.mjs).
//
// Variáveis: APPROVA_WEB_APK (app que abre o site, como a da loja hoje), APPROVA_PACKAGED_APK
// (app empacotada), as duas com o mesmo applicationId e a mesma assinatura, para a segunda ser
// uma atualização da primeira; APPROVA_E2E_OUT (pasta das capturas e do relatório).
import {test,expect} from "@playwright/test";
import {
  ACTIVITY,GATE_HEADING,PKG,SITE,
  adb,adbTry,appNotResponding,completeMission,connectDevice,deviceTimeIn,dismissIntro,finishDevice,foregroundPackage,launch,
  mathAndPortugueseState,mathState,note,noteFailure,onDevice,pageErrors,pidOf,setOnline,shot,sleep,startupTiming,stopApp,
  tapElement,tapUiNode,uiSummary,waitSite,waitUiNode
} from "./androidHarness.mjs";

const WEB_APK=process.env.APPROVA_WEB_APK;
const PACKAGED_APK=process.env.APPROVA_PACKAGED_APK;

test.beforeAll(async()=>{
  if(!WEB_APK||!PACKAGED_APK)throw new Error("faltam APPROVA_WEB_APK e APPROVA_PACKAGED_APK");
  await connectDevice();
});

test.afterEach(async({},testInfo)=>{if(testInfo.status!==testInfo.expectedStatus)await noteFailure(testInfo.title)});

test.afterAll(async()=>{await finishDevice()});

test("migração: a app que abre o site atualiza para a empacotada sem perder o progresso",onDevice(async()=>{
  adbTry("uninstall",PKG);
  await setOnline(true);
  adb("install",WEB_APK);

  // 1. Hoje: a app abre o site e guarda o progresso no telemóvel (origem approvamais.pt).
  let {page}=await launch("site");
  await waitSite(page,page.getByRole("button",{name:/Descobrir o meu nível/u}));
  expect(page.url().startsWith(`${SITE}/`)).toBeTruthy();
  const state=mathState();
  await page.evaluate(state=>{
    localStorage.setItem("a25",JSON.stringify(state));
    localStorage.setItem("approva-e2e-migracao","progresso-antes-da-atualizacao");
  },state);
  await page.reload();
  await expect(page.locator(".adaptivePath").or(page.getByRole("heading",{name:GATE_HEADING}))).toBeVisible({timeout:60_000});
  // O site regista o service worker (página «Sem ligação»): os testadores têm-no instalado.
  const swControlled=await page.evaluate(async()=>{
    if(!("serviceWorker" in navigator))return "sem suporte";
    await Promise.race([navigator.serviceWorker.ready,new Promise(r=>setTimeout(r,20_000))]);
    return (await navigator.serviceWorker.getRegistrations()).length;
  });
  note("migração · service workers registados na app antiga",swControlled);
  shot("01-app-antiga-site");

  // 2. Atualização (como a da Play) e primeira abertura SEM rede: o pior caso.
  await stopApp();
  adb("install","-r",PACKAGED_APK);
  await setOnline(false);
  ({page}=await launch("empacotada-1a-abertura-sem-rede"));
  await expect(page.locator(".adaptivePath")).toBeVisible({timeout:60_000});
  await expect(page.getByText("Sem ligação",{exact:false})).toHaveCount(0);
  const shell=await page.evaluate(async()=>{const r=await fetch("/approva-shell.json",{cache:"no-store"});return r.ok?r.json():{status:r.status}});
  expect(shell.shell,"o código vem de dentro da app").toBe("packaged");
  const kept=await page.evaluate(()=>({sentinel:localStorage.getItem("approva-e2e-migracao"),a25:JSON.parse(localStorage.getItem("a25")||"null")}));
  expect(kept.sentinel).toBe("progresso-antes-da-atualizacao");
  expect(kept.a25?.diagnosticDone).toBe(true);
  expect(kept.a25?.selectedSubjectIds).toEqual(["math-a"]);
  await dismissIntro(page);
  shot("02-empacotada-primeira-abertura-sem-rede");
  await sleep(2000);
  const swLeft=await page.evaluate(async()=>"serviceWorker" in navigator?(await navigator.serviceWorker.getRegistrations()).length:0);
  expect(swLeft,"a app empacotada retira o service worker do site").toBe(0);
  note("migração · progresso local mantido",{sentinela:kept.sentinel,diagnostico:kept.a25?.diagnosticDone,xp:kept.a25?.xp});

  // 3. Com rede e sem sessão (a sessão antiga era do site): pede para entrar na conta.
  await stopApp();
  await setOnline(true);
  ({page}=await launch("empacotada-com-rede"));
  await expect(page.getByRole("heading",{name:GATE_HEADING})).toBeVisible({timeout:60_000});
  shot("03-empacotada-com-rede-pede-conta");

  // 4. Missão inteira sem rede, e o resultado continua lá depois de fechar a app.
  await stopApp();
  await setOnline(false);
  ({page}=await launch("missao-sem-rede"));
  await expect(page.locator(".adaptivePath")).toBeVisible({timeout:60_000});
  await dismissIntro(page);
  await completeMission(page);
  // Fase 3: depois da Missão concluída, a app pergunta (uma vez) pelo lembrete diário.
  // Aqui o aluno diz «Agora não» (o caminho do «sim» está no teste do lembrete).
  const reminderAsk=page.getByRole("dialog",{name:"Queres que a app te lembre da Missão?"});
  await expect(reminderAsk).toBeVisible({timeout:10_000});
  await reminderAsk.getByRole("button",{name:"Agora não",exact:true}).click();
  await expect(reminderAsk).toHaveCount(0);
  shot("04-missao-concluida-sem-rede");
  await stopApp();
  ({page}=await launch("depois-da-missao"));
  await expect(page.locator(".adaptivePath")).toBeVisible({timeout:60_000});
  await dismissIntro(page);
  await expect(page.locator(".adaptivePath").getByText("MISSÃO CONCLUÍDA",{exact:true})).toBeVisible({timeout:20_000});
  shot("05-home-depois-da-missao");
  await setOnline(true);
}));

test("instalação nova: abre logo, teclado, botão voltar e sem rede",onDevice(async()=>{
  await stopApp();
  adbTry("uninstall",PKG);
  await setOnline(true);
  adb("install",PACKAGED_APK);

  // Primeira abertura (a frio): tempo até ao conteúdo.
  let {page,nativeMs,launchedAt}=await launch("nova");
  const start=page.getByRole("button",{name:/Descobrir o meu nível/u});
  await expect(start).toBeVisible({timeout:60_000});
  note("arranque · primeira abertura",{nativeMs,...await startupTiming(page,launchedAt)});
  shot("10-entrada");

  // Segunda abertura (a frio): é a que conta para «abre logo».
  await stopApp();
  ({page,nativeMs,launchedAt}=await launch("nova-2a"));
  await expect(page.getByRole("button",{name:/Descobrir o meu nível/u})).toBeVisible({timeout:60_000});
  const second={nativeMs,...await startupTiming(page,launchedAt)};
  note("arranque · segunda abertura",second);
  if(second.tapToMainContentMs!==null)expect(second.tapToMainContentMs,"conteúdo principal no emulador").toBeLessThan(8000);

  // Onboarding até à nota: o campo continua visível com o teclado aberto.
  await page.getByRole("button",{name:/Descobrir o meu nível/u}).click();
  await page.getByRole("button",{name:/^Matemática A\b/u}).click();
  await page.getByRole("button",{name:"Continuar",exact:true}).click();
  await page.getByRole("button",{name:"Já terminei o secundário",exact:true}).click();
  const grade=page.getByRole("textbox",{name:/Nota recente de/u});
  await expect(grade).toBeVisible();
  await tapElement(page,grade);
  await sleep(2500);
  adb("shell","input","text","14");
  await sleep(800);
  const keyboard=/mInputShown=true|isInputViewShown=true/.test(adbTry("shell","dumpsys","input_method"));
  shot("11-teclado-aberto-nota");
  note("teclado · depois do toque",{primeiroPlano:foregroundPackage(),processo:pidOf(),paginaFechada:page.isClosed()});
  const visibility=await grade.evaluate(el=>{
    const r=el.getBoundingClientRect();
    const vv=window.visualViewport;
    const bottom=vv?vv.offsetTop+vv.height:window.innerHeight;
    return {top:Math.round(r.top),bottom:Math.round(r.bottom),viewportBottom:Math.round(bottom),innerHeight:window.innerHeight,value:el.value,focused:document.activeElement===el};
  });
  note("teclado · campo da nota",{keyboard,...visibility});
  expect(visibility.focused,"o toque abriu o campo").toBe(true);
  expect(visibility.value).toBe("14");
  expect(visibility.bottom,"campo da nota escondido pelo teclado").toBeLessThanOrEqual(visibility.viewportBottom);
  adb("shell","input","keyevent","KEYCODE_BACK"); // fecha o teclado
  await sleep(800);

  await page.getByRole("button",{name:/Continuar para a matéria de Matemática A/u}).click();
  await page.getByRole("button",{name:"Continuar",exact:true}).click();
  await dismissIntro(page);
  await expect(page.getByRole("button",{name:"Aprender",exact:true})).toHaveAttribute("aria-current","page",{timeout:30_000});
  shot("12-home-depois-do-onboarding");

  // Diagnóstico: a primeira pergunta. Regista os ecrãs intermédios que chegam a ser desenhados
  // (o observador corre depois de cada alteração, por isso não vê o que muda antes de pintar).
  await page.evaluate(()=>{
    const seen=window.__approvaSeen=[];
    const check=()=>{
      const text=document.body.innerText||"";
      if(text.includes("Estamos a confirmar o teu progresso")&&!seen.includes("aviso de recuperação"))seen.push("aviso de recuperação");
      if(text.includes("A preparar Matemática A")&&!seen.includes("a preparar Matemática A"))seen.push("a preparar Matemática A");
    };
    new MutationObserver(check).observe(document.body,{childList:true,subtree:true,characterData:true});
  });
  await page.locator(".adaptivePath").getByRole("button",{name:/Começar diagnóstico/iu}).click();
  await page.getByRole("button",{name:"Começar diagnóstico",exact:true}).click();
  await expect(page.locator(".questionContext")).toBeVisible({timeout:30_000});
  shot("13-diagnostico-pergunta");
  const seen=await page.evaluate(()=>window.__approvaSeen);
  note("diagnóstico · ecrãs intermédios vistos",seen);
  expect(seen,"o aviso de recuperação não pode piscar num diagnóstico normal").not.toContain("aviso de recuperação");

  // Botão voltar do Android: recua dentro da app, nunca a fecha de repente.
  const backTrail=[];
  for(let i=0;i<8;i++){
    adb("shell","input","keyevent","KEYCODE_BACK");
    await sleep(1200);
    const fg=foregroundPackage();
    const where=fg===PKG?await page.evaluate(()=>document.querySelector("h1,h2")?.textContent?.trim().slice(0,60)||"").catch(()=>"?"):null;
    backTrail.push({fg,where});
    if(fg!==PKG)break;
    if(i===0)shot("14-depois-de-voltar");
  }
  note("botão voltar",backTrail);
  expect(backTrail[0].fg,"o primeiro «voltar» não pode sair da app").toBe(PKG);
  expect(pidOf(),"a app foi para segundo plano, não morreu").not.toBeNull();

  // Volta pelo ícone: continua onde estava (não recomeça).
  adb("shell","am","start","-n",ACTIVITY);
  await sleep(2500);
  expect(foregroundPackage()).toBe(PKG);
  shot("15-regresso-pelo-icone");

  // Sem rede, a frio: abre e mostra o que o aluno já fez.
  await stopApp();
  await setOnline(false);
  ({page}=await launch("nova-sem-rede"));
  await expect(page.getByRole("button",{name:"Aprender",exact:true}).or(page.locator(".sessionTop"))).toBeVisible({timeout:60_000});
  // Quem já tem progresso nunca vê a página de entrada pública ao abrir (layout.js).
  expect(await page.evaluate(()=>document.documentElement.classList.contains("returningStudent")),"arranque de quem já tem progresso").toBe(true);
  await sleep(800);
  shot("16-sem-rede-a-frio");
  await setOnline(true);
}));

test("lembrete diário: pedido depois da Missão, autorização do Android e notificação entregue",onDevice(async()=>{
  await stopApp();
  adb("shell","pm","clear",PKG);
  // Sem rede (e sem sessão): a app abre na Home com o progresso deste telemóvel.
  await setOnline(false);
  let {page}=await launch("lembrete");
  await page.evaluate(state=>localStorage.setItem("a25",JSON.stringify(state)),mathAndPortugueseState());
  await page.reload();
  await expect(page.locator(".adaptivePath")).toBeVisible({timeout:60_000});
  await dismissIntro(page);
  // Ao abrir: nunca se pergunta pelo lembrete.
  await sleep(2000);
  await expect(page.getByText("Queres que a app te lembre da Missão?")).toHaveCount(0);
  await completeMission(page);

  const ask=page.getByRole("dialog",{name:"Queres que a app te lembre da Missão?"});
  await expect(ask).toBeVisible({timeout:10_000});
  const time=deviceTimeIn(3);
  note("lembrete · hora escolhida no teste",time);
  if(!time){note("lembrete · entrega","não testada: passaria a meia-noite");return}
  await ask.locator('input[type="time"]').fill(time);
  shot("20-pedido-do-lembrete");
  note("lembrete · autorização antes do pedido",await page.evaluate(async()=>{
    try{return (await window.Capacitor.Plugins.LocalNotifications.checkPermissions())?.display}catch(error){return `erro: ${error?.message||error}`}
  }));
  await ask.getByRole("button",{name:"Ativar lembrete",exact:true}).click();

  // Autorização de notificações do Android 13+: o diálogo do próprio sistema.
  const allow=await waitUiNode(n=>/permission_allow_button$/u.test(n.res)||/^(Allow|Permitir)$/iu.test(n.text),25_000);
  if(allow){
    shot("21-autorizacao-do-android");
    note("lembrete · diálogo de autorização",{texto:allow.text,id:allow.res});
    tapUiNode(allow);
  }else{
    shot("21-sem-dialogo-de-autorizacao");
    note("lembrete · diálogo de autorização","não apareceu");
    note("lembrete · ecrã do Android",uiSummary());
    note("lembrete · página",await page.locator(".reminderSheet h2").allTextContents().catch(error=>String(error)));
  }
  await expect(page.getByRole("dialog",{name:`Combinado: às ${time}.`})).toBeVisible({timeout:15_000});
  await page.getByRole("button",{name:"Continuar",exact:true}).click();

  const alarms=adbTry("shell","dumpsys","alarm").split("\n").filter(line=>line.includes(PKG)).length;
  const channel=/lembrete-diario/.test(adbTry("shell","dumpsys","notification"));
  const exactAlarm=adbTry("shell","dumpsys","package",PKG).includes("SCHEDULE_EXACT_ALARM");
  note("lembrete · agendado",{linhasDeAlarme:alarms,canal:channel,autorizacaoAlarmeExato:exactAlarm});
  expect(alarms,"alarmes do lembrete agendados").toBeGreaterThan(0);
  expect(exactAlarm,"a app não pede alarmes exatos").toBe(false);

  // O aluno sai da app. À hora escolhida chega uma notificação, só com Português (a Missão de
  // Matemática A de hoje já está feita).
  adb("shell","input","keyevent","KEYCODE_HOME");
  // O lembrete não é exato (sem autorização de alarmes exatos): o Android pode atrasá-lo um
  // pouco, por isso espera-se até 7 minutos.
  let delivered="";
  for(let i=0;i<84&&!delivered;i++){
    await sleep(5000);
    const dump=adbTry("shell","dumpsys","notification","--noredact");
    delivered=dump.split(/\n\s*NotificationRecord/u).find(part=>part.includes(`pkg=${PKG}`)&&/id=41\d\d\b|Missão de hoje/u.test(part))||"";
  }
  note("lembrete · notificação entregue",delivered?delivered.replace(/\s+/gu," ").slice(0,900):"não chegou em 7 minutos");
  expect(delivered,"a notificação do lembrete chegou").not.toBe("");
  expect(delivered).toContain("Português: a tua Missão de hoje demora 3 a 5 minutos.");
  expect(delivered).not.toContain("Matemática A:");
  adbTry("shell","cmd","statusbar","expand-notifications");
  await sleep(1500);
  shot("22-lembrete-na-gaveta");

  // Tocar no lembrete abre a app em Português (a disciplina em falta).
  let opened="não";
  const entry=await waitUiNode(n=>/Missão de hoje|Português: a tua Missão/u.test(n.text),15_000);
  if(entry){
    tapUiNode(entry);
    await sleep(3000);
    opened=foregroundPackage()===PKG?"app aberta":`primeiro plano: ${foregroundPackage()}`;
  }else{
    opened="notificação não encontrada na gaveta";
    note("lembrete · gaveta",uiSummary());
  }
  adbTry("shell","cmd","statusbar","collapse");
  note("lembrete · toque na notificação",opened);
  if(opened==="app aberta"){
    await expect(page.getByText("Português adaptado ao teu percurso",{exact:false})).toBeVisible({timeout:20_000});
    shot("23-depois-de-tocar-no-lembrete");
  }
  await setOnline(true);
}));

test("sem falhas: nenhum erro de JavaScript, nenhum crash e a app nunca deixou de responder",async()=>{
  const crashes=adbTry("logcat","-d","-b","crash");
  expect(crashes.includes(PKG),`crash da app:\n${crashes}`).toBe(false);
  expect(appNotResponding(),"a app deixou de responder").toEqual([]);
  expect(pageErrors,"erros de JavaScript na app").toEqual([]);
});
