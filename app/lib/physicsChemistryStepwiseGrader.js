// Corrige os problemas de cálculo de Física e Química A como no exame nacional (critérios gerais da
// prova 715). Regras, fonte e limites em docs/FQA_STEPWISE_GRADING.md.
//
// Uma etapa vale a cotação toda ou zero; os erros descontam-se uma só vez, no fim, ao total: 1 ponto se
// só houver erros de tipo 1, 2 pontos por um erro de tipo 2, 4 por mais do que um. Só se desconta o que
// se prova por cálculo: o que a app não consegue ler fica por rever, sem nota.
import {PHYSICS_CHEMISTRY_A_STEPWISE_RULES,physicsChemistryStepwisePolicyFor} from "../data/physicsChemistryStepwisePolicy.js";
import {derive} from "./physicsDerivation.js";
import {conversionBetween,environmentOf,needsOf,readProcess,statementsOf,symbolOf} from "./physicsProcess.js";
import {compareUnit,readUnit} from "./physicsUnits.js";
import {readResult,roundsTo,same} from "./physicsWriting.js";
import {scientificNumber,withSuperscripts} from "./scientificNumber.js";

export function normalizePhysicsChemistryStepAnswer(raw){
  if(raw&&typeof raw==="object"&&!Array.isArray(raw))return {work:String(raw.work??""),result:String(raw.result??raw.value??""),unit:String(raw.unit??"")};
  return {work:"",result:String(raw??""),unit:""};
}

