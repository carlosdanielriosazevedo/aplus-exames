import {canonicalSubjectId} from "./subjectWorkspace.js";
import {OPTION_ORDER_VERSION,legacyOptionIndex} from "./optionOrder.js";
import {localDayKey,subjectMissionCompletedToday,recordStudyActivity} from "./engagement.js";
import {recordCompetitiveActivity} from "./competition.js";
import {addSubjectXp,subjectSessionXp,missionEffortXp} from "./subjectXp.js";

const MODEL_VERSION=4;
const MAX_SESSIONS=100;

function normalizeErrorPatterns(patterns={}){
  if(!patterns||typeof patterns!=="object"||Array.isArray(patterns))return {};
  return Object.fromEntries(Object.entries(patterns).map(([key,row])=>[key,{
    ...row,
    key,
    code:row?.code||key.split("|").at(-1),
    scope:row?.scope||key.split("|")[0]||"general",
    label:row?.label||"Aspeto a melhorar",
    message:row?.message||"Este aspeto tem aparecido mais do que uma vez.",
    count:Number(row?.count)||0,
    firstAt:row?.firstAt||null,
    lastAt:row?.lastAt||null,
    itemIds:[...new Set(Array.isArray(row?.itemIds)?row.itemIds.filter(Boolean):[])].slice(-12),
    recoveryEvidence:Number(row?.recoveryEvidence)||0,
    status:row?.status||"observed"
  }]));
}

function recordErrorPatternEvidence(patterns,item,result,at){
  const recorder=globalThis.__aplusRecordErrorPatternEvidence;
  return typeof recorder==="function"?recorder(patterns,item,result,at):normalizeErrorPatterns(patterns);
}

function normalizeCompetenceRow(row){
  const source=row&&typeof row==="object"?row:{};
  return {
    domainId:source.domainId||source.domain||null,
    label:source.label||null,
    attempts:Number.isFinite(source.attempts)?source.attempts:0,
    correct:Number.isFinite(source.correct)?source.correct:0,
    deterministicAttempts:Number.isFinite(source.deterministicAttempts)?source.deterministicAttempts:0,
    structuredAttempts:Number.isFinite(source.structuredAttempts)?source.structuredAttempts:0,
    structuredScoredAttempts:Number.isFinite(source.structuredScoredAttempts)?source.structuredScoredAttempts:0,
    structuredNormalizedEarned:Number.isFinite(source.structuredNormalizedEarned)?source.structuredNormalizedEarned:0,
    structuredNeedsReview:Number.isFinite(source.structuredNeedsReview)?source.structuredNeedsReview:0,
    structuredType1:Number.isFinite(source.structuredType1)?source.structuredType1:0,
    structuredType2:Number.isFinite(source.structuredType2)?source.structuredType2:0,
    points:Number.isFinite(source.points)?source.points:0,
    maxPoints:Number.isFinite(source.maxPoints)?source.maxPoints:0,
    pendingRubrics:Number.isFinite(source.pendingRubrics)?source.pendingRubrics:0,
    rubricReviews:Number.isFinite(source.rubricReviews)?source.rubricReviews:0,
    rubricNeedsReview:Number.isFinite(source.rubricNeedsReview)?source.rubricNeedsReview:0,
    rubricObserved:Number.isFinite(source.rubricObserved)?source.rubricObserved:0,
    rubricEvidenceByObservation:source.rubricEvidenceByObservation&&typeof source.rubricEvidenceByObservation==="object"?source.rubricEvidenceByObservation:{},
    // Respostas escritas de FQ A sem nota (2026-12-14): só a contagem, nunca evidência.
    writtenAnswers:Number.isFinite(source.writtenAnswers)?source.writtenAnswers:0,
    lastAnsweredAt:source.lastAnsweredAt||null
  };
}

