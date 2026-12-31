// Passos a mais numa etapa de Matemática A (testador, 2026-12-31): «3x−12=0 ⇔ 3x=12 ⇔ x=4»
// na etapa que pede a equação levava zero, porque se comparava a caixa inteira com a resposta.
// Aqui lê-se cada afirmação. A etapa só é aceite quando o que se pede está lá E todas as outras
// afirmações foram confirmadas por cálculo exato. Uma contradição não pontua; o que não se
// consegue confirmar fica por classificar, nunca certo nem errado por adivinhação.
import {canonicalPolynomial,equivalentPolynomialEquation} from "./polynomial.js";

const NAME=/^[\p{L}′'_ₙ]+(?:\([^()]*\))?$/u;

// O teclado do telemóvel escreve «. » quando se carrega duas vezes no espaço. Um ponto seguido
// de espaço só pode ser decimal entre dois algarismos («2. 5»), e esse não se toca.
// Encostado a uma letra ou a um parêntese, o ponto é o sinal de vezes: «(x−3).(x+3)», «6x.(x²+1)²».
export function cleanMathPunctuation(value){
  return String(value??"")
    .replace(/(^|\S)(\s*)\.[ \t\u00a0]+(?=(\S?))/gu,(match,before,space,after)=>/\d/.test(before)&&!space&&/\d/.test(after)?match:`${before} `)
    .replace(/[ \t]*[.,;]+[ \t]*(?=\r?\n|$)/gu,"")
    .replace(/([\p{L}\d)²³′'])[ \t]*\.(?=[\p{L}(√])|([\p{L})²³′'])\.(?=\d)/gu,(match,left,before)=>`${left??before}·`)
    .trim();
}

export function splitStatements(value){
  return String(value??"").split(/\r?\n|<=+>|<-+>|[=-]+>|[⇔⟺↔⇒⟹→]/u).map(row=>cleanMathPunctuation(row)).filter(Boolean);
}

const compact=value=>String(value??"").toLowerCase().replace(/\s+/g,"").replace(/[−–]/g,"-").replace(/′/g,"'").replace(/²/g,"^2").replace(/³/g,"^3").replace(/[×·]/g,"*").replace(/:/g,"/");
const lettersIn=value=>[...new Set(compact(value).match(/\p{L}/gu)||[])];
function singleVariable(value){
  const letters=lettersIn(value);
  return letters.length===1&&/^[a-z]$/.test(letters[0])?letters[0]:null;
}
// Polinómio exato em `variable` (ou constante); null quando não se consegue ler.
function polynomial(value,variable="x"){
  const text=compact(value).replace(/,/g,".");
  if(!text||lettersIn(text).some(letter=>letter!==variable))return null;
  return canonicalPolynomial(text.split(variable).join("x"));
}
const sidesOf=value=>compact(value).split("=");
function equationIn(value,variable){
  const sides=sidesOf(value);
  return sides.length===2&&sides.every(side=>polynomial(side,variable)!==null)?sides.map(side=>side.replace(/,/g,".")).join("="):null;
}
function holdsAt(equation,variable,number){
  const [left,right]=equation.split("=").map(side=>polynomial(side.split(variable).join(`(${number})`),variable));
  return left!==null&&right!==null?left===right:null;
}
function rootsIn(value,variable){
  const text=compact(value);
  const set=text.match(/^(?:\p{L}{1,2}=)?\{([^{}]+)\}$/u);
  if(set)return set[1].split(set[1].includes(";")?";":",").map(root=>root.replace(/,/g,"."));
  const roots=[];
  for(const part of text.split(/ou|∨/u)){
    const [left,right,...rest]=part.split("=");
    if(left!==variable||!right||rest.length||lettersIn(right).length)return null;
    const number=right.replace(/,/g,".");
    if((number.match(/±/g)||[]).length>1)return null;
    roots.push(...(number.includes("±")?[number.replace("±","+"),number.replace("±","-")]:[number]));
  }
  return roots;
}

// Cada comparação devolve "consistent", "conflict" ou "unknown".
function numericIdentity(statement){
  const sides=sidesOf(statement);
  if(sides.length<2||lettersIn(statement).length)return "unknown";
  const values=sides.map(side=>polynomial(side));
  if(values.some(value=>value===null))return "unknown";
  return values.every(value=>value===values[0])?"consistent":"conflict";
}
function againstEquation(statement,reference,variable){
  if(!lettersIn(statement).length&&!statement.includes("{"))return numericIdentity(statement);
  const roots=rootsIn(statement,variable);
  if(roots){
    if(roots.some(root=>polynomial(root)===null))return "unknown";
    const checks=roots.map(root=>holdsAt(reference,variable,root));
    if(checks.includes(false))return "conflict";
    if(checks.includes(null))return "unknown";
    // Só confirma quando são todas as soluções; «x=2» sozinho numa equação com duas não chega.
    const product=`${roots.map(root=>`(${variable}-(${root}))`).join("*")}=0`;
    return equivalentPolynomialEquation(product,reference,variable)?"consistent":"unknown";
  }
  const equation=equationIn(statement,variable);
  if(!equation)return "unknown";
  return equivalentPolynomialEquation(equation,reference,variable)?"consistent":"conflict";
}
function againstValue(statement,variable,number){
  if(!lettersIn(statement).length)return numericIdentity(statement);
  const equation=variable&&equationIn(statement,variable);
  if(!equation)return "unknown";
  const holds=holdsAt(equation,variable,number);
  return holds===null?"unknown":holds?"consistent":"conflict";
}
// «f'(2)=3×2²−2=10»: o nome não é um cálculo; os outros membros têm de valer o mesmo.
function chainParts(statement){
  const sides=sidesOf(statement);
  const named=sides.length>1&&NAME.test(sides[0]);
  return {name:named?sides[0]:null,values:named?sides.slice(1):sides};
}
function verdict(relations){
  if(relations.includes("conflict"))return "conflict";
  return relations.every(relation=>relation==="consistent")?"correct":"unknown";
}

