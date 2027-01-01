"use client";
import {useId,useState} from "react";
import {LANGUAGE_ERRORS,LANGUAGE_SCALES,LENGTH_RULES,LINKING_LEVELS,TOPIC_LEVELS,TYPE_B_ALONE,errorChoices,examLengthRule,gridEntry,gridOutcome,portugueseExamGrid} from "../lib/portugueseExamGrid";
import {portugueseWordCount} from "../lib/portugueseWordLimit";

const plural=(value,one,many)=>`${value} ${value===1?one:many}`;
const points=value=>plural(value,"ponto","pontos");

// O aluno corrige a sua resposta aberta com a grelha da prova 639 (docs/PORTUGUESE_639_GRADING.md). As
// escolhas são dele: a app diz a que nível do exame correspondem e o que falta para subir, sem nota.
export default function PortugueseExamGrid({item,response,assessment,onAssess}){
  const grid=portugueseExamGrid(item),outcome=gridOutcome(item,assessment),id=useId();
  const [counts,setCounts]=useState({});
  const choose=(check,choice)=>onAssess(check,gridEntry(item,check,choice));
  const errors={...outcome.assessment["correcao-linguistica"]?.value,...counts};
  // A contagem só fica feita com os dois números.
  function count(check,type,value){
    const next={...errors,[type]:value};
    setCounts(next);
    if(Number.isInteger(next.a)&&Number.isInteger(next.b))choose(check,next);
  }
  return <section className="examGrid" aria-label="Autoavaliação por critérios">
    <p className="examGridIntro">Lê a resposta de referência e escolhe, em cada ponto, o que a tua resposta mostra. Em dúvida entre dois níveis, escolhe o mais alto: é a regra do exame. A app não dá nota às respostas abertas.</p>
    {grid.kind==="texto"&&<TextLength item={item} response={response}/>}
    {grid.parameters.map((parameter,index)=>{
      const row=outcome.parameters[index];
      return <div className="examGridPart" key={parameter.id}>
        <div className="examGridPartHead"><b>{parameter.label}</b><small>vale {points(parameter.points)} no exame</small></div>
        {parameter.kind==="topics"&&<p className="examGridHint">Outras formas de dizer o mesmo também contam. Escolhe «Com falhas» se a ideia está incompleta, pouco precisa ou só enunciada{grid.needsEvidence?", ou se lhe falta o apoio do texto que o enunciado pede":""}.</p>}
        {parameter.checks.map(check=>{
          const chosen=outcome.assessment[check.id],label=`${id}-${check.id}`;
          if(check.kind==="errors")return LANGUAGE_ERRORS.map(type=><div className="examGridCheck" key={type.id}>
            <p id={`${label}-${type.id}`}><b>{type.label}</b>{type.text}</p>
            <small>Exemplos: {type.example}</small>
            <div className="examGridCounts" role="group" aria-labelledby={`${label}-${type.id}`}>{errorChoices(parameter.points,type.id).map((value,position,all)=><button type="button" key={value} aria-pressed={errors[type.id]===value} onClick={()=>count(check,type.id,value)}>{position===all.length-1?`${value} ou mais`:value}</button>)}</div>
          </div>);
          if(check.kind==="level")return <div className="examGridLevels" role="group" aria-label={check.label} key={check.id}>
            {parameter.levels.map((level,position)=>{const number=parameter.levels.length-position;return <button type="button" key={number} aria-pressed={chosen?.value.level===number} onClick={()=>choose(check,{level:number})}><b>Nível {number}</b><span>{level.text}</span></button>})}
            <button type="button" aria-pressed={chosen?.value.level===0} onClick={()=>choose(check,{level:0})}><b>Nenhum destes</b><span>{parameter.none}</span></button>
          </div>;
          return <div className="examGridCheck" key={check.id}>
            <p id={label}><b>{check.title}</b>{check.label}</p>
            <div className="examGridChoices" role="group" aria-labelledby={label}>{(check.kind==="topic"?TOPIC_LEVELS:LINKING_LEVELS).map(level=><button type="button" key={level.id} className={`is-${level.id}`} aria-pressed={chosen?.status===level.id} onClick={()=>choose(check,{status:level.id})}>{level.label}</button>)}</div>
          </div>;
        })}
        {row.done&&<div className={`examGridOutcome is-${row.status}`} aria-live="polite"><b>{outcomeText(row)}</b>{row.next.length>0&&<ul>{row.next.map(text=><li key={text}>{text}</li>)}</ul>}</div>}
      </div>;
    })}
    {outcome.zero&&<p className="examGridZero">{outcome.zero}</p>}
    <ExamTable grid={grid} outcome={outcome}/>
    <p className="examGridProgress" aria-live="polite">{outcome.assessed}/{outcome.total} critérios avaliados{outcome.complete?" · autoavaliação concluída":""}</p>
  </section>;
}