// Auditoria externa 2026-11-23 (C-01): «Não se aplica n=m/M; não fiz o cálculo.» tem a relação certa,
// mas nega o processo. Fica por rever, sem pontos automáticos.
const PROCESS_DENIAL_PATTERNS=Object.freeze([
  /\bnao\s+(fiz|faco|calculei|usei|utilizei|apliquei|resolvi|sei|percebi|consegui)\b/u,
  /\bnao\s+se\s+aplica\b/u,
  /\bnao\s+(e|esta)\s+(valida|valido|correta|correto|certa|certo|aplicavel)\b/u,
  /\bsem\s+(fazer|calculo|calculos|calcular|resolver)\b/u,
  /\b(chutei|adivinhei|palpite|ao\s+calhas|a\s+sorte|copiei)\b/u
]);
export function processDenied(work){
  const text=String(work??"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/\s+/g," ");
  return PROCESS_DENIAL_PATTERNS.some(pattern=>pattern.test(text));
}

// ---------- mensagens ----------
const number=value=>scientificNumber(value,3);
// 60, 1 000, 10⁹: fatores de conversão, sem algarismos a mais.
const timesText=factor=>factor>=1e6&&Number.isInteger(Math.round(Math.log10(factor)*1e6)/1e6)?scientificNumber(factor,1).replace("1×",""):scientificNumber(factor,String(Math.round(factor)).replace(/0+$/,"").length);
const NOTES={
  implied:where=>`Já está feita na etapa ${where}.`,
  skipped:where=>`Não precisaste desta etapa: o método que usaste na etapa ${where} está certo.`,
  followThrough:"Certa com o valor que obtiveste antes: o mesmo erro não desconta outra vez.",
  data:({kind,typed,meant})=>kind==="rounded"
    ?`Usaste ${withSuperscripts(typed)} em vez de ${number(meant)}. Os dados do enunciado não se arredondam.`
    :`Usaste ${withSuperscripts(typed)} onde devia estar ${number(meant)}: ${kind==="miscopied"?"um dado mal copiado":"um valor intermédio errado"}.`,
  chain:({shown,value})=>`«${withSuperscripts(shown)}» dá ${number(value)}: há um erro de cálculo ou de cópia.`,
  twoValues:(end,typed)=>`A resolução acaba em ${number(end.value)}, mas o resultado que indicas é ${number(typed.value)}: há um erro de cálculo ou de cópia.`,
  calculation:value=>`A conta está bem montada, mas dá ${number(value)}: há um erro de cálculo.`,
  swapped:({typed,meant})=>`A relação está certa, mas usaste ${withSuperscripts(typed)} onde devia estar ${number(meant)}.`,
  algebra:`A relação de partida está certa, mas foi mal transformada.`,
  conversion:factor=>`Faltou converter unidades: o valor está ${timesText(factor>1?factor:1/factor)} vezes ${factor>1?"maior":"menor"} do que devia.`,
  badConversion:factor=>`A conversão de unidades não é esta: o valor está ${timesText(factor>1?factor:1/factor)} vezes ${factor>1?"maior":"menor"} do que devia.`,
  ratio:`O rendimento é pedido em percentagem: falta multiplicar a razão por 100.`,
  sign:`Pede-se um módulo, que é sempre positivo.`,
  unitMissing:`Falta a unidade no resultado pedido.`,
  unitWrong:unit=>`«${unit}» não é uma unidade desta grandeza.`,
  unitMismatch:(unit,asked)=>`O valor está certo em ${asked}, mas escreveste ${unit}.`,
  unitInPassing:unit=>`A unidade certa é ${unit}. Num resultado intermédio não desconta.`,
  unitAsked:unit=>`O enunciado pede o resultado em ${unit}.`,
  unfinished:`Falta acabar a conta e apresentar o valor.`,
  processMissing:"Falta mostrar como chegaste a este valor. No exame, uma etapa sem cálculos vale zero.",
  calculationMissing:"A relação está certa, mas falta a conta e o valor não está certo. No exame, a relação sozinha só conta com o resultado certo: mostra a substituição dos valores.",
  partOnly:"Esta conta é só uma parte do caminho até à grandeza pedida. No exame, a etapa por acabar vale zero.",
  resultMissing:"Falta fazer a conta e apresentar o valor.",
  dependency:label=>`Esta etapa precisa de «${label}», que não calculaste nem indicaste com o valor certo. No exame, uma etapa que depende de outra em falta vale zero.`,
  wrongRelation:"Esta expressão não dá a grandeza pedida. No exame, a etapa em que é usada vale zero.",
  invalid:"Este valor não tem significado físico. No exame, as etapas em que é obtido ou usado valem zero.",
  review:"A app não conseguiu verificar automaticamente este processo. Pode ser cientificamente válido; compara-o com a resolução.",
  denied:"A justificação nega ou não mostra o processo desta etapa. A app não atribui pontos automáticos; compara com a resolução.",
  contradiction:"A resolução escrita chega a um valor diferente do resultado indicado. A app não atribui pontos automáticos; compara com a resolução."
};

function penaltyFor(type1Count,type2Count){
  const rules=PHYSICS_CHEMISTRY_A_STEPWISE_RULES;
  return type2Count>1?rules.multipleType2Penalty:type2Count===1?rules.oneType2Penalty:type1Count>0?rules.type1Penalty:0;
}

// O motivo de uma etapa valer zero, para a memória de erros (app/lib/recurringErrorMemory.js).
const ZERO_REASONS={"wrong-relation":"wrong_quantity","process-missing":"missing_work","calculation-missing":"missing_work"};

// ---------- uma etapa ----------
// O resultado que o aluno apresenta: a caixa do resultado ou, em branco, o valor em que a resolução acaba.
function presentedResult(answer,reading){
  const typed=readResult(answer.result)||reading?.closing||null;
  return typed&&{...typed,unit:answer.unit.trim()||typed.unit||""};
}
// Um erro conhecido a resolver a equação: esquecer a raiz, dividir por 2 em vez dela ou trocar a divisão.
const badlySolved=(value,right)=>[right*right,right*right/2,Math.sqrt(Math.abs(right)),1/right].some(other=>Number.isFinite(other)&&Math.abs(value-other)<=0.006*Math.abs(other));

// Compara o resultado apresentado com o que o processo dá. Devolve o estado da etapa.
function judgeResult({step,spec,reading,result,targets,reference,scaledBefore}){
  const asked=step.unit?compareUnit(result.unit,step.unit):{status:"ok",factor:1},percent=step.unit==="%",counted=!!readUnit(step.unit)?.count;
  const size=number=>spec.magnitude?Math.abs(number):number;
  const typed={value:size(result.value)*asked.factor,place:result.place*asked.factor},fits=target=>roundsTo(typed,size(target))&&Math.sign(typed.value||1)===Math.sign(size(target)||1);
  const right=fits(reference)||Math.abs(typed.value-size(reference))<=Math.max(0,Number(step.tolerance)||0),own=right||targets.some(fits);
  const factor=own&&!(scaledBefore&&!right)?null:[reference,...targets].map(target=>conversionBetween(typed.value,size(target))).find(Boolean)??null;
  const errors=[],add=(type,reason,note,status)=>errors.push({type,reason,note,status});
  // «340 km/h»: o número está certo noutra unidade.
  if(!own&&factor===null&&asked.status==="ok"&&[reference,...targets].some(target=>roundsTo({value:size(result.value),place:result.place},size(target)))){
    if(spec.requested)add(2,"units",NOTES.unitMismatch(result.unit,step.unit),"unit-error");
    return {status:"ok",value:size(result.value),right:roundsTo({value:size(result.value),place:result.place},size(reference)),scaled:false,errors};
  }
  if(!own||factor!==null){
    if(factor===null){
      const [min,max]=spec.range||[null,null];
      if((min!==null&&typed.value<min)||(max!==null&&typed.value>max))return {status:"physically-invalid",value:typed.value};
      if(reading.row){
        if(reading.row.converted&&roundsTo(typed,size(reading.row.expected)*reading.row.scale))add(1,"unit_conversion",NOTES.badConversion(reading.row.scale),"conversion-error");
        else if(badlySolved(typed.value,size(reading.row.expected)))add(2,"rearrangement",NOTES.algebra,"analytical-error");
        else add(1,"calculation_error",NOTES.calculation(reading.row.expected/asked.factor),"numeric-error");
      }else if(reading.wrong.some(value=>roundsTo(typed,size(value))||conversionBetween(typed.value,size(value))))add(2,"rearrangement",reading.swapped?NOTES.swapped(reading.swapped):NOTES.algebra,"analytical-error");
      else if(reading.open)add(1,"calculation_error",`O valor não está certo: há um erro de cálculo.`,"numeric-error");
      else return {status:"calculation-missing",value:typed.value};
    }else if(!spec.requested)return {status:"ok",value:typed.value,right:false,scaled:true,errors};
    else if(percent&&factor===0.01)add(2,"unit_ratio",NOTES.ratio,"presentation-error");
    // Uma conversão feita, mas errada («576000/1000=576 kWh»), é um erro de tipo 1; a que falta é de tipo 2.
    else if(asked.status==="ok")add(reading.row?.converted?1:2,"unit_conversion",(reading.row?.converted?NOTES.badConversion:NOTES.conversion)(factor),"conversion-error");
  }else if(!right){
    const [min,max]=spec.range||[null,null];
    if((min!==null&&typed.value<min)||(max!==null&&typed.value>max))return {status:"physically-invalid",value:typed.value};
  }
  if(spec.magnitude&&result.value<0)add(2,"sign",NOTES.sign,"presentation-error");
  if(spec.requested&&!errors.some(error=>/^unit/.test(error.reason))){
    if(asked.status==="wrong")add(2,"units",NOTES.unitWrong(result.unit),"unit-error");
    else if(asked.status==="missing"&&!counted&&!percent)add(2,"units",NOTES.unitMissing,"unit-error");
    else if(asked.status==="ok"&&spec.fixedUnit&&Math.abs(asked.factor-1)>1e-9)add(2,"units",NOTES.unitAsked(step.unit),"unit-error");
  }
  return {status:"ok",value:typed.value,right,scaled:factor!==null,errors,hint:!spec.requested&&asked.status==="wrong"?NOTES.unitInPassing(step.unit):""};
}

// ---------- o problema ----------
const memory=new Map();
export function gradePhysicsChemistryStepwise(item,value){
  const steps=(item.steps||[]).map(step=>({step,answer:normalizePhysicsChemistryStepAnswer(value?.steps?.[step.id])}));
  // No exame, cada letra escrita volta a corrigir todos os problemas: os que não mudaram não se refazem.
  const key=JSON.stringify([item.id,item.maxPoints,steps.map(({step,answer})=>[step,answer])]);
  if(!memory.has(key)){
    if(memory.size>300)memory.clear();
    memory.set(key,grade(item,steps));
  }
  return memory.get(key);
}

function grade(item,steps){
  const maxPoints=item.maxPoints||10,base={final:false,correct:null,points:null,maxPoints,gradingMode:item.gradingMode};
  const filled=answer=>[answer.work,answer.result,answer.unit].some(part=>part.trim());
  if(!steps.some(({answer})=>filled(answer)))return {...base,status:"unanswered",provisionalPoints:0,steps:steps.map(({step,answer})=>({id:step.id,status:"unanswered",points:0,maxPoints:step.points,expected:step.expected,answer,errorType:null})),requiresReview:false};

  const model=physicsChemistryStepwisePolicyFor(item),reference=model&&environmentOf(model),order=Object.fromEntries(steps.map(({step},index)=>[step.id,index+1]));
  const own={},exact={},rows={};let derived=null;
  const derivation=()=>derived??=derive(model,steps.map(({step,answer})=>({id:step.id,work:processDenied(answer.work)?"":answer.work,result:answer.result})));
  for(const {step,answer} of steps){
    const spec=model?.steps?.[step.id],row=rows[step.id]={id:step.id,answer,errors:[],note:"",value:null};
    const zero=(status,note)=>Object.assign(row,{status,points:0,note}),review=(status,note)=>Object.assign(row,{status,points:null,note});
    if(answer.work.trim()&&processDenied(answer.work)){review("contradiction-review",NOTES.denied);continue}
    if(!spec){if(filled(answer))review("alternative-method-review",NOTES.review);else zero("unanswered","");continue}

    const symbol=symbolOf(model,step.id),typedBox=readResult(answer.result),boxUnit=step.unit?compareUnit(answer.unit||typedBox?.unit,step.unit):{factor:1};
    const typed=typedBox&&{value:typedBox.value*boxUnit.factor,place:typedBox.place*boxUnit.factor};
    const read=work=>{
      const options={model,stepId:step.id,own,exact,typed},reading=readProcess(work,options);
      // Um número a que o aluno chegou por contas certas não é um dado mal copiado.
      return reading.row?.slips.some(({kind})=>kind!=="rounded")?readProcess(work,{...options,reached:derivation().numbers}):reading;
    };
    let reading=answer.work.trim()?read(answer.work):null,place=step.id;
    // A resolução é uma só: o processo desta etapa pode estar escrito noutra caixa. O que já serve para a
    // etapa dessa caixa não conta duas vezes: «V=n/c» não mostra como se chegou a n.
    const elsewhere=!reading||(!reading.row&&!reading.relation&&(reading.bare||reading.wrong.length))?steps.filter(other=>other.step.id!==step.id&&other.answer.work.trim()&&!processDenied(other.answer.work)).map(other=>{
      const shared=symbolOf(model,other.step.id)===symbol,serves=statement=>{const own=readProcess(statement,{model,stepId:other.step.id});return !!(own.row||own.relation)};
      const text=shared?other.answer.work:statementsOf(other.answer.work).filter(statement=>!serves(statement)).join(" ; ");
      return text&&{place:other.step.id,reading:read(text)};
    }).filter(Boolean):[];
    if(!reading||reading.bare){
      const found=elsewhere.find(other=>other.reading.row||other.reading.relation);
      if(found){reading=found.reading;place=found.place}
    }else if(elsewhere.length){
      // A relação certa também pode lá estar: a expressão de Kc, na etapa anterior.
      const relation=elsewhere.map(other=>other.reading.relation).find(Boolean);
      if(relation)reading={...reading,relation};
    }
    if(!reading){if(filled(answer))zero("process-missing",NOTES.processMissing);else zero("unanswered","")}

    let result=step.type==="numeric"?presentedResult(answer,reading):null;
    const scaledBefore=needsOf(model,step.id).some(id=>rows[id]?.scaled),targets=[environmentOf(model,own)[symbol],environmentOf(model,{...own,...exact})[symbol]];
    const judge=source=>judgeResult({step,spec,reading:source,result,targets:[...targets,...(reading?.row?[reading.row.expected]:[])],reference:reference[symbol],scaledBefore});
    const isRight=()=>{const check=result&&judge({row:null,wrong:[],open:false});return !!check&&check.status==="ok"&&check.right&&!check.errors.some(error=>error.reason==="unit_conversion")};
    let correctValue=isRight();
    // Um caminho que não está no modelo, mas que dá esta grandeza com quaisquer dados, também é certo. Se nesta
    // caixa já há uma conta para a grandeza, só ela se pode explicar a si própria.
    const shownHere=reading&&(reading.row||reading.relation||reading.claimed);
    const sure=shownHere&&!reading.slip&&!reading.miscalculated&&(reading.row?!reading.row.slips.length:reading.relation);
    const proof=sure||step.type!=="numeric"?null:derivation().proofs[step.id];
    if(proof&&(!shownHere||(proof.box===step.id&&correctValue&&!proof.slips.length))&&(!proof.literal||correctValue||!result)){
      const confirmed={uses:{},implied:proof.implied,slips:[]};
      place=proof.box;
      reading={row:proof.literal?null:{...confirmed,expected:proof.expected},relation:proof.literal?confirmed:null,slip:proof.slips[0]||null,closing:reading?.closing||proof.shown,wrong:[]};
      result||=presentedResult(answer,reading);correctValue=isRight();row.route=true;
    }
    row.place=place;row.reading=reading;
    if(result){row.value=judge({...(reading||{}),row:null,wrong:[],open:false}).value;own[step.id]=row.value}
    const [min,max]=spec.range||[null,null],datum=result&&Object.values(model.given).some(value=>same(row.value,value));
    row.right=correctValue;row.trusted=correctValue||!!datum;
    row.meaningless=!!result&&!correctValue&&((min!==null&&row.value<min)||(max!==null&&row.value>max))&&conversionBetween(row.value,reference[symbol])===null;
    if(!reading)continue;

    if(!reading.row&&!reading.relation&&!(reading.partial&&correctValue)){
      const agrees=result&&reading.wrong.some(value=>roundsTo({value:row.value,place:result.place},value)||conversionBetween(row.value,value));
      if(reading.bare)zero("process-missing",NOTES.processMissing);
      else if(reading.wrong.length&&!reading.open&&(agrees||!result||!correctValue)){zero("wrong-relation",NOTES.wrongRelation);row.trusted=true}
      else if(reading.wrong.length&&!reading.open)review("contradiction-review",NOTES.contradiction);
      else if(reading.partial&&!reading.open){
        const stopped=result&&reading.partial.values.some(value=>roundsTo({value:row.value,place:result.place},value)||conversionBetween(row.value,value));
        zero("calculation-missing",stopped?NOTES.partOnly:result?NOTES.calculationMissing:NOTES.resultMissing);
        if(stopped)row.trusted=true;
      }
      else{review("alternative-method-review",NOTES.review);row.trusted=true}
      continue;
    }
    // Uma etapa que depende de outra em falta, ou de um valor que apareceu sem explicação, vale zero.
    const source=reading.row||reading.relation||{uses:{},implied:[]};
    const missing=Object.entries(source.uses).map(([name,use])=>({use,id:Object.keys(model.steps).find(id=>id!==step.id&&symbolOf(model,id)===name)})).find(({use,id})=>{
      if(!id||order[id]>order[step.id]||source.implied.includes(id))return false;
      const before=rows[id];
      if(before.meaningless)return !use.shown||!roundsTo({value:use.value,place:Math.abs(use.value)*0.01},reference[symbolOf(model,id)]);
      if(before.trusted||before.points!==0)return false;
      return !use.shown||(before.value!==null&&roundsTo({value:use.value,place:Math.abs(use.value)*0.01},before.value));
    });
    if(missing&&rows[missing.id].meaningless){zero("physically-invalid",NOTES.invalid);row.meaningless=true;continue}
    if(missing){zero("dependency-missing",NOTES.dependency(steps.find(({step:{id}})=>id===missing.id).step.label));continue}

    if(step.type!=="numeric"){Object.assign(row,{status:"correct",points:step.points,trusted:true});continue}
    const expected=reading.row?reading.row.expected:targets[0];
    exact[step.id]=expected;
    if(!result){Object.assign(row,{status:"correct",points:step.points,unfinished:reading.row?"calculation":"relation",trusted:true,value:null});continue}
    const verdict=judge(reading);
    if(verdict.status==="physically-invalid"){zero("physically-invalid",NOTES.invalid);row.trusted=false;continue}
    if(verdict.status==="calculation-missing"){zero("calculation-missing",NOTES.calculationMissing);row.trusted=true;continue}
    row.errors=verdict.errors;row.scaled=verdict.scaled&&!verdict.errors.length;row.trusted=true;
    // A relação está certa e o resultado também, mas a conta à vista dá outra coisa.
    if(!reading.row&&reading.miscalculated&&!row.errors.length&&!verdict.scaled)row.errors.push({type:1,reason:"calculation_error",note:NOTES.chain(reading.miscalculated),status:"numeric-error"});
    if(reading.slip&&!row.errors.some(error=>error.type===1))row.errors.unshift({type:1,reason:"calculation_error",note:NOTES.chain(reading.slip),status:"numeric-error"});
    // «n=m/M=0,02» e, na caixa do resultado, 0,2: dois valores para a mesma grandeza.
    const end=typedBox&&reading.closing?.named?reading.closing:null;
    if(end&&!row.errors.some(error=>error.type===1)&&!roundsTo(end,typedBox.value)&&!roundsTo(typedBox,end.value)&&conversionBetween(end.value,typedBox.value)===null)row.errors.push({type:1,reason:"calculation_error",note:NOTES.twoValues(end,typedBox),status:"numeric-error"});
    for(const slip of (reading.row?.slips||[]).slice(0,1))row.errors.unshift({type:1,reason:slip.kind==="rounded"?"rounding":"data_copy",note:NOTES.data(slip),status:"data-error"});
    const carried=!verdict.right&&!row.errors.length&&!row.scaled;
    Object.assign(row,{points:step.points,status:carried?"follow-through":"correct",note:[carried?NOTES.followThrough:"",verdict.hint].filter(Boolean).join(" ")});
    if(row.errors.some(error=>["calculation_error","rearrangement"].includes(error.reason)))exact[step.id]=row.value;
  }
  settle();

  const list=steps.map(({step,answer})=>{
    const {status,points,note,errors}=rows[step.id],counted=points?errors:[],main=counted[0];
    return {id:step.id,status:main?.status||status,correct:status==="correct"&&!counted.length,points,maxPoints:step.points,expected:step.expected,answer,errorType:main?Math.max(...counted.map(error=>error.type)):null,reason:main?.reason||ZERO_REASONS[status]||null,note:counted.length?counted.map(error=>error.note).join(" "):note};
  });
  const errors=list.flatMap((_,index)=>{const row=rows[steps[index].step.id];return row.points?row.errors:[]});
  // As conversões em falta contam como um só erro, por mais que sejam; os outros contam um a um.
  const type1Count=errors.filter(error=>error.type===1).length,conversions=errors.filter(error=>error.type===2&&error.reason==="unit_conversion").length;
  const type2Count=errors.filter(error=>error.type===2).length-Math.max(0,conversions-1);
  const requiresReview=list.some(row=>row.points===null),penalty=penaltyFor(type1Count,type2Count);
  const confirmedPoints=Math.max(0,list.reduce((sum,row)=>sum+(row.points||0),0)-penalty);
  const onlyResults=!requiresReview&&list.every(row=>["unanswered","process-missing"].includes(row.status));
  return {
    ...base,status:"provisional-review",provisionalPoints:requiresReview?null:confirmedPoints,confirmedPoints,steps:list,type1Count,type2Count,penalty,requiresReview,
    note:requiresReview
      ?"Há pelo menos uma etapa que a app não consegue avaliar automaticamente (processo alternativo, ou justificação que nega o próprio processo). Compara-a com a resolução."
      :onlyResults
        ?"Só o resultado final, sem processo, não dá pontos num problema organizado por etapas."
        :"Corrigido com as regras gerais dos problemas de cálculo do exame nacional: soma das etapas, menos os erros. Não substitui os critérios específicos oficiais."
  };

  // O que só se sabe com o problema todo: etapas feitas dentro de outras e contas deixadas a meio.
  function settle(){
    const done=Object.values(rows).filter(row=>row.points>0);
    for(const {step,answer} of steps){
      // O que lá está pode ser de outro caminho («f=ci/cf»), se não for um valor para esta grandeza.
      const row=rows[step.id],other=["wrong-relation","alternative-method-review"].includes(row.status)&&!row.reading?.claimed;
      if(!other&&!["unanswered","process-missing"].includes(row.status))continue;
      if(other?answer.result.trim()&&!row.right:row.value!==null&&!row.trusted)continue;
      const where=done.find(({id,reading})=>(reading.row||reading.relation)?.implied.includes(step.id)||(reading.row&&model.steps[id].shows?.includes(step.id)));
      // Um método diferente pode não passar por aqui. «Ec=W» não é uma conta: só conta se lá estiver escrita.
      const route=!where&&!(model.steps[step.id].formulas[0] in model.given)&&done.find(({id,right})=>right&&derivation().proofs[id]?.implied.includes(step.id));
      if(where||route)Object.assign(row,{status:"correct",points:step.points,note:where&&!where.route?NOTES.implied(order[where.id]):NOTES.skipped(order[(where||route).id])});
    }
    for(const {step} of steps){
      const row=rows[step.id];
      if(!row.unfinished)continue;
      // Um valor intermédio por escrever não desconta, se a resolução continuar (situação 10).
      const continues=steps.some(({step:next})=>order[next.id]>order[step.id]&&rows[next.id].points>0&&!rows[next.id].unfinished&&needsOf(model,next.id).includes(step.id));
      if(continues)continue;
      if(row.unfinished==="calculation")row.errors.push({type:2,reason:"missing_work",note:NOTES.unfinished,status:"result-missing"});
      else Object.assign(row,{status:"result-missing",points:0,note:NOTES.resultMissing});
    }
  }
}
