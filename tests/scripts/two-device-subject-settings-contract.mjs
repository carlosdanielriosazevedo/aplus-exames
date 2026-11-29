// Contrato de browser: dois dispositivos da mesma conta (rotas de sessão e cloud
// simuladas, com a validação real do servidor; dados sintéticos).
// Auditoria de lançamento (2026-11-29), bloqueador 2: o segundo dispositivo recebe a
// matéria dada, os objetivos e o perfil comum, e depois de recarregar abre no menu
// (não no ecrã de boas-vindas).
// Uso: build com a variável de auth pública (NEXT_PUBLIC_NEON_AUTH_URL) apontada para um
//      host fictício (ex.: auth.example.invalid), "npx next start -p 3200",
//      APPROVA_BASE_URL=http://127.0.0.1:3200/ node tests/scripts/two-device-subject-settings-contract.mjs
import assert from "node:assert/strict";
import {chromium} from "playwright";
import {validateCloudWrite} from "../../app/lib/server/cloud-state-validation.js";

const BASE=process.env.APPROVA_BASE_URL||"http://127.0.0.1:3200/";
const LAUNCH=process.env.APPROVA_CHROMIUM?{executablePath:process.env.APPROVA_CHROMIUM}:{};
const PT_UNITS=["pt-12-leitura-1","pt-12-gramatica-1"];
const FQ_UNITS=["fqa-12-sintetica"];

// "Servidor" partilhado pelos dois dispositivos: uma linha por conta, com CAS.
const server={row:null,posts:[]};
async function wire(page){
  await page.route("**/api/auth/session",route=>route.fulfill({json:{ok:true,user:{id:"conta-sintetica",email:"aluno@exemplo.invalid"}}}));
  await page.route("**/api/cloud/state",async route=>{
    const request=route.request();
    if(request.method()==="GET")return route.fulfill({json:{ok:true,authority:"client-reported",owner:"conta-sintetica",data:server.row}});
    const body=JSON.parse(request.postData());
    const valid=validateCloudWrite(body);
    server.posts.push({body,valid});
    if(!valid.ok)return route.fulfill({status:400,json:{ok:false,code:valid.code}});
    const current=server.row?.revision||0;
    if(body.expectedRevision!==current)return route.fulfill({status:409,json:{ok:false,conflict:true,remote:server.row}});
    server.row={revision:current+1,updated_at:new Date().toISOString(),last_device_id:body.deviceId,state_json:body.state};
    return route.fulfill({json:{ok:true,conflict:false,data:{revision:server.row.revision,updated_at:server.row.updated_at}}});
  });
}

const deviceAState={
  xp:90,streak:1,goal:15,diagnosticDone:false,diagnosticAnswers:0,firstUseTourCompleted:true,betaMode:"internal",
  selectedSubjectIds:["portuguese","physics-chemistry-a"],activeSubjectId:"portuguese",onboardingSharedProfileDone:true,
  onboardingSubjectIds:[],onboardingReturnSubjectId:null,subjectOnboardingMode:null,
  profile:{schoolYear:"12.º",recentGrade:13,examTiming:"thisYear",optionalTopics:[],taughtSubtopicIds:[]},
  subjectSettings:{
    portuguese:{profileConfigured:true,curriculumConfigured:true,recentGrade:13,examTiming:"thisYear",goal:17,taughtUnitIds:PT_UNITS,taughtDomains:["leitura","gramatica"]},
    "physics-chemistry-a":{profileConfigured:true,curriculumConfigured:true,recentGrade:12,examTiming:"thisYear",goal:14,taughtUnitIds:FQ_UNITS}
  },
  subjectProgress:{portuguese:{subjectId:"portuguese",version:4,diagnosticDone:false,diagnosticCompletedAt:null,sessions:[{sessionId:"s1",kind:"practice",completedAt:1}],completedSessionIds:["s1"],missionHistory:[],competence:{},errorPatterns:{},errorMemoryVersion:1,lastPosition:null,lastActivityAt:1}},
  subjectProgressModelVersion:4,pedagogicalIdVersion:1,_stateVersion:31,
  cloudSync:{accountId:"conta-sintetica",baseRevision:0,payloadFingerprint:"por-enviar"}
};

