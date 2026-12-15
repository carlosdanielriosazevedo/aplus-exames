import {test,expect} from "@playwright/test";

// Fase 1 do plano «app de topo» (2026-12-14): ao abrir a app, cada disciplina só
// descarrega o que precisa.
// - Com conta iniciada, Português e FQ A não descarregam o banco de Matemática A
//   (antes vinha com a sincronização da conta: ~1,3 MB).
// - «Rever matéria» só se descarrega quando o aluno a abre.
const MATH_BANK_MARKER="MS-VN10ELE-BOR-006";
const REVIEW_MARKERS={
  // Só ASCII: o build escreve os acentos como \xNN.
  portuguese:"Usar Eusebiozinho apenas como caricatura, ignorando o modelo educativo criticado.",
  "physics-chemistry-a":"Construir estruturas de Lewis e relacionar geometria molecular com polaridade."
};
const CLOUD_HINT_KEY="approva-cloud-session-hint-v1";

function configuredState(subjectId){
  const now=Date.now();
  return {
    goal:17,xp:0,diagnosticDone:false,diagnosticAnswers:0,
    selectedSubjectIds:[subjectId],activeSubjectId:subjectId,
    firstUseTourCompleted:true,onboardingSharedProfileDone:true,onboardingSubjectIds:[],
    onboardingReturnSubjectId:null,subjectOnboardingMode:"initial",
    subjectSettings:{[subjectId]:{profileConfigured:true,curriculumConfigured:true,recentGrade:"",examTiming:"thisYear",goal:17}},
    subjectProgress:{[subjectId]:{subjectId,version:4,diagnosticDone:true,diagnosticCompletedAt:now,sessions:[],missionHistory:[],competence:{},errorPatterns:{},errorMemoryVersion:1,lastPosition:null,lastActivityAt:now}},
    subjectProgressModelVersion:4,pedagogicalIdVersion:1,betaMode:"internal",
    profile:{schoolYear:"11.º",recentGrade:"",syllabus:"most",examTiming:"thisYear",optionalTopics:[],taughtSubtopicIds:[]},
    _stateVersion:31,_savedAt:now
  };
}

function collectScripts(page){
  const bodies=[];
  page.on("response",async response=>{
    const url=response.url();
    if(!url.includes("/_next/static/")||!url.endsWith(".js"))return;
    try{bodies.push(await response.text())}catch{}
  });
  return {
    has:marker=>bodies.some(body=>body.includes(marker)),
    settle:async()=>{await page.waitForTimeout(1500)}
  };
}

for(const subjectId of ["portuguese","physics-chemistry-a"]){
  test(`${subjectId} · com conta, a abertura não descarrega o banco de Matemática A nem «Rever matéria»`,async({page})=>{
    const scripts=collectScripts(page);
    await page.addInitScript(([state,hintKey])=>{
      if(!localStorage.getItem("a25"))localStorage.setItem("a25",JSON.stringify(state));
      localStorage.setItem(hintKey,"1");
    },[configuredState(subjectId),CLOUD_HINT_KEY]);
    await page.goto("/");
    await expect(page.locator(".adaptivePath")).toBeVisible({timeout:30_000});
    await scripts.settle();
    expect(scripts.has(MATH_BANK_MARKER),"banco de Matemática A descarregado sem ser preciso").toBe(false);
    expect(scripts.has(REVIEW_MARKERS[subjectId]),"«Rever matéria» descarregada antes de ser aberta").toBe(false);

    // Abrir «Rever matéria»: só agora se descarrega, e abre normalmente.
    await page.getByRole("button",{name:"Treinar",exact:true}).last().click();
    await page.getByRole("button",{name:/Rever matéria/u}).click();
    await expect(page.getByRole("heading",{name:"Rever matéria",exact:true})).toBeVisible({timeout:15_000});
    await page.getByRole("button",{name:/^Abrir (matéria|unidade|domínio):/u}).first().click();
    await expect(page.locator('[class*="blockHeading"]').first()).toBeVisible();
    expect(scripts.has(REVIEW_MARKERS[subjectId])).toBe(true);
    expect(scripts.has(MATH_BANK_MARKER)).toBe(false);
  });
}
