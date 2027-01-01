import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const component=readFileSync(new URL("../app/components/PortuguesePassageMiniExam.js",import.meta.url),"utf8");
const grid=readFileSync(new URL("../app/components/PortugueseExamGrid.js",import.meta.url),"utf8");
const route=readFileSync(new URL("../app/portugues-mini-exame/page.js",import.meta.url),"utf8");
const css=readFileSync(new URL("../app/portugues-mini-exame/passage-mini-exam.css",import.meta.url),"utf8");
const globalCss=readFileSync(new URL("../app/globals.css",import.meta.url),"utf8");

assert.match(component,/"use client"/u,"a experiência deve preservar estado de respostas no cliente");
assert.match(component,/exam\.blocks\.find/u,"a questão ativa deve recuperar o respetivo bloco de texto partilhado");
assert.match(component,/answers\[row\.id\]/u,"as respostas devem ser persistidas por item durante a navegação");
assert.match(component,/onClick=\{\(\)=>setSubmitCheck\(true\)\}>Terminar e rever o exame/u,"o fim do fluxo deve passar pelo checkpoint antes da revisão.");
assert.match(component,/ExamSubmissionCheck/u,"Português deve reutilizar o checkpoint pré-entrega partilhado.");
assert.match(component,/onConfirm=\{\(\)=>\{setSubmitCheck\(false\);setReview\(true\)\}\}/u,"só a confirmação explícita deve abrir a revisão.");
assert.doesNotMatch(component,/>Corrigir</u,"um exame terminado não deve voltar a apresentar uma ação de correção");
assert.doesNotMatch(component,/Voltar às respostas/u,"depois de terminado, o exame deve permanecer no fluxo de revisão");
// Desde 2026-12-06 (decisão do product owner): autoavaliação por critérios, sem nota.
assert.match(component,/Autoavaliação por critérios/u,"respostas abertas devem mostrar a autoavaliação por critérios");
assert.match(component,/As respostas abertas não têm nota/u,"a UI deve explicar que as respostas abertas não têm nota");
// Desde 2027-01-01, a grelha é a da prova 639: os níveis do exame substituem «forte, parcial, insuficiente».
assert.match(component,/<PortugueseExamGrid item=\{row\} response=\{value\}/u,"a revisão deve usar a grelha do exame");
assert.match(grid,/Quanto vale no exame/u,"a grelha deve mostrar quanto vale cada nível no exame");
assert.match(component,/Também pode estar correta se/u,"a revisão deve explicitar variantes semanticamente aceitáveis");
assert.match(component,/Erros frequentes/u,"a revisão deve mostrar erros típicos que distinguem resumo de análise");
assert.match(grid,/parameter\.checks\.map/u,"a grelha deve tornar visível cada tópico pedido");
assert.doesNotMatch(component,/>Melhorar resposta</u,"uma resposta submetida não deve poder ser alterada depois da correção");
assert.doesNotMatch(component,/>Guardar nova versão</u,"a revisão não deve permitir substituir a resposta submetida");
assert.match(component,/onAssess=\{\(check,entry\)=>updateCriterion\(row,check\.id/u,"o aluno deve escolher o nível de cada critério");
assert.doesNotMatch(component,/onClick=\{[^}]*startRevision/u,"a revisão não deve expor um ciclo de reescrita após a correção");
assert.match(component,/Resposta submetida e fechada/u,"a revisão deve explicar explicitamente que a tentativa ficou fechada");
assert.match(grid,/aria-pressed=\{chosen\?\.status===level\.id\}/u,"o nível escolhido deve ser anunciado aos leitores de ecrã");
assert.match(component,/Ver texto-base/u,"em ecrãs pequenos deve existir acesso persistente ao texto-base");
assert.match(component,/Questão \$\{index\+1\}/u,"a UI deve mostrar a posição da questão");
assert.match(component,/ptx-question-nav/u,"deve existir navegação direta entre questões");

assert.match(route,/buildPortuguesePassagePrototypeExam/u,"a rota deve consumir o construtor canónico do protótipo");
assert.match(route,/portuguese-639-passage-prototypes\.json/u,"a rota deve consumir o documento editorial versionado");
assert.match(route,/PortuguesePassageMiniExam/u,"a rota deve renderizar o componente dedicado");

assert.match(css,/\.ptx-passage\{[^}]*position:sticky/u,"no desktop o texto-base deve permanecer visível durante a resposta");
assert.match(css,/@media\(max-width:820px\)/u,"deve existir comportamento responsivo dedicado");
assert.match(css,/\.ptx-mobile-text-toggle\{display:block;position:sticky/u,"no mobile o acesso ao texto-base deve permanecer visível");
assert.match(css,/\.ptx-workspace\{display:grid;grid-template-columns/u,"desktop deve separar texto e questão em duas colunas");
assert.match(css,/\.ptx-self-assessment\{/u,"a autoavaliação por critérios deve ter uma área visual própria");
assert.match(globalCss,/\.examGridPart\{/u,"cada parâmetro da grelha deve ter estrutura visual própria");

console.log("✓ UI Português: texto sticky · autoavaliação com a grelha do exame, sem nota · resposta submetida fechada");
