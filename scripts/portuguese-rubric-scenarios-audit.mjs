import assert from "node:assert/strict";
import {readFileSync,readdirSync} from "node:fs";
import {applyPortugueseRubricObservations} from "../app/data/portugueseRubrics.js";
import {withPortugueseAnswerTopics} from "../app/data/portugueseAnswerTopics.js";
import {gridEntry,portugueseExamChecks} from "../app/lib/portugueseExamGrid.js";
import {advanceSubjectSession,beginSubjectSession,subjectProgressFor} from "../app/lib/subjectProgress.js";
import {
  assessPortugueseGridCheck,assessPortugueseRubricObservation,gradePortugueseResponse,gradePortugueseStudentResponse,portugueseRubricGuidance,portugueseObservationAction,
  restorePortugueseRubricEvidence,rubricObservationEvidenceSnapshot
} from "../app/lib/portugueseEngine.js";

const directory=new URL("../content/vnext/portuguese/foundation/",import.meta.url);
const sourceItems=readdirSync(directory)
  .filter(file=>/^portuguese-639-(pilot|wave\d+)\.json$/.test(file))
  .flatMap(file=>JSON.parse(readFileSync(new URL(file,directory),"utf8")).items);
const items=withPortugueseAnswerTopics(applyPortugueseRubricObservations(sourceItems))
  .filter(item=>["restricted-response","extended-writing"].includes(item.responseType));

function assessScenario(item,evidenceFor){
  let result=gradePortugueseResponse(item,item.referenceAnswer);
  for(const criterion of result.criteria){
    for(const observation of criterion.observations){
      result=assessPortugueseRubricObservation(result,criterion.id,observation.id,evidenceFor(criterion,observation));
    }
  }
  return result;
}

for(const item of items){
  const submitted=gradePortugueseResponse(item,item.referenceAnswer);
  assert.equal(submitted.final,false,`${item.id}: nem a resposta-modelo pode ser classificada automaticamente`);
  assert.equal(submitted.points,null,`${item.id}: a grelha assistida não pode produzir pontos`);
  assert.ok(submitted.criteria.flatMap(criterion=>criterion.observations).length>=submitted.criteria.length,`${item.id}: faltam observações testáveis`);
  assert.equal(submitted.responseText,item.referenceAnswer,`${item.id}: a resposta submetida não ficou disponível para feedback/evidência`);

  const strong=assessScenario(item,()=>"observed");
  assert.equal(strong.rubricCompleted,true,`${item.id}: cenário forte não concluiu a grelha`);
  assert.ok(strong.criteria.every(criterion=>criterion.status==="observed"),`${item.id}: cenário forte não consolidou todos os critérios`);
  assert.equal(portugueseRubricGuidance(strong).needsReview.length,0);

  let observationIndex=0;
  const partial=assessScenario(item,()=>observationIndex++%2===0?"observed":"not-observed");
  assert.equal(partial.rubricCompleted,true,`${item.id}: cenário parcial não concluiu a grelha`);
  assert.ok(partial.criteria.some(criterion=>criterion.status!=="observed"),`${item.id}: cenário parcial foi confundido com resposta forte`);
  assert.ok(portugueseRubricGuidance(partial).needsReview.length>0,`${item.id}: cenário parcial não gerou orientação de revisão`);
  assert.match(portugueseObservationAction({status:"partial"}).action,/Reescreve|desenvolve/i,`${item.id}: falta feedback acionável para observação parcial`);

  const missing=assessScenario(item,()=>"not-observed");
  assert.ok(missing.criteria.every(criterion=>criterion.status==="not-observed"),`${item.id}: ausência total não foi reconhecida`);
  assert.match(portugueseRubricGuidance(missing).nextAction,/Acrescenta/,`${item.id}: ausência total não gerou ação concreta`);
  assert.match(portugueseObservationAction({status:"not-observed"}).action,/acrescenta/i,`${item.id}: falta feedback acionável para observação ausente`);

  const uncertain=assessScenario(item,()=>"unsure");
  assert.ok(uncertain.criteria.every(criterion=>criterion.status==="unsure"),`${item.id}: dúvida não foi preservada`);
  assert.match(portugueseRubricGuidance(uncertain).nextAction,/referência/,`${item.id}: dúvida não remeteu para comparação`);

  // A sessão guarda a grelha do exame, a que o aluno preenche (2027-01-01), com o nível e os erros escolhidos.
  const choice={topic:{status:"partial"},linking:{status:"met"},level:{level:2},errors:{a:1,b:1}};
  let assessed=gradePortugueseStudentResponse(item,item.referenceAnswer);
  for(const check of portugueseExamChecks(item))assessed=assessPortugueseGridCheck(assessed,check,gridEntry(item,check,choice[check.kind]));
  assert.equal(assessed.rubricCompleted,true,`${item.id}: a grelha do exame não ficou concluída`);
  let progressState=beginSubjectSession({}, {subjectId:"portuguese",kind:"mission",label:"Auditoria",items:[item]});
  progressState=advanceSubjectSession(progressState,"portuguese",{current:0,results:[],currentResult:assessed});
  const persisted=JSON.parse(JSON.stringify(subjectProgressFor(progressState,"portuguese").lastPosition.currentResult));
  assert.equal(persisted.responseText,item.referenceAnswer,`${item.id}: o progresso alterou a resposta depois de submetida`);
  const restored=restorePortugueseRubricEvidence(item,persisted);
  assert.equal(restored.responseText,item.referenceAnswer,`${item.id}: a resposta submetida perdeu-se na retoma`);
  assert.deepEqual(rubricObservationEvidenceSnapshot(restored),rubricObservationEvidenceSnapshot(assessed),`${item.id}: a autoavaliação perdeu-se na retoma`);
  assert.ok(rubricObservationEvidenceSnapshot(restored).some(row=>row.studentEvidence.length>0),`${item.id}: não foi preservada evidência do aluno`);
  assert.equal(restored.points,null,`${item.id}: retomar uma autoavaliação não pode criar classificação final`);
}

console.log(`✓ cenários adversariais de Português: ${items.length} grelhas · forte, parcial, ausente e incerto · resposta submetida fechada · persistência atómica`);
