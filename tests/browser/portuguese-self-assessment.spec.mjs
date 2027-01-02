import {test,expect} from "@playwright/test";

// Decisões do product owner: a correção automática das respostas abertas de Português fica desligada
// (2026-12-06) e os critérios são os da prova 639 (2026-12-31). O aluno corrige a resposta com a grelha do
// exame; a app diz a que nível correspondem as escolhas e não dá nota. Ver docs/PORTUGUESE_639_GRADING.md.
// Dados sintéticos; itens do banco de Português (sem respostas reais de alunos).

const OPEN_ITEM="PT639-FND-005";
const OTHERS=["PT639-FND-001","PT639-FND-002","PT639-FND-003","PT639-FND-004","PT639-FND-008"];
const words=count=>Array.from({length:count},(_,index)=>["o","tempo","passa","e","o","sujeito","recorda","a","infância"][index%9]).join(" ");

function baseState(schoolYear,lastPosition=null){
  const now=Date.now();
  return {goal:17,xp:120,diagnosticDone:false,diagnosticAnswers:0,selectedSubjectIds:["portuguese"],activeSubjectId:"portuguese",firstUseTourCompleted:true,
    onboardingSharedProfileDone:true,onboardingSubjectIds:[],onboardingReturnSubjectId:null,subjectOnboardingMode:"initial",
    subjectSettings:{portuguese:{profileConfigured:true,curriculumConfigured:true,recentGrade:"",examTiming:"thisYear",goal:17}},
    subjectProgress:{portuguese:{subjectId:"portuguese",version:4,diagnosticDone:true,diagnosticCompletedAt:now-100_000,sessions:[],missionHistory:[],competence:{},errorPatterns:{},errorMemoryVersion:1,lastPosition,lastActivityAt:now}},
    subjectProgressModelVersion:4,pedagogicalIdVersion:1,betaMode:"internal",
    profile:{schoolYear,recentGrade:"",syllabus:"most",examTiming:"thisYear",optionalTopics:[],taughtSubtopicIds:[]},
    _stateVersion:31,_savedAt:now};
}

async function seed(page,state){
  await page.addInitScript(value=>{if(!localStorage.getItem("a25"))localStorage.setItem("a25",JSON.stringify(value))},state);
}
// Escolher uma opção num dos pontos da grelha («Tópico 1», «Erros do tipo A», «Género e formato»…).
const option=(grid,group,name)=>grid.getByRole("group",{name:group}).getByRole("button",{name,exact:typeof name==="string"});
const choose=(grid,group,name)=>option(grid,group,name).click();
async function openFullExamReview(page,answers){
  await page.goto("/");
  await page.getByRole("button",{name:"Treinar",exact:true}).last().click();
  await page.getByRole("button",{name:/^📝 Exames/u}).click();
  await page.getByRole("button",{name:/Exame Completo · Modelo 2/u}).click();
  for(const [item,text] of answers){
    await page.getByRole("button",{name:item}).click();
    await page.getByRole("textbox").first().fill(text);
  }
  await page.getByRole("button",{name:"Ir para Grupo III, item 1"}).click();
  await page.getByRole("button",{name:"Terminar e rever o exame"}).click();
  await page.getByRole("button",{name:/^Entregar com|^Confirmar entrega/u}).click();
  await expect(page.getByRole("heading",{name:"Rever o Exame Completo"})).toBeVisible();
}
const noAutomaticGrade=async page=>{
  await expect(page.locator(".autoAssessmentScore,.automaticFeedbackPanel")).toHaveCount(0);
  await expect(page.getByText(/Avaliação automática|Evidência detetada/u)).toHaveCount(0);
};

