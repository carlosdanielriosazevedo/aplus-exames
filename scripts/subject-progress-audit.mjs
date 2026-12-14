import assert from "node:assert/strict";
import {
  advanceSubjectSession,beginSubjectSession,migrateSubjectProgress,
  recordSubjectSession,resetSubjectProgress,subjectProgressFor
} from "../app/lib/subjectProgress.js";
import {engagementSummary,subjectMissionCompletedToday} from "../app/lib/engagement.js";
import {weeklyCompetitiveXp} from "../app/lib/competition.js";

const mathScores={functions:{mastery:.72}};
const legacy={scores:mathScores,diagnosticDone:false,missionHistory:[{id:"math-mission"}]};
let state=migrateSubjectProgress(legacy);
assert.deepEqual(state.scores,mathScores,"A migração não pode alterar resultados de Matemática A.");
assert.equal(state.diagnosticDone,false,"O diagnóstico global legado deve ser preservado.");

const items=[
  {id:"pt-1",domain:"leitura",competencyId:"pt-leitura-informacao"},
  {id:"pt-2",domain:"escrita",competencyId:"pt-escrita-argumentacao"}
];
state=beginSubjectSession(state,{subjectId:"portuguese",kind:"diagnostic",label:"Diagnóstico",items,startedAt:100});
assert.match(subjectProgressFor(state,"portuguese").lastPosition.sessionId,/^ses-portuguese-diagnostic-/,"Cada sessão deve nascer com um identificador estável para retoma e idempotência.");
state=advanceSubjectSession(state,"portuguese",{current:1,results:[{status:"final",final:true,correct:true,points:13,maxPoints:13,gradingMode:"deterministic"}],currentResult:{status:"awaiting-rubric",final:false,points:null,maxPoints:13,gradingMode:"rubric-assisted-provisional",rubricId:"pt-2:rubric-v1:test",criteria:[{id:"argumentacao",status:"partial",observations:[{id:"argumentacao-1",status:"observed",studentEvidence:["evidência observada no texto"]},{id:"argumentacao-2",status:"not-observed",studentEvidence:[]}]},{id:"lingua",status:"pending",observations:[{id:"lingua-1",status:"pending"}]}]},currentAnswer:"resposta em curso",updatedAt:110});
assert.equal(subjectProgressFor(state,"portuguese").lastPosition.current,1,"A posição de retoma deve avançar.");
assert.equal(subjectProgressFor(state,"portuguese").lastPosition.currentAnswer,"resposta em curso","A resposta da pergunta atual deve sobreviver a uma interrupção até a sessão terminar.");
assert.deepEqual(subjectProgressFor(state,"portuguese").lastPosition.currentResult.rubricEvidence,[{criterionId:"argumentacao",evidence:"partial"},{criterionId:"lingua",evidence:"pending"}],"A retoma deve preservar a síntese por critério sem guardar a resposta.");
assert.deepEqual(subjectProgressFor(state,"portuguese").lastPosition.currentResult.rubricObservationEvidence,[{criterionId:"argumentacao",observationId:"argumentacao-1",evidence:"observed",studentEvidence:["evidência observada no texto"]},{criterionId:"argumentacao",observationId:"argumentacao-2",evidence:"not-observed",studentEvidence:[]},{criterionId:"lingua",observationId:"lingua-1",evidence:"pending",studentEvidence:[]}],"A retoma deve preservar a evidência atómica e a studentEvidence.");
assert.equal("response" in subjectProgressFor(state,"portuguese").lastPosition.currentResult,false);

