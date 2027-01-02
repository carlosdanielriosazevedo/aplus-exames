// O valor de cada membro de uma igualdade que o aluno escreveu: contas, pares, matrizes, «[x²/2]₀¹»,
// «lim(x→3)(x+3)», «8cis(π/2)». null para o que não se lê. Usado por lineChecks.js.
import {compact,structure} from "./mathWriting.js";
import {unknownsIn,valuesOf} from "./mathReadings.js";
import {asFunction} from "./functionFacts.js";

export const OPTIONS={combinations:true,letters:["e","i"]};
const SUPERSCRIPTS="⁰¹²³⁴⁵⁶⁷⁸⁹",SUBSCRIPTS="₀₁₂₃₄₅₆₇₈₉";
export const written=value=>String(Math.round(value*1e9)/1e9).replace(".",",").replace("-","−");

// «A média é 16/4» → «16/4»; «1050 € ao fim de um ano» → «1050»; «1ª linha: 1×2+2×1» → «1×2+2×1».
const LABEL=/^(?:\d+\s*\.?\s*[ªº°]?\s*)?[^\d(√[{=:]*(?:\p{L}{2}|(?<=[ªº°]\s*)Q)[^=:]*:\s*(?=[-−\d(√[|π])/u,SAYING=/^.*\p{L}{2}[^=]*?\s(?:é|são|vale|d[áa]|fica|custa|tem)\s+(?:de\s+|em\s+|igual\s+a\s+)?(?=[-−\d(√])/iu;
const UNIT=/(?<=[\d)²³])(?:\s*€|\s*u\.\s*a\.?|\s+(?:m|s|g|h|l|m\/s|km\/h)|\s+é\s[^\d()=]*|\s+\p{L}{2}[^\d()]*)\s*$/u;
// «9+16=25 e a raiz dá 5»: o membro é 25; o resto já é outra ideia.
const AFTERWARDS=/^(\s*[-−]?\d+(?:[.,/]\d+)?)\s*,?\s+(?:e|que|logo|portanto|ent[ãa]o|por\s+isso|cuja?)\s+\p{L}.*$/su;
// «x=12/3=4 e», antes de outra conta: esse «e» não é o número.
export const plainMember=side=>side.replace(/(?<=[\d)²³€])\s+e\s*$/u,"").replace(AFTERWARDS,"$1").replace(/€/g,"").replace(/(?<=[\d)])\s+x\s+(?=[\d(])/giu,"×").replace(/\((\d+,\d+)\)(?=[²³^])/gu,"$1").replace(LABEL,"").replace(SAYING,"").replace(UNIT,"").trim();

// «[x²/2]₀¹» vale F(1)−F(0).
const limitIn=text=>Number([...text.replace(/[_^{}]/g,"")].map(char=>SUBSCRIPTS.includes(char)?SUBSCRIPTS.indexOf(char):SUPERSCRIPTS.includes(char)?SUPERSCRIPTS.indexOf(char):/[−₋⁻]/u.test(char)?"-":char).join(""));
function bracketValue(member){
  const [,inner,low,high]=member.match(/^\[([^[\]]+)\]\s*(_\{?[-−]?\d+\}?|[₋₀-₉]+)\s*(\^\{?[-−]?\d+\}?|[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)$/u)||[],letters=inner?unknownsIn(inner):[];
  if(letters.length!==1)return null;
  const f=asFunction(inner,letters[0]),[a,b]=[low,high].map(limit=>f(limitIn(limit)));
  return a.length===1&&b.length===1?b[0]-a[0]:null;
}
// «lim(x→3)(x+3)» vale o que a expressão dá muito perto de 3. {value, margin}: `margin` é o erro da conta.
const LIMIT=/^lim\s*(?:\(\s*(\p{L})\s*(?:→|->)\s*([^()]+?)\s*\)|_?\{\s*(\p{L})\s*(?:→|->)\s*([^{}]+?)\s*\})?\s*(?=\S)/iu;
function limitValue(member,point){
  const found=member.match(LIMIT);
  if(!found)return null;
  const letter=found[1]||found[3]||"x",at=(found[2]||found[4]||point||"").replace("−","-").trim(),[,number,side]=at.match(/^([+-]?(?:\d+(?:[.,]\d+)?|∞))\s*\^?([⁺⁻+-]?)$/u)||[],f=asFunction(member.slice(found[0].length),letter);
  if(number===undefined)return null;
  if(/∞/.test(number)){
    const far=[1e5,1e7].map(x=>f(number.startsWith("-")?-x:x));
    if(far.some(values=>values.length!==1))return null;
    const [[a],[b]]=far;
    return Math.abs(b)>1e4?{value:Infinity*Math.sign(b),margin:0}:{value:b,margin:Math.abs(a-b)+1e-4};
  }
  const a=Number(number.replace(",",".")),near=[1e-5,1e-7].map(step=>/[⁻-]/u.test(side||"")?[f(a-step)]:/[⁺+]/u.test(side||"")?[f(a+step)]:[f(a-step),f(a+step)]);
  if(near.flat().some(values=>values.length!==1))return null;
  const [far,close]=near.map(sides=>sides.map(([value])=>value));
  if(close.some(value=>Math.abs(value)>1e5))return {value:Infinity,margin:0};
  return Math.max(...close)-Math.min(...close)>1e-3?null:{value:close[0],margin:Math.max(...far.map((value,index)=>Math.abs(value-close[index])))+1e-4};
}
// «8cis(π/2)» e «(4,6)−(1,2)», escritos de uma forma que se sabe ler.
function readable(text){
  const [,modulus,angle]=text.match(/^(.*?)\s*[×*·]?\s*cis\s*\(?(.+?)\)?$/iu)||[];
  if(angle)return `(${modulus||1})*(cos(${angle})+i*sen(${angle}))`;
  const [,first,sign,second]=text.match(/^(\([^()]+\))\s*([-−+])\s*(\([^()]+\))$/u)||[],[p,q]=[first,second].map(pair=>pair?structure(pair)?.parts:null);
  if(p&&q&&p.length===q.length)return `(${p.map((part,index)=>`(${part})${sign}(${q[index]})`).join(";")})`;
  // «(2,−1)·(3,4)»: o produto escalar.
  const [u,v]=(text.match(/^(\([^()]+\))\s*[.·⋅×*]\s*(\([^()]+\))$/u)||[]).slice(1).map(pair=>structure(pair)?.parts);
  return u&&v&&u.length===v.length&&u.length>1?u.map((part,index)=>`(${part})*(${v[index]})`).join("+"):text;
}

// Uma letra sozinha («E», «I») é um nome, não a constante. «C(5,2)» é uma conta.
// «(4+1, 6−2)» é um par: uma vírgula decimal não tem um espaço a seguir.
const isNumeric=text=>!/^\p{L}$/u.test(text)&&!/^\s*[[(][^()[\]]*,\s[^()[\]]*[\])]\s*$/u.test(text)&&!unknownsIn(text.replace(/(?<!\p{L})C\(\d+\s*[,;]\s*\d+\)/giu,"1")).filter(letter=>letter!=="i"&&letter!=="e").length&&valuesOf(text,OPTIONS).length>0;
const isPair=text=>/^[[\](].*[;,].*[[\])]$/u.test(compact(text))&&/\d/.test(text);
// {shown, text} para uma conta ou um par; {shown, value, margin} para um limite. `own`: só tem contas do
// aluno, e não o valor de uma função («f′(2)»).
export function readMember(side,facts,point){
  const shown=plainMember(side),bracket=bracketValue(shown),limit=bracket===null?limitValue(shown,point):null;
  if(limit)return {shown,own:true,...limit};
  const plain=readable(shown),text=bracket===null?facts.withValues(plain):written(bracket);
  return isNumeric(text)||isPair(text)?{shown,text,own:bracket!==null||text===plain,pair:!isNumeric(text)}:null;
}
// Os números que o membro vale: um, dois (parte real e imaginária) ou um por coordenada.
export function numbersOf(member){
  if(!member)return null;
  if(member.value!==undefined)return [member.value,0];
  const flat=text=>{const parts=structure(text)?.parts;return parts?parts.flatMap(flat):[valuesOf(text,OPTIONS)[0]?.[0]]};
  const values=member.pair?flat(member.text):valuesOf(member.text,OPTIONS)[0]||[];
  return values.length&&!values.includes(undefined)?values:null;
}
