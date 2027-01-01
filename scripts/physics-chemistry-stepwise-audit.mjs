import assert from "node:assert/strict";
import {PHYSICS_CHEMISTRY_A_CONSTRUCTED_ITEMS} from "../app/data/physicsChemistryConstructed.js";
import {gradePhysicsChemistryResponse} from "../app/lib/physicsChemistryEngine.js";
import {readFileSync} from "node:fs";
import {PHYSICS_CHEMISTRY_A_STEPWISE_RULES,PHYSICS_CHEMISTRY_A_STEPWISE_SOURCE,physicsChemistryStepwisePolicyFor} from "../app/data/physicsChemistryStepwisePolicy.js";

const byId=id=>PHYSICS_CHEMISTRY_A_CONSTRUCTED_ITEMS.find(item=>item.id===id);

assert.equal(PHYSICS_CHEMISTRY_A_STEPWISE_SOURCE.authority,"IAVE");
assert.equal(PHYSICS_CHEMISTRY_A_STEPWISE_RULES.type1Penalty,1);
assert.equal(PHYSICS_CHEMISTRY_A_STEPWISE_RULES.oneType2Penalty,2);
assert.equal(PHYSICS_CHEMISTRY_A_STEPWISE_RULES.multipleType2Penalty,4);
assert.equal(PHYSICS_CHEMISTRY_A_STEPWISE_RULES.finalAnswerOnlyZero,true);
assert.equal(PHYSICS_CHEMISTRY_A_STEPWISE_RULES.alternativeValidMethods,true);
assert.equal(PHYSICS_CHEMISTRY_A_STEPWISE_RULES.downstreamDependency,true);

assert.equal(PHYSICS_CHEMISTRY_A_STEPWISE_RULES.itemPoints,12);

// Todos os itens por etapas (banco e itens só de exame) têm de ter política: sem ela,
// qualquer resolução ficava «por rever», mesmo totalmente certa (vaga 3, corrigido em 2026-12-05).
const {PHYSICS_CHEMISTRY_A_ITEMS}=await import("../app/data/physicsChemistryFoundation.js");
const {PHYSICS_CHEMISTRY_A_EXAM2_CONSTRUCTED}=await import("../app/data/physicsChemistryExamModel2.js");
for(const item of [...PHYSICS_CHEMISTRY_A_ITEMS,...PHYSICS_CHEMISTRY_A_EXAM2_CONSTRUCTED].filter(row=>row.responseType==="stepwise")){
  const model=physicsChemistryStepwisePolicyFor(item);
  assert.equal(item.steps.every(step=>model?.steps?.[step.id]?.formulas?.length>=1),true,item.id+": cada etapa deve ter as fórmulas com que se confirma o processo.");
  assert.equal(item.maxPoints,PHYSICS_CHEMISTRY_A_STEPWISE_RULES.itemPoints,item.id+": cotação de um problema de cálculo da prova 715.");
}

const al=byId("FQA-C-ELEM-01");
const perfect=gradePhysicsChemistryResponse(al,{steps:{
  n:{work:"n=m/M",result:"0,200",unit:"mol"},
  N:{work:"N=n×NA",result:"1,204e23",unit:"átomos"}
}});
assert.equal(perfect.provisionalPoints,12);
assert.equal(perfect.penalty,0);

const carried=gradePhysicsChemistryResponse(al,{steps:{
  n:{work:"n=m/M=5,40/27,0",result:"0,210",unit:"mol"},
  N:{work:"N=n×NA",result:String(0.210*6.02e23),unit:"átomos"}
}});
assert.equal(carried.type1Count,1,"conta bem montada + erro numérico deve ser reconhecida provisoriamente como tipo 1.");
assert.equal(carried.steps[1].status,"follow-through","uma etapa dependente coerente deve manter crédito metodológico.");
assert.equal(carried.provisionalPoints,11,"um ou mais erros tipo 1 implicam desvalorização provisória de 1 ponto.");

const badUnit=gradePhysicsChemistryResponse(al,{steps:{
  n:{work:"n=m/M",result:"0,200",unit:"mol"},
  N:{work:"N=n×NA",result:"1,204e23",unit:"kg"}
}});
assert.equal(badUnit.type2Count,1);
assert.equal(badUnit.provisionalPoints,10,"um erro tipo 2 deve retirar provisoriamente 2 pontos.");