// Evidência objetiva por domínio (2026-12-12). Em FQ A cada competência atravessa todos os
// domínios, por isso somar as linhas de competência por domínio misturava áreas: o campo
// domainId de cada linha fica com o domínio da última pergunta. Esta evidência usa o mesmo
// peso e as mesmas exclusões da evidência por competência (sem Treino Livre, sem segunda
// Missão no mesmo dia, repetições com peso decrescente) e só respostas com correção final.
// Ausente (undefined) = progresso anterior a esta regra: reconstrói-se das sessões guardadas.
function normalizeDomainEvidenceRow(row){
  const source=row&&typeof row==="object"?row:{};
  const amount=value=>Number.isFinite(value)&&value>=0?value:0;
  return {
    deterministicAttempts:amount(source.deterministicAttempts),
    correct:Math.min(amount(source.correct),amount(source.deterministicAttempts)),
    lastAnsweredAt:Number.isFinite(source.lastAnsweredAt)?source.lastAnsweredAt:null
  };
}

function normalizeDomainEvidence(map){
  if(!map||typeof map!=="object"||Array.isArray(map))return undefined;
  return Object.fromEntries(Object.entries(map).filter(([id])=>id).map(([id,row])=>[id,normalizeDomainEvidenceRow(row)]));
}

function mergeDomainEvidence(left,right){
  if(!left&&!right)return undefined;
  const merged={...(left||{})};
  for(const [id,row] of Object.entries(right||{})){
    const a=normalizeDomainEvidenceRow(merged[id]),b=normalizeDomainEvidenceRow(row);
    merged[id]={deterministicAttempts:Math.max(a.deterministicAttempts,b.deterministicAttempts),correct:Math.max(a.correct,b.correct),lastAnsweredAt:Math.max(a.lastAnsweredAt||0,b.lastAnsweredAt||0)||null};
  }
  return normalizeDomainEvidence(merged);
}

function addDomainEvidence(domainEvidence,domainId,weight,correct,at){
  if(!domainId)return;
  const previous=normalizeDomainEvidenceRow(domainEvidence[domainId]);
  domainEvidence[domainId]={deterministicAttempts:previous.deterministicAttempts+weight,correct:previous.correct+(correct?weight:0),lastAnsweredAt:at};
}

export function emptySubjectProgress(subjectId){
  return {subjectId,version:MODEL_VERSION,diagnosticDone:false,diagnosticCompletedAt:null,sessions:[],missionHistory:[],competence:{},errorPatterns:{},errorMemoryVersion:1,lastPosition:null,lastActivityAt:null};
}

function rowKey(row){
  return row?.sessionId||[row?.kind,row?.label,row?.completedAt,(row?.itemIds||[]).join(",")].join("|");
}

function mergeUniqueRows(left=[],right=[]){
  const rows=new Map();
  [...left,...right].forEach(row=>rows.set(rowKey(row),row));
  return [...rows.values()].sort((a,b)=>(a?.completedAt||0)-(b?.completedAt||0)).slice(-MAX_SESSIONS);
}

function mergeCompetenceRows(left={},right={}){
  const merged={...left};
  for(const [id,row] of Object.entries(right)){
    const a=normalizeCompetenceRow(merged[id]);
    const b=normalizeCompetenceRow(row);
    merged[id]={
      ...a,
      domainId:b.domainId||a.domainId,
      label:b.label||a.label,
      attempts:Math.max(a.attempts,b.attempts),
      correct:Math.max(a.correct,b.correct),
      deterministicAttempts:Math.max(a.deterministicAttempts,b.deterministicAttempts),
      structuredAttempts:Math.max(a.structuredAttempts,b.structuredAttempts),
      structuredScoredAttempts:Math.max(a.structuredScoredAttempts,b.structuredScoredAttempts),
      structuredNormalizedEarned:Math.max(a.structuredNormalizedEarned,b.structuredNormalizedEarned),
      structuredNeedsReview:Math.max(a.structuredNeedsReview,b.structuredNeedsReview),
      structuredType1:Math.max(a.structuredType1,b.structuredType1),
      structuredType2:Math.max(a.structuredType2,b.structuredType2),
      points:Math.max(a.points,b.points),
      maxPoints:Math.max(a.maxPoints,b.maxPoints),
      pendingRubrics:Math.max(a.pendingRubrics,b.pendingRubrics),
      rubricReviews:Math.max(a.rubricReviews,b.rubricReviews),
      rubricNeedsReview:Math.max(a.rubricNeedsReview,b.rubricNeedsReview),
      rubricObserved:Math.max(a.rubricObserved,b.rubricObserved),
      rubricEvidenceByObservation:{...a.rubricEvidenceByObservation,...b.rubricEvidenceByObservation},
      writtenAnswers:Math.max(a.writtenAnswers,b.writtenAnswers),
      lastAnsweredAt:Math.max(a.lastAnsweredAt||0,b.lastAnsweredAt||0)||null
    };
  }
  return merged;
}

