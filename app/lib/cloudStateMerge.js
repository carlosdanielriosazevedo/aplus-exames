// Definições de cada disciplina que descrevem o percurso do aluno: nota recente,
// data do exame, objetivo e matéria dada. Viajam com a conta para que, noutro
// dispositivo, o aluno não volte ao início nem perca a matéria dada. Rascunhos de
// provas (respostas a meio) e escolhas do momento ficam só neste dispositivo.
export const CLOUD_SUBJECT_SETTING_KEYS=Object.freeze(["recentGrade","examTiming","goal","profileConfigured","curriculumConfigured","taughtUnitIds","taughtDomains"]);
export const CLOUD_SUBJECT_SETTINGS_LIMITS=Object.freeze({subjects:12,idLength:60,units:600,unitLength:160,textLength:60});
const SUBJECT_ID_PATTERN=/^[a-z0-9][a-z0-9-]{0,59}$/;
const plainObject=x=>!!x&&typeof x==="object"&&!Array.isArray(x);
const finite=x=>typeof x==="number"&&Number.isFinite(x);
const shortText=x=>typeof x==="string"&&x.length<=CLOUD_SUBJECT_SETTINGS_LIMITS.textLength;
const unitList=x=>Array.isArray(x)&&x.length<=CLOUD_SUBJECT_SETTINGS_LIMITS.units
  &&x.every(id=>typeof id==="string"&&id.length>0&&id.length<=CLOUD_SUBJECT_SETTINGS_LIMITS.unitLength);
// Mesmas regras no browser (antes de enviar) e no servidor (antes de gravar): um
// valor inesperado é deixado de fora em vez de bloquear toda a sincronização.
export const CLOUD_SUBJECT_SETTING_CHECKS=Object.freeze({
  recentGrade:x=>x===null||x===""||(finite(x)&&x>=0&&x<=20)||shortText(x),
  examTiming:x=>x===null||shortText(x),
  goal:x=>finite(x)&&x>=0&&x<=20,
  profileConfigured:x=>typeof x==="boolean",
  curriculumConfigured:x=>typeof x==="boolean",
  taughtUnitIds:unitList,
  taughtDomains:unitList
});
export function isCloudSubjectId(id){return typeof id==="string"&&SUBJECT_ID_PATTERN.test(id);}

export function subjectSettingsForCloud(settings){
  if(!plainObject(settings))return {};
  const out={};
  for(const [id,row] of Object.entries(settings)){
    if(Object.keys(out).length>=CLOUD_SUBJECT_SETTINGS_LIMITS.subjects)break;
    if(!isCloudSubjectId(id)||!plainObject(row))continue;
    const picked={};
    for(const key of CLOUD_SUBJECT_SETTING_KEYS){
      if(row[key]!==undefined&&CLOUD_SUBJECT_SETTING_CHECKS[key](row[key]))picked[key]=Array.isArray(row[key])?[...row[key]]:row[key];
    }
    if(Object.keys(picked).length)out[id]=picked;
  }
  return out;
}

// prefer "remote": aplicar o progresso da conta (este dispositivo não tem nada por
// guardar), por isso a conta manda nos campos sincronizados. prefer "local": os
// dois lados mudaram; como no perfil escolar, vale o deste dispositivo e a conta
// só completa o que faltar. Em ambos os casos, o que só existe neste dispositivo
// (ex.: um Mini-exame a meio) nunca é tocado.
export function mergeSubjectSettings(local,remote,{prefer="remote"}={}){
  const base=plainObject(local)?local:{};
  const incoming=subjectSettingsForCloud(remote);
  const out={...base};
  for(const [id,row] of Object.entries(incoming)){
    const mine=plainObject(base[id])?base[id]:{};
    out[id]=prefer==="local"?{...row,...mine}:{...mine,...row};
  }
  return out;
}

// União estável: primeiro as do dispositivo, depois as da conta.
export function mergeSelectedSubjects(local,remote){
  const ids=[...(Array.isArray(local?.selectedSubjectIds)?local.selectedSubjectIds:[]),...(Array.isArray(remote?.selectedSubjectIds)?remote.selectedSubjectIds:[])]
    .filter(id=>typeof id==="string"&&id);
  const selectedSubjectIds=[...new Set(ids)].slice(0,12);
  const candidates=[local?.activeSubjectId,remote?.activeSubjectId].filter(id=>typeof id==="string"&&selectedSubjectIds.includes(id));
  return {selectedSubjectIds,activeSubjectId:candidates[0]||selectedSubjectIds[0]||null};
}

