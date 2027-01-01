import {test,expect} from "@playwright/test";
// Decisões do product owner (2026-12-14): as explicações escritas de FQ A não têm nota; o aluno
// avalia cada critério da grelha (autoavaliação), sem pontos e fora de toda a evidência; uma
// resposta escrita só conta com pelo menos 8 palavras.
const ANSWER="Meço uma alíquota com pipeta volumétrica, transfiro-a para um balão volumétrico e completo com água até ao traço, homogeneizando no fim.";
const FQA="physics-chemistry-a";
function fqaState(progress={}){
 const now=Date.now();
 return {
  goal:17,xp:0,diagnosticDone:false,diagnosticAnswers:0,
  selectedSubjectIds:[FQA],activeSubjectId:FQA,
  firstUseTourCompleted:true,onboardingSharedProfileDone:true,onboardingSubjectIds:[],
  onboardingReturnSubjectId:null,subjectOnboardingMode:"initial",
  subjectSettings:{[FQA]:{profileConfigured:true,recentGrade:"",examTiming:"thisYear",goal:17}},
  subjectProgress:{[FQA]:{subjectId:FQA,version:4,diagnosticDone:true,diagnosticCompletedAt:now,sessions:[],missionHistory:[],competence:{},errorPatterns:{},errorMemoryVersion:1,lastPosition:null,lastActivityAt:now,...progress}},
  subjectProgressModelVersion:4,pedagogicalIdVersion:1,betaMode:"internal",
  profile:{schoolYear:"11.º",recentGrade:"",syllabus:"most",examTiming:"thisYear",optionalTopics:[],taughtSubtopicIds:[]},
  _stateVersion:31,_savedAt:now
 };
}
async function openWith(page,state){
 await page.setViewportSize({width:390,height:844});
 await page.addInitScript(value=>{if(!localStorage.getItem('a25'))localStorage.setItem('a25',JSON.stringify(value))},state);
 page.on('dialog',dialog=>dialog.accept());
 await page.goto('/');
}
async function openExams(page){
 await openWith(page,fqaState());
 await page.getByRole('button',{name:'Treinar',exact:true}).last().click();
 await page.getByRole('button',{name:/^📝 Exames/u}).click();
}
const levelGroups=scope=>scope.getByRole('group',{name:/^O que a tua resposta mostra no critério/u});

test("FQ A · Missão retomada: a resposta gravada «sem nota» volta com a autoavaliação, que guarda cada escolha",async({page})=>{
 const now=Date.now();
 // Sessão em pausa gravada antes da autoavaliação: a resposta escrita estava «sem nota».
 const saved={status:"written-unscored",final:false,correct:null,points:null,maxPoints:10,provisionalPoints:null,penalty:0,type1Count:0,type2Count:0,requiresReview:false,gradingMode:"unscored-written",classificationMode:null,countsForExamScore:false,responseText:ANSWER};
 const lastPosition={sessionId:"fqa-test-mission",kind:"mission",label:"Missão de hoje",domain:null,itemIds:["FQA-R-MAT-01"],current:0,results:[saved],currentResult:saved,currentAnswer:ANSWER,optionOrder:2,startedAt:now-60000,updatedAt:now-30000};
 await openWith(page,fqaState({lastPosition}));
 await page.getByRole('button',{name:'Continuar sessão'}).first().click();
 await expect(page.getByText('Autoavaliação · sem nota',{exact:true})).toBeVisible();
 const next=page.getByRole('button',{name:'Avalia todos os critérios'});
 await expect(next).toBeDisabled();
 const groups=levelGroups(page);
 await expect(groups).toHaveCount(3);
 await expect(page.getByText('0 de 3 critérios avaliados')).toBeVisible();
 await groups.nth(0).getByRole('button',{name:'Cumpri'}).click();
 await expect(page.getByText('1 de 3 critérios avaliados')).toBeVisible();
 // A escolha fica guardada: depois de recarregar, a retoma mostra-a.
 await page.reload();
 await page.getByRole('button',{name:'Continuar sessão'}).first().click();
 await expect(levelGroups(page).nth(0).getByRole('button',{name:'Cumpri'})).toHaveAttribute('aria-pressed','true');
 await levelGroups(page).nth(1).getByRole('button',{name:'Parcial'}).click();
 await levelGroups(page).nth(2).getByRole('button',{name:'Ainda não'}).click();
 await expect(page.getByText('Para a próxima resposta',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Ver resultado'}).click();
 await expect(page.getByRole('heading',{name:'Missão concluída'})).toBeVisible();
 await expect(page.getByText('resposta escrita com autoavaliação',{exact:true})).toBeVisible();
 // A autoavaliação não é evidência: conta-se como resposta escrita, sem tentativas nem Domínio.
 const stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('a25')));
 const progress=stored.subjectProgress["physics-chemistry-a"];
 const rows=Object.values(progress.competence);
 expect(rows.reduce((sum,row)=>sum+(row.writtenAnswers||0),0)).toBe(1);
 expect(rows.reduce((sum,row)=>sum+(row.attempts||0)+(row.deterministicAttempts||0),0)).toBe(0);
 expect(Object.values(progress.domainEvidence||{}).reduce((sum,row)=>sum+(row.deterministicAttempts||0),0)).toBe(0);
 expect(progress.sessions.at(-1).results[0]).toMatchObject({gradingMode:"fqa-self-assessment",rubricCompleted:true});
 expect(progress.errorPatterns).toEqual({});
});