function mergeErrorPatterns(left={},right={}){
  const a=normalizeErrorPatterns(left),b=normalizeErrorPatterns(right),merged={...a};
  for(const [key,row] of Object.entries(b)){
    const previous=merged[key];
    if(!previous){merged[key]=row;continue}
    const newest=(row.lastAt||0)>=(previous.lastAt||0)?row:previous;
    merged[key]={
      ...previous,...newest,
      count:Math.max(previous.count||0,row.count||0),
      firstAt:Math.min(previous.firstAt||Infinity,row.firstAt||Infinity)===Infinity?null:Math.min(previous.firstAt||Infinity,row.firstAt||Infinity),
      lastAt:Math.max(previous.lastAt||0,row.lastAt||0)||null,
      itemIds:[...new Set([...(previous.itemIds||[]),...(row.itemIds||[])])].slice(-12),
      recoveryEvidence:Math.max(previous.recoveryEvidence||0,row.recoveryEvidence||0)
    };
  }
  return merged;
}

function mergeProgress(left,right,subjectId){
  if(!left)return normalizeProgress(right,subjectId);
  const a=normalizeProgress(left,subjectId),b=normalizeProgress(right,subjectId);
  const newest=(a.lastActivityAt||0)>=(b.lastActivityAt||0)?a:b;
  return normalizeProgress({
    ...newest,
    diagnosticDone:a.diagnosticDone||b.diagnosticDone,
    diagnosticCompletedAt:Math.max(a.diagnosticCompletedAt||0,b.diagnosticCompletedAt||0)||null,
    sessions:mergeUniqueRows(a.sessions,b.sessions),
    completedSessionIds:[...new Set([...(a.completedSessionIds||[]),...(b.completedSessionIds||[])])],
    missionHistory:mergeUniqueRows(a.missionHistory,b.missionHistory),
    interruptedTechnicalSessions:mergeUniqueRows(a.interruptedTechnicalSessions,b.interruptedTechnicalSessions),
    competence:mergeCompetenceRows(a.competence,b.competence),
    domainEvidence:mergeDomainEvidence(a.domainEvidence,b.domainEvidence),
    evidenceExposures:Object.fromEntries([...new Set([...Object.keys(a.evidenceExposures||{}),...Object.keys(b.evidenceExposures||{})])].map(key=>[key,Math.max(a.evidenceExposures?.[key]||0,b.evidenceExposures?.[key]||0)])),
    errorPatterns:mergeErrorPatterns(a.errorPatterns,b.errorPatterns),
    errorMemoryVersion:1,
    lastPosition:(()=>{const archivedIds=new Set([...a.interruptedTechnicalSessions||[],...b.interruptedTechnicalSessions||[]].map(row=>row.sessionId));return [newest.lastPosition,a.lastPosition,b.lastPosition].find(row=>row&&!archivedIds.has(row.sessionId))||null})(),
    lastActivityAt:Math.max(a.lastActivityAt||0,b.lastActivityAt||0)||null
  },subjectId);
}

