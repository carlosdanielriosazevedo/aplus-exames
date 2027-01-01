import {test,expect} from "@playwright/test";

// Nos exames e mini-exames de Português, a barra «Anterior / Seguinte» está fixa ao fundo do telemóvel e,
// com o teclado aberto, volta ao seu lugar, a seguir ao campo. Ao tocar em «Seguinte», o campo perdia o
// foco a meio do toque, a barra voltava logo ao fundo, o botão saía de debaixo do dedo e o primeiro toque
// não fazia nada (encontrado a 2027-01-01). Com um clique de rato não se vê: o teste usa toques.
test.use({viewport:{width:390,height:844},hasTouch:true,isMobile:true});

const words=count=>Array.from({length:count},(_,index)=>["a","escola","ensina","melhor","quando","convida","os","alunos","a","perguntar"][index%10]).join(" ");

async function openExams(page,schoolYear){
  const now=Date.now();
  await page.addInitScript(value=>{if(!localStorage.getItem("a25"))localStorage.setItem("a25",JSON.stringify(value))},{
    goal:17,xp:0,diagnosticDone:false,diagnosticAnswers:0,selectedSubjectIds:["portuguese"],activeSubjectId:"portuguese",firstUseTourCompleted:true,
    onboardingSharedProfileDone:true,onboardingSubjectIds:[],onboardingReturnSubjectId:null,subjectOnboardingMode:"initial",
    subjectSettings:{portuguese:{profileConfigured:true,curriculumConfigured:true,recentGrade:"",examTiming:"thisYear",goal:17}},
    subjectProgress:{portuguese:{subjectId:"portuguese",version:4,diagnosticDone:true,diagnosticCompletedAt:now-100_000,sessions:[],missionHistory:[],competence:{},errorPatterns:{},errorMemoryVersion:1,lastPosition:null,lastActivityAt:now}},
    subjectProgressModelVersion:4,pedagogicalIdVersion:1,betaMode:"internal",
    profile:{schoolYear,recentGrade:"",syllabus:"most",examTiming:"thisYear",optionalTopics:[],taughtSubtopicIds:[]},_stateVersion:31,_savedAt:now});
  page.on("dialog",dialog=>dialog.accept());
  await page.goto("/");
  await page.getByRole("button",{name:"Treinar",exact:true}).last().tap();
  await page.getByRole("button",{name:/^📝 Exames/u}).tap();
}

// O aluno acaba de escrever, sobe a página até ver o botão e toca uma vez.
async function tapAfterTyping(page,name,text){
  await page.getByRole("textbox").first().fill(text);
  await expect.poll(()=>page.evaluate(()=>document.documentElement.classList.contains("keyboardOpen"))).toBe(true);
  const button=page.getByRole("button",{name,exact:true});
  await button.evaluate(element=>element.scrollIntoView({block:"center"}));
  await button.tap();
}

test("Exame Completo de Português: o primeiro toque conta, a avançar e a terminar",async({page})=>{
  await openExams(page,"12.º");
  await page.getByRole("button",{name:/Exame Completo · Modelo 2/u}).tap();
  await tapAfterTyping(page,"Seguinte",words(60));
  await expect(page.locator(".ptx-progress-copy")).toHaveText(/^2 \//u);
  // Passado o toque, a barra volta a ficar fixa ao fundo.
  await expect.poll(()=>page.locator(".questionActionBar").evaluate(element=>getComputedStyle(element).position)).toBe("fixed");
  await page.getByRole("button",{name:"Ir para Grupo III, item 1"}).tap();
  await tapAfterTyping(page,"Terminar e rever o exame",words(220));
  await expect(page.getByRole("button",{name:/^Entregar com|^Confirmar entrega/u})).toBeVisible();
});
