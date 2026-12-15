// APProva+ num emulador Android: a app empacotada (Fase 2) testada como um aluno a usaria.
//
// Corre no job android-emulator de .github/workflows/android-build.yml. O Playwright liga-se à
// WebView da app por adb; o teclado, o botão voltar, o modo avião e as capturas de ecrã são os
// do próprio Android (adb), não simulados no browser.
//
// Variáveis: APPROVA_WEB_APK (app que abre o site, como a da loja hoje), APPROVA_PACKAGED_APK
// (app empacotada), as duas com o mesmo applicationId e a mesma assinatura, para a segunda ser
// uma atualização da primeira; APPROVA_E2E_OUT (pasta das capturas e do relatório).
import {test,expect,_android as android} from "@playwright/test";
import {execFileSync} from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import {DIAGNOSTIC_BLUEPRINT} from "../../app/data/content.js";
import {diagnosticAnchor,emptyScores,applyEvidence,dailyMissionPlan} from "../../app/lib/engine.js";

const PKG=process.env.APPROVA_E2E_PKG||"pt.approvamais.app.teste";
const ACTIVITY=`${PKG}/pt.approvamais.app.MainActivity`;
const WEB_APK=process.env.APPROVA_WEB_APK;
const PACKAGED_APK=process.env.APPROVA_PACKAGED_APK;
const OUT=path.resolve(process.env.APPROVA_E2E_OUT||"e2e-android");
const SITE="https://approvamais.pt";
const GATE_HEADING="Guarda o teu plano.";

fs.mkdirSync(OUT,{recursive:true});

const report={};
function note(key,value){
  report[key]=value;
  fs.writeFileSync(path.join(OUT,"report.json"),JSON.stringify(report,null,2));
  console.log(`· ${key}:`,typeof value==="string"?value:JSON.stringify(value));
}

function adb(...args){return execFileSync("adb",args,{encoding:"utf8",timeout:180_000})}
function adbTry(...args){try{return adb(...args)}catch(error){return `${error.stdout||""}${error.stderr||""}`}}
function shot(name){
  const png=execFileSync("adb",["exec-out","screencap","-p"],{maxBuffer:64*1024*1024,timeout:60_000});
  fs.writeFileSync(path.join(OUT,`${name}.png`),png);
}
function sleep(ms){return new Promise(resolve=>setTimeout(resolve,ms))}
function deviceNowMs(){
  const value=Number(adbTry("shell","date","+%s%3N").trim());
  return Number.isFinite(value)&&value>1e12?value:null;
}
// O emulador não responde a ping; a rede ativa vê-se no próprio Android.
function hasActiveNetwork(){
  const line=adbTry("shell","dumpsys","connectivity").split("\n").find(l=>/Active default network/i.test(l))||"";
  return !/none/i.test(line)&&/\d/.test(line);
}
async function setOnline(online){
  adb("shell","cmd","connectivity","airplane-mode",online?"disable":"enable");
  for(let i=0;i<40;i++){
    if(hasActiveNetwork()===online){await sleep(1500);return}
    await sleep(500);
  }
  throw new Error(`modo avião ${online?"desligado":"ligado"} mas a rede continua ${online?"desligada":"ligada"}`);
}
function foregroundPackage(){
  const out=adbTry("shell","dumpsys","activity","activities");
  const line=out.split("\n").find(l=>/topResumedActivity|mResumedActivity|ResumedActivity:/.test(l))||"";
  return line.match(/ ([\w.]+)\/[\w.$]+/)?.[1]||null;
}
function pidOf(){return adbTry("shell","pidof",PKG).trim()||null}

let device;
const pageErrors=[];
const consoleErrors=[];
function watch(page,label){
  page.on("pageerror",error=>pageErrors.push(`${label}: ${error.message}`));
  page.on("console",message=>{if(message.type()==="error")consoleErrors.push(`${label}: ${message.text()}`)});
}

async function stopApp(){
  adb("shell","am","force-stop",PKG);
  for(let i=0;i<40&&device.webViews().some(w=>w.pkg()===PKG);i++)await sleep(250);
}

// Abre a app a frio e devolve a página da WebView, já ligada aos registos de erros.
async function launch(label){
  const before=deviceNowMs();
  const out=adb("shell","am","start","-W","-n",ACTIVITY);
  const nativeMs=Number(out.match(/TotalTime:\s*(\d+)/)?.[1]);
  const pid=pidOf();
  let webview=null;
  for(let i=0;i<120&&!webview;i++){
    webview=device.webViews().find(w=>w.pkg()===PKG&&(!pid||String(w.pid())===pid))||null;
    if(!webview)await sleep(500);
  }
  if(!webview)webview=await device.webView({pkg:PKG},{timeout:30_000});
  const page=await webview.page();
  watch(page,label);
  return {page,nativeMs:Number.isFinite(nativeMs)?nativeMs:null,launchedAt:before};
}

