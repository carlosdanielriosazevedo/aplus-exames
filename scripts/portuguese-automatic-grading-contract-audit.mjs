import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const component=readFileSync(new URL("../app/components/PortuguesePassageMiniExam.js",import.meta.url),"utf8");
const subject=readFileSync(new URL("../app/components/PortugueseSubject.js",import.meta.url),"utf8");
const grid=readFileSync(new URL("../app/components/PortugueseExamGrid.js",import.meta.url),"utf8");
const engine=readFileSync(new URL("../app/lib/portugueseEngine.js",import.meta.url),"utf8");
const draft=readFileSync(new URL("../app/lib/portugueseMiniExamDraft.js",import.meta.url),"utf8");

// Contrato desde 2026-12-06 (decisão do product owner): a correção automática das
// respostas abertas de Português está desligada. Medida contra respostas escritas para
// o efeito, errava mesmo em respostas curtas. O aluno compara a resposta com a grelha
// e escolhe um nível por critério; a app não atribui pontos a estas respostas.
assert.match(engine,/export const PORTUGUESE_OPEN_RESPONSE_AUTOMATIC_GRADING=false;/u,"a correção automática das respostas abertas de Português deve estar desligada");
assert.match(engine,/export function gradePortugueseStudentResponse\(/u,"a app deve ter um ponto de entrada que respeita a decisão");
assert.match(subject,/gradePortugueseStudentResponse\(item,answer\)/u,"missões e treino devem usar a autoavaliação nas respostas abertas");
assert.doesNotMatch(component,/gradePortugueseResponse\(/u,"os exames de Português não podem voltar a usar a correção automática");
assert.match(component,/portugueseCriterionLevelResult\(row,value,selfAssessment\[row\.id\]\)/u,"o resultado das respostas abertas deve vir da autoavaliação do aluno");
assert.match(component,/Autoavaliação por critérios/u,"a revisão deve identificar a autoavaliação");
assert.match(component,/onAssess=\{\(check,entry\)=>updateCriterion\(row,check\.id,\{\.\.\.entry,source:"student"\}\)\}/u,"o aluno deve escolher o nível de cada critério");
assert.match(component,/studentAssessmentOnly\(initialDraft\?\.selfAssessment\)/u,"níveis pré-preenchidos pela antiga correção automática devem ser descartados");
assert.doesNotMatch(component,/source:"automatic"/u,"a revisão não pode voltar a pré-preencher níveis automáticos");
assert.doesNotMatch(component,/is-locked/u,"os níveis por critério deixaram de estar bloqueados pela app");
assert.match(grid,/A app não dá nota às respostas abertas/u,"o aluno deve saber que as respostas abertas não têm nota");
assert.doesNotMatch(component+subject,/outcome\.points|row\.points\b/u,"os pontos da tabela do exame não podem sair da grelha para os resultados");

// A resposta continua fechada depois da entrega: só a autoavaliação pode mudar.
assert.match(component,/Resposta submetida e fechada/u,"a tentativa deve ficar fechada depois da entrega");
assert.match(component,/A resposta já não pode ser alterada/u,"a regra de bloqueio deve ser explicada ao aluno");
for(const forbidden of [
  />Melhorar resposta</u,
  />Guardar nova versão</u,
  />Cumpri</u,
  />Não cumpri</u,
  /onClick=\{[^}]*startRevision/u,
  /onClick=\{[^}]*saveRevision/u
])assert.doesNotMatch(component,forbidden,"a UI não pode devolver a reescrita da resposta depois da correção");
assert.doesNotMatch(component,/set.*points/iu,"a autoavaliação não pode escrever pontos");

// O motor automático continua disponível para auditorias e calibração.
assert.match(engine,/export function gradePortugueseResponse\(/u,"o corretor automático deve continuar disponível para calibração");
assert.match(engine,/requiresReview/u,"o motor deve conseguir sinalizar respostas para revisão");

// Os rascunhos guardam as respostas originais.
assert.match(draft,/answers/u,"rascunhos devem continuar a preservar as respostas originais");
assert.match(component,/answers\[row\.id\]/u,"a revisão deve mostrar a resposta submetida original");

console.log("=== PORTUGUESE OPEN-RESPONSE CONTRACT ===");
console.log("✓ automatic grading of Portuguese open responses is off");
console.log("✓ the student chooses a level per criterion; no points");
console.log("✓ old automatic levels in drafts are discarded");
console.log("✓ submitted answers stay closed; no post-correction rewrite");
console.log("PORTUGUESE AUTOMATIC GRADING CONTRACT: GO");
