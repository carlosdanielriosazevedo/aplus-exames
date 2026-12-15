import {test,expect} from "@playwright/test";
import {DIAGNOSTIC_BLUEPRINT} from "../../app/data/content.js";
import {diagnosticAnchor,emptyScores,applyEvidence,dailyMissionPlan} from "../../app/lib/engine.js";
import {studentStateForCloud,mergeStudentCloudState} from "../../app/lib/cloud.js";
import {loadCloudMathEngine,normalizeAfterCloud} from "../../app/lib/cloudApply.js";
import {validateCloudWrite} from "../../app/lib/server/cloud-state-validation.js";

// Auditoria de lançamento (2026-12-01). Telemóvel 390x844, dados sintéticos.

const VIEWPORT={width:390,height:844};

async function dismissOverlays(page){
  for(const name of ["Saltar explicação","Agora não · ver a Home"]){
    const button=page.getByRole("button",{name,exact:true});
    if(await button.isVisible().catch(()=>false)){await button.click();await page.waitForTimeout(300)}
  }
}

async function seed(page,state){
  await page.addInitScript(state=>{
    if(sessionStorage.getItem("approva-test-seeded"))return;
    localStorage.clear();
    localStorage.setItem("a25",JSON.stringify(state));
    sessionStorage.setItem("approva-test-seeded","1");
  },state);
}

function baseState(subjectId){
  const now=Date.now();
  return {goal:16,xp:60,streak:0,diagnosticDone:subjectId==="math-a",diagnosticAnswers:subjectId==="math-a"?DIAGNOSTIC_BLUEPRINT.length:0,scores:emptyScores(),
    profile:{schoolYear:"Já terminei o secundário",recentGrade:14,syllabus:"most",examTiming:"thisYear",optionalTopics:[],taughtSubtopicIds:[]},
    selectedSubjectIds:[subjectId],activeSubjectId:subjectId,firstUseTourCompleted:true,onboardingSharedProfileDone:true,
    onboardingSubjectIds:[],onboardingReturnSubjectId:null,subjectOnboardingMode:null,
    subjectSettings:{[subjectId]:{profileConfigured:true,curriculumConfigured:true,recentGrade:14,examTiming:"thisYear",goal:16}},
    subjectProgress:subjectId==="math-a"?{}:{[subjectId]:{subjectId,version:4,diagnosticDone:true,diagnosticCompletedAt:now-86_400_000,sessions:[],missionHistory:[],competence:{},errorPatterns:{},errorMemoryVersion:1,lastPosition:null,lastActivityAt:now-86_400_000}},
    subjectProgressModelVersion:4,pedagogicalIdVersion:1,betaMode:"internal",_stateVersion:31,_savedAt:now};
}

function mathDiagnosedState(){
  const state=baseState("math-a");
  DIAGNOSTIC_BLUEPRINT.forEach((ref,index)=>{
    const item=diagnosticAnchor(ref,2,state);
    if(item)state.scores[item.themeId]=applyEvidence(state.scores[item.themeId],item,index%3!==0,"diagnostic");
  });
  if(dailyMissionPlan(state).type==="blocked")throw new Error("O estado sintético não tem Missão disponível.");
  return state;
}

async function fillAnswer(page){
  const options=page.locator(".opts button:visible, .portugueseOptions button:visible");
  if(await options.count()){await options.first().click();return}
  const fields=page.locator('textarea:visible, input:visible:not([type="range"]):not([type="checkbox"]):not([type="radio"])');
  const count=await fields.count();
  for(let index=0;index<count;index++)await fields.nth(index).fill("Resposta de teste sintética.");
}

async function startMission(page){
  await expect(page.locator(".adaptivePath")).toBeVisible({timeout:30_000});
  await dismissOverlays(page);
  const modalStart=page.getByRole("button",{name:"Começar Missão →"});
  if(await modalStart.isVisible().catch(()=>false))await modalStart.click();
  else await page.locator(".adaptivePath").getByRole("button",{name:"Começar Missão",exact:true}).click();
  await expect(page.getByRole("button",{name:"Responder",exact:true})).toBeVisible({timeout:30_000});
}

