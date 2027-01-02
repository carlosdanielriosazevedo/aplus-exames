// Arredondamentos pedidos no enunciado.
//
// Critérios gerais da prova 635 (IAVE, 2026), por palavras nossas:
// - um resultado final com outro número de casas decimais, ou mal arredondado, tira 1 ponto à etapa desse resultado
//   (situação 15). «P(5)=1402,55», quando se pede às unidades, não é uma etapa por fazer;
// - uma conta intermédia com menos casas decimais do que as pedidas, ou mal arredondada, tira 1 ponto ao total
//   (situação 11). Mais casas do que as pedidas não estragam nada;
// - arredondar cedo de mais, e por isso chegar a outro resultado, deixa essa etapa e as que dependem dela em metade
//   (situação 14);
// - um resultado que não está na forma pedida («1,11 rad», quando se pede em graus) tira 1 ponto (situação 12).
// «=» em vez de «≈» não desconta (situação 18).
import {MATH_ROUNDING} from "../data/mathRounding.js";

const hasText=value=>typeof value==="string"&&value.trim().length>0;
const PLACES=["às unidades","às décimas","às centésimas","às milésimas"];
const SLIPS=["occasional_calculation_error","copied_number_or_sign_error","wrong_final_rounding"];
// Os números de um texto, com as casas decimais de cada um. Os de dentro de uma conta não contam.
function numbersIn(text){
  return [...String(text).matchAll(/(?<![\p{L}\d.,^√×*/])[-−]?\d+(?:[.,]\d+)?(?![\d.,]*\d|\s*[-−+*×·/^²³!(√]|\s*π)/gu)].map(({0:shown,index})=>{
    const before=String(text).slice(0,index).trimEnd().at(-1)||"";
    return /[-−+*×·/^√]/u.test(before)||(/^[-−]/u.test(shown)&&/[\d)\p{L}]/u.test(before))?null:{shown,named:before==="=",value:Number(shown.replace(/[−-]/u,"-").replace(",",".")),decimals:(shown.split(/[.,]/)[1]||"").length};
  }).filter(Boolean);
}
const unitOf=({decimals})=>10**-decimals;
const roundsTo=(exact,number)=>Math.abs(exact-number.value)<=0.5*unitOf(number)+1e-9;
// «1402», «1402,6» e «1402,55» são maneiras de arredondar 1402,5517…, certas ou erradas. «1400» só é, se antes estiver
// lá o valor com mais algarismos: sozinho, pode ser outro número.
const comesFrom=(exact,number)=>Math.abs(exact-number.value)<unitOf(number)-1e-9;
function roundedFurther(exact,number){
  const zeros=number.decimals?0:String(Math.abs(number.value)).match(/0*$/u)[0].length;
  return zeros>0&&Math.abs(exact-number.value)<=0.5*10**zeros;
}
// O último número do texto que vem de um destes valores: {number, right}. O primeiro é o certo; os outros são as contas
// do aluno, já feitas, que também servem de valor por arredondar («0,25−0,0345=0,2155≈0,216»).
function lastRounding(texts,exacts,decimals){
  const numbers=texts.flatMap(numbersIn),near=numbers.filter(number=>exacts.some(exact=>comesFrom(exact,number))),precise=near.some(number=>roundsTo(exacts[0],number)&&!Number.isInteger(number.value));
  const number=numbers.filter(found=>near.includes(found)||(precise&&roundedFurther(exacts[0],found))).at(-1);
  return number?{number,right:number.decimals===decimals&&exacts.some(exact=>roundsTo(exact,number))}:null;
}
// «1402,55», sem mais nada: é só o resultado final, com outro arredondamento.
export function isOtherRounding(question,id,text){
  const plan=MATH_ROUNDING[question?.id]?.final,exact=plan?.values[id];
  return exact!==undefined&&numbersIn(text).length===1&&!!lastRounding([text],[exact],plan.decimals);
}

