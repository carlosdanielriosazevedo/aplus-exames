import {describe,expect,it} from "vitest";
import {CONSTRUCTED_RESPONSE_BANK,gradeResponse,stepFeedback as gradedFeedback} from "../../app/lib/constructedResponse.js";
import {MATH_FULL_EXAM_BLUEPRINTS} from "../../app/data/mathFullExams.js";
import {stepFeedback,stepOutcome} from "../../app/lib/constructedResponseView.js";
import {cleanMathPunctuation} from "../../app/lib/mathWriting.js";
import {CORRECT_ANSWERS} from "./mathCorrectAnswers.fixture.mjs";

const examItems=node=>!node||typeof node!=="object"?[]:Array.isArray(node.response?.steps)&&node.id?[node]:Object.values(node).flatMap(examItems);
const ITEMS=new Map([...CONSTRUCTED_RESPONSE_BANK,...examItems(MATH_FULL_EXAM_BLUEPRINTS)].filter(item=>item.response?.steps).map(item=>[item.id,item]));
const STEPS=[...ITEMS.values()].flatMap(item=>item.response.steps.filter(spec=>spec.type!=="text").map(spec=>({item,spec})));
function grade(itemId,stepId,text){
  return gradeResponse(ITEMS.get(itemId),{steps:{[stepId]:text}}).stepResults.find(row=>row.stepId===stepId);
}
const zero="CRV2-10FUN-STEPS-1",derivative="CRV2-11CD-STEPS-1",mean="MFE1-10EST-MEDIA";

it("resposta exata do testador: 10/10 na equação e 15/15 no valor",()=>{
  const result=gradeResponse(ITEMS.get(zero),{steps:{equation:"3x-12 =.  0\n<=> 3x = 12 <=>\nx= 4",value:"4"}});
  expect(result.stepResults.slice(0,2).map(row=>row.points)).toEqual([10,15]);
});

describe("resoluções certas",()=>{
  it.each(CORRECT_ANSWERS)("$itemId/$stepId",({itemId,stepId,answers})=>{
    for(const answer of answers){
      const row=grade(itemId,stepId,answer);
      expect([row.points,row.status],answer).toEqual([row.maxPoints,"correct"]);
    }
  });
});