// Situação 8 dos critérios: sem a conta à vista, a relação só conta com o resultado certo.
const hidden=gradePhysicsChemistryResponse(al,{steps:{
  n:{work:"n=m/M",result:"0,210",unit:"mol"},
  N:{work:"N=n×NA",result:String(0.210*6.02e23),unit:"átomos"}
}});
assert.equal(hidden.steps[0].status,"calculation-missing");
assert.equal(hidden.provisionalPoints,7,"a etapa sem cálculos vale zero; a seguinte conta com o valor apresentado.");

const finalOnly=gradePhysicsChemistryResponse(al,{steps:{
  N:{result:"1,204e23",unit:"átomos"}
}});
assert.equal(finalOnly.provisionalPoints,0,"apresentar só o resultado final não deve gerar crédito automático.");

const alternative=gradePhysicsChemistryResponse(al,{steps:{
  n:{work:"processo equivalente que a app ainda não reconhece",result:"0,200",unit:"mol"},
  N:{work:"N=n×NA",result:"1,204e23",unit:"átomos"}
}});
assert.equal(alternative.requiresReview,true);
assert.equal(alternative.provisionalPoints,null,"processo alternativo não reconhecido deve ser remetido para revisão, não marcado como errado.");
assert.equal(alternative.confirmedPoints,7,"os pontos das outras etapas ficam confirmados.");

const dilution=byId("FQA-C-MAT-01");
const ml=gradePhysicsChemistryResponse(dilution,{steps:{
  n:{work:"n=cV",result:"0,0200",unit:"mol"},
  V:{work:"V=n/c",result:"40,0",unit:"mL"}
}});
assert.equal(ml.provisionalPoints,12,"uma unidade final equivalente deve ser convertida antes da comparação numérica.");

const editor=readFileSync(new URL("../app/components/PhysicsChemistryStepwise.js",import.meta.url),"utf8");
const subject=readFileSync(new URL("../app/components/PhysicsChemistrySubject.js",import.meta.url),"utf8");
const mini=readFileSync(new URL("../app/components/PhysicsChemistryMiniExam.js",import.meta.url),"utf8");
const full=readFileSync(new URL("../app/components/PhysicsChemistryExam.js",import.meta.url),"utf8");
const progress=readFileSync(new URL("../app/lib/subjectProgress.js",import.meta.url),"utf8");
const css=readFileSync(new URL("../app/globals.css",import.meta.url),"utf8");

assert.match(editor,/Relação \/ processo/u,"o aluno deve explicitar o processo em cada etapa.");
assert.match(editor,/Erro tipo/u,"a revisão deve tornar visível a classificação provisória do erro.");
assert.match(editor,/Processo alternativo · (?:rever|não verificado)/u,"processos alternativos não reconhecidos não podem ser marcados automaticamente como errados.");
assert.match(subject,/PhysicsChemistryStepwiseEditor/u,"treino deve usar o editor por etapas.");
assert.match(mini,/PhysicsChemistryStepwiseEditor/u,"mini-exame deve usar o editor por etapas.");
assert.match(full,/PhysicsChemistryStepwiseEditor/u,"simulado deve usar o editor por etapas.");
assert.match(progress,/structuredScoredAttempts/u,"o progresso deve guardar tentativas por etapas com pontuação provisória reconhecida.");
assert.match(progress,/structuredNormalizedEarned/u,"o progresso deve guardar desempenho normalizado sem o transformar em nota oficial.");
assert.match(progress,/structuredNeedsReview/u,"processos alternativos devem permanecer sinalizados para revisão.");
assert.match(subject,/problemas por etapas/u,"o progresso de FQ A deve tornar visível a evidência dos problemas por etapas.");
assert.match(editor,/fqaConstructedIntro/u,"o editor deve ter cabeçalho compacto comum.");
assert.match(editor,/fqaStepHead/u,"cada etapa deve ter hierarquia visual própria.");
assert.match(editor,/inputMode="decimal"/u,"resultados numéricos devem abrir teclado adequado em mobile.");
assert.match(css,/fqaRubricLevels button:focus-visible/u,"os controlos construídos devem ter foco de teclado visível.");
assert.match(css,/@media\(max-width:430px\)/u,"o polimento deve contemplar ecrãs móveis estreitos.");

assert.doesNotMatch(editor,/placeholder=\{step\.unit\}/u,"a caixa da unidade não pode mostrar a resposta.");

console.log("✓ FQ A stepwise: processo confirmado por cálculo + resultado + unidade · tipo 1/2 · follow-through · processos alternativos em revisão · evidência no Progresso");