// A ação principal tem de estar visível sem scroll (com a página no topo).
async function expectActionAboveFold(page,name){
  await page.evaluate(()=>window.scrollTo(0,0));
  await page.waitForTimeout(150);
  const action=page.getByRole("button",{name,exact:true});
  await expect(action).toBeVisible();
  const box=await action.boundingBox();
  expect(box,`${name} sem caixa`).not.toBeNull();
  expect(box.y,`${name} começa abaixo da dobra`).toBeGreaterThanOrEqual(0);
  expect(box.y+box.height,`${name} acaba abaixo da dobra`).toBeLessThanOrEqual(VIEWPORT.height);
}

test.describe("barra de ação das perguntas no telemóvel",()=>{
  test.use({viewport:VIEWPORT});

  test("Matemática A · Missão: Responder e Próxima pergunta visíveis sem scroll",async({page})=>{
    await seed(page,mathDiagnosedState());
    await page.goto("/");
    await startMission(page);
    for(let step=0;step<4;step++){
      await expectActionAboveFold(page,"Responder");
      await fillAnswer(page);
      await page.getByRole("button",{name:"Responder",exact:true}).click();
      await expectActionAboveFold(page,"Próxima pergunta");
      await page.getByRole("button",{name:"Próxima pergunta",exact:true}).click();
      if(await page.getByRole("heading",{name:"Missão concluída",exact:true}).isVisible().catch(()=>false))break;
    }
  });

  test("Física e Química A · Missão: Responder e Seguinte visíveis sem scroll",async({page})=>{
    await seed(page,baseState("physics-chemistry-a"));
    await page.goto("/");
    await expect(page.locator(".adaptivePath")).toBeVisible({timeout:30_000});
    await dismissOverlays(page);
    await page.locator(".adaptivePath").getByRole("button",{name:"Começar Missão",exact:true}).click();
    for(let step=0;step<3;step++){
      await expect(page.getByRole("button",{name:"Responder",exact:true})).toBeVisible({timeout:30_000});
      await expectActionAboveFold(page,"Responder");
      await fillAnswer(page);
      await page.getByRole("button",{name:"Responder",exact:true}).click();
      await expect(page.getByRole("button",{name:/^(Seguinte|Ver resultado)$/u})).toBeVisible({timeout:30_000});
      const label=await page.getByRole("button",{name:/^(Seguinte|Ver resultado)$/u}).textContent();
      await expectActionAboveFold(page,label.trim());
      if(label.trim()!=="Seguinte")break;
      await page.getByRole("button",{name:"Seguinte",exact:true}).click();
    }
  });

  test("Física e Química A · Mini-exame: Responder visível sem scroll",async({page})=>{
    await seed(page,baseState("physics-chemistry-a"));
    await page.goto("/");
    await expect(page.getByRole("button",{name:"Aprender",exact:true})).toBeVisible({timeout:30_000});
    await dismissOverlays(page);
    await page.getByRole("button",{name:"Treinar",exact:true}).click();
    await page.getByRole("button",{name:/Exames/u}).first().click();
    await page.getByRole("button",{name:/Mini-exame · Modelo 1/u}).click({timeout:30_000});
    await expect(page.getByRole("button",{name:"Responder",exact:true})).toBeVisible({timeout:30_000});
    for(let step=0;step<3;step++){
      await expectActionAboveFold(page,"Responder");
      await page.getByRole("button",{name:"Seguinte →"}).click();
    }
  });

  test("Português · Mini-exame com texto-base aberto: Seguinte visível sem scroll",async({page})=>{
    const state=baseState("portuguese");
    state.profile={...state.profile,schoolYear:"11.º"};
    await seed(page,state);
    await page.goto("/");
    await expect(page.getByRole("button",{name:"Aprender",exact:true})).toBeVisible({timeout:30_000});
    await dismissOverlays(page);
    await page.getByRole("button",{name:"Treinar",exact:true}).click();
    await page.getByRole("button",{name:/Exames/u}).first().click();
    await page.locator("button.examAction").first().click({timeout:30_000});
    await expect(page.getByRole("button",{name:"Ver texto-base"})).toBeVisible({timeout:30_000});
    await page.getByRole("button",{name:"Ver texto-base"}).click();
    await expectActionAboveFold(page,"Seguinte");
  });
});

