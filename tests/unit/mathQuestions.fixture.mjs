// Todas as perguntas de Matemática A resolvidas por etapas: as do banco e as dos dois modelos de exame.
import {CONSTRUCTED_RESPONSE_BANK,gradeResponse} from "../../app/lib/constructedResponse.js";
import {MATH_FULL_EXAM_BLUEPRINTS} from "../../app/data/mathFullExams.js";

const found=[];
(function walk(node){if(!node||typeof node!=="object")return;if(Array.isArray(node.response?.steps)&&node.id)found.push(node);else Object.values(node).forEach(walk)})(MATH_FULL_EXAM_BLUEPRINTS);
export const STEP_QUESTIONS=[...new Map([...CONSTRUCTED_RESPONSE_BANK,...found].filter(question=>question.response?.steps).map(question=>[question.id,question])).values()];
export const questionWith=id=>STEP_QUESTIONS.find(question=>question.id===id);
export const stepWith=(id,step)=>questionWith(id)?.response.steps.find(row=>row.id===step);
// Só uma caixa preenchida, como quem responde a essa etapa e mais nada.
export function gradeOnly(id,step,text){
  const grade=gradeResponse(questionWith(id),{steps:{[step]:text}});
  return {...grade.stepResults.find(row=>row.stepId===step),globalPenalty:grade.globalPenalty||0};
}
