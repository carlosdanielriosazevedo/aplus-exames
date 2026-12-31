// Funções partilhadas pelos testes da app Android no emulador (mobile/e2e/*.spec.mjs).
// O Playwright liga-se à WebView da app por adb; teclado, botão voltar, modo avião e capturas
// de ecrã são os do próprio Android.
import {expect,test,_android as android} from "@playwright/test";
import {execFileSync} from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import {DIAGNOSTIC_BLUEPRINT} from "../../app/data/content.js";
import {diagnosticAnchor,emptyScores,applyEvidence,dailyMissionPlan} from "../../app/lib/engine.js";

export const PKG=process.env.APPROVA_E2E_PKG||"pt.approvamais.app.teste";
export const ACTIVITY=`${PKG}/pt.approvamais.app.MainActivity`;
export const OUT=path.resolve(process.env.APPROVA_E2E_OUT||"e2e-android");
export const SITE="https://approvamais.pt";
export const API="https://aplus-exames.vercel.app";
export const GATE_HEADING="Guarda o teu plano.";

fs.mkdirSync(OUT,{recursive:true});

// Um só relatório para todos os testes da mesma execução (cada ficheiro de teste corre num
// processo próprio e acrescenta ao que já lá está).
const REPORT_FILE=path.join(OUT,"report.json");
export const report=(()=>{try{return JSON.parse(fs.readFileSync(REPORT_FILE,"utf8"))}catch{return {}}})();
export function note(key,value){
  report[key]=value;
  fs.writeFileSync(REPORT_FILE,JSON.stringify(report,null,2));
  console.log(`· ${key}:`,typeof value==="string"?value:JSON.stringify(value));
}

export function adb(...args){return execFileSync("adb",args,{encoding:"utf8",timeout:180_000})}
export function adbTry(...args){try{return adb(...args)}catch(error){return `${error.stdout||""}${error.stderr||""}`}}
// O emulador pinta com algum atraso em relação à página: sem esta espera, a captura mostrava
// o ecrã anterior.
export function shot(name){
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,900);
  const png=execFileSync("adb",["exec-out","screencap","-p"],{maxBuffer:64*1024*1024,timeout:60_000});
  fs.writeFileSync(path.join(OUT,`${name}.png`),png);
}
export function sleep(ms){return new Promise(resolve=>setTimeout(resolve,ms))}
export function deviceNowMs(){
  const value=Number(adbTry("shell","date","+%s%3N").trim());
  return Number.isFinite(value)&&value>1e12?value:null;
}
// O emulador não responde a ping; a rede ativa vê-se no próprio Android.
export function hasActiveNetwork(){
  const line=adbTry("shell","dumpsys","connectivity").split("\n").find(l=>/Active default network/i.test(l))||"";
  return !/none/i.test(line)&&/\d/.test(line);
}
export async function setOnline(online){
  adb("shell","cmd","connectivity","airplane-mode",online?"disable":"enable");
  for(let i=0;i<40;i++){
    if(hasActiveNetwork()===online){await sleep(1500);return}
    await sleep(500);
  }
  throw new Error(`modo avião ${online?"desligado":"ligado"} mas a rede continua ${online?"desligada":"ligada"}`);
}
export function foregroundPackage(){
  const out=adbTry("shell","dumpsys","activity","activities");
  const line=out.split("\n").find(l=>/topResumedActivity|mResumedActivity|ResumedActivity:/.test(l))||"";
  return line.match(/ ([\w.]+)\/[\w.$]+/)?.[1]||null;
}
export function pidOf(){return adbTry("shell","pidof",PKG).trim()||null}

