import {test,expect} from "@playwright/test";

// 2027-01-01: cinco dos sete mini-exames de Português têm perguntas de resposta curta. Ficavam «Por rever»,
// sem grelha nenhuma para preencher: depois de responder a uma, não se podia terminar o mini-exame nem
// começar outro. Agora a app corrige-as, como nas missões. Dados sintéticos.

const SHORT="PT639-FND-009"; // Mini-exame 1, questão 7: a função sintática de «lhes».

function baseState(miniExamDraft=null){
  const now=Date.now();
  return {goal:17,xp:120,diagnosticDone:false,diagnosticAnswers:0,selectedSubjectIds:["portuguese"],activeSubjectId:"portuguese",firstUseTourCompleted:true,
    onboardingSharedProfileDone:true,onboardingSubjectIds:[],onboardingReturnSubjectId:null,subjectOnboardingMode:"initial",
    subjectSettings:{portuguese:{profileConfigured:true,curriculumConfigured:true,recentGrade:"",examTiming:"thisYear",goal:17,...(miniExamDraft?{miniExamDraft}:{})}},
    subjectProgress:{portuguese:{subjectId:"portuguese",version:4,diagnosticDone:true,diagnosticCompletedAt:now-100_000,sessions:[],missionHistory:[],competence:{},errorPatterns:{},errorMemoryVersion:1,lastPosition:null,lastActivityAt:now}},
    subjectProgressModelVersion:4,pedagogicalIdVersion:1,betaMode:"internal",
    profile:{schoolYear:"12.º",recentGrade:"",syllabus:"most",examTiming:"thisYear",optionalTopics:[],taughtSubtopicIds:[]},
    _stateVersion:31,_savedAt:now};
}

async function openExams(page,state){
  await page.setViewportSize({width:390,height:844});
  await page.addInitScript(value=>{if(!localStorage.getItem("a25"))localStorage.setItem("a25",JSON.stringify(value))},state);
  page.on("dialog",dialog=>dialog.accept());
  await page.goto("/");
  await page.getByRole("button",{name:"Treinar",exact:true}).last().click();
  await page.getByRole("button",{name:/^📝 Exames/u}).click();
}

const savedPortuguese=page=>page.evaluate(()=>{
  const state=JSON.parse(localStorage.getItem("a25"));
  return {sessions:state.subjectProgress.portuguese.sessions,draft:state.subjectSettings.portuguese.miniExamDraft||null};
});

async function finish(page){
  await page.getByRole("button",{name:"Ir para questão 10",exact:true}).click();
  await page.getByRole("button",{name:"Terminar e rever o exame"}).click();
  await page.getByRole("button",{name:/^Entregar com|^Confirmar entrega/u}).click();
  await expect(page.getByRole("heading",{name:"Rever o mini-exame"})).toBeVisible();
}

test("Mini-exame com resposta curta: a app corrige-a e o mini-exame termina",async({page})=>{
  await openExams(page,baseState());
  await page.locator("button.exam.examAction").first().click();
  await page.getByRole("button",{name:"Ir para questão 7",exact:true}).click();
  await expect(page.getByText("Resposta curta",{exact:true})).toBeVisible();
  await expect(page.getByText(/^Objetivo:/u)).toHaveCount(0);
  await page.getByRole("textbox",{name:"A tua resposta"}).fill("É o complemento indireto.");
  await finish(page);

  const review=page.locator(`#ptx-review-${SHORT}`);
  await expect(review.getByText("Correta",{exact:true})).toBeVisible();
  await expect(review.getByText("Autoavaliação por critérios")).toHaveCount(0);
  await page.getByRole("button",{name:"Guardar revisão e voltar aos mini-exames"}).click();
  await expect.poll(async()=>(await savedPortuguese(page)).sessions.length).toBe(1);
  const {sessions,draft}=await savedPortuguese(page);
  expect(draft).toBeNull();
  const index=sessions[0].itemIds.indexOf(SHORT);
  expect(sessions[0].results[index]).toMatchObject({final:true,correct:true,points:13});
  // E pode começar outro mini-exame.
  await expect(page.locator("button.exam.examAction").first()).toBeVisible();
});

test("Um mini-exame que tinha ficado preso na revisão já se pode terminar",async({page})=>{
  await openExams(page,baseState());
  await page.locator("button.exam.examAction").first().click();
  await page.getByRole("button",{name:"Ir para questão 7",exact:true}).click();
  await page.getByRole("textbox",{name:"A tua resposta"}).fill("sujeito");
  await finish(page);
  // Sair do navegador a meio da revisão, como fazia quem não conseguia terminar.
  await page.reload();
  await page.getByRole("button",{name:"Treinar",exact:true}).last().click();
  await page.getByRole("button",{name:/^📝 Exames/u}).click();
  await page.getByRole("button",{name:/^Continuar/u}).first().click();

  const review=page.locator(`#ptx-review-${SHORT}`);
  await expect(review.getByText("A rever",{exact:true})).toBeVisible();
  await expect(review.getByText(/Resposta correta: complemento indireto/u)).toBeVisible();
  await page.getByRole("button",{name:"Guardar revisão e voltar aos mini-exames"}).click();
  await expect.poll(async()=>(await savedPortuguese(page)).draft).toBeNull();
});