test("faixa «Sessão retomada» só aparece depois de uma retoma real e desaparece com a primeira resposta",async({page})=>{
  await page.setViewportSize(VIEWPORT);
  await seed(page,mathDiagnosedState());
  await page.goto("/");
  await startMission(page);
  // Sessão nova: sem faixa, nem antes nem depois de responder.
  await expect(page.locator(".resumeBanner")).toHaveCount(0);
  await fillAnswer(page);
  await page.getByRole("button",{name:"Responder",exact:true}).click();
  await page.getByRole("button",{name:"Próxima pergunta",exact:true}).click();
  await expect(page.getByRole("button",{name:"Responder",exact:true})).toBeVisible({timeout:30_000});
  await expect(page.locator(".resumeBanner")).toHaveCount(0);
  // Recarregar a meio: há retoma real, a faixa aparece.
  await page.reload();
  await expect(page.getByRole("button",{name:"Responder",exact:true})).toBeVisible({timeout:30_000});
  await expect(page.locator(".resumeBanner")).toContainText("Sessão retomada");
  // Primeira resposta depois da retoma: a faixa desaparece e não volta nas perguntas seguintes.
  await fillAnswer(page);
  await page.getByRole("button",{name:"Responder",exact:true}).click();
  await expect(page.locator(".resumeBanner")).toHaveCount(0);
  await page.getByRole("button",{name:"Próxima pergunta",exact:true}).click();
  await expect(page.locator(".resumeBanner")).toHaveCount(0);
});

test("recarregar a meio da configuração volta ao mesmo passo, sem perder escolhas",async({page})=>{
  await page.setViewportSize(VIEWPORT);
  await page.goto("/");
  await page.getByRole("button",{name:/Descobrir o meu nível/u}).click();
  await page.getByRole("button",{name:/^Português 12\.º ano · Prova 639/u}).click();
  await page.getByRole("button",{name:/^Matemática A\b/u}).click();
  // Escolha de disciplinas ainda por confirmar sobrevive a recarregar.
  await page.reload();
  await expect(page.getByRole("heading",{name:"Que disciplinas queres preparar?"})).toBeVisible({timeout:30_000});
  await expect(page.getByRole("button",{name:/^Português 12\.º ano · Prova 639/u})).toHaveAttribute("aria-pressed","true");
  await page.getByRole("button",{name:"Continuar",exact:true}).click();

  // Perfil de Português (1 de 2): ano e nota ainda por confirmar sobrevivem a recarregar.
  await expect(page.getByText("CONFIGURAÇÃO 1 DE 2 · PORTUGUÊS")).toBeVisible({timeout:30_000});
  await page.getByRole("button",{name:"11.º",exact:true}).click();
  await page.getByRole("textbox",{name:/Nota recente de Português/u}).fill("13");
  await page.reload();
  await expect(page.getByText("CONFIGURAÇÃO 1 DE 2 · PORTUGUÊS")).toBeVisible({timeout:30_000});
  await expect(page.getByRole("textbox",{name:/Nota recente de Português/u})).toHaveValue("13");
  await page.getByRole("button",{name:/Continuar para a matéria de Português/u}).click();

  // Matéria dada de Português: recarregar não salta para a Home.
  await expect(page.getByText("MATÉRIA DADA · 1 DE 2 · PORTUGUÊS")).toBeVisible({timeout:30_000});
  await page.locator(".portugueseCurriculumPicker details").first().locator("summary").click();
  await page.locator(".portugueseCurriculumPicker .selectTheme").first().click();
  const marked=await page.locator(".scopeCounter b").textContent();
  expect(Number(marked)).toBeGreaterThan(0);
  await page.reload();
  await expect(page.getByText("MATÉRIA DADA · 1 DE 2 · PORTUGUÊS")).toBeVisible({timeout:30_000});
  await expect(page.locator(".scopeCounter b")).toHaveText(marked);
  await page.getByRole("button",{name:"Configurar próxima disciplina"}).click();

  // Segunda disciplina: recarregar volta ao perfil de Matemática A, não à Home.
  await expect(page.getByText("CONFIGURAÇÃO 2 DE 2 · MATEMÁTICA A")).toBeVisible({timeout:30_000});
  await page.reload();
  await expect(page.getByText("CONFIGURAÇÃO 2 DE 2 · MATEMÁTICA A")).toBeVisible({timeout:30_000});
  await page.getByRole("textbox",{name:/Nota recente de Matemática A/u}).fill("15");
  await page.getByRole("button",{name:/Continuar para a matéria de Matemática A/u}).click();
  await expect(page.getByText("MATÉRIA DADA · 2 DE 2 · MATEMÁTICA A")).toBeVisible({timeout:30_000});
  await page.reload();
  await expect(page.getByText("MATÉRIA DADA · 2 DE 2 · MATEMÁTICA A")).toBeVisible({timeout:30_000});
  await page.locator(".curriculumPicker details").first().locator("summary").click();
  await page.locator(".curriculumPicker .selectTheme").first().click();
  await page.getByRole("button",{name:"Continuar",exact:true}).click();

  // Fim da configuração: Home, e recarregar continua na Home.
  await expect(page.locator(".adaptivePath")).toBeVisible({timeout:30_000});
  await page.reload();
  await expect(page.locator(".adaptivePath")).toBeVisible({timeout:30_000});
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem("a25")||"{}"));
  expect(saved.subjectSettings?.portuguese?.recentGrade).toBe(13);
  expect(saved.subjectSettings?.portuguese?.taughtUnitIds?.length).toBe(Number(marked));
  expect(saved.onboardingSubjectIds).toEqual([]);
});

