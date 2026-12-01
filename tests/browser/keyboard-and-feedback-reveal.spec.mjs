import {test,expect,devices} from "@playwright/test";

// Pedido do product owner (2026-12-01):
// - com o teclado aberto numa resposta escrita, a barra de ação não tapa o campo
//   nem o texto que se está a escrever;
// - depois de «Responder», a página desce até ao início da correção, só se ela
//   estiver fora do ecrã, e sem animação com prefers-reduced-motion.
// O teclado é simulado a encolher a área visível, como acontece no telemóvel.
// Dados sintéticos; itens do banco de Português (sem respostas reais de alunos).

const OPEN_ITEM="PT639-FND-005";   // resposta escrita, 40–70 palavras
const SHORT_CHOICE="PT639-FND-007"; // escolha múltipla curta
const OTHERS=["PT639-FND-001","PT639-FND-002","PT639-FND-003","PT639-FND-004","PT639-FND-008"];

function pausedMission(firstItem){
  const now=Date.now();
  return {goal:17,xp:120,diagnosticDone:false,selectedSubjectIds:["portuguese"],activeSubjectId:"portuguese",firstUseTourCompleted:true,
    onboardingSharedProfileDone:true,onboardingSubjectIds:[],subjectSettings:{portuguese:{profileConfigured:true,curriculumConfigured:true,goal:17}},
    subjectProgress:{portuguese:{subjectId:"portuguese",version:4,diagnosticDone:true,diagnosticCompletedAt:now-100_000,sessions:[],missionHistory:[],competence:{},errorPatterns:{},errorMemoryVersion:1,
      lastPosition:{sessionId:`synthetic-${firstItem}`,kind:"mission",label:"Missão recomendada",domain:null,itemIds:[firstItem,...OTHERS],current:0,results:[],startedAt:now-60_000,updatedAt:now},lastActivityAt:now}},
    profile:{schoolYear:"11.º",syllabus:"most",taughtSubtopicIds:[]},betaMode:"internal",_stateVersion:31,_savedAt:now};
}

async function openQuestion(page,firstItem){
  await page.addInitScript(state=>{
    if(!sessionStorage.getItem("approva-test-seeded")){
      localStorage.clear();
      localStorage.setItem("a25",JSON.stringify(state));
      sessionStorage.setItem("approva-test-seeded","1");
    }
    // Regista os pedidos de scroll da app (só depois de o teste ligar o registo).
    const original=window.scrollTo.bind(window);
    window.__scrollCalls=[];
    window.scrollTo=(...args)=>{if(window.__recordScroll)window.__scrollCalls.push(args[0]&&typeof args[0]==="object"?args[0]:{top:args[1]});return original(...args)};
  },pausedMission(firstItem));
  await page.goto("/");
  await page.getByRole("button",{name:"Continuar sessão",exact:true}).first().click();
  await expect(page.getByRole("button",{name:"Responder",exact:true})).toBeVisible({timeout:30_000});
}

const words=count=>Array.from({length:count},(_,index)=>`palavra${index}`).join(" ");

async function geometry(page){
  return page.evaluate(()=>{
    const field=document.querySelector("textarea").getBoundingClientRect();
    const bar=document.querySelector(".questionActionBar");
    const box=bar.getBoundingClientRect();
    return {viewport:innerHeight,fieldTop:field.top,fieldBottom:field.bottom,barTop:box.top,barBottom:box.bottom,
      position:getComputedStyle(bar).position,keyboardOpen:document.documentElement.classList.contains("keyboardOpen")};
  });
}

// Emulação do iPhone 13 (ecrã, toque, user agent) no motor do CI (Chromium).
const {defaultBrowserType:_engine,...IPHONE_13}=devices["iPhone 13"];

