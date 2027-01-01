import {describe,expect,it} from "vitest";
import {wrongLines} from "../../app/lib/lineChecks.js";

const notes=(text,options)=>wrongLines(text.split("\n"),options).map(({note})=>note);
// Só conta o que se prova: dois valores diferentes na mesma igualdade, uma solução que não resolve a equação…
describe("enganos que se veem numa linha",()=>{
  it.each([
    ["3+9×2=3+16=19",{},"«3+9×2» é 21, não 3+16"],
    ["3×π/6=π/3",{},"«3×π/6» é π/2, não π/3"],
    ["1402,55≈1503",{},"«1402,55» não arredonda para «1503»"],
    ["x-2=1 ou x-2=-1\nx=4 ou x=1",{},"«x=4 ou x=1» não resolve «x-2=1 ou x-2=-1»"],
    ["x=π/6 ou x=5π/6\nS={π/6;6π/6}",{},"«S={π/6;6π/6}» não são as soluções que encontraste"],
    ["(x³+2x)'=3x²-2",{},"a derivada de «x³+2x» não é «3x²-2»"],
    ["f(x)=x²-5x+1",{statement:"Considera f(x)=x²−4x+1."},"escreveste «f(x)=x²-5x+1», mas é «x²−4x+1»"],
    ["t: y=2(x-1)+1=2x-2",{},"«2(x-1)+1» não é igual a «2x-2»"],
    ["G((0+6+0)/3; (0+0+3)/3)\nG(3; 1)",{},"«((0+6+0)/3; (0+0+3)/3)» não é igual a «(3; 1)»"],
    ["u10=3+18=21\nR: 20",{},"respondeste 20, mas antes tinhas 21"]
  ])("«%s»",(text,options,note)=>{expect(notes(text,options)).toEqual([note])});
  // Não saber uma regra não é um engano na conta: nunca se corrige o número (singleSlip.js).
  it("distingue uma regra errada de um engano",()=>{
    expect(wrongLines(["√(3²+4²)=3+4"])[0].kind).toBe("concept");
    expect(wrongLines(["√(9+16)=√26"])[0].kind).toBe("calculation");
  });
});
describe("o que está certo, ou não se consegue ler, não desconta",()=>{
  it.each([
    ["16/3=5,33"],["4800:3=1600"],["S={1,3}"],["há 5 bolas, das quais 3 são vermelhas"],["f(3)=3²-4×3+1=-2 em x=3"],["m=Δy/Δx"],["F(2)-F(0)=4/2-0=2 u.a."],["y=2x+b\n1=2+b\nb=-1"],["∫₀² x dx=[x²/2]₀²=2"]
  ])("«%s»",text=>{expect(notes(text,{statement:"Considera f(x)=x²−4x+1."})).toEqual([])});
});
