import {test,expect} from "@playwright/test";

// O Grupo III da prova 639 (um texto de 200 a 350 palavras, 44 pontos) treina-se no Treino Livre, e os
// Exames Completos têm os formatos do exame: completar o texto e escolher três afirmações em cinco.
// Dados sintéticos. Regras e fontes em docs/PORTUGUESE_639_GRADING.md.
const words=count=>Array.from({length:count},(_,index)=>["o","cartoon","mostra","uma","balança","e","critica","o","consumo"][index%9]).join(" ");

function baseState(schoolYear,extra={}){
  const now=Date.now();
  return {goal:17,xp:120,diagnosticDone:false,diagnosticAnswers:0,selectedSubjectIds:["portuguese"],activeSubjectId:"portuguese",firstUseTourCompleted:true,
    onboardingSharedProfileDone:true,onboardingSubjectIds:[],onboardingReturnSubjectId:null,subjectOnboardingMode:"initial",
    subjectSettings:{portuguese:{profileConfigured:true,curriculumConfigured:true,recentGrade:"",examTiming:"thisYear",goal:17,...extra}},
    subjectProgress:{portuguese:{subjectId:"portuguese",version:4,diagnosticDone:true,diagnosticCompletedAt:now-100_000,sessions:[],missionHistory:[],competence:{},errorPatterns:{},errorMemoryVersion:1,lastPosition:null,lastActivityAt:now}},
    subjectProgressModelVersion:4,pedagogicalIdVersion:1,betaMode:"internal",
    profile:{schoolYear,recentGrade:"",syllabus:"most",examTiming:"thisYear",optionalTopics:[],taughtSubtopicIds:[]},
    _stateVersion:31,_savedAt:now};
}
async function seed(page,state){
  await page.addInitScript(value=>{if(!localStorage.getItem("a25"))localStorage.setItem("a25",JSON.stringify(value))},state);
}
const train=page=>page.getByRole("button",{name:"Treinar",exact:true}).last().click();
const choose=(grid,group,name)=>grid.getByRole("group",{name:group}).getByRole("button",{name,exact:typeof name==="string"}).click();
const overflow=page=>page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
async function openLongWriting(page){
  await train(page);
  await page.getByRole("button",{name:/^🎯|Treino Livre/u}).first().click();
  await page.getByRole("button",{name:"Escrita",exact:true}).click();
  await page.getByRole("button",{name:/^Texto longo · Grupo III do exame/u}).click();
}
async function gradeText(grid,[genre,theme,order],errors){
  await choose(grid,"Género e formato",genre);
  await choose(grid,"Tema e pertinência",theme);
  await choose(grid,"Organização e coesão",order);
  await choose(grid,/^Erros do tipo A/u,errors[0]);
  await choose(grid,/^Erros do tipo B/u,errors[1]);
}

test("Treino · apreciação crítica: a imagem, o que o texto tem de ter, a grelha do exame e o resumo",async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await seed(page,baseState("10.º"));
  await page.goto("/");
  await openLongWriting(page);
  // O nível não se aplica a um texto: escolhe-se o género.
  await expect(page.getByRole("heading",{name:"4. Que texto?"})).toBeVisible();
  await expect(page.getByRole("heading",{name:"4. Nível"})).toHaveCount(0);
  await page.getByRole("button",{name:/^Apreciação crítica/u}).click();
  await expect(page.getByText("onde vale 44 dos 200 pontos",{exact:false})).toBeVisible();
  await page.getByRole("button",{name:"Começar texto",exact:true}).click();

  const image=page.getByRole("img",{name:/^Cartoon a cores\. Uma grande balança/u});
  await expect(image).toBeVisible();
  expect(await image.evaluate(element=>element.complete&&element.naturalWidth>0)).toBe(true);
  await expect(page.getByText("O teu texto tem de ter:")).toBeVisible();
  await expect(page.getByText("um comentário crítico apoiado em, pelo menos, três aspetos da imagem;")).toBeVisible();
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  await page.locator("textarea").fill(words(210));
  await page.getByRole("button",{name:"Responder",exact:true}).click();

  // O texto de referência diz o que cada parágrafo faz.
  for(const part of ["Descrição da imagem","Comentário: 1.º aspeto","Comentário: 2.º aspeto","Comentário: 3.º aspeto","Conclusão"])await expect(page.locator(".referenceText small").getByText(part,{exact:true})).toBeVisible();
  const grid=page.getByRole("region",{name:"Autoavaliação por critérios"});
  await expect(grid).toContainText("Extensão: 210 palavras");
  await choose(grid,"Género e formato",/^Nível 3/u);
  await expect(grid).toContainText("Para o nível 4: descreve a imagem com os elementos que mais contam, comenta três ou mais aspetos diferentes");
  await gradeText(grid,[/^Nível 3/u,/^Nível 4/u,/^Nível 4/u],["2","1"]);
  await page.getByRole("button",{name:"Ver resultado",exact:true}).click();

  await expect(page.getByRole("heading",{name:"Texto concluído"})).toBeVisible();
  const outcome=page.getByRole("region",{name:"A tua autoavaliação"});
  await expect(outcome.getByRole("listitem")).toHaveText([/^Género e formatoNível 3 de 4Para o nível 4/u,/^Tema e pertinênciaNível 4 de 4$/u,/^Organização e coesãoNível 4 de 4$/u,/^Correção linguísticaCom descontos/u]);
  // Sem nota nem contagem de respostas certas.
  await expect(page.getByText(/0\/0|\d+ ?\/ ?44|respostas certas/u)).toHaveCount(0);
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem("a25")).subjectProgress.portuguese.sessions.at(-1));
  expect(saved).toMatchObject({kind:"training",itemIds:["PT639-FND-335"]});
  // No próximo texto deste género volta o que o aluno fez há mais tempo; em opinião, um diferente.
  await page.getByRole("button",{name:"Treinar outra coisa",exact:true}).click();
  await expect(page.getByRole("button",{name:/^📝 Exames/u})).toBeVisible();
});

