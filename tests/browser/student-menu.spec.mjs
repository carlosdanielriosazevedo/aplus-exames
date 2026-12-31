import {test,expect} from "@playwright/test";
import {emptyScores} from "../../app/lib/engine.js";

// Menu ••• (testador, 2026-12-31): na app instalada, o painel abria por cima dos três pontos, que
// eram a única forma de o fechar. O browser não mostrava o problema, porque lá não há barra de
// estado por cima da página: aqui simula-se a app, com a altura da barra de um telemóvel real.
const APP_UA="Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0 Mobile Safari/537.36 APProvaApp/1";
const STATUS_BAR=41;
const SUBJECTS=["math-a","portuguese","physics-chemistry-a"];

function studentState(activeSubjectId){
  const now=Date.now(),settings={profileConfigured:true,curriculumConfigured:true,recentGrade:14,examTiming:"thisYear",goal:17};
  const progress=subjectId=>({subjectId,version:4,diagnosticDone:true,diagnosticCompletedAt:now-864e5,sessions:[],missionHistory:[],competence:{},errorPatterns:{},errorMemoryVersion:1,lastPosition:null,lastActivityAt:now-864e5});
  return {goal:17,xp:120,diagnosticDone:true,diagnosticAnswers:8,scores:emptyScores(),selectedSubjectIds:SUBJECTS,activeSubjectId,
    firstUseTourCompleted:true,onboardingSharedProfileDone:true,onboardingSubjectIds:[],
    subjectSettings:Object.fromEntries(SUBJECTS.map(id=>[id,settings])),
    subjectProgress:{portuguese:progress("portuguese"),"physics-chemistry-a":progress("physics-chemistry-a")},subjectProgressModelVersion:4,
    pedagogicalIdVersion:1,profile:{schoolYear:"Já terminei o secundário",syllabus:"most",recentGrade:14,examTiming:"thisYear",optionalTopics:[],taughtSubtopicIds:[]},
    betaMode:"internal",_stateVersion:31,_savedAt:now};
}
async function openHome(page,subjectId){
  await page.addInitScript(state=>{if(!localStorage.getItem("a25"))localStorage.setItem("a25",JSON.stringify(state))},studentState(subjectId));
  await page.goto("/");
  await expect(page.locator(".adaptivePath")).toBeVisible({timeout:30_000});
}
const dots=page=>page.locator(".studentMenu>summary");
const panel=page=>page.locator(".studentMenu>div");
const centre=box=>[box.x+box.width/2,box.y+box.height/2];

