// Correção e registo do Exame Completo de Matemática A.
// A correção é determinística (etapas e escolha múltipla); a evidência entra no
// Domínio como prova ("exam"), tal como num Mini-exame. Etapas parciais não contam
// como evidência de erro total.
import {applyEvidence} from "./engine.js";
import {gradeResponse,isResponseAnswered} from "./constructedResponse.js";
import {effortXp} from "./competition.js";
import {addSubjectXp} from "./subjectXp.js";
import {MATH_FULL_EXAM_BLUEPRINT,MATH_OPTIONAL_THEME_IDS,mathFullExamItemPoints,mathFullExamScore} from "../data/mathFullExamModel1.js";

// Informação-Prova 635 de 2027: um dos itens obrigatórios tem três versões, uma por
// tema opcional, e o aluno responde só à do tema que estudou. As linhas do exame levam
// apenas essa versão; sem tema escolhido, leva a primeira, que fica escondida e por
// responder até o aluno escolher.
export function mathFullExamThemeItem(blueprint=MATH_FULL_EXAM_BLUEPRINT,theme=null){
  return (blueprint.optionalThemeItems||[]).find(item=>item.optionalTheme===theme)||null;
}

export function mathFullExamRows(blueprint=MATH_FULL_EXAM_BLUEPRINT,theme=null){
  const group=blueprint.optionalThemeItems||[];
  const themeItem=mathFullExamThemeItem(blueprint,theme)||group[0];
  return [...blueprint.mandatoryItems,...(themeItem?[themeItem]:[]),...blueprint.optionalItems];
}

// Ids estáveis para o rascunho: incluem as três versões, para que mudar de tema não
// invalide a tentativa guardada.
export function mathFullExamDraftItemIds(blueprint=MATH_FULL_EXAM_BLUEPRINT){
  return [...blueprint.mandatoryItems,...(blueprint.optionalThemeItems||[]),...blueprint.optionalItems].map(item=>item.id);
}

export function isMathOptionalTheme(theme){return MATH_OPTIONAL_THEME_IDS.includes(theme)}

// Tema sugerido a partir do perfil, só quando o aluno indicou exatamente um tema opcional.
// Com nenhum ou vários, a escolha fica para o aluno, no próprio item.
export function mathFullExamDefaultTheme(profile){
  const themes=[...new Set((profile?.optionalTopics||[]).filter(isMathOptionalTheme))];
  return themes.length===1?themes[0]:null;
}

export function gradeMathFullExam(rows,answers={},optionalCounted=4){
  const graded=rows.map(item=>{
    const grade=gradeResponse(item,answers[item.id]);
    return {item,grade,points:mathFullExamItemPoints(item,grade)};
  });
  return {graded,score:mathFullExamScore(graded,optionalCounted)};
}

export function applyMathFullExam(state,{blueprint=MATH_FULL_EXAM_BLUEPRINT,rows,answers={},startedAt,finishedAt=Date.now(),sessionId,optionalTheme=null}){
  const {graded,score}=gradeMathFullExam(rows,answers,blueprint.optionalCounted);
  const scores={...(state.scores||{})};
  const before={};
  const themeChosen=isMathOptionalTheme(optionalTheme);
  for(const {item,grade} of graded){
    if(!scores[item.themeId])continue;
    // Sem tema escolhido, o item do tema opcional não foi visto: não é evidência de nada.
    if(item.optionalThemeGroup&&(!themeChosen||item.optionalTheme!==optionalTheme))continue;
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
    optionalTheme:themeChosen?optionalTheme:null,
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
    ...addSubjectXp(state,"math-a",effortXp("full_exam",{total:rows.length,answered:answeredCount})),
    scores,
    lastFullExam:result,
    examHistory:[...(state.examHistory||[]),result]
  };
}
