import {describe,expect,it} from "vitest";
import {demoLeaderboard,emptyCompetition,recordCompetitiveActivity} from "../../app/lib/competition.js";

const at=new Date(2026,9,16,12,0,0,0).getTime();

// Cada disciplina tem a sua liga (decisão do product owner, 2026-12-13).
describe("grupo semanal de cada disciplina",()=>{
  let state={competition:emptyCompetition()};
  state=recordCompetitiveActivity(state,{kind:"training",subjectId:"math-a",sessionId:"m",total:5,focusKey:"math",at});
  state=recordCompetitiveActivity(state,{kind:"training",subjectId:"portuguese",sessionId:"p",total:3,focusKey:"pt",at:at+1000});
  const identities=rows=>rows.filter(row=>!row.self).map(row=>[row.id,row.nickname]);

  it("é estável durante a semana",()=>{
    expect(demoLeaderboard(state,{scope:"league",at,subjectId:"math-a"})).toEqual(demoLeaderboard(state,{scope:"league",at:at+3600_000,subjectId:"math-a"}));
  });

  it("cada disciplina usa só o seu XP e tem o seu próprio grupo",()=>{
    const math=demoLeaderboard(state,{scope:"league",at,subjectId:"math-a"});
    const portuguese=demoLeaderboard(state,{scope:"league",at,subjectId:"portuguese"});
    expect(math.find(row=>row.self)?.xp).toBe(40);
    expect(portuguese.find(row=>row.self)?.xp).toBe(24);
    expect(identities(math)).not.toEqual(identities(portuguese));
  });
});
