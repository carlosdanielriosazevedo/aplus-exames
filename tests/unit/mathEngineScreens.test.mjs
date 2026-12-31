import {readFileSync} from "node:fs";
import {describe,expect,it} from "vitest";
import {MATH_ENGINE_SCREENS,screenNeedsMathEngine} from "../../app/lib/mathEngineScreens.js";

const OTHER_SUBJECTS=["portuguese","physics-chemistry-a"];

describe("ecrãs que precisam do motor de Matemática A",()=>{
  it("a Área dos Pais precisa sempre, seja qual for a disciplina ativa",()=>{
    for(const subject of ["math-a",...OTHER_SUBJECTS,null,undefined])expect(screenNeedsMathEngine("parent",subject)).toBe(true);
  });
  it("com Matemática A (ou sem disciplina) ativa, todos os ecrãs da lista precisam",()=>{
    for(const screen of MATH_ENGINE_SCREENS){
      expect(screenNeedsMathEngine(screen,"math-a")).toBe(true);
      expect(screenNeedsMathEngine(screen,null)).toBe(true);
    }
  });
  it("com Português ou FQ A, só ficam de fora os ecrãs que essas disciplinas têm como seus",()=>{
    for(const subject of OTHER_SUBJECTS){
      const skipped=[...MATH_ENGINE_SCREENS].filter(screen=>!screenNeedsMathEngine(screen,subject));
      expect(skipped.sort()).toEqual(["diag","exams","home","progress","trainingSetup"]);
    }
  });
  it("ecrãs sem Matemática A não descarregam o motor",()=>{
    for(const screen of ["welcome","account","ranking","train","reviewMatter"])expect(screenNeedsMathEngine(screen,"math-a")).toBe(false);
  });
  it("o carregamento e o ecrã de espera usam a mesma regra",()=>{
    const source=readFileSync(new URL("../../app/clientApp.js",import.meta.url),"utf8");
    expect(source).toContain("if(!hydrated||!screenNeedsMathEngine(screen,s.activeSubjectId)){");
    expect(source).toContain("const mathSurface=screenNeedsMathEngine(screen,s.activeSubjectId);");
  });
});