test("FQ A · mini-exame: mínimo de 8 palavras, sem nota e autoavaliação na revisão",async({page})=>{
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
 await expect(page.getByText(/As explicações escritas não têm nota: avalia cada uma com a grelha\. A tua autoavaliação não conta para o resultado nem para o progresso\./u)).toBeVisible();
 await expect(page.getByText('sem nota · 0 de 1 autoavaliadas')).toBeVisible();
 const item=page.locator('#fqa-review-FQA-R-MAT-01');
 await expect(item.locator('summary').first()).toContainText('Por avaliar');
 await item.locator('summary').first().click();
 await expect(item.getByText('Autoavaliação · sem nota',{exact:true})).toBeVisible();
 await expect(item.getByText('O que uma resposta completa tem de dizer',{exact:true})).toBeVisible();
 await expect(item.getByText(/Mede corretamente a solução-mãe/u)).toBeVisible();
 // Nenhum ponto para a resposta do aluno: «pontos» só aparece na tabela de quanto vale no exame.
 await expect(item.getByText(/confiança/u)).toHaveCount(0);
 expect(await item.getByText(/pontos/u).evaluateAll(nodes=>nodes.every(node=>node.closest('.fqaExamLevels')))).toBe(true);
 await item.getByText('Quanto vale no exame').click();
 await expect(item.getByText(/os três aspetos, bem articulados e em linguagem científica/u)).toBeVisible();
 const groups=levelGroups(item);
 for(let index=0;index<await groups.count();index++)await groups.nth(index).getByRole('button',{name:'Cumpri'}).click();
 await expect(item.locator('summary').first()).toContainText('Autoavaliada');
 await expect(page.getByText('sem nota · 1 de 1 autoavaliadas')).toBeVisible();
 await expect(item.getByText('Segundo a tua autoavaliação, a resposta cumpre todos os critérios.')).toBeVisible();
});

test("FQ A · Exame Completo: a nota é só sobre os pontos que a app corrige, mesmo com autoavaliação",async({page})=>{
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
 await expect(item.locator('summary').first()).toContainText('Por avaliar');
 await item.locator('summary').first().click();
 await expect(item.getByText('O que uma resposta completa tem de dizer',{exact:true})).toBeVisible();
 const groups=levelGroups(item);
 for(let index=0;index<await groups.count();index++)await groups.nth(index).getByRole('button',{name:'Cumpri'}).click();
 await expect(item.locator('summary').first()).toContainText('Autoavaliada');
 // Marcar tudo «Cumpri» não muda a nota da app.
 await expect(page.getByText('Pontos que a app corrige: 0.0 / 170')).toBeVisible();
 await expect(page.getByText(/\/ 200/u)).toHaveCount(0);
});
