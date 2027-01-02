import {describe,expect,it} from "vitest";
import {PHYSICS_CHEMISTRY_A_ITEMS} from "../../app/data/physicsChemistryFoundation.js";
import {PHYSICS_CHEMISTRY_A_EXAM2_CONSTRUCTED} from "../../app/data/physicsChemistryExamModel2.js";
import {PHYSICS_CHEMISTRY_PROBLEM_MODELS as MODELS} from "../../app/data/physicsChemistryProblemModels.js";
import {gradePhysicsChemistryStepwise} from "../../app/lib/physicsChemistryStepwiseGrader.js";
import {derive} from "../../app/lib/physicsDerivation.js";
import {environmentOf,symbolOf} from "../../app/lib/physicsProcess.js";
import {OTHER_ROUTES,TO_REVIEW} from "../fixtures/physicsSolutions.mjs";

const ITEMS=[...PHYSICS_CHEMISTRY_A_ITEMS,...PHYSICS_CHEMISTRY_A_EXAM2_CONSTRUCTED].filter(item=>item.responseType==="stepwise");
const itemById=id=>ITEMS.find(item=>item.id===id);
const grade=(id,rows)=>gradePhysicsChemistryStepwise(itemById(id),{steps:Object.fromEntries(Object.entries(rows).map(([step,[work="",result="",unit=""]])=>[step,{work,result:result??"",unit}]))});
const shown=rows=>Object.entries(rows).map(([step,[work]])=>`${step}: ${work}`).join(" | ").slice(0,90);
const proofs=(id,rows)=>derive(MODELS[id],Object.entries(rows).map(([step,work])=>({id:step,work,result:""}))).proofs;

describe("FQ A · resoluções certas por outros métodos e com outras escritas valem a cotação toda",()=>{
  for(const [id,rows,why] of OTHER_ROUTES)it(`${id} · ${why} · ${shown(rows)}`,()=>{
    const result=grade(id,rows);
    expect(result.steps.filter(step=>!["correct","follow-through"].includes(step.status)).map(step=>[step.id,step.status,step.note])).toEqual([]);
    expect(result.provisionalPoints).toBe(itemById(id).maxPoints);
  });
});

describe("FQ A · um caminho com erro que a app não sabe cotar fica por rever",()=>{
  for(const [id,rows,points,why] of TO_REVIEW)it(`${id} · ${why}`,()=>{
    const result=grade(id,rows);
    expect(result).toMatchObject({provisionalPoints:null,requiresReview:true});
    expect(result.confirmedPoints).toBeLessThanOrEqual(points);
  });
});

