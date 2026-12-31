import {describe,expect,it} from "vitest";
import {lettersIn,roundingSpread,sameValue,valuesOf} from "../../app/lib/mathReadings.js";

describe("duas escritas com o mesmo valor",()=>{
  it.each([
    ["√(4²+3²)","5"],["√25","5"],["sqrt(16+9)","5"],["2√5","√20"],["4!","4×3×2×1"],["5!/(2!3!)","10"],["20!/(3!17!)","1140"],["20C3","1140"],["²⁰C₃","1140"],["8C2×12C1","336"],
    ["cos(60°)","0,5"],["cos(π/3)","1/2"],["sen²(30°)","1/4"],["tg(45°)","1"],["log₂8","3"],["log2(8)","3"],["ln(e^2)","2"],["|3−4|","1"],["25%","0,25"],["10⁻²","0,01"],["2×−3","−6"],["−4²","−16"],["1,07^5*1000","1402,5517307"]
  ])("«%s» = «%s»",(a,b)=>expect(sameValue(a,b)).toBe(true));
  it.each([
    ["(x²−9)/(x−3)","x+3","x"],["1−2/x","(x−2)/x","x"],["(1−x)e^(−x)","e^−x−xe^−x","x"],["sen(2x)","2sen(x)cos(x)","x"],["3+2(n−1)","2n+1","n"],["(x−2)²+(y+1)²","x²−4x+4+y²+2y+1","xy"],
    ["(1+3i)(1+i)","−2+4i","i"],["2(cos(π/3)+i sen(π/3))","1+√3i","i"],["|2+3i|","√13","i"]
  ])("«%s» = «%s», com letras",(a,b,letters)=>expect(sameValue(a,b,{letters:[...letters]})).toBe(true));
});

describe("escritas ambíguas",()=>{
  // Uma só leitura certa basta para não ser um engano; para dar pontos conta só a normal.
  it.each([["√9/4","3/2"],["cos(60)","1/2"],["sen π/6","1/2"],["2^1/2","√2"],["1^2/2","1"]])("«%s» também se pode ler como «%s»",(a,b)=>{
    expect(sameValue(a,b)).toBe(true);
    expect(sameValue(a,b,{strict:true})).toBe(false);
  });
});

describe("prova de que são diferentes",()=>{
  it.each([["√25","4"],["√(2+4)","√5"],["5!","24"],["50−32","8"],["2,41²","1,9881"],["6!/(2!3!)","10"],["√(1−4)","√5"],["cos(π/3)","√3/2"]])("«%s» ≠ «%s»",(a,b)=>expect(sameValue(a,b)).toBe(false));
  it("basta um valor de x em que não coincidem",()=>{
    expect(sameValue("2−2/x","(x−2)/x",{letters:["x"]})).toBe(false);
    expect(sameValue("e^2x","e^x",{letters:["x","e"]})).toBe(false);
  });
});

describe("o que não se consegue ler não prova nada",()=>{
  it.each(["Δy/Δx","f(2)","u₁+3","cos⁻¹(4/9)","B−A","2+","","P(A∩B)","±2","1;2","∫x","C(5,2)","(1,7)+(2,5)","(".repeat(200)])("«%s»",text=>{
    expect(sameValue(text,"2")).toBe(null);
    expect(valuesOf(text)).toEqual([]);
  });
  it("«x2» e «F(2)» não são multiplicações",()=>{
    expect(sameValue("x2","2x",{letters:["x"]})).toBe(null);
    expect(sameValue("F(2)−F(0)","2F",{letters:["f"]})).toBe(null);
  });
  it("«C(5,2)» só é uma combinação quando a pergunta o permite",()=>{
    expect(sameValue("C(5,2)","10",{combinations:true})).toBe(true);
  });
});

it("as letras não incluem nomes de funções, π nem o C de «20C3»",()=>expect(lettersIn("2cos(x)+e^y+πr²+20C3")).toEqual(["x","e","y","r"]));
it("o arredondamento de 1,4026 muda «1000×1,4026» em 0,05",()=>{
  expect(roundingSpread("1000×1,4026")).toBeCloseTo(0.05,6);
  expect(roundingSpread("75−3")).toBe(0);
});
