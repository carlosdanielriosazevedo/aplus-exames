// Enganos à vista na resolução que não mudaram nenhuma etapa: «1,5×11+4=19», com o resto certo.
//
// Critérios gerais da prova 635 (IAVE, 2026), situações 7 e 8: um engano ocasional numa conta, ou um número
// mal copiado, tira 1 ponto à etapa onde acontece, mesmo que o resultado esteja certo. Só conta o que se
// prova: dois membros de uma igualdade com valores diferentes, uma equação que a solução certa não
// satisfaz, uma função que não é a do enunciado. O que não se lê não desconta nada.
import {clausesIn,compact,isFinal,isPlainNumber,listedIn,sentencesIn,sidesOf,splitStatements} from "./mathWriting.js";
import {readerOf,unknownsIn,valuesOf} from "./mathReadings.js";
import {equationVariable,holdsAt,rootsIn,runningEquality,sameNumber,satisfies,wrongCalculation} from "./stepDevelopment.js";
import {wrongProperty,wrongRule} from "./stepMistakes.js";
import {coefficients,near} from "./stepValues.js";
import {asFunction,definitionIn,derivativeOf,differ,functionFacts} from "./functionFacts.js";
import {numbersOf,OPTIONS,plainMember,readMember,written} from "./memberValues.js";