test("Missão · resposta aberta: o aluno corrige-a com a grelha do exame, sem nota, e a escolha sobrevive à pausa",async({page})=>{
  await page.setViewportSize({width:390,height:844});
  const now=Date.now();
  await seed(page,baseState("11.º",{sessionId:"synthetic-self-assessment",kind:"mission",label:"Missão recomendada",domain:null,itemIds:[OPEN_ITEM,...OTHERS],current:0,results:[],startedAt:now-60_000,updatedAt:now}));
  await page.goto("/");
  await page.getByRole("button",{name:"Continuar sessão",exact:true}).first().click();
  await page.locator("textarea").first().fill(words(50));
  await page.getByRole("button",{name:"Responder",exact:true}).click();

  const grid=page.getByRole("region",{name:"Autoavaliação por critérios"});
  await expect(page.getByText("Corrige a tua resposta como no exame",{exact:true})).toBeVisible();
  await expect(grid).toContainText("A app não dá nota às respostas abertas.");
  // A grelha começa por «Lê a resposta de referência»: ela está à vista.
  await expect(page.getByText(/^A personificação transforma o relógio/u)).toBeVisible();
  await expect(grid).toContainText("0/4 critérios avaliados");
  await expect(page.getByRole("button",{name:"Avalia todos os critérios"})).toBeDisabled();
  await choose(grid,/^Tópico 1/u,"Explicado");
  await choose(grid,/^Tópico 2/u,"Com falhas");
  await choose(grid,/^Ligação das ideias/u,"Sim, lê-se bem");
  // Um tópico explicado e outro com falhas, bem ligados: o segundo nível a contar de cima.
  await expect(grid.getByText("No exame: nível 4 de 5",{exact:true})).toBeVisible();
  await expect(grid).toContainText("Explica melhor o tópico 2.");
  await expect(grid).toContainText("3/4 critérios avaliados");

  // Pausa a meio: as escolhas voltam.
  await page.reload();
  await page.getByRole("button",{name:"Continuar sessão",exact:true}).first().click();
  await expect(option(grid,/^Tópico 2/u,"Com falhas")).toHaveAttribute("aria-pressed","true");
  await expect(grid).toContainText("3/4 critérios avaliados");
  // A correção linguística só fica feita com as duas contagens.
  await choose(grid,/^Erros do tipo A/u,"2");
  await expect(grid).toContainText("3/4 critérios avaliados");
  await choose(grid,/^Erros do tipo B/u,"0");
  await expect(grid).toContainText("4/4 critérios avaliados · autoavaliação concluída");
  await expect(grid.getByText("No exame, com estes erros perdias parte dos pontos",{exact:true})).toBeVisible();
  await expect(page.getByText("Autoavaliação concluída",{exact:true})).toBeVisible();

  // A tabela do exame marca as linhas das escolhas; em lado nenhum aparece uma soma ou uma nota.
  await grid.getByText("Quanto vale no exame",{exact:true}).click();
  await expect(grid.locator("li.is-here")).toHaveText([/^8 pontos: .*\(as tuas escolhas\)$/u,/^2 pontos: .*\(as tuas escolhas\)$/u]);
  await expect(page.getByText(/\d+\s*\/\s*13|10 pontos no total/u)).toHaveCount(0);
  await noAutomaticGrade(page);
  await expect(page.getByRole("button",{name:"Próxima pergunta"})).toBeEnabled();
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem("a25")).subjectProgress.portuguese.lastPosition.currentResult);
  expect(saved).toMatchObject({points:null,correct:null,rubricCompleted:true});
});