describe("FQ A · segue a resolução inteira, seja qual for o caminho",()=>{
  it("reconhece um método que não está no modelo e diz que etapas ele dispensa",()=>{
    expect(proofs("FQA-C-ELEM-01",{n:"massa de um átomo = 27/6,02x10^23 = 4,485x10^-23 g",N:"5,40/4,485x10^-23"}).N).toMatchObject({expected:expect.closeTo(1.204e23,-20),literal:false,slips:[],box:"N",implied:["n"]});
    expect(proofs("FQA-C-MEC-01",{a:"d=(1+5)/2x2=6 ; W=1/2x0,8x(25-1)=9,6",F:"W/d"}).F).toMatchObject({literal:true,implied:["a"]});
    expect(proofs("FQA-FE2-C-MEC-01",{t:"√(2x20/9,8)=2,02",v:"v=√(2Ec/m)",Ec:"Ec=mgh"}).v.expected).toBeCloseTo(19.8,1);
  });
  it("um número que não se identifica não prova nada",()=>{
    expect(proofs("FQA-C-ELEM-01",{n:"",N:"7/5,81x10^-23"})).toEqual({});
    expect(proofs("FQA-C-MAT-01",{n:"",V:"8/200"})).toEqual({});
  });
  it("a conta tem de ser certa com quaisquer dados, não só com estes",()=>{
    // 0,0800×0,500 também dá 0,0400, e 18/6 também dá 3,0.
    expect(proofs("FQA-C-MAT-01",{n:"",V:"0,0800×0,500=0,0400"}).V).toBeUndefined();
    expect(proofs("FQA-W3-C-MEC-01",{fr:"",a:"18/6=3"}).a).toBeUndefined();
    expect(proofs("FQA-C-ENE-01",{Ec:"",v:"v=√W"}).v).toBeUndefined();
  });
  it("uma conta não se explica a si própria",()=>{
    // «t=v/g» e «v=gt» só valem se uma delas vier dos dados.
    expect(proofs("FQA-FE2-C-MEC-01",{t:"t=v/g",v:"v=gt",Ec:""})).toEqual({});
    expect(Object.keys(proofs("FQA-FE2-C-MEC-01",{t:"t=v/g",v:"v=√(2gh)",Ec:""})).sort()).toEqual(["t","v"]);
  });
  it("uma relação geral só vale para a grandeza da caixa onde está",()=>{
    expect(Object.keys(proofs("FQA-FE2-C-EQ-01",{nh3:"c=n/V",n2:"",h2:"",Kc:""}))).toEqual(["nh3"]);
  });
  it("um valor intermédio que não está explicado não passa despercebido",()=>{
    // 0,2 mol é a etapa 1: sem a conta à vista, não se dá por feita.
    expect(proofs("FQA-C-ELEM-01",{n:"",N:"0,2×6,02×10^23"})).toEqual({});
  });
  it("encontra o erro de cálculo a meio de outro caminho",()=>{
    const proof=proofs("FQA-C-MEC-01",{a:"d=(1+5)/2x2=8 ; W=1/2x0,8x(25-1)=9,6",F:"9,6/8"}).F;
    expect(proof.slips).toEqual([expect.objectContaining({typed:"8",value:6})]);
    expect(proof.expected).toBeCloseTo(1.2,9);
  });
});

// Gerador com semente: os mesmos casos em todas as execuções.
function random(seed){return ()=>{seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^(seed>>>15),1|seed);t=(t+Math.imul(t^(t>>>7),61|t))^t;return ((t^(t>>>14))>>>0)/4294967296}}