test("Treino · texto de opinião: cada proposta aparece uma vez antes de repetir",async({page})=>{
  await page.setViewportSize({width:390,height:844});
  const state=baseState("12.º");
  state.subjectProgress.portuguese.sessions=["PT639-FND-012","PT639-FND-334","PT639-FND-338"].map((id,index)=>({sessionId:`s${index}`,subjectId:"portuguese",kind:"training",label:"Texto de opinião · 12.º",domain:"escrita",itemIds:[id],completedAt:Date.now()-(10-index)*60_000,total:1,finalCount:0,correct:0}));
  await seed(page,state);
  page.on("dialog",dialog=>dialog.accept());
  await page.goto("/");
  await openLongWriting(page);
  await page.getByRole("button",{name:"Começar texto",exact:true}).click();
  await expect(page.getByRole("heading",{name:/reutilizar espaços existentes para fins culturais/u})).toBeVisible();
  await expect(page.getByText("dois argumentos diferentes, cada um com um exemplo que o mostre;")).toBeVisible();
  // Uma pausa a meio não perde o texto.
  await page.locator("textarea").fill("Na minha opinião, reutilizar é melhor do que construir de raiz.");
  await page.getByRole("button",{name:"Guardar e sair"}).click();
  await page.getByRole("button",{name:"Continuar sessão",exact:true}).first().click();
  await expect(page.locator("textarea")).toHaveValue("Na minha opinião, reutilizar é melhor do que construir de raiz.");
});

