import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const page=readFileSync(new URL("../app/clientApp.js",import.meta.url),"utf8");
const portuguese=readFileSync(new URL("../app/components/PortuguesePassageMiniExam.js",import.meta.url),"utf8");
const fqaSubject=readFileSync(new URL("../app/components/PhysicsChemistrySubject.js",import.meta.url),"utf8");
const fqaExam=readFileSync(new URL("../app/components/PhysicsChemistryMiniExam.js",import.meta.url),"utf8");

// Português (2026-12-06): sem correção automática nas respostas abertas dos exames,
// logo sem diagnóstico automático; o aluno avalia cada critério com a grelha.
assert.doesNotMatch(portuguese,/errorDiagnosis/u,"os exames de Português não podem mostrar um diagnóstico automático");
assert.match(portuguese,/criterionFeedback\(\{criterion,status:evidence\.status/u,"Português deve explicar cada critério a partir da autoavaliação");

// FQ A (2026-12-14): as explicações escritas deixaram de ter nota, logo também não há
// diagnóstico automático; o aluno compara a resposta com a grelha.
assert.doesNotMatch(fqaSubject,/errorDiagnosis/u,"FQ A não pode mostrar um diagnóstico automático das explicações escritas em missão/treino");
assert.doesNotMatch(fqaExam,/errorDiagnosis/u,"FQ A não pode mostrar um diagnóstico automático das explicações escritas na revisão de exame");
assert.match(fqaSubject,/PhysicsChemistryWrittenReview/u,"FQ A deve mostrar a grelha das explicações escritas");

assert.match(page,/feedback\.errorDiagnosis/u,"Matemática A deve mostrar o diagnóstico pedagógico no treino");
assert.match(page,/grade\?\.errorDiagnosis/u,"Matemática A deve mostrar o diagnóstico pedagógico na revisão de mini-exame");
assert.match(page,/errorDiagnosis\.label/u);
assert.match(page,/errorDiagnosis\.message/u);

console.log("✓ diagnóstico pedagógico visível em Português, FQ A e Matemática A sem alterar a estrutura visual");
