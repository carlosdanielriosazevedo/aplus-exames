// A mesma resposta escrita de outra maneira, nas etapas que não pedem uma conta: «G(2,1)» por
// «G=(2,1)», «1 e 3» por «Z={1; 3}», «]1,+∞[» por «x>1», «4 4» por «(4,4)», «f cresce em [2,+∞[ e
// decresce em ]−∞,2]» por «f decresce se x<2 e cresce se x>2».
//
// A forma lê-se da resposta esperada (`spec.expected`), por isso também serve quando a etapa foi
// refeita com os valores do aluno (stepChains.js). Só diz que sim quando lê tudo o que lá está e
// tudo bate certo; o que não lê fica como estava.
import {compact,isFinal,isPlainFraction,isPlainNumber,sidesOf,splitStatements,structure} from "./mathWriting.js";
import {coefficients,evaluate,near} from "./stepValues.js";

const MINUS=/[−–—]/g,NEGATION=/(?<!\p{L})(?:n[ãa]o|nunca|nem|sem)(?!\p{L})/iu;
const tidy=text=>String(text??"").replace(/(?<!\p{L})pi(?!\p{L})/giu,"π").replace(MINUS,"-").replace(/º/g,"°").replace(/>=/g,"≥").replace(/<=/g,"≤").replace(/\u00a0/g," ").trim();
const same=(a,b)=>a===b||(Number.isFinite(a)&&Number.isFinite(b)&&near(a,b));
const sameList=(a,b)=>a.length===b.length&&a.every((value,index)=>same(value,b[index]));
// A mesma coleção, por qualquer ordem.
function sameSet(a,b){
  const left=[...b];
  return a.length===b.length&&a.every(value=>{const index=left.findIndex(other=>same(value,other));if(index<0)return false;left.splice(index,1);return true});
}