// Tempo até ao primeiro conteúdo, no relógio do telemóvel (desde o toque no ícone).
async function startupTiming(page,launchedAt){
  return page.evaluate(launchedAt=>new Promise(resolve=>{
    const out={};
    const fcp=performance.getEntriesByName("first-contentful-paint")[0];
    out.fcpMs=fcp?Math.round(fcp.startTime):null;
    let lcp=null;
    try{new PerformanceObserver(list=>{const last=list.getEntries().at(-1);if(last)lcp=last.startTime}).observe({type:"largest-contentful-paint",buffered:true})}catch{}
    setTimeout(()=>{
      out.lcpMs=lcp===null?null:Math.round(lcp);
      if(launchedAt){
        out.tapToFirstContentMs=fcp?Math.round(performance.timeOrigin+fcp.startTime-launchedAt):null;
        out.tapToMainContentMs=lcp===null?null:Math.round(performance.timeOrigin+lcp-launchedAt);
      }
      resolve(out);
    },500);
  }),launchedAt);
}

// Posição da WebView no ecrã: com WebView antiga o Capacitor põe-na abaixo da barra de estado;
// com WebView 140+ ocupa o ecrã todo e a página usa as margens seguras.
function webviewBounds(){
  adbTry("shell","uiautomator","dump","/sdcard/approva-ui.xml");
  const xml=adbTry("shell","cat","/sdcard/approva-ui.xml");
  const match=xml.match(/class="android\.webkit\.WebView"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/);
  return match?{left:+match[1],top:+match[2],right:+match[3],bottom:+match[4]}:null;
}

// Toque real no ecrã (abre o teclado do Android), a partir da posição do elemento na página.
async function tapElement(page,locator){
  const box=await locator.boundingBox();
  if(!box)throw new Error("elemento sem posição no ecrã");
  const dpr=await page.evaluate(()=>window.devicePixelRatio||1);
  const bounds=webviewBounds();
  note("webview · posição no ecrã",bounds);
  const x=Math.round((bounds?.left||0)+(box.x+box.width/2)*dpr);
  const y=Math.round((bounds?.top||0)+(box.y+box.height/2)*dpr);
  adb("shell","input","tap",String(x),String(y));
}

function mathState(){
  const now=Date.now();
  const state={goal:16,xp:60,streak:0,diagnosticDone:true,diagnosticAnswers:DIAGNOSTIC_BLUEPRINT.length,scores:emptyScores(),
    profile:{schoolYear:"Já terminei o secundário",recentGrade:14,syllabus:"most",examTiming:"thisYear",optionalTopics:[],taughtSubtopicIds:[]},
    selectedSubjectIds:["math-a"],activeSubjectId:"math-a",firstUseTourCompleted:true,onboardingSharedProfileDone:true,
    onboardingSubjectIds:[],onboardingReturnSubjectId:null,subjectOnboardingMode:null,
    subjectSettings:{"math-a":{profileConfigured:true,curriculumConfigured:true,recentGrade:14,examTiming:"thisYear",goal:16}},
    subjectProgress:{},subjectProgressModelVersion:4,pedagogicalIdVersion:1,betaMode:"internal",_stateVersion:31,_savedAt:now};
  DIAGNOSTIC_BLUEPRINT.forEach((ref,index)=>{
    const item=diagnosticAnchor(ref,2,state);
    if(item)state.scores[item.themeId]=applyEvidence(state.scores[item.themeId],item,index%3!==0,"diagnostic");
  });
  if(dailyMissionPlan(state).type==="blocked")throw new Error("estado de teste sem Missão");
  return state;
}

async function dismissIntro(page){
  for(const name of ["Saltar explicação","Agora não · ver a Home"]){
    const button=page.getByRole("button",{name,exact:true});
    if(await button.isVisible().catch(()=>false)){await button.click();await sleep(400)}
  }
}