function normalizeProgress(progress,subjectId){
  const empty=emptySubjectProgress(subjectId);
  const competence=Object.fromEntries(Object.entries(progress?.competence&&typeof progress.competence==="object"?progress.competence:{}).map(([id,row])=>[id,normalizeCompetenceRow(row)]));
  const normalized={...empty,...(progress||{}),subjectId,version:MODEL_VERSION,sessions:Array.isArray(progress?.sessions)?progress.sessions.slice(-MAX_SESSIONS):[],missionHistory:Array.isArray(progress?.missionHistory)?progress.missionHistory.slice(-MAX_SESSIONS):[],competence,errorPatterns:normalizeErrorPatterns(progress?.errorPatterns),errorMemoryVersion:1,lastPosition:progress?.lastPosition||null};
  const domainEvidence=normalizeDomainEvidence(progress?.domainEvidence);
  if(domainEvidence)normalized.domainEvidence=domainEvidence;
  else delete normalized.domainEvidence;
  return normalized;
}

export function migrateSubjectProgress(state){
  const rows=state?.subjectProgress&&typeof state.subjectProgress==="object"?state.subjectProgress:{};
  const normalized={};
  for(const [storedId,progress] of Object.entries(rows)){
    const id=canonicalSubjectId(storedId);
    normalized[id]=mergeProgress(normalized[id],progress,id);
  }
  return {...state,subjectProgress:normalized,subjectProgressModelVersion:MODEL_VERSION};
}

export function subjectProgressFor(state,subjectId){return normalizeProgress(state?.subjectProgress?.[subjectId],subjectId)}

function putProgress(state,subjectId,progress){
  return {...state,subjectProgress:{...(state.subjectProgress||{}),[subjectId]:normalizeProgress(progress,subjectId)},subjectProgressModelVersion:MODEL_VERSION};
}

function compactResult(result){
  if(!result)return null;
  const compact={status:result.status,final:!!result.final,correct:result.correct??null,points:Number.isFinite(result.points)?result.points:null,maxPoints:Number.isFinite(result.maxPoints)?result.maxPoints:null,provisionalPoints:Number.isFinite(result.provisionalPoints)?result.provisionalPoints:null,penalty:Number.isFinite(result.penalty)?result.penalty:0,type1Count:Number.isFinite(result.type1Count)?result.type1Count:0,type2Count:Number.isFinite(result.type2Count)?result.type2Count:0,requiresReview:!!result.requiresReview,gradingMode:result.gradingMode||null,classificationMode:result.classificationMode||null,countsForExamScore:typeof result.countsForExamScore==="boolean"?result.countsForExamScore:null,responseText:result.responseText||""};
  if(result.final)return compact;
  // Resposta escrita sem nota: guarda-se o texto, sem critérios nem pontos.
  if(result.gradingMode==="unscored-written")return compact;
  // Autoavaliação de FQ A: só o nível escolhido em cada critério, para retomar a sessão.
  if(result.gradingMode==="fqa-self-assessment")return {...compact,rubricCompleted:!!result.rubricCompleted,criteria:(result.criteria||[]).map(criterion=>({id:criterion.id,status:criterion.status||"pending"}))};
  if(result.gradingMode==="structured-provisional")return {...compact,steps:Array.isArray(result.steps)?result.steps.map(step=>({id:step.id,status:step.status,points:Number.isFinite(step.points)?step.points:null,maxPoints:Number.isFinite(step.maxPoints)?step.maxPoints:null,errorType:step.errorType||null})):[]};
  return {...compact,rubricId:result.rubricId||null,rubricCompleted:!!result.rubricCompleted,revisionCount:Number.isFinite(result.revisionCount)?result.revisionCount:0,previousResponseText:result.previousResponseText||"",revisionHistory:Array.isArray(result.revisionHistory)?result.revisionHistory.map(row=>({revision:Number.isFinite(row?.revision)?row.revision:0,responseText:String(row?.responseText||""),rubricCompleted:!!row?.rubricCompleted,rubricObservationEvidence:Array.isArray(row?.rubricObservationEvidence)?row.rubricObservationEvidence.map(observation=>({criterionId:observation.criterionId,observationId:observation.observationId,evidence:observation.evidence||"pending",studentEvidence:Array.isArray(observation.studentEvidence)?observation.studentEvidence.slice(0,3):Array.isArray(observation.evidence)?observation.evidence.slice(0,3):[]})):[]})):[],rubricEvidence:(result.criteria||[]).map(criterion=>({criterionId:criterion.id,evidence:criterion.status||"pending"})),rubricObservationEvidence:(result.criteria||[]).flatMap(criterion=>(criterion.observations||[]).map(observation=>({criterionId:criterion.id,observationId:observation.id,evidence:observation.status||"pending",...(observation.value?{value:observation.value}:{}),studentEvidence:Array.isArray(observation.studentEvidence)?observation.studentEvidence.slice(0,3):Array.isArray(observation.evidence)?observation.evidence.slice(0,3):[]})))};}

