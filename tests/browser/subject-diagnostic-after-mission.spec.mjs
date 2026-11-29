// Auditoria de lançamento (2026-11-29), bloqueador 1: depois da Missão do dia (em
// qualquer disciplina), o diagnóstico de Português e de FQ A ainda por fazer tem
// de continuar a ser a ação dominante da Home dessas disciplinas. Dados sintéticos.
import {test,expect} from "@playwright/test";

function configuredState(){
  const now=Date.now();
  const subjects=["math-a","portuguese","physics-chemistry-a"];
  const emptyProgress=id=>({subjectId:id,version:4,diagnosticDone:false,diagnosticCompletedAt:null,sessions:[],missionHistory:[],competence:{},errorPatterns:{},errorMemoryVersion:1,lastPosition:null,lastActivityAt:null});
  return {
    goal:16,diagnosticDone:false,diagnosticAnswers:0,selectedSubjectIds:subjects,activeSubjectId:"math-a",
    firstUseTourCompleted:true,onboardingSharedProfileDone:true,onboardingSubjectIds:[],onboardingReturnSubjectId:null,subjectOnboardingMode:null,
    subjectSettings:Object.fromEntries(subjects.map(id=>[id,{profileConfigured:true,curriculumConfigured:true,recentGrade:14,examTiming:"nextYear",goal:16}])),
    subjectProgress:{portuguese:emptyProgress("portuguese"),"physics-chemistry-a":emptyProgress("physics-chemistry-a")},
    subjectProgressModelVersion:4,pedagogicalIdVersion:1,betaMode:"internal",
    profile:{schoolYear:"11.º",recentGrade:14,syllabus:"most",examTiming:"nextYear",optionalTopics:[],taughtSubtopicIds:[]},
    _stateVersion:31,_savedAt:now
  };
}

async function answerUntilSessionEnds(page,max=30){
  for(let n=0;n<max;n++){
    if(!(await page.locator(".sessionTop").count()))return;
    const choice=page.locator(".opts button:not([disabled])").first();
    if(await choice.count())await choice.click();
    else{
      const inputs=page.locator(".constructedResponse input:not([disabled]), .constructedResponse textarea:not([disabled])");
      const total=await inputs.count();
      for(let i=0;i<total;i++)await inputs.nth(i).fill("1");
    }
    await page.getByRole("button",{name:"Responder",exact:true}).click();
    await page.getByRole("button",{name:/^Próxima pergunta/u}).click();
  }
  throw new Error("A sessão não terminou.");
}

async function openSubject(page,name){
  await page.getByRole("button",{name:/^Mudar de disciplina/u}).click();
  await page.locator(".subjectWorkspaceCard:not([disabled])").filter({hasText:"Abrir plano de estudo"}).filter({hasText:name}).click();
}

async function startSubjectDiagnostic(page,name,{leave=true}={}){
  await openSubject(page,name);
  const path=page.locator(".adaptivePath");
  await expect(path.getByText("Missão feita",{exact:false})).toHaveCount(0);
  const cta=path.getByRole("button",{name:"Começar diagnóstico",exact:true});
  await expect(cta).toBeVisible();
  await expect(path.getByRole("button",{name:"Continuar a estudar",exact:true})).toHaveCount(0);
  await cta.click();
  await page.getByRole("button",{name:"Começar diagnóstico",exact:true}).click();
  await expect(page.locator(".sessionTop")).toBeVisible({timeout:30_000});
  if(!leave)return;
  // Sai a guardar, para a disciplina seguinte não ver uma avaliação em curso desta.
  await page.getByRole("button",{name:"Guardar e continuar depois",exact:true}).click();
  await expect(page.locator(".sessionTop")).toHaveCount(0);
}

test("Missão de Matemática A feita: diagnóstico de Português e de FQ A continuam acessíveis no mesmo dia",async({page})=>{
  test.setTimeout(150_000);
  await page.setViewportSize({width:390,height:844});
  await page.addInitScript(state=>{if(!sessionStorage.getItem("seeded")){localStorage.setItem("a25",JSON.stringify(state));sessionStorage.setItem("seeded","1")}},configuredState());
  await page.goto("/");

  // Diagnóstico de Matemática A e Missão do dia, pelo caminho do aluno.
  await page.locator(".adaptivePath").getByRole("button",{name:/Começar diagnóstico/iu}).click();
  await page.getByRole("button",{name:"Começar diagnóstico",exact:true}).click();
  await expect(page.locator(".sessionTop")).toBeVisible({timeout:30_000});
  await answerUntilSessionEnds(page);
  await page.getByRole("button",{name:/menu inicial|Continuar|Começar Missão/iu}).first().click();
  const skip=page.getByRole("button",{name:"Saltar explicação",exact:true});
  if(await skip.isVisible().catch(()=>false))await skip.click();
  await page.getByRole("button",{name:/Começar Missão/iu}).first().click();
  await expect(page.locator(".sessionTop")).toBeVisible({timeout:30_000});
  await answerUntilSessionEnds(page);
  await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem("a25")).missionHistory?.length||0)).toBeGreaterThan(0);
  await page.getByRole("button",{name:"Voltar à Home",exact:true}).click();
  await expect(page.locator(".adaptivePath").getByText("MISSÃO CONCLUÍDA",{exact:true})).toBeVisible();

  await startSubjectDiagnostic(page,"Português");
  await startSubjectDiagnostic(page,"Física e Química A",{leave:false});
});
