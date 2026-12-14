import {describe,expect,it} from "vitest";
import {emptyCompetition,recordCompetitiveActivity,weeklyCompetitiveXp} from "../../app/lib/competition.js";

const at=new Date(2026,9,16,12,0,0,0).getTime();

// Uma competição por disciplina (decisão do product owner, 2026-12-13): o bónus do
// primeiro diagnóstico conta uma vez em cada disciplina, na competição dessa disciplina.
describe("bónus competitivo do diagnóstico",()=>{
  it("conta uma vez por disciplina e só nessa disciplina",()=>{
    let state={competition:emptyCompetition()};
    state=recordCompetitiveActivity(state,{kind:"diagnostic",subjectId:"portuguese",sessionId:"diag-1",at});
    expect(weeklyCompetitiveXp(state,at,"portuguese")).toBe(30);
    expect(weeklyCompetitiveXp(state,at,"math-a")).toBe(0);
    expect(weeklyCompetitiveXp(state,at,"physics-chemistry-a")).toBe(0);
    expect(weeklyCompetitiveXp(state,at)).toBe(0);

    state=recordCompetitiveActivity(state,{kind:"diagnostic",subjectId:"portuguese",sessionId:"diag-2",at:at+1000});
    expect(weeklyCompetitiveXp(state,at,"portuguese")).toBe(30);

    state=recordCompetitiveActivity(state,{kind:"diagnostic",subjectId:"physics-chemistry-a",sessionId:"diag-3",at:at+2000});
    expect(weeklyCompetitiveXp(state,at,"physics-chemistry-a")).toBe(30);

    const activity=state.competition.weeks["2026-10-12"].activities.find(row=>row.key==="diag-1");
    expect(activity.subjectId).toBe("portuguese");
    expect(activity.reason).toMatch(/desta disciplina/u);
  });

  it("o diagnóstico de Matemática A sem etiqueta conta em Matemática A",()=>{
    let state={competition:emptyCompetition()};
    state=recordCompetitiveActivity(state,{kind:"diagnostic",sessionId:"math-diag",at});
    expect(weeklyCompetitiveXp(state,at,"math-a")).toBe(30);
  });
});