// Critérios gerais da prova 635: https://iave.pt/wp-content/uploads/2026/06/EX-MatA635-F1-2026-CC-VD_net.pdf
describe("um engano provado tira 1 ponto à etapa onde acontece",()=>{
  it.each([
    // situação 8, com o resultado certo
    [mean,"missing","x=50−32=8",5,"«50−32» é 18, não 8"],
    [zero,"value","x=13/3=4",14,"«13/3» é cerca de 4,3333, não 4"],
    [zero,"value","3x=13 ⇔ x=4",14,"«3x=13» não dá x=4"],
    [zero,"value","2×3=7\nx=4",14,"«2×3» é 6, não 7"],
    [zero,"equation","3x+12=0 ⇔ 3x−12=0",9,"«3x+12=0» não é equivalente a «3x−12=0»"],
    [derivative,"derivative","f′(x)=3x²−2x=3x²−2",14,"«3x²−2x» não é igual a «3x²−2»"],
    ["CRV2-10GA-VET-STEPS-1","length","|AB|=√(3²+4²)=√24=5",10,"«√24» é cerca de 4,899, não 5"],
    ["CRV2-12FCONT-STEPS-1","factorization","x²+9=(x−3)(x+3)",9,"«x²+9» não é igual a «(x−3)(x+3)»"],
    ["CRV2-12EXPL-LOG-STEPS-1","domain","x+1>0 ⇔ x>1",7,"«x+1>0» não é equivalente a «x>1»"],
    ["MFE2-12FCD-MINIMO","derivative","f′(x)=2−2/x=(x−2)/x",4,"«2−2/x» não é igual a «(x−2)/x»"],
    ["MFE1-12CPLX-QUOCIENTE","modulus","|z|=√(2+4)=√5",4,"«√(2+4)» é cerca de 2,4495, não √5"],
    // situação 7, um número ou sinal mal copiado no nome
    [derivative,"value","f′(3)=3×2²−2=10",11,"escreveste «f′(3)» em vez de «f′(2)»"],
    ["CRV2-12CPLX-POW-STEPS-1","algebraic","z⁴=8i",9,"escreveste «z⁴» em vez de «z³»"]
  ])("%s/%s: «%s» → %i",(itemId,stepId,text,points,note)=>{
    const row=grade(itemId,stepId,text);
    expect(row).toMatchObject({points,status:"partial",correct:false,classificationConfidence:"high",slips:[note]});
    expect(row.iaveSituation).toMatch(/Situação [78]/);
    expect(stepFeedback(row)).toBe(`O resultado está certo, mas há um engano no caminho: ${note}. Perdes 1 ponto, como no exame nacional.`);
    expect(gradedFeedback(row)).toBe(stepFeedback(row));
    expect(stepOutcome(row)).toEqual({className:"partial",mark:"◐"});
  });
  it.each([
    [zero,"value","x=12/3=5",14,"«12/3» é 4, não 5"],
    [zero,"value","3x=12 ⇔ x=12/3 ⇔ x=5",14,"«12/3» é 4, não 5"],
    [derivative,"value","f′(2)=3×2²−2=12−2=11",11,"«12−2» é 10, não 11"],
    ["CRV2-10GA-VET-STEPS-1","vector","AB=(4−1,6−2)=(3,5)",9,"«(4−1,6−2)» não é igual a «(3,5)»"],
    ["MFE1-11SUC-PG","ratioCube","r³=162/6=37",3,"«162/6» é 27, não 37"]
  ])("só o último resultado falha: %s/%s «%s» → %i",(itemId,stepId,text,points,note)=>{
    const row=grade(itemId,stepId,text);
    expect(row).toMatchObject({points,status:"partial",slips:[note]});
    expect(stepFeedback(row)).toBe(`O caminho está certo, mas o último resultado não: ${note}. Perdes 1 ponto, como no exame nacional.`);
  });
  it("dois enganos diferentes tiram 2 pontos; o mesmo engano repetido tira 1",()=>{
    expect(grade(mean,"missing","6+7+9+10=33 ⇔ x=50−32=8")).toMatchObject({points:4});
    expect(grade(mean,"missing","x=50−32=8").points).toBe(5);
    expect(grade(zero,"value","3x=13 ⇔ x=13/3 ⇔ x=4").points).toBe(14);
    expect(grade(derivative,"derivative","f′(x)=3x²−2x=x(3x−2)=3x²−2").points).toBe(14);
  });
  it("não depende de o ponto ser decimal ou sinal de vezes",()=>{
    expect(grade(derivative,"value","f′(2)=3.5−2=10").points).toBe(11);
    expect(grade(derivative,"value","f′(2)=3.4−2=10").points).toBe(12);
  });
  it("um arredondamento a meio do cálculo não é um engano",()=>{
    for(const text of ["1000×1,4026=1402,5517307","1000×1,40255=1402,5517307"])expect(grade("CRV2-12EXPL-MOD-STEPS-1","raw",text).points,text).toBe(12);
    expect(grade("MFE2-12IE-INTERVALO","lower","85−2,94=72,06").points).toBe(1);
  });
});