function recordRubricEvidence(previous,result,completedAt){
  const observations=(result.criteria||[]).flatMap(criterion=>(criterion.observations||[]).map(observation=>({criterionId:criterion.id,observationId:observation.id,status:observation.status||"pending",studentEvidence:Array.isArray(observation.studentEvidence)?observation.studentEvidence.slice(0,3):[]})));
  const nextMap={...(previous.rubricEvidenceByObservation||{})};
  let observed=0;
  let needsReview=0;
  observations.forEach(observation=>{
    if(observation.status==="observed")observed+=1;
    if(["partial","not-observed","unsure"].includes(observation.status))needsReview+=1;
    nextMap[observation.observationId]={criterionId:observation.criterionId,status:observation.status,studentEvidence:observation.studentEvidence,lastSeenAt:completedAt};
  });
  return {observed,needsReview,rubricEvidenceByObservation:nextMap};
}

export function createSubjectSessionId(subjectId,kind,at=Date.now()){
  return `ses-${subjectId}-${kind}-${at}-${Math.random().toString(16).slice(2)}`;
}

// Índice escolhido guardado por uma sessão anterior à regra atual de ordem das opções.
export function restoredSubjectAnswer(saved,item){
  const value=saved?.currentAnswer??null;
  if(saved?.optionOrder===OPTION_ORDER_VERSION||item?.responseType!=="multiple-choice")return value;
  return legacyOptionIndex(item,value);
}

export function beginSubjectSession(state,{subjectId,kind,label,domain=null,items,sessionId=null,startedAt=Date.now()}){
  const progress=subjectProgressFor(state,subjectId);
  // Uma tentativa em curso não pode ser substituída, nem por chamadas diretas ao motor.
  if(progress.lastPosition||(subjectId==="portuguese"&&state.subjectSettings?.portuguese?.miniExamDraft))return state;
  const id=sessionId||createSubjectSessionId(subjectId,kind,startedAt);
  return putProgress(state,subjectId,{...progress,lastPosition:{sessionId:id,kind,label,domain,itemIds:items.map(item=>item.id),current:0,results:[],optionOrder:OPTION_ORDER_VERSION,startedAt,updatedAt:startedAt},lastActivityAt:startedAt});
}

export function advanceSubjectSession(state,subjectId,{sessionId=null,current,results,currentResult=null,currentAnswer=null,updatedAt=Date.now()}){
  const progress=subjectProgressFor(state,subjectId);
  if(!progress.lastPosition||(sessionId&&sessionId!==progress.lastPosition.sessionId))return state;
  return putProgress(state,subjectId,{...progress,lastPosition:{...progress.lastPosition,current,results:results.map(compactResult),currentResult:compactResult(currentResult),currentAnswer,optionOrder:OPTION_ORDER_VERSION,updatedAt},lastActivityAt:updatedAt});
}

// Missão diária congelada: a primeira missão recomendada do dia fica guardada e é
// repetida tal e qual se o aluno a voltar a abrir nesse dia.
export function todaysMissionAssignment(state,subjectId,day){
  const assignment=subjectProgressFor(state,subjectId).dailyMissionAssignment;
  return assignment&&assignment.day===day&&Array.isArray(assignment.itemIds)&&assignment.itemIds.length?assignment:null;
}

export function assignDailyMission(state,subjectId,{day,itemIds,label,domain=null}){
  const progress=subjectProgressFor(state,subjectId);
  if(progress.dailyMissionAssignment?.day===day)return state;
  return putProgress(state,subjectId,{...progress,dailyMissionAssignment:{day,itemIds:[...itemIds],label,domain}});
}

