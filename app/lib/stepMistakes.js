// Uma resolução escrita que não chega à resposta certa: falta a passagem final, ou há um só passo
// errado e o resto é coerente com ele.
//
// Critérios gerais da prova 635 (IAVE, 2026), por palavras nossas:
// - situação 10: se à etapa só falta a passagem final, perde 1 ponto; se falta mais, vale no máximo
//   metade, arredondada para baixo;
// - situação 8: um engano ocasional numa conta tira 1 ponto à etapa;
// - situação 9: um erro que mostra que não se sabe uma regra deixa a etapa em metade, no máximo.
// Dois passos errados na mesma etapa descontam cada um o seu. Mais do que dois, ou duas regras mal
// aplicadas, já não é um engano ocasional: vale zero.
// Só conta o que se vê: um valor errado sem contas («x=5») não mostra onde está o erro e vale zero.
import {nearValue,readerOf,roundingSpread,sameValue,valuesOf} from "./mathReadings.js";
import {compact,isFinal,isPlainFraction,isPlainNumber,piecesOf} from "./mathWriting.js";

const roundingOf=text=>isPlainNumber(text)?0.5*10**-((compact(text).split(/[.,]/)[1]||"").length)*(/[.,]/.test(compact(text))?1:0):0;
const realValue=(text,options)=>{const [found]=valuesOf(text,{...options,strict:true});return found&&Math.abs(found[1])<1e-12?found[0]:null};
const close=(a,b)=>nearValue([a,0],[b,0]);

// Quantas contas, umas dentro das outras, faltam fazer: «2+4+4+6» tem uma, «√(16+9)» tem duas.
export function pendingCalculations(text){
  let source=compact(text).replace(/\((-?\d+(?:[.,]\d+)?)\)/g,"$1").replace(/--/g,"+");
  if(isPlainNumber(source)||(isFinal(source)&&!/^[+-]?√(?:1|4|9|16|25|36|49|64|81|100|121|144|169|196|225|400|625|900)$/u.test(source)))return 0;
  if(/^\(.+\)$/.test(source)&&piecesOf(source,/[-+*/]/).length<2&&closes(source))source=source.slice(1,-1);
  for(const separator of [/[+-]/,/[*/]/]){
    const pieces=piecesOf(source,separator).map(piece=>piece.replace(/^[-+*/]/,""));
    if(pieces.length>1)return 1+Math.max(...pieces.map(pendingCalculations));
  }
  const inner=source.match(/^(?:√|sqrt|\||[a-zç]+)?\(?(.+?)\)?(?:\||!|\^\(?-?\d+\)?|°|%)?$/u)?.[1];
  if(!inner||inner===source)return /\d/.test(source)?1:0;
  return 1+pendingCalculations(inner);
}
function closes(source){
  let depth=0;
  return [...source].every((char,index)=>{if(char==="(")depth++;else if(char===")")depth--;return depth>0||index===source.length-1});
}

// ---------- equações ----------
// A equação verifica-se quando a letra vale `value`? `radius`: o que se perdeu ao arredondar.
function equationHolds(sides,letter,value,radius,options){
  const read=sides.map(side=>readerOf(side,{...options,letters:[letter]}));
  const at=(reader,x)=>reader({[letter]:[x,0]}).filter(([,imaginary])=>Math.abs(imaginary)<1e-12).map(([real])=>real);
  for(let index=1;index<sides.length;index++){
    const gaps=x=>at(read[index-1],x).flatMap(a=>at(read[index],x).map(b=>close(a,b)?0:a-b));
    const here=gaps(value);
    if(!here.length)return null;
    if(here.includes(0))continue;
    const [low,high]=[value-radius,value+radius].map(x=>gaps(x)[0]);
    if(!radius||low===undefined||high===undefined||low*high>0)return false;
  }
  return true;
}
// Os números escritos numa equação, com os coeficientes e os expoentes.
const figures=text=>(compact(text).match(/\d+(?:[.,]\d+)?/g)||[]).map(number=>Number(number.replace(",","."))).filter(Boolean);
// «3x=12 ⇔ x=9» (12−3) ou «3x−12=0 ⇔ 3x=−12»: o resultado vem de outra operação ou de um sinal que
// não mudou ao passar de membro.
export function wrongRule(equation,found,target){
  const numbers=figures(equation);
  // Em «1=2+b», ninguém multiplica nem divide: «b=−2» é um engano, e não uma regra.
  const scaled=/\d\*?\p{L}|\p{L}\*?\d|\/|\^/u.test(compact(equation));
  if(close(found,-target)||(scaled&&target&&close(found,1/target)))return true;
  return numbers.some((a,i)=>numbers.some((b,j)=>i!==j&&[a+b,a-b,b-a,-a-b,...(scaled?[a*b,-a*b,a/b,-a/b]:[])].some(value=>!close(value,target)&&close(value,found))));
}