state=recordSubjectSession(state,{
  subjectId:"portuguese",kind:"diagnostic",label:"Diagnóstico",items,completedAt:120,
  results:[
    {status:"final",final:true,correct:true,points:13,maxPoints:13,gradingMode:"deterministic"},
    {status:"self-assessed-awaiting-review",final:false,correct:null,points:null,maxPoints:20,gradingMode:"rubric-assisted-provisional",rubricId:"pt-2:rubric-v1:test",rubricCompleted:true,criteria:[{id:"argumentacao",status:"observed",observations:[{id:"argumentacao-1",status:"observed"}]},{id:"lingua",status:"unsure",observations:[{id:"lingua-1",status:"unsure"}]}]}
  ]
});
const portuguese=subjectProgressFor(state,"portuguese");
assert.equal(portuguese.diagnosticDone,true,"O diagnóstico de Português deve ficar concluído.");
assert.equal(portuguese.lastPosition,null,"Uma sessão concluída não deve ficar disponível para retoma.");
assert.equal(portuguese.competence["pt-leitura-informacao"].correct,1);
assert.equal(portuguese.competence["pt-escrita-argumentacao"].pendingRubrics,0,"Uma resposta aberta concluída na autoavaliação deixa de estar pendente.");
assert.equal(portuguese.competence["pt-escrita-argumentacao"].rubricReviews,1,"Uma autoavaliação concluída deve contar como revisão rubricada.");
assert.equal(portuguese.competence["pt-escrita-argumentacao"].rubricNeedsReview,1,"A evidência parcial/duvidosa deve alimentar a necessidade de revisão.");
assert.equal(portuguese.competence["pt-escrita-argumentacao"].points,0,"Respostas abertas não podem receber pontos automáticos.");
assert.equal(state.diagnosticDone,false,"Português não pode concluir o diagnóstico de Matemática A.");
assert.deepEqual(state.scores,mathScores,"Português não pode alterar domínio de Matemática A.");
assert.deepEqual(state.missionHistory,[{id:"math-mission"}],"O histórico global legado de Matemática A deve permanecer intacto.");
assert.equal("response" in portuguese.sessions[0].results[1],false,"O histórico não deve guardar texto livre do aluno.");
assert.deepEqual(portuguese.sessions[0].results[1].rubricEvidence,[{criterionId:"argumentacao",evidence:"observed"},{criterionId:"lingua",evidence:"unsure"}],"A evidência estruturada deve persistir por critério.");
assert.deepEqual(portuguese.sessions[0].results[1].rubricObservationEvidence,[{criterionId:"argumentacao",observationId:"argumentacao-1",evidence:"observed",studentEvidence:[]},{criterionId:"lingua",observationId:"lingua-1",evidence:"unsure",studentEvidence:[]}],"A evidência estruturada deve persistir por observação e a studentEvidence.");
assert.equal(portuguese.sessions[0].results[1].points,null,"A autoavaliação não pode criar pontuação.");

const competenceBeforeTraining=structuredClone(portuguese.competence);
state=recordSubjectSession(state,{
  subjectId:"portuguese",kind:"training",label:"Treino Livre",items:[items[0]],completedAt:130,
  results:[{status:"final",final:true,correct:true,points:13,maxPoints:13,gradingMode:"deterministic"}]
});
assert.deepEqual(subjectProgressFor(state,"portuguese").competence,competenceBeforeTraining,"O Treino Livre deve ficar no histórico sem alterar a evidência académica.");
assert.equal(subjectProgressFor(state,"portuguese").sessions.at(-1).kind,"training");

const missionAt=new Date(2026,8,25,12).getTime();
const missionItems=Array.from({length:7},(_,index)=>({id:`pt-mission-${index}`,domain:"leitura",competencyId:`pt-leitura-${index}`}));
const missionResults=missionItems.map(()=>({status:"final",final:true,correct:false,points:0,maxPoints:1,gradingMode:"deterministic"}));
const xpBeforeMission=state.xp||0;
state=beginSubjectSession(state,{subjectId:"portuguese",kind:"mission",label:"Missão recomendada",items:missionItems,sessionId:"pt-mission-session",startedAt:missionAt-1000});
state=recordSubjectSession(state,{subjectId:"portuguese",kind:"mission",label:"Missão recomendada",items:missionItems,results:missionResults,sessionId:"pt-mission-session",completedAt:missionAt});
const afterMission=structuredClone(state);
state=recordSubjectSession(state,{subjectId:"portuguese",kind:"mission",label:"Missão recomendada",items:missionItems,results:missionResults,sessionId:"pt-mission-session",completedAt:missionAt});
assert.deepEqual(state,afterMission,"Repetir a conclusão com o mesmo sessionId não pode duplicar histórico, XP ou evidência.");
assert.equal(subjectMissionCompletedToday(state,"portuguese",missionAt),true,"Uma Missão de Português deve fechar a Missão de hoje de Português.");
assert.equal(subjectMissionCompletedToday(state,"math-a",missionAt),false,"Uma Missão de Português não pode fechar a Missão de Matemática A.");
assert.equal(subjectMissionCompletedToday(state,"physics-chemistry-a",missionAt),false,"Uma Missão de Português não pode fechar a Missão de FQ A.");
assert.equal(engagementSummary(state,missionAt).streak,1,"Uma sessão de Português deve proteger a sequência diária.");
assert.equal(weeklyCompetitiveXp(state,missionAt,"portuguese"),50,"A primeira Missão diária de Português deve atribuir 50 XP competitivo.");
assert.equal(state.xp,xpBeforeMission+175,"O XP pessoal da Missão deve refletir as sete interações, não o número de respostas certas.");

