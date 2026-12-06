import {afterEach,beforeEach,describe,expect,it,vi} from "vitest";
import {clearExamElapsed,loadExamElapsed,resumeExamElapsed,saveExamElapsed} from "../../app/lib/examClock.js";

// Decisão do product owner (2026-12-06): o relógio dos exames pausa quando o aluno
// sai, em todas as disciplinas. FQ A e Português guardam o tempo numa chave própria.
describe("relógio dos exames com pausa",()=>{
  let entries;
  beforeEach(()=>{
    entries=new Map();
    vi.stubGlobal("window",{localStorage:{
      getItem:key=>entries.get(key)??null,
      setItem:(key,value)=>entries.set(key,value),
      removeItem:key=>entries.delete(key)
    }});
  });
  afterEach(()=>vi.unstubAllGlobals());

  it("retoma com o tempo usado, e não com o tempo de relógio desde o início",()=>{
    const startedAt=Date.now()-2*86400000; // começou há dois dias
    saveExamElapsed("fqa:fqa-full-715",startedAt,600);
    expect(resumeExamElapsed("fqa:fqa-full-715",startedAt,Date.now())).toBe(600);
  });

  it("o tempo guardado só vale para a mesma tentativa",()=>{
    saveExamElapsed("pt:full-2",1000,900);
    expect(loadExamElapsed("pt:full-2",1000)).toBe(900);
    expect(loadExamElapsed("pt:full-2",2000)).toBeNull();
    expect(resumeExamElapsed("pt:full-2",2000,null)).toBe(0);
  });

  it("um exame começado antes da mudança usa o tempo até à última gravação do rascunho",()=>{
    const startedAt=1_000_000;
    expect(resumeExamElapsed("fqa:fqa-mini-1",startedAt,startedAt+25*60000)).toBe(1500);
    expect(resumeExamElapsed("fqa:fqa-mini-1",startedAt,undefined)).toBe(0);
  });

  it("apagar o relógio no fim da tentativa",()=>{
    saveExamElapsed("fqa:fqa-mini-1",5,30);
    clearExamElapsed("fqa:fqa-mini-1");
    expect(loadExamElapsed("fqa:fqa-mini-1",5)).toBeNull();
  });

  it("valores inválidos não estragam o relógio",()=>{
    entries.set("applus:exam-clock:v1:pt:mini-1","{lixo");
    expect(loadExamElapsed("pt:mini-1",1)).toBeNull();
    expect(saveExamElapsed("pt:mini-1",null,10)).toBe(false);
    saveExamElapsed("pt:mini-1",1,-50);
    expect(loadExamElapsed("pt:mini-1",1)).toBe(0);
  });
});
