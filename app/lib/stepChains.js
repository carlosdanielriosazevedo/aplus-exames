// Etapas de Matemática A que dependem de outras: refazer cada uma com os valores do próprio aluno.
//
// Critérios gerais da prova 635 (IAVE, 2026), por palavras nossas:
// - Nota 2: depois de um erro, as etapas seguintes pontuam pelo que o aluno fez a partir desse erro;
//   se o erro as tornou mais fáceis, cada uma vale no máximo metade, arredondada para baixo;
// - situação 6: um dado do enunciado mal copiado tira 1 ponto ao total, e o resto conta.
// As dependências estão em app/data/mathStepChains.js. A correção é sempre a mesma: muda só a
// resposta que se espera.
import {MATH_STEP_CHAINS} from "../data/mathStepChains.js";
import {compact,isPlainNumber,nameKey,sidesOf,splitStatements} from "./mathWriting.js";
import {coefficients,evaluate,exact,fractionOf,near,numbersIn} from "./stepValues.js";

const entryOf=(question,spec)=>MATH_STEP_CHAINS[question?.id]?.[spec.id]||null;
export const hasChain=question=>!!MATH_STEP_CHAINS[question?.id];
export const dependenciesOf=(question,spec)=>entryOf(question,spec)?.from||[];
// As duas contagens valem zero: a probabilidade também, mesmo que o quociente esteja bem feito.
export const needsOneRight=(question,spec)=>!!entryOf(question,spec)?.oneRight;
// Sem nenhum ponto nestas etapas, um valor errado não é um engano que se siga: falta a ideia da pergunta.
export const needsEarned=(question,spec)=>entryOf(question,spec)?.needs||[];
// Só transcreve ou conclui: «G(2; 1)», depois de «xG=2» e «yG=1».
export const onlyCopies=(question,spec)=>!!entryOf(question,spec)?.copy;
// «|z|=√(4+6)=√10», para z=2+3i: a conta é a certa, com um dos quadrados mal calculado, e o resto é coerente.
// Devolve {note, concept} ou null.
export function miscalculatedStart(question,spec,answers,texts){
  const entry=entryOf(question,spec);
  if(!entry?.work||entry.from.some(id=>answers[id]?.value===null||answers[id]?.value===undefined))return null;
  const expected=entry.work(Object.fromEntries(entry.from.map(id=>[id,answers[id].value])));
  if(!expected)return null;
  const wanted=numbersIn(expected.form),shapeOf=text=>compact(text).replace(/\d+/gu,"#");
  for(const statement of texts.flatMap(text=>splitStatements(text))){
    const sides=sidesOf(statement),at=sides.findIndex(side=>shapeOf(side)===shapeOf(expected.form)),found=at<0?[]:numbersIn(sides[at]),wrong=found.flatMap((value,index)=>near(value,wanted[index])?[]:[index]);
    if(wrong.length!==1||!near(evaluate(sides[at])??NaN,evaluate(sides.at(-1))??Infinity))continue;
    const [index]=wrong,root=expected.roots[index];
    // «3²=6» é fazer a potência como um produto.
    return {note:`${root}² é ${wanted[index]}, não ${found[index]}`,concept:near(found[index],2*root)&&root>2};
  }
  return null;
}
// A função que a etapa manda derivar ou primitivar.
export const functionOf=(question,spec)=>{const {derives,integrates}=entryOf(question,spec)||{};return derives||integrates?{derives,integrates}:null};

// ---------- ler a resposta ----------
const nameOf=spec=>String(spec.expected).includes("=")?`${sidesOf(splitStatements(spec.expected).at(-1)||"")[0]}=`:"";
// O valor de uma etapa numérica, ou o texto de uma expressão. `nameOptional`: «f′(x)=» só dá o nome.
export function answerValue(spec,raw,nameOptional){
  if(spec.type==="text"||!String(raw??"").trim())return null;
  const statements=splitStatements(raw),last=statements.at(-1);
  if(!last)return null;
  // «Δx=5, Δy=3»: cada etapa fica com a sua.
  const called=nameKey(nameOf(spec).slice(0,-1)),named=called&&statements.length>1?statements.findLast(row=>row.includes("=")&&nameKey(sidesOf(row)[0])===called):null;
  if(spec.type!=="expression"){
    // «5 valores»: o número, sem o que ele conta.
    const side=sidesOf(named||last).at(-1).replace(/≈/g,"");
    return evaluate(side)??evaluate(side.match(/^\s*(?:s[ãa]o|h[áa]|temos)?\s*(\d+(?:[.,]\d+)?)\s+\p{L}{3,}[^\d]*$/iu)?.[1]||"");
  }
  // «f′(x)=3x²+2 ⇔ f′(2)=14»: a resposta é a afirmação sobre f′(x).
  const name=nameOptional?nameKey(nameOf(spec).slice(0,-1)):"",own=name?statements.findLast(row=>row.includes("=")&&nameKey(sidesOf(row)[0])===name):null;
  // «(x−2)²+(y+3)²=12+4+9=26»: o que segue é «(x−2)²+(y+3)²=26».
  const sides=sidesOf(own||last);
  return nameOptional&&sides.length>1?sides.at(-1):sides.length>2&&!/[∨;]|(?<!\p{L})(?:ou|e|v)(?!\p{L})/u.test(last)?`${sides[0]}=${sides.at(-1)}`:last;
}
export function expectedValue(spec,nameOptional){
  if(spec.type==="numeric")return Number(spec.value);
  if(spec.type==="fraction")return spec.numerator/spec.denominator;
  return answerValue(spec,spec.expected,nameOptional);
}

