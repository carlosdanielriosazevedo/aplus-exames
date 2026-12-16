import {test,expect} from "@playwright/test";
import {DIAGNOSTIC_BLUEPRINT} from "../../app/data/content.js";
import {diagnosticAnchor,emptyScores,applyEvidence} from "../../app/lib/engine.js";

// Fase 3 do plano «app de topo» (aprovada pelo product owner em 2026-12-15): lembrete diário,
// vibração e som, Apronso animado. Aqui a app é simulada no Chromium: user agent da app e uma
// ponte nativa falsa (window.Capacitor) que regista o que a app pede ao telemóvel.
// No browser, nada disto pode aparecer.

const APP_UA="Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0 Mobile Safari/537.36 APProvaApp/1";
const SHOTS=process.env.APPROVA_SHOTS_DIR||null;

function mathState(){
  const now=Date.now();
  const value={goal:16,xp:60,streak:0,diagnosticDone:true,diagnosticAnswers:DIAGNOSTIC_BLUEPRINT.length,scores:emptyScores(),
    profile:{schoolYear:"Já terminei o secundário",recentGrade:14,syllabus:"most",examTiming:"thisYear",optionalTopics:[],taughtSubtopicIds:[]},
    selectedSubjectIds:["math-a"],activeSubjectId:"math-a",firstUseTourCompleted:true,onboardingSharedProfileDone:true,
    onboardingSubjectIds:[],onboardingReturnSubjectId:null,subjectOnboardingMode:null,
    subjectSettings:{"math-a":{profileConfigured:true,curriculumConfigured:true,recentGrade:14,examTiming:"thisYear",goal:16}},
    pedagogicalIdVersion:1,betaMode:"internal",_stateVersion:31,_savedAt:now};
  DIAGNOSTIC_BLUEPRINT.forEach((ref,index)=>{
    const item=diagnosticAnchor(ref,2,value);
    if(item)value.scores[item.themeId]=applyEvidence(value.scores[item.themeId],item,index%3!==0,"diagnostic");
  });
  return value;
}

// Ponte nativa falsa: os plugins que a build nova traz (lembretes, vibração, App).
function fakeNativeBridge(){
  const log={haptics:[],scheduled:[],cancelled:0,permissionRequests:0,channels:[]};
  window.__native=log;
  let permission="prompt";
  const listeners={};
  // Simula um evento do telemóvel (por exemplo, o toque numa notificação).
  window.__fireNative=(name,data)=>(listeners[name]||[]).forEach(callback=>callback(data));
  const plugin=methods=>({...methods,addListener(name,callback){(listeners[name] ||= []).push(callback);return Promise.resolve({remove(){}})}});
  window.Capacitor={
    isNativePlatform:()=>true,
    getPlatform:()=>"android",
    isPluginAvailable:name=>["LocalNotifications","Haptics","App"].includes(name),
    Plugins:{
      App:plugin({minimizeApp:async()=>{}}),
      Haptics:plugin({
        impact:async options=>{log.haptics.push(["impact",options?.style])},
        notification:async options=>{log.haptics.push(["notification",options?.type])}
      }),
      LocalNotifications:plugin({
        checkPermissions:async()=>({display:permission}),
        requestPermissions:async()=>{log.permissionRequests++;permission="granted";return {display:permission}},
        cancel:async()=>{log.cancelled++},
        createChannel:async channel=>{log.channels.push(channel.id)},
        schedule:async({notifications})=>{log.scheduled=notifications.map(n=>({...n,at:new Date(n.schedule.at).toISOString(),localTime:new Date(n.schedule.at).toTimeString().slice(0,5)}));return {notifications:notifications.map(n=>({id:n.id}))}},
        getDeliveredNotifications:async()=>({notifications:[]}),
        removeDeliveredNotifications:async()=>{}
      })
    }
  };
}

// Matemática A e Português, os dois com diagnóstico feito e a Missão de hoje por fazer.
function mathAndPortugueseState(){
  const now=Date.now();
  const value=mathState();
  value.selectedSubjectIds=["math-a","portuguese"];
  value.subjectSettings.portuguese={profileConfigured:true,curriculumConfigured:true,recentGrade:14,examTiming:"thisYear",goal:16};
  value.subjectProgress={portuguese:{subjectId:"portuguese",version:4,diagnosticDone:true,diagnosticCompletedAt:now-3*24*60*60*1000,
    sessions:[],missionHistory:[],competence:{},errorPatterns:{},errorMemoryVersion:1,lastPosition:null,lastActivityAt:now-3*24*60*60*1000}};
  return value;
}

async function openStudent(page,{native,state=mathState()}){
  if(native)await page.addInitScript(fakeNativeBridge);
  await page.addInitScript(value=>{if(!localStorage.getItem("a25"))localStorage.setItem("a25",JSON.stringify(value))},state);
  await page.goto("/");
  await expect(page.locator(".adaptivePath")).toBeVisible({timeout:30_000});
}

