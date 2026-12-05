import {PHYSICS_CHEMISTRY_A_STEPWISE_RULES,physicsChemistryStepwisePolicyFor} from "../data/physicsChemistryStepwisePolicy.js";

function normalizeText(value){
  return String(value??"").trim().toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g,"")
    .replace(/×|·/g,"*")
    .replace(/²/g,"^2")
    .replace(/₃/g,"3").replace(/₀/g,"0").replace(/₁/g,"1").replace(/₂/g,"2")
    .replace(/⁺/g,"+").replace(/⁻/g,"-")
    .replace(/\s+/g,"")
    .replace(/,/g,".");
}

const SUPERSCRIPT_DIGITS=Object.freeze({"⁰":"0","¹":"1","²":"2","³":"3","⁴":"4","⁵":"5","⁶":"6","⁷":"7","⁸":"8","⁹":"9","⁻":"-","⁺":"+"});

// Notação científica como os alunos a escrevem no telemóvel: 5,8×10⁵, 5,8x10^5,
// 5,8 * 10^5, 5,8·10^5, 5.8e5 ou 580 000. (Auditoria 2026-11-23: "x10^", "*10^" e
// expoentes em superscrito eram lidos como 5,8 e davam um falso erro de cálculo.)
function scientificText(value){
  return String(value??"").trim()
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]/gu,char=>SUPERSCRIPT_DIGITS[char])
    .replace(/(\d)[\s\u00a0](?=\d{3}(?:\D|$))/gu,"$1")
    .replace(",",".")
    .replace(/\s*[×·xX*]\s*10\s*\^?\s*\(?\s*([-+−]?)\s*(\d+)\s*\)?/u,(_,sign,exp)=>"e"+(sign==="−"?"-":sign)+exp)
    .replace(/\s*e\s*([-+]?)\s*(\d+)/iu,"e$1$2");
}

function numberFrom(value){
  if(typeof value==="number"&&Number.isFinite(value))return value;
  const match=scientificText(value).match(/[-+]?\d*\.?\d+(?:e[-+]?\d+)?/iu);
  const parsed=match?Number(match[0]):NaN;
  return Number.isFinite(parsed)?parsed:null;
}

// Arredondamento declarado pelo próprio aluno: metade da unidade do último algarismo
// significativo que escreveu (5,8×10⁵ → ±5×10³). Só conta com pelo menos 2
// algarismos significativos. (Auditoria 2026-11-23, B-02: arredondamentos
// corretos a 2 algarismos significativos eram tratados como erro de cálculo.)
export function declaredRoundingHalfUnit(value){
  if(typeof value==="number")return 0;
  const match=scientificText(value).match(/[-+]?(\d*)(?:\.(\d+))?(?:e([-+]?\d+))?/iu);
  if(!match||!(match[1]||match[2]))return 0;
  const integer=match[1]||"",decimals=match[2]||"",exponent=Number(match[3]||0);
  let unitExponent,significant;
  if(decimals){
    unitExponent=-decimals.length;
    significant=(integer+decimals).replace(/^0+/,"").length;
  }else{
    const trailingZeros=(integer.match(/0+$/)||[""])[0].length;
    unitExponent=trailingZeros;
    significant=integer.replace(/^0+/,"").replace(/0+$/,"").length;
  }
  if(significant<2)return 0;
  return 0.5*10**(unitExponent+exponent)*(1+1e-9);
}

function normalizedStepAnswer(raw){
  if(raw&&typeof raw==="object"&&!Array.isArray(raw)){
    return {work:String(raw.work??""),result:String(raw.result??raw.value??""),unit:String(raw.unit??"")};
  }
  return {work:"",result:String(raw??""),unit:""};
}

// Auditoria externa 2026-11-23 (C-01): o reconhecimento da relação é textual, por
// isso "Não se aplica n=m/M; não fiz o cálculo." continha a relação e recebia
// pontuação máxima. Uma resposta que nega o próprio processo, ou declara que não o
// fez, não demonstra a etapa: fica por rever, sem pontos automáticos. Em caso de
// dúvida o resultado é "por rever", nunca "errado".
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