const FUNCTION_NAMES=/(?<!\p{L})(?:sen|sin|cos|tan|tg|ln|log|exp)(?=\s*\()/giu;
const valueOf=text=>valuesOf(text,OPTIONS)[0]?.[0];
// «x=3 v x=1» também diz duas soluções, e «x=π−π/6=5π/6» diz 5π/6.
const claimsIn=text=>rootsIn(text.split(/∨|\s(?:ou|v)\s/iu).map(part=>part.replace(/^(\s*\p{L}\s*=).*=/u,"$1")).join(" ∨ "));
// A diferença entre a soma das soluções escritas e a das que deviam lá estar.
const rootsGap=wanted=>text=>{const values=claimsIn(text)?.roots.map(valueOf);return values?.length===wanted.length&&!values.includes(undefined)?[values.reduce((sum,value)=>sum+value,0)-wanted.reduce((sum,value)=>sum+value,0)]:null};
const shownNumber=value=>written(Math.round(value*1e4)/1e4);

// ---------- igualdades falsas ----------
const beforeApproximation=side=>side.replace(/≈.*$/u,"").trim();
const membersOf=(statement,{facts,point})=>sidesOf(statement).map(side=>readMember(beforeApproximation(side),facts,point));
// false quando se prova que são diferentes; null quando não se sabe.
function sameMember(a,b){
  if(a.text!==undefined&&b.text!==undefined)return !!a.pair===!!b.pair?sameNumber(a.text,b.text,OPTIONS):null;
  const [[x]=[],[y]=[]]=[a,b].map(member=>numbersOf(member)||[]);
  return x===undefined||y===undefined?null:x===y||Math.abs(x-y)<=(a.margin||0)+(b.margin||0);
}
function falseEquality(statement,context){
  const members=membersOf(statement,context),sides=sidesOf(statement).map(beforeApproximation),found=[];
  for(let index=1;index<members.length;index++){
    // «[x²/2]₀¹=1²/2−0²/2=2/2»: se o do meio tem duas leituras, compara-se com o de trás.
    const b=members[index],first=b?members.slice(0,index).findLastIndex(member=>member&&sameMember(member,b)===false):-1,a=members[first];
    if(!a||members.slice(first+1,index).some(member=>member&&sameMember(a,member)===false))continue;
    const [[x]=[],[y]=[]]=[a,b].map(member=>numbersOf(member)||[]);
    // «1402,55=1403», quando se pede para arredondar; «4+3=7+5=12» é só um erro de escrita.
    if((context.rounds&&!/[.,]\d/.test(b.text||"")&&Math.abs(x-y)<=.5)||(!context.strict&&runningEquality(members.map(member=>member?.text??""),[first],OPTIONS)))continue;
    // «f′(2)=11»: sem contas à vista, não se sabe se foi um engano a fazê-las.
    // «√(3²+4²)=3+4»: isso é não saber a regra, e não um engano.
    const concept=a.text!==undefined&&b.text!==undefined&&!a.pair&&wrongProperty(a.text,b.text,OPTIONS),calculation=a.own&&b.own&&!concept,slip=calculation&&a.text===a.shown&&!a.pair?wrongCalculation(a.text,b.shown,OPTIONS):{member:sides[first],note:`«${sides[first]}» não é igual a «${sides[index]}»`};
    const gap=text=>{const all=membersOf(text,context),[p,q]=[all[first],all[index]].map(numbersOf);return p&&q&&p.length===q.length?p.map((value,position)=>value-q[position]):null};
    // «F(3)−F(0)=(8+2)−0=10»: o nome não condiz com as contas a seguir.
    found.push({...slip,value:a.pair||!Number.isFinite(x)?undefined:x,kind:calculation?"calculation":concept?"concept":"function",chain:!calculation&&!concept&&!isFinal(b.shown)&&!isPlainNumber(b.shown),gap});
  }
  return found.find(({kind})=>kind==="calculation")||found[0]||null;
}
// «1402,55≈1503»: o arredondamento tem de ficar perto.
function falseRounding(statement){
  for(const side of sidesOf(statement)){
    const parts=side.split("≈").map(plainMember);
    for(let index=1;index<parts.length;index++){
      const [a,b]=[parts[index-1],parts[index]],[x,y]=[a,b].map(text=>unknownsIn(text).length?undefined:valueOf(text));
      if(x===undefined||y===undefined||!isPlainNumber(b))continue;
      const digits=compact(b),unit=/[.,]/.test(digits)?10**-digits.split(/[.,]/)[1].length:10**(digits.match(/0*$/)[0].length);
      if(Math.abs(x-y)>1.01*unit)return {member:b,note:`«${a}» não arredonda para «${b}»`,value:x,kind:"calculation"};
    }
  }
  return null;
}
// Quantos membros se conseguem comparar, e se está tudo certo.
function equalityHolds(statement,context){
  const members=membersOf(statement,context),compared=members.slice(1).filter((member,index)=>member&&members[index]&&sameMember(members[index],member)!==null).length;
  const variable=equationVariable(statement),solved=(context.solutions[variable]||[]).some(value=>holdsAt(sidesIn(statement,variable),value,OPTIONS)===true);
  return {compared:compared+Number(solved),right:!falseEquality(statement,{...context,strict:true})&&!falseRounding(statement)&&!wrongSolution(statement,context.solutions)};
}

// ---------- soluções ----------
const sidesIn=(statement,variable)=>sidesOf(statement).map(side=>compact(side).replace(/ˣ/gu,"^x").split(new RegExp(`(?<!\\p{L})${variable}(?!\\p{L})`,"u")).join("ω"));
const isSolution=(value,roots,text)=>roots.some(root=>near(value,root)||Math.abs(value-root)<=(/[.,]\d/.test(text)?.05:0));
function wrongSolution(statement,solutions){
  const members=sidesOf(statement).map(plainMember),[name,...rest]=members,roots=solutions[name];
  // «x=8+2», «x=40°», quando a solução é outra.
  if(/^\p{Ll}$/u.test(name)&&rest.length===1&&roots?.length&&!unknownsIn(rest[0]).length&&valuesOf(rest[0],OPTIONS).length&&![rest[0],rest[0].replace(/[°º]/gu,"")].some(text=>valuesOf(text,OPTIONS).some(([value])=>isSolution(value,roots,text))))return {member:statement,note:`«${statement}» não é ${roots.length>1?"uma das soluções":"a solução"}`,kind:"solution"};
  const listed=rest.length===1&&/^(?:s|z|c\.?s\.?)$/iu.test(name)?rest[0].match(/^\{([^{}]+)\}$/u)?.[1]:statement.match(/^(?:os\s+)?(?:zeros?|solu[çc][õo]es|ra[íi]zes)(?:\s+d\p{L}+(?:\s+\p{L}+)?)?\s*(?::|=|são|é|e)?\s*(?=[-−\d√π])(.+)$/iu)?.[1];
  if(listed&&solutions.x?.length){
    // «{1,3}» tanto são dois números como 1,3: só conta se nenhuma leitura der as soluções.
    const readings=[/;|\s+e\s+|,\s+/iu,/;|\s+e\s+|,/iu].map(separator=>listed.split(separator).map(part=>valueOf(plainMember(part))));
    if(readings.every(values=>!values.includes(undefined)&&(values.length!==solutions.x.length||!values.every(value=>solutions.x.some(root=>near(value,root))))))return {member:statement,note:`«${statement}» não são as soluções que encontraste`,kind:"solution"};
  }
  // «4x=12», quando a solução é 4.
  const variable=equationVariable(statement),known=variable&&solutions[variable];
  if(known?.length&&!/\p{L}['′]*\s*\(/u.test(statement.replace(FUNCTION_NAMES,""))){
    const at=text=>{const values=sidesIn(text,variable).map(side=>readerOf(side,{...OPTIONS,letters:["ω"]})({"ω":[known[0],0]})[0]?.[0]);return values.length===2&&!values.includes(undefined)?[values[0]-values[1]]:null};
    if(known.every(value=>holdsAt(sidesIn(statement,variable),value,OPTIONS)===false))return {member:statement,note:`«${statement}» não dá ${variable}=${known.map(shownNumber).join(" nem ")}`,kind:"equation",gap:at};
  }
  return null;
}
// A solução de «ax+b=c»; null para as outras equações.
function linearSolution(text,variable){
  const [left,right]=sidesOf(text).map(side=>coefficients(side,variable));
  if(!left||!right||Math.max(left.length,right.length)!==2)return null;
  const a=(left[1]||0)-(right[1]||0);
  return a?((right[0]||0)-(left[0]||0))/a:null;
}
// «x²−2x−3=0 ⇔ x=4 ou x=−1»: o que se diz que é solução tem de servir na equação de cima. «x=π/6+3kπ»
// experimenta-se com três valores de k. `equation`: {variable, branches}, as equações de cima («x−2=1 ou x−2=−1»).
function unsolvedEquation(claim,equation,claimed){
  // «S={π/6; 4π/6}», depois de «x=π−π/6=4π/6»: o engano é o de cima.
  const repeated=claimed?rootChanges(claim,claimed.statement):null;
  if(!equation||/[.,]\d/.test(claim)||(repeated&&!repeated.extra.length))return null;
  const claims=[0,1,-1].map(k=>claimsIn(claim.replace(/,?\s*(?:com\s+)?k\s*(?:∈|pertence a)\s*\S+\s*$/iu,"").replace(/(?<!\p{L})k(?=π|pi|\s|$|[×*·)])|(?<=[\d)°])k/giu,`(${k})`)));
  if(claims.some(found=>!found||(found.variable&&found.variable!==equation.variable)))return null;
  const solves=(root,branch)=>satisfies([root],branch,equation.variable),wrong=[...new Set(claims.flatMap(({roots})=>roots.filter(root=>equation.branches.every(branch=>solves(root,branch)===false))))];
  if(!wrong.length)return null;
  const shown=equation.branches.join(" ou "),slip={member:claim,note:`«${claim}» não resolve «${shown}»`,kind:"solution"},linear=equation.branches.map(branch=>linearSolution(branch,equation.variable)),[{roots}]=claims;
  // Só uma das soluções falha, e a conta que falta fazer é uma só.
  const left=equation.branches.flatMap((branch,index)=>roots.some(root=>solves(root,branch)!==false)?[]:[index]),value=valueOf(wrong[0]);
  // «3x=12 ⇔ x=12−3»: a regra está errada, não é um engano na conta.
  if(linear.includes(null)||wrong.length!==1||left.length!==1||value===undefined||wrongRule(equation.branches[left[0]],value,linear[left[0]]))return slip;
  return {...slip,kind:"calculation",value:linear[left[0]],gap:rootsGap([...roots.filter(root=>root!==wrong[0]).map(valueOf),linear[left[0]]]),fixed:text=>{const again=claimsIn(text)?.roots;return again?.length===roots.length&&again.every(root=>equation.branches.some(branch=>solves(root,branch)===true))&&equation.branches.every(branch=>again.some(root=>solves(root,branch)===true))}};
}

