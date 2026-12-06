import {test,expect} from "@playwright/test";

// Decisão do product owner (2026-12-06): a correção automática das respostas abertas de
// Português fica desligada. O aluno compara a resposta com a grelha; a app não dá nota.
// Dados sintéticos; itens do banco de Português (sem respostas reais de alunos).

const OPEN_ITEM="PT639-FND-005";
const OTHERS=["PT639-FND-001","PT639-FND-002","PT639-FND-003","PT639-FND-004","PT639-FND-008"];
const words=count=>Array.from({length:count},(_,index)=>["o","tempo","passa","e","o","sujeito","recorda","a","infância"][index%9]).join(" ");

function baseState(schoolYear,lastPosition=null){
  const now=Date.now();
  return {goal:17,xp:120,diagnosticDone:false,diagnosticAnswers:0,selectedSubjectIds:["portuguese"],activeSubjectId:"portuguese",firstUseTourCompleted:true,
    onboardingSharedProfileDone:true,onboardingSubjectIds:[],onboardingReturnSubjectId:null,subjectOnboardingMode:"initial",
    subjectSettings:{portuguese:{profileConfigured:true,curriculumConfigured:true,recentGrade:"",examTiming:"thisYear",goal:17}},
    subjectProgress:{portuguese:{subjectId:"portuguese",version:4,diagnosticDone:true,diagnosticCompletedAt:now-100_000,sessions:[],missionHistory:[],competence:{},errorPatterns:{},errorMemoryVersion:1,lastPosition,lastActivityAt:now}},
    subjectProgressModelVersion:4,pedagogicalIdVersion:1,betaMode:"internal",
    profile:{schoolYear,recentGrade:"",syllabus:"most",examTiming:"thisYear",optionalTopics:[],taughtSubtopicIds:[]},
    _stateVersion:31,_savedAt:now};
}

async function seed(page,state){
  await page.addInitScript(value=>{if(!localStorage.getItem("a25"))localStorage.setItem("a25",JSON.stringify(value))},state);
}

test("Missão · resposta aberta: autoavaliação guiada, sem nota",async({page})=>{
  await page.setViewportSize({width:390,height:844});
  const now=Date.now();
  await seed(page,baseState("11.º",{sessionId:"synthetic-self-assessment",kind:"mission",label:"Missão recomendada",domain:null,itemIds:[OPEN_ITEM,...OTHERS],current:0,results:[],startedAt:now-60_000,updatedAt:now}));
  await page.goto("/");
  await page.getByRole("button",{name:"Continuar sessão",exact:true}).first().click();
  await page.locator("textarea").first().fill(words(50));
  await page.getByRole("button",{name:"Responder",exact:true}).click();

  await expect(page.getByText("Compara a tua resposta com a grelha",{exact:true})).toBeVisible();
  await expect(page.getByText(/^Verificação 1 de \d+$/u)).toBeVisible();
  await expect(page.getByRole("button",{name:"Avalia todas as observações"})).toBeDisabled();
  for(let step=0;step<15;step++){
    if(await page.getByText("Autoavaliação concluída",{exact:true}).isVisible())break;
    await page.getByRole("button",{name:/^Encontro em parte/u}).click();
  }
  await expect(page.getByText("Autoavaliação concluída",{exact:true})).toBeVisible();
  await expect(page.getByText(/a app não dá nota às respostas abertas/u)).toBeVisible();
  await expect(page.locator(".autoAssessmentScore")).toHaveCount(0);
  await expect(page.locator(".automaticFeedbackPanel")).toHaveCount(0);
  await expect(page.getByText(/Avaliação automática/u)).toHaveCount(0);
  await expect(page.getByRole("button",{name:"Próxima pergunta"})).toBeEnabled();
});

test("Exame Completo · revisão: o aluno escolhe o nível de cada critério",async({page})=>{
  await page.setViewportSize({width:1366,height:900});
  await seed(page,baseState("12.º"));
  page.on("dialog",dialog=>dialog.accept());
  await page.goto("/");
  await page.getByRole("button",{name:"Treinar",exact:true}).last().click();
  await page.getByRole("button",{name:/^📝 Exames/u}).click();
  await page.getByRole("button",{name:/Exame Completo · Modelo 2/u}).click();
  await page.getByRole("textbox").first().fill("No passado havia espontaneidade; no presente, a consciência impede o sujeito de viver sem pensar.");
  await page.getByRole("button",{name:"Ir para Grupo III, item 1"}).click();
  await page.getByRole("button",{name:"Terminar e rever o exame"}).click();
  await page.getByRole("button",{name:/^Entregar com|^Confirmar entrega/u}).click();
  await expect(page.getByRole("heading",{name:"Rever o Exame Completo"})).toBeVisible();

  const review=page.locator("#ptx-review-PT639-FULL2-G1-Q1");
  await expect(review.getByText("Autoavaliação por critérios")).toBeVisible();
  await expect(review.getByText("0/2 critérios avaliados")).toBeVisible();
  await expect(review.getByText("Por rever",{exact:true})).toBeVisible();
  const groups=review.locator(".ptx-criterion-levels");
  await expect(groups).toHaveCount(2);
  await groups.nth(0).getByRole("button",{name:"Cumprido"}).click();
  await expect(groups.nth(0).getByRole("button",{name:"Cumprido"})).toHaveAttribute("aria-pressed","true");
  await expect(review.getByText("1/2 critérios avaliados")).toBeVisible();
  await groups.nth(1).getByRole("button",{name:"Não demonstrado"}).click();
  await expect(review.getByText("2/2 critérios avaliados")).toBeVisible();
  await expect(review.getByText("Revisão concluída",{exact:true})).toBeVisible();
  await expect(page.getByText(/Avaliação automática/u)).toHaveCount(0);
  await expect(page.getByText(/Evidência detetada/u)).toHaveCount(0);

  // Um rascunho antigo com níveis pré-preenchidos pela correção automática: esses
  // níveis não foram escolhidos pelo aluno e voltam a ficar por avaliar.
  await page.evaluate(()=>{
    const state=JSON.parse(localStorage.getItem("a25"));
    const draft=state.subjectSettings.portuguese.miniExamDraft;
    draft.selfAssessment={...draft.selfAssessment,"PT639-FULL2-G1-Q1":{contraste:{status:"met",evidence:"",source:"automatic"},fundamentacao:{status:"partial",evidence:"",source:"automatic"}}};
    localStorage.setItem("a25",JSON.stringify(state));
  });
  await page.reload();
  await page.getByRole("button",{name:"Treinar",exact:true}).last().click();
  await page.getByRole("button",{name:/^📝 Exames/u}).click();
  await page.getByRole("button",{name:/^Continuar/u}).first().click();
  await expect(page.getByRole("heading",{name:"Rever o Exame Completo"})).toBeVisible();
  await expect(page.locator("#ptx-review-PT639-FULL2-G1-Q1").getByText("0/2 critérios avaliados")).toBeVisible();
});