async function shot(page,name){
  if(!SHOTS)return;
  // Capturas comparáveis: todas as animações paradas no mesmo instante (1,1 s).
  await page.evaluate(()=>document.getAnimations().forEach(a=>{try{a.pause();a.currentTime=1100}catch{}}));
  await page.screenshot({path:`${SHOTS}/${name}.png`});
  await page.evaluate(()=>document.getAnimations().forEach(a=>{try{a.play()}catch{}}));
}

// Faz a Missão de Matemática A com a primeira opção; conta as respostas certas e erradas.
async function completeMission(page){
  const modal=page.getByRole("button",{name:"Começar Missão →"});
  if(await modal.isVisible().catch(()=>false)){await shot(page,"01-missao-de-hoje-pensar");await modal.click()}
  else await page.locator(".adaptivePath").getByRole("button",{name:"Começar Missão",exact:true}).click();
  const outcomes={correct:0,incorrect:0};
  for(let step=0;step<25;step++){
    if(await page.getByRole("heading",{name:"Missão concluída",exact:true}).isVisible().catch(()=>false))break;
    await expect(page.getByRole("button",{name:"Responder",exact:true})).toBeVisible({timeout:30_000});
    const options=page.locator(".opts button:visible");
    if(await options.count())await options.first().click();
    else{
      const fields=page.locator('textarea:visible, input:visible:not([type="range"]):not([type="checkbox"]):not([type="radio"])');
      for(let i=0;i<await fields.count();i++)await fields.nth(i).fill("2");
    }
    await page.getByRole("button",{name:"Responder",exact:true}).click();
    const feedback=page.locator("[data-feedback-start]");
    if(await feedback.count()){
      const good=await feedback.first().evaluate(el=>el.classList.contains("good"));
      outcomes[good?"correct":"incorrect"]++;
      if(good&&outcomes.correct===1){await page.waitForTimeout(900);await shot(page,"02-acerto-apronso")}
    }
    const next=page.getByRole("button",{name:/^(Próxima pergunta|Ver resultado|Terminar Missão)/u});
    await expect(next.first()).toBeVisible({timeout:30_000});
    await next.first().click();
  }
  await expect(page.getByRole("heading",{name:"Missão concluída",exact:true})).toBeVisible({timeout:30_000});
  return outcomes;
}

// Do ecrã de Missão concluída até Conta, pelo menu (como um aluno).
async function openAccount(page){
  await page.getByRole("button",{name:"Voltar à Home",exact:true}).click();
  await expect(page.locator(".adaptivePath")).toBeVisible({timeout:15_000});
  await page.locator("details.studentMenu > summary").first().click();
  await page.locator("details.studentMenu").getByRole("button",{name:"Conta e progresso",exact:true}).first().click();
}

test.use({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});

