import {describe,it,expect} from "vitest";
import {MATH_FULL_EXAM_2_CONSTRUCTED} from "../../app/data/mathFullExamModel2.js";
import {MATH_FULL_EXAM_CONSTRUCTED} from "../../app/data/mathFullExamModel1.js";
import {gradeResponse} from "../../app/lib/constructedResponse.js";
import {equivalentPolynomialEquation} from "../../app/lib/polynomial.js";

// Segunda revisão por IA do Modelo 2 (PR #548, 2026-12-05): cada caso de Matemática A
// reportado é reproduzido com a resposta exata do revisor.
const item=id=>MATH_FULL_EXAM_2_CONSTRUCTED.find(row=>row.id===id);
const stepPoints=(id,stepId,value)=>gradeResponse(item(id),{steps:{[stepId]:value}}).stepResults.find(row=>row.stepId===stepId);
const points=(id,stepId,value)=>stepPoints(id,stepId,value).points;
const max=(id,stepId)=>item(id).response.steps.find(step=>step.id===stepId).points;

describe("Matemática A · Modelo 2 · textos indicativos sem a resposta",()=>{
  it("#21 #25 #39 nenhum texto indicativo contém valores do exercício",()=>{
    const placeholders=id=>item(id).response.steps.map(step=>step.placeholder).join(" ");
    expect(placeholders("MFE2-12PROB-DADO")).not.toMatch(/5\/6|\(5\/6\)|625|671/u);
    expect(placeholders("MFE2-12FCD-MINIMO")).not.toMatch(/f\(2\)/u);
    expect(placeholders("MFE2-12IE-INTERVALO")).not.toMatch(/72|77/u);
  });
  it("no Modelo 1, os textos indicativos também deixam de mostrar a operação ou o ponto crítico",()=>{
    const all=MATH_FULL_EXAM_CONSTRUCTED.flatMap(row=>row.response?.steps||[]).map(step=>step.placeholder).join(" ");
    expect(all).not.toMatch(/20C3|8C2×12C1|5×8|r³|\(1\+3i\)\(1\+i\)|f\(1\)=/u);
  });
});