// ---------- duas linhas que se contradizem ----------
// «x=π/6 ou x=π−π/6», e depois «S={π/6; 6π/6}»: as mesmas soluções, com uma delas diferente. Ou «x=22:3», e
// depois «x=4». O engano tanto pode estar numa linha como na outra.
function rootChanges(claim,previous){
  const [now,before]=[claim,previous].map(text=>claimsIn(text)?.roots.map(valueOf));
  if(!now||!before||now.length!==before.length||[...now,...before].includes(undefined))return null;
  return {now,before,count:now.length,left:before.filter(value=>!now.some(other=>near(value,other))),extra:now.filter(value=>!before.some(other=>near(value,other)))};
}
const isCalculated=text=>{const last=sidesOf(text).at(-1);return !isFinal(last)&&!isPlainNumber(last)};
// «P=5/6» e, por baixo, «P=625/1296»: são duas probabilidades, e não uma conta mal feita.
const isReduced=text=>{let [a,b]=compact(sidesOf(text).at(-1)).match(/^-?\d+\/\d+$/)?compact(sidesOf(text).at(-1)).replace("-","").split("/").map(Number):[0,0];const bottom=b;while(b)[a,b]=[b,a%b];return a===1&&bottom>1};
function changedRoot(claim,previous){
  const changes=previous?rootChanges(claim,previous.statement):null,same=(a,b)=>{const found=rootChanges(a,b);return !!found&&!found.left.length&&!found.extra.length};
  if(changes?.left.length!==1||changes.extra.length!==1||(changes.count<2&&(!isCalculated(previous.statement)||(isReduced(previous.statement)&&!isPlainNumber(sidesOf(claim).at(-1))))))return null;
  return {member:claim,note:changes.count<2?`«${previous.statement}» não dá «${claim}»`:`«${claim}» não são as soluções que encontraste`,value:changes.left[0],kind:"calculation",gap:rootsGap(changes.before),fixed:text=>same(text,previous.statement),
    other:{...previous,value:changes.extra[0],gap:rootsGap(changes.now),fixed:text=>same(claim,text)}};
}
// «G((0+6+0)/3; (0+0+3)/3)», e depois «G(3; 1)»: o mesmo ponto, com as contas feitas.
const POINT=/^(\p{Lu})\s*=?\s*(\((?:[^()]|\([^()]*\))*[;,](?:[^()]|\([^()]*\))*\))$/u,CALCULATED=/\d\s*[-−+*/×:]\s*\d/u;
function changedPoint(statement,line,points){
  const [,name,pair]=statement.match(POINT)||[];
  if(!name)return null;
  const before=points[name],pairOf=text=>text.match(POINT)?.[2],equals=(text,pair)=>!!pairOf(text)&&sameNumber(pairOf(text),pair,OPTIONS)===true;
  const gapTo=pair=>text=>{const [now,wanted]=[pairOf(text),pair].map(part=>part?numbersOf({text:part,pair:true}):null);return now&&wanted?.length===now.length?now.map((value,index)=>value-wanted[index]):null};
  points[name]={pair,line,statement};
  if(!before||!CALCULATED.test(before.pair)||CALCULATED.test(pair)||sameNumber(before.pair,pair,OPTIONS)!==false)return null;
  return {member:statement,note:`«${before.pair}» não é igual a «${pair}»`,kind:"calculation",gap:gapTo(before.pair),fixed:text=>equals(text,before.pair),other:{line:before.line,statement:before.statement,gap:gapTo(pair),fixed:text=>equals(text,pair)}};
}
// «1000×1,07⁵=1402,5517», e depois «Resposta: 2403».
function changedAnswer(statement,last){
  const [,text]=statement.match(/^(?:r(?:esp)?\s*[:.]|(?:resposta|resultado|solu[çc][ãa]o)\s*(?:[:.=]|é)?)\s*([-−]?\d+(?:[.,]\d+)?)\s*(?:\p{L}{1,10}|€|%)?$/iu)||[];
  if(!text||last===null)return null;
  const unit=/[.,]/.test(text)?10**-text.split(/[.,]/)[1].length:1;
  return Math.abs(valueOf(text)-last)<=(Number.isInteger(last)?1e-9:unit)?null:{member:statement,note:`respondeste ${text}, mas antes tinhas ${shownNumber(last)}`,value:last,kind:"calculation",fixed:text=>/\d/.test(text)&&!changedAnswer(text,last)};
}

