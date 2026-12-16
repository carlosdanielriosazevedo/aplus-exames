import {test,expect} from "@playwright/test";

// Fase 1 do plano «app de topo» (estudar sem rede): quem já entrou na conta e abre a app
// sem rede vê um aviso discreto, estuda neste dispositivo e, quando a rede volta, a sessão é
// confirmada sem ter de reabrir a app (antes, o progresso só subia na abertura seguinte).
const CLOUD_HINT_KEY="approva-cloud-session-hint-v1";
const OFFLINE_TEXT="Sem ligação. O progresso está guardado neste dispositivo e vamos tentar de novo.";

function configuredState(){
  const now=Date.now();
  const subjectId="portuguese";
  return {
    goal:17,xp:0,diagnosticDone:false,diagnosticAnswers:0,
    selectedSubjectIds:[subjectId],activeSubjectId:subjectId,
    firstUseTourCompleted:true,onboardingSharedProfileDone:true,onboardingSubjectIds:[],
    onboardingReturnSubjectId:null,subjectOnboardingMode:"initial",
    subjectSettings:{[subjectId]:{profileConfigured:true,curriculumConfigured:true,recentGrade:"",examTiming:"thisYear",goal:17}},
    subjectProgress:{[subjectId]:{subjectId,version:4,diagnosticDone:true,diagnosticCompletedAt:now,sessions:[],missionHistory:[],competence:{},errorPatterns:{},errorMemoryVersion:1,lastPosition:null,lastActivityAt:now}},
    subjectProgressModelVersion:4,pedagogicalIdVersion:1,betaMode:"internal",
    profile:{schoolYear:"11.º",recentGrade:"",syllabus:"most",examTiming:"thisYear",optionalTopics:[],taughtSubtopicIds:[]},
    _stateVersion:31,_savedAt:now
  };
}

test.use({viewport:{width:390,height:844}});

test("conta sem rede ao abrir: aviso discreto e a sessão é confirmada quando a rede volta",async({page})=>{
  let network=false;
  const sessionRequests=[];
  await page.route("**/api/auth/session",route=>{
    sessionRequests.push(network?"online":"offline");
    if(!network)return route.abort("internetdisconnected");
    return route.fulfill({status:401,contentType:"application/json",body:JSON.stringify({ok:false,error:"UNAUTHENTICATED"})});
  });
  await page.addInitScript(([state,hintKey])=>{
    if(!localStorage.getItem("a25"))localStorage.setItem("a25",JSON.stringify(state));
    if(!sessionStorage.getItem("hint-set")){localStorage.setItem(hintKey,"1");sessionStorage.setItem("hint-set","1")}
  },[configuredState(),CLOUD_HINT_KEY]);
  await page.goto("/");
  await expect(page.locator(".adaptivePath")).toBeVisible({timeout:30_000});

  // Sem rede: o aviso aparece, e a app continua utilizável.
  const notice=page.getByRole("status").filter({hasText:OFFLINE_TEXT});
  await expect(notice).toBeVisible({timeout:10_000});
  expect(sessionRequests).toContain("offline");
  // Só informa: nunca bloqueia toques (antes tapava «Próxima pergunta» numa Missão) e
  // desaparece sozinho ao fim de uns segundos.
  expect(await notice.evaluate(el=>getComputedStyle(el).pointerEvents)).toBe("none");
  await expect(notice).toHaveCount(0,{timeout:9000});
  await expect(page.locator(".adaptivePath")).toBeVisible();

  // A rede volta: a sessão é confirmada logo, sem reabrir a app.
  network=true;
  await page.evaluate(()=>window.dispatchEvent(new Event("online")));
  await expect.poll(()=>sessionRequests.includes("online"),{timeout:5000}).toBe(true);
  // Aqui o servidor diz que a sessão acabou: o dispositivo deixa de tentar sincronizar.
  await expect.poll(()=>page.evaluate(key=>localStorage.getItem(key),CLOUD_HINT_KEY),{timeout:5000}).toBe(null);
});

test("servidor indisponível (não é falta de rede): sem aviso de «Sem ligação»",async({page})=>{
  await page.route("**/api/auth/session",route=>route.fulfill({status:503,contentType:"application/json",body:JSON.stringify({ok:false,error:"AUTH_SERVER_NOT_CONFIGURED"})}));
  await page.addInitScript(([state,hintKey])=>{
    if(!localStorage.getItem("a25"))localStorage.setItem("a25",JSON.stringify(state));
    localStorage.setItem(hintKey,"1");
  },[configuredState(),CLOUD_HINT_KEY]);
  await page.goto("/");
  await expect(page.locator(".adaptivePath")).toBeVisible({timeout:30_000});
  await page.waitForTimeout(1500);
  await expect(page.getByText(OFFLINE_TEXT)).toHaveCount(0);
});
