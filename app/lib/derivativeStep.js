// Uma derivada ou uma primitiva errada, mas que mostra trabalho.
//
// Critérios da prova 635 (IAVE/EduQA, 2024 e 2026), por palavras nossas:
// - critérios específicos das etapas «determinar a derivada»: se se vê que o aluno quis derivar, a
//   etapa vale pelo menos 1 dos 3 pontos;
// - situação 9: um erro que mostra que não se sabe uma regra deixa a etapa em metade, no máximo.
// Aqui: uma só parcela errada dá metade; outra derivada errada dá um terço. Para as primitivas, os
// critérios não têm esse mínimo: só conta a primeira regra.
// As funções estão em app/data/mathStepChains.js (`derives` e `integrates`).
import {lettersIn,nearValue,readerOf} from "./mathReadings.js";
import {coefficients} from "./stepValues.js";
import {compact,piecesOf,sidesOf,splitStatements} from "./mathWriting.js";

const POINTS=[0.7,1.3,2.1,3.4],STEP=1e-5;
// «x²/2+C»: a constante de integração não muda a derivada.
const CONSTANT=/\s*[+]\s*[ck]\s*$|^\s*[ck]\s*[+]/iu;
// O valor da expressão em cada ponto, ou null se não se lê.
function valuesAt(text,variable,points=POINTS){
  const read=readerOf(String(text).replace(CONSTANT,""),{letters:[variable,"e"],strict:true});
  const values=points.map(x=>{const [found]=read({[variable]:[x,0]});return found&&Math.abs(found[1])<1e-12?found[0]:null});
  return values.includes(null)?null:values;
}
const same=(a,b,margin=0)=>a.every((value,index)=>Math.abs(value-b[index])<=margin||nearValue([value,0],[b[index],0]));
const constant=values=>values.every(value=>nearValue([value,0],[values[0],0]));
const slopes=(text,variable)=>{
  const [after,before]=[STEP,-STEP].map(step=>valuesAt(text,variable,POINTS.map(x=>x+step)));
  return after&&before?after.map((value,index)=>(value-before[index])/(2*STEP)):null;
};
// Parcelas que só estão num dos lados: {missing, extra}, ou null se não se leem.
function differentTerms(typed,wanted,variable){
  const terms=text=>piecesOf(compact(text).replace(/\*?\s*[+]c$/u,""),/[+-]/).map(piece=>({piece,values:valuesAt(piece,variable)}));
  const [mine,theirs]=[terms(typed),terms(wanted)];
  if([...mine,...theirs].some(term=>!term.values))return null;
  const left=[...theirs],extra=mine.filter(term=>{const index=left.findIndex(other=>same(term.values,other.values));if(index<0)return true;left.splice(index,1);return false});
  return {missing:left,extra,right:mine.length-extra.length};
}

// Sem o nome («6x»), só conta o que pode ter vindo de derivar: um polinómio de grau mais baixo, ou uma
// expressão com a exponencial ou o logaritmo da função.
function looksDerived(typed,source,variable){
  const [p,q]=[typed,source].map(text=>coefficients(text,variable));
  if(q)return !!p&&p.length<q.length;
  return /e\^/.test(source)?/e/.test(typed):/ln/.test(source)?/ln|\//.test(typed):true;
}
// `text`: o que o aluno escreveu. `forms`: as respostas certas. `named`: escreveu o nome («f′(x)=»)?
// Devolve null, {share:"half", term}, {share:"third"} ou, com uma constante a mais, {share:"almost"}.
export function derivativeAttempt({derives,integrates},{text,forms,named}){
  const source=derives||integrates,[variable]=lettersIn(source).filter(letter=>letter!=="e");
  const typed=sidesOf(splitStatements(text).at(-1)||"").findLast(side=>side&&!/['′]\s*\(/u.test(side))||"",values=valuesAt(typed,variable),expected=valuesAt(forms[0],variable),original=valuesAt(source,variable);
  // Um número solto («10», «−4») pode ser a resposta de outra etapa.
  const [chosen,wanted]=[typed,forms[0]].map(text=>CONSTANT.test(text));
  if(integrates&&values&&expected&&same(values,expected)&&chosen!==wanted)return wanted?{share:"half",term:"+C",lacks:true}:{share:"almost"};
  if(!values||!expected||!original||same(values,expected)||(constant(values)&&!constant(expected)&&!named))return null;
  const tries=forms.map(form=>differentTerms(typed,form,variable)).filter(Boolean);
  const close=tries.find(({missing,extra,right})=>right>0&&missing.length<=1&&extra.length<=1);
  if(close)return {share:"half",term:(close.extra[0]||close.missing[0]).piece.replace(/-/g,"−").replace(/\^\(?2\)?/g,"²").replace(/\^\(?3\)?/g,"³").replace(/\*/g,"×"),lacks:!close.extra.length};
  if(!derives)return null;
  // Copiar a função ou primitivar não mostra que quis derivar.
  const own=slopes(typed,variable);
  if(constant(values.map((value,index)=>value-original[index]))||!own||same(own,original,1e-4)||(!named&&!looksDerived(typed,source,variable)))return null;
  return {share:"third"};
}