test("na app: vibração ao acertar e no fim, pedido do lembrete depois da Missão, lembrete agendado e definições",async({browser})=>{
  const context=await browser.newContext({userAgent:APP_UA,viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const page=await context.newPage();
  await openStudent(page,{native:true});
  // Ao abrir, nunca se pergunta pelo lembrete.
  await page.waitForTimeout(1500);
  await expect(page.getByText("Queres que a app te lembre da Missão?")).toHaveCount(0);

  const outcomes=await completeMission(page);
  const log=await page.evaluate(()=>window.__native);
  const light=log.haptics.filter(([kind,style])=>kind==="impact"&&style==="LIGHT").length;
  expect(light).toBe(outcomes.correct);
  expect(log.haptics.filter(([kind])=>kind==="notification")).toEqual([["notification","SUCCESS"]]);

  // Depois da Missão concluída: o pedido do lembrete, com 19:00 sugerido.
  await page.waitForTimeout(900);
  await shot(page,"03-missao-concluida-brilho");
  const sheet=page.getByRole("dialog",{name:"Queres que a app te lembre da Missão?"});
  await expect(sheet).toBeVisible({timeout:5000});
  const time=sheet.locator('input[type="time"]');
  await expect(time).toHaveValue("19:00");
  await shot(page,"04-pedido-lembrete");
  await time.fill("18:30");
  await sheet.getByRole("button",{name:"Ativar lembrete"}).click();
  await expect(page.getByRole("dialog",{name:"Combinado: às 18:30."})).toBeVisible();
  await page.getByRole("button",{name:"Continuar",exact:true}).click();

  // A Missão de hoje está feita: hoje nada; a partir de amanhã, um por dia às 18:30.
  await expect.poll(async()=>(await page.evaluate(()=>window.__native.scheduled)).length,{timeout:5000}).toBe(6);
  const scheduled=await page.evaluate(()=>window.__native.scheduled);
  const today=await page.evaluate(()=>{const d=new Date();return d.toDateString()});
  for(const n of scheduled){
    expect(n.localTime).toBe("18:30");
    expect(n.isExactNotification).toBe(false);
    expect(n.body).toBe("Matemática A: a tua Missão de hoje demora 3 a 5 minutos.");
    expect(new Date(n.at).toDateString()).not.toBe(today);
  }
  expect((await page.evaluate(()=>window.__native)).permissionRequests).toBe(1);

  // Conta → «Nesta app»: lembrete, vibração e sons (desligados por defeito).
  await openAccount(page);
  const prefs=page.locator(".appPreferences");
  await expect(prefs).toBeVisible({timeout:10_000});
  await expect(prefs.getByRole("switch",{name:"Lembrete diário"})).toHaveAttribute("aria-checked","true");
  await expect(prefs.getByRole("switch",{name:"Vibração"})).toHaveAttribute("aria-checked","true");
  const sound=prefs.getByRole("switch",{name:"Sons"});
  await expect(sound).toHaveAttribute("aria-checked","false");
  await sound.click();
  await expect(sound).toHaveAttribute("aria-checked","true");
  await shot(page,"05-conta-nesta-app");
  // Desligar o lembrete tira-o do telemóvel.
  const before=(await page.evaluate(()=>window.__native)).cancelled;
  await prefs.getByRole("switch",{name:"Lembrete diário"}).click();
  await expect.poll(async()=>(await page.evaluate(()=>window.__native)).cancelled,{timeout:5000}).toBeGreaterThan(before);
  const stored=await page.evaluate(()=>JSON.parse(localStorage.getItem("approva-device-preferences")));
  expect(stored).toMatchObject({sound:true,haptics:true,reminder:{status:"off",time:"18:30"}});
  await context.close();
});

test("na app, com duas disciplinas: o lembrete de hoje só tem a que falta e o toque abre-a",async({browser})=>{
  const context=await browser.newContext({userAgent:APP_UA,viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const page=await context.newPage();
  await openStudent(page,{native:true,state:mathAndPortugueseState()});
  await completeMission(page);
  const sheet=page.getByRole("dialog",{name:"Queres que a app te lembre da Missão?"});
  await expect(sheet).toBeVisible({timeout:5000});
  // Hora daqui a 30 minutos (no relógio do browser), para haver lembrete ainda hoje.
  const target=await page.evaluate(()=>{
    const d=new Date(Date.now()+30*60_000),now=new Date();
    return {time:`${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}`,sameDay:d.toDateString()===now.toDateString(),today:now.toDateString()};
  });
  await sheet.locator('input[type="time"]').fill(target.time);
  await sheet.getByRole("button",{name:"Ativar lembrete"}).click();
  await expect(page.getByRole("dialog",{name:`Combinado: às ${target.time}.`})).toBeVisible();
  await page.getByRole("button",{name:"Continuar",exact:true}).click();
  await expect.poll(async()=>(await page.evaluate(()=>window.__native.scheduled)).length,{timeout:5000}).toBeGreaterThan(5);
  const scheduled=await page.evaluate(()=>window.__native.scheduled);
  const today=scheduled.filter(n=>new Date(n.at).toDateString()===target.today);
  const later=scheduled.filter(n=>new Date(n.at).toDateString()!==target.today);
  if(target.sameDay){
    expect(today).toHaveLength(1);
    expect(today[0]).toMatchObject({title:"Missão de hoje",body:"Português: a tua Missão de hoje demora 3 a 5 minutos.",extra:{subjectId:"portuguese"}});
  }
  for(const n of later){
    expect(n.title).toBe("Missões de hoje");
    expect(n.body).toBe("Ainda por fazer: Matemática A e Português. Cada Missão demora 3 a 5 minutos.");
  }
  // Tocar no lembrete (no ecrã de Missão concluída) abre Português.
  await page.evaluate(()=>window.__fireNative("localNotificationActionPerformed",{actionId:"tap",notification:{id:4100,extra:{kind:"daily-mission-reminder",subjectId:"portuguese"}}}));
  await expect(page.getByRole("heading",{name:"Português adaptado ao teu percurso",exact:true})).toBeVisible({timeout:15_000});
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem("a25")).activeSubjectId)).toBe("portuguese");
  await context.close();
});

test("no browser: sem pedido de lembrete, sem definições da app e sem chamadas nativas",async({page})=>{
  await openStudent(page,{native:false});
  await completeMission(page);
  await page.waitForTimeout(2200);
  await expect(page.getByText("Queres que a app te lembre da Missão?")).toHaveCount(0);
  expect(await page.evaluate(()=>localStorage.getItem("approva-device-preferences"))).toBe(null);
  await openAccount(page);
  await expect(page.getByText("CONTA",{exact:true})).toBeVisible({timeout:10_000});
  await expect(page.locator(".appPreferences")).toHaveCount(0);
});
