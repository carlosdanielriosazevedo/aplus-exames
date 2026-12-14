import {test,expect} from "@playwright/test";
import {emptyScores} from "../../app/lib/engine.js";

// XP por disciplina, nunca somado (decisão do product owner, 2026-12-13). Um estado guardado
// antes desta regra só tem o total: ao abrir a app, Português recupera o XP pelas sessões e
// Matemática A fica com o resto. O estado por defeito da app não pode esconder esta migração.
test("estado antigo só com o total de XP é separado por disciplina ao abrir a app",async({page})=>{
  const now=Date.now();
  const results=[{status:"final",final:true,correct:true},{status:"final",final:true,correct:false}];
  const state={
    goal:17,xp:300,streak:0,diagnosticDone:true,diagnosticAnswers:8,scores:emptyScores(),
    missionHistory:[{at:now-3*86_400_000,themeId:"10-fun"}],
    selectedSubjectIds:["math-a","portuguese"],activeSubjectId:"portuguese",
    firstUseTourCompleted:true,onboardingSharedProfileDone:true,
    subjectProgress:{portuguese:{subjectId:"portuguese",version:4,diagnosticDone:true,
      sessions:[{sessionId:"pt-old",kind:"mission",itemIds:["a","b"],results,completedAt:now-2*86_400_000,academicEvidence:true}],
      missionHistory:[],competence:{}}},
    subjectProgressModelVersion:4
  };
  await page.goto("/");
  await page.evaluate(state=>{localStorage.clear();localStorage.setItem("a25",JSON.stringify(state))},state);
  await page.reload();
  await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem("a25")||"null")?.xpBySubject),{timeout:30_000})
    .toEqual({portuguese:50,"math-a":250});
  // O total antigo fica só como contador técnico; não é apagado.
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem("a25")).xp)).toBe(300);
});