export function evidenceExposureKey(item){
  return String(item?.signature||item?.id||"").replace(/-V\d+$/,"");
}

export function evidenceWeight(previousExposures=0){
  const n=Math.max(0,Number(previousExposures)||0);
  return 1/(2**n);
}

function pruneExposures(exposures,max=800){
  const entries=Object.entries(exposures).filter(([key,value])=>key&&Number.isFinite(value)&&value>0);
  return Object.fromEntries(entries.slice(-max));
}

// `itemById` (opcional) permite reconstruir a evidência por domínio de um progresso anterior
// a essa regra. Sem ele, a evidência por domínio só é atualizada se já existir.
export function recordSubjectSession(state,{subjectId,kind,label,domain=null,items,results,sessionId=null,completedAt=Date.now(),itemById=null}){
  const progress=subjectProgressFor(state,subjectId);
  const completionId=sessionId||progress.lastPosition?.sessionId||null;
  // Sessões arquivadas por erro técnico nunca podem receber recompensa tardia.
  if(completionId&&(progress.interruptedTechnicalSessions||[]).some(row=>row.sessionId===completionId))return state;
  // Não atribuir XP nem evidência a uma conclusão concorrente com uma tentativa pendente.
  if(progress.lastPosition&&completionId!==progress.lastPosition.sessionId)return state;
  if(completionId&&((progress.completedSessionIds||[]).includes(completionId)||progress.sessions.some(row=>row.sessionId===completionId)))return state;
  const competence={...progress.competence};
  const domainEvidence=progress.domainEvidence?{...progress.domainEvidence}:typeof itemById==="function"?rebuildDomainEvidence(state,subjectId,itemById):null;
  let errorPatterns=normalizeErrorPatterns(progress.errorPatterns);
  // Uma Missão principal por disciplina por dia (decisão de 2026-12-13): uma segunda
  // conclusão nesta disciplina conta como treino, também para a evidência académica.
  // A Missão de outra disciplina não interfere.
  const repeatedMissionToday=kind==="mission"&&subjectMissionCompletedToday(state,subjectId,completedAt);
  const recordsAcademicEvidence=kind!=="training"&&!repeatedMissionToday;
  // Regra do produto: a mesma pergunta (ou uma variante quase idêntica) não conta
  // como evidência independente. Cada repetição vale metade da anterior.
  const exposures={...(progress.evidenceExposures||{})};
  items.forEach((item,index)=>{
    const result=results[index];
    if(!result||result.status==="unanswered")return;
    errorPatterns=recordErrorPatternEvidence(errorPatterns,item,result,completedAt);
    if(!recordsAcademicEvidence)return;
    const id=item.competencyId||`${item.domain}:general`;
    const previous=normalizeCompetenceRow(competence[id]);
    if(result.final){
      const key=evidenceExposureKey(item);
      const weight=evidenceWeight(exposures[key]);
      exposures[key]=(exposures[key]||0)+1;
      competence[id]={...previous,domainId:item.domain||previous.domainId,label:item.competencyLabel||previous.label,attempts:previous.attempts+weight,correct:previous.correct+(result.correct?weight:0),deterministicAttempts:previous.deterministicAttempts+weight,points:previous.points+(Number.isFinite(result.points)?result.points:0),maxPoints:previous.maxPoints+(Number.isFinite(result.maxPoints)?result.maxPoints:0),lastAnsweredAt:completedAt};
      if(domainEvidence)addDomainEvidence(domainEvidence,item.domain,weight,!!result.correct,completedAt);
      return;
    }
    if(result.gradingMode==="structured-provisional"){
      const scorable=Number.isFinite(result.provisionalPoints)&&Number(result.maxPoints)>0;
      competence[id]={
        ...previous,
        domainId:item.domain||previous.domainId,
        label:item.competencyLabel||previous.label,
        attempts:previous.attempts+1,
        structuredAttempts:previous.structuredAttempts+1,
        structuredScoredAttempts:previous.structuredScoredAttempts+(scorable?1:0),
        structuredNormalizedEarned:previous.structuredNormalizedEarned+(scorable?Math.max(0,Math.min(1,result.provisionalPoints/result.maxPoints)):0),
        structuredNeedsReview:previous.structuredNeedsReview+(result.requiresReview?1:0),
        structuredType1:previous.structuredType1+(result.type1Count||0),
        structuredType2:previous.structuredType2+(result.type2Count||0),
        lastAnsweredAt:completedAt
      };
      return;
    }
    // Explicação escrita de FQ A sem nota (2026-12-14): conta-se, mas não é evidência.
    // A autoavaliação do aluno também não: é dele, não uma medição da app.
    if(result.gradingMode==="unscored-written"||result.gradingMode==="fqa-self-assessment"){
      competence[id]={...previous,domainId:item.domain||previous.domainId,label:item.competencyLabel||previous.label,writtenAnswers:previous.writtenAnswers+1,lastAnsweredAt:completedAt};
      return;
    }
    const evidence=recordRubricEvidence(previous,result,completedAt);
    competence[id]={
      ...previous,
      domainId:item.domain||previous.domainId,
      label:item.competencyLabel||previous.label,
      attempts:previous.attempts+1,
      pendingRubrics:result.rubricCompleted?previous.pendingRubrics:previous.pendingRubrics+1,
      rubricReviews:previous.rubricReviews+(result.rubricCompleted?1:0),
      rubricNeedsReview:previous.rubricNeedsReview+evidence.needsReview,
      rubricObserved:previous.rubricObserved+evidence.observed,
      rubricEvidenceByObservation:evidence.rubricEvidenceByObservation,
      lastAnsweredAt:completedAt
    };
  });
  // academicEvidence regista se a sessão contou como evidência, para que uma reconstrução
  // futura (rebuildDomainEvidence) siga exatamente a regra em vigor quando ela aconteceu.
  const session={sessionId:completionId,kind,label,domain,itemIds:items.map(item=>item.id),results:results.map(compactResult),completedAt,academicEvidence:recordsAcademicEvidence};
  let completed=putProgress(state,subjectId,{...progress,evidenceExposures:pruneExposures(exposures),completedSessionIds:[...new Set([...(progress.completedSessionIds||[]),...progress.sessions.map(row=>row.sessionId).filter(Boolean),...(completionId?[completionId]:[])])],diagnosticDone:progress.diagnosticDone||kind==="diagnostic",diagnosticCompletedAt:kind==="diagnostic"?completedAt:progress.diagnosticCompletedAt,sessions:[...progress.sessions,session].slice(-MAX_SESSIONS),missionHistory:kind==="mission"?[...progress.missionHistory,session].slice(-MAX_SESSIONS):progress.missionHistory,competence,...(domainEvidence?{domainEvidence}:{}),errorPatterns,errorMemoryVersion:1,lastPosition:null,lastActivityAt:completedAt});
  const activityKind=repeatedMissionToday?"training":kind;
  const answered=results.filter(result=>result&&result.status!=="unanswered").length;
  // A Missão principal dá sempre pelo menos o objetivo diário (decisão de 2026-12-13).
  const xpEarned=activityKind==="mission"?missionEffortXp(answered):subjectSessionXp(activityKind,results,items.length);
  // XP da disciplina, nunca somado ao de outra (decisão de 2026-12-13).
  completed=addSubjectXp(completed,subjectId,xpEarned);
  completed=recordStudyActivity(completed,{kind:activityKind,subjectId,xpEarned,sessionId:completionId,activityId:completionId||undefined,at:completedAt});
  completed=recordCompetitiveActivity(completed,{kind:activityKind,subjectId,total:items.length,answered,focusKey:`${subjectId}:${domain||label||"general"}`,sessionId:completionId,activityId:completionId||undefined,at:completedAt});
  return completed;
}