let device=null;
let currentPage=null;
export const pageErrors=[];
export const consoleErrors=[];
// Pedidos que falharam (endereço sem parâmetros e estado): um 404 dentro da app empacotada é
// quase sempre um ficheiro ou uma rota que não foi para dentro da app.
export const httpErrors=[];
// Os pedidos GET à API passam pelo proxy do Capacitor (/_capacitor_http_interceptor_?u=…):
// mostra o endereço verdadeiro.
const shortUrl=url=>{try{
  let u=new URL(url);
  const inner=u.pathname==="/_capacitor_http_interceptor_"&&u.searchParams.get("u");
  if(inner)u=new URL(inner);
  return `${u.origin}${u.pathname}`;
}catch{return String(url).slice(0,200)}};
export function currentDevice(){return device}
export function watch(page,label){
  page.on("pageerror",error=>pageErrors.push(`${label}: ${error.message}`));
  page.on("console",message=>{if(message.type()==="error")consoleErrors.push(`${label}: ${message.text()}`)});
  page.on("response",response=>{if(response.status()>=400)httpErrors.push(`${label}: ${response.status()} ${shortUrl(response.url())}`)});
  page.on("requestfailed",request=>httpErrors.push(`${label}: ${request.failure()?.errorText||"falhou"} ${shortUrl(request.url())}`));
}

export async function stopApp(){
  adb("shell","am","force-stop",PKG);
  for(let i=0;i<40&&device.webViews().some(w=>w.pkg()===PKG);i++)await sleep(250);
}

// Abre a app a frio e devolve a página da WebView, já ligada aos registos de erros.
export async function launch(label){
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
  const page=currentPage=await webview.page();
  watch(page,label);
  return {page,nativeMs:Number.isFinite(nativeMs)?nativeMs:null,launchedAt:before};
}

// Só para a app que abre o site: depende da rede do emulador, que no arranque ainda pode estar a
// ligar-se. Faz o que um aluno faria («Tentar outra vez») e regista o que estava no ecrã.
export async function waitSite(page,ready){
  for(let attempt=1;;attempt++){
    try{await expect(ready).toBeVisible({timeout:45_000});return}
    catch(error){
      note(`site · tentativa ${attempt} sem abrir`,await pageSummary());
      if(attempt===3)throw error;
      const retry=page.getByRole("button",{name:"Tentar outra vez",exact:true});
      if(await retry.isVisible().catch(()=>false))await retry.click();
      else await page.reload().catch(()=>{});
    }
  }
}

