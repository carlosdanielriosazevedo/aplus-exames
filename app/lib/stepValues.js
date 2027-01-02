// Ferramentas para refazer uma etapa com os valores do próprio aluno: ler o que ele escreveu,
// fazer a conta e voltar a escrever o resultado de forma exata. Usado por app/data/mathStepChains.js.
import {canonicalPolynomial} from "./polynomial.js";
import {lettersIn,valuesOf} from "./mathReadings.js";
import {compact,sidesOf} from "./mathWriting.js";

const near=(a,b)=>Math.abs(a-b)<=1e-9*Math.max(1,Math.abs(a),Math.abs(b));
// Tira só o ruído das contas em vírgula flutuante (0,30000000000000004).
const tidy=value=>{const rounded=Math.round(value*1e9)/1e9;return Math.abs(rounded-value)<=1e-13*Math.max(1,Math.abs(value))?rounded:value};

// Valor real de uma conta com a leitura normal da escrita; null quando não se lê ou não é real.
export function evaluate(text,values={}){
  const known=Object.fromEntries(Object.entries(values).map(([letter,value])=>[letter,[value,0]]));
  const [found]=valuesOf(text,{values:known,letters:["e","π"],combinations:true,strict:true});
  return found&&Math.abs(found[1])<1e-12&&Number.isFinite(found[0])?tidy(found[0]):null;
}

// ---------- escrever números ----------
const typed=number=>String(number).replace("-","−").replace(".",",");
export function fractionOf(value,limit=2000){
  if(!Number.isFinite(value))return null;
  for(let q=1;q<=limit;q++)if(near(Math.round(value*q)/q,value))return [Math.round(value*q),q];
  return null;
}
const isDecimal=value=>near(Math.round(value*1e4)/1e4,value);
// √n/q com a raiz simplificada: «2√5», «√3/2».
function surd(n,q){
  let factor=1;
  for(let k=Math.floor(Math.sqrt(n));k>1;k--)if(n%(k*k)===0){factor=k;n/=k*k;break}
  const shared=(a,b)=>b?shared(b,a%b):a,common=shared(factor,q);
  return `${factor/common===1?"":factor/common}√${n}${q/common===1?"":`/${q/common}`}`;
}
// «−2», «2,5», «13/3», «2√5», «2π/3»; null quando não há uma escrita exata simples.
export function exact(value){
  if(!Number.isFinite(value))return null;
  if(Math.abs(value)<1e-9)return "0";
  if(isDecimal(value))return typed(Math.round(value*1e4)/1e4);
  const fraction=fractionOf(value);
  if(fraction)return `${typed(fraction[0])}/${fraction[1]}`;
  const square=fractionOf(value*value);
  if(square)return `${value<0?"−":""}${surd(square[0]*square[1],square[1])}`;
  const angle=fractionOf(value/Math.PI,24);
  if(angle)return `${angle[0]<0?"−":""}${Math.abs(angle[0])===1?"":Math.abs(angle[0])}π${angle[1]===1?"":`/${angle[1]}`}`;
  return null;
}
// O mesmo, entre parênteses quando é negativo ou uma fração: «3×(−2)²».
export function inside(value){const text=exact(value);return text===null?null:/^[\d,]+$/.test(text)?text:`(${text})`}
// «+3», «−2»; vazio quando é zero.
export function signed(value){const text=exact(Math.abs(value));return text===null?null:near(value,0)?"":`${value<0?"−":"+"}${text}`}
// a·x+b: «2x−1», «x+3», «−x», «4».
export function linearText(a,b,variable="x"){
  if(near(a,0))return exact(b);
  const factor=near(Math.abs(a),1)?"":inside(Math.abs(a));
  return `${a<0?"−":""}${factor}${variable}${signed(b)}`;
}

// a+b·i: «2−3i», «8i», «−1».
export function complexText(a,b){
  const [real,imaginary]=[exact(a),exact(Math.abs(b))];
  if(real===null||imaginary===null)return null;
  if(near(b,0))return real;
  return `${near(a,0)?(b<0?"−":""):`${real}${b<0?"−":"+"}`}${near(Math.abs(b),1)?"":imaginary}i`;
}

