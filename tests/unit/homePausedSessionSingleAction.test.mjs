import {describe,it,expect} from "vitest";
import {readFileSync} from "node:fs";
import {pausedPosition} from "../../app/lib/pausedPosition.js";

const read=path=>readFileSync(new URL("../../"+path,import.meta.url),"utf8");
const math=read("app/clientApp.js"),pt=read("app/components/PortugueseSubject.js"),fqa=read("app/components/PhysicsChemistrySubject.js"),eyebrow=read("app/components/PausedActivityEyebrow.js");
function learningHome(source,start,end){const a=source.indexOf(start);expect(a).toBeGreaterThan(-1);const b=source.indexOf(end,a);expect(b).toBeGreaterThan(a);return source.slice(a,b)}
describe("single paused-assessment CTA on Aprender",()=>{
 it("shows activity type alongside paused state with no new action",()=>{
  expect(eyebrow).toContain("MISSÃO DE HOJE");
  expect(eyebrow).toContain("DIAGNÓSTICO");
  expect(eyebrow).toContain("TREINO LIVRE");
  expect(eyebrow).toContain("MINI-EXAME");
  expect(eyebrow).toContain("SESSÃO EM PAUSA");
  expect(eyebrow).not.toContain("<button");
  expect(eyebrow).toContain("Progresso guardado");
 });
 it("Português replaces duplicated banner for missions with existing primary card",()=>{
  const home=learningHome(pt,'if(!session)return sharedShell(<>','if(session.finished){');
  expect(home).not.toContain('className="pausedSession"');
  expect(home).toContain("<PausedSessionMeta position=");
  expect(home).toContain("<PausedActivityEyebrow kind=");
  expect(home).toContain('progress.lastPosition?resume');
  expect(home).toContain('miniExamDraft.examId');
  expect(home).toContain('"Continuar sessão"');
 });
 it("Física e Química A uses single paused card and keeps exam route",()=>{
  const home=learningHome(fqa,'return <main className="learnHome">','{sharedNav}</section></main>');
  expect(home).not.toContain('className="pausedSession"');
  expect(home).toContain("<PausedActivityEyebrow kind=");
  // Prova a meio: cartão próprio, que retoma essa prova (2026-11-22).
  expect(home).toContain('<PausedSessionCard');
  expect(home).toContain('onContinue={()=>go(route)}');
  expect(home).toContain('progress.lastPosition?resume');
  expect(home).toContain('"Continuar sessão"');
 });
 it("Matemática A routes paused mission, training, diagnostic and mini-exam",()=>{
  const home=learningHome(math,'function Home({s,setS,go,reset','function Mission({s,setS,go,');
  expect(home).not.toContain('className="pausedSession"');
  for(const kind of ["mini_exam","training","diagnostic","mission"])expect(home).toContain(`kind==="${kind}"`);
  expect(home).toContain("<PausedActivityEyebrow kind=");
  expect(home).toContain('>Continuar sessão</button>');
 });
 it("Missão feita e exame em pausa: retomar o exame passa a ser a ação principal (2026-12-03)",()=>{
  expect(math).toContain('missionDone?(pausedExam?<button onClick={resumeExam}>Continuar mini-exame em pausa</button>');
  expect(math).toContain('{pausedExam&&!(missionDone&&!pausedDraft)&&<PausedSessionCard');
  expect(pt).toContain('const promoteExamDraft=!!(missionDone&&!progress.lastPosition&&miniExamDraft);');
  expect(pt).toContain('missionDone?(promoteExamDraft?continueMiniExamDraft:()=>go("train"))');
  expect(pt).toContain('{miniExamDraft&&!promoteExamDraft&&<PausedSessionCard');
  expect(fqa).toContain('const promotedExamDraft=missionDone&&!progress.lastPosition?(examDrafts[0]||null):null;');
  expect(fqa).toContain('missionDone?(promotedExamDraft?()=>go(promotedExamDraft.route):()=>go("train"))');
  expect(fqa).toContain('examDrafts.filter(entry=>entry!==promotedExamDraft)');
 });
 it("posição só quando é conhecida (nunca «Pergunta 1 de 0»)",()=>{
  expect(pausedPosition(3,7)).toBe("Pergunta 4 de 7");
  expect(pausedPosition(0,0)).toBeNull();
  expect(pausedPosition(undefined,7)).toBeNull();
  expect(pausedPosition(2,undefined)).toBeNull();
 });
 it("todas as avaliações em pausa usam a mesma etiqueta e «Progresso guardado»",()=>{
  for(const source of [math,pt,fqa]){
   expect(source).not.toMatch(/(MINI-EXAME|REVISÃO|PROVA|EXAME COMPLETO|MISSÃO) EM PAUSA/u);
   expect(source).toContain("<PausedSessionMeta");
  }
  expect(math).toContain('{mode==="resume"?<PausedActivityEyebrow kind="mission"/>');
  expect(math).toContain('{pendingDiagnostic&&<PausedSessionStatus kind="diagnostic"/>}');
 });
});