// Tempo até ao primeiro conteúdo, no relógio do telemóvel (desde o toque no ícone).
export async function startupTiming(page,launchedAt){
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
export function webviewBounds(){
  adbTry("shell","uiautomator","dump","/sdcard/approva-ui.xml");
  const xml=adbTry("shell","cat","/sdcard/approva-ui.xml");
  const match=xml.match(/class="android\.webkit\.WebView"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/);
  return match?{left:+match[1],top:+match[2],right:+match[3],bottom:+match[4]}:null;
}

// Ecrã do Android (uiautomator), para o que não é da página: diálogos do sistema e a gaveta
// de notificações. Só adb, sem o controlador do Playwright.
export function uiNodes(){
  adbTry("shell","uiautomator","dump","/sdcard/approva-ui.xml");
  const xml=adbTry("shell","cat","/sdcard/approva-ui.xml");
  return (xml.match(/<node [^>]*>/g)||[]).map(node=>{
    const attr=name=>node.match(new RegExp(` ${name}="([^"]*)"`))?.[1]||"";
    const b=attr("bounds").match(/\[(\d+),(\d+)\]\[(\d+),(\d+)\]/);
    return {text:attr("text"),res:attr("resource-id"),pkg:attr("package"),desc:attr("content-desc"),
      x:b?Math.round((+b[1]+ +b[3])/2):null,y:b?Math.round((+b[2]+ +b[4])/2):null};
  });
}
// Espera por um elemento do ecrã do Android (id e/ou texto) e devolve-o, ou null.
export async function waitUiNode(match,timeoutMs=20_000){
  const end=Date.now()+timeoutMs;
  while(Date.now()<end){
    const node=uiNodes().find(n=>n.x!==null&&match(n));
    if(node)return node;
    await sleep(1000);
  }
  return null;
}
export function tapUiNode(node){adb("shell","input","tap",String(node.x),String(node.y))}
// Resumo do ecrã para o relatório (textos e ids visíveis).
export function uiSummary(){
  return uiNodes().filter(n=>n.text||n.res).map(n=>`${n.pkg.split(".").at(-1)}:${n.res.split("/").at(-1)||"-"}:${n.text.slice(0,40)}`).slice(0,40);
}

// Avisos do Android por cima do ecrã («Pixel Launcher isn't responding»): são de outra app do
// emulador, mas tapam a nossa e ficam com os toques. Devolve os processos de que se queixam.
export function systemDialogs(){
  const windows=adbTry("shell","dumpsys","window","windows");
  return [...new Set([...windows.matchAll(/Application (?:Not Responding|Error): ([\w.]+)/gu)].map(match=>match[1]))];
}
// Fecha-os. Se um for sobre a APProva+, não é ruído do emulador: é a app que falhou.
export async function closeSystemDialogs(){
  for(let i=0;i<5;i++){
    const processes=systemDialogs();
    if(processes.includes(PKG))throw new Error("a APProva+ falhou ou deixou de responder: o Android mostrou um aviso");
    if(!processes.length)return;
    note("aviso do Android fechado",processes);
    adbTry("shell","am","broadcast","-a","android.intent.action.CLOSE_SYSTEM_DIALOGS");
    await sleep(1500);
  }
  throw new Error(`aviso do Android que não fecha: ${uiSummary().join(" | ")}`);
}
// Vezes que a app deixou de responder desde o arranque do emulador (registo do Android).
export function appNotResponding(){
  return adbTry("logcat","-d","-b","events","-s","am_anr").split("\n").filter(line=>line.includes(PKG));
}

// Toque real no ecrã (abre o teclado do Android), a partir da posição do elemento na página.
export async function tapElement(page,locator){
  await locator.scrollIntoViewIfNeeded();
  await sleep(300);
  const box=await locator.boundingBox();
  if(!box)throw new Error("elemento sem posição no ecrã");
  const dpr=await page.evaluate(()=>window.devicePixelRatio||1);
  await closeSystemDialogs();
  let bounds=webviewBounds();
  for(let i=0;i<3&&!bounds;i++){await sleep(1000);bounds=webviewBounds()}
  if(!bounds)throw new Error(`a app não está à vista; no ecrã: ${uiSummary().join(" | ")}`);
  const x=Math.round(bounds.left+(box.x+box.width/2)*dpr);
  const y=Math.round(bounds.top+(box.y+box.height/2)*dpr);
  note("webview · toque",{bounds,dpr,box:{x:Math.round(box.x),y:Math.round(box.y),w:Math.round(box.width),h:Math.round(box.height)},x,y});
  // Um toque fora da WebView cairia na barra de navegação do Android (voltar/início).
  if(y<bounds.top||y>bounds.bottom||x<bounds.left||x>bounds.right)throw new Error(`toque fora da app: ${x},${y}`);
  adb("shell","input","tap",String(x),String(y));
}

export function mathState(){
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

// Matemática A e Português, os dois com diagnóstico feito e a Missão de hoje por fazer
// (lembrete diário: a notificação de hoje fica com Português depois da Missão de Matemática A).
export function mathAndPortugueseState(){
  const now=Date.now();
  const state=mathState();
  state.selectedSubjectIds=["math-a","portuguese"];
  state.subjectSettings.portuguese={profileConfigured:true,curriculumConfigured:true,recentGrade:14,examTiming:"thisYear",goal:16};
  state.subjectProgress={portuguese:{subjectId:"portuguese",version:4,diagnosticDone:true,diagnosticCompletedAt:now-3*24*60*60*1000,
    sessions:[],missionHistory:[],competence:{},errorPatterns:{},errorMemoryVersion:1,lastPosition:null,lastActivityAt:now-3*24*60*60*1000}};
  return state;
}

// Hora do telemóvel (HH:MM) daqui a `minutes` minutos, ou null se passar a meia-noite.
export function deviceTimeIn(minutes){
  const [h,m,sec]=adb("shell","date","+%H:%M:%S").trim().split(":").map(Number);
  let total=h*60+m+minutes+(sec>40?1:0);
  if(total>=24*60)return null;
  return `${String(Math.floor(total/60)).padStart(2,"0")}:${String(total%60).padStart(2,"0")}`;
}

export async function dismissIntro(page){
  for(const name of ["Saltar explicação","Agora não · ver a Home"]){
    const button=page.getByRole("button",{name,exact:true});
    if(await button.isVisible().catch(()=>false)){await button.click();await sleep(400)}
  }
}

export async function completeMission(page){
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

// O que a app mostrava (a página pode já não responder).
async function pageSummary(){
  if(!currentPage||currentPage.isClosed())return "página fechada";
  const read=currentPage.evaluate(()=>({url:location.href,texto:document.body?.innerText?.replace(/\s+/g," ").slice(0,300)||""}));
  return Promise.race([read,sleep(5000).then(()=>"sem resposta")]).catch(error=>`erro: ${error.message.split("\n")[0]}`);
}
// Quando um teste falha: captura e resumo do ecrã, que ficam no registo do job.
export async function noteFailure(title){
  const name=title.split(":")[0];
  try{shot(`falha-${name.normalize("NFD").replace(/[^\w]+/gu,"-")}`)}catch{}
  note(`falha · ${name}`,{pagina:await pageSummary(),primeiroPlano:foregroundPackage(),avisos:systemDialogs(),ecra:uiSummary()});
}

// A ligação adb ao emulador cai de vez em quando (2 em 28 execuções até 2026-12-31) e volta logo,
// mas o Playwright perde a app a meio. Só nesse caso, confirmado pelo adb (cada ligação tem o seu
// número), o teste recomeça, uma vez. Qualquer outra falha conta à primeira.
const adbConnection=()=>{adbTry("wait-for-device");return adbTry("devices","-l").match(/transport_id:(\d+)/)?.[1]||null};
async function adbDropped(connection){
  for(let i=0;i<5;i++){ // o adb pode demorar um instante a mostrar a ligação nova
    if(adbConnection()!==connection)return true;
    await sleep(1000);
  }
  return false;
}
export function onDevice(run){
  return async()=>{
    const connection=adbConnection();
    try{return await run()}
    catch(error){
      if(!await adbDropped(connection))throw error;
      note("ligação adb caiu · teste repetido",{teste:test.info().title,erro:error.message.replace(/\u001b\[\d+m/g,"").split("\n")[0]});
    }
    test.info().setTimeout(2*test.info().timeout);
    await connectDevice();
    await run();
  };
}

// Liga ao emulador e prepara-o (sem animações; teclado do ecrã mesmo com teclado físico).
export async function connectDevice(){
  await device?.close().catch(()=>{});
  [device]=await android.devices({omitDriverInstall:true});
  if(!device)throw new Error("nenhum emulador ligado ao adb");
  device.setDefaultTimeout(60_000);
  note("dispositivo",{modelo:device.model(),android:adb("shell","getprop","ro.build.version.release").trim(),
    sdk:adb("shell","getprop","ro.build.version.sdk").trim(),
    webview:(adbTry("shell","dumpsys","package","com.google.android.webview").match(/versionName=(\S+)/)||[])[1]||null});
  adb("shell","settings","put","global","window_animation_scale","0");
  adb("shell","settings","put","global","transition_animation_scale","0");
  adb("shell","settings","put","global","animator_duration_scale","0");
  adbTry("shell","settings","put","secure","show_ime_with_hard_keyboard","1");
  // Uma app do emulador que bloqueie é fechada, sem aviso por cima do ecrã. Se for a APProva+, o
  // teste «sem falhas» encontra-a no registo do Android (appNotResponding).
  adb("shell","settings","put","global","hide_error_dialogs","1");
  adbTry("logcat","-b","events","-G","2M");
  await closeSystemDialogs();
  return device;
}

// Guarda os registos do Android e fecha a ligação.
export async function finishDevice(prefix=""){
  fs.writeFileSync(path.join(OUT,`${prefix}logcat-crash.txt`),adbTry("logcat","-d","-b","crash"));
  fs.writeFileSync(path.join(OUT,`${prefix}logcat.txt`),adbTry("logcat","-d","-t","4000"));
  note(`${prefix}erros de página`,pageErrors);
  note(`${prefix}erros na consola`,consoleErrors);
  note(`${prefix}pedidos falhados`,httpErrors);
  await device?.close().catch(()=>{});
}
