// Registo dos Exames Completos de Matemática A (todos com a mesma estrutura da prova 635).
// Os ids têm de coincidir com MATH_FULL_EXAM_IDS (lib/mathFullExamDraft.js), que fica
// separado para não carregar o banco de perguntas só para detetar um rascunho.
import {MATH_FULL_EXAM_BLUEPRINT} from "./mathFullExamModel1.js";
import {MATH_FULL_EXAM_2_BLUEPRINT} from "./mathFullExamModel2.js";

export const MATH_FULL_EXAM_BLUEPRINTS=Object.freeze([MATH_FULL_EXAM_BLUEPRINT,MATH_FULL_EXAM_2_BLUEPRINT]);

export function mathFullExamBlueprint(examId){
  return MATH_FULL_EXAM_BLUEPRINTS.find(blueprint=>blueprint.id===examId)||null;
}
