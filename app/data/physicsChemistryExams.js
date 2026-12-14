// Registo dos Exames Completos de Física e Química A (mesma estrutura da prova 715).
// examId é a chave do rascunho neste dispositivo; route é o ecrã da app. Os pares
// examId/route têm de coincidir com pendingPhysicsChemistryAssessment (lib/physicsChemistryFullExamDraft.js).
import {PHYSICS_CHEMISTRY_A_FULL_EXAM_BLUEPRINT} from "./physicsChemistryExamBlueprint.js";
import {PHYSICS_CHEMISTRY_A_FULL_EXAM_2_BLUEPRINT} from "./physicsChemistryExamModel2.js";
import {physicsChemistryItemById} from "./physicsChemistryFoundation.js";

export const PHYSICS_CHEMISTRY_A_FULL_EXAMS=Object.freeze([
  {examId:"fqa-full-715",route:"physicsChemistryExam",title:"Exame Completo · 715 · Modelo 1",blueprint:PHYSICS_CHEMISTRY_A_FULL_EXAM_BLUEPRINT},
  {examId:"fqa-full-715-2",route:"physicsChemistryExam2",title:"Exame Completo · 715 · Modelo 2",blueprint:PHYSICS_CHEMISTRY_A_FULL_EXAM_2_BLUEPRINT}
]);

export function physicsChemistryFullExamByExamId(examId){
  return PHYSICS_CHEMISTRY_A_FULL_EXAMS.find(row=>row.examId===examId)||null;
}

let fullExamItems=null;
// Qualquer pergunta que pode ficar guardada numa sessão de FQ A: o banco e os itens
// próprios dos Exames Completos. Usado para reconstruir a evidência por domínio.
export function physicsChemistrySessionItemById(id){
  const bankItem=physicsChemistryItemById(id);
  if(bankItem)return bankItem;
  fullExamItems??=new Map(PHYSICS_CHEMISTRY_A_FULL_EXAMS.flatMap(exam=>[...(exam.blueprint.mandatoryItems||[]),...(exam.blueprint.optionalItems||[])]).map(item=>[item.id,item]));
  return fullExamItems.get(id)||null;
}