function mergeByStableId(local=[],remote=[],idFn=x=>x?.id){
  const map=new Map();
  for(const item of [...(remote||[]),...(local||[])]){
    const id=idFn(item);
    if(id===null||id===undefined)continue;
    const prev=map.get(id);
    const itemTs=Number(item?.at||item?.updatedAt||item?.lastAt||item?.resolvedAt||0);
    const prevTs=Number(prev?.at||prev?.updatedAt||prev?.lastAt||prev?.resolvedAt||0);
    if(!prev || itemTs>=prevTs)map.set(id,item);
  }
  return [...map.values()];
}

function mergeSubjectProgressMaps(local={},remote={}){
  const out={...remote};
  for(const [id,l] of Object.entries(local||{})){
    const r=out[id];
    if(!r){out[id]={...l,subjectId:id};continue}
    const localAt=+l.lastActivityAt||0,remoteAt=+r.lastActivityAt||0,newest=localAt>=remoteAt?l:r,oldest=newest===l?r:l;
    const sessions=mergeByStableId(l.sessions,r.sessions,row=>row?.sessionId);
    let lastPosition=newest?.lastPosition||null;
    if(lastPosition?.sessionId&&sessions.some(row=>row?.completedAt&&row.sessionId===lastPosition.sessionId))lastPosition=null;
    out[id]={...r,...l,...newest,subjectId:id,
      diagnosticDone:!!(l.diagnosticDone||r.diagnosticDone),
      diagnosticCompletedAt:Math.max(+l.diagnosticCompletedAt||0,+r.diagnosticCompletedAt||0)||null,
      sessions,missionHistory:mergeByStableId(l.missionHistory,r.missionHistory,row=>row?.sessionId),
      competence:{...(oldest.competence||{}),...(newest.competence||{})},
      errorPatterns:{...(oldest.errorPatterns||{}),...(newest.errorPatterns||{})},
      lastPosition,lastActivityAt:Math.max(localAt,remoteAt)||null,
      version:Math.max(+l.version||0,+r.version||0,4)};
  }
  return out;
}

export function safeCloudMerge(local,remote){
  if(!remote)return local;
  const localEvidence=local?.scores||{};
  const remoteEvidence=remote?.scores||{};
  const scoreIds=new Set([...Object.keys(localEvidence),...Object.keys(remoteEvidence)]);
  const scores={};
  for(const id of scoreIds){
    const l=localEvidence[id]||{},r=remoteEvidence[id]||{};
    scores[id]={...r,...l,
      evidence:mergeByStableId(l.evidence||[],r.evidence||[],e=>e?.completionId||`${e?.itemId||""}|${e?.at||0}|${e?.source||""}`),
      domain:null,conf:0};
  }
  return {
    ...remote,...local,scores,
    subjectProgress:mergeSubjectProgressMaps(local?.subjectProgress,remote?.subjectProgress),
    subjectProgressModelVersion:Math.max(Number(local?.subjectProgressModelVersion)||0,Number(remote?.subjectProgressModelVersion)||0),
    xp:Math.max(Number(local?.xp)||0,Number(remote?.xp)||0),
    diagnosticDone:!!(local?.diagnosticDone||remote?.diagnosticDone),
    diagnosticAnswers:Math.max(Number(local?.diagnosticAnswers)||0,Number(remote?.diagnosticAnswers)||0),
    missionHistory:mergeByStableId(local?.missionHistory,remote?.missionHistory,x=>x?.completionId||`${x?.themeId}|${x?.at}`),
    examHistory:mergeByStableId(local?.examHistory,remote?.examHistory,x=>x?.completionId||x?.id),
    freeTrainingSignals:mergeByStableId(local?.freeTrainingSignals,remote?.freeTrainingSignals,x=>x?.originSessionId||`${x?.themeId}|${x?.focus}|${x?.at}`),
    learningHypotheses:mergeByStableId(local?.learningHypotheses,remote?.learningHypotheses,x=>x?.key),
    goal:local?.goal??remote?.goal,
    profile:local?.profile??remote?.profile,
    dailyMission:local?.dailyMission??remote?.dailyMission,
    subjectSettings:mergeSubjectSettings(local?.subjectSettings,remote?.subjectSettings,{prefer:"local"}),
    onboardingSharedProfileDone:local?.onboardingSharedProfileDone===true||remote?.onboardingSharedProfileDone===true,
    ...mergeSelectedSubjects(local,remote),
    identity:local?.identity,
    cloudMeta:local?.cloudMeta,
    cloudSync:local?.cloudSync
  };
}