// ---------- contas ----------
// «√(16+9)=√16+√9», «4²=8», «√25=12,5»: a regra está errada. «9×2=19»: é um engano.
export function wrongProperty(previous,wrong,options){
  // «6/18=1/4» é uma simplificação mal feita; «1/4» já está acabado.
  const [before,after]=[pendingCalculations(previous),isPlainFraction(wrong)?0:pendingCalculations(wrong)],source=compact(previous);
  const count=text=>(compact(text).match(/[-+*/^√!]/g)||[]).length;
  if(after>0&&count(wrong)>=count(previous))return true;
  const value=realValue(wrong,options);
  if(value===null)return false;
  const power=source.match(/^\(?(-?\d+(?:[.,]\d+)?)\)?\^\(?(\d+)\)?$/),root=source.match(/^√\(?(\d+(?:[.,]\d+)?)\)?$/u),ratio=source.match(/^\(?(-?\d+(?:[.,]\d+)?)\)?\/\(?(-?\d+(?:[.,]\d+)?)\)?$/);
  const number=text=>Number(text.replace(",","."));
  if(power)return close(value,number(power[1])*number(power[2]));
  if(root)return close(value,number(root[1])/2);
  if(ratio)return close(value,number(ratio[2])/number(ratio[1]));
  const squares=source.match(/^√\(\(?(-?\d+(?:[.,]\d+)?)\)?\^2([+-])\(?(-?\d+(?:[.,]\d+)?)\)?\^2\)$/u);
  if(squares&&[1,-1].some(sign=>close(Math.abs(value),Math.abs(Math.abs(number(squares[1]))+sign*Math.abs(number(squares[3]))))))return true;
  // «√(3²+4²)=√(6+16)»: uma ou mais potências feitas como multiplicações.
  const powers=[...source.matchAll(/(\d+(?:[.,]\d+)?)\^\(?(\d+)\)?/g)];
  for(let chosen=1;chosen<2**Math.min(powers.length,4);chosen++){
    let index=0;
    const naive=realValue(source.replace(/(\d+(?:[.,]\d+)?)\^\(?(\d+)\)?/g,(match,base,exponent)=>chosen&(1<<index++)?String(number(base)*Number(exponent)):match),options);
    if(naive!==null&&close(value,naive))return true;
  }
  if(after===0)return false;
  // «3×4−2=3×2»: o que se calculou não era uma conta que se pudesse fazer primeiro.
  const [a,b]=[source,compact(wrong)].map(text=>text.match(/\d+(?:[.,]\d+)?|./gu));
  let start=0,end=0;
  while(start<Math.min(a.length,b.length)&&a[start]===b[start])start++;
  while(end<Math.min(a.length,b.length)-start&&a.at(-1-end)===b.at(-1-end))end++;
  const middle=a.slice(start,a.length-end).join(""),replaced=b.slice(start,b.length-end).join("");
  if(!isPlainNumber(replaced)||isPlainNumber(middle))return false;
  const grouped=realValue(`${a.slice(0,start).join("")}(${middle})${a.slice(a.length-end).join("")}`,options),whole=realValue(previous,options);
  return before>1&&(grouped===null||whole===null||!close(grouped,whole));
}

// ---------- dois passos errados ----------
// O valor da grandeza em cada passo: o do membro, ou a solução da equação, se for do 1.º grau.
function valueAt(link,options){
  if(link.member!==undefined)return realValue(link.member,options);
  if(link.sides.length!==2)return null;
  const [left,right]=link.sides.map(side=>readerOf(side,{...options,letters:[link.letter],strict:true}));
  const gap=x=>{const [a,b]=[left,right].map(read=>read({[link.letter]:[x,0]})[0]);return a&&b&&!a[1]&&!b[1]?a[0]-b[0]:null};
  const [zero,one,two]=[0,1,2].map(gap);
  return [zero,one,two].includes(null)||close(one,zero)||!close(two-one,one-zero)?null:-zero/(one-zero);
}
// «√(9+16)=√26=5,2»: cada passo errado, e tudo o resto coerente com o anterior.
function twoMistakes(links,good,options){
  const values=links.map(link=>valueAt(link,options));
  if(good(links[0])!==true||values.includes(null))return null;
  const breaks=values.flatMap((value,index)=>{
    if(!index)return [];
    const margin=(roundingOf(links[index].member??"")+roundingOf(links[index-1].member??""))*1.01+[links[index],links[index-1]].reduce((sum,link)=>sum+(link.member===undefined?0:roundingSpread(link.member,options)),0);
    return close(value,values[index-1])||Math.abs(value-values[index-1])<=margin?[]:[index];
  });
  if(breaks.length!==2||breaks.some(index=>links[index-1].member!==undefined&&isPlainNumber(links[index-1].member)))return null;
  const mistakes=breaks.map(index=>{
    const [previous,wrong]=[links[index-1],links[index]],ofEquation=previous.member===undefined;
    return {from:previous.member??previous.text,to:ofEquation?wrong.text:wrong.member??wrong.text,ofEquation,concept:ofEquation?wrongRule(previous.text,values[index],values[index-1]):wrong.member===undefined||wrongProperty(previous.member,wrong.member,options)};
  });
  const concepts=mistakes.filter(mistake=>mistake.concept).length;
  return concepts>1?null:{verdict:concepts?"concept":"slip",mistakes};
}

