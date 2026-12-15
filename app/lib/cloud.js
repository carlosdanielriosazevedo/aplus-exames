"use client";
import {subjectSettingsForCloud,mergeSubjectSettings,mergeSharedProfileDone} from "./cloudSubjectSettings.js";
import {mergeSelectedSubjects} from "./cloudStateMerge.js";

import {createInternalNeonAuth} from "@neondatabase/neon-js/auth";
import {BetterAuthReactAdapter} from "@neondatabase/neon-js/auth/react/adapters";
import {authErrorMessage,isEmailInUse} from "./authErrorCopy.js";
import {reportClientError} from "./clientRuntimeReport.js";
import {PACKAGED_APP,apiUrl,cloudAuthAvailable} from "./appShell.js";

// As mensagens ao aluno são genéricas (não revelam se um email tem conta). Para
// diagnóstico, regista-se só a operação, o código e o estado do erro — nunca o
// email, o nome nem a mensagem do serviço.
function reportAuthFailure(kind,error){
  const code=String(error?.code||"SEM_CODIGO").toUpperCase().replace(/[^A-Z0-9_]/g,"").slice(0,48)||"SEM_CODIGO";
  const status=Number(error?.status)||0;
  // Tipo "runtime" já aceite pela rota (as rotas existentes estão congeladas);
  // o prefixo "auth_failure:" identifica estes registos.
  try{reportClientError({kind:"runtime",error:{name:`auth_failure:${kind}:${code}:${status}`}})}catch{}
}

let authInternalSingleton=null;

export function cloudConfiguration(){
  // O progresso já não usa a Neon Data API a partir do browser: basta a
  // autenticação. As leituras/escritas passam por /api/cloud/state.
  const authUrl=process.env.NEXT_PUBLIC_NEON_AUTH_URL;
  return {
    configured:cloudAuthAvailable(),
    authUrl:authUrl||null
  };
}

function browserAuthUrl(fallback){
  if(typeof window==="undefined")return fallback;
  // App empacotada: o login passa pelo servidor, por endereço absoluto.
  if(PACKAGED_APP)return apiUrl("/api/auth");
  return `${window.location.origin}/api/auth`;
}

function getInternalAuth(){
  const cfg=cloudConfiguration();
  if(!cfg.configured)return null;
  if(authInternalSingleton)return authInternalSingleton;
  authInternalSingleton=createInternalNeonAuth(browserAuthUrl(cfg.authUrl),{
    adapter:BetterAuthReactAdapter()
  });
  return authInternalSingleton;
}

export function getCloudAuthClient(){
  return getInternalAuth()?.adapter||null;
}

function unwrap(result){
  if(!result)return null;
  if(result.data!==undefined)return result.data;
  return result;
}

async function provisionServerIdentity(){
  try{
    const response=await fetch(apiUrl("/api/auth/session"),{
      method:"GET",
      credentials:"include",
      cache:"no-store"
    });
    if(!response.ok){
      const body=await response.json().catch(()=>null);
      return {ok:false,status:response.status,error:body?.error||"IDENTITY_PROVISION_FAILED"};
    }
    return await response.json();
  }catch(error){
    return {ok:false,status:0,error:String(error?.message||error)};
  }
}

export async function getCloudSession(){
  const client=getCloudAuthClient();
  if(!client)return {configured:false,user:null,error:null};
  try{
    const raw=await client.getSession();
    const data=unwrap(raw);
    const user=data?.user || raw?.data?.user || null;
    const identity=user ? await provisionServerIdentity() : null;
    return {configured:true,user,error:raw?.error||null,raw,identity};
  }catch(error){
    return {configured:true,user:null,error:String(error?.message||error)};
  }
}

// O adaptador pode devolver {error} ou lançar uma exceção: as duas formas passam
// pelas mensagens em português (nunca texto técnico em inglês para o aluno).
async function authCall(kind,run){
  let result;
  try{result=await run()}
  catch(error){return {error:{code:error?.code||error?.error?.code,status:error?.status||error?.error?.status,message:error?.message}}}
  return result;
}

export async function cloudSignIn({email,password}){
  const client=getCloudAuthClient();
  if(!client)throw new Error("Neon Auth ainda não está configurado.");
  const result=await authCall("signin",()=>client.signIn.email({email,password}));
  if(result?.error){reportAuthFailure("signin",result.error);throw new Error(authErrorMessage("signin",result.error))}
  await provisionServerIdentity();
  return result;
}

