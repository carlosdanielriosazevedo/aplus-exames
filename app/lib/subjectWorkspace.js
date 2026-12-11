const LEGACY_SUBJECT_ALIASES={
  portuguese:"portuguese",
  portugueseLab:"portuguese",
  "portuguese-lab":"portuguese",
  portuguese_lab:"portuguese",
  portuguesePilot:"portuguese",
  "portuguese-pilot":"portuguese",
  portuguese_pilot:"portuguese",
  "portuguese-639":"portuguese",
  "pt-639-pilot":"portuguese",
  pt639:"portuguese"
};

export function canonicalSubjectId(id){
  return LEGACY_SUBJECT_ALIASES[id]||id;
}

export function uniqueSubjectIds(ids=[],availableIds=[]){
  const available=new Set(availableIds);
  return [...new Set(ids.map(canonicalSubjectId))].filter(id=>available.has(id));
}

function hasLegacyMathActivity(state){
  return state?.diagnosticDone===true
    ||Number(state?.diagnosticAnswers||0)>0
    ||(state?.missionHistory?.length||0)>0
    ||(state?.examHistory?.length||0)>0
    ||(state?.freeTrainingSignals?.length||0)>0
    ||!!state?.lastMission
    ||!!state?.lastExam;
}

export function normalizeSubjectWorkspaceState(state,availableIds=[],defaultSubjectId="math-a"){
  const selected=uniqueSubjectIds(state?.selectedSubjectIds||[],availableIds);
  const requested=canonicalSubjectId(state?.activeSubjectId);
  if(availableIds.includes(requested)&&!selected.includes(requested))selected.push(requested);
  if(!selected.length&&availableIds.includes(defaultSubjectId)&&hasLegacyMathActivity(state))selected.push(defaultSubjectId);
  const active=selected.includes(requested)?requested:(selected[0]||null);
  return {...state,selectedSubjectIds:selected,activeSubjectId:active};
}

export function subjectOnboardingStep(state,currentSubjectId){
  const queue=Array.isArray(state?.onboardingSubjectIds)&&state.onboardingSubjectIds.length
    ?state.onboardingSubjectIds
    :state?.selectedSubjectIds||[];
  const ids=[...new Set(queue.map(canonicalSubjectId))];
  const current=canonicalSubjectId(currentSubjectId);
  const index=Math.max(0,ids.indexOf(current));
  return {
    ids,
    index,
    position:ids.length?index+1:0,
    total:ids.length,
    firstId:canonicalSubjectId(state?.onboardingReturnSubjectId)||ids[0]||current||null,
    nextId:ids[index+1]||null
  };
}

export function subjectGoal(state,subjectId,fallback=14){
  const id=canonicalSubjectId(subjectId);
  const value=state?.subjectSettings?.[id]?.goal;
  if(Number.isFinite(value))return Math.max(10,Math.min(20,Math.round(value)));
  const legacy=state?.goal;
  return Number.isFinite(legacy)?Math.max(10,Math.min(20,Math.round(legacy))):fallback;
}

export function activateSubjectState(state,subjectId){
  const id=canonicalSubjectId(subjectId);
  const settings=state?.subjectSettings?.[id];
  const hasProfile=settings?.profileConfigured===true;
  return {
    ...state,
    activeSubjectId:id,
    goal:subjectGoal(state,id),
    profile:hasProfile?{
      ...(state.profile||{}),
      recentGrade:settings.recentGrade??"",
      examTiming:settings.examTiming||"unsure"
    }:state.profile
  };
}

export function finishSubjectOnboardingState(state,returnSubjectId){
  const activated=activateSubjectState(state,returnSubjectId);
  return {...activated,onboardingSubjectIds:[],onboardingReturnSubjectId:null,subjectOnboardingMode:null};
}

export const LEGACY_PORTUGUESE_SUBJECT_IDS=Object.freeze(
  Object.keys(LEGACY_SUBJECT_ALIASES).filter(id=>id!=="portuguese")
);

// Recarregar a meio da configuração inicial (ou de uma disciplina acabada de
// adicionar) volta ao passo em que o aluno estava, em vez de saltar para a Home
// ou recomeçar (auditoria de lançamento, 2026-12-01). A fila de configuração só é
// limpa por finishSubjectOnboardingState, no fim do último passo.
export function onboardingResumeScreen(state){
  const queue=Array.isArray(state?.onboardingSubjectIds)?state.onboardingSubjectIds.map(canonicalSubjectId):[];
  if(!queue.length||!state?.subjectOnboardingMode)return null;
  const active=canonicalSubjectId(state?.activeSubjectId);
  if(!active||!queue.includes(active))return null;
  const settings=state?.subjectSettings?.[active]||{};
  if(settings.profileConfigured!==true)return "onboard";
  if(settings.curriculumConfigured!==true)return "curriculumOnboard";
  return null;
}

// Depois de entrar ou criar conta, a app abre no menu inicial (decisão do product
// owner, 2026-11-21). Exceção: uma conta sem disciplinas escolhidas e sem estudo
// (criada pelo «Já tens conta? Entrar») vai primeiro escolher as disciplinas. O
// menu vazio assumia Matemática A sem perguntar (teste na app Android, 2026-12-11).
export function screenAfterSignIn(state){
  const resume=onboardingResumeScreen(state);
  if(resume)return resume;
  const selected=Array.isArray(state?.selectedSubjectIds)?state.selectedSubjectIds.filter(Boolean):[];
  const studied=hasLegacyMathActivity(state)
    ||Object.values(state?.subjectProgress||{}).some(row=>row?.diagnosticDone||(row?.sessions||[]).length>0);
  return selected.length||studied?"home":"subjectOnboard";
}