const secondMissionItems=missionItems.map(item=>({...item,id:`${item.id}-second`}));
state=recordSubjectSession(state,{subjectId:"portuguese",kind:"mission",label:"Missão adicional",items:secondMissionItems,results:missionResults,sessionId:"pt-mission-session-2",completedAt:missionAt+1000});
assert.equal(weeklyCompetitiveXp(state,missionAt,"portuguese"),90,"Uma segunda conclusão no mesmo dia deve ser tratada como treino, não como outra Missão principal.");
assert.equal(engagementSummary(state,missionAt).today.activities.mission,1,"Só pode existir uma atividade principal de Missão por dia.");
assert.equal(engagementSummary(state,missionAt).today.activities.training,1,"A atividade adicional deve continuar a contar como estudo livre.");
assert.equal(subjectProgressFor(state,"portuguese").sessions.at(-1).academicEvidence,false,"A segunda Missão de Português regista que não contou como evidência.");

// Uma Missão principal por disciplina por dia (decisão de 2026-12-13): a de FQ A conta,
// mesmo depois das de Português.
const fqItems=Array.from({length:5},(_,index)=>({id:`fq-mission-${index}`,domain:"fqa-energia",competencyId:"fqa-concepts"}));
const fqResults=fqItems.map(()=>({status:"final",final:true,correct:true,points:1,maxPoints:1,gradingMode:"deterministic"}));
state=recordSubjectSession(state,{subjectId:"physics-chemistry-a",kind:"mission",label:"Missão recomendada",items:fqItems,results:fqResults,sessionId:"fq-mission-session",completedAt:missionAt+2000});
assert.equal(subjectProgressFor(state,"physics-chemistry-a").competence["fqa-concepts"].attempts,5,"A primeira Missão de FQ A do dia conta como evidência, mesmo depois da de Português.");
assert.equal(subjectProgressFor(state,"physics-chemistry-a").sessions.at(-1).academicEvidence,true);
assert.equal(weeklyCompetitiveXp(state,missionAt,"physics-chemistry-a"),50,"A primeira Missão de FQ A do dia dá o XP competitivo de Missão.");
assert.equal(engagementSummary(state,missionAt).today.activities.mission,2,"Português e FQ A contam, cada uma, a sua Missão principal.");
assert.equal(subjectMissionCompletedToday(state,"math-a",missionAt),false,"As Missões das outras disciplinas não fecham a de Matemática A.");

state={...state,subjectProgress:{...state.subjectProgress,"math-a":{subjectId:"math-a",sessions:[{id:"keep"}]}}};
state=resetSubjectProgress(state,"portuguese");
assert.equal(state.subjectProgress.portuguese,undefined,"A reposição deve apagar apenas Português.");
assert.equal(state.subjectProgress["math-a"].sessions[0].id,"keep","A reposição de Português não pode apagar Matemática A.");
assert.deepEqual(state.scores,mathScores);

console.log("✓ progresso académico isolado por disciplina");
console.log("✓ diagnóstico, competências, retoma e histórico de Português persistem sem texto livre");
console.log("✓ reposição de Português preserva integralmente Matemática A");
console.log("✓ XP, streak e ranking incluem Português com conclusão idempotente e uma Missão principal por disciplina por dia");
