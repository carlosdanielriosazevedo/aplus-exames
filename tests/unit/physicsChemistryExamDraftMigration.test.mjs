import {afterEach,beforeEach,describe,expect,it} from "vitest";
import {PHYSICS_CHEMISTRY_A_FULL_EXAMS} from "../../app/data/physicsChemistryExams.js";
import {loadPhysicsChemistryExamDraft,hasPhysicsChemistryExamDraft} from "../../app/lib/physicsChemistryExamDraft.js";
import {migratePhysicsChemistryExamDraft} from "../../app/lib/physicsChemistryExamDraftMigration.js";

const {blueprint}=PHYSICS_CHEMISTRY_A_FULL_EXAMS.find(row=>row.examId==="fqa-full-715");
const ids=[...blueprint.mandatoryItems,...blueprint.optionalItems].map(item=>item.id);
const before=ids.map(id=>id==="FQA-C-WAV-01"?"FQA-R-WAV-01":id);
const KEY="applus:fqa-exam-draft:v1:fqa-full-715";
const draft=extra=>({version:1,examId:"fqa-full-715",itemIds:before,index:7,answers:{"FQA-AUTH-ELEM-G1":2,"FQA-C-ELEM-01":{steps:{n:{work:"5,4/27",result:"0,2",unit:"mol"}}},"FQA-R-WAV-01":"Repetir medições"},startedAt:111,review:false,rubricAssessments:{"FQA-R-WAV-01":{c1:{status:"observed"}}},markedForReview:["FQA-R-WAV-01","FQA-C-MEC-01"],updatedAt:222,...extra});

describe("FQ A · Modelo 1 deixado a meio antes de mudar a composição",()=>{
  let store;
  beforeEach(()=>{store=new Map();globalThis.window={localStorage:{getItem:key=>store.get(key)??null,setItem:(key,value)=>store.set(key,String(value)),removeItem:key=>store.delete(key)}}});
  afterEach(()=>{delete globalThis.window});

  it("continua a abrir, com as respostas às outras perguntas, a posição e o tempo",()=>{
    store.set(KEY,JSON.stringify(draft()));
    expect(loadPhysicsChemistryExamDraft("fqa-full-715",ids)).toBe(null);
    expect(migratePhysicsChemistryExamDraft("fqa-full-715",ids)).toBe(true);
    const restored=loadPhysicsChemistryExamDraft("fqa-full-715",ids);
    expect(restored).toMatchObject({index:7,startedAt:111,updatedAt:222,markedForReview:["FQA-C-MEC-01"],rubricAssessments:{}});
    expect(Object.keys(restored.answers)).toEqual(["FQA-AUTH-ELEM-G1","FQA-C-ELEM-01"]);
    // Só há trabalho a fazer uma vez.
    expect(migratePhysicsChemistryExamDraft("fqa-full-715",ids)).toBe(false);
  });
  it("não mexe num exame com a composição atual, noutro exame, nem num rascunho que não conhece",()=>{
    for(const [examId,stored] of [["fqa-full-715",draft({itemIds:ids})],["fqa-full-715",draft({itemIds:["X",...before.slice(1)]})],["fqa-full-715",{version:2}]]){
      const raw=JSON.stringify(stored);store.set(KEY,raw);
      expect(migratePhysicsChemistryExamDraft(examId,ids)).toBe(false);
      expect(store.get(KEY)).toBe(raw);
    }
    store.set(KEY,JSON.stringify(draft()));
    expect(migratePhysicsChemistryExamDraft("fqa-full-715-2",ids)).toBe(false);
    store.set(KEY,"{estragado");
    expect(migratePhysicsChemistryExamDraft("fqa-full-715",ids)).toBe(false);
    expect(hasPhysicsChemistryExamDraft("fqa-full-715")).toBe(true);
  });
});
