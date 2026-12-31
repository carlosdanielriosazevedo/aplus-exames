import {test,expect} from "@playwright/test";

// Testador, 2026-12-31: na configuração da disciplina, «Continuar» ficava desativado sem se
// ver porquê (a explicação estava junto ao campo, fora do ecrã). Agora o botão está sempre
// ativo e leva ao primeiro campo em falta. O teclado é simulado a encolher a área visível.
test.use({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
const KEYBOARD_HEIGHT=338;
const SUBJECTS=[
  {card:/Matemática A(?!plicada)/u,name:"Matemática A"},
  {card:/Português/u,name:"Português"},
  {card:/Física e Química A/u,name:"Física e Química A"}
];
const keyboard=(page,open)=>page.setViewportSize({width:390,height:open?844-KEYBOARD_HEIGHT:844});
async function expectInsideScreen(page,...locators){
  for(const locator of locators)await expect(locator).toBeInViewport({ratio:1});
}

for(const subject of SUBJECTS){
  test(`${subject.name} · «Continuar» leva ao campo em falta em todos os passos`,async({page})=>{
    await page.goto("/");
    await page.getByRole("button",{name:/Descobrir o meu nível/u}).tap();

    // 1. Disciplinas: nenhuma escolhida.
    await expect(page.getByRole("heading",{name:"Que disciplinas queres preparar? (obrigatório)"})).toBeVisible();
    const next=page.getByRole("button",{name:"Continuar",exact:true});
    await expect(next).toBeEnabled();
    await expect(page.getByText("Falta: escolher uma disciplina.")).toBeVisible();
    await next.tap();
    const subjectMessage=page.getByText("Seleciona pelo menos uma disciplina para continuares.");
    await expect(subjectMessage).toHaveClass(/attention/u);
    await expectInsideScreen(page,subjectMessage);
    await expect(page.locator(".subjectCard.available").first()).toBeFocused();
    await page.locator(".subjectCard.available",{hasText:subject.card}).first().tap();
    await expect(subjectMessage).toHaveCount(0);
    await next.tap();

    // 2. Nota recente, com o teclado aberto noutro ponto da página.
    const grade=page.getByRole("textbox",{name:`Nota recente de ${subject.name}`});
    const message=page.getByText("Indica a nota recente para continuares (0 a 20 valores).");
    const submit=page.getByRole("button",{name:`Continuar para a matéria de ${subject.name}`});
    await expect(page.getByRole("heading",{name:/Em que ano estás\? \(obrigatório\)/u})).toBeVisible();
    await expect(page.getByRole("heading",{name:/aproximadamente a .+\? \(obrigatório\)/u})).toBeVisible();
    await expect(page.getByRole("heading",{name:/Quando pretendes fazer o exame\? \(obrigatório\)/u})).toBeVisible();
    await grade.tap();
    await keyboard(page,true);
    await submit.scrollIntoViewIfNeeded();
    await expect(submit).toBeEnabled();
    await expect(grade).not.toBeInViewport();
    await expectInsideScreen(page,submit,page.getByText("Falta: nota recente."));
    await expect(message).not.toHaveClass(/attention/u);
    await submit.tap();
    await expect(grade).toBeFocused();
    await expect(grade).toHaveAttribute("aria-invalid","true");
    await expect(message).toHaveClass(/attention/u);
    await expectInsideScreen(page,grade,message);

    // O mesmo com o teclado fechado, que só abre depois do toque.
    await grade.blur();
    await keyboard(page,false);
    await submit.tap();
    await keyboard(page,true);
    await expect(grade).toBeFocused();
    await expectInsideScreen(page,grade,message);
    await grade.fill("14");
    await expect(message).toHaveCount(0);
    await expect(page.getByText(/^Falta:/u)).toHaveCount(0);
    await grade.blur();
    await keyboard(page,false);
    // 11.º: as três disciplinas pedem a matéria deste ano (FQ A não existe no 12.º).
    await page.getByRole("button",{name:"11.º",exact:true}).tap();
    await submit.tap();

    // 3. Matéria dada: nada assinalado.
    await expect(page.getByRole("heading",{name:"O que já deste no 11.º? (obrigatório)"})).toBeVisible();
    await expect(next).toBeEnabled();
    await expect(page.getByText("Falta: assinalar a matéria dada.")).toBeVisible();
    await next.tap();
    const curriculumMessage=page.getByText(/^Abre uma matéria e assinala pelo menos uma/u);
    await expect(curriculumMessage).toHaveClass(/attention/u);
    const firstTheme=page.locator(".curriculumPicker summary").first();
    await expect(firstTheme).toBeFocused();
    await expectInsideScreen(page,curriculumMessage,firstTheme);
    await firstTheme.tap();
    await page.getByRole("button",{name:"Selecionar toda esta matéria"}).first().tap();
    await expect(curriculumMessage).toHaveCount(0);
    await next.tap();
    await expect(page.locator(".adaptivePath")).toBeVisible({timeout:15_000});
  });
}

test("10.º ano · sem matéria assinalada, «Continuar» avança como antes",async({page})=>{
  await page.goto("/");
  await page.getByRole("button",{name:/Descobrir o meu nível/u}).tap();
  await page.locator(".subjectCard.available",{hasText:"Português"}).tap();
  await page.getByRole("button",{name:"Continuar",exact:true}).tap();
  await page.getByRole("button",{name:"10.º",exact:true}).tap();
  await page.getByRole("textbox",{name:/Nota recente/u}).fill("14");
  await page.getByRole("button",{name:/Continuar para a matéria/u}).tap();
  await expect(page.getByRole("heading",{name:"O que já deste no 10.º?",exact:true})).toBeVisible();
  await expect(page.getByText(/^Falta:/u)).toHaveCount(0);
  await page.getByRole("button",{name:"Continuar",exact:true}).tap();
  await expect(page.locator(".adaptivePath")).toBeVisible({timeout:15_000});
});

// Sem matéria suficiente, «Começar diagnóstico» não avança: tem de haver um caminho para a indicar.
for(const [subjectId,name] of [["physics-chemistry-a","Física e Química A"],["portuguese","Português"]]){
  test(`${name} · a introdução do diagnóstico sem matéria leva a indicá-la`,async({page})=>{
    await page.addInitScript(subjectId=>{
      if(localStorage.getItem("a25"))return;
      localStorage.setItem("a25",JSON.stringify({
        goal:17,xp:0,diagnosticDone:false,selectedSubjectIds:[subjectId],activeSubjectId:subjectId,firstUseTourCompleted:true,
        onboardingSharedProfileDone:true,onboardingSubjectIds:[],subjectSettings:{[subjectId]:{profileConfigured:true,curriculumConfigured:true,recentGrade:"",examTiming:"thisYear",goal:17,taughtUnitIds:[],curriculumByYear:{}}},
        subjectProgress:{},subjectProgressModelVersion:4,pedagogicalIdVersion:1,betaMode:"internal",
        profile:{schoolYear:"10.º",recentGrade:"",examTiming:"thisYear",optionalTopics:[],taughtSubtopicIds:[]},_stateVersion:31,_savedAt:Date.now()
      }));
    },subjectId);
    await page.goto("/");
    await expect(page.locator(".adaptivePath")).toBeVisible({timeout:30_000});
    // A introdução também se abre por histórico (botão voltar), por isso não chega o menu tratar disto.
    await page.evaluate(()=>window.dispatchEvent(new PopStateEvent("popstate",{state:{...history.state,approvaScreen:"diag"}})));
    await expect(page.getByText("Primeiro atualiza a matéria dada")).toBeVisible();
    await expect(page.getByRole("button",{name:"Começar diagnóstico",exact:true})).toBeDisabled();
    await page.getByRole("button",{name:"Indicar matéria dada",exact:true}).tap();
    await expect(page.locator(".curriculumPicker")).toBeVisible();
  });
}
