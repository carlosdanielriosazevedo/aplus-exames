// Auditoria de lançamento (2026-11-29): onboarding sobrevive a recarregar (3), faixa
// de retoma só com retoma real (5) e ação principal visível no telemóvel (7).
// Dados sintéticos: nenhum aluno real.
import {test,expect} from "@playwright/test";

const VIEWPORT={width:390,height:844};

function configuredState(subjectId,extra={}){
  return {goal:16,diagnosticDone:false,diagnosticAnswers:0,selectedSubjectIds:[subjectId],activeSubjectId:subjectId,firstUseTourCompleted:true,
    onboardingSharedProfileDone:true,onboardingSubjectIds:[],onboardingReturnSubjectId:null,subjectOnboardingMode:null,
    subjectSettings:{[subjectId]:{profileConfigured:true,curriculumConfigured:true,recentGrade:14,examTiming:"thisYear",goal:16}},
    subjectProgress:{},subjectProgressModelVersion:4,pedagogicalIdVersion:1,betaMode:"internal",
    profile:{schoolYear:"Já terminei o secundário",recentGrade:14,syllabus:"most",examTiming:"thisYear",optionalTopics:[],taughtSubtopicIds:[]},
    _stateVersion:31,_savedAt:Date.now(),...extra};
}
async function seed(page,state){
  await page.addInitScript(value=>{if(!sessionStorage.getItem("seeded")){localStorage.setItem("a25",JSON.stringify(value));sessionStorage.setItem("seeded","1")}},state);
}
const primaryAction=page=>page.locator("[data-question-action-bar] button").first();
async function expectActionInViewport(page){
  const box=await primaryAction(page).boundingBox();
  expect(box,"ação principal existe").not.toBeNull();
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.y+box.height).toBeLessThanOrEqual(VIEWPORT.height);
}

test("3 · recarregar a meio do onboarding volta ao mesmo passo, com o que já foi escolhido",async({page})=>{
  await page.setViewportSize(VIEWPORT);
  await page.goto("/");
  await page.getByRole("button",{name:/Descobrir o meu nível/u}).click();
  await page.getByRole("button",{name:/^Matemática A\b/u}).click();
  await page.getByRole("button",{name:/^Português\b/u}).click();
  await page.reload();
  await expect(page.getByRole("heading",{name:"Que disciplinas queres preparar?"})).toBeVisible();
  await expect(page.getByRole("button",{name:/^Matemática A\b/u})).toHaveAttribute("aria-pressed","true");
  await expect(page.getByRole("button",{name:/^Português\b/u})).toHaveAttribute("aria-pressed","true");
  await page.getByRole("button",{name:"Continuar",exact:true}).click();

  await page.getByRole("button",{name:"11.º",exact:true}).click();
  await page.getByRole("textbox",{name:/Nota recente de Matemática A/u}).fill("13");
  await page.reload();
  await expect(page.getByRole("textbox",{name:/Nota recente de Matemática A/u})).toHaveValue("13");
  await expect(page.getByRole("button",{name:"11.º",exact:true})).toHaveClass(/sel/u);
  await page.getByRole("button",{name:/Continuar para a matéria de Matemática A/u}).click();

  await expect(page.getByRole("heading",{name:/O que já deste no 11\.º\?/u})).toBeVisible();
  await page.locator(".curriculumPicker details summary").first().click();
  await page.getByRole("button",{name:"Selecionar toda esta matéria"}).first().click();
  await expect(page.locator(".scopeCounter b")).not.toHaveText("0");
  const counter=await page.locator(".scopeCounter b").innerText();
  await page.reload();
  // Antes saltava para o menu inicial e perdia Português.
  await expect(page.getByRole("heading",{name:/O que já deste no 11\.º\?/u})).toBeVisible();
  await expect(page.locator(".scopeCounter b")).toHaveText(counter);
  await page.getByRole("button",{name:"Continuar",exact:true}).click();

  await expect(page.getByText(/CONFIGURAÇÃO 2 DE 2 · PORTUGUÊS/u)).toBeVisible();
  await page.reload();
  await expect(page.getByText(/CONFIGURAÇÃO 2 DE 2 · PORTUGUÊS/u)).toBeVisible();
});