describe("Matemática A · Modelo 2 · casos do revisor",()=>{
  it("#22 uma fração redutível na forma pedida irredutível perde 1 ponto (Situação 12)",()=>{
    const row=stepPoints("MFE2-12PROB-DADO","atLeastOne","1342/2592");
    expect(row.reason).toBe("wrong_final_form");
    expect(row.points).toBe(max("MFE2-12PROB-DADO","atLeastOne")-1);
    expect(points("MFE2-12PROB-DADO","atLeastOne","671/1296")).toBe(6);
    expect(points("MFE2-12PROB-DADO","atLeastOne","P(A)=1−625/1296=671/1296")).toBe(6);
    // Modelo 1: a mesma regra no item de probabilidade.
    const m1=MATH_FULL_EXAM_CONSTRUCTED.find(row=>row.response?.steps?.some(step=>step.id==="probability"));
    const m1Row=gradeResponse(m1,{steps:{probability:"56/190"}}).stepResults.find(row=>row.stepId==="probability");
    expect(m1Row.reason).toBe("wrong_final_form");
  });

  it("#23 identifica o acontecimento por palavras",()=>{
    expect(points("MFE2-12PROB-DADO","none","P(não sair 6 em nenhum)=625/1296")).toBe(5);
    expect(points("MFE2-12PROB-DADO","single","P(não sair 6)=5/6")).toBe(4);
    expect(points("MFE2-12PROB-DADO","none","P(não sair 6 em nenhum)=1/1296")).toBe(0);
  });

  it("#24 aceita equações equivalentes em y e recusa a que ainda está em x",()=>{
    for(const value of ["(y−4)(y+1)=0","y²=3y+4","y^2-3y-4=0","2y^2-6y-8=0","-y^2+3y+4=0"]){
      expect(points("MFE2-12EXPL-SUBSTITUICAO","quadratic",value),value).toBe(5);
    }
    for(const value of ["(2^x)²−3·2^x−4=0","(y-4)(y-1)=0"]){
      expect(points("MFE2-12EXPL-SUBSTITUICAO","quadratic",value),value).toBe(0);
    }
    // «+4» por «−4» é um sinal do enunciado mal copiado (situação 6): a etapa conta e perde-se
    // 1 ponto no total.
    const copied=gradeResponse(item("MFE2-12EXPL-SUBSTITUICAO"),{steps:{quadratic:"y^2-3y+4=0"}});
    expect(copied.stepResults[0]).toMatchObject({points:5,correct:false,reason:"copied_data_error"});
    expect(copied.points).toBe(4);
  });

  it("#26 aceita −2/x+1 e 2(1−ln(2))",()=>{
    expect(points("MFE2-12FCD-MINIMO","derivative","−2/x+1")).toBe(5);
    expect(points("MFE2-12FCD-MINIMO","derivative","f'(x)=-2/x+1")).toBe(5);
    expect(points("MFE2-12FCD-MINIMO","minimum","2(1−ln(2))")).toBe(6);
    expect(points("MFE2-12FCD-MINIMO","minimum","f(2)=2(1-ln2)")).toBe(6);
  });

  it("#27 aceita 2·2+k com ou sem f(2)=",()=>{
    for(const value of ["2·2+k","f(2)=2·2+k","2×2+k"])expect(points("MFE2-12FCONT-CONTINUIDADE","value",value),value).toBe(4);
  });

  it("#28 aceita o ponto e vírgula no conjunto-solução e a igualdade entre módulos",()=>{
    expect(points("MFE2-12CPLX-EQUACAO","roots","S={2+3i;2−3i}")).toBe(6);
    expect(points("MFE2-12CPLX-EQUACAO","modulus","|z₁|=|z₂|=√13")).toBe(5);
  });

  it("#29 o enunciado pede a expressão geral das primitivas",()=>{
    expect(item("MFE2-12INT-PRIMITIVA").q).toContain("expressão geral das primitivas");
  });

  it("#30 aceita «C∈ℝ» e qualquer ordem das parcelas",()=>{
    for(const value of ["F(x)=e^x+x²+C, C∈ℝ","F(x)=e^x+x^2+C, C ∈ ℝ","C+x^2+e^x","x²+C+e^x"]){
      expect(points("MFE2-12INT-PRIMITIVA","general",value),value).toBe(4);
    }
    for(const value of ["F(x)=2+e^x+x²","x^2+2+e^x"])expect(points("MFE2-12INT-PRIMITIVA","particular",value),value).toBe(4);
  });

  it("#31 o integral sem limites deixa de valer; a cadeia de Barrow passa a valer",()=>{
    expect(points("MFE2-12INT-PRIMITIVA","integral","∫f(x) dx=e")).toBe(0);
    for(const value of ["∫₀¹ f(x) dx=F(1)−F(0)=e","e","∫₀¹ f(x) dx=e","∫_0^1 f(x) dx=[e^x+x^2]_0^1=e","F(1)-F(0)=e"]){
      expect(points("MFE2-12INT-PRIMITIVA","integral",value),value).toBe(7);
    }
  });

  it("#32 a equação reduzida (método pedido) tem cotação própria",()=>{
    const grade=gradeResponse(item("MFE2-10GA-CIRCUNFERENCIA"),{steps:{centre:"(2,-3)",radius:"5"}});
    expect(grade.points).toBe(6);
    expect(points("MFE2-10GA-CIRCUNFERENCIA","reduced","(x−2)²+(y+3)²=25")).toBe(4);
  });

  it("#33 aceita a cadeia r=√25=5 e recusa cadeias contraditórias",()=>{
    expect(points("MFE2-10GA-CIRCUNFERENCIA","radius","r=√25=5")).toBe(3);
    const contradiction=stepPoints("MFE2-10GA-CIRCUNFERENCIA","radius","r=25=5");
    expect(contradiction.points).toBe(0);
    expect(contradiction.reason).toBe("conflicting_results");
  });

  it("#34 a fração por simplificar perde 1 ponto e a orientação de sinais trocada é aceite",()=>{
    const incomplete=stepPoints("MFE2-11FUN-INEQUACAO","reduced","(2x−1−(x+1))/(x+1)≥0");
    expect(incomplete.reason).toBe("incomplete_step");
    expect(incomplete.points).toBe(3);
    expect(points("MFE2-11FUN-INEQUACAO","reduced","(2−x)/(−x−1)≥0")).toBe(4);
  });

  it("#35 aceita parênteses nos extremos abertos",()=>{
    expect(points("MFE2-11FUN-INEQUACAO","solution","(-∞,-1)∪[2,+∞)")).toBe(6);
  });

  it("#36 o enunciado admite a distribuição normal",()=>{
    expect(item("MFE2-12IE-INTERVALO").q).toContain("distribuição normal");
  });

  it("#38 aceita valores em gramas",()=>{
    expect(points("MFE2-12IE-INTERVALO","standardError","1,5 g")).toBe(3);
    expect(points("MFE2-12IE-INTERVALO","margin","2,94 g")).toBe(3);
    expect(points("MFE2-12IE-INTERVALO","lower","72,06 g")).toBe(2);
    expect(points("MFE2-12IE-INTERVALO","upper","77,94 g")).toBe(2);
    expect(points("MFE2-12IE-INTERVALO","lower","75−2,94=72,06 g")).toBe(2);
  });
});

describe("equações polinomiais equivalentes",()=>{
  it("compara de forma exata, a menos de um fator não nulo",()=>{
    expect(equivalentPolynomialEquation("(y-4)(y+1)=0","y^2-3y-4=0","y")).toBe(true);
    expect(equivalentPolynomialEquation("y^2=3y+4","y^2-3y-4=0","y")).toBe(true);
    expect(equivalentPolynomialEquation("y^2+3y-4=0","y^2-3y-4=0","y")).toBe(false);
    expect(equivalentPolynomialEquation("(2^x)^2-3*2^x-4=0","y^2-3y-4=0","y")).toBe(false);
    expect(equivalentPolynomialEquation("0=0","y^2-3y-4=0","y")).toBe(false);
  });
});
