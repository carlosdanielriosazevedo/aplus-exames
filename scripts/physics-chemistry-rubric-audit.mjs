import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {PHYSICS_CHEMISTRY_A_CONSTRUCTED_ITEMS} from "../app/data/physicsChemistryConstructed.js";
import {gradePhysicsChemistryResponse,gradePhysicsChemistryStudentResponse} from "../app/lib/physicsChemistryEngine.js";

const openItems=PHYSICS_CHEMISTRY_A_CONSTRUCTED_ITEMS.filter(item=>item.responseType==="restricted-response");
assert.equal(openItems.length,7,"A tranche de fundação deve continuar a cobrir sete respostas científicas abertas.");
for(const item of openItems){
  assert.ok(Array.isArray(item.criteria)&&item.criteria.length>=2,item.id+": deve manter pelo menos dois critérios científicos observáveis.");
  const result=gradePhysicsChemistryResponse(item,item.referenceAnswer||item.explanation||item.criteria.join(" "));
  assert.equal(result.final,false,item.id+": uma resposta aberta não pode ser apresentada como classificação final determinística.");
  assert.ok(Number.isFinite(result.provisionalPoints),item.id+": o corretor deve produzir pontuação provisória automática.");
  assert.ok(Array.isArray(result.criteria)&&result.criteria.length>=2,item.id+": o resultado deve explicar a avaliação critério a critério.");
  assert.ok(Number.isFinite(result.autoAssessmentConfidence),item.id+": a correção automática deve expor confiança.");
}

const subject=readFileSync(new URL("../app/components/PhysicsChemistrySubject.js",import.meta.url),"utf8");
const mini=readFileSync(new URL("../app/components/PhysicsChemistryMiniExam.js",import.meta.url),"utf8");
const full=readFileSync(new URL("../app/components/PhysicsChemistryExam.js",import.meta.url),"utf8");
const progress=readFileSync(new URL("../app/lib/subjectProgress.js",import.meta.url),"utf8");

// O corretor acima continua a ser medido (e, com consentimento, registado no dispositivo),
// mas desde 2026-12-14 o aluno não vê a nota das explicações escritas.
// Decisões do product owner (2026-12-14): as explicações escritas de FQ A não têm nota; o
// aluno avalia cada critério da grelha (autoavaliação), fora de toda a evidência.
const engine=readFileSync(new URL("../app/lib/physicsChemistryEngine.js",import.meta.url),"utf8");
const rubric=readFileSync(new URL("../app/lib/physicsChemistryRubric.js",import.meta.url),"utf8");
assert.match(rubric,/export const PHYSICS_CHEMISTRY_WRITTEN_AUTOMATIC_GRADING=false;/u,"a correção automática das explicações escritas tem de continuar desligada");
assert.match(engine,/export function gradePhysicsChemistryStudentResponse/u,"o aluno recebe a versão sem nota");
const sample=openItems[0];
const studentResult=gradePhysicsChemistryStudentResponse(sample,sample.criteria.join(" "));
assert.equal(studentResult.gradingMode,"fqa-self-assessment",sample.id+": o aluno não recebe nota numa explicação escrita; avalia a grelha");
assert.equal(studentResult.provisionalPoints,null,sample.id+": sem pontos provisórios");
assert.equal(studentResult.points,null,sample.id+": sem pontos");
assert.equal(studentResult.countsForExamScore,false,sample.id+": fora da nota dos exames");
assert.equal(studentResult.feedbackSummary,undefined,sample.id+": sem feedback automático");
assert.ok(studentResult.criteria.length>0&&studentResult.criteria.every(criterion=>criterion.status==="pending"),sample.id+": a app não marca critérios; ficam todos por avaliar pelo aluno");
// A autoavaliação é do aluno: conta-se como resposta escrita, nunca como evidência, e não
// alimenta a memória de erros.
assert.match(progress,/result\.gradingMode==="unscored-written"\|\|result\.gradingMode==="fqa-self-assessment"\)\{\n\s*competence\[id\]=\{\.\.\.previous,domainId:item\.domain\|\|previous\.domainId,label:item\.competencyLabel\|\|previous\.label,writtenAnswers:previous\.writtenAnswers\+1,lastAnsweredAt:completedAt\};\n\s*return;/u,"a autoavaliação de FQ A só aumenta a contagem de respostas escritas");
const errorMemory=readFileSync(new URL("../app/lib/recurringErrorMemory.js",import.meta.url),"utf8");
assert.match(errorMemory,/\["self-assessment-rubric","fqa-self-assessment"\]\.includes\(result\.gradingMode\)/u,"os níveis da autoavaliação não entram na memória de erros");
assert.equal(gradePhysicsChemistryStudentResponse(sample,"porque sim").status,"unanswered",sample.id+": menos de 8 palavras não conta como resposta");
for(const [label,source] of [["Treino/Missão",subject],["Mini-exame",mini],["Exame Completo",full]]){
  assert.match(source,/gradePhysicsChemistryStudentResponse/u,label+": deve usar o motor de FQ A do lado do aluno.");
  assert.match(source,/PhysicsChemistryWrittenReview/u,label+": deve mostrar a grelha das explicações escritas.");
  assert.doesNotMatch(source,/autoAssessmentConfidence|feedbackSummary|result\.criteria/u,label+": não pode mostrar nota, confiança nem critérios marcados automaticamente.");
  assert.doesNotMatch(source,/PhysicsChemistryRubricReview/u,label+": não deve pedir ao aluno a antiga grelha manual de autoavaliação.");
}
assert.match(progress,/requiresReview/u,"o progresso deve preservar sinalização de resultados que exigem revisão/confiança reduzida.");

console.log("✓ FQ A explicações escritas: corretor medido em separado · aluno sem nota · autoavaliação por critério fora da evidência · mínimo de 8 palavras");