describe("FQ A · uma conta errada que dá o valor certo por acaso não vale a etapa",()=>{
  const next=random(2027),pick=list=>list[Math.floor(next()*list.length)];
  const OPERATIONS={"+":(a,b)=>a+b,"-":(a,b)=>a-b,"×":(a,b)=>a*b,"/":(a,b)=>a/b},CONSTANTS=[1,2,3,4,0.5,10,100];
  const tree=(leaves,size)=>{
    if(!size)return pick(leaves);
    const kind=next(),left=Math.floor(next()*size);
    if(kind<0.1)return {op:"²",args:[pick(leaves)]};
    if(kind<0.16)return {op:"√",args:[tree(leaves,size-1)]};
    return {op:pick(["+","-","×","×","×","/","/","/"]),args:[tree(leaves,left),tree(leaves,size-1-left)]};
  };
  // `of`: o valor de cada número, pela ordem em que aparece.
  const valueOf=(node,of)=>{if(!node.op)return of(node);const [a,b]=node.args.map(arg=>valueOf(arg,of));return node.op==="²"?a*a:node.op==="√"?Math.sqrt(a):OPERATIONS[node.op](a,b)};
  const leavesOf=node=>node.op?node.args.flatMap(leavesOf):[node];
  const number=value=>{const exponent=Math.floor(Math.log10(value));return (value>=1e5||value<1e-3?`${Number((value/10**exponent).toPrecision(4))}×10^${exponent}`:String(Number(value.toPrecision(4)))).replace(".",",")};
  const write=node=>{
    if(!node.op)return number(node.value);
    const parts=node.args.map(arg=>{const text=write(arg);return !arg.op&&!/×/.test(text)||["²","√"].includes(arg.op)?text:`(${text})`});
    return node.op==="²"?`${parts[0]}²`:node.op==="√"?`√${/^\(/.test(parts[0])?parts[0]:`(${parts[0]})`}`:`${parts[0]}${node.op}${parts[1]}`;
  };
  const SCALES=[[1,1,1,1,1,1,1],[1.13,0.91,1.21,0.83,1.31,0.95,1.07],[0.87,1.17,0.79,1.27,0.93,1.11,0.97]];
  const FACTORS=[1,1e3,1e-3,60,1/60,100,0.01,3.6e6,1/3.6e6],BY_HEART=[value=>value,value=>value*value,value=>2*value,value=>value/2,value=>1/value];
  // Um juiz à parte: há alguma maneira de ligar os números aos dados em que a conta seja certa em geral?
  function rightInGeneral(node,environments,symbols,goal){
    const options=leavesOf(node).map(({value})=>[[value,value,value],...symbols.flatMap(symbol=>{const values=environments.map(env=>Math.abs(env[symbol]));return BY_HEART.flatMap(operation=>FACTORS.slice(0,7).filter(factor=>Math.abs(operation(values[0])*factor/value-1)<1e-3).map(factor=>values.map(entry=>operation(entry)*factor)))})]);
    const total=options.reduce((product,list)=>product*list.length,1);
    for(let index=0;index<total;index++){
      let rest=index;const chosen=options.map(list=>{const option=list[rest%list.length];rest=Math.floor(rest/list.length);return option});
      const values=environments.map((_,k)=>{let at=0;return valueOf(node,()=>chosen[at++][k])});
      if(FACTORS.some(factor=>values.every((value,k)=>Math.abs(Math.abs(value)/(Math.abs(goal[k])*factor)-1)<2e-3)))return true;
    }
    return false;
  }
  it("nenhuma de centenas de coincidências, nos 18 problemas",()=>{
    let coincidences=0;const accepted=[];
    for(const item of ITEMS){
      const model=MODELS[item.id],environments=SCALES.map(scale=>environmentOf(model,{},scale)).map(env=>({...env,...(env.a0?{"[N2]i":env.a0/env.V,"[H2]i":env.b0/env.V}:{})})),numeric=item.steps.filter(step=>step.type==="numeric");
      for(const [position,step] of numeric.entries()){
        const goal=environments.map(env=>env[symbolOf(model,step.id)]),before=numeric.slice(0,position).map(({id})=>symbolOf(model,id));
        const symbols=[...Object.keys(model.given),...before],all=[...symbols,...Object.keys(model.derived||{}),"[N2]i","[H2]i"].filter(symbol=>environments[0][symbol]);
        const leaves=[...symbols,...symbols].map(symbol=>({value:environments[0][symbol]})).concat(CONSTANTS.map(value=>({value}))),seen=new Set();
        for(let k=0;k<4000;k++){
          const node=tree(leaves,1+Math.floor(next()*3)),value=valueOf(node,({value})=>value);
          if(!node.op||!(Math.abs(value/goal[0]-1)<0.004))continue;
          const work=write(node);
          if(seen.has(work)||rightInGeneral(node,environments,all,goal))continue;
          seen.add(work);coincidences++;
          const result=grade(item.id,{[step.id]:[work,number(Math.abs(Number(goal[0].toPrecision(3)))),step.unit||""]});
          // «√36» pode ser a conta certa, com 2×36/2,0 feito de cabeça.
          if(result.steps.find(({id})=>id===step.id).points&&!(item.id==="FQA-C-ENE-01"&&/√/.test(work)))accepted.push(`${item.id}/${step.id}: ${work}`);
        }
      }
    }
    expect(coincidences).toBeGreaterThan(200);
    expect(accepted).toEqual([]);
  });
});
