// A mesma expressão escrita de outra maneira: «1,5×10+4» por «4+1,5×10», «−2i+3» por «3−2i»,
// «(y+1)²+(x−2)²=5²» por «(x−2)²+(y+1)²=25», «y−1=2(x−1)» por «y=2x−1».
//
// Só diz que sim quando os dois lados têm exatamente as mesmas parcelas, ou quando as duas equações
// definem a mesma linha do plano. Não troca um valor por outro igual («19» por «4+1,5×10»): isso já é
// a etapa seguinte. Quando a etapa pede uma forma («equação reduzida») e a resposta vem noutra, perde
// 1 ponto (situação 12 dos critérios gerais da prova 635).
import {lettersIn,readerOf,unknownsIn} from "./mathReadings.js";
import {compact,isPlainNumber,piecesOf,sidesOf,splitStatements} from "./mathWriting.js";
import {complexOf,evaluate,near} from "./stepValues.js";

const SUPERSCRIPTS="⁰¹²³⁴⁵⁶⁷⁸⁹",SUBSCRIPTS="₀₁₂₃₄₅₆₇₈₉";
// Aspas, «’», a seta dos vetores, «[AB]=», «²⁰C₃», «(n−1)2» e «2 cis π/3» como se escrevem na app.
export const tidyWriting=value=>String(value??"").replace(/(?<!\p{L})pi(?!\p{L})/giu,"π").replace(/[“”"«»\u20d6\u20d7]/gu,"").replace(/[’‘´`]/g,"'").replace(/\[(\p{Lu}{2})\](?=\s*[=≈])/gu,"$1").replace(/[ \t]*[.,;]+[ \t]*(?=\r?\n|$)/gu,"")
  .replace(/([⁰¹²³⁴-⁹]+)\s*([CA])\s*(?=[₀-₉\d])/gu,(match,digits,letter)=>`${[...digits].map(digit=>SUPERSCRIPTS.indexOf(digit)).join("")}${letter}`)
  .replace(/(?<=\d[CA])[₀-₉]+/gu,digits=>[...digits].map(digit=>SUBSCRIPTS.indexOf(digit)).join(""))
  .replace(/(\([^()]*[-−+][^()]*\))(?=\d)/gu,"$1×").replace(/(?<!\p{L})cis\s*(?=[^\s(])([^()]+?)\s*$/u,"cis($1)");

// ---------- as mesmas parcelas ----------
const figure=text=>text.replace(/\d+(?:[.,]\d+)?/g,number=>String(Number(number.replace(",","."))));
// «−1,50×10» → sinal, fatores e divisores por ordem alfabética.
function termKey(term){
  const negative=term.startsWith("-"),factors=piecesOf(term.replace(/^[+-]/,""),/[*/]/);
  const sorted=sign=>factors.filter((factor,index)=>factor.startsWith("/")===sign&&(index||!sign)).map(factor=>figure(factor.replace(/^[*/]/,""))).sort().join("*");
  return `${negative?"-":"+"}${sorted(false)}/${sorted(true)}`;
}
const termsOf=side=>piecesOf(compact(side).replace(/(\d)(?=[\p{L}(√])/gu,"$1*").replace(/\)(?=[\p{L}(√])/gu,")*"),/[+-]/).map(termKey).sort();
function samePermuted(a,b){
  const [x,y]=[termsOf(a),termsOf(b)];
  return x.length===y.length&&x.every((term,index)=>term===y[index]);
}

// ---------- retas e circunferências ----------
const POINTS=[[0.7,1.9],[-1.3,2.6],[3.1,-0.4],[2.2,5.7],[-4.5,-3.3],[6.4,0.8]];
// Uma equação em x e y, como função que se anula nos seus pontos; null quando não se lê.
function gapOf(equation){
  const sides=sidesOf(equation);
  if(sides.length!==2||sides.some(side=>!side)||lettersIn(equation).some(letter=>!["x","y"].includes(letter)))return null;
  const [left,right]=sides.map(side=>readerOf(side,{letters:["x","y"],strict:true}));
  return ([x,y])=>{const [a,b]=[left,right].map(read=>read({x:[x,0],y:[y,0]})[0]);return a&&b&&!a[1]&&!b[1]?a[0]-b[0]:null};
}
export function sameCurve(a,b){
  const [f,g]=[gapOf(a),gapOf(b)];
  if(!f||!g)return false;
  const values=POINTS.map(point=>[f(point),g(point)]);
  if(values.some(([p,q])=>p===null||q===null||near(q,0)))return false;
  const ratio=values[0][0]/values[0][1];
  return !near(ratio,0)&&values.every(([p,q])=>near(p/q,ratio));
}
// «y=2x−1», por qualquer ordem, ou «(x−2)²+(y+1)²=25».
function isReduced(equation){
  const [left,right]=sidesOf(compact(equation));
  if(left==="y")return !/[()]/.test(right)&&piecesOf(right,/[+-]/).length<=2;
  const squares=piecesOf(left,/[+-]/);
  return squares.length===2&&squares.every(part=>/^\+?(?:\([xy][+-][\d.,/]+\)|[xy])\^2$/.test(part))&&unknownsIn(right).length===0;
}

// `value` é a resposta esperada com outra escrita? "same"; {form:true} se não tem a forma pedida;
// {unfinished} se falta a última conta; ou null.
export function equivalentWriting(spec,value,{nameOptional=false,statement=""}={}){
  if(spec.type!=="expression"||String(value??"").length>300)return null;
  const statements=splitStatements(tidyWriting(value)),[expected]=splitStatements(spec.expected).slice(-1);
  if(statements.length!==1||!expected||/[;{}∨∪<>≤≥]/u.test(expected))return null;
  const [text]=statements,sides=sidesOf(text),wanted=sidesOf(expected),unknowns=unknownsIn(expected).filter(letter=>letter!=="i");
  if(sides.length>Math.max(2,wanted.length))return null;
  if(unknowns.includes("x")&&unknowns.includes("y")&&wanted.length===2){
    // Copiar a equação do enunciado não é responder.
    if(!sameCurve(text,expected)||compact(statement).includes(compact(text)))return null;
    return isReduced(text)||!/reduzida/iu.test(`${spec.label} ${statement}`)?"same":{form:true};
  }
  const last=sides.at(-1),target=wanted.at(-1);
  const named=sides.length===wanted.length&&sides.slice(0,-1).every((side,index)=>samePermuted(side,wanted[index])||(isPlainNumber(wanted[index])&&near(evaluate(side)??NaN,evaluate(wanted[index]))));
  if(((nameOptional&&sides.length===1)||named)&&termsOf(target).length>1&&samePermuted(last,target))return "same";
  if(!nameOptional)return null;
  // «−2/2+4i/2» por «−1+2i».
  if(/i$|i(?=[+-])/u.test(compact(target))&&/\//.test(last)&&!/\/[^+-]*i/u.test(compact(last))){
    const [a,b]=[last,target].map(complexOf);
    if(a&&b&&near(a[0],b[0])&&near(a[1],b[1])&&compact(last).length<16)return {unfinished:last};
  }
  return null;
}
// «tg(45°)=x/20» ou «tg(45°)=altura/20» por «tg(45°)=h/20», e «s′(x)=2x+3» por «s′(t)=2t+3»: a mesma
// resposta com outra letra para a incógnita. {text, typed, meant}, ou null.
const FUNCTIONS=/^(?:sen|sin|cos|tan|tg|log|ln|lim|sqrt|raiz|cis|exp|arc\p{L}*)$/iu;
export function otherUnknown(spec,value){
  const expected=splitStatements(spec.expected).at(-1)||"",wanted=unknownsIn(sidesOf(expected).at(-1)).filter(letter=>letter!=="e"&&letter!=="i");
  if(spec.type!=="expression"||wanted.length!==1||/[;{}∨∪<>≤≥∫]/u.test(expected))return null;
  const [meant]=wanted,source=tidyWriting(value),words=(source.match(/\p{L}{4,}/gu)||[]).filter(word=>!FUNCTIONS.test(word));
  if(words.length)return words.every(word=>compact(word)===compact(words[0]))?{text:source.split(words[0]).join(meant),typed:words[0],meant}:null;
  const typed=unknownsIn(sidesOf(source).at(-1)).filter(letter=>letter!=="e"&&letter!=="i");
  // «F(2)−F(0)»: o F é uma função, não a incógnita.
  if(typed.length!==1||typed[0]===meant||new RegExp(`${typed[0]}['′]*\\s*\\([^()]*\\)`,"iu").test(sidesOf(source).at(-1)))return null;
  return {text:source.replace(new RegExp(`(?<!\\p{L})${typed[0]}(?!\\p{L})|(?<=\\d)${typed[0]}(?!\\p{L})`,"giu"),meant),typed:typed[0],meant};
}
// «lim (x+3)» por «x+3», quando a etapa não pede o limite. O ponto tem de ser o do enunciado.
const pointOf=text=>compact(text).match(/\p{L}(?:→|->)([^\s(){}]+?)(?=[)}(\p{L}]|$)/u)?.[1];
export const withoutLimit=(value,statement="")=>pointOf(value)&&pointOf(statement)&&pointOf(value)!==pointOf(statement)?null:String(value).replace(/^\s*lim(?:\s*\(\s*\p{L}\s*(?:→|->)[^()]*\)|\s*_?\{?\s*\p{L}\s*(?:→|->)\s*[^\s(){}]+\}?)?\s*(?=\S)/iu,"").replace(/^\(([^()]*)\)$/u,"$1");
// «f(x)→2 quando x→∞» e «quando x→∞, f(x) tende para 2» dizem «lim f(x)=2».
const GOING="\\p{L}\\s*(?:→|->|tende\\s+para)\\s*[-−+±]*\\s*(?:∞|infinito|\\d+)",ENDING=new RegExp(`[,\\s]*(?:quando|para|com)\\s+${GOING}[.\\s]*$`,"iu"),STARTING=new RegExp(`^\\s*(?:quando|para|com)?\\s*${GOING}\\s*,\\s*`,"iu");
export const asLimit=text=>/→|->|tende/iu.test(text)?String(text).replace(ENDING,"").replace(STARTING,"").replace(/^\s*(?:lim\s*)?(\p{L}\s*\(\s*\p{L}\s*\))\s*(?:tende\s+para|→|->)\s*(?=[-−+]?\d)/iu,"lim $1="):String(text);