// O mesmo valor? Duas expressões iguais como polinómios também contam.
export function sameAnswerValue(a,b){
  if(typeof a==="number"||typeof b==="number")return typeof a===typeof b&&near(a,b);
  if(a===null||b===null)return a===b;
  if(compact(a)===compact(b))return true;
  const [x,y]=[a,b].map(text=>evaluate(text));
  if(x!==null&&y!==null)return near(x,y);
  const [p,q]=[a,b].map(text=>coefficients(text));
  return !!p&&!!q&&p.length===q.length&&p.every((value,index)=>near(value,q[index]));
}

// ---------- a etapa refeita ----------
// Campos com respostas já previstas para o valor original: não servem para o valor do aluno.
const FIXED=["errorEffects","copiedDataAccepted","conceptualErrorAccepted","excessElementsAccepted","formalNotationAccepted","incompleteAccepted","intermediateRoundingAccepted","instructionViolationAccepted","missingRequiredWorkAccepted","approximationDependsOn","propagatedApproximationValues","implicitNonCalculation","rounding"];
const bare=spec=>Object.fromEntries(Object.entries(spec).filter(([key])=>!FIXED.includes(key)));

function numericSpec(spec,value,source){
  if(!Number.isFinite(value))return null;
  const base=bare(spec),name=nameOf(spec);
  if(source!==undefined||Number(spec.tolerance)>0||spec.rounding){
    const decimals=Math.max(spec.rounding?.decimals??0,(String(spec.expected).split("=").at(-1).split(/[.,]/)[1]||"").length);
    const size=Math.abs(Number(spec.value))||1,tolerance=Math.min(Number(spec.tolerance)||0,Math.max(Math.abs(value)/size*(Number(spec.tolerance)||0),0.5*10**-decimals));
    return {...base,type:"numeric",value,tolerance,expected:`${name}${String(Number(value.toFixed(decimals))).replace("-","−").replace(".",",")}`,...(source===undefined?{}:{rounding:{decimals,sourceValue:source}})};
  }
  const text=exact(value),fraction=fractionOf(value);
  if(text===null)return null;
  // Numa etapa que pede uma fração, um valor inteiro também se pode escrever sem ela.
  if(fraction&&fraction[1]>1&&(spec.type==="fraction"||/\//.test(text)))return {...base,type:"fraction",numerator:fraction[0],denominator:fraction[1],exactForms:true,expected:`${name}${String(fraction[0]).replace("-","−")}/${fraction[1]}`};
  return {...base,type:"numeric",value,tolerance:0,exactForms:true,expected:`${name}${text}`};
}
// Troca números na resposta: «O zero de f é 4.» com {4: −4} dá «O zero de f é −4.».
function swapNumbers(text,wanted,write=exact){
  const swap=token=>{
    const key=Object.keys(wanted).find(number=>near(Number(number),Number(token.replace("−","-").replace(",","."))));
    return key===undefined?null:write(wanted[key]);
  };
  return String(text).replace(/(?<![\d.,])([−-]?)(\d+(?:[.,]\d+)?)/gu,(match,sign,number,offset,whole)=>{
    const unary=sign&&!/[\p{L}\d)\]]$/u.test(whole.slice(0,offset));
    const found=unary?swap(sign+number):null;
    if(found!==null)return found;
    const plain=swap(number)??(/[.,]/.test(number)?(()=>{const parts=number.split(/[.,]/).map(swap);return parts.includes(null)?null:parts.join(number.match(/[.,]/)[0])})():null);
    return plain===null||unary?match:`${sign}${plain}`;
  });
}
function withNumbers(spec,wanted){
  const values=Object.values(wanted);
  if(values.some(value=>!Number.isFinite(value)||exact(value)===null&&spec.type!=="text"))return null;
  const approximate=value=>exact(value)??String(Math.round(value*100)/100).replace("-","−").replace(".",",");
  const rounded=value=>String(Math.round(value*100)/100).replace("-","−").replace(".",",");
  const swap=text=>swapNumbers(text,wanted,approximate);
  return {...bare(spec),expected:swap(spec.expected),accepted:(spec.accepted||[]).map(swap),
    ...(spec.conceptGroups?{conceptGroups:spec.conceptGroups.map(group=>[...new Set(group.flatMap(concept=>[swap(concept),swapNumbers(concept,wanted,rounded)]))])}:{})};
}
const withForms=(spec,forms)=>({...bare(spec),expected:forms[0],accepted:forms});
// A etapa com o valor que o aluno lhe deu, para as outras saberem quanto vale essa grandeza.
export function ownSpec(spec,value,nameOptional){
  if(typeof value==="number")return numericSpec(spec,value);
  return typeof value==="string"?withForms(spec,nameOptional&&nameOf(spec)?[`${nameOf(spec)}${value}`,value]:[value]):null;
}