// `linesOf(etapa)`: onde se procura o que o aluno escreveu nessa etapa. `hasBox(etapa)`: escreveu-a numa caixa só
// dela, que já foi corrigida com o nome e a unidade? `valueOf(conta)`: quanto dá, ou null.
// `charge(etapa, linha, razão, nota)`: a etapa com o desconto; sem razão, a etapa certa.
export function withRounding(question,rows,{linesOf,hasBox,valueOf,charge}){
  const plan=MATH_ROUNDING[question.id];
  if(!plan)return rows;
  const results=[...rows],at=id=>results.findIndex(row=>row.stepId===id),shownIn=row=>[row.inView,row.answer].filter(hasText),set=(id,...rest)=>{results[at(id)]=charge(id,...rest)};
  // «Margem: 1,96×0,0177 ≈ 0,0347»: a conta, sem o nome.
  const calculated=texts=>texts.flatMap(text=>text.split(/[=≈]/u)).map(side=>side.replace(/^[^:\d]*:/u,"")).filter(side=>/\d\s*[-−+*×·/]\s*[\d(√]/u.test(side)).map(valueOf).filter(value=>value!==null);
  // O valor por arredondar, na mesma linha do resultado: «1000×1,07⁵=1402,55≈1400».
  for(const [id,exact] of Object.entries(plan.before||{})){
    const row=results[at(id)],number=row.points||hasBox(id)||row.reason==="conflicting_results"?null:linesOf(id).flatMap(numbersIn).find(number=>number.decimals>0&&comesFrom(exact,number));
    // «1000×1,07⁵≈1402»: o engano é no arredondamento final, que se desconta mais abaixo.
    const final=row.points&&SLIPS.includes(row.reason)?shownIn(row).slice(-1).flatMap(numbersIn).at(-1):null;
    if(final&&final.decimals<=plan.final.decimals&&comesFrom(exact,final))set(id,row,null);
    if(number)set(id,{...row,answer:number.shown},roundsTo(exact,number)?null:"intermediate_rounding",`«${number.shown}» está mal arredondado.`);
  }
  // O resultado final. Um intervalo tem dois extremos, mas é um resultado só: desconta-se uma vez.
  let charged=false;
  const note=number=>number.decimals===plan.final.decimals?`O caminho está certo, mas «${number.shown}» está mal arredondado.`:`O caminho está certo, mas «${number.shown}» não está arredondado ${PLACES[plan.final.decimals]}, como se pede.`;
  for(const [id,exact] of Object.entries(plan.final.values)){
    const row=results[at(id)],kept=row.points>0,unit=plan.otherUnit?.[id];
    if(kept?row.reason&&!SLIPS.includes(row.reason)&&!row.followedOwnError:["wrong_quantity","conflicting_results"].includes(row.reason))continue;
    // Conta a última vez que o aluno escreve o resultado: «0,25−0,0347=0,2153» e, no fim, «]0,215; 0,285[».
    const source=plan.final.from&&kept?results[at(plan.final.from.step)]:null,carried=source?.points?shownIn(source).slice(-1).flatMap(numbersIn).slice(-1).map(({value})=>plan.final.from[id](value)):[];
    const texts=linesOf(id),found=lastRounding(texts,[exact,...carried,...(kept?calculated(shownIn(row)):[])],plan.final.decimals);
    // «48,19°», a partir de um engano anterior: as casas decimais também são as pedidas.
    const other=!found&&kept?shownIn(row).slice(-1).flatMap(numbersIn).at(-1):null,number=found?.number||other;
    if(!number){
      // «θ=cos⁻¹(4/9)=1,11 rad».
      const line=kept||!unit?null:texts.findLast(text=>unit.says.test(text)&&!unit.not.test(text)&&numbersIn(text).some(number=>number.decimals&&comesFrom(unit.value,number)));
      if(line)set(id,{...row,answer:line},"wrong_final_form",`O valor está certo, mas pede-se ${unit.asks}.`);
      continue;
    }
    // «cosθ=4/9=63,6°»: o ângulo está certo e a igualdade não (situação 18).
    const joined=kept||!number.named?null:plan.joined?.[id];
    if(joined){
      const from=results[at(joined.step)];
      if(from.points<from.maxPoints&&shownIn(from).some(text=>text.includes(number.shown)))set(joined.step,from,null);
      set(id,{...row,answer:`${joined.typed}=${number.shown}°`,misnamed:joined,misrounded:number.shown},found.right?"formal_notation_error":"wrong_final_rounding",note(number));
      continue;
    }
    if(found?found.right:other.decimals===plan.final.decimals){
      // «1000×1,07⁵=1402,55. A população é cerca de 1403.»
      if(!kept&&!number.named&&!hasBox(id))set(id,{...row,answer:number.shown},null);
      continue;
    }
    set(id,{...row,answer:kept?row.answer:number.shown,misrounded:number.shown},charged?null:"wrong_final_rounding",note(number));
    charged=true;
  }
  // «1,07⁵=1,4», e por isso 1400.
  const early=Object.entries(plan.early||{}).filter(([id,values])=>linesOf(id).flatMap(numbersIn).some(number=>values.some(value=>roundsTo(value,number)&&number.decimals<=plan.final.decimals&&Math.abs(value-number.value)<1e-9)));
  const last=Object.keys(plan.final.values).at(-1);
  if(early.some(([id])=>id===last)&&!charged&&(results[at(last)].followedOwnError||!results[at(last)].points||SLIPS.includes(results[at(last)].reason)))for(const [id] of early)set(id,results[at(id)],"approximate_used_instead_of_exact","Arredondaste cedo de mais, e isso mudou o resultado.");
  // As contas intermédias: 1 ponto ao total, uma vez.
  for(const [id,exact] of Object.entries(plan.between?.values||{})){
    const row=results[at(id)],{decimals}=plan.between;
    if(row.reason&&(row.points||row.status!=="needs_review"))continue;
    if(results.some(({reason})=>reason==="intermediate_rounding"))break;
    const values=[...exact,...(row.points?calculated(shownIn(row)):[])],near=(row.points?shownIn(row).slice(-1):linesOf(id)).flatMap(numbersIn).filter(number=>values.some(value=>comesFrom(value,number))),number=near.at(-1);
    if(!number||(!row.points&&!exact.some(value=>roundsTo(value,number))))continue;
    if(near.some(shown=>values.some(value=>Math.abs(value-shown.value)<1e-9||(roundsTo(value,shown)&&shown.decimals>=decimals))))continue;
    set(id,{...row,answer:row.points?row.answer:number.shown},"intermediate_rounding",`O resultado está certo, mas «${number.shown}» ${number.decimals<decimals?`não tem as ${decimals} casas decimais que se pedem nos cálculos intermédios`:"está mal arredondado"}.`);
  }
  return results;
}
