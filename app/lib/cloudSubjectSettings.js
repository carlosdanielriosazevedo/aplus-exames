// Configuração por disciplina que viaja com a conta (auditoria de lançamento,
// 2026-12-01). Antes, `subjectSettings` e `onboardingSharedProfileDone` ficavam só
// no dispositivo: noutro dispositivo, depois de entrar, perdiam-se a matéria dada
// de Português/FQ A, os objetivos por disciplina e a marca de configuração feita,
// e a app podia voltar ao ecrã de boas-vindas.
//
// Só sobem os campos de CONFIGURAÇÃO (lista fechada). Rascunhos de provas em curso
// (ex.: subjectSettings.portuguese.miniExamDraft), a prova selecionada e a ordem das
// opções nunca saem do dispositivo: uma avaliação a meio continua a não ser
// sincronizada, e ao juntar com o progresso da conta esses campos locais mantêm-se.
export const CLOUD_SUBJECT_SETTING_KEYS=Object.freeze([
  "profileConfigured","curriculumConfigured","recentGrade","examTiming","goal","taughtUnitIds","taughtDomains"
]);
export const CLOUD_SUBJECT_SETTINGS_LIMITS=Object.freeze({subjects:24,subjectId:60,examTiming:40,unitIds:400,unitId:120,domains:40,domain:60});

const POISON=new Set(["__proto__","prototype","constructor"]);
const plain=value=>!!value&&typeof value==="object"&&!Array.isArray(value);
const L=CLOUD_SUBJECT_SETTINGS_LIMITS;

function cleanIds(list,maxItems,maxLength){
  if(!Array.isArray(list))return undefined;
  return [...new Set(list.filter(id=>typeof id==="string"&&id&&id.length<=maxLength))].slice(0,maxItems);
}

function cleanRow(row){
  if(!plain(row))return null;
  const out={};
  if(typeof row.profileConfigured==="boolean")out.profileConfigured=row.profileConfigured;
  if(typeof row.curriculumConfigured==="boolean")out.curriculumConfigured=row.curriculumConfigured;
  if(row.recentGrade!==undefined&&row.recentGrade!==""){
    const grade=row.recentGrade===null?null:Number(row.recentGrade);
    if(grade===null||(Number.isFinite(grade)&&grade>=0&&grade<=20))out.recentGrade=grade;
  }
  if(typeof row.examTiming==="string"&&row.examTiming&&row.examTiming.length<=L.examTiming)out.examTiming=row.examTiming;
  if(Number.isFinite(row.goal)&&row.goal>=0&&row.goal<=20)out.goal=row.goal;
  const units=cleanIds(row.taughtUnitIds,L.unitIds,L.unitId);
  if(units)out.taughtUnitIds=units;
  const domains=cleanIds(row.taughtDomains,L.domains,L.domain);
  if(domains)out.taughtDomains=domains;
  return Object.keys(out).length?out:null;
}

// Versão para a cloud: só disciplinas com configuração, só os campos da lista.
export function subjectSettingsForCloud(settings){
  if(!plain(settings))return {};
  const out={};
  for(const [id,row] of Object.entries(settings)){
    if(Object.keys(out).length>=L.subjects)break;
    if(!id||id.length>L.subjectId||POISON.has(id))continue;
    const clean=cleanRow(row);
    if(clean)out[id]=clean;
  }
  return out;
}

// Junta a configuração local com a da conta, disciplina a disciplina.
// prefer:"remote" → ao aplicar o progresso da conta (a conta manda nos campos
// sincronizados); prefer:"local" → ao juntar alterações dos dois lados (como o
// perfil escolar, o deste dispositivo prevalece). Em ambos os casos:
// - os campos que só existem neste dispositivo (rascunhos, prova selecionada) ficam;
// - uma disciplina configurada num lado fica configurada.
export function mergeSubjectSettings(local,remote,{prefer="remote"}={}){
  const localAll=plain(local)?local:{};
  const localClean=subjectSettingsForCloud(localAll);
  const remoteClean=subjectSettingsForCloud(remote);
  const ids=[...new Set([...Object.keys(localAll),...Object.keys(remoteClean)])].filter(id=>!POISON.has(id));
  const out={};
  for(const id of ids){
    const raw=plain(localAll[id])?localAll[id]:{};
    const l=localClean[id]||{},r=remoteClean[id]||{};
    const synced=prefer==="local"?{...r,...l}:{...l,...r};
    for(const key of ["profileConfigured","curriculumConfigured"]){
      if(l[key]===true||r[key]===true)synced[key]=true;
    }
    out[id]={...raw,...synced};
  }
  return out;
}

// O ano escolar (perfil comum a todas as disciplinas) já foi indicado num dos lados:
// fica indicado. Sem informação em nenhum lado, o campo não é criado.
export function mergeSharedProfileDone(local,remote){
  const l=typeof local?.onboardingSharedProfileDone==="boolean"?local.onboardingSharedProfileDone:undefined;
  const r=typeof remote?.onboardingSharedProfileDone==="boolean"?remote.onboardingSharedProfileDone:undefined;
  if(l===undefined&&r===undefined)return {};
  return {onboardingSharedProfileDone:l===true||r===true};
}