// ---------- dificuldade ----------
const trivial=value=>near(Math.abs(value),0)||near(Math.abs(value),1);
// Só as parcelas fora de parênteses: «3+2n» não é mais fácil de usar do que «3+2(n−1)».
const termsIn=text=>(compact(text).replace(/\([^()]*\)/g,"()").match(/(?<=[\p{L}\d)²³])[-+]/gu)||[]).length+1;
// As contas que uma expressão pede: «3+2(n−1)» pede três (somar, multiplicar e subtrair), «3+n» uma.
const operationsIn=text=>(compact(text).match(/[-+*/^]|(?<=[\d)])(?=[\p{L}(])/gu)||[]).length;
const fewerOperations=(own,expected)=>{const [mine,wanted]=[own,expected].map(operationsIn);return wanted-mine>1&&2*mine<wanted};
// Um valor 0 ou ±1, ou uma expressão com menos parcelas, de grau mais baixo ou com menos de metade
// das contas (uma só conta a menos não chega), poupa trabalho nas etapas seguintes.
function simpler(own,expected){
  if(typeof own==="number")return trivial(own)&&!(typeof expected==="number"&&trivial(expected));
  const variable=compact(expected).match(/(?<!\p{L})[xtny](?!\p{L})/u)?.[0]||"x";
  const [mine,wanted]=[own,expected].map(text=>coefficients(text,variable));
  if(mine&&wanted&&(mine.length>1||wanted.length>1))return mine.length<wanted.length||termsIn(own)<termsIn(expected)||fewerOperations(own,expected);
  return numbersIn(own).includes(0)&&!numbersIn(expected).includes(0);
}

// `answers`: por etapa, {value, expected, changed, easier}. Devolve {spec, difficultyReduced, from} ou null
// quando a etapa não depende de nenhum valor diferente do esperado, ou não se sabe refazer.
export function rebuiltStep(question,spec,answers){
  const entry=entryOf(question,spec),changed=entry?.from?.filter(id=>answers[id]?.changed)||[];
  if(!changed.length||entry.from.some(id=>answers[id]?.value===null||answers[id]?.value===undefined))return null;
  const own=Object.fromEntries(entry.from.map(id=>[id,answers[id].value]));
  let rebuilt=null;
  try{
    if(entry.value){const value=entry.value(own);rebuilt=typeof value==="number"?numericSpec(spec,value,entry.source?.(own)):null}
    else if(entry.forms){const forms=entry.forms(own)?.filter(Boolean);rebuilt=forms?.length?withForms(spec,forms):null}
    else if(entry.numbers){const wanted=entry.numbers(own);rebuilt=wanted?withNumbers(spec,wanted):null}
    else if(entry.say){const text=entry.say(own);rebuilt=text?{...bare(spec),conceptGroups:undefined,accepted:[],...text}:null}
  }catch{rebuilt=null}
  if(!rebuilt)return null;
  // Um valor que já vem de contas mais fáceis também facilita as seguintes.
  return {spec:rebuilt,from:changed.at(-1),difficultyReduced:!entry.copy&&changed.some(id=>answers[id].easier||simpler(answers[id].value,answers[id].expected))};
}