// ---------- listas de números ----------
// «4800/2=2400» e «x=3» valem o último membro, se a igualdade for verdadeira.
function valueOf(text){
  const sides=sidesOf(text),[first,...rest]=sides,named=rest.length&&compact(first)==="x";
  const values=(named?rest:sides).map(side=>evaluate(side));
  return values.length&&!values.includes(null)&&values.every(value=>near(value,values[0]))?values[0]:null;
}
// «G=(», «A: », «C.S.={», «os zeros são »: o que vem antes do primeiro número só diz de que se fala.
// Uma letra minúscula («y=2») é outra incógnita: a resposta não se lê (null).
function withoutName(text){
  const intro=text.match(/^[^\d([{\]√π+-]*(?=[\d([{\]√π+-])/u)?.[0]??"",words=intro.split(/[\s=:∈]+/u).filter(Boolean);
  return words.every(word=>/^(?![Δ∆])\p{Lu}[\p{L}.']*$/u.test(word)||/^\p{Ll}{2,}$/u.test(word)||compact(word)==="x")?text.slice(words.at(-1)==="x"?text.indexOf("x"):intro.length):null;
}
function unwrapped(text){
  const inner=text.match(/^[([{]([^()[\]{}]*(?:[([{][^()[\]{}]*[)\]}][^()[\]{}]*)*)[)\]}]$/u);
  return inner?inner[1]:text;
}
// As maneiras de partir uma lista. A vírgula também é decimal: a leitura que conta é a que dá os
// números esperados.
const SEPARATORS=[/;|\n|\s+(?:e|ou|v)\s+|∨/iuy,/,\s+|\n|\s+(?:e|ou|v)\s+|∨/iuy,/,|\s+(?:e|ou|v)\s+|∨/iuy,/\s+/uy];
const splitsOf=text=>SEPARATORS.map(separator=>{
  const parts=[];let depth=0,start=0;
  for(let index=0;index<text.length;index++){
    if("([{".includes(text[index]))depth++;
    else if(")]}".includes(text[index]))depth--;
    else if(!depth){
      separator.lastIndex=index;
      const found=separator.exec(text);
      if(found){parts.push(text.slice(start,index));start=index+found[0].length;index=start-1}
    }
  }
  return [...parts,text.slice(start)].map(part=>part.trim()).filter(Boolean);
});
const thousands=text=>text.replace(/(?<![\d.,])(\d{1,3})[.\s](?=\d{3}(?!\d))/g,"$1");
// Os números da lista que batem certo com os esperados, ou null. `compare`: por ordem ou não.
// «2×3−4» vale 2, mas não é a solução; «x=6/3=2» e «4800/2=2400» chegam ao resultado.
const isResult=part=>{const last=sidesOf(part).at(-1);return isFinal(last)||isPlainNumber(last)||isPlainFraction(last)};
function listMatching(text,expected,compare,final=false){
  const source=tidy(text),named=withoutName(source);
  if(named===null||NEGATION.test(source))return null;
  for(const body of new Set([named,thousands(named)])){
    for(const parts of splitsOf(unwrapped(body))){
      if(parts.length!==expected.length)continue;
      const values=parts.map(valueOf);
      // «{2,0}» são dois números, e não 2,0.
      if(!values.includes(null)&&compare(values,expected)&&(!final||parts.every(isResult))&&!parts.some((part,index)=>/\d,\d/.test(part)&&Number.isInteger(values[index])))return {parts,values};
    }
  }
  return null;
}
// «x=2 e y=−1», «xG=(0+6+0)/3; yG=(0+0+3)/3», «abcissa 2 e ordenada −1»: o par, por ordem.
function namedPair(text){
  const found=tidy(text).match(/^(?:x\p{L}?|abcissa)\s*(?:=|:|é)?\s*(.+?)\s*(?:;|,\s|\s+e\s+)\s*(?:y\p{L}?|ordenada)\s*(?:=|:|é)?\s*(.+)$/iu);
  return found?[found[1],found[2]]:null;
}
// A etapa pede as contas («G=((0+6+0)/3,(0+0+3)/3)») e não o resultado, ou ao contrário.
const isWorking=parts=>parts.some(part=>!isFinal(part)&&!isPlainNumber(part));

// ---------- matrizes ----------
function rowsIn(text){
  const body=withoutName(tidy(text))??"",open=/^[[(]\s*[[(]/.test(body)&&/[\])]\s*[\])]$/.test(body)?body.replace(/^[[(]/,"").replace(/[\])]$/,""):body;
  return open.split(/[\])]\s*[,;]?\s*[[(]|;|\n/).map(row=>row.replace(/^[\s[(]+|[\s\])]+$/g,"")).filter(Boolean);
}
const matrixOf=text=>{const rows=String(text).match(/\[[^[\]]*\]/g);return rows?.map(row=>row.slice(1,-1).split(",").map(part=>evaluate(part)))||null};

// ---------- intervalos e condições ----------
const LIMIT="-?\\s*(?:∞|inf(?:inito)?|oo)|[^\\[\\](){};<>≤≥∪∨]+?";
const INTERVAL=new RegExp(`^([\\[\\](])\\s*(${LIMIT})\\s*[;,]\\s*([+]?\\s*(?:∞|inf(?:inito)?|oo)|[^\\[\\](){};<>≤≥∪∨]+?)\\s*([\\[\\])])$`,"iu");
const limitOf=text=>{const source=compact(text);return /^[+]?(?:∞|inf(?:inito)?|oo)$/.test(source)?Infinity:/^-(?:∞|inf(?:inito)?|oo)$/.test(source)?-Infinity:evaluate(source)};
function intervalOf(text){
  const found=text.trim().match(INTERVAL);
  if(!found)return null;
  const [from,to]=[limitOf(found[2]),limitOf(found[3])];
  return from===null||to===null||from>to?null:{from,to,closedFrom:found[1]==="[",closedTo:found[4]==="]"};
}
// «x>1», «x−1>0», «3<x», «47<μ<53»: a letra tem de ser a incógnita (`letter`), se ela for conhecida.
function conditionOf(text,letter){
  const parts=compact(text).split(/([<>≤≥])/u);
  if(parts.length!==3&&parts.length!==5)return null;
  const line=parts.length===3&&letter?coefficients(`(${parts[0]})-(${parts[2]})`,letter):null;
  if(line?.length===2){
    const at=-line[0]/line[1],closed="≤≥".includes(parts[1]);
    return ">≥".includes(parts[1])===line[1]>0?{from:at,to:Infinity,closedFrom:closed,closedTo:false}:{from:-Infinity,to:at,closedFrom:false,closedTo:closed};
  }
  const position=parts.findIndex(part=>/^(?:\p{L}|μ|µ)$/u.test(part)&&(!letter||part===letter));
  if(position<0||(parts.length===5&&position!==2))return null;
  const limits={from:-Infinity,to:Infinity,closedFrom:false,closedTo:false};
  for(const index of parts.length===3?[1]:[1,3]){
    const value=evaluate(parts[index<position?index-1:index+1]),closed="≤≥".includes(parts[index]);
    if(value===null)return null;
    const below="<≤".includes(parts[index])===(index<position); // o número fica à esquerda da letra
    if(below)Object.assign(limits,{from:value,closedFrom:closed});else Object.assign(limits,{to:value,closedTo:closed});
  }
  return limits.from<=limits.to?limits:null;
}
// Um conjunto escrito de qualquer maneira: «S=]−∞,−1[∪[2,+∞[», «x<−1 ou x≥2», «D={x∈ℝ: x>1}».
function regionsOf(text,letter){
  // «D: x−1>0»: o «D» só diz que é o domínio.
  let source=tidy(text).replace(/^(?:C\.?\s*E\.?|D\p{L}?|dom[íi]nio|condi[çc][ãa]o(?: de exist[êe]ncia)?)\s*:\s*(?=[\p{L}\d])/iu,"").replace(/^(?:\p{L}[\p{L}.\d]*(?:\s*(?:a\s*)?\(?\d+\s*%\)?)?)\s*(?:=|∈|:)\s*(?=[[\](])/u,"").replace(/^\p{L}[\p{L}.]*\s*=\s*(?=\{)/u,"");
  const builder=source.match(/^\{\s*\p{L}\s*(?:∈\s*(?:ℝ|R|IR)[⁺+]?)?\s*[:|]\s*([^{}]+)\}$/u);
  if(builder)source=builder[1];
  const pieces=source.split(/\s*(?:∪|∨|(?<=[\s\d[\]])(?:ou|u)(?=\s*[[\]\p{L}\d-]))\s*/iu).filter(Boolean);
  const regions=pieces.map(piece=>intervalOf(piece)||conditionOf(piece,letter));
  return !regions.length||regions.includes(null)?null:regions.sort((a,b)=>a.from-b.from);
}
const sameRegions=(a,b,strict)=>a.length===b.length&&a.every((one,index)=>{
  const other=b[index];
  return same(one.from,other.from)&&same(one.to,other.to)&&(!strict||(Number.isFinite(one.from)?one.closedFrom===other.closedFrom:true)&&(Number.isFinite(one.to)?one.closedTo===other.closedTo:true));
});
// «x−1>0, x>1» e «D={x∈ℝ: x−1>0}=]1,+∞[» dizem o mesmo mais do que uma vez.
const repeatedRegions=text=>tidy(text).split(/,\s+(?=\p{L}[^[\](){},]*[<>≤≥])|(?<=\})\s*=\s*|(?<=[[\]])\s*=\s*(?=[{[\]])/u);

// ---------- monotonia ----------
const DIRECTION=/(de)?cresc\p{L}*/giu;
const WORDS=[[/(?:at[ée]|antes de|[àa] esquerda de)\s*(?:x\s*=\s*)?(-?\d+(?:[.,/]\d+)?)/iu,value=>({from:-Infinity,to:value})],[/(?:a partir de|depois de|[àa] direita de|(?:depois|a partir|[àa] direita) do)\s*(?:x\s*=\s*)?(-?\d+(?:[.,/]\d+)?)/iu,value=>({from:value,to:Infinity})]];
function regionIn(text){
  const interval=text.match(/[[\](][^[\](){}]*[;,][^[\](){}]*[[\])]/u),condition=text.match(/(?:-?[\d.,/]+\s*[<>≤≥]\s*)?(?<!\p{L})x\s*[<>≤≥]\s*-?[\d.,/]+|-?[\d.,/]+\s*[<>≤≥]\s*x(?!\p{L})/u);
  const word=WORDS.map(([pattern,build])=>{const found=text.match(pattern),value=found?evaluate(found[1]):null;return value===null?null:build(value)}).find(Boolean);
  const found=[interval&&intervalOf(interval[0]),condition&&conditionOf(condition[0],"x"),word].filter(Boolean);
  return found.length===1?found[0]:null;
}
// «Antes de 2 a derivada é negativa (f desce) e depois é positiva (f sobe)», por outras palavras.
const plainDirections=text=>text.replace(/(?<!\p{L})(?:f\s+)?(?:desce|diminui|baixa)m?(?!\p{L})/giu,"decresce").replace(/(?<!\p{L})(?:f\s+)?(?:sobe|aumenta)m?(?!\p{L})/giu,"cresce")
  .replace(/((?:antes\s+d[eo]|at[ée](?:\s+ao)?)\s+(?:x\s*=\s*)?)(-?\d+(?:[.,/]\d+)?)(?!\d)([^\d]*?)(depois|a partir da[íi]|a seguir)(?!\s*(?:d[eo]|x|-?\d))/giu,"$1$2$3depois de $2").replace(/antes\s+do/giu,"antes de")
  // «f desce até 2 e depois sobe»: o intervalo vem sempre a seguir à palavra.
  .replace(/^((?:\s*(?:a\s+(?:fun[çc][ãa]o\s+)?)?f?\s*)(?:de)?cresce\s.*?)(depois\s+de\s+-?\d+(?:[.,/]\d+)?)\s+(?:f\s+)?((?:de)?cresce)(?!\p{L})/iu,"$1$3 $2");
// Onde a função cresce e onde decresce, por ordem; null quando não se lê tudo.
function monotonyOf(text){
  const source=plainDirections(tidy(text));
  // «A derivada é positiva e f decresce»: uma coisa nega a outra.
  if(NEGATION.test(source)||/(?<!\p{L})(?:positiva\s*(?:,|,?\s+(?:e|logo|por\s+isso|portanto|ent[ãa]o))\s+(?:(?:a\s+fun[çc][ãa]o|f)\s+)?(?:é\s+)?decresc|negativa\s*(?:,|,?\s+(?:e|logo|por\s+isso|portanto|ent[ãa]o))\s+(?:(?:a\s+fun[çc][ãa]o|f)\s+)?(?:é\s+)?cresc)/iu.test(source))return null;
  const marks=[...source.matchAll(DIRECTION)];
  if(!marks.length)return null;
  // O intervalo vem depois da palavra («cresce em ]2,+∞[») ou antes («em ]2,+∞[ cresce»).
  const after=marks.map((mark,index)=>source.slice(mark.index+mark[0].length,marks[index+1]?.index)),before=marks.map((mark,index)=>source.slice(index?marks[index-1].index+marks[index-1][0].length:0,mark.index));
  const regions=regionIn(before[0])&&!regionIn(after.at(-1))?before.map(regionIn):regionIn(before[0])?[null]:after.map(regionIn);
  return regions.includes(null)?null:marks.map((mark,index)=>({grows:!mark[1],...regions[index]})).sort((a,b)=>a.from-b.from);
}

// ---------- comparações e quantidades por lista ----------
// «1,41²<2<1,42²», «1,9881<2 e 2<2,0164»: os valores comparados, se tudo for verdade.
function comparedValues(text){
  const values=[];
  for(const part of tidy(text).split(/\s+e\s+|[;∧]|,\s+/iu)){
    const tokens=compact(part).split(/([<>≤≥=])/u),numbers=tokens.filter((_,index)=>index%2===0).map(side=>evaluate(side));
    if(tokens.length<3||numbers.includes(null))return null;
    for(let index=1;index<numbers.length;index++){
      const [a,b,sign]=[numbers[index-1],numbers[index],tokens[2*index-1]],equal=near(a,b);
      if(!{"<":!equal&&a<b,">":!equal&&a>b,"≤":equal||a<b,"≥":equal||a>b,"=":equal}[sign])return null;
    }
    for(const number of numbers)if(!values.some(value=>near(value,number)))values.push(number);
  }
  return values.sort((a,b)=>a-b);
}
// «4800(A)>2800(B)>2400(A)>1600(A)»: os números por ordem e a lista de cada um, se lá estiver.
function rankingOf(text){
  // «os 4 maiores são 4800 (A), …»: esse 4 não é um quociente.
  const source=thousands(tidy(text)).replace(/^\D*\d\s+(?:quocientes\s+)?maiores\D*(?=\d{3})/iu,"").replace(/(?<![\d.,])\d{1,2}\s*[.°]?\s*[°oa]?\s*[:)]?\s+(?=\d{3,}|[A-Z]\b)/gu,"");
  if(NEGATION.test(source))return null;
  const before=[...source.matchAll(/(?<![A-Z])([A-Z])\s*[:=(-]?\s*(\d+(?:,\d+)?)\)?/gu)],after=[...source.matchAll(/(\d+(?:,\d+)?)\s*[(:-]?\s*([A-Z])(?![A-Z])\)?/gu)],numbers=(source.match(/\d+(?:,\d+)?/g)||[]).map(number=>Number(number.replace(",",".")));
  const labelled=before.length===numbers.length?before.map(found=>found[1]):after.length===numbers.length?after.map(found=>found[2]):null;
  if(!labelled&&/[A-Z]/.test(source))return null;
  const signs=source.match(/[<>≤≥]/g)||[],ascending=signs.length>0&&signs.every(sign=>"<≤".includes(sign));
  if(signs.length&&!ascending&&!signs.every(sign=>">≥".includes(sign)))return null;
  return {numbers:ascending?numbers.reverse():numbers,labels:ascending&&labelled?labelled.reverse():labelled};
}
// «A=3; B=1; C=0», «A tem 3 mandatos e B tem 1», «3 para A, 1 para B»: quantos cada lista tem.
function sharesOf(text){
  // «C não tem nenhum», «C fica sem mandatos»: zero.
  const source=tidy(text).replace(/(?:n[ãa]o\s+\p{L}+\s+(?:com\s+)?)?nenhum\p{L}*(?:\s+mandatos?)?|n[ãa]o\s+\p{L}+\s+(?:com\s+)?mandatos?|(?<!\p{L})sem\s+mandatos?/giu,"0");
  if(NEGATION.test(source))return null;
  const before=[...source.matchAll(/(?<![A-Za-z])([A-Z])(?![A-Za-z])[^A-Z\d]*?(\d+)(?![\d.,]*\s*para)/gu)],after=[...source.matchAll(/(\d+)\s*(?:mandatos?\s*)?(?:para|->|→)\s*(?:a\s+)?(?:lista\s+)?([A-Z])(?![A-Za-z])/gu)];
  const total=(source.match(/\d+/g)||[]).length,pairs=after.length===total?after.map(found=>[found[2],Number(found[1])]):before.length===total?before.map(found=>[found[1],Number(found[2])]):null;
  return pairs?.length&&new Set(pairs.map(([name])=>name)).size===pairs.length?Object.fromEntries(pairs):null;
}

// ---------- que forma tem a resposta esperada ----------
function shapeOf(expected){
  const text=tidy(splitStatements(expected,row=>/^[A-Z]=\d+(?:;\s*[A-Z]=\d+)+$/u.test(row)).at(-1)||expected),answer=sidesOf(text).at(-1);
  if(DIRECTION.test(text)){DIRECTION.lastIndex=0;return {kind:"monotony",value:monotonyOf(text)}}
  if(/^[A-Z]=\d+(?:;\s*[A-Z]=\d+)+$/u.test(text))return {kind:"shares",value:sharesOf(text)};
  if(/^\d+\([A-Z]\)[<>]/u.test(compact(text).toUpperCase()))return {kind:"ranking",value:rankingOf(text)};
  if(/[<>≤≥].*[<>≤≥]/u.test(text)&&!/\p{L}/u.test(text))return {kind:"comparison",value:comparedValues(text)};
  if(/^\[\[/.test(answer))return {kind:"matrix",value:matrixOf(answer)};
  if(/^[[\]]/.test(answer)&&/[;,]/.test(answer)||(/[<>≤≥]/u.test(text)&&!text.includes("=")))return {kind:"region",value:regionsOf(answer,null)};
  // «x+1; x−2; x−3»: fatores ou expressões, por qualquer ordem.
  if(/^[^;=]+(?:;[^;=]+)+$/u.test(text)&&!/[([{]/.test(text))return {kind:"parts",value:text.split(";").map(compact)};
  // «x=7π/6 ∨ x=11π/6» é o conjunto dessas soluções.
  const roots=/∨/u.test(text)?text.split("∨").map(part=>sidesOf(part)):[];
  if(roots.length>1&&roots.every(([name,value,...rest])=>/^\p{Ll}$/u.test(name.trim())&&value&&!rest.length&&evaluate(value)!==null))return {kind:"set",value:roots.map(([,value])=>evaluate(value))};
  const inner=structure(answer);
  if(!inner)return null;
  const values=inner.parts.map(part=>evaluate(part));
  return values.includes(null)?null:{kind:inner.open==="{"?"set":"tuple",value:values,working:isWorking(inner.parts)};
}
// Cada leitor diz "same", "unfinished" (está certo, mas faltam os valores das contas) ou false.
const READERS={
  monotony:(text,wanted)=>{const found=monotonyOf(text);return !!found&&found.length===wanted.length&&found.every((row,index)=>row.grows===wanted[index].grows&&same(row.from,wanted[index].from)&&same(row.to,wanted[index].to))},
  shares:(text,wanted)=>{const found=sharesOf(text);return !!found&&Object.keys(found).every(name=>name in wanted)&&Object.entries(wanted).every(([name,count])=>(found[name]??0)===count)},
  ranking:(text,wanted)=>{const found=rankingOf(text);return !!found&&sameList(found.numbers,wanted.numbers)&&(!found.labels||found.labels.join()===wanted.labels.join())},
  comparison(text,wanted){
    const found=comparedValues(text);
    if(!found||!sameList(found,wanted))return false;
    const written=tidy(text).split(/[<>≤≥=;∧]|,\s+|\s+e\s+/iu).filter(isPlainNumber).map(number=>evaluate(number));
    return wanted.every(value=>written.some(number=>near(number,value)))||"unfinished";
  },
  matrix(text,wanted){const rows=rowsIn(text);return rows.length===wanted.length&&rows.every((row,index)=>!!listMatching(row,wanted[index],sameList))},
  // Num intervalo de confiança, os parênteses retos podem estar para um lado ou para o outro.
  region(text,wanted,{estimate}){
    const between=estimate&&tidy(text).match(/^(?:entre|de)\s+(-?[\d.,]+)\s+(?:e|a)\s+(-?[\d.,]+)$/iu);
    if(between)return sameRegions([{from:evaluate(between[1]),to:evaluate(between[2])}],wanted,false);
    return repeatedRegions(text).every(part=>{const found=regionsOf(part,estimate?null:"x");return !!found&&sameRegions(found,wanted,!estimate)});
  },
  parts(text,wanted){
    return splitsOf(unwrapped(tidy(text))).some(parts=>{const left=[...wanted];return parts.length===wanted.length&&parts.every(part=>{const index=left.indexOf(compact(part).replace(/^\((.*)\)$/u,"$1"));if(index<0)return false;left.splice(index,1);return true})});
  },
  set(text,wanted){
    const found=listMatching(text,wanted,sameSet,true);
    // «x=π/6 ou x=π−π/6»: as soluções estão certas, falta fazer a conta.
    if(!found&&wanted.length>1&&listMatching(text,wanted,sameSet)?.parts.every(part=>sidesOf(part).length<3))return "unfinished";
    // «4800, 2400, 1500, 1200»: quatro contas, e uma delas saiu mal.
    if(!found&&wanted.length>3&&listMatching(text,wanted,(mine,right)=>mine.filter((value,index)=>!same(value,right[index])).length===1,true))return "slip";
    if(!found&&wanted.length>1)return false;
    // «√4=2» é uma conta, não a solução x=2.
    return !!found&&!(wanted.length===1&&sidesOf(found.parts[0]).length>1&&evaluate(sidesOf(found.parts[0])[0])!==null);
  },
  tuple(text,wanted,{working}){
    const pair=wanted.length===2?namedPair(text):null,found=pair?{parts:pair,values:pair.map(valueOf)}:listMatching(text,wanted,sameList);
    return !!found&&!found.values.includes(null)&&sameList(found.values,wanted)&&isWorking(found.parts.map(part=>working?part:sidesOf(part).at(-1)))===working;
  }
};
const shapes=new Map();
// `value` diz o mesmo que a resposta esperada da etapa, escrito de outra maneira? "same",
// "unfinished" ou false.
export function sameShape(spec,value){
  const expected=String(spec.expected??"");
  if(spec.type!=="expression"||!String(value??"").trim()||String(value).length>300)return false;
  if(!shapes.has(expected)){if(shapes.size>500)shapes.clear();shapes.set(expected,shapeOf(expected))}
  const shape=shapes.get(expected);
  if(!shape?.value)return false;
  // «IC a 96%=[47;53]»: o nível de confiança é outro.
  const levels=[expected,String(value)].map(text=>text.match(/(\d+)\s*%/)?.[1]);
  if(levels[0]&&levels[1]&&levels[0]!==levels[1])return false;
  try{const found=READERS[shape.kind](String(value),shape.value,{working:!!shape.working,estimate:/confian[çc]a/iu.test(spec.label||"")});return found===true?"same":found}catch{return false}
}
