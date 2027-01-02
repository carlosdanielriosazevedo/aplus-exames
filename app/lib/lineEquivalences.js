// Duas escritas que têm de dizer o mesmo: «y−2=2(x−1)» e «y=2x−1», «x−1>0 ⇔ x>2», «f(2)=4+k=4−k», «a derivada
// de x³ é 4x²». Um algarismo trocado aí é um engano como outro qualquer, mas não se vê numa conta com números.
//
// Critérios gerais da prova 635 (IAVE, 2026), situações 7 e 8: tira 1 ponto. Só conta o que se prova: as duas
// escritas leem-se, e há pelo menos um ponto em que não coincidem. Usado por lineChecks.js.
import {sameCurve} from "./answerWriting.js";
import {asFunction,derivativeOf,differ} from "./functionFacts.js";
import {lettersIn,unknownsIn} from "./mathReadings.js";
import {compact,sidesOf} from "./mathWriting.js";
import {sameCondition} from "./stepDevelopment.js";
import {evaluate} from "./stepValues.js";

const DENIED=/(?<!\p{L})(?:n[ãa]o|imposs[íi]vel|falso|absurdo|se)(?!\p{L})/iu;
const slip=(member,note,kind="equation")=>({member,note,kind,fixed:()=>false});

// ---------- retas e circunferências ----------
const squares=text=>(compact(text).match(/\^2/gu)||[]).length;
// Uma equação em x e y que não é a da reta (ou da circunferência) a que o aluno chegou.
function otherCurve(statement,curves){
  const letters=unknownsIn(statement).filter(letter=>letter!=="e");
  if(sidesOf(statement).length!==2||letters.length!==2||!letters.every(letter=>"xy".includes(letter))||lettersIn(statement).some(letter=>!"xye".includes(letter))||/^\s*y\s*=\s*[^=]*[²³^/]/u.test(statement))return null;
  const wanted=curves.find(curve=>squares(curve)===squares(statement)||(squares(curve)>0&&squares(statement)>0));
  return wanted&&!sameCurve(statement,wanted)?slip(statement,`«${statement}» não é o mesmo que «${wanted}»`):null;
}