// As mesmas com frações: «−1+(3/2)i», «−1+3/2i», «−1+3i/2». A primeira é a de complexText.
export function complexForms(a,b){
  const text=complexText(a,b),[p,q]=fractionOf(Math.abs(b),60)||[],real=fractionOf(a,60);
  if(text===null||!q||(q===1&&real?.[1]===1))return text===null?null:[text];
  const reals=near(a,0)?[""]:[...new Set([exact(a),real?`${String(real[0]).replace("-","−")}${real[1]>1?`/${real[1]}`:""}`:exact(a)])],sign=b<0?"−":near(a,0)?"":"+",top=p===1?"":p;
  const imaginary=q===1?[`${top}i`]:[`(${p}/${q})i`,`${p}/${q}i`,`${top}i/${q}`,`(${top}i)/${q}`];
  return [...new Set([text,...reals.flatMap(part=>imaginary.map(other=>`${part}${sign}${other}`))])];
}

// ---------- expressões do aluno ----------
// Valor complexo de uma conta com «i»: [parte real, parte imaginária]; null quando não se lê.
export function complexOf(text){
  const [found]=valuesOf(text,{letters:["i"],strict:true});
  return found?found.map(tidy):null;
}
// Coeficientes do polinómio, do grau 0 para cima; null quando não é um polinómio na variável.
export function coefficients(text,variable="x"){
  if(lettersIn(text).some(letter=>letter!==variable))return null;
  const source=compact(text).replace(/,/g,".").split(variable).join("x");
  const canonical=canonicalPolynomial(source);
  return canonical===null?null:canonical.split(",").map(part=>{const [n,d]=part.split("/").map(Number);return n/(d||1)});
}
// Soluções reais de uma equação do 1.º ou do 2.º grau, por ordem crescente; null quando não se lê.
export function solutions(equation,variable="x"){
  const sides=sidesOf(equation);
  if(sides.length!==2)return null;
  const [left,right]=sides.map(side=>coefficients(side,variable));
  if(!left||!right)return null;
  const [c=0,b=0,a=0,...rest]=Array.from({length:Math.max(left.length,right.length)},(_,k)=>(left[k]||0)-(right[k]||0));
  if(rest.some(Boolean))return null;
  if(!a)return b?[tidy(-c/b)]:null;
  const delta=tidy(b*b-4*a*c);
  if(delta<0)return [];
  const roots=[-1,1].map(sign=>tidy((-b+sign*Math.sqrt(delta))/(2*a))).sort((x,y)=>x-y);
  return near(roots[0],roots[1])?[roots[0]]:roots;
}
export function solution(equation,variable="x"){const found=solutions(equation,variable);return found?.length===1?found[0]:null}
// O único zero da função em [−20, 20], se for um número simples.
export function onlyZero(text,variable="x"){
  const polynomial=coefficients(text,variable);
  if(polynomial)return solution(`${text}=0`,variable);
  const zeros=[];
  for(let k=-80;k<=80;k++){const value=evaluate(text,{[variable]:k/4});if(value!==null&&near(value,0))zeros.push(k/4)}
  return zeros.length===1?zeros[0]:null;
}
// «3x²−2» com x=2: «3×2²−2». Nas contas com parcelas negativas, «3×(−2)²−2».
export function substitute(text,value,variable="x"){
  const written=inside(value);
  if(written===null)return null;
  return String(text).replace(new RegExp(`(\\d|\\))?\\s*[·×*]?\\s*(?<!\\p{L})${variable}(?!\\p{L})`,"giu"),(match,before)=>before?`${before}×${written}`:written);
}
// F(b)−F(a), com cada extremo escrito na primitiva.
export function betweenLimits(primitive,from,to,variable="x"){
  const [top,bottom]=[to,from].map(limit=>substitute(primitive,limit,variable));
  if(top===null||bottom===null)return null;
  const wrap=part=>/[+−-]/.test(part.replace(/^[+−-]/,""))?`(${part})`:part;
  return `${wrap(top)}−${wrap(bottom)}`;
}
// Os números escritos, por ordem: «A={4800;2400}» dá [4800, 2400].
export const numbersIn=text=>(compact(text).match(/-?\d+(?:[.,]\d+)?/g)||[]).map(number=>Number(number.replace(",",".")));
// «(−1, 3)», «[47;53]», «((0+6)/3,(0+3)/3)»: o valor de cada componente; null quando não se lê.
export function componentsOf(text){
  const inner=compact(text).match(/^[([{](.*)[)\]}]$/u)?.[1];
  if(!inner)return null;
  const parts=[];let depth=0,start=0;
  [...inner].forEach((char,index)=>{
    if("([{".includes(char))depth++;
    else if(")]}".includes(char))depth--;
    else if(!depth&&(char===";"||(char===","&&!inner.includes(";")))){parts.push(inner.slice(start,index));start=index+1}
  });
  parts.push(inner.slice(start));
  const values=parts.map(part=>evaluate(part));
  return values.includes(null)?null:values;
}
export {near};
