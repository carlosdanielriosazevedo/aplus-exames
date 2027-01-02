// Passos a mais e contas erradas numa etapa de Matemática A.
//
// Segue os critérios gerais da prova 635 (IAVE, 1.ª fase de 2026):
// - cada etapa vale pelo que pede; o que vem depois é avaliado nas etapas seguintes;
// - um engano num cálculo, ou um número mal copiado, tira 1 ponto à etapa onde acontece, mesmo
//   que o resultado esteja certo (situações 7 e 8);
// - o que está a mais, sem contradizer a resposta, não desconta (situação 17);
// - encadear igualdades que não o são («4+3=7+5=12») é um erro de escrita (situação 18).
// Só desconta o que se prova por cálculo (mathReadings.js). O que não se consegue ler não conta
// como erro: fica assinalado (`unread`). Duas respostas diferentes para a mesma grandeza
// contradizem-se e não pontuam.
import {canonicalPolynomial,equivalentPolynomialEquation} from "./polynomial.js";
import {canRead,lettersIn,nearValue,readerOf,roundingSpread,sameValue,unknownsIn,valuesOf} from "./mathReadings.js";
import {compact,hasWords,isFinal,isPlainFraction,isPlainNumber,kindOf,miscopiedName,nameKey,piecesOf,shape,sidesOf,splitStatements,structure} from "./mathWriting.js";
import {writtenMistake} from "./stepMistakes.js";
import {sameCurve} from "./answerWriting.js";
import {exact} from "./stepValues.js";

// ---------- equações ----------
function polynomialEquation(value,variable){
  const sides=compact(value).split("=").map(side=>side.replace(/,/g,"."));
  if(sides.length!==2||sides.some(side=>structure(side)||lettersIn(side).some(letter=>letter!==variable)||canonicalPolynomial(side.split(variable).join("x"))===null))return null;
  return sides.join("=");
}
// A incógnita de «3x=12», «2ˣ=8» ou «sen(x)=−1/2»; null quando não é uma equação que se leia.
export function equationVariable(value){
  const sides=sidesOf(value),letters=unknownsIn(value).filter(letter=>letter!=="i");
  if(sides.length<2||letters.length!==1)return null;
  const [variable]=letters;
  if(nameKey(sides[0])===variable&&!unknownsIn(sides.slice(1).join("=")).length)return null;
  return sides.every(side=>canRead(side,{letters:[variable,"i"]}))?variable:null;
}
// «r²=9+16=25», «|z|²=25», «3x=12», «h/20=1»: a afirmação usa a grandeza pedida. Dá os membros com
// o nome trocado por ω; null quando ele não aparece ou é só um dos membros («x=40−32=8»).
function inTermsOf(text,names){
  let key=nameKey(text);
  const keys=names.map(nameKey).flatMap(name=>/^\|?\p{L}{2}\|?$/u.test(name)?[name,name.replace(/\|/g,""),`|${name.replace(/\|/g,"")}|`]:[name]).filter(name=>/\p{L}/u.test(name));
  for(const name of [...new Set(keys)].sort((a,b)=>b.length-a.length))key=key.replace(new RegExp(`(?<![\\p{L}'|])${name.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")}(?![\\p{L}\\d'(|])`,"gu"),"ω");
  const sides=key.split("=");
  return sides.some(side=>side!=="ω"&&side.includes("ω"))?sides:null;
}
// Os membros são todos iguais quando ω vale `value`? true, false (provado) ou null.
export function holdsAt(sides,value,options){
  const values=sides.map(side=>readerOf(side,{...options,letters:["ω"]})({"ω":[value,0]}));
  let unknown=false;
  for(let index=1;index<sides.length;index++){
    const [a,b]=[values[index-1],values[index]],margin=Math.max(...[sides[index-1],sides[index]].map(side=>/[.,]\d/.test(side)?roundingOf(side):0));
    if(!a.length||!b.length)unknown=true;
    else if(!a.some(x=>b.some(y=>nearValue(x,y)||Math.hypot(x[0]-y[0],x[1]-y[1])<=margin)))return false;
  }
  return unknown?null:true;
}
// Soluções escritas: «x=2 ou x=3», «x=(5±1)/2», «S={2;3}»; null quando não são soluções.
export function rootsIn(value){
  const text=compact(value),set=text.match(/^(?:\p{L}{1,2}=)?\{([^{}]+)\}$/u);
  if(set)return {set:true,roots:set[1].split(set[1].includes(";")?";":",")};
  const roots=[];let variable=null;
  for(const part of text.split(/ou|∨|(?:[,;]|(?<=[\dπi)])e)(?=\p{L}=)/u)){
    const [left,right,...rest]=part.split("=");
    if(!/^\p{L}$/u.test(left)||(variable&&left!==variable)||!right||rest.length||unknownsIn(right).some(letter=>letter!=="i"&&letter!=="e"))return null;
    variable=left;
    if((right.match(/±/g)||[]).length>1)return null;
    roots.push(...(right.includes("±")?[right.replace("±","+"),right.replace("±","-")]:[right]));
  }
  return {variable,roots};
}
const sameRoot=(a,b,strict=false)=>compact(a)===compact(b)?true:sameValue(a,b,{letters:["e","i"],strict});
const sameRoots=(a,b)=>a.length===b.length&&[[a,b],[b,a]].every(([some,others])=>some.every(root=>others.some(other=>sameRoot(root,other,true)===true)));
// Os valores satisfazem a equação? true, false (provado) ou null (não se consegue ver).
export function satisfies(roots,statement,variable){
  const sides=sidesOf(statement);let unknown=false;
  for(const root of roots){
    const [value]=valuesOf(root,{letters:["e","i"]});
    const values=sides.map(side=>value?valuesOf(side,{values:{[variable]:value},letters:["i"]}):[]);
    if(values.some(found=>!found.length))unknown=true;
    else if(values.slice(1).some((found,index)=>!found.some(a=>values[index].some(b=>nearValue(a,b)))))return false;
  }
  return unknown?null:true;
}
// «3x=13» tem a solução 13/3: serve para não descontar duas vezes o mesmo engano.
function linearRoot(statement,variable){
  const equation=polynomialEquation(statement,variable);
  const p=equation&&canonicalPolynomial(`(${equation.split(variable).join("x").replace("=",")-(")})`)?.split(",");
  return p?.length===2?`-(${p[0]})/(${p[1]})`:null;
}