// Segunda revisão por IA do Modelo 2 (2026-12-05): o reconhecimento por
// «contém / está contido» dava a cotação toda a «Ec=Ep=0 no ponto de chegada»
// (contém «Ec=Ep»), a «Kc=[NH₃]²/([N₂][H₂]³) × 10» (contém a expressão certa) e a
// símbolos isolados como «n» ou «Kc» (estão contidos na relação aceite). Agora a
// resolução é partida em orações e cada oração em membros separados por «=»; uma
// relação aceite só conta se todos os seus membros coincidirem, por ordem, com
// membros consecutivos da resolução. Acrescentar um fator a um membro deixa de
// coincidir; um símbolo isolado não demonstra o método.
const SUBSCRIPTS=Object.freeze({"₀":"0","₁":"1","₂":"2","₃":"3","₄":"4","₅":"5","₆":"6","₇":"7","₈":"8","₉":"9"});
const CLAUSE_SEPARATOR=/[;\n]+|,\s+|\.\s+|:\s+|\s+(?:logo|ent[aã]o|portanto|donde|e|com|onde|pois|porque|assim|sendo|ou\s+seja)\s+/iu;

function normalizeRelation(value){
  return normalizeText(String(value??"")
    .replace(/[₀-₉]/gu,char=>SUBSCRIPTS[char])
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]*[⁰¹²³⁴⁵⁶⁷⁸⁹][⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]*/gu,run=>"^"+[...run].map(char=>SUPERSCRIPT_DIGITS[char]).join(""))
    .replace(/[−–]/gu,"-")
    .replace(/(\d)\s*[xX]\s*(?=10)/gu,"$1×")
    .replace(/≈/gu,"=")
    .replace(/½/gu,"1/2")
    .replace(/√/gu,"sqrt"))
    .replace(/_/g,"")
    .replace(/\(1\/2\)/g,"1/2")
    .replace(/(?<=\p{L})\.(?=\p{L})/gu,"")
    // Multiplicação explícita ou implícita entre símbolos: «n×N_A» = «nNA»,
    // «[N₂]×[H₂]³» = «[N₂][H₂]³». Entre dois algarismos o sinal fica.
    .replace(/\*/g,(sign,offset,text)=>/\d/.test(text[offset-1]||"")&&/\d/.test(text[offset+1]||"")?sign:"");
}

const PLAIN_NUMBER=/^([-+]?\d+(?:\.\d+)?)(?:e([-+]?\d+)|\*10\^\(?([-+]?\d+)\)?)?([\p{L}%°µ][\p{L}\d%°µ\/\-^.]*)?$/u;

// Número simples no fim de uma cadeia de igualdades («… = 100 J»), com a unidade
// eventualmente colada; devolve null para expressões («9.00/18.0»).
function plainNumber(segment){
  const match=String(segment||"").match(PLAIN_NUMBER);
  if(!match)return null;
  const exponent=Number(match[2]??match[3]??0);
  const value=Number(match[1])*10**exponent;
  return Number.isFinite(value)?value:null;
}

function segmentMatches(workSegment,targetSegment){
  if(workSegment===targetSegment)return true;
  // «36 J» coincide com o membro numérico «36» de uma relação aceite.
  const target=plainNumber(targetSegment),work=plainNumber(workSegment);
  return target!==null&&work!==null&&!/[\p{L}%°µ]/u.test(targetSegment)&&Math.abs(target-work)<=Math.abs(target)*1e-9;
}

function clauseVariants(clause){
  const variants=[clause];
  let rest=clause;
  for(let index=0;index<6;index+=1){
    const match=rest.match(/^\s*\p{L}+[\s:]+/u);
    if(!match)break;
    rest=rest.slice(match[0].length);
    if(rest.trim())variants.push(rest);
  }
  return variants;
}