// ---------- funções ----------
// «(x³+2x)′=3x²−2», «f(x)=x²−5x+1» com outra no enunciado, «u=x²+1, u′=3x».
function wrongFunction(statement,facts){
  const sides=sidesOf(statement),derived=sides.map(side=>side.match(/^\((.+)\)\s*['′’]$/u)?.[1]),found=definitionIn(statement);
  let slip=null;
  derived.forEach((inner,index)=>{
    const next=sides[index+1],[letter,...others]=inner?unknownsIn(inner):[];
    if(!slip&&letter&&!others.length&&next&&!derived[index+1]&&unknownsIn(next).every(other=>other===letter)&&differ(derivativeOf(asFunction(inner,letter)),asFunction(next,letter),1e-4))slip={member:`(${inner})′`,note:`a derivada de «${inner}» não é «${next}»`,kind:"function"};
  });
  if(!found)return slip;
  const {name,primes,letter,members}=found,key=`${name}${primes}`,functions=members.map(member=>asFunction(member,letter)),given=facts.given(key),sources=facts.source(key);
  const wrong=functions.findIndex((f,index)=>index>0&&differ(functions[index-1],f));
  // `chain`: os dois lados são do aluno («3(x²+1)²×2x=6x(x²+1)²»), e não só a função do enunciado.
  if(wrong>0)slip||={member:members[wrong],note:`«${members[wrong-1]}» não é igual a «${members[wrong]}»`,kind:"function",chain:!given||compact(members[wrong-1])!==compact(given.text),fixed:text=>{const again=definitionIn(text)?.members||[];return again.length===members.length&&again.every((member,index)=>!index||differ(asFunction(again[index-1],letter),asFunction(member,letter))===false)}};
  if(given&&differ(functions[0],given.f))slip||={member:members[0],note:`escreveste «${sides[0]}=${members[0]}», mas é «${given.text}»`,kind:"function"};
  if(sources.length&&sources.every(source=>differ(functions.at(-1),source,1e-4)))slip||={member:members.at(-1),note:`a derivada não é «${members.at(-1)}»`,kind:"function"};
  facts.note(key,functions.at(-1));
  return slip;
}

// ---------- a resolução toda ----------
// Sem ponto escrito, o limite é o do enunciado; para uma assíntota horizontal, é no infinito.
const pointIn=asked=>compact(asked).match(/\p{L}(?:→|->)([^\s(){}]+?)(?=[)}(\p{L}]|$)/u)?.[1]||(/ass[íi]ntota/iu.test(asked)?"+∞":undefined);
// O valor real de uma conta do aluno, ou NaN.
export function calculationValue(text,asked=""){
  const values=numbersOf(readMember(text,functionFacts(asked),pointIn(asked)));
  return values?.length===2&&Math.abs(values[1])<1e-12&&Number.isFinite(values[0])?values[0]:NaN;
}
// As linhas com um engano provado. `solutions`: {x:[4]}, as soluções que o aluno encontrou e estão certas.
// `statement`: o enunciado. Cada engano traz:
// - `line`, `statement`, `member`, `note`: onde está e o que se diz ao aluno;
// - `kind`: "calculation" quando os dois lados são contas do aluno, "equation", "solution" ou "function";
// - `fixed(texto)`: escrito assim, ficava certo? `value`: o que devia dar; `gap(texto)`: a diferença entre os
//   dois lados; `other`: a outra linha onde pode estar. Servem para encontrar o algarismo (singleSlip.js).
export function wrongLines(lines,{rounds=false,solutions={},statement:asked=""}={}){
  const found=[],facts=functionFacts(asked),points={},context={rounds,solutions,facts,point:pointIn(asked)},isVariable=/(?<!\p{L})x(?!\p{L})/u.test(asked);
  let equation=null,claimed=null,last=null;
  const add=(line,statement,slip)=>{
    if(!slip||found.some(other=>other.note===slip.note||(other.line===line&&other.statement===statement)||(isPlainNumber(slip.member)&&isPlainNumber(other.member)&&near(valueOf(slip.member),valueOf(other.member)))))return;
    // Com um número trocado, a igualdade tem de continuar a ler-se, e de dar certo.
    const {compared}=slip.fixed?{}:equalityHolds(statement,context);
    found.push({line,statement,fixed:text=>{const now=equalityHolds(text,context);return now.right&&now.compared>=Math.max(1,compared)},...slip});
  };
  lines.forEach((source,line)=>{
    // «2x3+(−1)x4»: sem nenhuma incógnita x, é uma multiplicação.
    // O ponto de «u.a.» não acaba a frase.
    const text=(isVariable?source:source.replace(/(?<=[\d)])\s*x\s*(?=\d)/giu,"×")).replace(/\s*u\.\s*a\.?(?!\p{L})/giu,"");
    // «f(2)=4−8=−4 em x=2» diz duas coisas.
    const pieces=text.split(/\s+(?:em|para|quando)\s+(?=\p{L}\s*=)/iu).flatMap(sentencesIn).flatMap(clausesIn).flatMap(listedIn);
    for(const piece of pieces)for(const row of splitStatements(piece)){
      const whole=row.trim(),statements=whole.split(/∨|\s(?:ou|v)\s/iu).map(part=>part.trim());
      add(line,whole,changedRoot(whole,claimed)||unsolvedEquation(whole,equation,claimed)||changedPoint(whole,line,points)||changedAnswer(whole,last));
      // «x=2 ou x=−4», antes de rejeitar −4: se a solução certa lá está, a outra pode ser da equação de cima.
      const listsSolution=statements.length>1&&statements.some(statement=>{const [name,value,...rest]=sidesOf(statement);return !rest.length&&value!==undefined&&solutions[name?.trim()]?.some(root=>near(valueOf(value)??NaN,root))});
      for(const statement of statements)add(line,statement,falseEquality(statement,context)||falseRounding(statement)||(statements.length<2||(!listsSolution&&!equationVariable(statement))?wrongSolution(statement,solutions):null)||wrongFunction(statement,facts));
      const final=readMember(sidesOf(whole).at(-1).split("≈").at(-1),facts,context.point),variables=new Set(statements.map(statement=>sidesOf(statement).length===2?equationVariable(statement):null));
      if(final?.text!==undefined&&!final.pair&&sidesOf(whole).length>1)last=valueOf(final.text)??last;
      if(variables.size===1&&!variables.has(null))equation={variable:[...variables][0],branches:statements};
      else if(claimsIn(whole)?.roots.length)claimed={line,statement:whole};
    }
  });
  return found;
}