// Recuperação da palavra-passe com código de 6 dígitos enviado por email
// (plugin email OTP do Better Auth/Neon Auth). Não revela se o email tem conta.
export async function cloudRequestPasswordReset({email}){
  const client=getCloudAuthClient();
  if(!client)throw new Error("Neon Auth ainda não está configurado.");
  const result=await authCall("reset_request",()=>client.forgetPassword?.emailOtp
    ?client.forgetPassword.emailOtp({email})
    :client.emailOtp.sendVerificationOtp({email,type:"forget-password"}));
  // Email sem conta: a mesma resposta que com conta (não revelar quem está registado).
  if(result?.error&&!/USER_NOT_FOUND/i.test(String(result.error.code||""))){reportAuthFailure("reset_request",result.error);throw new Error(authErrorMessage("reset_request",result.error))}
  return {ok:true};
}

export async function cloudResetPassword({email,otp,password}){
  const client=getCloudAuthClient();
  if(!client)throw new Error("Neon Auth ainda não está configurado.");
  const result=await authCall("reset",()=>client.emailOtp.resetPassword({email,otp,password}));
  if(result?.error){reportAuthFailure("reset",result.error);throw new Error(authErrorMessage("reset",result.error))}
  return {ok:true};
}

// Entrar com Google/Microsoft: o browser sai para o fornecedor e volta à app.
// O consentimento e a marca "pendente" são guardados antes (socialSignIn.js).
export async function cloudSignInSocial(provider){
  const client=getCloudAuthClient();
  if(!client)throw new Error("Neon Auth ainda não está configurado.");
  const callbackURL=`${window.location.origin}/`;
  const result=await authCall("social",()=>client.signIn.social({provider,callbackURL}));
  if(result?.error){reportAuthFailure(`social_${provider}`,result.error);throw new Error("Não foi possível continuar com "+(provider==="google"?"o Google":"a Microsoft")+". Tenta novamente ou usa email e palavra-passe.")}
  return {ok:true};
}

export async function cloudSignUp({name,email,password}){
  const client=getCloudAuthClient();
  if(!client)throw new Error("Neon Auth ainda não está configurado.");
  const result=await authCall("signup",()=>client.signUp.email({name,email,password}));
  if(result?.error){
    reportAuthFailure("signup",result.error);
    const failure=new Error(authErrorMessage("signup",result.error));
    if(isEmailInUse(result.error))failure.code="EMAIL_IN_USE";
    throw failure;
  }
  await provisionServerIdentity();
  return result;
}

// Como confirmar a eliminação desta conta: {method:"password"|"recent-login",
// provider, recentLogin}. Nunca lança: em falha assume palavra-passe.
export async function cloudDeletionMethod(){
  try{
    const response=await fetch(apiUrl("/api/account/delete"),{method:"GET",credentials:"include",cache:"no-store"});
    const body=await response.json().catch(()=>null);
    if(response.ok&&body?.ok&&(body.method==="password"||body.method==="recent-login"))return body;
  }catch{}
  return {ok:false,method:"password",provider:null,recentLogin:false};
}

// Voltar a entrar com o mesmo fornecedor só para confirmar uma ação sensível.
// Não repete o consentimento nem a troca de conta do primeiro login.
export async function cloudReauthenticateSocial(provider){
  const client=getCloudAuthClient();
  if(!client)throw new Error("Neon Auth ainda não está configurado.");
  const callbackURL=`${window.location.origin}/`;
  const result=await authCall("social",()=>client.signIn.social({provider,callbackURL}));
  if(result?.error){reportAuthFailure(`reauth_${provider}`,result.error);throw new Error("Não foi possível voltar a entrar com "+(provider==="microsoft"?"a Microsoft":"o Google")+". Tenta novamente.")}
  return {ok:true};
}

// Eliminação definitiva da conta (servidor). Nunca lança: devolve {ok,code}.
export async function cloudDeleteAccount({password,confirmation}){
  try{
    const response=await fetch(apiUrl("/api/account/delete"),{
      method:"POST",credentials:"include",cache:"no-store",
      headers:{"Content-Type":"application/json"},
      body:JSON.stringify({password,confirmation})
    });
    const body=await response.json().catch(()=>null);
    if(response.ok&&body?.ok)return {ok:true};
    return {ok:false,code:body?.code||body?.error||`HTTP_${response.status}`};
  }catch{
    return {ok:false,code:"NETWORK_ERROR"};
  }
}

