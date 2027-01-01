import assert from "node:assert/strict";
import {snapshotSelfAssessment,selfAssessmentProgress} from "../app/lib/portugueseSelfAssessment.js";
import {LINKING_LEVELS,TOPIC_LEVELS,gridEntry,gridOutcome,portugueseExamChecks} from "../app/lib/portugueseExamGrid.js";

// Os estados guardados nas sessões e na memória de escrita têm de continuar os mesmos. Desde 2026-12-06
// (decisão do product owner), é o aluno quem os escolhe, sem pontos. Desde 2027-01-01, a grelha é a da prova 639.
assert.deepEqual(TOPIC_LEVELS.map(level=>level.id),["met","partial","not-yet"],"os três estados internos devem permanecer estáveis para compatibilidade");
assert.ok(LINKING_LEVELS.every(level=>TOPIC_LEVELS.some(row=>row.id===level.id)),"a ligação das ideias usa os mesmos estados");

const open={id:"AUDIT",responseType:"restricted-response",prompt:"Explica dois efeitos.",wordLimit:{min:40,max:70},answerTopics:["Explica o primeiro efeito.","Explica o segundo efeito."]};
const choose=choices=>Object.fromEntries(portugueseExamChecks(open).filter(check=>choices[check.id]).map(check=>[check.id,gridEntry(open,check,choices[check.id])]));
const empty=gridOutcome(open,{});
assert.equal(empty.assessed,0);
assert.equal(empty.complete,false,"sem escolhas do aluno, nada está avaliado");
assert.ok(empty.parameters.every(row=>row.status===null),"a app não adianta nenhum nível");

const mixed=gridOutcome(open,choose({"topico-1":{status:"met"},"topico-2":{status:"partial"},ligacao:{status:"met"},"correcao-linguistica":{a:4,b:0}}));
assert.equal(mixed.complete,true);
assert.deepEqual(mixed.parameters.map(row=>row.status),["partial","not-yet"]);
assert.match(mixed.parameters[0].next.join(" "),/Explica melhor o tópico 2/u,"um tópico com falhas deve dizer o que melhorar");
for(const text of mixed.parameters.flatMap(row=>row.next))assert.doesNotMatch(text,/corretor|a app (identificou|detetou)|pontos/iu,"o que falta melhorar não pode soar a nota da app");

const criteria=[{id:"conteudo",label:"Explica a progressão entre a situação inicial, a intervenção e a conclusão.",points:9},{id:"fundamentacao",label:"Mobiliza dois elementos pertinentes do texto.",points:4}];

// Progress helpers remain for historic writing-memory data and must continue to be deterministic.
const before=snapshotSelfAssessment(criteria,{
  conteudo:{status:"partial",evidence:"Identifiquei a intervenção."},
  fundamentacao:{status:"not-yet",evidence:""}
});
const after=snapshotSelfAssessment(criteria,{
  conteudo:{status:"met",evidence:"Liguei a intervenção à conclusão no segundo período."},
  fundamentacao:{status:"partial",evidence:"Acrescentei um elemento textual, falta o segundo."}
});
const progress=selfAssessmentProgress(criteria,before,after);
assert.equal(progress.changed,true,"alterações entre avaliações guardadas devem continuar rastreáveis");
assert.deepEqual(progress.upgraded.map(entry=>entry.id),["conteudo","fundamentacao"]);
assert.deepEqual(progress.evidenceAdded.map(entry=>entry.id),["fundamentacao"]);
assert.deepEqual(progress.evidenceChanged.map(entry=>entry.id),["conteudo"]);
assert.deepEqual(progress.stillNeedsWork.map(entry=>entry.id),["fundamentacao"]);

const stricter=selfAssessmentProgress(criteria,after,{
  conteudo:{status:"partial",evidence:"Liguei a intervenção à conclusão no segundo período."},
  fundamentacao:{status:"partial",evidence:"Acrescentei um elemento textual, falta o segundo."}
});
assert.equal(stricter.reconsidered.length,1,"uma avaliação posterior mais exigente deve continuar preservada no histórico");
assert.equal(stricter.reconsidered[0].id,"conteudo");

console.log("✓ autoavaliação Português: estados compatíveis · níveis escolhidos pelo aluno · sem pontos · histórico determinístico");
