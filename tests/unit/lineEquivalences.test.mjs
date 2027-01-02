import {describe,expect,it} from "vitest";
import {inconsistentLine,inconsistentStatement} from "../../app/lib/lineEquivalences.js";

// Só se desconta o que se prova: uma linha que contradiz a de trás, ou que não pode ser verdade.
describe("duas afirmações que não podem ser as duas verdade",()=>{
  it.each([
    ["x-1>0 <=> x<1","","«x-1>0» não dá «x<1»"],["x<-1 ou x≥2 <=> x<-1 ou x>2","","«x<-1 ou x≥2» não dá «x<-1 ou x>2»"],["x>0 logo x>1","","«x>0» não dá «x>1»"],
    ["a derivada de x³ é 4x²","","a derivada de «x³» não é «4x²»"],
    ["3, 5, 8, 9, 11","os primeiros termos de uma progressão aritmética","na sequência «3, 5, 8, 9, 11», o termo 8 não está certo"],
    ["B: 2800; 1300; 933; 700","pelo método de Hondt","«2800; 1300; 933; 700»: 2800 a dividir por 2 não é 1300"]
  ])("%s",(line,asked,note)=>{expect(inconsistentLine(line,asked)?.note).toBe(note)});
  it.each([
    ["x-1>0 <=> x>1",""],["x>1 logo x>0",""],["a derivada de x³ é 3x²",""],["a derivada de x³-2x é 3x²-2",""],["3, 5, 7, 9, 11","sucessão"],["3, 5, 8, 9, 11","uma lista qualquer"],["B: 2800; 1400; 933; 700","método de Hondt"]
  ])("«%s» está certo, ou não se pode saber",(line,asked)=>{expect(inconsistentLine(line,asked)||null).toBe(null)});
  it("uma reta ou uma circunferência diferente da que o aluno já tinha",()=>{
    expect(inconsistentStatement("y=2x+1",{curves:["y=2x-1"]})?.note).toBe("«y=2x+1» não é o mesmo que «y=2x-1»");
    expect(inconsistentStatement("(x-2)²+(y+1)²=16",{curves:["(x-2)²+(y+1)²=25"]})?.note).toBe("«(x-2)²+(y+1)²=16» não é o mesmo que «(x-2)²+(y+1)²=25»");
    for(const [same,curve] of [["y=2x-1","y=2x-1"],["y-1=2(x-1)","y=2x-1"],["(x-2)²+(y+1)²=25","(x-2)²+(y+1)²=25"]])expect(inconsistentStatement(same,{curves:[curve]})||null).toBe(null);
  });
  it("uma comparação ou uma igualdade falsa",()=>{
    expect(inconsistentStatement("1,9881<2<1,9")?.note).toBe("«2<1,9» não é verdade");
    expect(inconsistentStatement("f(2)=4+k=4-k")?.note).toBe("«4+k» não é igual a «4-k»");
    for(const right of ["1,41²<2<1,42²","10≠0"])expect(inconsistentStatement(right)||null).toBe(null);
  });
});
