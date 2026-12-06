// Rascunho do Exame Completo de Matemática A (só neste dispositivo).
// O tempo gasto fica guardado: sair pausa o relógio e retomar continua de onde parou
// (nunca reinicia). O início da tentativa é preservado.
import {OPTION_ORDER_VERSION} from "./optionOrder.js";

export const MATH_FULL_EXAM_DRAFT_PREFIX="applus:math-full-exam-draft:v1:";
// Um id por modelo (Modelo 1, Modelo 2, …), igual ao de data/mathFullExams.js.
export const MATH_FULL_EXAM_IDS=Object.freeze(["mat-635-sim-1","mat-635-sim-2"]);

function storage(){
  if(typeof window==="undefined")return null;
  try{return window.localStorage}catch{return null}
}

export function loadMathFullExamDraft(examId,itemIds=[]){
  const store=storage();
  if(!store)return null;
  try{
    const raw=store.getItem(MATH_FULL_EXAM_DRAFT_PREFIX+examId);
    if(!raw)return null;
    const draft=JSON.parse(raw);
    if(draft?.version!==1||draft?.examId!==examId)return null;
    if(JSON.stringify(draft.itemIds)!==JSON.stringify(itemIds))return null;
    if(draft.optionOrderVersion!==OPTION_ORDER_VERSION)return null;
    return draft;
  }catch{return null}
}

// themeChoice: tema opcional escolhido no item com três versões (null enquanto não escolhe).
export function saveMathFullExamDraft(examId,{itemIds,index=0,answers={},startedAt,elapsedSeconds=0,markedForReview=[],themeChoice=null}){
  const store=storage();
  if(!store)return false;
  const existing=loadMathFullExamDraft(examId,itemIds);
  const payload={
    version:1,examId,itemIds,index,answers,
    startedAt:Number.isFinite(existing?.startedAt)?existing.startedAt:startedAt,
    elapsedSeconds:Math.max(0,Math.floor(Number(elapsedSeconds)||0),Number(existing?.elapsedSeconds)||0),
    markedForReview:Array.from(new Set(markedForReview)).filter(id=>itemIds.includes(id)),
    themeChoice:typeof themeChoice==="string"&&themeChoice?themeChoice:null,
    optionOrderVersion:OPTION_ORDER_VERSION,
    updatedAt:Date.now()
  };
  try{store.setItem(MATH_FULL_EXAM_DRAFT_PREFIX+examId,JSON.stringify(payload));return true}catch{return false}
}

export function clearMathFullExamDraft(examId){
  try{storage()?.removeItem(MATH_FULL_EXAM_DRAFT_PREFIX+examId)}catch{}
}

export function hasMathFullExamDraft(examId){
  try{return !!storage()?.getItem(MATH_FULL_EXAM_DRAFT_PREFIX+examId)}catch{return false}
}

// Primeiro Exame Completo de Matemática A com tentativa guardada neste dispositivo.
export function pendingMathFullExamId(){
  return MATH_FULL_EXAM_IDS.find(hasMathFullExamDraft)||null;
}
