import {test,expect} from "@playwright/test";
// Problemas de cálculo de FQ A corrigidos como na prova 715 (2026-12-31): o aluno escreve como no papel,
// com o teclado do telemóvel, e a revisão diz quanto vale cada etapa e porquê.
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
async function openExam(page,model){
 await page.setViewportSize({width:390,height:844});
 await page.addInitScript(value=>{if(!localStorage.getItem('a25'))localStorage.setItem('a25',JSON.stringify(value))},fqaState());
 page.on('dialog',dialog=>dialog.accept());
 await page.goto('/');
 await page.getByRole('button',{name:'Treinar',exact:true}).last().click();
 await page.getByRole('button',{name:/^📝 Exames/u}).click();
 await page.getByRole('button',{name:new RegExp(`Exame Completo · 715 · Modelo ${model}`,'u')}).click();
 await expect(page.getByText('ITEM OBRIGATÓRIO')).toBeVisible();
}
const question=(page,number)=>page.getByRole('button',{name:`Questão ${number}`,exact:true}).click();
async function fill(page,rows){
 for(const [index,[work,result,unit]] of rows.entries()){
  const step=page.locator('.fqaStep').nth(index);
  await step.getByLabel('Relação / processo').fill(work);
  if(result!==undefined)await step.getByLabel('Resultado').fill(result);
  if(unit!==undefined)await step.getByLabel('Unidade').fill(unit);
 }
}
async function finish(page){
 await question(page,23);
 await page.getByRole('button',{name:'Terminar e rever'}).click();
 await page.getByRole('button',{name:/^Entregar com|^Confirmar entrega/u}).click();
 await expect(page.getByRole('heading',{name:'Revisão do Exame Completo'})).toBeVisible();
}
const review=(page,text)=>page.locator('details.reviewChapter').filter({hasText:text});

test("uma resolução escrita como no papel vale a cotação toda, e um erro diz quanto custa",async({page})=>{
 await openExam(page,2);
 // Questão 2: átomos em 9,00 g de água, só com números, x e vírgulas.
 await question(page,2);
 await expect(page.getByText('12 pontos',{exact:true})).toBeVisible();
 await fill(page,[["9/18","0,5","mol"],["0,5x6,02x10^23","3,01x10^23",""],["2x3,01x10^23","6,02x10^23",""]]);
 // A caixa da unidade não mostra a resposta.
 await expect(page.locator('.fqaStep').first().getByLabel('Unidade')).toHaveAttribute('placeholder','Unidade');
 // Questão 6: erro na subtração das temperaturas, com tudo o resto coerente.
 await question(page,6);
 await expect(page.getByRole('heading',{name:/aquecedor de imersão/u})).toBeVisible();
 await fill(page,[["ΔT=43-18=22,5; Q=0,4x4180x22,5","37620","J"],["500x100","50000","J"],["37620/50000x100","75,2","%"]]);
 // Questão 9: processo por palavras numa etapa, que a app não avalia.
 await question(page,9);
 await expect(page.getByRole('heading',{name:/bola de 0,500 kg/u})).toBeVisible();
 await fill(page,[["√(2x20/9,8)","2,02","s"],["usei a tabela de valores que fiz na aula","19,8","m/s"],["1/2x0,5x19,8^2","98","J"]]);
 await finish(page);
 // 12 + 11 + 8 pontos confirmados, em 170.
 await expect(page.getByText('Pontos que a app corrige: 31.0 / 170')).toBeVisible();

 const water=review(page,/9,00 g de água/u);
 await water.locator('summary').first().click();
 await expect(water.getByText('Indicação provisória · 12/12 pontos')).toBeVisible();
 await expect(water.getByText('O que faltou para teres a pontuação completa')).toHaveCount(0);

 const heater=review(page,/aquecedor de imersão/u);
 await heater.locator('summary').first().click();
 await expect(heater.getByText('Indicação provisória · 11/12 pontos')).toBeVisible();
 await expect(heater.getByText('Etapa 1 · Erro de cálculo')).toBeVisible();
 await expect(heater.getByText(/«43-18» dá 25,0/u)).toBeVisible();
 await expect(heater.getByText('Etapa 3 · Certa com o valor anterior')).toBeVisible();
 await expect(heater.getByText('Desconto por erros: −1 ponto')).toBeVisible();

 const ball=review(page,/bola de 0,500 kg/u);
 await ball.locator('summary').first().click();
 await expect(ball.getByText('Avaliação automática incompleta · 8/12 pontos confirmados')).toBeVisible();
 await expect(ball.getByText('Faltam 4 pontos por confirmar.')).toBeVisible();
 await expect(ball.getByText('O que faltou para teres a pontuação completa')).toBeVisible();
});

test("a barra de símbolos escreve na caixa onde está o cursor",async({page})=>{
 await openExam(page,2);
 await question(page,2);
 const step=page.locator('.fqaStep').nth(1);
 await expect(page.getByRole('group',{name:'Símbolos'})).toHaveCount(0);
 const result=step.getByLabel('Resultado');
 await result.click();
 await result.pressSequentially('3,01');
 await step.getByRole('button',{name:'Potência de dez'}).click();
 await expect(result).toBeFocused();
 await page.keyboard.type('23');
 await expect(result).toHaveValue('3,01×10^23');
 const work=step.getByLabel('Relação / processo');
 await work.click();
 await work.pressSequentially('N=n');
 await step.getByRole('button',{name:'Multiplicar'}).click();
 await page.keyboard.type('NA');
 await expect(work).toHaveValue('N=n×NA');
 // Só a etapa em que se está a escrever tem a barra, e nada sai do ecrã.
 await expect(page.getByRole('group',{name:'Símbolos'})).toHaveCount(1);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
});

test("um Modelo 1 deixado a meio antes da mudança continua a abrir",async({page})=>{
 await openExam(page,1);
 await question(page,2);
 await fill(page,[["5,4/27","0,2","mol"]]);
 await page.getByRole('button',{name:'Guardar e sair'}).click();
 await page.evaluate(()=>{
  const key='applus:fqa-exam-draft:v1:fqa-full-715',draft=JSON.parse(localStorage.getItem(key));
  localStorage.setItem(key,JSON.stringify({...draft,itemIds:draft.itemIds.map(id=>id==='FQA-C-WAV-01'?'FQA-R-WAV-01':id),answers:{...draft.answers,'FQA-R-WAV-01':'resposta antiga'}}));
 });
 await page.reload();
 await page.getByRole('button',{name:'Continuar sessão'}).click();
 await expect(page.getByText('Rascunho retomado')).toBeVisible();
 await question(page,2);
 await expect(page.locator('.fqaStep').first().getByLabel('Resultado')).toHaveValue('0,2');
 await question(page,11);
 await expect(page.getByRole('heading',{name:/frequência 250 Hz/u})).toBeVisible();
});