// Fim numérico da oração coerente com o resultado escrito (aceita kJ/J, % e razão).
function consistentWithResult(chainEnd,result){
  if(chainEnd===null||result===null)return true;
  const scale=Math.max(Math.abs(result),Math.abs(chainEnd));
  if(scale===0)return true;
  return [1,1e3,1e-3,100,0.01,1e6,1e-6].some(factor=>Math.abs(chainEnd*factor-result)<=Math.max(Math.abs(result)*0.02,1e-12));
}

// Devolve "accepted", "contradiction" ou "unknown".
function relationStatus(work,accepted=[],result=null){
  const targets=accepted.map(candidate=>normalizeRelation(candidate).split("=")).filter(segments=>segments.some(Boolean));
  if(!targets.length)return "unknown";
  let contradiction=false;
  for(const clause of String(work??"").split(CLAUSE_SEPARATOR).map(part=>part?.trim()).filter(Boolean)){
    for(const variant of clauseVariants(clause)){
      const segments=normalizeRelation(variant).split("=");
      if(!segments.some(Boolean))continue;
      for(const target of targets){
        for(let start=0;start+target.length<=segments.length;start+=1){
          if(!target.every((segment,index)=>segmentMatches(segments[start+index],segment)))continue;
          const trailing=segments.slice(start+target.length);
          const chainEnd=trailing.length?plainNumber(trailing[trailing.length-1]):null;
          if(consistentWithResult(chainEnd,result))return "accepted";
          contradiction=true;
        }
      }
    }
  }
  return contradiction?"contradiction":"unknown";
}

// Há valores substituídos na resolução (e não só índices como em [NH₃]²)?
function showsSubstitutedValues(work){
  return /(^|[^\p{L}\d\]^.])\d/u.test(normalizeRelation(work));
}

function normalizeUnit(unit){
  return normalizeText(unit).replace(/\^/g,"").replace(/³/g,"3");
}

function unitAccepted(unit,stepPolicy={}){
  const accepted=stepPolicy.acceptedUnits||[];
  if(!accepted.length)return true;
  const normalized=normalizeUnit(unit);
  const candidates=[...accepted,...Object.keys(stepPolicy.unitScales||{})].map(normalizeUnit);
  // Contagens: «átomos de H» ou «moléculas de H₂O» identificam a entidade contada.
  return candidates.some(candidate=>candidate===normalized||(stepPolicy.unitOptional&&normalized.startsWith(candidate)));
}

function numericInExpectedUnit(value,unit,policy){
  const normalized=normalizeUnit(unit);
  const scales=policy?.unitScales||{};
  for(const [key,scale] of Object.entries(scales)){
    if(normalizeUnit(key)===normalized)return value*Number(scale);
  }
  return value;
}

function closeEnough(value,target,tolerance){
  return value!==null&&Math.abs(value-Number(target))<=Math.max(0,Number(tolerance)||0);
}

// Avaliador mínimo e seguro para as expressões de propagação das políticas
// (p. ex. "Q/E*100" ou "nh3^2/(n2*h2^3)"): números, identificadores de etapas,
// + − × ÷ ^, parênteses e sqrt(). Nada é executado como código.
export function evaluatePolicyExpression(expression,variables={}){
  const tokens=String(expression||"").match(/\d+(?:\.\d+)?(?:e[-+]?\d+)?|[A-Za-z_]\w*|[-+*/^()]/g)||[];
  let position=0;
  const peek=()=>tokens[position];
  const take=()=>tokens[position++];
  function sum(){
    let value=product();
    while(peek()==="+"||peek()==="-")value=take()==="+"?value+product():value-product();
    return value;
  }
  function product(){
    let value=unary();
    while(peek()==="*"||peek()==="/")value=take()==="*"?value*unary():value/unary();
    return value;
  }
  function unary(){
    if(peek()==="-"){take();return -unary();}
    if(peek()==="+"){take();return unary();}
    return power();
  }
  function power(){
    const base=primary();
    if(peek()==="^"){take();return base**unary();}
    return base;
  }
  function primary(){
    const token=take();
    if(token===undefined)throw new Error("expressão incompleta");
    if(token==="("){const value=sum();if(take()!==")")throw new Error("parêntese");return value;}
    if(/^\d/.test(token))return Number(token);
    if(token==="sqrt"){if(take()!=="(")throw new Error("sqrt");const value=sum();if(take()!==")")throw new Error("parêntese");return Math.sqrt(value);}
    if(Object.prototype.hasOwnProperty.call(variables,token)&&Number.isFinite(variables[token]))return variables[token];
    throw new Error("símbolo desconhecido: "+token);
  }
  try{
    const value=sum();
    return position===tokens.length&&Number.isFinite(value)?value:null;
  }catch{
    return null;
  }
}

