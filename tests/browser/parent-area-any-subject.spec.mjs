import {test,expect} from "@playwright/test";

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