function expressionVerdict(spec,statements,accepts){
  const variable=singleVariable(spec.expected);
  const isEquation=variable&&equationIn(spec.expected,variable);
  const found=statements.findIndex(accepts);
  if(isEquation){
    if(found<0||statements.length<2)return null;
    const reference=equationIn(statements[found],variable);
    if(!reference)return "unknown";
    return verdict(statements.filter((_,index)=>index!==found).map(row=>againstEquation(row,reference,variable)));
  }
  // Expressões e cadeias de igualdades. Quando a própria resposta é uma igualdade sem nome
  // («√25=5», «8=2³»), a cadeia não se decompõe: só conta a afirmação inteira.
  const model=chainParts(spec.expected);
  const decomposable=model.values.length===1;
  const names=new Set([spec.expected,...(spec.accepted||[]),...(spec.prefixes||[]).map(prefix=>`${prefix}=0`)].map(row=>chainParts(row).name).filter(Boolean));
  const rows=statements.map(statement=>{
    const whole=accepts(statement),{name,values}=chainParts(statement);
    const readable=decomposable&&(!name||names.has(name));
    const hit=whole&&!(readable&&values.length>1)?0:readable?values.findIndex(value=>accepts(value)||(!!model.name&&accepts(`${model.name}=${value}`))):-1;
    return {statement,values:readable?values:null,hit};
  });
  const main=rows.find(row=>row.hit>=0);
  if(!main||(rows.length<2&&(!main.values||main.values.length<2)))return null;
  const letters=lettersIn(main.values?main.values.join("+"):"");
  const letter=letters.length===1?letters[0]:"x";
  const target=main.values?polynomial(main.values[main.hit],letter):null;
  const relations=[];
  for(const row of rows){
    if(row===main&&!row.values)continue;
    if(!row.values){relations.push("unknown");continue;}
    row.values.forEach((value,index)=>{
      if(row===main&&index===row.hit)return;
      const actual=polynomial(value,letter);
      relations.push(actual===null||target===null?"unknown":actual===target?"consistent":"conflict");
    });
  }
  return verdict(relations);
}

function valueVerdict(spec,statements,accepts){
  // «3×2²−2=10»: um cálculo sem nome também apresenta o valor, se os membros valerem o mesmo.
  // Numa fração conta o último membro, porque a forma final pode ser pedida (irredutível).
  const shows=row=>{
    if(accepts(row))return true;
    const sides=sidesOf(row);
    return sides.length>1&&(spec.type==="fraction"?sides.slice(-1):sides).some(side=>accepts(side))&&numericIdentity(row)==="consistent";
  };
  const found=statements.findIndex(shows);
  if(found<0)return null;
  const variable=[spec.expected,statements[found]].map(row=>chainParts(row).name).find(name=>/^[a-z]$/.test(name||""))||null;
  const number=spec.type==="fraction"?`${spec.numerator}/${spec.denominator}`:String(spec.value);
  // Com tolerância, o valor pedido é aproximado: substituí-lo não prova nem desmente nada.
  const exact=!(Number(spec.tolerance)>0)&&polynomial(number)!==null;
  return verdict(statements.filter((_,index)=>index!==found).map(row=>shows(row)?"consistent":exact?againstValue(row,variable,number):"unknown"));
}

// `accepts(texto)`: a regra atual da etapa, aplicada a uma só afirmação.
// Devolve null quando não há passos a mais ou quando falta o que a etapa pede.
export function developmentVerdict(spec,value,accepts){
  const read=text=>{
    const statements=splitStatements(text);
    if(!statements.length||statements.length>20)return null;
    return spec.type==="expression"?expressionVerdict(spec,statements,accepts):valueVerdict(spec,statements,accepts);
  };
  const result=read(value);
  // «3.2²−2=10»: entre algarismos, o ponto tanto pode ser decimal como sinal de vezes. Antes de
  // recusar a resolução, experimenta-se a outra leitura.
  if(result==="correct"||!/\d\.\d/.test(value))return result;
  return read(String(value).replace(/(\d)\.(?=\d)/g,"$1·"))==="correct"?"correct":result;
}