const browser=await chromium.launch(LAUNCH);
try{
  // Dispositivo A: grava o percurso na conta.
  const a=await browser.newContext({viewport:{width:390,height:844}});
  const pageA=await a.newPage();await wire(pageA);
  await pageA.addInitScript(state=>{if(!sessionStorage.getItem("seeded")){localStorage.setItem("a25",JSON.stringify({...state,_savedAt:Date.now()}));localStorage.setItem("approva-cloud-session-hint-v1","1");sessionStorage.setItem("seeded","1")}},deviceAState);
  await pageA.goto(BASE);
  for(let i=0;i<40&&!server.row;i++)await pageA.waitForTimeout(250);
  assert.ok(server.row,"o dispositivo A gravou na conta");
  assert.ok(server.posts.every(post=>post.valid.ok),"o servidor aceitou todas as gravações");
  assert.deepEqual(server.row.state_json.subjectSettings.portuguese.taughtUnitIds,PT_UNITS);
  assert.equal(server.row.state_json.subjectSettings.portuguese.goal,17);
  assert.equal(server.row.state_json.onboardingSharedProfileDone,true);
  await a.close();
  console.log("✓ A: matéria dada, objetivos e perfil comum gravados na conta (validação real do servidor)");

  // Dispositivo B: novo, acabou de entrar na mesma conta. É o estado que o login
  // deixa antes de recarregar (AccountCloud.setHintAndReload): marca de sessão
  // iniciada e «abrir no menu».
  const b=await browser.newContext({viewport:{width:390,height:844}});
  const pageB=await b.newPage();await wire(pageB);
  await pageB.addInitScript(()=>{if(!sessionStorage.getItem("seeded")){localStorage.setItem("approva-cloud-session-hint-v1","1");sessionStorage.setItem("approva-open-home-after-signin","1");sessionStorage.setItem("seeded","1")}});
  await pageB.goto(BASE);
  const local=()=>pageB.evaluate(()=>JSON.parse(localStorage.getItem("a25")||"null"));
  let state=null;
  for(let i=0;i<40;i++){state=await local();if(state?.subjectSettings?.portuguese)break;await pageB.waitForTimeout(250)}
  assert.deepEqual(state?.subjectSettings?.portuguese?.taughtUnitIds,PT_UNITS,"B recebeu a matéria dada de Português");
  assert.deepEqual(state?.subjectSettings?.["physics-chemistry-a"]?.taughtUnitIds,FQ_UNITS,"B recebeu a matéria dada de FQ A");
  assert.equal(state?.subjectSettings?.portuguese?.goal,17,"B recebeu o objetivo de Português");
  assert.equal(state?.onboardingSharedProfileDone,true,"B recebeu o perfil comum");
  console.log("✓ B: recebeu o percurso da conta");

  await pageB.reload();
  await pageB.locator(".adaptivePath").waitFor({timeout:15_000});
  assert.equal(await pageB.getByRole("button",{name:/Descobrir o meu nível/u}).count(),0,"não volta ao ecrã de boas-vindas");
  assert.equal(await pageB.getByRole("heading",{name:"Que disciplinas queres preparar?"}).count(),0,"não volta à escolha de disciplinas");
  assert.ok(await pageB.locator(".adaptivePath").getByRole("button",{name:"Começar diagnóstico",exact:true}).isEnabled(),"Português pronto a diagnosticar com a matéria dada");
  await b.close();
  console.log("✓ B: depois de recarregar abre no menu de Português, com a configuração intacta");
}finally{
  await browser.close();
}
