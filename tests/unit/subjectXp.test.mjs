import {readFileSync} from "node:fs";
import {describe,expect,it} from "vitest";
import {addSubjectXp,subjectXp,migrateSubjectXp,deriveLegacyXpBySubject,mergeXpBySubject,subjectSessionXp,missionEffortXp} from "../../app/lib/subjectXp.js";
import {DEFAULT_DAILY_GOAL_XP,engagementSummary} from "../../app/lib/engagement.js";
import {beginSubjectSession,recordSubjectSession} from "../../app/lib/subjectProgress.js";
import {safeCloudMerge} from "../../app/lib/cloudStateMerge.js";
import {studentStateForCloud} from "../../app/lib/cloud.js";
import {validateCloudSnapshot} from "../../app/lib/cloudSnapshotValidation.js";

const read=path=>readFileSync(new URL(`../../${path}`,import.meta.url),"utf8");
const items=[{id:"Q1",domain:"general",competencyId:"general"},{id:"Q2",domain:"general",competencyId:"general"}];
const answered=items.map(()=>({status:"final",final:true,correct:true,points:1,maxPoints:1}));

function completeSession(state,subjectId,sessionId,kind="mission",completedAt=Date.UTC(2026,11,13,12)){
  const started=beginSubjectSession(state,{subjectId,kind,label:"Sessão",sessionId,items,startedAt:completedAt-1000});
  return recordSubjectSession(started,{subjectId,kind,label:"Sessão",items,results:answered,sessionId,completedAt});
}

// Decisão do product owner (2026-12-13): o XP de disciplinas diferentes nunca se soma.
describe("XP por disciplina",()=>{
  it("cada disciplina acumula o seu XP, sem tocar no das outras",()=>{
    let s={xp:0,xpBySubject:{},subjectProgress:{},subjectProgressModelVersion:4};
    s=addSubjectXp(s,"math-a",25);
    s=completeSession(s,"portuguese","pt-1");
    s=completeSession(s,"physics-chemistry-a","fq-1");
    expect(subjectXp(s,"math-a")).toBe(25);
    // Missões de 2 perguntas: 50 XP, elevados ao mínimo do objetivo diário (60).
    expect(subjectXp(s,"portuguese")).toBe(60);
    expect(subjectXp(s,"physics-chemistry-a")).toBe(60);
  });

  it("a sessão de PT/FQ regista o XP do dia na própria disciplina",()=>{
    const s=completeSession({xp:0,xpBySubject:{},subjectProgress:{},subjectProgressModelVersion:4},"portuguese","pt-day");
    const day=Object.values(s.engagement.days)[0];
    expect(day.xpBySubject).toEqual({portuguese:60});
    expect(day.missionsBySubject).toEqual({portuguese:1});
    expect(day.xp).toBeUndefined();
  });

  it("estados antigos: PT e FQ recuperam o XP pelas sessões, Matemática fica com o resto",()=>{
    // Sessões gravadas antes do mínimo da Missão: 25 XP por pergunta respondida.
    const session=id=>({sessionId:id,kind:"mission",itemIds:["Q1","Q2"],results:answered,academicEvidence:true});
    const old={xp:175,missionHistory:[{at:1,themeId:"10-func"}],subjectProgress:{
      portuguese:{sessions:[session("pt-old")]},"physics-chemistry-a":{sessions:[session("fq-old")]}}};
    expect(deriveLegacyXpBySubject(old)).toEqual({portuguese:50,"physics-chemistry-a":50,"math-a":75});
    expect(migrateSubjectXp(old).xpBySubject).toEqual({portuguese:50,"physics-chemistry-a":50,"math-a":75});
  });

  it("estados antigos sem estudo de Matemática não inventam XP de Matemática",()=>{
    const legacy=completeSession({xp:0,subjectProgress:{},subjectProgressModelVersion:4},"portuguese","pt-only");
    const old={...legacy,xpBySubject:undefined,xp:legacy.xp+300};
    expect(migrateSubjectXp(old).xpBySubject).toEqual({portuguese:50});
  });

  it("uma Missão repetida no mesmo dia conta como treino também na migração",()=>{
    expect(subjectSessionXp("training",answered,2)).toBe(16);
    const old={xp:66,subjectProgress:{portuguese:{sessions:[
      {kind:"mission",itemIds:["Q1","Q2"],results:answered,academicEvidence:true},
      {kind:"mission",itemIds:["Q1","Q2"],results:answered,academicEvidence:false}
    ]}}};
    expect(deriveLegacyXpBySubject(old)).toEqual({portuguese:66});
  });

  it("um objeto vazio por defeito não esconde um estado antigo da migração",()=>{
    const old={xp:300,xpBySubject:{},diagnosticDone:true};
    expect(migrateSubjectXp(old).xpBySubject).toEqual({"math-a":300});
    expect(addSubjectXp(old,"portuguese",10).xpBySubject).toEqual({"math-a":300,portuguese:10});
    expect(migrateSubjectXp({xp:0,xpBySubject:{}}).xpBySubject).toEqual({});
  });

  it("a migração não volta a correr quando o campo já existe",()=>{
    const s={xp:999,xpBySubject:{"math-a":5}};
    expect(migrateSubjectXp(s).xpBySubject).toEqual({"math-a":5});
  });

  it("juntar duas cópias fica com o maior valor de cada disciplina, nunca soma",()=>{
    expect(mergeXpBySubject({"math-a":100,portuguese:10},{"math-a":40,portuguese:30,"physics-chemistry-a":5}))
      .toEqual({"math-a":100,portuguese:30,"physics-chemistry-a":5});
    const merged=safeCloudMerge({xp:110,xpBySubject:{"math-a":100,portuguese:10}},{xp:75,xpBySubject:{"math-a":40,portuguese:30,"physics-chemistry-a":5}});
    expect(merged.xpBySubject).toEqual({"math-a":100,portuguese:30,"physics-chemistry-a":5});
  });

  it("o XP por disciplina viaja com a conta e passa a validação",()=>{
    const snapshot=studentStateForCloud({xp:60,xpBySubject:{"math-a":50,portuguese:10},scores:{},subjectProgress:{}});
    expect(snapshot.xpBySubject).toEqual({"math-a":50,portuguese:10});
    expect(validateCloudSnapshot(snapshot)).toEqual({ok:true});
    expect(validateCloudSnapshot({...snapshot,xpBySubject:{"math-a":-1}}).ok).toBe(false);
    expect(validateCloudSnapshot({...snapshot,xpBySubject:{"math-a":1.5}}).ok).toBe(false);
  });
});