describe("cada etapa vale pelo que pede",()=>{
  it.each([
    [zero,"equation","3x−12=0 ⇔ x=5"],[zero,"equation","3x−12=0 ⇔ 3x=−12 ⇔ x=−4"],
    [derivative,"derivative","f′(x)=3x²−2 ⇔ f′(2)=11"],["CRV2-10FUN-AFIM-STEPS-1","substitution","C(10)=4+1,5×10=20"]
  ])("o que vem depois é da etapa seguinte: %s/%s «%s»",(itemId,stepId,text)=>{
    const row=grade(itemId,stepId,text);
    expect(row.points).toBe(row.maxPoints);
  });
  it.each([
    [zero,"equation","x=4"],[zero,"value","x=5"],[zero,"value","3x−12=0"],
    ["CRV2-10GS-BAR-STEPS-1","formula","G=(2,1)"],["CRV2-10FUN-AFIM-STEPS-1","substitution","19"],["CRV2-12INT-STEPS-1","barrow","1²/2+0²/2"],["CRV2-12INT-BARROW-STEPS-1","barrow","f(2)=7"],
    ["CRV2-12FCONT-ASS-STEPS-1","horizontal","S={2}"],["MFE2-12EXPL-SUBSTITUICAO","solution","y=2"],["MFE1-12MAT-TRANSFORMACOES","productRC","2x−y−1=0"]
  ])("sem o que a etapa pede, não pontua: %s/%s «%s»",(itemId,stepId,text)=>expect(grade(itemId,stepId,text)).toMatchObject({points:0,status:"incorrect"}));
  it("o nome de outra etapa da mesma pergunta é outra grandeza",()=>{
    expect(grade("CRV2-12RAE-STEPS-1","lower","1,42²=1,9881")).toMatchObject({points:0,reason:"wrong_quantity"});
    expect(grade("CRV2-12CPLX-MOD-STEPS-1","sum","|z|=25").points).toBe(0);
  });
  // Situação 16: sem unidade, nada se perde. Com a unidade errada, o número conta e sai 1 ponto do total.
  it("a unidade é a da grandeza pedida",()=>{
    for(const text of ["J=50 €","J=50","50 euros"])expect(grade("CRV2-10FIN-STEPS-1","interest",text)).toMatchObject({points:12,reason:null});
    expect(grade("CRV2-10FUN-AFIM-STEPS-1","value","19 km")).toMatchObject({points:13,reason:"formal_notation_error",wrongUnit:{typed:"km",meant:"€"}});
    expect(grade("CRV2-11TRIG-MOD-STEPS-1","height","h=20 cm")).toMatchObject({points:10,reason:"formal_notation_error",wrongUnit:{typed:"cm",meant:"m"}});
    for(const [id,step,text] of [["CRV2-11TRIG-MOD-STEPS-1","height","21 cm"],["CRV2-10FUN-AFIM-STEPS-1","value","18 €"],["CRV2-10FIN-STEPS-1","interest","50%"]])expect(grade(id,step,text).points).toBe(0);
  });
});

describe("duas respostas diferentes contradizem-se",()=>{
  it.each([
    [zero,"value","x=4 ⇔ x=5"],[zero,"value","x=5 ⇔ x=4"],[zero,"value","x=5 ou x=4"],[zero,"value","x=5, x=4"],[zero,"value","x=5,x=4"],[mean,"missing","x=18=8"],
    [derivative,"derivative","f′(x)=3x²+2\nf′(x)=3x²−2"],["CRV2-10GA-VET-STEPS-1","vector","AB=(4,3) ⇔ AB=(3,4)"],["MFE1-12EXPL-LOGEQ","solution","x=0,x=2"]
  ])("%s/%s: «%s»",(itemId,stepId,text)=>expect(grade(itemId,stepId,text)).toMatchObject({points:0,status:"incorrect",reason:"conflicting_results"}));
  it("escolher uma das soluções da equação não é contradição",()=>expect(grade(zero,"value","x=4 ∨ x=−4 ⇔ x=4").points).toBe(15));
  it("sem se saber qual delas vale, fica por classificar",()=>{
    expect(grade(zero,"value","x=4\n5")).toMatchObject({points:0,status:"needs_review"});
    expect(grade("CRV2-12EXPL-LOG-STEPS-1","domain","x>1\nx>2")).toMatchObject({points:0,status:"needs_review"});
  });
  it("em todas as etapas que pedem um número, juntar outro valor nunca dá pontos",()=>{
    for(const {item,spec} of STEPS.filter(({spec})=>spec.type==="numeric")){
      const name=String(spec.expected).includes("=")?`${String(spec.expected).split("=")[0]}=`:"";
      for(const text of [`${spec.expected}\n${name}987654`,`${name}987654\n${spec.expected}`])expect(grade(item.id,spec.id,text).points,`${item.id}/${spec.id}: ${text}`).toBe(0);
    }
  });
});