// Propagação (follow-through): recalcula a etapa com os valores que o aluno obteve
// nas etapas demonstradas. Com várias fontes ("expression"), uma fonte não
// demonstrada entra com o valor de referência.
function followThroughValue(policy,values,traversed,referenceValues){
  if(!policy)return null;
  if(policy.kind==="expression"){
    const sources=Array.isArray(policy.from)?policy.from:[policy.from];
    if(!sources.some(id=>traversed[id]&&values[id]!==undefined))return null;
    const variables={};
    for(const id of sources)variables[id]=traversed[id]&&values[id]!==undefined?values[id]:referenceValues[id];
    return evaluatePolicyExpression(policy.expression,variables);
  }
  const previous=policy.from&&traversed[policy.from]&&values[policy.from]!==undefined?values[policy.from]:null;
  if(previous===null)return null;
  if(policy.kind==="multiply")return previous*Number(policy.factor);
  if(policy.kind==="divide")return previous/Number(policy.factor);
  if(policy.kind==="constantDivide")return Number(policy.factor)/previous;
  if(policy.kind==="sqrtScaled")return Math.sqrt(Number(policy.factor)*previous);
  return null;
}

function outsideValidRange(value,range){
  if(!Array.isArray(range)||value===null)return false;
  const [min,max]=range;
  return (min!==null&&min!==undefined&&value<Number(min))||(max!==null&&max!==undefined&&value>Number(max));
}

function penaltyFor(type1Count,type2Count){
  if(type2Count>1)return PHYSICS_CHEMISTRY_A_STEPWISE_RULES.multipleType2Penalty;
  if(type2Count===1)return PHYSICS_CHEMISTRY_A_STEPWISE_RULES.oneType2Penalty;
  if(type1Count>0)return PHYSICS_CHEMISTRY_A_STEPWISE_RULES.type1Penalty;
  return 0;
}

export function normalizePhysicsChemistryStepAnswer(value){
  return normalizedStepAnswer(value);
}