export async function cloudSignOut(){
  const client=getCloudAuthClient();
  if(!client)return;
  return client.signOut();
}

const STUDENT_RESPONSE_TEXT_KEYS=new Set([
  "answers","answer","currentAnswer","responseText","previousResponseText","studentEvidence"
]);

function stripStudentResponseText(value){
  if(Array.isArray(value))return value.map(stripStudentResponseText);
  if(!value||typeof value!=="object")return value;
  return Object.fromEntries(Object.entries(value)
    .filter(([key])=>!STUDENT_RESPONSE_TEXT_KEYS.has(key))
    .map(([key,nested])=>[key,stripStudentResponseText(nested)]));
}

export function studentStateForCloud(s){
  return stripStudentResponseText({
    schema:"aplus-student-state-v8",
    goal:s.goal,
    profile:s.profile,
    scores:s.scores,
    xp:s.xp,
    ...(s.xpBySubject&&typeof s.xpBySubject==="object"?{xpBySubject:s.xpBySubject}:{}),
    streak:s.streak,
    engagement:s.engagement||null,
    engagementModelVersion:s.engagementModelVersion||1,
    competition:s.competition||null,
    competitionModelVersion:s.competitionModelVersion||1,
    dailyMission:s.dailyMission||null,
    dailyMissionModelVersion:s.dailyMissionModelVersion||1,
    diagnosticDone:s.diagnosticDone,
    diagnosticAnswers:s.diagnosticAnswers,
    missionHistory:s.missionHistory||[],
    freeTrainingSignals:s.freeTrainingSignals||[],
    examHistory:s.examHistory||[],
    lastMission:s.lastMission||null,
    lastExam:s.lastExam||null,
    betaParticipant:s.betaParticipant||null,
    learningHypotheses:s.learningHypotheses||[],
    subjectProgress:s.subjectProgress||{},
    subjectProgressModelVersion:s.subjectProgressModelVersion||4,
    evidenceModelVersion:2,
    pedagogicalIdVersion:s.pedagogicalIdVersion||1,
    pedagogicalMemoryVersion:s.pedagogicalMemoryVersion||2,
    // Disciplinas escolhidas viajam com a conta: noutro dispositivo o aluno não
    // tem de as voltar a escolher.
    selectedSubjectIds:Array.isArray(s.selectedSubjectIds)?s.selectedSubjectIds.filter(id=>typeof id==="string").slice(0,12):[],
    activeSubjectId:typeof s.activeSubjectId==="string"?s.activeSubjectId:null,
    // Configuração por disciplina (matéria dada, objetivo, nota recente, data do
    // exame) e o ano escolar já indicado: noutro dispositivo o aluno não volta ao
    // início nem perde a matéria dada. Só campos de configuração: rascunhos de
    // provas em curso nunca sobem (ver cloudSubjectSettings.js).
    subjectSettings:subjectSettingsForCloud(s.subjectSettings),
    ...(typeof s.onboardingSharedProfileDone==="boolean"?{onboardingSharedProfileDone:s.onboardingSharedProfileDone}:{})
  });
}


export function mergeStudentCloudState(local,remote){
  if(!remote || !["aplus-student-state-v1","aplus-student-state-v2","aplus-student-state-v3","aplus-student-state-v4","aplus-student-state-v5","aplus-student-state-v6","aplus-student-state-v7","aplus-student-state-v8"].includes(remote.schema))return local;
  return {
    ...local,
    goal:remote.goal??local.goal,
    profile:remote.profile??local.profile,
    scores:remote.scores??local.scores,
    xp:remote.xp??local.xp,
    xpBySubject:remote.xpBySubject??local.xpBySubject,
    streak:remote.streak??local.streak,
    engagement:remote.engagement??local.engagement,
    engagementModelVersion:remote.engagementModelVersion??local.engagementModelVersion??1,
    competition:remote.competition??local.competition,
    competitionModelVersion:remote.competitionModelVersion??local.competitionModelVersion??1,
    dailyMission:remote.dailyMission??local.dailyMission,
    dailyMissionModelVersion:remote.dailyMissionModelVersion??local.dailyMissionModelVersion??1,
    diagnosticDone:remote.diagnosticDone??local.diagnosticDone,
    diagnosticAnswers:remote.diagnosticAnswers??local.diagnosticAnswers,
    missionHistory:remote.missionHistory??local.missionHistory,
    freeTrainingSignals:remote.freeTrainingSignals??local.freeTrainingSignals,
    examHistory:remote.examHistory??local.examHistory,
    lastMission:remote.lastMission??local.lastMission,
    lastExam:remote.lastExam??local.lastExam,
    betaParticipant:remote.betaParticipant??local.betaParticipant,
    learningHypotheses:remote.learningHypotheses??local.learningHypotheses,
    subjectProgress:remote.subjectProgress??local.subjectProgress,
    subjectProgressModelVersion:remote.subjectProgressModelVersion??local.subjectProgressModelVersion??4,
    pedagogicalIdVersion:remote.pedagogicalIdVersion??local.pedagogicalIdVersion??1,
    pedagogicalMemoryVersion:remote.pedagogicalMemoryVersion??local.pedagogicalMemoryVersion??2,
    subjectSettings:mergeSubjectSettings(local.subjectSettings,remote.subjectSettings,{prefer:"remote"}),
    ...mergeSharedProfileDone(local,remote),
    ...mergeSelectedSubjects(local,remote)
  };
}