// ---------- dados mal copiados ----------
const WORDS={dois:2,duas:2,"três":3,quatro:4,cinco:5,seis:6,sete:7,oito:8,nove:9,dez:10};
// Os números que o enunciado dá, com o sinal que lá têm («3x−12» dá 3 e −12; «5%» dá também
// 0,05), e os que trazem um sinal escrito («−12», «+3»). Um expoente só é um dado quando se substitui numa potência («1,07ᵗ», t=5).
function statementData(question){
  const text=String(question.q||"").replace(/[−–]/g,"-").replace(/\p{L}+/gu,word=>WORDS[word.toLowerCase()]??word),numbers=new Set(),signed=new Set(),percentages=new Set();
  for(const [,sign,number,percent] of text.matchAll(/([+-]?)(\d+(?:[.,]\d+)?)\s*(%?)/gu)){
    for(const part of [number,...number.split(/[.,]/)]){
      const value=Number(part.replace(",","."));
      numbers.add(sign==="-"?-value:value);
      if(sign)signed.add(sign+value);
      if(percent){numbers.add(value/100);percentages.add(value/100)}
    }
  }
  return {numbers,signed,percentages,powers:/[ᵗⁿ]/u.test(text)?numbers:new Set()};
}
const tokensOf=text=>compact(text).replace(/(c\(\d+),(\d+\))/g,"$1;$2").replace(/(\d|\))\*(?=[\p{L}(])/gu,"$1")
  .match(/\(-\d+(?:[.,]\d+)?\)|\d+(?:[.,]\d+)?|\p{L}+|\S/gu)||[];
const numberIn=token=>/^\(?-?\d/.test(token??"")?Number(token.replace(/[()]/g,"").replace(",",".")):null;
// O número ou o sinal trocado, se for só um e for um dado do enunciado. «3+(−1)» por «3−(−1)» não
// conta: a operação é do aluno, não é um dado.
function swappedDatum(typed,meant,given){
  const [a,b]=[tokensOf(typed),tokensOf(meant)];
  if(a.length!==b.length)return null;
  const same=(x,y)=>x===y||(numberIn(x)!==null&&numberIn(x)===numberIn(y));
  const different=a.flatMap((token,index)=>same(token,b[index])?[]:[index]);
  if(different.length!==1)return null;
  const [index]=different,[mine,wanted]=[numberIn(a[index]),numberIn(b[index])];
  if(mine!==null&&wanted!==null){
    const isDatum=b[index-1]==="^"?given.powers.has(wanted):given.numbers.has(wanted)||given.numbers.has(-wanted);
    // «1000×0,5», com uma taxa de 5%: não é um dado mal copiado, é não saber passar a percentagem a número.
    const converted=given.percentages.has(wanted)&&[10,100,0.1].some(factor=>near(mine,wanted*factor));
    return isDatum?{typed:a[index],meant:b[index],mine,wanted,percent:converted?wanted*100:undefined}:null;
  }
  // «3x+12» por «3x−12»: o sinal vem do enunciado com o número a seguir. Em «3²+(−4)²» ou «4−2», o
  // sinal é da conta que o aluno escolheu.
  const next=b[index+1]??"";
  if(!/^\d/.test(next)||!"+-".includes(a[index])||!"+-".includes(b[index])||!given.signed.has(b[index]+numberIn(next)))return null;
  return {typed:a[index]+next,meant:b[index]+next,mine:numberIn(next),wanted:numberIn(next)};
}

// A resposta usa os dados do enunciado com um número ou um sinal trocado? Devolve a etapa refeita
// com esse dado e a troca encontrada, ou null.
export function miscopiedData(question,spec,raw,nameOptional){
  const entry=entryOf(question,spec);
  if(!entry?.data||!String(raw??"").trim())return null;
  const given=statementData(question),text=String(raw);
  // Entre algarismos, o ponto tanto pode ser decimal como sinal de vezes («2.3+(−1).4»).
  const readings=/[\d)]\.[\d(]/.test(text)?[text,text.replace(/([\d)])\.(?=[\d(])/g,"$1·")]:[text];
  for(const statement of readings.flatMap(reading=>splitStatements(reading))){
    const sides=sidesOf(statement),pieces=[statement,...(sides.length>1?[sides.slice(1).join("="),...sides]:[])].filter(piece=>!isPlainNumber(piece));
    for(const piece of pieces)for(const form of entry.data){
      const swapped=swappedDatum(piece,form,given);
      if(!swapped)continue;
      const reduced=trivial(swapped.mine)&&!trivial(swapped.wanted);
      const rebuilt=spec.type==="expression"
        ?withForms(spec,nameOptional&&nameOf(spec)&&!piece.includes("=")?[`${nameOf(spec)}${piece}`,piece]:[piece])
        :numericSpec(spec,evaluate(piece)??NaN);
      if(rebuilt)return {spec:rebuilt,typed:display(swapped.typed),meant:display(swapped.meant),percent:swapped.percent,difficultyReduced:reduced};
    }
  }
  return null;
}
const display=token=>token.replace(/-/g,"−").replace(/^\((−?[\d.,]+)\)$/,"$1");
