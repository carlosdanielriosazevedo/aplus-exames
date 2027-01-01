import {describe,expect,it} from "vitest";
import {CONSTRUCTED_RESPONSE_BANK,gradeResponse} from "../../app/lib/constructedResponse.js";
import {MATH_FULL_EXAM_BLUEPRINTS} from "../../app/data/mathFullExams.js";

// Banco de treino e Exames Completos: todas as etapas com correção exata.
const collect=(node,found=[])=>{
  if(!node||typeof node!=="object")return found;
  if(node.id&&Array.isArray(node.response?.steps))found.push(node);
  else Object.values(node).forEach(child=>collect(child,found));
  return found;
};
const items=[...new Map(collect([CONSTRUCTED_RESPONSE_BANK,MATH_FULL_EXAM_BLUEPRINTS]).map(item=>[item.id,item])).values()];
const steps=items.flatMap(item=>item.response.steps.filter(step=>step.type!=="text").map(step=>({item,step,expected:String(step.expected)})));
const gradeStep=(item,step,text)=>gradeResponse(item,{steps:{[step.id]:text}}).stepResults.find(row=>row.stepId===step.id);
const byId=(itemId,stepId)=>{const item=items.find(row=>row.id===itemId);return text=>gradeStep(item,item.response.steps.find(step=>step.id===stepId),text)};
// Um algarismo trocado de cada vez.
const wrongDigits=text=>[...text].flatMap((char,index)=>/\d/.test(char)?[text.slice(0,index)+(Number(char)+1)%10+text.slice(index+1)]:[]);

const NOTATIONS={
  "ponto como vezes":text=>text.replace(/[×·*]/g,"."),
  "asterisco como vezes":text=>text.replace(/[×·]/g,"*"),
  "vezes escrito («3·x»)":text=>text.replace(/(\d)(?=[a-z(])/g,"$1·"),
  "ponto final":text=>`${text}.`,
  "hífen em vez de menos":text=>text.replace(/−/g,"-"),
  "«^» em vez de expoente":text=>text.replace(/²/g,"^2").replace(/³/g,"^3").replace(/⁵/g,"^5")
};

describe("a notação não muda a cotação",()=>{
  it("cobre o banco de treino e os dois Exames Completos",()=>{
    expect(items.length).toBeGreaterThanOrEqual(60);
    expect(items.some(item=>item.id.startsWith("MFE1-"))&&items.some(item=>item.id.startsWith("MFE2-"))).toBe(true);
  });
  it.each(Object.entries(NOTATIONS))("%s: respostas certas e erradas têm os mesmos pontos",(name,write)=>{
    const different=[];let checked=0;
    for(const {item,step,expected} of steps)for(const text of [expected,...wrongDigits(expected)]){
      const other=write(text);if(other===text)continue;
      checked++;
      const [plain,rewritten]=[gradeStep(item,step,text).points,gradeStep(item,step,other).points];
      if(plain!==rewritten)different.push(`${item.id}/${step.id}: «${text}» ${plain} · «${other}» ${rewritten}`);
    }
    expect(checked).toBeGreaterThan(20);
    expect(different).toEqual([]);
  });
});

describe("o nome à esquerda pode faltar",()=>{
  it.each([
    ["CRV2-10FUN-EXT-STEPS-1","form","(x−2)²−3"],
    ["CRV2-11SUC-STEPS-1","formula","3+2(n−1)"],
    ["CRV2-10GS-BAR-STEPS-1","formula","((0+6+0)/3,(0+0+3)/3)"],
    ["CRV2-12EXPL-MOD-STEPS-1","substitution","1000×1,07⁵"],
    ["CRV2-12PROB-COND-STEPS-1","formula","P(M∩D)/P(D)"]
  ])("%s/%s: «%s»",(itemId,stepId,text)=>{
    const row=byId(itemId,stepId)(text);
    expect(row).toMatchObject({correct:true,points:row.maxPoints});
  });
  // Aqui a igualdade é a própria resposta: o segundo membro sozinho não é a equação pedida.
  it.each([
    ["CRV2-12FCONT-ASS-STEPS-1","vertical","3"],
    ["CRV2-12FCONT-ASS-STEPS-1","horizontal","2"],
    ["CRV2-11CD-TAN-STEPS-1","line","2x−1"],
    ["CRV2-11TRIG-MOD-STEPS-1","model","h/20"],
    ["CRV2-10FUN-STEPS-1","equation","0"],
    ["MFE1-12INT-AREA","intersections","0"]
  ])("%s/%s: «%s» continua a não chegar",(itemId,stepId,text)=>{
    expect(byId(itemId,stepId)(text)).toMatchObject({correct:false,points:0});
  });
});

describe("ponto entre algarismos",()=>{
  const value=byId("CRV2-11CD-STEPS-1","value");
  it.each(["3.2²−2=10","f′(2)=3.2²−2=10","3.4−2=10","12−2=10","10=12−2","3×2²−2 = 12−2 = 10"])("«%s» apresenta o valor 10",text=>{
    expect(value(text)).toMatchObject({correct:true,points:12});
  });
  it.each(["2.5","2,5","1.0","3.2²−2","3×2²−2"])("«%s» não apresenta o valor 10",text=>{
    expect(value(text)).toMatchObject({correct:false,points:0});
  });
  it("«2×5» e «12−2» só não têm a passagem final: menos 1 ponto",()=>{
    for(const text of ["2×5","12−2","f′(2)=3×4−2=12−2"])expect(value(text),text).toMatchObject({correct:false,points:11,reason:"incomplete_step"});
  });
  it.each(["3.2²−2=11","12−3=10","3.2²−2=9 ⇔ 10"])("«%s» tem uma conta errada: menos 1 ponto",text=>{
    expect(value(text)).toMatchObject({correct:false,points:11,status:"partial"});
  });
  it("numa expressão, só vale como sinal de vezes se a escrita for a pedida",()=>{
    expect(byId("CRV2-11CD-TV-STEPS-1","substitution")("s′(2)=2.2+3")).toMatchObject({correct:true});
    expect(byId("CRV2-10FUN-AFIM-STEPS-1","model")("C(x)=4+1.5x")).toMatchObject({correct:true});
    // «15» por «1,5» é um dado mal copiado (situação 6): não é o modelo certo.
    expect(byId("CRV2-10FUN-AFIM-STEPS-1","model")("C(x)=4+15x")).toMatchObject({correct:false,status:"partial",reason:"copied_data_error"});
  });
});
