import {test,expect} from "@playwright/test";
// Exames Completos de Matemática A (Modelo 1 desde 2026-12-04, Modelo 2 desde 2026-12-05):
// começar, guardar e sair (relógio parado), retomar, entregar e ver a classificação em
// 200 pontos. Só no 12.º ano ou para quem já terminou o secundário.
function state(schoolYear){
 const now=Date.now();
 return {
  goal:17,xp:0,diagnosticDone:true,diagnosticAnswers:0,
  selectedSubjectIds:["math-a"],activeSubjectId:"math-a",
  firstUseTourCompleted:true,onboardingSharedProfileDone:true,onboardingSubjectIds:[],
  onboardingReturnSubjectId:null,subjectOnboardingMode:"initial",
  subjectSettings:{"math-a":{profileConfigured:true,recentGrade:"",examTiming:"thisYear",goal:17}},
  subjectProgress:{},subjectProgressModelVersion:4,pedagogicalIdVersion:1,betaMode:"internal",
  profile:{schoolYear,recentGrade:"",syllabus:"most",examTiming:"thisYear",optionalTopics:[],taughtSubtopicIds:[]},
  _stateVersion:31,_savedAt:now
 };
}
async function openExams(page){
 await page.getByRole('button',{name:'Treinar',exact:true}).last().click();
 await page.getByRole('button',{name:/^📝 Exames/u}).click();
}
test("12.º ano: começar, sair, retomar e entregar o Exame Completo",async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.addInitScript(value=>{if(!localStorage.getItem('a25'))localStorage.setItem('a25',JSON.stringify(value))},state("12.º"));
 page.on('dialog',dialog=>dialog.accept());
 await page.goto('/');
 await openExams(page);
 const start=page.getByRole('button',{name:/Exame Completo · Modelo 1/u});
 await expect(start).toContainText('Começar');
 await start.click();
 await expect(page.getByText('ITEM OBRIGATÓRIO')).toBeVisible();
 await expect(page.getByText(/Tempo · 1[45]\d:\d\d|Tempo · 150:00/u)).toBeVisible();
 // Item 1 é de escolha múltipla: escolhe a opção D.
 await page.locator('.examOpts button').nth(3).click();
 await page.getByRole('button',{name:'Seguinte →'}).click();
 // Item 2 é por etapas.
 await page.getByLabel(/1\. Produto escalar/u).fill('4');
 await page.getByRole('button',{name:'Guardar e sair'}).click();
 await expect(page.getByRole('button',{name:/Exame Completo · Modelo 1/u})).toContainText('Continuar');
 await page.getByRole('button',{name:/Exame Completo · Modelo 1/u}).click();
 await expect(page.getByText('Exame retomado')).toBeVisible();
 await expect(page.getByLabel(/1\. Produto escalar/u)).toHaveValue('4');
 await page.getByRole('button',{name:'Questão 18'}).click();
 await page.getByRole('button',{name:'Terminar e entregar'}).click();
 await page.getByRole('button',{name:/^Entregar com|^Confirmar entrega/u}).click();
 await expect(page.getByRole('heading',{name:/\/ 200 pontos/u})).toBeVisible();
 await expect(page.getByText('Contam os 4 melhores.')).toBeVisible();
 await page.getByRole('button',{name:'Voltar aos exames'}).click();
 await expect(page.getByRole('button',{name:/Exame Completo · Modelo 1/u})).toContainText('Começar');
});
test("Modelo 2: itens próprios e rascunho independente do Modelo 1",async({page})=>{
 await page.setViewportSize({width:1366,height:768});
 await page.addInitScript(value=>{if(!localStorage.getItem('a25'))localStorage.setItem('a25',JSON.stringify(value))},state("Já terminei o secundário"));
 page.on('dialog',dialog=>dialog.accept());
 await page.goto('/');
 await openExams(page);
 const model2=page.getByRole('button',{name:/Exame Completo · Modelo 2/u});
 await expect(model2).toContainText('Começar');
 await model2.click();
 await expect(page.getByText('ITEM OBRIGATÓRIO')).toBeVisible();
 await page.getByRole('button',{name:'Questão 2'}).click();
 await page.getByLabel(/1\. Valor de cos\(α\)/u).fill('-4/5');
 await page.getByRole('button',{name:'Guardar e sair'}).click();
 await expect(page.getByRole('button',{name:/Exame Completo · Modelo 2/u})).toContainText('Continuar');
 await expect(page.getByRole('button',{name:/Exame Completo · Modelo 1/u})).toContainText('Começar');
 await page.getByRole('button',{name:/Exame Completo · Modelo 2/u}).click();
 await expect(page.getByLabel(/1\. Valor de cos\(α\)/u)).toHaveValue('-4/5');
 await page.getByRole('button',{name:'Questão 18'}).click();
 await page.getByRole('button',{name:'Terminar e entregar'}).click();
 await page.getByRole('button',{name:/^Entregar com|^Confirmar entrega/u}).click();
 await expect(page.getByRole('heading',{name:/\/ 200 pontos/u})).toBeVisible();
 await expect(page.getByText('EXAME COMPLETO · PROVA 635 · MODELO 2')).toBeVisible();
});
test("11.º ano: os Exames Completos ficam bloqueados com explicação",async({page})=>{
 await page.setViewportSize({width:1366,height:768});
 await page.addInitScript(value=>{if(!localStorage.getItem('a25'))localStorage.setItem('a25',JSON.stringify(value))},state("11.º"));
 await page.goto('/');
 await openExams(page);
 const button=page.getByRole('button',{name:/Exames Completos · 2 modelos/u});
 await expect(button).toBeDisabled();
 await expect(button).toContainText('Disponíveis no 12.º ano');
 await expect(page.getByRole('button',{name:/Exame Completo · Modelo/u})).toHaveCount(0);
});