test("5 · a faixa de retoma só aparece numa retoma real e sai à primeira resposta",async({page})=>{
  await page.setViewportSize(VIEWPORT);
  await seed(page,configuredState("math-a",{diagnosticDone:true,diagnosticAnswers:8}));
  await page.goto("/");
  await page.getByRole("button",{name:"Treinar",exact:true}).click();
  await page.getByRole("button",{name:/Praticar/u}).click();
  await page.getByRole("button",{name:"Começar treino",exact:true}).click();
  await expect(page.locator(".sessionTop")).toBeVisible({timeout:30_000});
  // Começar um treino novo não é uma retoma, mesmo depois de o rascunho ser gravado.
  await page.waitForTimeout(800);
  await expect(page.getByText("↻ Treino retomado")).toHaveCount(0);
  await page.locator(".opts button").first().click();
  await expect(page.getByText("↻ Treino retomado")).toHaveCount(0);

  // Recarregar a meio é uma retoma real: a faixa aparece até à primeira resposta.
  await page.reload();
  await expect(page.locator(".sessionTop")).toBeVisible({timeout:30_000});
  await expect(page.getByText("↻ Treino retomado")).toBeVisible();
  const option=page.locator(".opts button:not([disabled])").first();
  await option.click();
  await page.getByRole("button",{name:"Responder",exact:true}).click();
  await expect(page.getByText("↻ Treino retomado")).toHaveCount(0);
  await page.getByRole("button",{name:"Próxima pergunta",exact:true}).click();
  await expect(page.getByText("↻ Treino retomado")).toHaveCount(0);
});

test("7 · Português com texto longo: Responder e Próxima pergunta visíveis sem scroll, sem tapar o fim",async({page})=>{
  await page.setViewportSize(VIEWPORT);
  await seed(page,configuredState("portuguese",{subjectProgress:{portuguese:{subjectId:"portuguese",version:4,diagnosticDone:false,diagnosticCompletedAt:null,sessions:[],missionHistory:[],competence:{},errorPatterns:{},errorMemoryVersion:1,lastPosition:null,lastActivityAt:null}}}));
  await page.goto("/");
  await page.locator(".adaptivePath").getByRole("button",{name:"Começar diagnóstico",exact:true}).click();
  await page.getByRole("button",{name:"Começar diagnóstico",exact:true}).click();
  await expect(page.locator(".sessionTop")).toBeVisible({timeout:30_000});
  for(let n=0;n<3;n++){
    await expect(primaryAction(page)).toHaveText("Responder");
    await expectActionInViewport(page);
    // O fim do conteúdo não fica tapado pela barra.
    await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));
    const last=await page.getByRole("button",{name:"Guardar e continuar depois",exact:true}).boundingBox();
    const bar=await page.locator("[data-question-action-bar]").boundingBox();
    expect(last.y+last.height).toBeLessThanOrEqual(bar.y);
    await page.evaluate(()=>window.scrollTo(0,0));
    const choice=page.locator(".portugueseOptions button:not([disabled])").first();
    if(!(await choice.count()))break;
    await choice.click();
    await primaryAction(page).click();
    await expect(primaryAction(page)).toHaveText(/Próxima pergunta|Ver resultado/u);
    await expectActionInViewport(page);
    // A correção fica à vista antes de avançar.
    await expect.poll(async()=>{const box=await page.locator(".portugueseFeedback").boundingBox();return !!box&&box.y>=0&&box.y<VIEWPORT.height;}).toBe(true);
    await primaryAction(page).click();
    await expect.poll(()=>page.evaluate(()=>window.scrollY)).toBe(0);
  }
});