// Regra anterior a 2026-12-13 (uma Missão principal por dia em toda a app): para cada dia,
// a primeira Missão concluída em qualquer disciplina. Só serve para sessões antigas, que não
// têm academicEvidence; as novas dizem se contaram.
function firstMissionCompletionByDay(state){
  const firsts=new Map();
  const note=(at,sessionId)=>{
    if(!Number.isFinite(at)||at<=0)return;
    const day=localDayKey(at);
    const current=firsts.get(day);
    if(!current||at<current.at)firsts.set(day,{at,sessionId:sessionId||null});
  };
  (state?.missionHistory||[]).forEach(row=>note(Number(row?.at),row?.sessionId));
  Object.values(state?.subjectProgress||{}).forEach(progress=>(progress?.missionHistory||[]).forEach(row=>note(Number(row?.completedAt),row?.sessionId)));
  return firsts;
}

// Reconstrói a evidência por domínio a partir das sessões guardadas (as últimas 100 da
// disciplina), com as regras em vigor quando cada sessão aconteceu. Usada uma vez, para o
// progresso anterior a 2026-12-12; a partir daí a evidência é registada em cada sessão.
export function rebuildDomainEvidence(state,subjectId,itemById){
  const progress=subjectProgressFor(state,subjectId);
  const firstMissions=firstMissionCompletionByDay(state);
  const domainEvidence={};
  const exposures={};
  const sessions=[...progress.sessions].filter(row=>Number.isFinite(row?.completedAt)).sort((a,b)=>a.completedAt-b.completedAt);
  for(const session of sessions){
    if(typeof session.academicEvidence==="boolean"){
      if(!session.academicEvidence)continue;
    }else if(session.kind==="training")continue;
    else if(session.kind==="mission"){
      const first=firstMissions.get(localDayKey(session.completedAt));
      if(first&&(first.at<session.completedAt||(first.at===session.completedAt&&first.sessionId&&session.sessionId&&first.sessionId!==session.sessionId)))continue;
    }
    (session.itemIds||[]).forEach((itemId,index)=>{
      const result=session.results?.[index];
      if(!result||result.status==="unanswered"||!result.final)return;
      const item=itemById(itemId);
      if(!item)return;
      const key=evidenceExposureKey(item);
      const weight=evidenceWeight(exposures[key]);
      exposures[key]=(exposures[key]||0)+1;
      addDomainEvidence(domainEvidence,item.domain,weight,!!result.correct,session.completedAt);
    });
  }
  return domainEvidence;
}

