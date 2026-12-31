import {describe,expect,it} from "vitest";
import {CONSTRUCTED_RESPONSE_BANK,gradeResponse,stepFeedback as gradedFeedback} from "../../app/lib/constructedResponse.js";
import {stepFeedback} from "../../app/lib/constructedResponseView.js";
import {polynomialFactorCount} from "../../app/lib/polynomial.js";

const item=CONSTRUCTED_RESPONSE_BANK.find(row=>row.id==="CRV2-12FCONT-STEPS-1");
const factorization=text=>gradeResponse(item,{steps:{factorization:text}}).stepResults.find(row=>row.stepId==="factorization");

// Até 2026-12-31 bastava copiar «x²−9» do enunciado para ter 10/10 em «Fatorização de x²−9».
describe("etapa que pede uma fatorização",()=>{
  it.each(["x²−9","x^2-9","(x²−9)","x*x-9","1(x²−9)","(2x²−18)/2","x²−3²","(x−3)²+6(x−3)","x(x−3)+3(x−3)"])("«%s» é equivalente, mas não está fatorizado: 0 pontos",text=>{
    expect(factorization(text)).toMatchObject({correct:false,points:0,status:"incorrect",reason:"not_factored"});
  });
  it.each(["(x−3)(x+3)","(x+3)(x-3)","(x-3)*(x+3)","(x − 3) · (x + 3)","((x-3)(x+3))","-(3-x)(x+3)","(2x−6)(x+3)/2","x²−9=(x−3)(x+3)","x²−9 = x²−3² = (x−3)(x+3)","x²-9\n= (x-3)(x+3)","x²−9 ⇔ (x−3)(x+3)"])("«%s» está fatorizado: 10 pontos",text=>{
    expect(factorization(text)).toMatchObject({correct:true,points:10,reason:null});
  });
  it.each(["(x−3)²","(x-9)(x+1)","x+3"])("«%s» não é equivalente: continua errado",text=>{
    expect(factorization(text)).toMatchObject({correct:false,points:0,reason:"incorrect"});
  });
  it("explica ao aluno o que falta, com o mesmo texto nos dois módulos",()=>{
    const row=factorization("x²−9");
    expect(stepFeedback(row)).toBe("«x²−9» é equivalente, mas ainda não está fatorizado: escreve-o como um produto de fatores.");
    expect(gradedFeedback(row)).toBe(stepFeedback(row));
    const diagnosis=gradeResponse(item,{steps:{factorization:"x²−9",simplification:"x+3"}}).errorDiagnosis;
    expect(diagnosis).toMatchObject({code:"not_factored",label:"Falta fatorizar"});
  });
  it("as outras etapas continuam a aceitar qualquer expressão equivalente",()=>{
    const derivative=CONSTRUCTED_RESPONSE_BANK.find(row=>row.id==="CRV2-12FCD-CHAIN-STEPS-1");
    const last=derivative.response.steps.at(-1);
    expect(last.expected).toBe("f′(x)=6x(x²+1)²");
    const graded=gradeResponse(derivative,{steps:{[last.id]:"6x^5+12x^3+6x"}}).stepResults.at(-1);
    expect(graded).toMatchObject({correct:true,points:last.points});
  });
});

describe("contagem de fatores",()=>{
  it.each([["x²−9",1],["(x−3)(x+3)",2],["2x(x+1)",2],["(x−1)³",3],["-(x-1)(x²+x+1)",2],["5",0],["x-x",0],["x/2",1],["(x+1)/(x-1)",null],["(x",null]])("%s → %s",(text,count)=>{
    expect(polynomialFactorCount(text)).toBe(count);
  });
});