export function gradePhysicsChemistryStepwise(item,value){
  const policy=physicsChemistryStepwisePolicyFor(item);
  const answers=value?.steps&&typeof value.steps==="object"?value.steps:{};
  const numericValues={};
  const referenceValues=Object.fromEntries((item.steps||[]).filter(step=>step.type==="numeric").map(step=>[step.id,Number(step.value)]));
  const traversed={};
  const steps=[];
  let type1Count=0,type2Count=0,requiresReview=false;

  for(const step of item.steps||[]){
    const row=normalizedStepAnswer(answers[step.id]);
    const stepPolicy=policy.steps?.[step.id]||{};
    const rawNumeric=step.type==="numeric"?numberFrom(row.result):null;
    const numeric=rawNumeric===null?null:numericInExpectedUnit(rawNumeric,row.unit,stepPolicy);
    if(step.type==="numeric"&&numeric!==null)numericValues[step.id]=numeric;
    const anyInput=Boolean(row.work.trim()||row.result.trim()||row.unit.trim());
    if(!anyInput){
      steps.push({id:step.id,status:"unanswered",points:0,maxPoints:step.points,expected:step.expected,answer:row,errorType:null});
      continue;
    }

    if(!row.work.trim()){
      steps.push({id:step.id,status:"process-missing",points:0,maxPoints:step.points,expected:step.expected,answer:row,errorType:"process-omitted",note:"O processo desta etapa não ficou evidenciado."});
      continue;
    }

    if(processDenied(row.work)){
      requiresReview=true;
      steps.push({id:step.id,status:"contradiction-review",points:null,maxPoints:step.points,expected:step.expected,answer:row,errorType:null,note:"A justificação nega ou não mostra o processo desta etapa. A app não atribui pontos automáticos; compara com a resolução."});
      continue;
    }
    const relation=relationStatus(row.work,stepPolicy.acceptedRelations||step.accepted||[],rawNumeric);
    if(relation==="contradiction"){
      requiresReview=true;
      steps.push({id:step.id,status:"contradiction-review",points:null,maxPoints:step.points,expected:step.expected,answer:row,errorType:null,note:"A resolução escrita chega a um valor diferente do resultado indicado. A app não atribui pontos automáticos; compara com a resolução."});
      continue;
    }
    if(relation!=="accepted"){
      requiresReview=true;
      steps.push({id:step.id,status:"alternative-method-review",points:null,maxPoints:step.points,expected:step.expected,answer:row,errorType:null,note:"A app não conseguiu verificar automaticamente este processo. Pode ser cientificamente válido; compara-o com a resolução."});
      continue;
    }
    // Uma etapa que depende de valores anteriores (p. ex. Kc a partir das
    // concentrações) só demonstra o cálculo se esses valores foram determinados
    // nas etapas anteriores ou substituídos na própria etapa.
    if(stepPolicy.requires?.length&&!stepPolicy.requires.every(id=>traversed[id])&&!showsSubstitutedValues(row.work)){
      steps.push({id:step.id,status:"process-missing",points:0,maxPoints:step.points,expected:step.expected,answer:row,errorType:"process-omitted",note:"Esta etapa depende de valores que não foram determinados nas etapas anteriores nem substituídos aqui; o cálculo não ficou evidenciado."});
      continue;
    }
    traversed[step.id]=true;

    if(step.type==="text"){
      // Mesma comparação por membros: «Kc» sozinho ou a expressão com um fator a mais
      // deixam de confirmar o resultado simbólico.
      const accepted=[step.expected,...(step.accepted||[]),...(stepPolicy.acceptedRelations||[])].filter(Boolean);
      const correct=relationStatus(row.result||row.work,accepted)==="accepted";
      if(correct){
        steps.push({id:step.id,status:"correct",correct:true,points:step.points,maxPoints:step.points,expected:step.expected,answer:row,errorType:null});
      }else{
        type2Count+=1;
        steps.push({id:step.id,status:"analytical-error",correct:false,points:step.points,maxPoints:step.points,expected:step.expected,answer:row,errorType:2,note:"O processo base está identificado, mas o resultado simbólico não foi confirmado pela app."});
      }
      continue;
    }

    if(numeric===null){
      steps.push({id:step.id,status:"result-missing",points:0,maxPoints:step.points,expected:step.expected,answer:row,errorType:null,note:"Falta apresentar o resultado numérico da etapa."});
      continue;
    }

    let status="correct",errorType=null,note="",points=step.points,unitHandled=false;
    const unitScale=rawNumeric?Math.abs(numeric/rawNumeric):1;
    const roundingTolerance=declaredRoundingHalfUnit(row.result)*unitScale;
    const tolerance=Math.max(Number(step.tolerance)||0,roundingTolerance);
    const propagated=followThroughValue(stepPolicy.followThrough,numericValues,traversed,referenceValues);
    const matchValue=(candidate,candidateTolerance)=>{
      if(closeEnough(candidate,step.value,candidateTolerance))return "direct";
      if(propagated!==null&&closeEnough(candidate,propagated,Math.max(candidateTolerance,Math.abs(propagated)*0.005)))return "follow-through";
      return null;
    };
    let usedValue=numeric;
    let match=matchValue(numeric,tolerance);
    // Rendimento pedido em percentagem e escrito como razão (0,836 em vez de 83,6 %):
    // o valor está certo; é um erro de apresentação (tipo 2), não de cálculo.
    if(!match&&stepPolicy.acceptRatioForPercent&&!row.unit.trim()){
      const ratioMatch=matchValue(numeric*100,Math.max(Number(step.tolerance)||0,declaredRoundingHalfUnit(row.result)*100));
      if(ratioMatch){
        match=ratioMatch;
        usedValue=numeric*100;
        unitHandled=true;
        errorType=2;
        type2Count+=1;
        note="Pediu-se o resultado em percentagem: o valor está certo, mas foi apresentado como razão (erro de apresentação, tipo 2).";
      }
    }
    const direct=match==="direct";
    if(outsideValidRange(usedValue,stepPolicy.validRange)){
      // Um valor sem significado físico (p. ex. rendimento acima de 100 %) não
      // recebe crédito de propagação: o aluno devia ter detetado o erro.
      if(errorType===2)type2Count-=1;
      steps.push({id:step.id,status:"physically-invalid",correct:false,points:0,maxPoints:step.points,expected:step.expected,answer:row,errorType:null,note:"Este resultado não tem significado físico (por exemplo, um rendimento superior a 100 %). A etapa não recebe pontos, mesmo que resulte de um valor anterior."});
      continue;
    }
    if(match==="follow-through"){
      status="follow-through";
      note=(note?note+" ":"")+"A etapa está coerente com os valores obtidos anteriormente; conserva crédito metodológico e o erro anterior é tratado separadamente.";
    }else if(!match){
      status="numeric-error";
      errorType=1;
      type1Count+=1;
      note="Com a relação correta, a diferença numérica é tratada provisoriamente como erro de cálculo.";
    }else if(unitHandled){
      status="presentation-error";
    }

    if(!unitHandled&&stepPolicy.acceptedUnits?.length){
      const unitText=row.unit.trim();
      const wrongUnit=unitText&&!unitAccepted(unitText,stepPolicy);
      const missingFinalUnit=!unitText&&stepPolicy.final&&step.unit&&!stepPolicy.unitOptional;
      if(wrongUnit||missingFinalUnit){
        errorType=2;
        type2Count+=1;
        status=status==="correct"?"unit-error":status;
        note=(note?note+" ":"")+(wrongUnit
          ?"A unidade indicada não corresponde à grandeza pedida."
          :"No resultado final, a unidade está ausente ou não é reconhecida como equivalente.");
      }
    }

    steps.push({id:step.id,status,correct:direct,points,maxPoints:step.points,expected:step.expected,answer:row,errorType,note});
  }

  const answered=steps.some(step=>step.status!=="unanswered");
  if(!answered)return {status:"unanswered",final:false,correct:null,points:null,provisionalPoints:0,maxPoints:item.maxPoints||10,gradingMode:item.gradingMode,steps,requiresReview:false};

  const allProcessMissing=steps.filter(step=>step.status!=="unanswered").every(step=>["process-missing","result-missing"].includes(step.status));
  if(allProcessMissing&&PHYSICS_CHEMISTRY_A_STEPWISE_RULES.finalAnswerOnlyZero){
    return {
      status:"provisional-review",final:false,correct:null,points:null,provisionalPoints:0,maxPoints:item.maxPoints||10,gradingMode:item.gradingMode,steps,
      type1Count,type2Count,penalty:0,requiresReview,
      note:"Só o resultado final, sem processo percorrido, não permite atribuir pontuação num item organizado por etapas."
    };
  }

  const basePoints=steps.reduce((sum,step)=>sum+(Number.isFinite(step.points)?step.points:0),0);
  const penalty=penaltyFor(type1Count,type2Count);
  const provisionalPoints=requiresReview?null:Math.max(0,basePoints-penalty);
  return {
    status:"provisional-review",final:false,correct:null,points:null,provisionalPoints,maxPoints:item.maxPoints||10,gradingMode:item.gradingMode,steps,
    type1Count,type2Count,penalty,requiresReview,
    note:requiresReview
      ?"Há pelo menos uma etapa que a app não consegue avaliar automaticamente (processo alternativo, ou justificação que nega o próprio processo). A classificação não está disponível para essa parte da resposta."
      :"Indicação provisória segundo regras gerais de itens por etapas: soma das etapas e desvalorização por erros detetáveis. Não substitui os critérios específicos oficiais."
  };
}