// Evidência por domínio para mostrar: a registada ou, se ainda não existir, a reconstruída.
export function subjectDomainEvidence(state,subjectId,itemById){
  const progress=subjectProgressFor(state,subjectId);
  return progress.domainEvidence||rebuildDomainEvidence(state,subjectId,itemById);
}

/**
 * Desbloqueio estritamente técnico: só quando faltam itens necessários à retoma.
 * Arquiva a tentativa sem pontuar, sem criar uma conclusão nem creditar XP.
 */
export function quarantineUnrecoverableSubjectSession(state,subjectId,availableItemIds,at=Date.now()){
  const progress=subjectProgressFor(state,subjectId);
  const pending=progress.lastPosition;
  if(!pending||!Array.isArray(pending.itemIds)||!pending.itemIds.length)return state;
  const available=new Set(availableItemIds);
  const missing=pending.itemIds.filter(id=>!available.has(id));
  if(!missing.length)return state;
  const archived={
    ...pending,
    status:"interrupted_technical",
    reason:"missing_content",
    missingItemIds:missing,
    archivedAt:at
  };
  return putProgress(state,subjectId,{
    ...progress,
    lastPosition:null,
    interruptedTechnicalSessions:[...(progress.interruptedTechnicalSessions||[]),archived].slice(-MAX_SESSIONS),
    lastActivityAt:at
  });
}

export function resetSubjectProgress(state,subjectId){
  if(subjectProgressFor(state,subjectId).lastPosition)return state;
  const subjectProgress={...(state.subjectProgress||{})};
  delete subjectProgress[subjectId];
  return {...state,subjectProgress,subjectProgressModelVersion:MODEL_VERSION};
}