// ---------- inequações ----------
// «x−1>0 ⇔ x>2» e «D: x+3>0 e x−1>0, logo x>2», na mesma linha.
const LINK=/\s*,?\s*(⇔|⟺|<=+>|ou\s+seja|isto\s+é|⇒|⟹|=+>|logo|ent[ãa]o|portanto|por\s+isso|assim|donde|da[íi])\s*,?\s*/iu;
function differentConditions(line){
  const parts=String(line).replace(/^\s*(?:c\.?\s*e\.?|d\p{L}?|dom[íi]nio|condi[çc][ãa]o[^:<>≤≥]*)\s*:\s*/iu,"").split(LINK);
  for(let index=2;index<parts.length;index+=2){
    const [a,link,b]=[parts[index-2],parts[index-1],parts[index]].map(part=>part.trim().replace(/[.,;]+$/u,""));
    if(![a,b].every(part=>/[<>≤≥]/u.test(part)&&!/=|\p{L}{3}/u.test(part)))continue;
    if(sameCondition(a.replace(/,\s+/gu," e "),b,{implies:!/^(?:⇔|⟺|<|ou|isto)/iu.test(link)})===false)return slip(b,`«${a}» não dá «${b}»`);
  }
  return null;
}
// «(2x−1−x−1)/(x+1)≥0», e depois «(x−3)/(x+1)≥0»: a mesma fração, com o numerador mal reduzido.
const FRACTION=/^\s*\(?(.+?)\)?\s*\/\s*\(([^()]+)\)\s*([<>≤≥])\s*0\s*$/u;
export function changedFraction(previous,statement){
  const [before,now]=[previous,statement].map(text=>String(text??"").match(FRACTION));
  if(!before||!now||compact(before[2])!==compact(now[2])||before[3]!==now[3]||sameCondition(previous,statement)!==false)return null;
  return {member:statement,note:`«${previous}» não dá «${statement}»`,kind:"equation",chain:true,fixed:text=>sameCondition(previous,text)===true};
}
// «0>1», «1,42²=2,0164<2»: uma comparação de números que não é verdade.
function falseComparison(statement){
  if(DENIED.test(statement))return null;
  const parts=String(statement).replace(/>=/gu,"≥").replace(/<=/gu,"≤").split(/([<>≤≥])/u);
  for(let index=1;index+1<parts.length;index+=2){
    const [left,right]=[sidesOf(parts[index-1]).at(-1),sidesOf(parts[index+1])[0]].map(text=>text.replace(/^.*(?:\p{L}{3}|:)\s+(?=[-−\d(√])/su,"")),[a,b]=[left,right].map(text=>/^\s*\p{L}\s*$/u.test(text)?null:evaluate(text)),sign=parts[index];
    if(a===null||b===null)continue;
    const holds=Math.abs(a-b)<1e-9?"≤≥".includes(sign):"<≤".includes(sign)?a<b:a>b;
    if(!holds)return slip(`${left.trim()}${sign}${right.trim()}`,`«${left.trim()}${sign}${right.trim()}» não é verdade`);
  }
  return null;
}

// ---------- expressões com uma letra ----------
// «f(2)=2×2+k=4−k»: depois do nome, os dois membros têm a letra, e por isso têm de ser iguais.
function differentMembers(statement){
  const [name,...members]=sidesOf(statement);
  if(members.length<2||!/^\s*\p{L}['′]*\s*\(\s*[-−]?\d+\s*\)\s*$/u.test(name))return null;
  for(let index=1;index<members.length;index++){
    const [a,b]=[members[index-1],members[index]],[p,q]=[a,b].map(text=>unknownsIn(text));
    if(p.length!==1||q.length!==1||p[0]!==q[0]||p[0]==="i")continue;
    if(differ(asFunction(a,p[0]),asFunction(b,p[0])))return slip(b,`«${a}» não é igual a «${b}»`);
  }
  return null;
}

// «y=2x+b», «b=−1», e depois «y=2x+1»: o parâmetro já tinha um valor. `known`: o que o aluno disse até aqui.
const HEAD=/^\s*(y|\p{L}['′]*\s*\(\s*x\s*\))\s*$/u;
export function parameters(){
  const open=[],values={};
  return statement=>{
    const sides=sidesOf(statement),[first]=sides,last=sides.at(-1),letters=sides.length>1?unknownsIn(last).filter(letter=>letter!=="e"):[];
    // «b=1−2=−1»
    if(sides.length>1&&/^\s*\p{Ll}\s*$/iu.test(first)&&!/^[xytnie]$/iu.test(first.trim())&&!letters.length&&evaluate(last)!==null){values[compact(first)]=evaluate(last);return null}
    if(!HEAD.test(first)||sides.length>4)return null;
    const key=compact(first),inside=letters.filter(letter=>letter!=="x");
    if(letters.includes("x")&&inside.length===1){open.push({key,text:last,letter:inside[0]});return null}
    if(!letters.includes("x")||inside.length)return null;
    const earlier=open.findLast(other=>other.key===key&&values[other.letter]!==undefined);
    if(!earlier)return null;
    const filled=earlier.text.replace(new RegExp(`(?<!\\p{L})${earlier.letter}(?!\\p{L})`,"iu"),`(${String(values[earlier.letter]).replace(".",",")})`),wanted=asFunction(filled,"x");
    return differ(wanted,asFunction(last,"x"))?{member:statement,note:`com ${earlier.letter}=${String(values[earlier.letter]).replace(".",",").replace("-","−")}, «${earlier.text}» não dá «${last}»`,kind:"equation",chain:true,fixed:text=>differ(wanted,asFunction(sidesOf(text).at(-1),"x"))===false}:null;
  };
}

// ---------- derivadas e primitivas ditas ----------
const readable=(text,letter)=>asFunction(text,letter)(1.3).length>0;
function wrongDerivative(from,to){
  const letter=unknownsIn(from).find(other=>"xtu".includes(other));
  if(!letter||(compact(from).length<2&&from.trim()!==letter)||unknownsIn(from).length!==1||unknownsIn(to).some(other=>other!==letter)||!readable(from,letter)||!readable(to,letter))return null;
  return differ(derivativeOf(asFunction(from,letter)),asFunction(to,letter),1e-4)?slip(to,`a derivada de «${from}» não é «${to}»`,"function"):null;
}
const TERM="[-−+]?[^\\s,;:=.]+(?:\\s*[-−+*/×]\\s*[^\\s,;:=.]+)*",SAID=new RegExp(`(?:derivada\\s+|(?<=derivada\\s[^\\n]*)\\be\\s+(?:a\\s+)?(?:derivada\\s+)?)de\\s+(${TERM})(?:\\s+(?:é|d[áa]|fica)\\s+|\\s*=\\s*)(${TERM})(?=\\s*(?:$|[,;.]|\\s(?:e|logo|por|porque)\\s))`,"giu");
function saidWrong(line){
  for(const [,from,to] of String(line).matchAll(SAID)){const found=wrongDerivative(from,to);if(found)return found}
  // «∫x dx=x³/2»
  const [,inside,primitive]=String(line).match(/∫\s*(?![₀-₉_^\d]*\^)([^\n=∫]*?\p{L}[^\n=∫]*?)\s*d(?:x|t)\s*=\s*([^\n=,;]+?)(?:\s*\+\s*[ck])?\s*(?:$|[=,;.](?:\s|$))/iu)||[];
  if(!primitive||/[[\]]|^[₀-₉_]/u.test(inside+primitive))return null;
  const found=wrongDerivative(primitive.replace(/\s*\+\s*c\s*$/iu,""),inside.replace(/^\((.*)\)$/u,"$1"));
  return found?slip(primitive,`uma primitiva de «${inside}» não é «${primitive}»`,"function"):null;
}

// ---------- os termos de uma progressão e o vértice ----------
// «3, 5, 7, 9, 11, 23, 15»: todos os termos seguem a mesma regra, menos um.
function strayTerm(line){
  const [list]=String(line).match(/(?<![\d(,.;=]\s*)[-−]?\d+(?:\s*[,;]\s+[-−]?\d+){4,}(?![\d,.]*\d)/u)||[];
  if(!list)return null;
  const terms=list.split(/[,;]/).map(text=>Number(text.replace("−","-")));
  for(const next of [(a,b,k)=>a+b*k,(a,b,k)=>a*b**k])for(let start=0;start+1<terms.length&&start<3;start++){
    const step=next(1,2,1)===3?terms[start+1]-terms[start]:terms[start+1]/terms[start];
    if(!Number.isFinite(step)||step===0)continue;
    const wrong=terms.flatMap((term,index)=>Math.abs(next(terms[start],step,index-start)-term)<1e-9?[]:[index]);
    if(!wrong.length)return null;
    if(wrong.length===1)return slip(list,`na sequência «${list}», o termo ${String(terms[wrong[0]]).replace("-","−")} não está certo`);
  }
  return null;
}
// «B: 2800, 1500», no método de D'Hondt: cada quociente é o primeiro a dividir por 2, 3, 4.
function strayQuotient(line){
  const [list]=String(line).match(/(?<=(?<!\p{L})\p{Lu}\s*[:=]\s*)\d{3,}(?:\s*[,;]\s+\d{2,}(?:,\d+)?)+(?![\d,.]*\d)(?!\s*\()/u)||[];
  if(!list)return null;
  const values=list.split(/[;]|,\s+/u).map(text=>Number(text.trim().replace(",","."))),wrong=values.flatMap((value,index)=>index&&Math.abs(value-values[0]/(index+1))>=1?[index]:[]);
  return wrong.length===1?slip(list,`«${list}»: ${values[0]} a dividir por ${wrong[0]+1} não é ${String(values[wrong[0]]).replace(".",",")}`):null;
}
// «Vértice (2;3)», quando f(2)=−3.
function wrongVertex(statement,facts){
  const [,x,y]=statement.match(/v[ée]rtice[^()\d]*\(\s*([-−+]?\d+(?:\.\d+)?)\s*[,;]\s*([-−+]?\d+(?:\.\d+)?)\s*\)/iu)||[],f=x===undefined?null:facts?.given("f");
  if(!f)return null;
  const [a,b]=[x,y].map(text=>Number(text.replace("−","-"))),value=f.f(a);
  return value.length===1&&Math.abs(value[0]-b)>1e-9?slip(statement,`o vértice não é (${x};${y}): f(${x}) não é ${y}`):null;
}

// A primeira afirmação desta linha que se contradiz. `curves`: as equações em x e y que o aluno acertou.
export const inconsistentLine=(line,asked="")=>differentConditions(line)||saidWrong(line)||(/progress[ãa]o|sucess[ãa]o/iu.test(asked)?strayTerm(line):null)||(/hondt/iu.test(asked)?strayQuotient(line):null);
export const inconsistentStatement=(statement,{curves=[],facts}={})=>falseComparison(statement)||differentMembers(statement)||wrongVertex(statement,facts)||(curves.length?otherCurve(statement,curves):null);
