import {test,expect} from "@playwright/test";
// Exame Completo de Português · Modelo 2 (2026-12-05): começar, sair, retomar o
// rascunho e entregar. No 11.º ano os Exames Completos ficam bloqueados.
function state(schoolYear){
 const now=Date.now();
 return {
  goal:17,xp:0,diagnosticDone:false,diagnosticAnswers:0,
  selectedSubjectIds:["portuguese"],activeSubjectId:"portuguese",
  firstUseTourCompleted:true,onboardingSharedProfileDone:true,onboardingSubjectIds:[],
  onboardingReturnSubjectId:null,subjectOnboardingMode:"initial",
  subjectSettings:{portuguese:{profileConfigured:true,recentGrade:"",examTiming:"thisYear",goal:17}},
  subjectProgress:{portuguese:{subjectId:"portuguese",version:4,diagnosticDone:true,diagnosticCompletedAt:now,sessions:[],missionHistory:[],competence:{},errorPatterns:{},errorMemoryVersion:1,lastPosition:null,lastActivityAt:now}},
  subjectProgressModelVersion:4,pedagogicalIdVersion:1,betaMode:"internal",
  profile:{schoolYear,recentGrade:"",syllabus:"most",examTiming:"thisYear",optionalTopics:[],taughtSubtopicIds:[]},
  _stateVersion:31,_savedAt:now
 };
}
async function openExams(page){
 await page.getByRole('button',{name:'Treinar',exact:true}).last().click();
 await page.getByRole('button',{name:/^📝 Exames/u}).click();
}
test("12.º ano · Modelo 2: começar, sair, retomar e entregar",async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.addInitScript(value=>{if(!localStorage.getItem('a25'))localStorage.setItem('a25',JSON.stringify(value))},state("12.º"));
 page.on('dialog',dialog=>dialog.accept());
 await page.goto('/');
 await openExams(page);
 await expect(page.getByRole('button',{name:/Exame Completo · Modelo 1/u})).toBeVisible();
 await page.getByRole('button',{name:/Exame Completo · Modelo 2/u}).click();
 await expect(page.getByRole('heading',{name:'Simulado completo · Modelo 2'})).toBeVisible();
 await page.getByRole('textbox').first().fill('Na infância havia espontaneidade; no presente, a consciência paralisa o sujeito poético.');
 await page.getByRole('button',{name:'Seguinte'}).click();
 await page.getByRole('button',{name:'Seguinte'}).click();
 await page.locator('.ptx-options button').first().click();
 await page.getByRole('button',{name:'Sair',exact:true}).click();
 await expect(page.getByText('Exame Completo de Português · Modelo 2').first()).toBeVisible();
 await page.getByRole('button',{name:'Continuar sessão'}).first().click();
 await expect(page.getByRole('heading',{name:'Simulado completo · Modelo 2'})).toBeVisible();
 await expect(page.locator('.ptx-options button.is-selected')).toHaveCount(1);
 await page.getByRole('button',{name:'Ir para Grupo I · Parte A, item 1'}).click();
 await expect(page.getByRole('textbox').first()).toHaveValue(/espontaneidade/u);
 await page.getByRole('button',{name:'Ir para Grupo III, item 1'}).click();
 await page.getByRole('button',{name:'Terminar e rever o exame'}).click();
 await page.getByRole('button',{name:/^Entregar com|^Confirmar entrega/u}).click();
 await expect(page.getByRole('heading',{name:'Rever o Exame Completo'})).toBeVisible();
 await expect(page.getByText('Modelo de classificação 2026')).toBeVisible();
});
test("11.º ano: os Exames Completos de Português ficam bloqueados",async({page})=>{
 await page.setViewportSize({width:1366,height:768});
 await page.addInitScript(value=>{if(!localStorage.getItem('a25'))localStorage.setItem('a25',JSON.stringify(value))},state("11.º"));
 await page.goto('/');
 await openExams(page);
 await expect(page.getByText('Exames Completos · 2 modelos')).toBeVisible();
 await expect(page.getByRole('button',{name:/Exame Completo · Modelo/u})).toHaveCount(0);
});
