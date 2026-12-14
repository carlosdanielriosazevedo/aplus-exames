import {test,expect} from "@playwright/test";
// Fase 0 do plano «app de topo» (decisões do product owner, 2026-12-12):
// - D2: «A recolher dados» até 5 respostas por área, em Português e FQ A;
// - em FQ A cada área usa a sua própria evidência (antes, a linha de uma competência ia
//   toda para o domínio da última pergunta);
// - em FQ A, «N_A», «E_c» aparecem como índices, sem o traço de baixo.
const DAY=24*60*60*1000;
const final=correct=>({status:"final",final:true,correct,points:correct?1:0,maxPoints:1});

function baseState(subjectId,progress){
  const now=Date.now();
  return {
    goal:17,xp:0,diagnosticDone:false,diagnosticAnswers:0,
    selectedSubjectIds:[subjectId],activeSubjectId:subjectId,
    firstUseTourCompleted:true,onboardingSharedProfileDone:true,onboardingSubjectIds:[],
    onboardingReturnSubjectId:null,subjectOnboardingMode:"initial",
    subjectSettings:{[subjectId]:{profileConfigured:true,recentGrade:"",examTiming:"thisYear",goal:17}},
    subjectProgress:{[subjectId]:{subjectId,version:4,diagnosticDone:true,diagnosticCompletedAt:now-3*DAY,errorPatterns:{},errorMemoryVersion:1,lastPosition:null,lastActivityAt:now-DAY,...progress}},
    subjectProgressModelVersion:4,pedagogicalIdVersion:1,betaMode:"internal",
    profile:{schoolYear:"11.º",recentGrade:"",syllabus:"most",examTiming:"thisYear",optionalTopics:[],taughtSubtopicIds:[]},
    _stateVersion:31,_savedAt:now
  };
}

// Progresso guardado antes desta regra (sem evidência por domínio): 5 respostas de
// Elementos Químicos no diagnóstico e 2 de Energia na Missão do dia seguinte.
function legacyPhysicsChemistryState(){
  const now=Date.now();
  const diagnostic={sessionId:"diag",kind:"diagnostic",label:"Diagnóstico",domain:null,itemIds:["FQA-ELEM-01","FQA-ELEM-02","FQA-ELEM-03","FQA-ELEM-04","FQA-ELEM-05"],results:[final(true),final(true),final(true),final(false),final(true)],completedAt:now-3*DAY};
  const mission={sessionId:"mission",kind:"mission",label:"Missão",domain:"f10-energy",itemIds:["FQA-ENE-01","FQA-ENE-02"],results:[final(true),final(true)],completedAt:now-2*DAY};
  return baseState("physics-chemistry-a",{
    sessions:[diagnostic,mission],missionHistory:[mission],completedSessionIds:["diag","mission"],
    // Como o código antigo deixava as linhas: domainId = domínio da última pergunta.
    competence:{
      "fqa-concepts":{domainId:"f10-energy",label:"Conhecimento científico",attempts:4,correct:4,deterministicAttempts:4},
      "fqa-problems":{domainId:"f10-energy",label:"Resolução de problemas",attempts:2,correct:2,deterministicAttempts:2},
      "fqa-data":{domainId:"q10-elements",label:"Interpretação de dados",attempts:1,correct:0,deterministicAttempts:1},
      // Respostas abertas com critérios marcados pela correção automática: não entram na percentagem.
      "fqa-communication":{domainId:"q10-elements",label:"Comunicação científica",attempts:6,correct:0,deterministicAttempts:0,rubricReviews:6,rubricObserved:18,rubricNeedsReview:2,writtenAnswers:3}
    }
  });
}

async function openProgress(page){
  await page.getByRole("button",{name:"Progresso",exact:true}).last().click();
  await expect(page.getByRole("heading",{name:"Como estás a evoluir."})).toBeVisible();
}