// Decisão do product owner (2026-12-13): a Missão dá XP suficiente para o objetivo diário;
// o XP das outras atividades é XP extra.
describe("objetivo diário = Missão",()=>{
  it("a Missão principal dá sempre pelo menos o objetivo diário",()=>{
    expect(missionEffortXp(0)).toBe(0);
    expect(missionEffortXp(1)).toBe(DEFAULT_DAILY_GOAL_XP);
    expect(missionEffortXp(2)).toBe(DEFAULT_DAILY_GOAL_XP);
    expect(missionEffortXp(5)).toBe(125);
    const one=[{status:"final",final:true,correct:false}];
    const started=beginSubjectSession({xp:0,subjectProgress:{},subjectProgressModelVersion:4},{subjectId:"portuguese",kind:"mission",label:"M",sessionId:"m1",items:[items[0]],startedAt:1});
    const done=recordSubjectSession(started,{subjectId:"portuguese",kind:"mission",label:"M",items:[items[0]],results:one,sessionId:"m1",completedAt:Date.UTC(2026,11,13,12)});
    expect(subjectXp(done,"portuguese")).toBe(DEFAULT_DAILY_GOAL_XP);
  });

  it("a Missão cumpre o objetivo da sua disciplina; o treino é XP extra",()=>{
    const at=Date.UTC(2026,11,13,12);
    let s=completeSession({xp:0,subjectProgress:{},subjectProgressModelVersion:4},"portuguese","pt-train","training",at);
    expect(engagementSummary(s,at+1000,"portuguese").dailyGoalComplete).toBe(false);
    s=completeSession(s,"portuguese","pt-mission","mission",at+2000);
    expect(engagementSummary(s,at+3000,"portuguese").dailyGoalComplete).toBe(true);
    expect(engagementSummary(s,at+3000,"physics-chemistry-a").dailyGoalComplete).toBe(false);
  });

  it("uma segunda Missão no mesmo dia e disciplina conta como treino, sem o mínimo da Missão",()=>{
    const at=Date.UTC(2026,11,13,12);
    let s=completeSession({xp:0,subjectProgress:{},subjectProgressModelVersion:4},"portuguese","pt-1","mission",at);
    const first=subjectXp(s,"portuguese");
    s=completeSession(s,"portuguese","pt-2","mission",at+5000);
    expect(subjectXp(s,"portuguese")-first).toBe(subjectSessionXp("training",answered,2));
  });
});

describe("nenhum ecrã mostra XP somado entre disciplinas",()=>{
  it("a Conta mostra o XP de cada disciplina escolhida, sem total nem índice só de Matemática",()=>{
    const source=read("app/components/AccountCloud.js");
    expect(source).not.toMatch(/\{s\.xp\}/u);
    expect(source).not.toMatch(/Number\(state\.xp\)/u);
    expect(source).toMatch(/accountSummarySubjects\(s\)\.map\(id=><div key=\{id\}><b>\{subjectXp\(s,id\)\}<\/b><span>XP em \{subjectLabel\(id\)\}/u);
    // A preparação de cada disciplina vive no Progresso; na Conta era sempre a de Matemática A.
    expect(source).not.toMatch(/prepIndex|measuredThemes/u);
  });

  it("a área dos pais mostra o XP de cada disciplina e não um total",()=>{
    const source=read("app/components/SecondaryScreensLegacy.js");
    expect(source).not.toMatch(/weeklyXp\b/u);
    expect(source).not.toMatch(/row\?\.xp/u);
    expect(source).not.toMatch(/XP total/u);
    expect(source).toMatch(/weeklyXpBySubject\.map/u);
  });

  it("nenhum crédito de XP escreve diretamente no total antigo",()=>{
    for(const path of ["app/clientApp.js","app/lib/engine.js","app/lib/mathFullExam.js","app/lib/subjectProgress.js"]){
      const source=read(path);
      expect(source,path).not.toMatch(/xp:\s*\(?\s*(?:prev|s|state|completed)\??\.xp/u);
    }
  });
});