// ---------- condições ----------
const CONDITION=/[<>≤≥∈≠]/u;
// «x−1>0» como função de x; null quando não se consegue ler.
function relationIn(text){
  const parts=compact(text).split(/([<>≤≥])/u),letters=unknownsIn(text);
  if(parts.length!==3||letters.length!==1||![parts[0],parts[2]].every(side=>canRead(side,{letters})))return null;
  const [left,right]=[parts[0],parts[2]].map(side=>readerOf(side,{letters}));
  return {variable:letters[0],holds:value=>{
    const [x,y]=[left(value),right(value)];
    if(x.length!==1||y.length!==1||x[0][1]||y[0][1])return null;
    const equal=nearValue(x[0],y[0]),less=!equal&&x[0][0]<y[0][0];
    return {"<":less,">":!equal&&!less,"≤":equal||less,"≥":equal||!less}[parts[1]];
  }};
}
// «x−1>0» e «x>1» têm as mesmas soluções? true quando não se encontra diferença, false quando há
// um valor que só satisfaz uma delas, null quando não se consegue ler. Lê «∧» e «∨». `implies`: basta
// que a primeira não deixe passar nada que a segunda não deixe («x−1>0, logo x>1»).
export function sameCondition(a,b,{implies=false}={}){
  const read=text=>String(text).split(/∨|\sou\s/iu).map(option=>option.split(/∧|\se\s/iu).map(relationIn));
  const [first,second]=[read(a),read(b)],all=[...first,...second].flat();
  if(all.includes(null)||all.some(({variable})=>variable!==all[0].variable))return null;
  let compared=0;
  for(let value=-15;value<=15;value+=0.25){
    const [x,y]=[first,second].map(options=>{
      const checks=options.map(option=>option.map(({variable,holds})=>holds({[variable]:[value,0]})));
      return checks.flat().includes(null)?null:checks.some(option=>option.every(Boolean));
    });
    if(x===null||y===null)continue;
    if(implies?x&&!y:x!==y)return false;
    compared++;
  }
  return compared>20?true:null;
}