// O cliente nunca envia INSERT/UPDATE/DELETE diretos à base de dados. O servidor
// autentica o cookie, deriva o dono da linha da sessão e faz o CAS da revisão.
async function callCloudStateApi(method,payload=null){
  let response;
  try{
    response=await fetch(apiUrl("/api/cloud/state"),{
      method,
      credentials:"include",
      cache:"no-store",
      ...(payload?{headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)}:{})
    });
  }catch{
    throw Object.assign(new Error("Sem ligação. O progresso continua guardado neste dispositivo."),{code:"CLOUD_NETWORK_ERROR",retryable:true});
  }
  const result=await response.json().catch(()=>null);
  if(response.status===409&&result?.conflict)return result;
  if(!response.ok||!result?.ok){
    const code=result?.code||result?.error||"CLOUD_SYNC_FAILED";
    const retryable=response.status>=500||response.status===429;
    throw Object.assign(new Error(code==="CLOUD_SNAPSHOT_RECOVERY_REQUIRED"
      ?"O progresso guardado online precisa de revisão. Os dados originais foram preservados."
      :"Não foi possível sincronizar o progresso. Verifica a sessão e tenta novamente."),{code,status:response.status,retryable});
  }
  return result;
}

function normalizeRow(row){
  if(!row)return null;
  return {...row,revision:Number(row.revision)||0,last_device_id:row.last_device_id||null};
}

export async function loadStudentCloudState({expectedOwner=null}={}){
  if(!cloudConfiguration().configured)throw new Error("Cloud ainda não configurada.");
  const result=await callCloudStateApi("GET");
  // A resposta pertence a outra conta (sessão trocada durante o pedido): descartar.
  if(expectedOwner&&result.owner&&String(result.owner)!==String(expectedOwner))throw accountChanged();
  return normalizeRow(result.data);
}

function accountChanged(){
  return Object.assign(new Error("A conta mudou durante a sincronização. Nada foi aplicado."),{code:"ACCOUNT_MISMATCH",status:409});
}

export async function saveStudentCloudState(s,{expectedRevision=0,deviceId=null,knownRemote=false,expectedOwner=null}={}){
  if(!cloudConfiguration().configured)throw new Error("Cloud ainda não configurada.");
  const revision=Math.max(0,Number(expectedRevision)||0);
  // Só o servidor decide o dono e incrementa a revisão de forma atómica.
  const result=await callCloudStateApi("POST",{
    operation:revision===0&&!knownRemote?"insert":"update",
    expectedRevision:revision,
    state:studentStateForCloud(s),
    deviceId:deviceId||null,
    ...(expectedOwner?{expectedOwner:String(expectedOwner)}:{})
  });
  if(expectedOwner&&result.owner&&String(result.owner)!==String(expectedOwner))throw accountChanged();
  if(result.conflict)return {ok:false,conflict:true,remote:normalizeRow(result.remote)};
  return {ok:true,conflict:false,data:result.data};
}

export async function overwriteStudentCloudState(s,{remoteRevision,deviceId=null,expectedOwner=null}={}){
  return saveStudentCloudState(s,{
    expectedRevision:Number(remoteRevision)||0,
    deviceId,
    knownRemote:true,
    expectedOwner
  });
}