test("segundo dispositivo: depois de entrar e recarregar, mantém matéria dada e objetivos",async({browser})=>{
  // Dispositivo A: configura Português pela interface.
  const contextA=await browser.newContext({viewport:VIEWPORT});
  const pageA=await contextA.newPage();
  await pageA.goto("/");
  await pageA.getByRole("button",{name:/Descobrir o meu nível/u}).click();
  await pageA.getByRole("button",{name:/^Português 12\.º ano · Prova 639/u}).click();
  await pageA.getByRole("button",{name:"Continuar",exact:true}).click();
  await pageA.getByRole("button",{name:"11.º",exact:true}).click();
  await pageA.getByRole("textbox",{name:/Nota recente de Português/u}).fill("13");
  await pageA.getByRole("slider",{name:/Nota objetivo de Português/u}).fill("18");
  await pageA.getByRole("button",{name:/Continuar para a matéria de Português/u}).click();
  await pageA.locator(".portugueseCurriculumPicker details").first().locator("summary").click();
  await pageA.locator(".portugueseCurriculumPicker .selectTheme").first().click();
  const markedA=await pageA.locator(".scopeCounter b").textContent();
  await pageA.getByRole("button",{name:"Continuar",exact:true}).click();
  await expect(pageA.locator(".adaptivePath")).toBeVisible({timeout:30_000});
  const stateA=await pageA.evaluate(()=>JSON.parse(localStorage.getItem("a25")));
  await contextA.close();

  // Cópia da conta, tal como é enviada e validada pelo servidor.
  const payload=studentStateForCloud(stateA);
  expect(validateCloudWrite({operation:"insert",expectedRevision:0,state:payload}).ok).toBe(true);

  // Dispositivo B: depois de entrar, o progresso da conta é aplicado a um dispositivo vazio.
  await loadCloudMathEngine();
  const stateB=normalizeAfterCloud(mergeStudentCloudState({},payload));
  const contextB=await browser.newContext({viewport:VIEWPORT});
  const pageB=await contextB.newPage();
  await pageB.addInitScript(state=>{if(!localStorage.getItem("a25"))localStorage.setItem("a25",JSON.stringify(state))},stateB);
  await pageB.goto("/");
  await pageB.reload();
  await expect(pageB.locator(".adaptivePath")).toBeVisible({timeout:30_000});
  await expect(pageB.getByRole("button",{name:/Descobrir o meu nível/u})).toHaveCount(0);
  await expect(pageB.getByRole("heading",{name:"Que disciplinas queres preparar?"})).toHaveCount(0);
  await pageB.locator(".studentMenu summary").click();
  await expect(pageB.getByRole("button",{name:"Objetivo: 18 valores"})).toBeVisible();
  await pageB.getByRole("button",{name:"Matéria dada na escola"}).click();
  await expect(pageB.locator(".scopeCounter b")).toHaveText(markedA);
  await contextB.close();
});
