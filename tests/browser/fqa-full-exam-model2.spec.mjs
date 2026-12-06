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
 // Resposta incompleta: a revisão diz o que faltou para a pontuação completa
 // (antes só aparecia nas Missões; pedido do product owner, 2026-12-06).
 await page.locator('summary').filter({hasText:/9,00 g de água/u}).click();
 await expect(page.getByText('O que faltou para teres a pontuação completa').first()).toBeVisible();
});

// Decisão do product owner (2026-12-06): o relógio pausa quando o aluno sai. Simula dois
// dias fora do exame: antes, a retoma abria com o tempo esgotado e entregava o exame.
test("FQ A · o relógio do exame pausa quando o aluno sai",async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.addInitScript(value=>{if(!localStorage.getItem('a25'))localStorage.setItem('a25',JSON.stringify(value))},fqaState());
 page.on('dialog',dialog=>dialog.accept());
 await page.goto('/');
 await openExams(page);
 await page.getByRole('button',{name:/Exame Completo · 715 · Modelo 2/u}).click();
 await expect(page.getByText('ITEM OBRIGATÓRIO')).toBeVisible();
 await page.getByRole('button',{name:'Guardar e sair'}).click();
 await page.evaluate(()=>{
  const twoDays=2*86400000;
  const draftKey='applus:fqa-exam-draft:v1:fqa-full-715-2';
  const clockKey='applus:exam-clock:v1:fqa:fqa-full-715-2';
  const draft=JSON.parse(localStorage.getItem(draftKey));
  const clock=JSON.parse(localStorage.getItem(clockKey));
  if(!draft||!clock||clock.startedAt!==draft.startedAt)throw new Error('relógio do exame não guardado');
  localStorage.setItem(draftKey,JSON.stringify({...draft,startedAt:draft.startedAt-twoDays,updatedAt:draft.updatedAt-twoDays}));
  localStorage.setItem(clockKey,JSON.stringify({...clock,startedAt:clock.startedAt-twoDays}));
 });
 await page.reload();
 await page.getByRole('button',{name:'Continuar sessão'}).click();
 await expect(page.getByText('Rascunho retomado')).toBeVisible();
 await expect(page.getByText(/Tempo · 1[01]\d:\d\d|Tempo · 120:00/u)).toBeVisible();
 await expect(page.getByText(/Tolerância ·/u)).toHaveCount(0);
});
