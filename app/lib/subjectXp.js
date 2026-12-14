import {effortXp} from "./competition.js";
import {DEFAULT_DAILY_GOAL_XP} from "./engagement.js";

// XP por disciplina (decisão do product owner, 2026-12-13): o XP de disciplinas diferentes
// nunca se soma nem se mostra somado. Cada disciplina tem o seu XP acumulado em
// state.xpBySubject. O campo antigo state.xp continua só como contador técnico
// (compatibilidade com cópias guardadas na conta e em dispositivos antigos) e nunca é
// mostrado ao aluno nem aos pais.
export const XP_SUBJECT_IDS=Object.freeze(["math-a","portuguese","physics-chemistry-a"]);
// Os fluxos de Matemática A anteriores à etiqueta de disciplina não indicam subjectId.
export const LEGACY_XP_SUBJECT_ID="math-a";
const MAX_SUBJECT_ID_LENGTH=60;
const MAX_SUBJECTS=12;

function xpCount(value){
  const n=Number(value);
  return Number.isFinite(n)&&n>0?Math.round(n):0;
}

export function normalizeXpBySubject(raw){
  if(!raw||typeof raw!=="object"||Array.isArray(raw))return null;
  return Object.fromEntries(Object.entries(raw)
    .filter(([id])=>typeof id==="string"&&id&&id.length<=MAX_SUBJECT_ID_LENGTH)
    .slice(0,MAX_SUBJECTS)
    .map(([id,value])=>[id,xpCount(value)]));
}

export function subjectXp(state,subjectId){
  return xpCount(state?.xpBySubject?.[subjectId]);
}

// XP da Missão principal do dia (decisão do product owner, 2026-12-13): 25 XP por pergunta
// respondida, e nunca menos do que o objetivo diário. Assim a Missão chega sempre para o
// objetivo; o XP de outras atividades é XP extra. Sem respostas, não há XP.
export function missionEffortXp(answered){
  const n=Math.max(0,Math.floor(Number(answered)||0));
  return n>0?Math.max(DEFAULT_DAILY_GOAL_XP,n*25):0;
}

// XP por esforço de uma sessão de Português ou FQ A, pela regra de cada época: perguntas
// respondidas e sessões concluídas, nunca acertos. Serve também para reconstruir o XP de
// sessões antigas, que não tinham o mínimo da Missão.
export function subjectSessionXp(kind,results=[],total=results.length){
  const answered=(Array.isArray(results)?results:[]).filter(result=>result&&result.status!=="unanswered").length;
  if(kind==="mission")return answered*25;
  return effortXp(kind,{total,answered});
}

function progressSessionsXp(progress){
  return (progress?.sessions||[]).reduce((sum,session)=>{
    // Uma segunda Missão no mesmo dia e disciplina contou como treino.
    const kind=session?.kind==="mission"&&session?.academicEvidence===false?"training":session?.kind;
    const results=Array.isArray(session?.results)?session.results:[];
    const total=Array.isArray(session?.itemIds)?session.itemIds.length:results.length;
    return sum+subjectSessionXp(kind,results,total);
  },0);
}

function hasMathActivity(state){
  return !!(state?.diagnosticDone
    ||(state?.missionHistory||[]).length
    ||(state?.examHistory||[]).length
    ||state?.lastFullExam
    ||(state?.freeTrainingSignals||[]).length
    ||Object.values(state?.scores||{}).some(score=>(score?.evidence||[]).length>0));
}

// Estados anteriores a esta regra só têm o total. Português e FQ A recuperam o XP pelas
// sessões guardadas; Matemática A fica com o resto, se houver estudo de Matemática.
// Limite conhecido: cada disciplina guarda as últimas 100 sessões; XP mais antigo do que
// isso cai em Matemática A (se houver estudo de Matemática) ou perde-se.
export function deriveLegacyXpBySubject(state){
  const total=xpCount(state?.xp);
  const out={};
  let remaining=total;
  for(const id of XP_SUBJECT_IDS){
    if(id===LEGACY_XP_SUBJECT_ID)continue;
    const progress=state?.subjectProgress?.[id];
    if(!progress)continue;
    const xp=Math.min(remaining,xpCount(progressSessionsXp(progress)));
    if(xp>0||(progress.sessions||[]).length)out[id]=xp;
    remaining-=xp;
  }
  if(remaining>0&&hasMathActivity(state))out[LEGACY_XP_SUBJECT_ID]=remaining;
  return out;
}

// Um objeto vazio com XP antigo (p. ex. um estado por defeito junto a dados guardados)
// também é migrado: a derivação é determinística, por isso repeti-la não muda nada.
export function migrateSubjectXp(state){
  if(!state)return state;
  const current=normalizeXpBySubject(state.xpBySubject);
  const empty=!current||(!Object.keys(current).length&&xpCount(state.xp)>0);
  return {...state,xpBySubject:empty?deriveLegacyXpBySubject(state):current};
}

export function addSubjectXp(state,subjectId,amount){
  const base=migrateSubjectXp(state||{});
  const bySubject=normalizeXpBySubject(base.xpBySubject)||{};
  const id=typeof subjectId==="string"&&subjectId?subjectId:LEGACY_XP_SUBJECT_ID;
  const xp=xpCount(amount);
  return {
    ...base,
    xp:xpCount(base.xp)+xp,
    xpBySubject:{...bySubject,[id]:(bySubject[id]||0)+xp}
  };
}

// Junta duas cópias do progresso: cada disciplina fica com o maior valor. Nunca soma.
export function mergeXpBySubject(local,remote){
  const l=normalizeXpBySubject(local),r=normalizeXpBySubject(remote);
  if(!l&&!r)return undefined;
  const ids=new Set([...Object.keys(l||{}),...Object.keys(r||{})]);
  return Object.fromEntries([...ids].slice(0,MAX_SUBJECTS).map(id=>[id,Math.max(l?.[id]||0,r?.[id]||0)]));
}
