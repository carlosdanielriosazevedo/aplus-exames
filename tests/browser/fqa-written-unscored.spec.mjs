import {test,expect} from "@playwright/test";
// Decisões do product owner (2026-12-14): as explicações escritas de FQ A não têm nota, e uma
// resposta escrita só conta com pelo menos 8 palavras.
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
const ANSWER="Meço uma alíquota com pipeta volumétrica, transfiro-a para um balão volumétrico e completo com água até ao traço, homogeneizando no fim.";
async function openExams(page){
 await page.setViewportSize({width:390,height:844});
 await page.addInitScript(value=>{if(!localStorage.getItem('a25'))localStorage.setItem('a25',JSON.stringify(value))},fqaState());
 page.on('dialog',dialog=>dialog.accept());
 await page.goto('/');
 await page.getByRole('button',{name:'Treinar',exact:true}).last().click();
 await page.getByRole('button',{name:/^📝 Exames/u}).click();
}

test("FQ A · mini-exame: explicação escrita com mínimo de 8 palavras e sem nota",async({page})=>{
 await openExams(page);
 await page.getByRole('button',{name:/Mini-exame · Modelo 1/u}).click();
 await page.getByRole('button',{name:'Questão 4',exact:true}).click();
 await expect(page.getByRole('heading',{name:/preparar, por diluição/u})).toBeVisible();
 const text=page.locator('textarea.fqaExamText');
 await text.fill('pipeta e balão');
 await expect(page.getByText('Faltam 5 palavras para a resposta contar (mínimo 8).')).toBeVisible();
 await expect(page.getByRole('button',{name:'Responder'})).toBeDisabled();
 await text.fill(ANSWER);
 await expect(page.getByText(/Faltam \d+ palavras? para a resposta contar/u)).toHaveCount(0);
 await expect(page.getByRole('button',{name:'Responder'})).toBeEnabled();
 await page.getByRole('button',{name:'Questão 12',exact:true}).click();
 await page.getByRole('button',{name:'Terminar e rever'}).click();
 await page.getByRole('button',{name:/^Entregar com|^Confirmar entrega/u}).click();
 await expect(page.getByRole('heading',{name:'Rever o mini-exame'})).toBeVisible();
 await expect(page.getByText('A app corrige a escolha múltipla e os problemas por etapas. As explicações escritas não têm nota: compara cada uma com a grelha.')).toBeVisible();
 const item=page.locator('#fqa-review-FQA-R-MAT-01');
 await expect(item.locator('summary')).toContainText('Sem nota');
 await item.locator('summary').click();
 await expect(item.getByText('Resposta escrita · sem nota',{exact:true})).toBeVisible();
 await expect(item.getByText('O que uma resposta completa tem de dizer',{exact:true})).toBeVisible();
 await expect(item.getByText(/Mede corretamente a solução-mãe/u)).toBeVisible();
 await expect(item.getByText(/pontos|confiança/u)).toHaveCount(0);
});

test("FQ A · Exame Completo: a nota é só sobre os pontos que a app corrige",async({page})=>{
 await openExams(page);
 await page.getByRole('button',{name:/Exame Completo · 715 · Modelo 2/u}).click();
 await page.getByRole('button',{name:'Questão 4',exact:true}).click();
 await expect(page.getByText('10 pontos · sem nota')).toBeVisible();
 await page.locator('textarea.fqaExamText').fill(ANSWER);
 await page.getByRole('button',{name:'Questão 23',exact:true}).click();
 await page.getByRole('button',{name:'Terminar e rever'}).click();
 await page.getByRole('button',{name:/^Entregar com|^Confirmar entrega/u}).click();
 await expect(page.getByRole('heading',{name:'Revisão do Exame Completo'})).toBeVisible();
 // Modelo 2: 30 pontos obrigatórios de explicações escritas ficam fora; 130 + 40 corrigíveis.
 await expect(page.getByText('Pontos que a app corrige: 0.0 / 170')).toBeVisible();
 await expect(page.getByText(/30 pontos obrigatórios no exame real/u)).toBeVisible();
 await expect(page.getByText('0.0 / 130')).toBeVisible();
 await expect(page.getByText('Contam os 4 melhores entre os que a app corrige.')).toBeVisible();
 await expect(page.getByText(/\/ 200/u)).toHaveCount(0);
 const item=page.locator('#fqa-review-FQA-W3-R-MAT-01');
 await expect(item.locator('summary')).toContainText('Sem nota');
 await item.locator('summary').click();
 await expect(item.getByText('O que uma resposta completa tem de dizer',{exact:true})).toBeVisible();
});