describe("o que não se consegue ler",()=>{
  it("não desconta, mas a app di-lo quando há números por conferir",()=>{
    const row=grade(derivative,"derivative","f′(x)=(x³−2x+1)′=3x²−2");
    expect(row).toMatchObject({points:15,correct:true,unverifiedSteps:true});
    expect(stepFeedback(row)).toBe("Tens aqui o que a etapa pede. O corretor não conseguiu ler todos os passos.");
    // Conferido por cálculo, ou uma fórmula sem contas onde se possa errar: sem aviso.
    for(const text of ["3x=12 ⇔ x=4","f(x)=0 ⇔ x=4"])expect(grade(zero,"value",text).unverifiedSteps,text).toBeUndefined();
    expect(grade("CRV2-10GA-STEPS-1","slope","m=Δy/Δx=2/4=1/2").unverifiedSteps).toBeUndefined();
  });
  it("uma resposta enorme não bloqueia o corretor",()=>{
    for(const text of ["a=b\n".repeat(400),"x="+"4=".repeat(900)+"4","(".repeat(1900),"√".repeat(1900)]){
      const start=performance.now();
      expect(grade(zero,"value",text).points).toBeLessThanOrEqual(15);
      expect(performance.now()-start).toBeLessThan(1500);
    }
  });
});

describe("igualdades encadeadas que não o são",()=>{
  const item={id:"q",points:20,response:{type:"stepwise",steps:[
    {id:"a",label:"1. Soma",type:"numeric",points:10,value:12,expected:"S=12"},
    {id:"b",label:"2. Total",type:"numeric",points:10,value:20,expected:"T=20"}
  ]}};
  it("a etapa fica certa e o ponto sai do total, uma só vez (situação 18)",()=>{
    const result=gradeResponse(item,{steps:{a:"S=4+3=7+5=12",b:"T=12+3=15+5=20"}});
    expect(result.stepResults.map(row=>row.points)).toEqual([10,10]);
    expect(result).toMatchObject({points:19,globalPenalty:1,status:"partial"});
    expect(stepFeedback(result.stepResults[0])).toBe("O resultado está certo, mas juntaste contas diferentes na mesma igualdade: «4+3» é 7, não 12. Escreve uma conta de cada vez. Perdes 1 ponto no total da pergunta, como no exame nacional.");
  });
});

describe("resolução num só campo",()=>{
  it("o mesmo engano desconta o mesmo ponto",()=>{
    const result=gradeResponse(ITEMS.get(mean),{working:"5×8=40\nx=50−32=8"});
    expect(result.stepResults.map(row=>row.points)).toEqual([4,5]);
  });
});

describe("pontuação solta do teclado do telemóvel",()=>{
  it("tira o ponto do duplo espaço e o ponto final, sem tocar nos decimais",()=>{
    expect(cleanMathPunctuation("3x-12 =.  0")).toBe("3x-12 = 0");
    expect(cleanMathPunctuation("x=4.")).toBe("x=4");
    for(const text of ["1.5","1,5","x=.5","2. 5","(2, -1)","A=3; B=1"])expect(cleanMathPunctuation(text)).toBe(text);
  });
  it("números em linhas diferentes não se colam",()=>expect(grade("CRV2-12CPLX-MOD-STEPS-1","sum","2\n5").points).toBe(0));
  it("«4.» conta como 4",()=>expect(grade(zero,"value","4.").points).toBe(15));
});

it("repetir a resposta certa em duas linhas nunca a torna errada",()=>{
  for(const {item,spec} of STEPS){
    if(!grade(item.id,spec.id,spec.expected).correct)continue;
    expect(grade(item.id,spec.id,`${spec.expected}\n${spec.expected}`).correct,`${item.id}/${spec.id}`).toBe(true);
  }
});
