// Registo dos Exames Completos de Física e Química A (mesma estrutura da prova 715).
// examId é a chave do rascunho neste dispositivo; route é o ecrã da app. Os pares
// examId/route têm de coincidir com pendingPhysicsChemistryAssessment (lib/physicsChemistryFullExamDraft.js).
import {PHYSICS_CHEMISTRY_A_FULL_EXAM_BLUEPRINT} from "./physicsChemistryExamBlueprint.js";
import {PHYSICS_CHEMISTRY_A_FULL_EXAM_2_BLUEPRINT} from "./physicsChemistryExamModel2.js";

export const PHYSICS_CHEMISTRY_A_FULL_EXAMS=Object.freeze([
  {examId:"fqa-full-715",route:"physicsChemistryExam",title:"Exame Completo · 715 · Modelo 1",blueprint:PHYSICS_CHEMISTRY_A_FULL_EXAM_BLUEPRINT},
  {examId:"fqa-full-715-2",route:"physicsChemistryExam2",title:"Exame Completo · 715 · Modelo 2",blueprint:PHYSICS_CHEMISTRY_A_FULL_EXAM_2_BLUEPRINT}
]);

export function physicsChemistryFullExamByExamId(examId){
  return PHYSICS_CHEMISTRY_A_FULL_EXAMS.find(row=>row.examId===examId)||null;
}
