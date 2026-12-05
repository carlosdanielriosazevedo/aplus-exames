import {test,expect} from "@playwright/test";
// Exame Completo de FQ A · Modelo 2 (2026-12-05): começar, responder por etapas,
// guardar e sair, retomar, terminar e ver a revisão do Modelo 2.
function fqaState(){
 const now=Date.now();
 return {
  goal:17,xp:0,diagnosticDone:false,diagnosticAnswers:0,
  selectedSubjectIds:["physics-chemistry-a"],activeSubjectId:"physics-chemistry-a",
  firstUseTourCompleted:true,onboardingSharedProfileDone:true,onboardingSubjectIds:[],
  onboardingReturnSubjectId:null,subjectOnboardingMode:"initial",
  subjectSettings:{"physics-chemistry-a":{profileConfigured:true,recentGrade:"",examTiming:"thisYear",goal:17}},
  subjectProgress:{"physics-chemistry-a":{subjectId:"physics-chemistry-a",version:4,diagnosticDone:true,diagnosticCompletedAt:now,sessions:[],missionHistory:[],competence:{},errorPatterns:{},errorMemoryVersion:1,lastPosition:null,lastActivityAt:now}},
  subjectProgressModelVersion:4,pedagogicalIdVersion:1,betaMode:"internal",
  profile:{schoolYear:"11.º",recentGrade:"",syllabus:"most",examTiming:"thisYear",optionalTopics:[],taughtSubtopicIds:[]},
  _stateVersion:31,_savedAt:now
 };
}
async function openExams(page){
 await page.getByRole('button',{name:'Treinar',exact:true}).last().click();
 await page.getByRole('button',{name:/^📝 Exames/u}).click();
}
test("FQ A · Modelo 2: começar, guardar e sair, retomar e terminar",async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.addInitScript(value=>{if(!localStorage.getItem('a25'))localStorage.setItem('a25',JSON.stringify(value))},fqaState());
 page.on('dialog',dialog=>dialog.accept());
 await page.goto('/');
 await openExams(page);
 await expect(page.getByRole('button',{name:/Exame Completo · 715 · Modelo 1/u})).toBeVisible();
 await page.getByRole('button',{name:/Exame Completo · 715 · Modelo 2/u}).click();
 await expect(page.getByText('ITEM OBRIGATÓRIO')).toBeVisible();
 // Questão 2: cálculo por etapas (9,00 g de água).
 await page.getByRole('button',{name:'Questão 2',exact:true}).click();
 await expect(page.getByRole('heading',{name:/9,00 g de água/u})).toBeVisible();
 await page.getByLabel('Relação / processo').first().fill('n=m/M');
 await page.getByLabel('Resultado').first().fill('0,500');
 await page.getByRole('button',{name:'Guardar e sair'}).click();
 // Com um exame em pausa, o hub mostra-o para continuar.
 await expect(page.getByText('Exame Completo · 715 · Modelo 2').first()).toBeVisible();
 await page.getByRole('button',{name:'Continuar sessão'}).click();
 await expect(page.getByText('Rascunho retomado')).toBeVisible();
 await page.getByRole('button',{name:'Questão 2',exact:true}).click();
 await expect(page.getByLabel('Resultado').first()).toHaveValue('0,500');
 await page.getByRole('button',{name:'Questão 23',exact:true}).click();
 await page.getByRole('button',{name:'Terminar e rever'}).click();
 await page.getByRole('button',{name:/^Entregar com|^Confirmar entrega/u}).click();
 await expect(page.getByText('EXAME COMPLETO · PROVA 715 · MODELO 2')).toBeVisible();
 await expect(page.getByRole('heading',{name:'Revisão do Exame Completo'})).toBeVisible();
});