async function completeMission(page){
  const modal=page.getByRole("button",{name:"Começar Missão →"});
  if(await modal.isVisible().catch(()=>false))await modal.click();
  else await page.locator(".adaptivePath").getByRole("button",{name:"Começar Missão",exact:true}).click();
  for(let step=0;step<25;step++){
    if(await page.getByRole("heading",{name:"Missão concluída",exact:true}).isVisible().catch(()=>false))return;
    await expect(page.getByRole("button",{name:"Responder",exact:true})).toBeVisible({timeout:30_000});
    const options=page.locator(".opts button:visible");
    if(await options.count())await options.first().click();
    else{
      const fields=page.locator('textarea:visible, input:visible:not([type="range"]):not([type="checkbox"]):not([type="radio"])');
      for(let i=0;i<await fields.count();i++)await fields.nth(i).fill("2");
    }
    await page.getByRole("button",{name:"Responder",exact:true}).click();
    const next=page.getByRole("button",{name:/^(Próxima pergunta|Ver resultado|Terminar Missão)/u});
    await expect(next.first()).toBeVisible({timeout:30_000});
    await next.first().click();
  }
  await expect(page.getByRole("heading",{name:"Missão concluída",exact:true})).toBeVisible({timeout:30_000});
}

test.beforeAll(async()=>{
  if(!WEB_APK||!PACKAGED_APK)throw new Error("faltam APPROVA_WEB_APK e APPROVA_PACKAGED_APK");
  [device]=await android.devices({omitDriverInstall:true});
  if(!device)throw new Error("nenhum emulador ligado ao adb");
  device.setDefaultTimeout(60_000);
  note("dispositivo",{modelo:device.model(),android:adb("shell","getprop","ro.build.version.release").trim(),
    sdk:adb("shell","getprop","ro.build.version.sdk").trim(),
    webview:(adbTry("shell","dumpsys","package","com.google.android.webview").match(/versionName=(\S+)/)||[])[1]||null});
  adb("shell","settings","put","global","window_animation_scale","0");
  adb("shell","settings","put","global","transition_animation_scale","0");
  adb("shell","settings","put","global","animator_duration_scale","0");
  // O emulador tem teclado físico: sem isto o Android não mostra o teclado do ecrã.
  adbTry("shell","settings","put","secure","show_ime_with_hard_keyboard","1");
});

test.afterAll(async()=>{
  const crashes=adbTry("logcat","-d","-b","crash");
  fs.writeFileSync(path.join(OUT,"logcat-crash.txt"),crashes);
  fs.writeFileSync(path.join(OUT,"logcat.txt"),adbTry("logcat","-d","-t","4000"));
  note("erros de página",pageErrors);
  note("erros na consola",consoleErrors);
  await device?.close().catch(()=>{});
});

test("migração: a app que abre o site atualiza para a empacotada sem perder o progresso",async()=>{
  adbTry("uninstall",PKG);
  await setOnline(true);
  adb("install",WEB_APK);

  // 1. Hoje: a app abre o site e guarda o progresso no telemóvel (origem approvamais.pt).
  let {page}=await launch("site");
  await expect(page.getByRole("button",{name:/Descobrir o meu nível/u})).toBeVisible({timeout:90_000});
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
  shot("04-missao-concluida-sem-rede");
  await stopApp();
  ({page}=await launch("depois-da-missao"));
  await expect(page.locator(".adaptivePath")).toBeVisible({timeout:60_000});
  await dismissIntro(page);
  await expect(page.locator(".adaptivePath").getByText("MISSÃO CONCLUÍDA",{exact:true})).toBeVisible({timeout:20_000});
  shot("05-home-depois-da-missao");
  await setOnline(true);
});

test("instalação nova: abre logo, teclado, botão voltar e sem rede",async()=>{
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
  const visibility=await grade.evaluate(el=>{
    const r=el.getBoundingClientRect();
    const vv=window.visualViewport;
    const bottom=vv?vv.offsetTop+vv.height:window.innerHeight;
    return {top:Math.round(r.top),bottom:Math.round(r.bottom),viewportBottom:Math.round(bottom),innerHeight:window.innerHeight,value:el.value,focused:document.activeElement===el};
  });
  note("teclado · campo da nota",{keyboard,...visibility});
  shot("11-teclado-aberto-nota");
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

  // Diagnóstico: a primeira pergunta.
  await page.locator(".adaptivePath").getByRole("button",{name:/Começar diagnóstico/iu}).click();
  await page.getByRole("button",{name:"Começar diagnóstico",exact:true}).click();
  await expect(page.locator(".sessionTop")).toBeVisible({timeout:30_000});
  shot("13-diagnostico-pergunta");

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
  shot("16-sem-rede-a-frio");
  await setOnline(true);
});

test("sem falhas: nenhum erro de JavaScript e nenhum crash da app",async()=>{
  const crashes=adbTry("logcat","-d","-b","crash");
  expect(crashes.includes(PKG),`crash da app:\n${crashes}`).toBe(false);
  expect(pageErrors,"erros de JavaScript na app").toEqual([]);
});