test("FQ A · cada área tem a sua evidência e só mostra índice com 5 respostas",async({page})=>{
  await page.setViewportSize({width:360,height:800});
  await page.addInitScript(value=>{if(!localStorage.getItem("a25"))localStorage.setItem("a25",JSON.stringify(value))},legacyPhysicsChemistryState());
  await page.goto("/");
  await openProgress(page);
  const rows=page.locator(".progressOverview>div");
  // Antes: Energia aparecia com 100 (6 respostas de outras áreas atribuídas a Energia).
  await expect(rows.filter({hasText:"Energia"})).toContainText("A recolher dados");
  await expect(rows.filter({hasText:"Energia"})).toContainText("2 de 5 respostas");
  // Estimativa prudente (2026-12-13): 4 certas em 5 → (4+2)/(5+4) = 67, não 80.
  await expect(rows.filter({hasText:"Elementos Químicos"}).locator("b")).toHaveText("67");
  await expect(rows.filter({hasText:"Mecânica"})).toContainText("0 de 5 respostas");
  // Índice: só as áreas com 5 respostas (Elementos Químicos: 4 certas em 5).
  await expect(page.locator(".progressHero>div>b")).toContainText("67");
  await expect(page.locator(".progressHero>div>span")).toHaveText("Índice parcial · fica mais exato com mais respostas");
  // Cartões de competências (2026-12-13): só respostas objetivas e problemas por etapas.
  await page.locator(".progressDetails>summary").click();
  const cards=page.locator(".fqaCompetencyGrid article");
  // Conhecimento científico = conceitos (4/4) + dados (0/1): (4+2)/(5+4) = 67.
  await expect(cards.filter({hasText:"Conhecimento científico"}).locator("strong")).toHaveText("67%");
  // Comunicação (opção c): nunca mostra percentagem, só contagens.
  const communication=cards.filter({hasText:"Comunicação científica"});
  await expect(communication.locator("strong")).toHaveCount(0);
  await expect(communication.locator(".bar")).toHaveCount(0);
  await expect(communication).toContainText("Sem percentagem");
  // Explicações escritas sem nota (2026-12-14): só a contagem. Os critérios que a antiga
  // correção por palavras-chave assinalou (18 e 2 neste progresso antigo) deixam de aparecer.
  await expect(communication.locator(".fqaOpenEvidence")).toContainText("3 respostas escritas · sem nota");
  await expect(communication).not.toContainText("critérios encontrados");
  await expect(cards.filter({hasText:"Conhecimento científico"}).locator(".fqaOpenEvidence")).toHaveCount(0);
  await page.screenshot({path:"test-results/progress-fqa-360.png",fullPage:true});
});

test("Português · 2 respostas certas numa área já não dão 100",async({page})=>{
  await page.setViewportSize({width:360,height:800});
  const state=baseState("portuguese",{
    sessions:[],missionHistory:[],
    competence:{"pt-leitura-informacao":{domainId:"leitura",label:"Informação explícita",attempts:2,correct:2,deterministicAttempts:2}}
  });
  await page.addInitScript(value=>{if(!localStorage.getItem("a25"))localStorage.setItem("a25",JSON.stringify(value))},state);
  await page.goto("/");
  await openProgress(page);
  await expect(page.locator(".progressOverview>div").filter({hasText:"Leitura"})).toContainText("A recolher dados");
  await expect(page.locator(".progressOverview>div").filter({hasText:"Leitura"})).toContainText("2 de 5 respostas");
  await expect(page.locator(".progressHero>div>b")).toHaveText("—");
  await expect(page.locator(".progressHero>div>span")).toContainText("A recolher dados");
  await page.screenshot({path:"test-results/progress-portuguese-360.png",fullPage:true});
});

test("FQ A · Rever matéria mostra N_A como índice, sem traço de baixo",async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.addInitScript(value=>{if(!localStorage.getItem("a25"))localStorage.setItem("a25",JSON.stringify(value))},legacyPhysicsChemistryState());
  await page.goto("/");
  await page.getByRole("button",{name:"Treinar",exact:true}).last().click();
  await page.getByRole("button",{name:/Rever matéria/u}).click();
  await page.getByRole("button",{name:"10.º ano"}).first().click().catch(()=>{});
  await page.getByRole("button",{name:/Elementos Químicos/u}).first().click();
  await expect(page.getByRole("heading",{name:"Elementos Químicos e sua organização"})).toBeVisible();
  const text=await page.locator("main").innerText();
  expect(text).not.toMatch(/\p{L}_[\p{L}\d]/u);
  await expect(page.locator("sub.sciSub").first()).toBeVisible();
  const formula=page.locator("code").filter({has:page.locator("sub.sciSub")}).first();
  await formula.scrollIntoViewIfNeeded();
  await page.screenshot({path:"test-results/fqa-review-subscripts-390.png"});
});
