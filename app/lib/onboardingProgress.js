// Progresso do onboarding (escolha de disciplinas → perfil → matéria dada, por
// disciplina). Recarregar a página a meio volta ao mesmo passo, com o que o aluno
// já tinha escolhido nesse ecrã, em vez de recomeçar ou de saltar para a Home.
//
// Fica só neste dispositivo (não faz parte da cópia na cloud) e é apagado quando
// o onboarding termina (finishSubjectOnboardingState).
import {hasMeaningfulProgress} from "./cloudAutosync.js";

export const ONBOARDING_SCREENS=Object.freeze(["subjectOnboard","onboard","curriculumOnboard"]);
const SCREENS=new Set(ONBOARDING_SCREENS);
const plainObject=x=>!!x&&typeof x==="object"&&!Array.isArray(x);
const stringList=x=>Array.isArray(x)?[...new Set(x.filter(id=>typeof id==="string"&&id))]:null;

function progressOf(state){
  const raw=state?.onboardingProgress;
  return plainObject(raw)&&SCREENS.has(raw.screen)?raw:null;
}

// O passo (ecrã + disciplina) em que o aluno está. Mudar de passo descarta o
// rascunho do passo anterior, que entretanto foi gravado pelo próprio ecrã.
export function recordOnboardingScreen(state,screen){
  if(!SCREENS.has(screen))return state;
  const subjectId=screen==="subjectOnboard"?null:(typeof state?.activeSubjectId==="string"?state.activeSubjectId:null);
  const current=progressOf(state);
  if(current&&current.screen===screen&&(current.subjectId??null)===subjectId)return state;
  return {...state,onboardingProgress:{screen,subjectId,draft:null}};
}

export function saveOnboardingDraft(state,screen,subjectId,draft){
  if(!SCREENS.has(screen)||!plainObject(draft))return state;
  const id=screen==="subjectOnboard"?null:(subjectId??null);
  return {...state,onboardingProgress:{screen,subjectId:id,draft}};
}

// Rascunho deste ecrã e desta disciplina, ou null.
export function onboardingDraft(state,screen,subjectId=null){
  const current=progressOf(state);
  if(!current||current.screen!==screen)return null;
  if(screen!=="subjectOnboard"&&(current.subjectId??null)!==(subjectId??null))return null;
  return plainObject(current.draft)?current.draft:null;
}

export function draftList(draft,key){
  return stringList(draft?.[key]);
}

export function clearOnboardingProgress(state){
  if(!state||state.onboardingProgress==null)return state;
  return {...state,onboardingProgress:null};
}

// Ecrã do onboarding a retomar depois de recarregar, ou null.
export function onboardingResumeScreen(state){
  const current=progressOf(state);
  if(!current)return null;
  if(current.screen==="subjectOnboard")return "subjectOnboard";
  const id=state?.activeSubjectId;
  if(!state?.subjectOnboardingMode||!id||current.subjectId!==id)return null;
  if(!(state.selectedSubjectIds||[]).includes(id))return null;
  // A matéria dada só se pede depois de o perfil desta disciplina estar guardado.
  if(current.screen==="curriculumOnboard"&&state.subjectSettings?.[id]?.profileConfigured!==true)return "onboard";
  return current.screen;
}

export function activeSubjectConfigured(state){
  const id=state?.activeSubjectId;
  if(!id||!(state.selectedSubjectIds||[]).includes(id))return false;
  if(state.subjectSettings?.[id]?.profileConfigured===true||state.onboardingSharedProfileDone===true)return true;
  // Conta cuja cópia online é anterior à sincronização destas definições: quem já
  // estudou nunca volta ao ecrã de boas-vindas.
  return !!state.cloudSync?.accountId&&!!state.profile?.schoolYear&&hasMeaningfulProgress(state);
}

// Primeiro ecrã quando não há sessão de estudo a retomar nem diagnóstico feito na
// disciplina ativa.
export function startScreenWithoutSession(state,{openHome=false,openAccount=false,fromLanding=false}={}){
  if(openHome)return "home";
  if(openAccount)return "account";
  const resume=onboardingResumeScreen(state);
  if(resume)return resume;
  if(activeSubjectConfigured(state))return "home";
  return fromLanding?"subjectOnboard":"welcome";
}
