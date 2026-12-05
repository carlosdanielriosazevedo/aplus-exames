// Tentativa de FQ A a meio neste dispositivo, incluindo os Exames Completos acrescentados
// depois do Modelo 1. physicsChemistryExamDraft.js fica intocado: a auditoria de
// recuperação (scripts/release-recovery-compatibility.mjs) fixa essa implementação.
import {pendingPhysicsChemistryExam} from "./physicsChemistryExamDraft.js";

const PREFIX="applus:fqa-exam-draft:v1:";
export const PHYSICS_CHEMISTRY_A_EXTRA_FULL_EXAM_ROUTES=Object.freeze([["fqa-full-715-2","physicsChemistryExam2"]]);

export function pendingPhysicsChemistryAssessment(){
  const base=pendingPhysicsChemistryExam();
  if(base)return base;
  if(typeof window==="undefined")return null;
  for(const [examId,route] of PHYSICS_CHEMISTRY_A_EXTRA_FULL_EXAM_ROUTES){
    try{if(window.localStorage.getItem(PREFIX+examId))return {examId,route}}catch{return {error:true}}
  }
  return null;
}