for(const [label,options] of [["390x844",{viewport:{width:390,height:844}}],["iPhone 13",IPHONE_13]]){
  test.describe(`teclado aberto · ${label}`,()=>{
    test.use(options);
    test("a barra não tapa o campo nem o texto que se está a escrever",async({page})=>{
      await openQuestion(page,OPEN_ITEM);
      const field=page.locator("textarea").first();
      await field.click();
      await field.fill(words(60));
      const {width,height}=page.viewportSize();
      // Teclado aberto: a área visível perde ~40% da altura.
      await page.setViewportSize({width,height:Math.round(height*0.6)});
      await expect.poll(async()=>(await geometry(page)).keyboardOpen).toBe(true);
      await field.evaluate(element=>{element.setSelectionRange(element.value.length,element.value.length);element.scrollIntoView({block:"end"})});
      const open=await geometry(page);
      expect(open.keyboardOpen).toBe(true);
      expect(open.position).toBe("static");
      // A barra fica depois do campo, nunca por cima dele.
      expect(open.barTop).toBeGreaterThanOrEqual(open.fieldBottom);
      // O fim do campo (onde está o cursor) está dentro do ecrã.
      expect(open.fieldBottom).toBeLessThanOrEqual(open.viewport+1);

      // Teclado fechado: a barra volta a colar ao fundo (em ecrãs táteis, ao sair do campo).
      await page.setViewportSize({width,height});
      if(!options.hasTouch){
        // Teclado fechado sem sair do campo (ex.: «voltar» no Android): a barra volta.
        await expect.poll(async()=>(await geometry(page)).keyboardOpen).toBe(false);
      }
      await page.locator("h2").first().click();
      await expect.poll(async()=>(await geometry(page)).keyboardOpen).toBe(false);
      const closed=await geometry(page);
      expect(closed.position).toBe("sticky");
      await page.evaluate(()=>window.scrollTo(0,0));
      const responder=await page.getByRole("button",{name:"Responder",exact:true}).boundingBox();
      expect(responder.y+responder.height).toBeLessThanOrEqual(height);
    });
  });
}

test.describe("depois de Responder, a página desce até à correção",()=>{
  test.use({viewport:{width:390,height:844}});

  test("correção fora do ecrã: scroll suave até ao início da correção",async({page})=>{
    await openQuestion(page,OPEN_ITEM);
    await page.locator("textarea").first().fill(words(50));
    await page.locator("h2").first().click();
    await page.evaluate(()=>{window.scrollTo(0,0);window.__recordScroll=true});
    await page.getByRole("button",{name:"Responder",exact:true}).click();
    await expect.poll(()=>page.evaluate(()=>window.__scrollCalls.length),{timeout:10_000}).toBeGreaterThan(0);
    const call=await page.evaluate(()=>window.__scrollCalls[0]);
    expect(call.behavior).toBe("smooth");
    // No fim, o início da correção está à vista, abaixo do cabeçalho e acima da barra.
    await expect.poll(async()=>page.evaluate(()=>{
      const top=document.querySelector("[data-feedback-start]").getBoundingClientRect().top;
      const header=document.querySelector(".sessionTop").getBoundingClientRect().bottom;
      const bar=document.querySelector(".questionActionBar").getBoundingClientRect().top;
      return top>=header-1&&top<bar;
    }),{timeout:10_000}).toBe(true);
  });

  test("com prefers-reduced-motion: sem animação",async({page})=>{
    await page.emulateMedia({reducedMotion:"reduce"});
    await openQuestion(page,OPEN_ITEM);
    await page.locator("textarea").first().fill(words(50));
    await page.locator("h2").first().click();
    await page.evaluate(()=>{window.scrollTo(0,0);window.__recordScroll=true});
    await page.getByRole("button",{name:"Responder",exact:true}).click();
    await expect.poll(()=>page.evaluate(()=>window.__scrollCalls.length),{timeout:10_000}).toBeGreaterThan(0);
    expect((await page.evaluate(()=>window.__scrollCalls[0])).behavior).toBe("auto");
  });

  test("correção já à vista: a página não mexe",async({page})=>{
    await openQuestion(page,SHORT_CHOICE);
    await page.locator(".portugueseOptions button").first().click();
    await page.evaluate(()=>{window.scrollTo(0,0);window.__recordScroll=true});
    const before=await page.evaluate(()=>window.scrollY);
    await page.getByRole("button",{name:"Responder",exact:true}).click();
    await expect(page.locator("[data-feedback-start]")).toBeVisible();
    await page.waitForTimeout(400);
    expect(await page.evaluate(()=>window.__scrollCalls.length)).toBe(0);
    expect(await page.evaluate(()=>window.scrollY)).toBe(before);
    const top=await page.evaluate(()=>document.querySelector("[data-feedback-start]").getBoundingClientRect().top);
    expect(top).toBeLessThan(844-48);
  });
});