test("Exame Completo · completar o texto e escolher três afirmações valem a cotação toda ou zero",async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await seed(page,baseState("12.º"));
  page.on("dialog",dialog=>dialog.accept());
  await page.goto("/");
  await train(page);
  await page.getByRole("button",{name:/^📝 Exames/u}).click();
  await page.getByRole("button",{name:/Exame Completo · Modelo 1/u}).click();

  const item3=page.getByRole("button",{name:"Ir para Grupo I · Parte A, item 3"});
  await item3.click();
  await expect(page.getByText("Completar o texto",{exact:true})).toBeVisible();
  const gapA=page.getByRole("radiogroup",{name:"Espaço a)"}),gapB=page.getByRole("radiogroup",{name:"Espaço b)"});
  await gapA.getByRole("radio",{name:/focalização interna/u}).click();
  await expect(page.locator(".gapText .gapSlot.is-filled")).toHaveText(["focalização interna"]);
  await expect(item3).not.toHaveClass(/is-answered/u);
  await gapB.getByRole("radio",{name:/ainda não consegue dar a despedida por terminada/u}).click();
  await expect(item3).toHaveClass(/is-answered/u);
  expect(await overflow(page)).toBeLessThanOrEqual(0);

  await page.getByRole("button",{name:"Ir para Grupo I · Parte B, item 6"}).click();
  const statements=page.getByRole("group",{name:"Escolhe 3 afirmações"}).getByRole("checkbox");
  for(const index of [0,1,2])await statements.nth(index).click();
  await expect(page.getByText(/^Já tens 3\./u)).toBeVisible();
  // Uma quarta não entra. (O toque vai direto ao botão: em ecrãs baixos, a barra «Seguinte» pode tapá-lo.)
  await statements.nth(4).dispatchEvent("click");
  await expect(statements.nth(4)).toHaveAttribute("aria-checked","false");
  expect(await overflow(page)).toBeLessThanOrEqual(0);

  // As respostas sobrevivem a fechar a app.
  await page.reload();
  await page.getByRole("button",{name:/^Continuar/u}).first().click();
  await page.getByRole("button",{name:"Ir para Grupo I · Parte B, item 6"}).click();
  await expect(statements.nth(1)).toHaveAttribute("aria-checked","true");

  await page.getByRole("button",{name:"Ir para Grupo III, item 1"}).click();
  await expect(page.getByText("O teu texto tem de ter:")).toBeVisible();
  await page.getByRole("button",{name:"Terminar e rever o exame"}).click();
  await page.getByRole("button",{name:/^Entregar com|^Confirmar entrega/u}).click();
  const review3=page.locator("#ptx-review-PT639-FULL-G1-Q3-2027"),review6=page.locator("#ptx-review-PT639-FULL-G1-Q6-2027");
  await expect(review3.getByText("Correta",{exact:true})).toBeVisible();
  await expect(review3).toContainText("Grupo I · Parte A · 3");
  await expect(review6.getByText("A rever",{exact:true})).toBeVisible();
  await expect(review6).toContainText("A tua resposta: I, II, III");
  await expect(review6).toContainText("Resposta correta: I, III, V");
  await expect(review6.locator("li.is-true")).toHaveCount(3);
  expect(await overflow(page)).toBeLessThanOrEqual(0);
});

test("Exame Completo · Modelo 2: o Grupo III é uma apreciação crítica, e uma prova já começada mantém as perguntas antigas",async({page})=>{
  await page.setViewportSize({width:390,height:844});
  const ids=["G1-Q1","G1-Q2","G1-Q3","G1-Q4","G1-Q5","G1-Q6","G1-Q7","G2-Q1","G2-Q2","G2-Q3","G2-Q4","G2-Q5","G2-Q6","G2-Q7","G3-Q1"].map(id=>`PT639-FULL2-${id}`);
  const text="Um texto de opinião escrito antes da mudança, que o aluno não pode perder.";
  await seed(page,baseState("12.º",{selectedMiniExamId:"full-2",miniExamDraft:{version:2,examId:"full-2",itemIds:ids,index:14,review:false,answers:{"PT639-FULL2-G3-Q1":text,"PT639-FULL2-G1-Q3":1},selfAssessment:{},revisionDrafts:{},revisions:{},dismissedWritingFocus:{},markedForReview:[],attemptId:"ptx-antiga",startedAt:Date.now()-60_000,updatedAt:Date.now()}}));
  page.on("dialog",dialog=>dialog.accept());
  await page.goto("/");
  await train(page);
  await page.getByRole("button",{name:/^📝 Exames/u}).click();
  await page.getByRole("button",{name:/^Continuar/u}).first().click();
  await expect(page.locator("textarea")).toHaveValue(text);
  await expect(page.getByRole("heading",{name:/ensinar a formular perguntas/u})).toBeVisible();
  await expect(page.locator(".taskFigure")).toHaveCount(0);

  // Uma prova nova pede a apreciação crítica.
  await page.evaluate(()=>{const state=JSON.parse(localStorage.getItem("a25"));delete state.subjectSettings.portuguese.miniExamDraft;localStorage.setItem("a25",JSON.stringify(state))});
  await page.reload();
  await train(page);
  await page.getByRole("button",{name:/^📝 Exames/u}).click();
  await page.getByRole("button",{name:/Exame Completo · Modelo 2/u}).click();
  await page.getByRole("button",{name:"Ir para Grupo III, item 1"}).click();
  await expect(page.getByRole("heading",{name:/^Escreve uma apreciação crítica do cartoon «Volta completa»/u})).toBeVisible();
  await expect(page.getByRole("img",{name:/^Cartoon a cores\. Um relógio enorme/u}).first()).toBeVisible();
  expect(await overflow(page)).toBeLessThanOrEqual(0);
});
