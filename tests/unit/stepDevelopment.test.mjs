import {describe,expect,it} from "vitest";
import {CONSTRUCTED_RESPONSE_BANK,gradeResponse} from "../../app/lib/constructedResponse.js";
import {cleanMathPunctuation} from "../../app/lib/stepDevelopment.js";

const zeroItem=CONSTRUCTED_RESPONSE_BANK.find(item=>item.response.steps[0].label==="1. Equação que permite determinar o zero");
const step=(type,expected,extra={})=>({id:"s",label:"Etapa",type,points:10,expected,...extra});
function grade(spec,text){
  const question={id:"q",points:10,response:{type:"stepwise",steps:[spec]}};
  return gradeResponse(question,{steps:{s:text}}).stepResults[0];
}
const equation=step("expression","3x−12=0",{accepted:["3x-12=0","0=3x-12"]});
const quadratic=step("expression","x²−5x+6=0",{accepted:["x^2-5x+6=0"]});
const value=step("numeric","x=4",{value:4});

describe("passos a mais numa etapa",()=>{
  it("resposta exata do testador: 10/10 na equação e 15/15 no valor",()=>{
    const [first,second]=zeroItem.response.steps;
    const result=gradeResponse(zeroItem,{steps:{[first.id]:"3x-12 =.  0\n<=> 3x = 12 <=>\nx= 4",[second.id]:"4"}});
    expect(result.stepResults[0]).toMatchObject({correct:true,points:10,reason:null});
    expect(result.stepResults[1]).toMatchObject({correct:true,points:15});
    expect(result.points).toBe(25);
  });
  it.each([
    [equation,"3x-12=0 ⇔ 3x=12 ⇔ x=12/3 ⇔ x=4"],
    [equation,"3x − 12 = 0 => x = 4."],
    [equation,"0=3x-12\n3*4-12=0"],
    [quadratic,"x²-5x+6=0 ⇔ (x-2)(x-3)=0 ⇔ x=2 ou x=3"],
    [quadratic,"x²-5x+6=0 ⇔ x=(5±1)/2 ⇔ x=3 ∨ x=2"],
    [quadratic,"x²-5x+6=0\nS={2;3}"],
    [value,"3x=12 ⇔ x=4"],
    [value,"3x-12=0\n3x=12\nx=4."],
    [step("expression","f′(x)=3x²−2",{accepted:["f'(x)=3x^2-2"]}),"f'(x)=3x²-2*1=3x²-2"],
    [step("expression","f′(2)=3×2²−2",{accepted:["3*2^2-2"]}),"f'(2)=3×2²−2=10"],
    [step("expression","uₙ=3+2(n−1)",{accepted:["u_n=3+2(n-1)"]}),"u_n=3+2(n-1)=2n+1"]
  ])("aceita quando tudo se confirma: %#",(spec,text)=>{
    expect(grade(spec,text)).toMatchObject({correct:true,points:10,answer:text});
  });
  it.each([
    [equation,"3x-12=0 ⇔ 3x=12 ⇔ x=5"],
    [equation,"3x-12=0\n3x+12=0"],
    [equation,"3x-12=0\n3*5-12=0"],
    [quadratic,"x²-5x+6=0 ⇔ x=2 ou x=4"],
    [value,"2x=10 ⇔ x=4"],
    [value,"x=4 ⇔ x=5"],
    [step("expression","f′(2)=3×2²−2",{accepted:["3*2^2-2"]}),"f'(2)=3×2²−2=12"]
  ])("uma contradição não pontua: %#",(spec,text)=>{
    expect(grade(spec,text)).toMatchObject({correct:false,points:0,status:"incorrect",reason:"conflicting_results"});
  });
  it.each([
    [quadratic,"x²-5x+6=0 ⇔ x=2"],
    [equation,"3x-12=0\nblá blá"],
    [step("expression","x∈]1,+∞[",{accepted:["x>1"]}),"x>1\nx>2"],
    [step("numeric","r≈1,41",{value:1.41,tolerance:0.01}),"r=√2\nr=1,41"]
  ])("o que não se confirma fica por classificar, sem pontos: %#",(spec,text)=>{
    expect(grade(spec,text)).toMatchObject({correct:false,points:0,status:"needs_review",reason:"not_verified"});
  });
  it("sem a equação pedida continua errado",()=>{
    expect(grade(equation,"x=4")).toMatchObject({correct:false,points:0,status:"incorrect"});
    expect(grade(equation,"3x-11=0 ⇔ x=11/3")).toMatchObject({correct:false,points:0,status:"incorrect"});
  });
});

describe("pontuação solta do teclado do telemóvel",()=>{
  it("tira o ponto do duplo espaço e o ponto final, sem tocar nos decimais",()=>{
    expect(cleanMathPunctuation("3x-12 =.  0")).toBe("3x-12 = 0");
    expect(cleanMathPunctuation("x=4.")).toBe("x=4");
    for(const text of ["1.5","1,5","x=.5","2. 5","(2, -1)","A=3; B=1"])expect(cleanMathPunctuation(text)).toBe(text);
  });
  it("números em linhas diferentes não se colam",()=>{
    expect(grade(step("numeric","35",{value:35}),"3\n5")).toMatchObject({correct:false,points:0});
  });
  it("«4.» conta como 4",()=>expect(grade(value,"4.")).toMatchObject({correct:true,points:10}));
});

describe("banco inteiro",()=>{
  const steps=CONSTRUCTED_RESPONSE_BANK.flatMap(item=>(item.response?.steps||[]).map(spec=>({item,spec})));
  it("repetir a resposta certa em duas linhas nunca a torna errada",()=>{
    for(const {item,spec} of steps){
      if(spec.type==="text")continue;
      const once=grade({...spec,id:"s"},spec.expected);
      if(!once.correct)continue;
      const twice=grade({...spec,id:"s"},`${spec.expected}\n${spec.expected}`);
      expect(twice.status,`${item.id}/${spec.id}`).not.toBe("incorrect");
    }
  });
  it("juntar uma segunda resposta incompatível nunca dá pontos",()=>{
    for(const {item,spec} of steps){
      if(spec.type==="text")continue;
      for(const wrong of ["x=987654","987654","0=1"]){
        const row=grade({...spec,id:"s"},`${spec.expected}\n${wrong}`);
        expect(row.points,`${item.id}/${spec.id} + ${wrong}`).toBe(0);
      }
    }
  });
});