// ---------- a resolução ----------
// `links`: por ordem, {text, member} para o valor da grandeza pedida e {text, sides, letter} para uma
// equação nela. `right(texto)`: é o valor certo? `start`: a equação de onde o aluno partiu.
// `repeats(texto)`: já é a resposta de outra etapa. Devolve null, {verdict:"incomplete", onlyLast} ou
// {verdict:"slip"|"concept", from, to, target}; com dois passos errados, {verdict, mistakes}.
export function writtenMistake({links,target,right,start=null,repeats=()=>false,options={}}){
  if(!links.length)return null;
  const last=links.at(-1);
  // «x²−9=(x−3)(x+3)» verifica-se sempre: não diz nada sobre o valor.
  const identity=link=>[1.37,-2.61,7.19].every(value=>equationHolds(link.sides,link.letter,value,0,options)!==false);
  const holds=(link,value,radius)=>identity(link)?null:equationHolds(link.sides,link.letter,value,radius,options);
  const good=link=>link.member!==undefined?right(link.member):holds(link,target,0);
  if(links.every(link=>good(link)===true)){
    // «13/3» está acabado; «16/4» ainda se pode calcular.
    const plain=last.member!==undefined&&(isPlainNumber(last.member)||(isPlainFraction(last.member)&&!Number.isInteger(realValue(last.member,options))));
    if(plain||repeats(last.text))return null;
    const pending=last.member!==undefined?pendingCalculations(last.member):Math.max(...last.sides.map(side=>pendingCalculations(side.replace(/ω|\p{L}/gu,"1"))));
    return {verdict:"incomplete",onlyLast:pending<=1&&(last.member!==undefined||last.sides.some(isPlainNumber)),left:last.text};
  }
  // O valor a que o aluno chegou, e tudo o que é coerente com ele.
  const final=last.member===undefined?null:realValue(last.member,options);
  if(final===null||right(last.member)!==false)return null;
  const radius=roundingOf(last.member)*1.01+roundingSpread(last.member,options);
  const follows=link=>{
    if(link.member===undefined)return holds(link,final,radius);
    if(sameValue(link.member,last.member,options)===true)return true;
    const value=realValue(link.member,options);
    return value===null?null:Math.abs(value-final)<=radius+roundingOf(link.member)*1.01+roundingSpread(link.member,options);
  };
  let broken=links.findIndex(link=>good(link)!==true);
  if(links.slice(broken).some(link=>follows(link)!==true))return twoMistakes(links,good,options);
  const working=links.length-broken;
  if(broken===0){
    // Começou logo com o passo errado: só se vê o erro se partir da equação da etapa anterior.
    if(!start||working<2||links[0].member!==undefined||equationHolds(start.sides,start.letter,target,0,options)!==true)return null;
    return {verdict:wrongRule(start.text,final,target)?"concept":"slip",from:start.text,to:links[0].text,ofEquation:true};
  }
  const [previous,wrong]=[links[broken-1],links[broken]];
  // «sen x=1/2 ⇔ x=π/6», quando se pede 5π/6: resolve a equação, por isso não é um engano na conta.
  if(previous.member===undefined&&follows(previous)===true)return null;
  if(previous.member!==undefined&&isPlainNumber(previous.member)&&isPlainNumber(wrong.member??""))return null;
  // «1000×1,4=1400»: a conta está bem feita; o que falhou foi arredondar antes.
  if(previous.member!==undefined&&wrong.member!==undefined&&sameValue(previous.member,wrong.member,options)===true)return null;
  if(previous.member!==undefined&&wrong.member!==undefined)return {verdict:wrongProperty(previous.member,wrong.member,options)?"concept":"slip",from:previous.member,to:wrong.member,last:working===1};
  if(previous.member!==undefined)return null;
  return {verdict:wrongRule(previous.text,final,target)?"concept":"slip",from:previous.text,to:wrong.text,ofEquation:true,last:working===1};
}
