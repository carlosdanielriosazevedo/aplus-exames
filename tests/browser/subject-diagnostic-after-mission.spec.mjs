import {test,expect} from "@playwright/test";
import {DIAGNOSTIC_BLUEPRINT} from "../../app/data/content.js";
import {diagnosticAnchor,emptyScores,applyEvidence,dailyMissionPlan} from "../../app/lib/engine.js";

// Auditoria de lançamento (2026-12-01), bloqueador 1: depois de concluída a Missão do
// dia (em qualquer disciplina), a Home de Português e de FQ A marcava ✓ no
// diagnóstico nunca feito e o botão levava ao Treinar. Enquanto o diagnóstico de uma
// disciplina não estiver feito, ele é a ação dominante dessa disciplina.
// A Missão e a navegação são feitas pela interface, com respostas sintéticas.

async function dismissOverlays(page){
  for(const name of ["Saltar explicação","Agora não · ver a Home"]){
    const button=page.getByRole("button",{name,exact:true});
    if(await button.isVisible().catch(()=>false)){await button.click();await page.waitForTimeout(300)}
  }
}

async function fillAnswer(page){
  const options=page.locator(".opts button:visible, .portugueseOptions button:visible");
  if(await options.count()){await options.first().click();return}
  const fields=page.locator('textarea:visible, input:visible:not([type="range"]):not([type="checkbox"]):not([type="radio"])');
  const count=await fields.count();
  for(let index=0;index<count;index++)await fields.nth(index).fill("1");
}

// Diagnóstico de Matemática A já feito (evidência sintética aplicada pelo motor real),
// para o teste caber no tempo do CI. A Missão é feita pela interface.
function mathDiagnosedState(){
  const now=Date.now();
  const profile={schoolYear:"Já terminei o secundário",recentGrade:14,syllabus:"most",examTiming:"thisYear",optionalTopics:[],taughtSubtopicIds:[]};
  const state={goal:16,xp:60,streak:0,diagnosticDone:true,diagnosticAnswers:DIAGNOSTIC_BLUEPRINT.length,scores:emptyScores(),profile,
    selectedSubjectIds:["math-a"],activeSubjectId:"math-a",firstUseTourCompleted:true,onboardingSharedProfileDone:true,
    onboardingSubjectIds:[],onboardingReturnSubjectId:null,subjectOnboardingMode:null,
    subjectSettings:{"math-a":{profileConfigured:true,curriculumConfigured:true,recentGrade:14,examTiming:"thisYear",goal:16}},
    subjectProgress:{},subjectProgressModelVersion:4,pedagogicalIdVersion:1,betaMode:"internal",_stateVersion:31,_savedAt:now};
  DIAGNOSTIC_BLUEPRINT.forEach((ref,index)=>{
    const item=diagnosticAnchor(ref,2,state);
    if(item)state.scores[item.themeId]=applyEvidence(state.scores[item.themeId],item,index%3!==0,"diagnostic");
  });
  if(dailyMissionPlan(state).type==="blocked")throw new Error("O estado sintético não tem Missão disponível.");
  return state;
}

async function runMathMission(page){
  await page.goto("/");
  await expect(page.locator(".adaptivePath")).toBeVisible({timeout:30_000});
  await dismissOverlays(page);
  const start=page.locator(".adaptivePath").getByRole("button",{name:"Começar Missão",exact:true});
  const modalStart=page.getByRole("button",{name:"Começar Missão →"});
  if(await modalStart.isVisible().catch(()=>false))await modalStart.click();
  else await start.click();
  for(let step=0;step<20;step++){
    if(await page.getByRole("heading",{name:"Missão concluída",exact:true}).isVisible().catch(()=>false))return;
    const submit=page.getByRole("button",{name:"Responder",exact:true});
    await expect(submit.or(page.getByRole("heading",{name:"Missão concluída",exact:true}))).toBeVisible({timeout:30_000});
    if(!await submit.isVisible().catch(()=>false))continue;
    await fillAnswer(page);
    await submit.click();
    const next=page.getByRole("button",{name:"Próxima pergunta",exact:true});
    await expect(next).toBeVisible({timeout:30_000});
    await next.click();
  }
  await expect(page.getByRole("heading",{name:"Missão concluída",exact:true})).toBeVisible({timeout:30_000});
}

async function addSubject(page,{name,cardName}){
  await page.goto("/");
  await expect(page.locator(".adaptivePath")).toBeVisible({timeout:30_000});
  await dismissOverlays(page);
  await page.locator(".studentTop button").filter({hasText:/Matemática A|Português|Física e Química A/u}).first().click();
  await expect(page.getByRole("heading",{name:"O que queres estudar?"})).toBeVisible({timeout:15_000});
  await page.locator(".subjectManagerSection").filter({hasText:"Adicionar disciplina"}).getByRole("button",{name:cardName}).click();
  await page.getByRole("textbox",{name:/Nota recente de/u}).fill("13");
  await page.getByRole("button",{name:new RegExp(`Continuar para a matéria de ${name}`,"u")}).click();
  await expect(page.getByText(new RegExp(`Todo o programa de ${name} fica disponível\\.`,"u"))).toBeVisible({timeout:30_000});
  await page.getByRole("button",{name:"Continuar",exact:true}).click();
}

test("depois da Missão de Matemática A, os diagnósticos de Português e FQ A continuam a ser o passo principal",async({page})=>{
  test.setTimeout(180_000);
  const errors=[];
  page.on("pageerror",error=>errors.push(String(error)));

  await page.addInitScript(state=>{
    if(sessionStorage.getItem("approva-test-seeded"))return;
    localStorage.clear();
    localStorage.setItem("a25",JSON.stringify(state));
    sessionStorage.setItem("approva-test-seeded","1");
  },mathDiagnosedState());
  await runMathMission(page);
  const missionDoneToday=await page.evaluate(()=>(JSON.parse(localStorage.getItem("a25")||"{}").missionHistory||[]).length);
  expect(missionDoneToday).toBeGreaterThan(0);

  for(const subject of [
    {name:"Português",cardName:/^Português 12\.º ano · Prova 639/u,marker:"DIAGNÓSTICO INICIAL · PORTUGUÊS · PROVA 639"},
    {name:"Física e Química A",cardName:/^Física e Química A 11\.º ano · Prova 715/u,marker:"DIAGNÓSTICO INICIAL · FÍSICA E QUÍMICA A · PROVA 715"}
  ]){
    await addSubject(page,subject);
    const path=page.locator(".adaptivePath");
    await expect(path).toBeVisible({timeout:30_000});
    await dismissOverlays(page);
    // O nó do diagnóstico não aparece como concluído e o botão leva ao diagnóstico.
    await expect(path.locator(".pathNode.complete")).toHaveCount(0);
    await expect(path.getByRole("button",{name:"Continuar a estudar"})).toHaveCount(0);
    const cta=path.getByRole("button",{name:"Começar diagnóstico",exact:true});
    await expect(cta).toBeEnabled();
    await cta.click();
    await expect(page.getByText(subject.marker,{exact:true})).toBeVisible({timeout:30_000});
    await page.getByRole("button",{name:"Começar diagnóstico",exact:true}).click();
    await expect(page.getByRole("button",{name:"Responder",exact:true})).toBeVisible({timeout:30_000});
    // Deixar o diagnóstico em pausa antes de passar à disciplina seguinte.
    const pause=page.getByRole("button",{name:"Guardar e continuar depois"});
    if(await pause.isVisible().catch(()=>false))await pause.click();
  }
  expect(errors).toEqual([]);
});