// ---------- enganos ----------
// O arredondamento de um cálculo («16/3=5,33») não é um engano.
function roundingOf(value){return isPlainNumber(value)?0.5*10**-((compact(value).split(/[.,]/)[1]||"").length):0}
export function sameNumber(a,b,options){
  if(structure(a)||structure(b))return sameStructure(a,b,options);
  const equal=sameValue(a,b,options);
  if(equal!==false)return equal;
  const [x,y]=[valuesOf(a,options),valuesOf(b,options)];
  // «1000×1,07⁵=1000×1,40255»: um valor com quatro ou mais casas decimais está arredondado.
  const spread=side=>isPlainNumber(side)?0:[...side.matchAll(/\d+[.,]\d{4,}/g)].reduce((sum,{0:number,index})=>{const [value]=valuesOf(`${side.slice(0,index)}${number}5${side.slice(index+number.length)}`,options),[base]=valuesOf(side,options);return value&&base?sum+Math.hypot(value[0]-base[0],value[1]-base[1]):sum},0);
  return [a,b].some(side=>/[.,]\d/.test(side)&&x.some(p=>y.some(q=>Math.hypot(p[0]-q[0],p[1]-q[1])<=roundingOf(side)+spread(side)+1e-12)));
}
const shown=number=>String(number).replace(".",",").replace("-","−");
// «50−32» é 18, não 8.
export function wrongCalculation(member,against,options){
  const [[value,imaginary]=[NaN,0]]=valuesOf(member,options),rounded=Math.round(value*1e4)/1e4;
  if(structure(member)||imaginary||!Number.isFinite(value)||Math.abs(value)>1e9)return {member,note:`«${member}» não é igual a «${against}»`};
  // «3×π/6» é π/2, e não «cerca de 1,5708».
  const angle=/π/u.test(member)&&!nearValue([value,0],[rounded,0])?exact(value):null;
  return {member,note:`«${member}» ${angle||nearValue([value,0],[rounded,0])?"é":"é cerca de"} ${angle||shown(rounded)}, não ${against}`};
}
const wrongName=(typed,names)=>({member:typed,copied:true,note:`escreveste «${typed}» em vez de «${names.find(name=>miscopiedName(typed,name))}»`});
// Uma conta auxiliar («2×3=7»): o engano, false se está certa, null se não se consegue ler.
function wrongIdentity(statement,options){
  const members=sidesOf(statement);
  const checks=members.slice(1).map((member,index)=>sameNumber(members[index],member,options)),index=checks.indexOf(false);
  if(index<0)return checks.includes(null)?null:false;
  return wrongCalculation(members[index],members[index+1],options);
}
// «4+3=7+5=12»: cada membro errado reaparece no início do seguinte. É uma soma corrida mal
// escrita, não uma conta errada.
export function runningEquality(members,wrong,options){
  return wrong.length>0&&wrong.every(index=>{
    const start=members[index+1]&&compact(members[index+1]).match(/^\d+(?:[.,]\d+)?(?=[+*/-])/)?.[0];
    return !!start&&sameValue(members[index],start,options)===true;
  });
}
// Uma fórmula geral («f(x)=0», «m=Δy/Δx», «uₙ=u₁+(n−1)r») não tem contas onde se possa errar.
const hasFigures=text=>/[2-9]|\d{2}|\d[.,]\d/.test(compact(text).replace(/\p{L}['\p{M}]*\([^()]*\)|\p{L}[\d₀-₉_]+/gu,""));
// O que se vai apurando sobre a resolução. O mesmo engano repetido na linha seguinte
// («x=(50−32)/2=18/2») conta uma vez.
function findings(options){
  const state={conflict:false,competing:false,errors:[],notation:null,final:false,unread:0};
  return Object.assign(state,{
    add(error){
      if(!state.errors.some(other=>compact(other.member)===compact(error.member)||sameValue(other.member,error.member,options)===true))state.errors.push(error);
    },
    // Um passo que não se conseguiu ler.
    skip(text){if(hasFigures(text))state.unread++},
    // Afirmação sobre outra coisa, antes da resposta: confere-se se se conseguir ler.
    aside(text){const error=wrongIdentity(text,options);if(error)state.add(error);else if(error===null)state.skip(text)},
    verdict(){
      const {conflict,competing,errors,notation,final,unread}=state;
      if(conflict)return {verdict:"conflict",unread};
      if(competing)return {verdict:"review",unread};
      if(errors.length)return {verdict:"slip",errors,final:final&&errors.length===1,unread};
      return notation?{verdict:"notation",note:notation,unread}:{verdict:"correct",unread};
    }
  });
}
// «12−2=11»: a conta certa está escrita e só o último resultado falha (situação 8).
// «…=10=11»: o valor certo está escrito e foi mal copiado a seguir (situação 7).
// `equal(membro)`: igual ao valor pedido? true, false ou null.
function finalSlip(chain,equal,final,options){
  const last=chain.at(-1),previous=chain.at(-2),earlier=chain.slice(0,-1);
  if(previous===undefined||!final(last)||equal(last)!==false||equal(previous)!==true||earlier.some(member=>equal(member)===false))return null;
  // «1000×1,4=1400», com 1,07⁵ arredondado a 1,4: essa conta está bem feita.
  if(!final(previous)&&sameValue(previous,last,options)===true)return null;
  if(!final(previous))return {verdict:"slip",final:true,errors:[wrongCalculation(previous,last,options)]};
  const [a,b]=[previous,last].map(compact);
  const oneDigit=a.length===b.length&&[...a].filter((char,index)=>char!==b[index]).length===1;
  if(!earlier.some(member=>!final(member)&&equal(member)===true)||!(oneDigit||a.replace(/^[+-]/,"")===b.replace(/^[+-]/,"")))return null;
  return {verdict:"slip",final:true,errors:[{member:last,copied:true,note:`depois de «${previous}» escreveste «${last}»`}]};
}
const formsOf=spec=>[spec.expected,...(spec.accepted||[])].filter(Boolean).map(String);
const readsCombinations=spec=>/!|\dC\d|[⁰-⁹]C|C\(\d+[,;]\s*\d+\)/iu.test([...formsOf(spec),...(spec.prefixes||[])].join(" "));

// ---------- etapas que pedem um número ----------
// Comparação de um membro com o valor pedido.
function numberAsked(spec,options){
  const fraction=spec.type==="fraction",target=fraction?spec.numerator/spec.denominator:Number(spec.value);
  // Com tolerância ou arredondamento, os valores intermédios podem estar arredondados: só é
  // engano o que o arredondamento dos números escritos não explica.
  const tolerance=Math.max(0,Number(spec.tolerance)||0),exact=!tolerance&&!spec.rounding,strict=Math.max(tolerance,1e-9*Math.max(1,Math.abs(target)));
  const within=(member,margin)=>{const values=valuesOf(member,options);return values.length?values.some(([re,im])=>!im&&Math.abs(re-target)<=margin):null};
  // «1402,5517≈1403»: o valor antes do arredondamento pedido não contradiz a resposta.
  const source=Number(spec.rounding?.sourceValue);
  const unrounded=member=>Number.isFinite(source)&&valuesOf(member,options).some(([re,im])=>!im&&Math.abs(re-source)<=roundingOf(member)+1.01*roundingSpread(member,options)+1e-9*Math.abs(source));
  const margin=member=>Math.max(strict,exact?(/[.,]\d/.test(member)?roundingOf(member):0):tolerance+1.01*roundingSpread(member,options));
  return {
    target,exact,fraction,text:fraction?`${spec.numerator}/${spec.denominator}`:shown(spec.value),
    // «1000×1,07⁵=1402,55»: o valor antes de arredondar, com duas casas bem arredondadas.
    equal:member=>within(member,Math.max(strict,!exact&&!spec.rounding&&isPlainNumber(member)?/[.,]\d/.test(member)?roundingOf(member):0:0)),
    // Só a leitura normal da escrita: serve para dar pontos.
    surely(member){
      const [found]=valuesOf(member,{...options,strict:true});
      if(unrounded(member)||(found&&!found[1]&&Math.abs(found[0]-target)<=strict))return true;
      return within(member,strict)===null?null:false;
    },
    wrong:member=>!unrounded(member)&&within(member,margin(member))===false,
    isPlain:member=>isPlainNumber(member)||((fraction||spec.exactForms)&&isPlainFraction(member))||(!!spec.exactForms&&isFinal(member))
  };
}
function numericRows(statements,{asked,names,free,isName,others,reads}){
  // Incógnitas que o aluno resolve («3x=12 ⇔ x=4»), quando a etapa não pede nenhum nome.
  const solved=new Set(statements.map(sidesOf).filter(([,...rest])=>rest.length&&!unknownsIn(rest.join("=")).length).map(([first])=>nameKey(first)));
  return statements.map(text=>{
    const sides=sidesOf(text),[first,...rest]=sides;
    if(!rest.length)return {text,kind:"bare",members:sides};
    // «x=5 ou x=4» são duas respostas; «x=4 ∨ x=−4 ⇔ x=4» escolhe uma delas.
    const choices=text.split(/∨|\s(?:ou|v)\s/iu).map(sidesOf);
    if(choices.length>1){
      const sameUnknown=choices.every(choice=>choice.length===2&&nameKey(choice[0])===nameKey(first));
      return {text,kind:sameUnknown?"options":"other",members:sameUnknown?choices.map(choice=>choice[1]):[]};
    }
    // «(x−2)²+(y+1)²=25» é a equação da circunferência, e não diz quanto vale o raio.
    // «f(x)=0» é só o que se vai resolver.
    const general=/^\s*\p{L}['′]*\s*\(\s*\p{Ll}\s*\)\s*$/u.test(first)&&!isName(first);
    if(hasWords(rest.join("="))||general||["x","y"].every(letter=>unknownsIn(first).includes(letter)))return {text,kind:"other",members:[]};
    let kind=kindOf(first,{isName:value=>!free&&isName(value),names,others,free,reads,sameAs:asked.surely});
    const variable=kind==="own"&&!free?null:equationVariable(text);
    if(inTermsOf(text,names)||(variable&&(!free||solved.has(variable))))return {text,kind:"equation",variable,members:[]};
    // «1,41²=r=1,9881»: um membro intermédio que é o nome de outra grandeza.
    if(rest.slice(0,-1).some(member=>/^\p{L}+$/u.test(compact(member))&&!isName(member)))kind="other";
    return {text,kind,label:nameKey(first),first,members:reads(first)?sides:rest};
  });
}
// Falta a passagem final, ou há um só passo errado e o resto é coerente com ele (stepMistakes.js).
function mistakeIn(rows,{asked,names,options,start,repeats}){
  const inLetters=text=>{
    // «|z|=8» não é uma equação em «|z³|»: numa etapa com nome, só contam as equações nessa letra.
    const sides=inTermsOf(text,names),variable=equationVariable(text);
    return sides?{text,sides,letter:"ω"}:variable&&(!names.length||names.some(name=>nameKey(name)===variable))?{text,sides:sidesOf(text).map(side=>side.toLowerCase()),letter:variable}:null;
  };
  const links=rows.flatMap(row=>row.kind==="equation"?[inLetters(row.text)].filter(Boolean):["other","options"].includes(row.kind)?[]:row.members.map(member=>({text:row.text,member})));
  const right=member=>asked.surely(member)===true?true:asked.wrong(member)?false:null;
  const found=writtenMistake({links,target:asked.target,right,start:start?inLetters(start):null,repeats,options});
  if(!found)return null;
  if(found.verdict==="incomplete")return {...found,unread:0};
  const error=({ofEquation,from,to})=>ofEquation?{member:to,note:`de «${from}» não se obtém «${to}»`}:wrongCalculation(from,to,options);
  if(found.mistakes)return {verdict:found.verdict,errors:found.mistakes.map(error),final:false,carried:true,unread:0};
  return {verdict:found.verdict,errors:[error(found)],final:found.last===true,carried:!found.last,unread:0};
}
function numericOutcome(spec,statements,{accepts,isName,others,start=null,repeats}){
  const names=[String(spec.expected).includes("=")?sidesOf(spec.expected)[0]:null,...(spec.prefixes||[])].filter(Boolean);
  const free=!names.length&&!spec.prefixPatterns?.length,options={combinations:readsCombinations(spec)};
  const reads=member=>valuesOf(member,options).length>0,asked=numberAsked(spec,options);
  const rows=numericRows(statements,{asked,names,free,isName,others,reads});
  const usable=row=>["own","miscopied","value","formula"].includes(row.kind);
  const presents=row=>{
    if(["other","options"].includes(row.kind))return false;
    // Se se pede 0, «2x−y−1=0» não o apresenta: é uma equação.
    if(row.kind==="formula"&&!asked.target&&row.members.length<2)return false;
    if(accepts(row.text))return true;
    if(row.kind==="bare")return !!spec.exactForms&&asked.isPlain(row.members[0])&&asked.surely(row.members[0])===true;
    // Numa fração conta o último membro, com a forma pedida (irredutível, se for o caso).
    return usable(row)&&(asked.fraction?accepts(row.members.at(-1)):row.members.some(member=>asked.isPlain(member)&&asked.equal(member)===true));
  };
  const found=rows.findIndex(presents);
  if(found<0){
    const last=rows.at(-1);
    if(rows.some(row=>row.kind==="options"&&row.members.some(member=>asked.equal(member)===true)))return {verdict:"conflict",unread:0};
    const chain=last.kind==="own"?rows.filter(row=>row.kind==="own"&&row.label===last.label).flatMap(row=>row.members):last.members;
    return mistakeIn(rows,{asked,names,options,start,repeats})||(usable(last)?finalSlip(chain,asked.surely,isPlainNumber,options):null);
  }
  const main=rows[found],state=findings(options);
  const sameQuantity=row=>row===main||(["own","miscopied"].includes(row.kind)&&(!free||row.label===main.label));
  rows.forEach((row,index)=>{
    const before=index<found;
    if(row.kind==="bare"){
      if(row!==main&&asked.isPlain(row.members[0])&&asked.wrong(row.members[0]))state.competing=true;
    }else if(row.kind==="options"){
      if(!before)state.conflict=true;
      else if(row.members.every(member=>asked.equal(member)===false))state.add({member:row.text,note:`«${row.text}» não inclui ${asked.text}`});
    }else if(row.kind==="equation"){
      if(!before)return;
      const sides=asked.exact?inTermsOf(row.text,[...names,...(main.first&&main.kind!=="value"?[main.first]:[])]):null;
      const holds=sides?holdsAt(sides,asked.target,options):null;
      if(holds===false)state.add({member:(row.variable&&linearRoot(row.text,row.variable))||row.text,note:`«${row.text}» não dá ${free?main.first:names[0]}=${asked.text}`});
      if(holds===null)state.skip(row.text);
    }else if(sameQuantity(row)){
      const failing=row.members.flatMap((member,i)=>asked.wrong(member)?[i]:[]);
      // Numa fração, um membro que ainda não é o resultado («11/18=2/3») é um passo da conta.
      const final=failing.some(i=>isPlainNumber(row.members[i])||(asked.isPlain(row.members[i])&&row!==main));
      if(final||(index>found&&failing.length)){state.conflict=true;return}
      if(row.kind==="miscopied"&&index<=found&&row.members.some(member=>asked.equal(member)===true))state.add(wrongName(row.first,names));
      state.skip([...(row.kind==="formula"?[row.first]:[]),...row.members.filter(member=>!reads(member))].join(" "));
      const slips=failing.map(i=>wrongCalculation(row.members[i],asked.text,options));
      if(runningEquality(row.members,failing,options))state.notation=slips[0].note;
      else slips.forEach(state.add);
    }else if(before)state.aside(row.text);
  });
  return state.verdict();
}

// ---------- etapas que pedem uma expressão, uma equação ou um conjunto ----------
// Uma substituição com contas já feitas: «3+2×9», «4+15» ou «12−2» por «3+2(10−1)»,
// «4+1,5×10» e «3×2²−2». As parcelas (ou os fatores) valem o mesmo, pela mesma ordem; o valor
// final sozinho não chega, porque é a etapa seguinte.
function partlyDone(member,target,options){
  if(isFinal(member))return false;
  const [x,y]=[structure(member),structure(target)];
  if(x||y)return sameStructure(member,target,options)===true;
  const root=/^√\((.+)\)$/u,[a,b]=[compact(member),compact(target)];
  if(root.test(a)&&root.test(b))return partlyDone(a.match(root)[1],b.match(root)[1],options);
  const [terms,wanted]=[a,b].map(text=>piecesOf(text,/[+-]/));
  if(wanted.length<2){
    const [factors,others]=[a,b].map(text=>piecesOf(text,/[*/]/));
    return factors.length>1&&factors.length===others.length&&factors.every((factor,index)=>/^\//.test(factor)===/^\//.test(others[index])&&sameNumber(factor.replace(/^[*/]/,""),others[index].replace(/^[*/]/,""),options)===true);
  }
  let next=0;
  for(const term of terms){
    let size=1;
    while(next+size<=wanted.length&&sameValue(term,wanted.slice(next,next+size).join(""),options)!==true)size++;
    // Numa parcela nula, o valor não mostra um sinal trocado («1²/2+0²/2»).
    if(next+size>wanted.length||(sameValue(term,"0",options)===true&&term.startsWith("-")!==wanted[next].startsWith("-")))return false;
    next+=size;
  }
  return terms.length>1&&next===wanted.length;
}
// Comparação de pares, conjuntos e intervalos: true, false (provado) ou null.
function sameStructure(a,b,options){
  const [x,y]=[structure(a),structure(b)];
  if(!x||!y)return null;
  if(x.open!==y.open||x.close!==y.close||x.parts.length!==y.parts.length)return false;
  const part=(p,q)=>p.replace(/^\+/,"")===q.replace(/^\+/,"")?true:structure(p)||structure(q)?sameStructure(p,q,options):sameValue(p,q,options);
  if(x.open!=="{"){const checks=x.parts.map((p,index)=>part(p,y.parts[index]));return checks.includes(false)?false:checks.includes(null)?null:true}
  const checks=x.parts.map(p=>y.parts.map(q=>part(p,q)));
  if(checks.every(row=>row.includes(true)))return true;
  return checks.some(row=>row.every(check=>check===false))?false:null;
}
// O que a etapa pede: resposta, nomes aceites e forma de comparar.
function expressionAsked(spec,accepts){
  const forms=formsOf(spec),expected=splitStatements(spec.expected,accepts).at(-1),sides=sidesOf(expected),target=sides.at(-1);
  // O primeiro membro é só um nome quando o segundo, sozinho, já responde («z³=8i», «AB=(3,4)»).
  const seen=new Set(),names=[...(spec.prefixes||[])];
  for(const form of forms){
    const [first,...rest]=sidesOf(form),key=nameKey(first);
    if(rest.length&&!seen.has(key)&&accepts(rest.join("="))){seen.add(key);names.push(first)}
  }
  const complex=forms.some(form=>/(?:\d|[-+(])i(?!\p{L})/u.test(compact(form)));
  const options={letters:[...new Set([...lettersIn(target),...(complex?["i"]:[])])],combinations:readsCombinations(spec)};
  const answer=names.length?sides.slice(1):sides;
  return {
    target,names,keys:new Set(names.map(nameKey)),free:sides.length<2&&!(spec.prefixes||[]).length,answer,options,exactly:{...options,strict:true},
    roots:rootsIn(expected),unknowns:forms.map(form=>rootsIn(form)?.variable).filter(Boolean),
    substitution:!unknownsIn(target).length&&!/[π!|∫]|sin|sen|cos|tan|tg|ln|log/u.test(compact(answer.join("=")))&&answer.some(side=>!isFinal(side)),
    reads:member=>unknownsIn(member).some(letter=>letter!=="i")?canRead(member,options):valuesOf(member,options).length>0,
    compare(member,wanted=target,settings=options){
      if(accepts(member))return true;
      if(structure(member)||structure(wanted))return sameStructure(member,wanted,settings);
      return sameValue(member,wanted,settings);
    }
  };
}
// A mesma resposta noutra escrita: «(3;4)», «x=1 ∨ x=3» em vez de «{1;3}», a substituição com contas
// já feitas, ou dentro de uma raiz («|z|=√(3²+(−4)²)»). Devolve os membros onde está, ou null.
function sameAnswer(asked,accepts,sides,text){
  const {roots:wanted,answer,target,exactly}=asked,given=wanted&&rootsIn(text);
  if(given&&given.roots.every(isFinal)){
    // «S={0;2}» diz o mesmo que «x=0 ∨ x=2», mas «S={2}» não é a reta «y=2», nem «y=2» a solução em x.
    const sameUnknown=given.set?wanted.set||wanted.roots.length>1:wanted.set?(asked.unknowns.length?asked.unknowns.includes(given.variable):given.variable==="x"):given.variable===wanted.variable;
    if(sameUnknown&&sameRoots(given.roots,wanted.roots))return [0,sides.length-1];
  }
  if(!asked.names.length&&!asked.free)return null;
  for(let start=0;start+answer.length<=sides.length;start++){
    const part=sides.slice(start,start+answer.length),[only]=part;
    if(asked.substitution&&part.every((side,index)=>compact(side)===compact(answer[index])||partlyDone(side,answer[index],exactly)))return [start,start+answer.length-1];
    if(part.length>1)continue;
    if(isFinal(target)&&structure(only)&&isFinal(only)&&sameStructure(only,target,exactly)===true)return [start,start];
    if(!isFinal(target)&&/^√\(.+\)$/u.test(compact(only))&&accepts(compact(only).slice(2,-1)))return [start,start,"inside"];
  }
  return null;
}
// Cada afirmação, com os membros onde está o que a etapa pede (`hit`).
function expressionRows(statements,asked,{accepts,others}){
  const {names,keys,free,reads,target,exactly}=asked;
  return statements.map(text=>{
    // «x∈]−∞,−1[» diz o mesmo que «S=]−∞,−1[».
    const belongs=/^\s*\p{L}\s*∈/u.test(text)&&/^[\][{]/.test(target);
    const sides=sidesOf(belongs?text.replace("∈","="):text),first=sides[0];
    if(sides.length<2)return {text,sides,hit:accepts(text)?[0,0]:sameAnswer(asked,accepts,sides,text)};
    const kind=kindOf(first,{isName:value=>belongs||keys.has(nameKey(value)),names,others,free,reads,sameAs:value=>sameValue(value,target,exactly)});
    let hit=null;
    for(let size=sides.length;size&&!hit;size--)for(let from=0;from+size<=sides.length&&!hit;from++){
      if(size===1&&from===0&&kind==="own")continue; // o nome sozinho não é a resposta
      if(accepts(sides.slice(from,from+size).join("=")))hit=[from,from+size-1];
    }
    if(!hit)hit=sameAnswer(asked,accepts,sides,text);
    // «x=6/2=3»: a igualdade é a resposta e o cálculo está pelo meio.
    if(!hit&&!/ou|[∨∧;]/u.test(text)&&!sides.slice(1).some(side=>compact(side).endsWith(compact(first)))){
      const index=sides.findIndex((side,position)=>position>1&&accepts(`${first}=${side}`));
      if(index>0)hit=[index,index];
    }
    if(hit&&hit[0]===0&&hit[1]>0&&kind==="own")hit=[1,hit[1]];
    if(hit&&!hit[2]&&hit[0]===hit[1]&&hit[0]>0&&kind==="other"&&!accepts(`${first}=${sides[hit[0]]}`))hit=null;
    return {text,sides,first,kind,label:nameKey(first),hit};
  });
}
// Etapa que pede soluções («x=3», «S={2}», «x=0 ∨ x=2»): outra solução diferente contradiz a resposta.
function judgeSolutions(solution,main,others,state,options){
  others((row,before)=>{
    const given=rootsIn(row.text);
    if(!given){
      if(!before)return;
      const variable=equationVariable(row.text);
      const holds=variable&&(!solution.variable||solution.variable===variable)?satisfies(solution.roots,row.text,variable):null;
      if(holds===false)state.add({member:linearRoot(row.text,variable)||row.text,note:`«${row.text}» não dá ${main.text}`});
      else if(holds===null)state.skip(row.text);
      return;
    }
    // «y=4 ∨ y=−1» não contradiz «x=2»; de um conjunto, não se sabe a incógnita.
    if(!!given.set!==!!solution.set||given.variable!==solution.variable){if(before)state.skip(row.text);return}
    const lacking=(some,all)=>some.filter(root=>!all.some(other=>sameRoot(root,other)===true));
    const missing=lacking(solution.roots,given.roots),extra=lacking(given.roots,solution.roots);
    // «x=2 ∨ x=−4 ⇔ x=2»: escolher entre as soluções que a equação deu não é contradição.
    if(!missing.length&&(before||!extra.length))return;
    const differs=(root,all)=>all.every(other=>sameRoot(root,other)===false);
    if(!missing.some(root=>differs(root,given.roots))&&!extra.some(root=>differs(root,solution.roots))){state.competing=true;return}
    // «x=13/3 ⇔ x=3»: um cálculo errado, ou outra solução?
    if(before&&missing.length&&given.roots.length===1&&solution.roots.length===1&&!isFinal(given.roots[0]))state.add(wrongCalculation(given.roots[0],solution.roots[0],options));
    else state.conflict=true;
  });
}
// Etapa que pede uma equação: o caminho até ela conta; resolvê-la já é a etapa seguinte.
// «y−1=2(x−1) ⇔ y=3x−1»: a mesma reta tem de continuar a ser a mesma.
function judgeCurves(shownEquation,others,state){
  others((row,before)=>{
    const letters=unknownsIn(row.text);
    // «y=2x+b»: ainda falta encontrar b.
    if(sidesOf(row.text).length!==2||[...letters].sort().join("")!=="xy"||sameCurve(row.text,shownEquation))return;
    state.add(before?{member:row.text,note:`«${row.text}» não é equivalente a «${shownEquation}»`}:{member:row.text,note:`«${shownEquation}» não é equivalente a «${row.text}»`});
    if(!before)state.final=true;
  });
}
function judgeEquations(equation,variable,shownEquation,others,state){
  others((row,before)=>{
    if(!before)return;
    const other=polynomialEquation(row.text,variable);
    if(!other)state.skip(row.text);
    else if(!equivalentPolynomialEquation(other,equation,variable))state.add({member:row.text,note:`«${row.text}» não é equivalente a «${shownEquation}»`});
  });
}
// Etapa que pede uma condição («x−1>0 ⇔ x>1»): numa só cadeia de ⇔ (`linked`), cada uma tem de ser
// equivalente à resposta. Em linhas separadas pode ser só uma das condições.
function judgeConditions(main,others,state,linked){
  others((row,before)=>{
    const same=sameCondition(row.text,main.text),proven=linked&&same===false;
    if(same===true)return;
    if(before&&proven)state.add({member:row.text,note:`«${row.text}» não é equivalente a «${main.text}»`});
    else if(before)state.skip(row.text);
    else if(proven)state.conflict=true;
    else if(CONDITION.test(row.text))state.competing=true;
  });
}
// Uma etapa de expressão que acaba num número tem os mesmos enganos possíveis que uma numérica.
function numericTwin(spec,asked){
  const expected=splitStatements(spec.expected).at(-1)||"",[first]=sidesOf(expected);
  // «x−2=1 ou x−2=−1» e «(x−2)²+(y+3)²=25» não são um número: são condições.
  if(/∨|\sou\s|[;{}]/u.test(expected)||(!asked.names.length&&!asked.roots&&unknownsIn(first).length))return null;
  const [variable,root]=asked.roots&&!asked.roots.set&&asked.roots.roots.length===1?[asked.roots.variable,asked.roots.roots[0]]:[null,asked.target];
  const [found]=!structure(root)&&(isFinal(root)||isPlainFraction(root))?valuesOf(root,{letters:["e","π"],strict:true}):[];
  if(!found||Math.abs(found[1])>1e-12)return null;
  const names=variable?[variable]:asked.names;
  return {type:"numeric",value:found[0],tolerance:0,expected:names.length?`${names[0]}=${root}`:root,prefixes:names.slice(1),names:new Set(names.map(nameKey))};
}
// «y=2(x−1)+1=2x−1+1=2x»: partiu da expressão certa, há uma só passagem errada, e o resto é coerente com ela.
function functionMistake(rows,{target,compare}){
  if(!unknownsIn(target).some(letter=>letter!=="i"&&letter!=="e"))return null;
  const members=rows.findLast(({sides})=>sides.length>2)?.sides.slice(1)||[],checks=members.map(member=>compare(member)),broken=checks.indexOf(false);
  if(broken<1||checks.slice(0,broken).some(check=>check!==true)||members.slice(broken+1).some(member=>compare(member,members[broken])!==true))return null;
  const [previous,wrong]=[members[broken-1],members[broken]];
  // «2(x−1)=2x−1»: falta multiplicar o segundo termo, e isso é não saber a regra.
  const undistributed=compact(previous).replace(/(\d+)\*?\((\d*\p{L})([-+]\d+)\)/gu,"$1*$2$3"),concept=undistributed!==compact(previous)&&compare(undistributed,wrong)===true;
  return {verdict:concept?"concept":"slip",final:broken===members.length-1,carried:broken<members.length-1,unread:0,errors:[{member:previous,note:`«${previous}» não é igual a «${wrong}»`}]};
}
// «z=(4±6i)/2=2±2i»: as duas contas estão certas, e o último valor falha.
function plusMinusSlip(statements,{roots},options){
  const text=statements.findLast(row=>/±/u.test(row)),members=text?sidesOf(text).slice(1):[];
  if(roots?.roots.length!==2||members.length<2)return null;
  const right=member=>{const same=["+","-"].map(sign=>roots.roots.map(root=>sameValue(member.replace(/±/gu,sign),root,options)));return same.every(row=>row.includes(true))?true:same.some(row=>row.every(check=>check===false))?false:null},[previous,last]=members.slice(-2);
  return right(previous)===true&&right(last)===false?{verdict:"slip",final:true,unread:0,errors:[{member:previous,note:`«${previous}» não é igual a «${last}»`}]}:null;
}
// «8=2⁵», quando se pede 8 como potência de 2: a base é essa, e a conta falhou. Em «8=2⁴», a potência
// foi feita como 2×4, e isso é não saber a regra.
function wrongPower(statements,expected){
  const parts=text=>compact(text).match(/^(\d+)=(?:[^=]+=)*(\d+)\^\(?(\d+)\)?$/u)?.slice(1).map(Number),wanted=parts(expected),found=statements.map(parts).findLast(Boolean);
  if(!wanted||!found||found[0]!==wanted[0]||found[1]!==wanted[1]||found[2]===wanted[2])return null;
  const text=`${found[1]}^${found[2]}`;
  return {verdict:found[1]*found[2]===found[0]?"concept":"slip",final:true,unread:0,errors:[wrongCalculation(text,String(found[0]),{})]};
}
function expressionOutcome(spec,statements,{accepts,others:quantities,linked,start=null,repeats}){
  const asked=expressionAsked(spec,accepts),{target,names,free,options,exactly,reads,compare}=asked;
  const rows=expressionRows(statements,asked,{accepts,others:quantities}),found=rows.findIndex(row=>row.hit);
  if(found<0){
    // Só com números: a conta está certa e o último resultado falha.
    const last=rows.at(-1);
    const numeric=numericTwin(spec,asked),mistake=numeric&&numericOutcome(numeric,statements,{accepts:()=>false,isName:name=>numeric.names.has(nameKey(name)),others:[],start,repeats});
    if(["incomplete","slip","concept"].includes(mistake?.verdict))return mistake;
    const slip=functionMistake(rows,asked)||plusMinusSlip(statements,asked,options)||wrongPower(statements,splitStatements(spec.expected,accepts).at(-1)||"");
    if(slip)return slip;
    if(!last.first||last.kind==="other"||(!names.length&&!free)||unknownsIn(target).some(letter=>letter!=="i"&&letter!=="e")||!isFinal(target))return null;
    // «(e+3)−3=e+1»: também já não há nada para calcular.
    const finished=member=>isFinal(member)||/^-?(?:\d+\*?)?e(?:\^\(?-?\d+\)?)?[-+]\d+$|^-?\d+[-+](?:\d+\*?)?e(?:\^\(?-?\d+\)?)?$/u.test(compact(member));
    return finalSlip(reads(last.first)?last.sides:last.sides.slice(1),member=>compare(member,target,exactly),finished,options);
  }
  const main=rows[found],state=findings(options);
  const others=check=>rows.forEach((row,index)=>{if(index!==found&&!accepts(row.text))check(row,index<found)});
  const [from,to]=main.hit,isEquality=to>from,answer=main.sides[to],mainText=main.sides.slice(from,to+1).join("=");
  if(main.kind==="miscopied"&&from>0)state.add(wrongName(main.first,names));
  if(main.kind==="formula"&&from>0)state.skip(main.first);

  const solution=from===0||(from===1&&to===main.sides.length-1)?rootsIn(main.text):null;
  if(solution){judgeSolutions(solution,main,others,state,options);return state.verdict()}

  // «C(10)=4+1,5×10=19»: a etapa pede a substituição; o valor é da etapa seguinte. Em
  // «r³=162/6=27», o valor faz parte da etapa.
  const finalAnswer=isFinal(answer),substitution=!unknownsIn(answer).length&&!finalAnswer&&!isFinal(target);
  const judge=(member,before)=>{
    const result=compare(member,answer);
    if(result===null&&before)state.skip(member);
    if(result!==false||(!before&&substitution))return;
    if(finalAnswer&&isFinal(member))state.conflict=true;
    else if(before)state.add(wrongCalculation(member,answer,options));
    else{state.add({...wrongCalculation(answer,member,options),member});state.final=true}
  };
  // «f′(x)=2x−4=0 ⇔ x=2»: quem iguala a expressão a um número está a resolver uma equação.
  const solves=from===to&&unknownsIn(answer).some(letter=>letter!=="i"&&letter!=="e"),constant=member=>!unknownsIn(member).length;
  // O resto da mesma cadeia de igualdades.
  const chain=main.sides.map((member,index)=>index).filter(index=>(index<from||index>to)&&(index>0||reads(main.first))&&!(solves&&constant(main.sides[index])));
  const failing=chain.filter(index=>compare(main.sides[index],answer)===false);
  if(!substitution&&runningEquality(main.sides,failing,options))state.notation=wrongCalculation(main.sides[failing[0]],answer,options).note;
  else chain.forEach(index=>judge(main.sides[index],index<from));

  const variable=isEquality?equationVariable(mainText):null,equation=variable&&polynomialEquation(mainText,variable);
  if(equation){judgeEquations(equation,variable,mainText,others,state);return state.verdict()}
  if(isEquality&&["x","y"].every(letter=>unknownsIn(mainText).includes(letter))&&sameCurve(mainText,mainText)){judgeCurves(mainText,others,state);return state.verdict()}
  if(CONDITION.test(main.text)){judgeConditions(main,others,state,linked);return state.verdict()}

  // Uma igualdade que não é polinomial («2ˣ=2³», «tg(45°)=h/20») compara-se pelo primeiro membro.
  const openEquality=isEquality&&unknownsIn(mainText).length>0;
  others((row,before)=>{
    if(solves&&/^\p{L}$/u.test(compact(row.first))&&unknownsIn(answer).includes(compact(row.first)))return;
    const last=row.sides.at(-1),rival=finalAnswer?isFinal(last):shape(last)===shape(answer);
    if(row.sides.length<2){
      // Outra resposta solta, sem nome: não se sabe qual delas vale.
      if(rival&&!substitution&&compare(last,answer)===false)state.competing=true;
    }else if(openEquality&&compact(row.first)===compact(main.sides[from])){
      if(!before)return;
      const same=sameValue(last,answer,options);
      if(same===false)state.conflict=true;else if(same===null)state.skip(row.text);
    }else if(!openEquality&&!["value","other"].includes(row.kind)&&(from===0?free||row.kind==="own":row.label===main.label||(!free&&row.kind==="own"&&main.kind==="own"))){
      if(rival&&(before||!substitution)&&compare(last,answer)===false)state.conflict=true;
      else row.sides.slice(1).forEach(member=>judge(member,before));
    }else if(before)state.aside(row.text);
  });
  return state.verdict();
}

const RANK={correct:4,slip:3,notation:3,incomplete:3,concept:2,review:2,conflict:1};
// `accepts(texto)`: a regra atual da etapa, aplicada a uma só afirmação. `isName(texto)`: é o nome
// da grandeza pedida. `others`: grandezas das outras etapas da mesma pergunta, {name,value} e
// `formula` quando a etapa pede a expressão e não o valor. `clean(texto)`: tira a unidade opcional.
// Devolve null quando falta o que se pede; senão {verdict, unread}, com verdict "correct", "slip"
// (um ponto por cada um dos `errors`), "concept" (uma regra mal aplicada: metade, no máximo),
// "incomplete" (falta a passagem final, ou mais), "notation" (com `note`), "conflict" ou "review", e
// `unread` o número de passos que não se conseguiram ler.
// `start`: a equação da etapa anterior, tal como o aluno a escreveu; `repeats(texto)`: já é a
// resposta de outra etapa.
export function developmentOutcome(spec,value,{accepts,isName=()=>false,others=[],clean=text=>text,start=null,repeats=()=>false}){
  const expression=spec.type==="expression",rounded=Number(spec.tolerance)>0||!!spec.rounding;
  const quantities=others.map(({name,...other})=>({key:nameKey(name),...other}));
  // «x=7π/6, x=11π/6»: várias soluções separadas por vírgulas são a mesma resposta que com «ou».
  const several=expression&&rootsIn(splitStatements(spec.expected,accepts).at(-1)||"")?.roots.length>1;
  const keep=row=>expression&&(accepts(row)||(several&&/^\s*(\p{L})\s*=[^=]*(?:(?:,|;|\se\s)\s*\1\s*=[^=]*)+$/u.test(row)));
  const read=text=>{
    const linked=!/[\n∧∨⇒→,]|=>|->|(?<!\p{L})(?:ou|e|logo|ent[ãa]o)(?!\p{L})/iu.test(text.replace(/<[=-]+>/g,"⇔"));
    // «√13≈3,6»: a aproximação está a mais. Numa etapa arredondada, «≈» é a própria resposta.
    const statements=splitStatements(text,keep).map(row=>clean(rounded?row.replace(/≈/g,"="):row.replace(/(?<=\S)\s*≈.*$/u,"")));
    if(!statements.length||statements.length>20||statements.some(row=>sidesOf(row).length>12))return null;
    return expression?expressionOutcome(spec,statements,{accepts,others:quantities,linked,start,repeats}):numericOutcome(spec,statements,{accepts,isName,others:quantities,start,repeats});
  };
  const result=read(value);
  if((result?.verdict==="correct"&&!result.unread)||!/\d\.\d/.test(value))return result;
  // «3.2²−2=10»: entre algarismos, o ponto tanto pode ser decimal como sinal de vezes. Fica a
  // leitura em que tudo se consegue ler; se empatarem, a mais favorável ao aluno.
  const product=read(String(value).replace(/(\d)\.(?=\d)/g,"$1·"));
  // «2.5» não é «2×5» por acabar: só se dá pontos à leitura que se vê.
  if(product?.verdict==="incomplete")return result;
  if(!result||!product)return result||product;
  return product.unread<result.unread||(product.unread===result.unread&&RANK[product.verdict]>RANK[result.verdict])?product:result;
}
