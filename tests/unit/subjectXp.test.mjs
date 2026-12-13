import {readFileSync} from "node:fs";
import {describe,expect,it} from "vitest";
import {addSubjectXp,subjectXp,migrateSubjectXp,deriveLegacyXpBySubject,mergeXpBySubject,subjectSessionXp} from "../../app/lib/subjectXp.js";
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
    expect(subjectXp(s,"portuguese")).toBe(50);
    expect(subjectXp(s,"physics-chemistry-a")).toBe(50);
  });

  it("a sessão de PT/FQ regista o XP do dia na própria disciplina",()=>{
    const s=completeSession({xp:0,xpBySubject:{},subjectProgress:{},subjectProgressModelVersion:4},"portuguese","pt-day");
    const day=Object.values(s.engagement.days)[0];
    expect(day.xpBySubject).toEqual({portuguese:50});
    expect(day.xp).toBeUndefined();
  });

  it("estados antigos: PT e FQ recuperam o XP pelas sessões, Matemática fica com o resto",()=>{
    const legacy=completeSession(completeSession({xp:0,subjectProgress:{},subjectProgressModelVersion:4},"portuguese","pt-old"),"physics-chemistry-a","fq-old");
    const old={...legacy,xpBySubject:undefined,xp:legacy.xp+75,missionHistory:[{at:1,themeId:"10-func"}]};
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

describe("nenhum ecrã mostra XP somado entre disciplinas",()=>{
  it("a Conta mostra o XP da disciplina ativa, não o total",()=>{
    const source=read("app/components/AccountCloud.js");
    expect(source).not.toMatch(/\{s\.xp\}/u);
    expect(source).not.toMatch(/Number\(state\.xp\)/u);
    expect(source).toMatch(/XP em \{subjectLabel\(/u);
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
