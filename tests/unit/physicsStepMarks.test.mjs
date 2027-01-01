import {describe,expect,it} from "vitest";
import {PHYSICS_CHEMISTRY_A_ITEMS} from "../../app/data/physicsChemistryFoundation.js";
import {PHYSICS_CHEMISTRY_A_EXAM2_CONSTRUCTED} from "../../app/data/physicsChemistryExamModel2.js";
import {PHYSICS_CHEMISTRY_A_FULL_EXAMS} from "../../app/data/physicsChemistryExams.js";
import {PHYSICS_CHEMISTRY_PROBLEM_MODELS as MODELS} from "../../app/data/physicsChemistryProblemModels.js";
import {gradePhysicsChemistryStepwise} from "../../app/lib/physicsChemistryStepwiseGrader.js";
import {environmentOf,symbolOf} from "../../app/lib/physicsProcess.js";
import {scientificNumber} from "../../app/lib/scientificNumber.js";
import {extractErrorSignals} from "../../app/lib/recurringErrorMemory.js";
import {NATURAL,MISTAKES} from "../fixtures/physicsSolutions.mjs";

const ITEMS=[...PHYSICS_CHEMISTRY_A_ITEMS,...PHYSICS_CHEMISTRY_A_EXAM2_CONSTRUCTED].filter(item=>item.responseType==="stepwise");
const itemById=id=>ITEMS.find(item=>item.id===id);
const grade=(id,rows)=>gradePhysicsChemistryStepwise(itemById(id),{steps:Object.fromEntries(Object.entries(rows).map(([step,[work="",result="",unit=""]])=>[step,{work,result,unit}]))});
const shown=rows=>Object.entries(rows).map(([step,[work]])=>`${step}: ${work}`).join(" | ").slice(0,90);

describe("FQ A · resoluções certas, escritas à mão, valem a cotação toda",()=>{
  for(const [id,rows] of NATURAL)it(`${id} · ${shown(rows)}`,()=>{
    const result=grade(id,rows);
    expect(result.steps.filter(step=>!["correct","follow-through"].includes(step.status)).map(step=>[step.id,step.status,step.note])).toEqual([]);
    expect(result.provisionalPoints).toBe(itemById(id).maxPoints);
  });
});

describe("FQ A · resoluções com erro, cotadas à mão pelos critérios da prova 715",()=>{
  for(const [id,rows,points,why] of MISTAKES)it(`${id} · ${why} · ${points} pontos`,()=>{
    const result=grade(id,rows);
    expect({points:result.provisionalPoints,steps:result.steps.map(step=>`${step.id} ${step.status} ${step.points}`)}).toMatchObject({points});
    // Uma etapa que perde pontos, ou que faz o problema perdê-los, diz porquê.
    for(const step of result.steps)if(step.status!=="correct"&&step.status!=="unanswered")expect(step.note.length,step.id).toBeGreaterThan(20);
  });
});

// Gerador com semente: os mesmos casos em todas as execuções.
function random(seed){return ()=>{seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^(seed>>>15),1|seed);t=(t+Math.imul(t^(t>>>7),61|t))^t;return ((t^(t>>>14))>>>0)/4294967296}}
const TREES=new Map();
function treeOf(source){
  if(TREES.has(source))return TREES.get(source);
  const tokens=source.match(/\d+(?:\.\d+)?(?:e[-+]?\d+)?|[A-Za-z_]\w*|[-+*/^()]/g);let i=0;
  const take=token=>tokens[i]===token&&(i++,true),chain=(next,ops)=>{let a=next();for(;;){const op=ops.find(take);if(!op)return a;a={op,args:[a,next()]}}};
  const sum=()=>chain(product,["+","-"]),product=()=>chain(unary,["*","/"]),unary=()=>take("-")?{op:"neg",args:[unary()]}:power(),power=()=>{const a=atom();return take("^")?{op:"^",args:[a,unary()]}:a};
  const inside=()=>{const a=sum();take(")");return a},atom=()=>{if(take("("))return inside();const token=tokens[i++];if(token==="sqrt"){take("(");return {op:"sqrt",args:[inside()]}}return /^\d/.test(token)?{number:Number(token)}:{symbol:token}};
  TREES.set(source,sum());return TREES.get(source);
}
const RANK={"+":1,"-":1,"*":2,"/":2,neg:3,"^":4};
function writer(pick,separator){
  const SUP="⁰¹²³⁴⁵⁶⁷⁸⁹",up=value=>String(value).replace(/\d/g,digit=>SUP[digit]).replace("-","⁻");
  const number=value=>{
    const exponent=Math.floor(Math.log10(Math.abs(value))),mantissa=Number((value/10**exponent).toPrecision(4)),power=value>=1e5||value<1e-3||pick([0,0,0,1]);
    return (power?`${mantissa}${pick(["×","x","*"," × "])}10${pick([up(exponent),`^${exponent}`,`^(${exponent})`])}`:String(Number(value.toPrecision(4)))).replace(".",separator);
  };
  const write=(node,env,names)=>{
    if(node.number!==undefined)return node.number>=1e5?[number(node.number),2]:[String(node.number).replace(".",separator),9];
    if(node.symbol!==undefined){if(names)return [pick(names[node.symbol]),9];const text=number(env[node.symbol]);return [text,/10[⁰-⁹⁻^¹²³]/u.test(text)?2:9]}
    const parts=node.args.map(arg=>write(arg,env,names)),wrap=([text],needed)=>needed?`(${text})`:text,rank=RANK[node.op];
    if(node.op==="sqrt")return [`√(${parts[0][0]})`,9];
    if(node.op==="neg")return [`-${wrap(parts[0],parts[0][1]<4)}`,3];
    if(node.op==="^")return [`${wrap(parts[0],parts[0][1]<9)}${node.args[1].number!==undefined?pick([up(node.args[1].number),`^${node.args[1].number}`]):`^(${parts[1][0]})`}`,4];
    const operator=node.op==="*"?pick(names?["×","·"," x "]:["×","x","*"," x "]):node.op==="/"?pick(["/",":"]):node.op,space=pick([""," "]);
    return [`${wrap(parts[0],parts[0][1]<rank)}${space}${operator}${space}${wrap(parts[1],parts[1][1]<rank||(["-","/"].includes(node.op)&&parts[1][1]<=rank))}`,rank];
  };
  return {number,write:(node,env,names)=>write(node,env,names)[0]};
}