test.describe("na app instalada",()=>{
  test.use({userAgent:APP_UA,hasTouch:true,isMobile:true});
  test.beforeEach(async({page,context})=>{
    const cdp=await context.newCDPSession(page);
    await cdp.send("Emulation.setSafeAreaInsetsOverride",{insets:{top:STATUS_BAR,topMax:STATUS_BAR}});
    await page.addInitScript(()=>{
      const listeners={};
      window.__minimized=0;
      window.__fireNative=(name,data)=>(listeners[name]||[]).forEach(callback=>callback(data));
      window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>"android",isPluginAvailable:name=>name==="App",Plugins:{App:{
        addListener(name,callback){(listeners[name] ||= []).push(callback);return Promise.resolve({remove(){}})},
        minimizeApp:async()=>{window.__minimized++}
      }}};
    });
  });

  test("o menu abre por baixo dos três pontos e fecha neles, fora dele e com «voltar»",async({page})=>{
    await openHome(page,"portuguese");
    const button=await dots(page).boundingBox();
    expect(button.y,"a página desce a altura da barra de estado").toBeGreaterThan(STATUS_BAR);
    await dots(page).tap(); // espera que o ecrã de abertura da app saia da frente
    await expect(panel(page)).toBeVisible();
    const box=await panel(page).boundingBox(),width=page.viewportSize().width;
    expect(box.y,"o painel não tapa os três pontos").toBeGreaterThanOrEqual(button.y+button.height);
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x+box.width).toBeLessThanOrEqual(width);

    // O mesmo toque que abriu fecha (antes, caía em «Matéria dada na escola»).
    await page.touchscreen.tap(...centre(button));
    await expect(panel(page)).toBeHidden();
    await expect(page.locator(".adaptivePath")).toBeVisible();

    // Tocar fora fecha e não ativa o botão que está atrás.
    await dots(page).tap();
    const mission=page.locator(".adaptivePath").getByRole("button",{name:"Começar Missão",exact:true});
    await page.touchscreen.tap(...centre(await mission.boundingBox()));
    await expect(panel(page)).toBeHidden();
    await expect(mission).toBeVisible();
    await expect(page.locator(".sessionTop")).toHaveCount(0);

    // «Voltar» do Android: primeiro fecha o menu; só depois a app vai para segundo plano.
    await dots(page).tap();
    await expect(panel(page)).toBeVisible();
    await page.evaluate(()=>window.__fireNative("backButton",{canGoBack:false}));
    await expect(panel(page)).toBeHidden();
    expect(await page.evaluate(()=>window.__minimized)).toBe(0);
    await page.evaluate(()=>window.__fireNative("backButton",{canGoBack:false}));
    expect(await page.evaluate(()=>window.__minimized)).toBe(1);
  });

  test("o que fica preso ao topo do ecrã não se esconde debaixo da barra de estado",async({page})=>{
    await openHome(page,"portuguese");
    await page.evaluate(()=>window.dispatchEvent(new Event("approva:volatile-storage")));
    expect((await page.locator(".storageDurabilityBanner").boundingBox()).y).toBeGreaterThanOrEqual(STATUS_BAR);
    await page.evaluate(()=>window.dispatchEvent(new Event("approva:durable-storage")));

    // Mini-exame de Português, com o texto aberto: «Fechar texto» acompanha a leitura.
    await page.evaluate(()=>window.dispatchEvent(new PopStateEvent("popstate",{state:{...history.state,approvaScreen:"portugueseMiniExam"}})));
    const toggle=page.locator(".ptx-mobile-text-toggle");
    await toggle.click();
    await toggle.evaluate(element=>window.scrollTo(0,element.getBoundingClientRect().top+window.scrollY+500));
    await expect.poll(async()=>(await toggle.boundingBox()).y).toBe(STATUS_BAR+8);
  });
});

test("no browser: em todas as disciplinas, o menu fecha fora dele, com Esc e ao escolher uma opção",async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await openHome(page,"math-a");
  for(const subjectId of SUBJECTS){
    if(subjectId!=="math-a"){
      await page.evaluate(id=>localStorage.setItem("a25",JSON.stringify({...JSON.parse(localStorage.getItem("a25")),activeSubjectId:id,_savedAt:Date.now()})),subjectId);
      await page.reload();
      await expect(page.locator(".adaptivePath")).toBeVisible({timeout:30_000});
    }
    await dots(page).click();
    const [button,box]=[await dots(page).boundingBox(),await panel(page).boundingBox()];
    expect(box.y,subjectId).toBeGreaterThanOrEqual(button.y+button.height);
    expect(box.x,subjectId).toBeGreaterThanOrEqual(0);
    await page.mouse.click(8,600);
    await expect(panel(page),subjectId).toBeHidden();
    await dots(page).click();
    await page.keyboard.press("Escape");
    await expect(panel(page),subjectId).toBeHidden();
    await expect(dots(page)).toBeFocused();
  }
  // Esta opção mostra a explicação por cima do mesmo ecrã: o menu não pode ficar aberto por trás.
  await page.evaluate(()=>localStorage.setItem("a25",JSON.stringify({...JSON.parse(localStorage.getItem("a25")),activeSubjectId:"math-a",_savedAt:Date.now()})));
  await page.reload();
  await expect(page.locator(".adaptivePath")).toBeVisible({timeout:30_000});
  await dots(page).click();
  await panel(page).getByRole("button",{name:"Apronso e como funciona a app",exact:true}).click();
  await expect(page.locator(".studentMenu[open]")).toHaveCount(0);
  await page.getByRole("button",{name:"Saltar explicação",exact:true}).click();
  await expect(panel(page)).toBeHidden();
});
