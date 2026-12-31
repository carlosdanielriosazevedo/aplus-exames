import {test,expect} from "@playwright/test";
import {DIAGNOSTIC_BLUEPRINT} from "../../app/data/content.js";
import {diagnosticAnchor,emptyScores,applyEvidence} from "../../app/lib/engine.js";

// Erro em produção (2026-12-31): com Português ou FQ A ativo e sem Matemática A aberta
// nesse carregamento, a Área dos Pais rebentava com «Motor matemático ainda não
// carregado: prepIndex». O motor é preciso sempre que o ecrã a mostrar usa Matemática A,
// seja qual for a disciplina ativa.
const MATH_BANK_MARKER="MS-VN10ELE-BOR-006";

function configuredState(activeSubjectId,{subjectIds=[activeSubjectId],mathDone=false,lastPosition=null}={}){
  const now=Date.now();
  return {
    goal:17,xp:0,diagnosticDone:mathDone,diagnosticAnswers:mathDone?8:0,
    selectedSubjectIds:subjectIds,activeSubjectId,
    firstUseTourCompleted:true,onboardingSharedProfileDone:true,onboardingSubjectIds:[],
    onboardingReturnSubjectId:null,subjectOnboardingMode:"initial",
    subjectSettings:Object.fromEntries(subjectIds.map(id=>[id,{profileConfigured:true,curriculumConfigured:true,recentGrade:"",examTiming:"thisYear",goal:17}])),
    subjectProgress:{[activeSubjectId]:{subjectId:activeSubjectId,version:4,diagnosticDone:!lastPosition,diagnosticCompletedAt:lastPosition?null:now,sessions:[],missionHistory:[],competence:{},errorPatterns:{},errorMemoryVersion:1,lastPosition,lastActivityAt:now}},
    subjectProgressModelVersion:4,pedagogicalIdVersion:1,betaMode:"internal",
    profile:{schoolYear:"11.º",recentGrade:"",syllabus:"most",examTiming:"thisYear",optionalTopics:[],taughtSubtopicIds:[]},
    _stateVersion:31,_savedAt:now
  };
}

// Matemática A ativa, com diagnóstico feito e uma Missão disponível para hoje.
function mathMissionState(){
  const state={...configuredState("math-a",{subjectIds:["math-a","portuguese"],mathDone:true}),scores:emptyScores()};
  state.profile={...state.profile,schoolYear:"Já terminei o secundário"};
  DIAGNOSTIC_BLUEPRINT.forEach((ref,index)=>{
    const item=diagnosticAnchor(ref,2,state);
    if(item)state.scores[item.themeId]=applyEvidence(state.scores[item.themeId],item,index%3!==0,"diagnostic");
  });
  return state;
}

function collectPageErrors(page){
  const errors=[];
  page.on("pageerror",error=>errors.push(error.message));
  return errors;
}

// Retém as partes da app com o banco de Matemática A até o teste as libertar.
async function holdMathEngine(page){
  let release,requested=false;
  const gate=new Promise(resolve=>{release=resolve});
  await page.route("**/_next/static/**/*.js",async route=>{
    const response=await route.fetch();
    const body=await response.text();
    if(body.includes(MATH_BANK_MARKER)){requested=true;await gate}
    await route.fulfill({response,body});
  });
  return {release,wasRequested:()=>requested};
}

for(const subjectId of ["portuguese","physics-chemistry-a"]){
  test(`${subjectId} · a Área dos Pais abre sem nunca ter aberto Matemática A`,async({page})=>{
    const errors=collectPageErrors(page);
    const engine=await holdMathEngine(page);
    await page.addInitScript(state=>{
      if(!localStorage.getItem("a25"))localStorage.setItem("a25",JSON.stringify(state));
    },configuredState(subjectId));
    await page.goto("/");
    await expect(page.locator(".adaptivePath")).toBeVisible({timeout:30_000});
    expect(engine.wasRequested(),"o motor não pode vir já carregado: o teste deixava de provar nada").toBe(false);

    await page.getByLabel("Abrir menu").click();
    await page.getByRole("button",{name:"Área dos pais",exact:true}).click();
    // Enquanto o motor carrega: ecrã de espera, não um erro.
    await expect(page.locator(".cloudLoading")).toHaveText("A preparar a Área dos Pais…");
    await expect.poll(engine.wasRequested).toBe(true);
    engine.release();

    await expect(page.locator(".cloudLoading")).toHaveCount(0,{timeout:15_000});
    await expect(page.getByText("Algo não correu como esperado")).toHaveCount(0);
    await expect(page.getByRole("heading",{name:"Partilha o progresso com quem te acompanha."})).toBeVisible();
    expect(errors).toEqual([]);
  });
}

// Mesmo problema noutro ecrã comum: recarregar a página durante o diagnóstico de Português,
// com uma Missão de Matemática A em pausa, abre a Missão com Português ativo.
test("a Missão de Matemática A retomada com Português ativo espera pelo motor e continua",async({page})=>{
  const errors=collectPageErrors(page);
  // Missão real, começada com Matemática A ativa.
  await page.addInitScript(state=>{
    if(!localStorage.getItem("a25"))localStorage.setItem("a25",JSON.stringify(state));
  },mathMissionState());
  await page.goto("/");
  await page.getByRole("button",{name:"Agora não · ver a Home"}).click({timeout:30_000});
  await page.getByRole("button",{name:"Começar Missão",exact:true}).click();
  await expect(page.getByRole("button",{name:"Responder",exact:true})).toBeVisible();
  const question=await page.locator("h2").first().innerText();

  const engine=await holdMathEngine(page);
  await page.addInitScript(lastPosition=>{
    const state=JSON.parse(localStorage.getItem("a25"));
    state.activeSubjectId="portuguese";
    state.subjectProgress={...state.subjectProgress,portuguese:{...(state.subjectProgress?.portuguese||{}),subjectId:"portuguese",diagnosticDone:false,lastPosition}};
    localStorage.setItem("a25",JSON.stringify(state));
  },{kind:"diagnostic",index:0});
  await page.reload();
  await expect.poll(engine.wasRequested,{timeout:15_000}).toBe(true);
  await expect(page.locator(".cloudLoading")).toBeVisible();
  engine.release();

  await expect(page.getByText("Sessão retomada")).toBeVisible({timeout:15_000});
  expect(await page.locator("h2").first().innerText()).toBe(question);
  // Responder e avançar: é ao pedir a pergunta seguinte que a Missão usa o motor.
  await page.locator(".opts button").first().click();
  await page.getByRole("button",{name:"Responder",exact:true}).click();
  await page.getByRole("button",{name:"Próxima pergunta",exact:true}).click();
  await expect(page.getByRole("button",{name:"Responder",exact:true})).toBeVisible();
  await expect(page.getByText("Algo não correu como esperado")).toHaveCount(0);
  expect(errors).toEqual([]);
});