describe("FQ A · a mesma resolução escrita de outra maneira vale o mesmo",()=>{
  it("1500 resoluções certas, com fórmulas, notações e nomes ao acaso",()=>{
    const next=random(2026),pick=list=>list[Math.floor(next()*list.length)];
    for(let k=0;k<1500;k++){
      const item=pick(ITEMS),model=MODELS[item.id],env=environmentOf(model),{number,write}=writer(pick,pick([",",",","."])),rows={};
      for(const step of item.steps){
        const spec=model.steps[step.id],symbol=symbolOf(model,step.id);
        if(spec.formulas[0]==="W"){rows[step.id]=["W=ΔEc","36","J"];continue}
        const names=next()<0.3?model.names:null,left=next()<0.5?`${pick(model.names[symbol])} = `:"";
        rows[step.id]=[left+write(treeOf(pick(spec.formulas)),env,names),step.type==="numeric"?number(Number(env[symbol].toPrecision(3))):"",step.unit||""];
      }
      const result=grade(item.id,rows);
      expect(result.provisionalPoints,JSON.stringify([item.id,rows,result.steps.map(step=>step.status)])).toBe(item.maxPoints);
    }
  });
  it("um dado mal copiado tira sempre 1 ponto, se não for outro dado nem der um valor impossível",()=>{
    const next=random(7),pick=list=>list[Math.floor(next()*list.length)];let tested=0;
    for(const [id,stepId,change] of [["FQA-C-ELEM-01","n",{m:4.5}],["FQA-C-MAT-01","V",{ci:0.7}],["FQA-C-MEC-01","F",{m:0.9}],["FQA-C-WAV-01","t",{d:860}],["FQA-W3-C-ELEM-01","m",{M:47}],["FQA-W3-C-AQ-01","c",{Va:0.035}],["FQA-FE2-C-ENE-01","E",{dt:130}],["FQA-FE2-C-MEC-01","Ec",{m:0.7}]]){
      const item=itemById(id),model=MODELS[id],own={},rows={},{number,write}=writer(pick,",");
      for(const step of item.steps){
        const spec=model.steps[step.id],env={...environmentOf(model,own),...(step.id===stepId?change:{})},tree=treeOf(spec.formulas[0]);
        const work=write(tree,env,null),value=spec.formulas[0]==="W"?36:evaluate(tree,env);
        own[step.id]=Number(value.toPrecision(3));
        rows[step.id]=[spec.formulas[0]==="W"?"W=ΔEc":work,number(own[step.id]),step.unit||""];
      }
      const result=grade(id,rows);tested++;
      expect(result.provisionalPoints,JSON.stringify([id,rows,result.steps.map(step=>[step.status,step.note])])).toBe(item.maxPoints-1);
      expect(result.steps.find(step=>step.id===stepId).status).toBe("data-error");
    }
    expect(tested).toBe(8);
  });
});
function evaluate(node,env){
  if(node.number!==undefined)return node.number;
  if(node.symbol!==undefined)return env[node.symbol];
  const [a,b]=node.args.map(arg=>evaluate(arg,env));
  return {"+":()=>a+b,"-":()=>a-b,"*":()=>a*b,"/":()=>a/b,"^":()=>a**b,neg:()=>-a,sqrt:()=>Math.sqrt(a)}[node.op]();
}

