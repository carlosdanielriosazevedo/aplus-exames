import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const mini=readFileSync(new URL("../app/components/PhysicsChemistryMiniExam.js",import.meta.url),"utf8");
const full=readFileSync(new URL("../app/components/PhysicsChemistryExam.js",import.meta.url),"utf8");
const draft=readFileSync(new URL("../app/lib/physicsChemistryExamDraft.js",import.meta.url),"utf8");
const subject=readFileSync(new URL("../app/components/PhysicsChemistrySubject.js",import.meta.url),"utf8");

assert.match(mini,/answeredCount/u,"Mini-exame: deve mostrar quantas respostas foram dadas.");
assert.match(mini,/provisional/u,"Mini-exame: deve distinguir correção construída provisória.");
assert.match(mini,/openPending/u,"Mini-exame: deve contar avaliações de confiança reduzida.");
assert.match(mini,/fqa-review-/u,"Mini-exame: cada item deve manter uma âncora de revisão.");
assert.match(mini,/\(result\.rubricCompleted\?"Autoavaliada":"Por avaliar"\):"Correção automática"/u,"Mini-exame: explicações escritas ficam «Por avaliar» até à autoavaliação, sem nota; problemas por etapas com correção automática.");
assert.match(mini,/setRubricAssessments\(current=>\(\{\.\.\.current,\[row\.id\]:assessment\}\)\)/u,"Mini-exame: a autoavaliação de cada explicação escrita fica no rascunho da revisão.");
assert.match(mini,/"Curta demais"/u,"Mini-exame: uma resposta escrita com menos de 8 palavras deve ser identificada.");
assert.match(mini,/confiança reduzida/u,"Mini-exame: incerteza deve ser explícita.");
assert.match(mini,/Guardar revisão e terminar/u,"Mini-exame: a revisão deve poder ser concluída explicitamente.");

assert.match(full,/filled/u,"Exame Completo: deve mostrar quantas respostas foram dadas.");
assert.match(full,/pendingOpen/u,"Exame Completo: deve contar respostas de confiança reduzida.");
assert.match(full,/hasProvisional/u,"Exame Completo: deve distinguir quando há classificação provisória.");
assert.match(full,/fqa-review-/u,"Exame Completo: cada item deve manter uma âncora de revisão.");
assert.match(full,/\(result\.rubricCompleted\?"Autoavaliada":"Por avaliar"\):"Provisório"/u,"Exame Completo: explicações escritas ficam «Por avaliar» até à autoavaliação, sem nota; problemas por etapas provisórios.");
assert.match(full,/setRubricAssessments\(currentAssessments=>\(\{\.\.\.currentAssessments,\[row\.id\]:assessment\}\)\)/u,"Exame Completo: a autoavaliação de cada explicação escrita fica no rascunho da revisão.");
assert.match(full,/confiança reduzida/u,"Exame Completo: incerteza deve ser explícita.");
assert.match(full,/Guardar revisão e terminar/u,"Exame Completo: a revisão deve poder ser concluída explicitamente.");

for(const [label,source] of [["Mini-exame",mini],["Exame Completo",full]]){
  assert.match(source,/savePhysicsChemistryExamDraft/u,label+": deve persistir o rascunho e a fase de revisão.");
  assert.match(source,/review/u,label+": deve preservar explicitamente o estado de revisão.");
  assert.doesNotMatch(source,/PhysicsChemistryReviewProgress/u,label+": não deve depender da antiga revisão manual por critérios.");
}

assert.match(draft,/review:!!review/u,"o rascunho deve persistir explicitamente a fase de revisão.");
assert.match(subject,/PausedActivityEyebrow kind=\{[^}]*"review"/u,"a área de Exames deve tornar uma revisão guardada facilmente retomável.");
assert.match(subject,/loadPhysicsChemistryExamDraft/u,"o hub de Exames deve ler os rascunhos guardados.");

console.log("✓ FQ A review status: respondidas · provisórias · confiança reduzida · revisão persistente · retoma visível");