function outcomeText(row){
  if(row.levels)return row.level?`No exame: nível ${row.level} de ${row.levels}`:"No exame: abaixo do nível 1, vale zero";
  if(row.status==="met")return "No exame, com estes erros não perdias pontos aqui";
  return row.status==="partial"?"No exame, com estes erros perdias parte dos pontos":"No exame, com tantos erros este critério vale zero";
}

// A extensão é um facto, não uma avaliação: a app conta as palavras e diz o que o exame desconta.
function TextLength({item,response}){
  const words=portugueseWordCount(response),{off,deduction,zero}=examLengthRule(item,words),{min,max}=item.wordLimit;
  return <p className={"examGridLength"+(off?" is-off":"")}><b>Extensão: {plural(words,"palavra","palavras")}</b><span>{zero
    ?`No exame, um texto com menos de ${LENGTH_RULES.zeroBelow} palavras vale zero.`
    :off?`São ${plural(off,"palavra","palavras")} a ${words<min?"menos":"mais"} do que o pedido (${min} a ${max}). No exame, descontam ${points(deduction)}.`
      :`Dentro do pedido (${min} a ${max}): no exame, não desconta.`}</span></p>;
}

// Quanto vale cada nível no exame. É só informação: marca a linha das escolhas do aluno, sem as somar.
function ExamTable({grid,outcome}){
  return <details className="focusDisclosure examGridTable"><summary>Quanto vale no exame</summary>
    {grid.parameters.map((parameter,index)=>{
      const row=outcome.parameters[index],here=value=>row.done&&row.points===value?{className:"is-here"}:{},mark=value=>row.done&&row.points===value?<em> (as tuas escolhas)</em>:null;
      return <div key={parameter.id}><b>{parameter.label} · {points(parameter.points)}</b>
        {parameter.kind==="errors"&&<span>Soma os erros do tipo A ao dobro dos erros do tipo B:</span>}
        <ul>{(parameter.kind==="errors"?scaleRows(parameter.points):parameter.levels).map(level=><li key={level.points} {...here(level.points)}><b>{points(level.points)}:</b> {level.text}{mark(level.points)}</li>)}</ul>
      </div>;
    })}
    <small>{grid.kind==="texto"
      ?`O mesmo erro na mesma palavra conta uma vez. Fora do género ou do tema, o texto vale zero. Cada palavra a mais ou a menos do que o pedido desconta 1 ponto, até ${LENGTH_RULES.maxDeduction}.`
      :`O mesmo erro na mesma palavra conta uma vez.${grid.kind==="resposta"?" Sem conteúdo, a correção linguística também vale zero.":""} No exame, estas respostas não têm limite de palavras.`}</small>
  </details>;
}
function scaleRows(max){
  return LANGUAGE_SCALES[max].map(([limit,value],index,rows)=>{
    const from=index?rows[index-1][0]+1:0;
    return {points:value,text:index?(from===limit?String(limit):`${from} a ${limit}`)+".":`até ${limit}.`};
  }).concat({points:0,text:`mais de ${LANGUAGE_SCALES[max].at(-1)[0]}${TYPE_B_ALONE[max]?`, ou ${plural(TYPE_B_ALONE[max],"erro","erros")} do tipo B com algum do tipo A`:""}.`});
}