describe("FQ A · o que fica por rever",()=>{
  it("uma etapa que a app não lê não apaga os pontos das outras",()=>{
    const result=grade("FQA-C-MAT-01",{n:["0,08×0,25","0,02","mol"],V:["faço a conservação do soluto por proporção","40","mL"]});
    expect(result).toMatchObject({provisionalPoints:null,confirmedPoints:5,requiresReview:true});
    expect(result.steps.map(step=>step.points)).toEqual([5,null]);
  });
  it("texto ao acaso nunca rebenta o corretor nem dá a cotação toda",()=>{
    const next=random(99),pick=list=>list[Math.floor(next()*list.length)],bits=["n","m","M","=","/","×","x",":","(",")","[","]","√","²","^","10","5,4","27,0","0,2","-","+"," ",";","⇔","e","E","Kc","NA","kg","J","%","v","t","½",",",".","λ","Δ","porque","H3O+","⁻¹","🙂","\n","1e5","—"];
    const text=size=>Array.from({length:Math.floor(next()*size)},()=>pick(bits)).join("");
    for(let k=0;k<1500;k++){
      const item=pick(ITEMS),result=gradePhysicsChemistryStepwise(item,{steps:Object.fromEntries(item.steps.map(step=>[step.id,{work:text(k%50?14:100),result:text(4),unit:text(3)}]))});
      if(result.status==="unanswered")continue;
      expect(result.confirmedPoints).toBeGreaterThanOrEqual(0);
      expect(Number.isInteger(result.confirmedPoints)).toBe(true);
      expect(result.provisionalPoints===null||result.provisionalPoints<item.maxPoints).toBe(true);
    }
  });
});

describe("FQ A · cotações como na prova 715",()=>{
  it("cada problema de cálculo vale 12 pontos, cada explicação escrita 10",()=>{
    for(const item of ITEMS){
      expect(item.maxPoints,item.id).toBe(12);
      expect(item.steps.reduce((sum,step)=>sum+step.points,0),item.id).toBe(12);
    }
    for(const item of PHYSICS_CHEMISTRY_A_ITEMS.filter(item=>item.responseType==="restricted-response"))expect(item.maxPoints,item.id).toBe(10);
  });
  it("nos Exames Completos, os 15 obrigatórios têm 5 problemas de 12 pontos e 10 itens de 10",()=>{
    for(const {blueprint} of PHYSICS_CHEMISTRY_A_FULL_EXAMS){
      const calculations=blueprint.mandatoryItems.filter(item=>item.responseType==="stepwise");
      expect(calculations.map(item=>item.examPoints),blueprint.id).toEqual([12,12,12,12,12]);
      expect(blueprint.mandatoryItems.filter(item=>item.responseType!=="stepwise").every(item=>item.examPoints===10),blueprint.id).toBe(true);
      expect(blueprint.mandatoryItems.reduce((sum,item)=>sum+item.examPoints,0),blueprint.id).toBe(160);
      expect(blueprint.optionalItems.every(item=>item.examPoints===10),blueprint.id).toBe(true);
    }
  });
  it("pontos que a app corrige, sem as explicações escritas: 180 no Modelo 1 e 170 no Modelo 2",()=>{
    expect(PHYSICS_CHEMISTRY_A_FULL_EXAMS.map(({blueprint})=>blueprint.mandatoryItems.filter(item=>item.responseType!=="restricted-response").reduce((sum,item)=>sum+item.examPoints,0)+40)).toEqual([180,170]);
  });
});

describe("números das mensagens",()=>{
  it("escreve-os como numa resolução",()=>{
    expect([0.2,41800,1.204e23,0.00204,2.5e-11,340,9.8,-19.8,0].map(value=>scientificNumber(value))).toEqual(["0,200","41\u00a0800","1,20×10²³","0,00204","2,50×10⁻¹¹","340","9,80","−19,8","0"]);
  });
});

describe("FQ A · a memória de erros diz que erro foi, sem os números da resposta",()=>{
  const signals=(id,rows)=>extractErrorSignals(itemById(id),grade(id,rows)).map(signal=>[signal.code,signal.label]);
  it("cada motivo tem o seu padrão",()=>{
    expect(signals("FQA-C-ELEM-01",{n:["4,5/27","0,167","mol"],N:["0,167×6,02×10²³","1,0×10²³","átomos"]})).toEqual([["data_copy","Copiar os dados do enunciado"]]);
    expect(signals("FQA-C-ELEM-01",{n:["5,4/27","0,3","mol"],N:["0,3×6,02×10²³","1,8×10²³","átomos"]})).toEqual([["calculation","Execução do cálculo"]]);
    expect(signals("FQA-C-MAT-01",{n:["0,08×0,25","0,02","mol"],V:["0,02/0,5","0,04",""]})).toEqual([["units","Unidades e grandezas"]]);
    expect(signals("FQA-C-ENE-01",{Ec:["W=ΔEc","36","J"],v:["36=1/2×2×v²","36","m/s"]})).toEqual([["rearrangement","Transformar uma relação"]]);
    expect(signals("FQA-C-MEC-01",{a:["(5-1)/2","2","m/s2"],F:["0,8/2","0,4","N"]})).toEqual([["wrong_quantity","Grandeza ou relação escolhida"]]);
    expect(signals("FQA-C-MEC-01",{a:["(5-1)/2","2","m/s2"],F:["","1,6","N"]})).toEqual([["missing_work","Desenvolvimento obrigatório em falta"]]);
    for(const [id,rows] of NATURAL)expect(signals(id,rows),id).toEqual([]);
  });
});