test("Exame Completo · Grupo I: dois tópicos, ligação das ideias e erros; sem conteúdo, vale zero",async({page})=>{
  await page.setViewportSize({width:1366,height:900});
  await seed(page,baseState("12.º"));
  page.on("dialog",dialog=>dialog.accept());
  await openFullExamReview(page,[[/^Ir para Grupo I · Parte A, item 1$/u,"No passado havia espontaneidade; no presente, a consciência impede o sujeito de viver sem pensar."]]);

  const review=page.locator("#ptx-review-PT639-FULL2-G1-Q1"),grid=review.locator(".examGrid");
  await expect(review.getByText("Autoavaliação por critérios")).toBeVisible();
  await expect(grid).toContainText("0/4 critérios avaliados");
  await expect(review.getByText("Por rever",{exact:true})).toBeVisible();
  await expect(review.getByText(/^Nas duas primeiras estrofes/u)).toBeVisible();
  // Uma pergunta sem resposta não tem nada para corrigir.
  await expect(page.locator("#ptx-review-PT639-FULL2-G1-Q2 .examGrid")).toHaveCount(0);
  await choose(grid,/^Tópico 1/u,"Não está");
  await choose(grid,/^Tópico 2/u,"Não está");
  await choose(grid,/^Ligação das ideias/u,"Sim, lê-se bem");
  await expect(grid).toContainText("no exame a resposta vale zero, mesmo bem escrita");
  await choose(grid,/^Tópico 1/u,"Explicado");
  await choose(grid,/^Tópico 2/u,"Explicado");
  await expect(grid).not.toContainText("vale zero, mesmo bem escrita");
  await expect(grid.getByText("No exame: nível 5 de 5",{exact:true})).toBeVisible();
  await choose(grid,/^Erros do tipo A/u,"1");
  await choose(grid,/^Erros do tipo B/u,"0");
  await expect(grid).toContainText("4/4 critérios avaliados");
  await expect(review.getByText("Revisão concluída",{exact:true})).toBeVisible();
  await noAutomaticGrade(page);

  // Um rascunho com escolhas de uma grelha anterior, ou preenchidas pela correção automática: não servem
  // nesta grelha, e os critérios voltam a ficar por avaliar.
  await page.evaluate(()=>{
    const state=JSON.parse(localStorage.getItem("a25"));
    const draft=state.subjectSettings.portuguese.miniExamDraft;
    draft.selfAssessment={...draft.selfAssessment,"PT639-FULL2-G1-Q1":{contraste:{status:"met",evidence:"",source:"student"},fundamentacao:{status:"partial",evidence:"",source:"student"},"topico-1":{status:"met",evidence:"",source:"automatic"}}};
    localStorage.setItem("a25",JSON.stringify(state));
  });
  await page.reload();
  await page.getByRole("button",{name:"Treinar",exact:true}).last().click();
  await page.getByRole("button",{name:/^📝 Exames/u}).click();
  await page.getByRole("button",{name:/^Continuar/u}).first().click();
  await expect(page.getByRole("heading",{name:"Rever o Exame Completo"})).toBeVisible();
  await expect(page.locator("#ptx-review-PT639-FULL2-G1-Q1 .examGrid")).toContainText("0/4 critérios avaliados");
});

test("Exame Completo · Grupo III: níveis do exame, erros até 15 e desconto de extensão",async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await seed(page,baseState("12.º"));
  page.on("dialog",dialog=>dialog.accept());
  await openFullExamReview(page,[["Ir para Grupo III, item 1",words(353)]]);

  const grid=page.locator("#ptx-review-PT639-FULL2-G3-Q1-2027 .examGrid");
  await expect(grid).toContainText("Extensão: 353 palavras");
  await expect(grid).toContainText("São 3 palavras a mais do que o pedido (200 a 350). No exame, descontam 3 pontos.");
  await choose(grid,"Género e formato",/^Nível 3/u);
  await expect(grid.getByText("No exame: nível 3 de 4",{exact:true})).toBeVisible();
  await expect(grid).toContainText("Para o nível 4: descreve a imagem com os elementos que mais contam");
  await choose(grid,"Tema e pertinência",/^Nenhum destes/u);
  await expect(grid).toContainText("Fora do género ou do tema, no exame o texto vale zero");
  await choose(grid,"Tema e pertinência",/^Nível 4/u);
  await expect(grid).not.toContainText("no exame o texto vale zero, mesmo bem escrito");
  await choose(grid,"Organização e coesão",/^Nível 2/u);
  await choose(grid,/^Erros do tipo A/u,"5");
  await choose(grid,/^Erros do tipo B/u,"1");
  await expect(grid).toContainText("4/4 critérios avaliados");
  await grid.getByText("Quanto vale no exame",{exact:true}).click();
  await expect(grid.locator("li.is-here")).toHaveText([/^8 pontos:/u,/^10 pontos:/u,/^5 pontos:/u,/^8 pontos:/u]);
  // Nenhuma soma: nem dos níveis, nem com o desconto.
  await expect(page.getByText(/(?:31|28)\s*(?:\/\s*44|pontos)/u)).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(0);
});
