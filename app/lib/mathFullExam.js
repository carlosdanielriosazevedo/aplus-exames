// Correção e registo do Exame Completo de Matemática A.
// A correção é determinística (etapas e escolha múltipla); a evidência entra no
// Domínio como prova ("exam"), tal como num Mini-exame. Etapas parciais não contam
// como evidência de erro total.
import {applyEvidence} from "./engine.js";
import {gradeResponse,isResponseAnswered} from "./constructedResponse.js";
import {effortXp} from "./competition.js";
import {MATH_FULL_EXAM_BLUEPRINT,mathFullExamItemPoints,mathFullExamScore} from "../data/mathFullExamModel1.js";

export function mathFullExamRows(blueprint=MATH_FULL_EXAM_BLUEPRINT){
  return [...blueprint.mandatoryItems,...blueprint.optionalItems];
}

export function gradeMathFullExam(rows,answers={},optionalCounted=4){
  const graded=rows.map(item=>{
    const grade=gradeResponse(item,answers[item.id]);
    return {item,grade,points:mathFullExamItemPoints(item,grade)};
  });
  return {graded,score:mathFullExamScore(graded,optionalCounted)};
}

export function applyMathFullExam(state,{blueprint=MATH_FULL_EXAM_BLUEPRINT,rows,answers={},startedAt,finishedAt=Date.now(),sessionId}){
  const {graded,score}=gradeMathFullExam(rows,answers,blueprint.optionalCounted);
  const scores={...(state.scores||{})};
  const before={};
  for(const {item,grade} of graded){
    if(!scores[item.themeId])continue;
    if(!before[item.themeId]){const v=scores[item.themeId];before[item.themeId]={domain:v.domain,conf:v.conf,evidenceCount:(v.evidence||[]).length}}
    if(grade.reviewRequired||grade.status==="partial")continue;
    const answered=grade.status!=="unanswered";
    scores[item.themeId]=applyEvidence(scores[item.themeId],item,grade.correct,"exam",answered?1:.65,{at:finishedAt,sessionId});
  }
  const answeredCount=rows.filter(item=>isResponseAnswered(item,answers[item.id])).length;
  const changes=Object.keys(before).map(themeId=>({themeId,before:before[themeId],after:{domain:scores[themeId].domain,conf:scores[themeId].conf,evidenceCount:scores[themeId].evidence.length}}));
  const result={
    id:"full-"+finishedAt,
    completionId:sessionId||null,
    type:"full",
    examId:blueprint.id,
    label:blueprint.label,
    at:finishedAt,
    elapsedSeconds:Math.max(1,Math.round((finishedAt-(startedAt||finishedAt))/1000)),
    questionIds:rows.map(item=>item.id),
    answers,
    itemPoints:graded.map(row=>({questionId:row.item.id,points:row.points,examPoints:row.item.examPoints,status:row.grade.status})),
    earnedPoints:score.total,
    maxPoints:blueprint.totalPoints||200,
    mandatoryScore:score.mandatoryScore,
    optionalScore:score.optionalScore,
    countedOptionalIds:score.countedOptionalIds,
    score20:Math.round(score.total)/10,
    answeredCount,
    total:rows.length,
    correctCount:graded.filter(row=>row.grade.correct).length,
    pendingPoints:0,
    reviewRequired:false,
    changes
  };
  return {
    ...state,
    scores,
    xp:(state.xp||0)+effortXp("full_exam",{total:rows.length,answered:answeredCount}),
    lastFullExam:result,
    examHistory:[...(state.examHistory||[]),result]
  };
}
