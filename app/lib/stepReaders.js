// Leitores de uma conta: dizem que parte dela é cada etapa anterior. «(4−2)/(5−1)» é Δy a dividir por
// Δx. Usam-se em app/data/mathStepViews.js. Recebem um membro da igualdade já compactado
// («(4-2)/(5-1)») e devolvem {etapa: texto}, uma lista de leituras possíveis, ou null.
import {compact,isPlainNumber,piecesOf,structure} from "./mathWriting.js";
import {evaluate} from "./stepValues.js";

const GROUP="\\((?:[^()]|\\((?:[^()]|\\([^()]*\\))*\\))*\\)",PART=`-?\\p{L}+${GROUP}|${GROUP}|-?(?:√\\d+|[^-+*/^()=√!±]+)!?`;
const escape=text=>text.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
function compile(pattern){
  const ids=[],source=pattern.split(/(\{[^{}]+\})/).map(piece=>{
    const name=piece.match(/^\{(.+)\}$/)?.[1];
    if(!name)return escape(compact(piece));
    ids.push(name);
    return `(${PART})`;
  }).join("");
  return {ids,regex:new RegExp(`^${source}$`,"u")};
}
// «1000+{interest}»: a conta escrita assim, com a etapa no lugar das chavetas. «{dx^2}» é o quadrado
// dela: em «√(16+9)», Δx é √16.
export function template(...patterns){
  const compiled=patterns.map(compile),idOf=name=>name.replace("^2","");
  return {ids:[...new Set(compiled.flatMap(({ids})=>ids.map(idOf)))],anchored:true,read:text=>compiled.flatMap(({ids,regex})=>{
    const parts=text.match(regex)?.slice(1),found={};
    for(const [index,name] of parts?ids.entries():[]){
      const id=idOf(name),part=name===id?parts[index]:isPlainNumber(parts[index])?`√${parts[index]}`:null;
      if(part===null||(found[id]!==undefined&&evaluate(found[id])!==evaluate(part)))return [];
      found[id]=part;
    }
    return parts?[found]:[];
  })};
}
// «(2+4+4+6)/4», «8C2×12/20C3». `final`: também se lê no resultado («3/5»).
export const quotient=(top,bottom,{final=false}={})=>({ids:[top,bottom],final,read(text){
  const factors=piecesOf(text,/[*/]/),divisors=factors.filter(factor=>factor.startsWith("/"));
  if(piecesOf(text,/[+-]/).length>1||divisors.length!==1||!factors.at(-1).startsWith("/"))return null;
  return {[top]:factors.slice(0,-1).join(""),[bottom]:factors.at(-1).slice(1)};
}});
// A primeira conta da igualdade: «3×4−2», em «f′(2)=3×4−2=12−2=10».
export const calculation=id=>({ids:[id],read:text=>/\d.*[-+*/^]|√|!|\dc\d|c\(/.test(text)&&!isPlainNumber(text)&&evaluate(text)!==null?{[id]:text}:null});
export const lastNumber=id=>({ids:[id],read:text=>isPlainNumber(text)?{[id]:text}:null});
// «[x²/2]₀¹»: a primitiva e, se os limites forem os do enunciado, o próprio integral.
export const brackets=(id,{limits="",...revealed}={})=>({ids:[id,...Object.keys(revealed)],read(text){
  const [,inner,ends]=text.match(/^\[([^[\]]+)\]([^[\]=]*)$/u)||[];
  return inner&&/\p{L}/u.test(inner)?{[id]:inner,...(limits&&ends.replace(/[₀-₉]/gu,digit=>"₀₁₂₃₄₅₆₇₈₉".indexOf(digit)).replace(/\D/g,"")===limits?revealed:{})}:null;
}});
// «(4−1,6−2)», «]50−3;50+3[».
export const pairOf=(first,second)=>({ids:[first,second],read(text){const parts=structure(text)?.parts;return parts?.length===2?{[first]:parts[0],[second]:parts[1]}:null}});
// «]0,215; 0,285[»: os dois extremos, no próprio intervalo.
export const endsOf=(first,second)=>({ids:[first,second],final:true,partial:true,plain:true,read(text){
  // «de 72,06 a 77,94».
  // «72,06 g e 77,94 g», sem mais nada.
  const found=text.match(/^(?:de|entre)(-?\d+(?:[.,]\d+)?)(?:a|e|at[ée])(-?\d+(?:[.,]\d+)?)$/iu)||text.match(/^(-?\d+[.,]\d+)(?:g|%)?(?:e|a|;)(-?\d+[.,]\d+)(?:g|%)?$/iu);
  return found?{[first]:found[1],[second]:found[2]}:pairOf(first,second).read(text);
}});
// «lim (x−3)(x+3)/(x−3)=lim (x+3)=6».
export const limitMembers=(factorization,simplification)=>({ids:[factorization,simplification],read(text){
  const rest=text.replace(/^lim(?:_?\([^()]*(?:→|->)[^()]*\)|_?\{[^{}]*\}|\p{L}(?:→|->)-?\d+)?/u,""),[top,...others]=piecesOf(rest,/\//);
  if(!/x/.test(rest))return null;
  return others.length?(/\)\*?\(/.test(top)?{[factorization]:top}:null):{[simplification]:rest};
}});
// «3(x²+1)²×2x»: a derivada da função exterior, aplicada à interior, vezes a derivada da interior.
export const chainRule=(inner,outer,innerDerivative)=>({ids:[inner,outer,innerDerivative],read(text){
  const factor="(\\d+)\\*?\\(([^()]+)\\)\\^\\(?(\\d+)\\)?",rest="(?:\\(([^()']+)\\)|([^()*']+))";
  const straight=text.match(new RegExp(`^${factor}\\*?${rest}$`,"u")),turned=text.match(new RegExp(`^${rest}\\*${factor}$`,"u"));
  // «3(x²+1)²×(x²+1)′»: ainda sem a derivada da função interior.
  const open=text.match(new RegExp(`^${factor}\\*?\\(([^()]+)\\)'$`,"u"));
  if(open&&open[2]===open[4])return {[inner]:open[2],[outer]:`${open[1]}u^${open[3]}`};
  const [number,inside,power,derivative]=straight?[straight[1],straight[2],straight[3],straight[4]||straight[5]]:turned?[turned[3],turned[4],turned[5],turned[1]||turned[2]]:[];
  return number?{[inner]:inside,[outer]:`${number}u^${power}`,[innerDerivative]:derivative}:null;
}});
// «2³cis(3×π/6)», «8(cos(π/2)+i sen(π/2))».
export const polar=(modulus,argument)=>({ids:[modulus,argument],read(text){
  const found=text.match(/^(.+?)\*?cis\(?(.+?)\)?$/u)||text.match(/^(.+?)\*?\(cos\(?(.+?)\)?\+i\*?s[ei]n\(?.+\)$/u);
  return found?{[modulus]:found[1],[argument]:found[2]}:null;
}});
// «(2+i)+(1−3i)=3+4i»: a parte real está certa, mesmo que a imaginária não esteja.
export const complexParts=(real,imaginary)=>({ids:[real,imaginary],final:true,partial:true,read(text){
  const [,a,b]=text.match(/^(-?\d+(?:[.,]\d+)?)([-+](?:\d+(?:[.,]\d+)?)?)\*?i$/u)||[];
  return a?{[real]:a,[imaginary]:/\d/.test(b)?b.replace("+",""):`${b.replace("+","")}1`}:null;
}});
// «O mínimo é −4 e é atingido em x=2»: o valor e onde, cada um por si. Lê-se a frase toda.
export const extremum=(value,place)=>({ids:[value,place],sentence:true,read(text){
  const NUMBER="[-−+]?\\d+(?:[.,]\\d+)?",at=[...text.matchAll(new RegExp(`(?<!\\p{L})x\\s*=\\s*(${NUMBER})`,"giu"))].map(found=>found[1]),rest=text.replace(/(?<!\p{L})x\s*=\s*[-−+]?\d+(?:[.,]\d+)?|\p{L}\([^()]*\)/giu," ");
  const amount=(rest.match(new RegExp(`(?:m[íi]nimo|m[áa]ximo)[^\\d=;.]*?(?:=\\s*)?(${NUMBER})`,"iu"))||rest.match(new RegExp(`(${NUMBER})[^\\d=;.]*(?:m[íi]nimo|m[áa]ximo)`,"iu")))?.[1];
  return amount&&at.length===1?{[value]:amount.replace(/^\+/,""),[place]:at[0].replace(/^\+/,"")}:null;
}});
// «2³», em «2ˣ=2³», é o 8 escrito como potência.
export const powerOf=(id,base,value)=>({ids:[id],read:text=>new RegExp(`^${base}\\^\\(?-?\\d+\\)?$`).test(text)?{[id]:`${value}=${text}`}:null});
// «x=π/6+2kπ ou x=π−π/6+2kπ»: as duas famílias de soluções, ainda sem escolher as do intervalo.
export const generalSolutions=(first,second)=>({ids:[first,second],sentence:true,read(text){
  const found=text.match(/x\s*=\s*([^=∨]+?)\s*\+\s*2\s*k\s*π\s*(?:∨|ou|v|,|;)\s*x\s*=\s*([^=∨,;]+?)\s*\+\s*2\s*k\s*π/iu);
  return found?{[first]:`x=${found[1]}`,[second]:`x=${found[2]}`}:null;
}});
// «CP=P−C=(3,4)», na mesma linha que o raio.
export const vectorIn=(first,second)=>({ids:[first,second],sentence:true,read(text){
  const found=text.match(/(?<!\p{L})\p{Lu}{2}\s*[\u20d7→]?\s*=\s*(?:[^=;()]*=\s*)?(?:\([^()]*\)\s*=\s*)?\(\s*([-−]?\d+(?:[.,]\d+)?)\s*[,;]\s*([-−]?\d+(?:[.,]\d+)?)\s*\)/u);
  return found?{[first]:found[1],[second]:found[2]}:null;
}});
