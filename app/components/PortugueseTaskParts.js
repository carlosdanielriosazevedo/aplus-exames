"use client";
import {useId} from "react";
import {gridOutcome,portugueseWritingGenre} from "../lib/portugueseExamGrid";
import {gapPieces,portugueseSelectionAnswered,portugueseSelectionKey,portugueseSelectionText,portugueseSelectionValue,statementNumber,toggleStatement} from "../lib/portugueseSelection";

// Peças das perguntas de Português que o Treino e os exames mostram da mesma maneira.

// A imagem que uma apreciação crítica comenta.
export function TaskFigure({figure}){
  return <figure className="taskFigure"><img src={figure.src} alt={figure.alt} width="960" height="640"/><figcaption>«{figure.title}» · cartoon original da APProva+</figcaption></figure>;
}

// O que o texto do Grupo III tem de ter, como o enunciado do exame diz.
export function WritingRequirements({item}){
  const genre=portugueseWritingGenre(item);
  return genre&&<div className="writingRequirements"><b>O teu texto tem de ter:</b><ul>{genre.requirements.map(text=><li key={text}>{text}</li>)}</ul></div>;
}

// Nos textos longos, cada parágrafo diz o que faz: é assim que se vê a estrutura que o exame pede.
export function ReferenceText({item}){
  const paragraphs=String(item.referenceAnswer||"").split(/\n+/u).filter(Boolean),parts=item.referenceParts?.length===paragraphs.length?item.referenceParts:null;
  return <div className="referenceText">{paragraphs.map((text,index)=><p key={index}>{parts&&<small>{parts[index]}</small>}{text}</p>)}</div>;
}

// Depois de um texto longo no Treino: o que a autoavaliação diz, sem nota.
export function WritingOutcome({item,assessment}){
  const outcome=gridOutcome(item,assessment);
  return <section className="writingOutcome" aria-label="A tua autoavaliação">
    <b>Como te avaliaste, face ao exame</b>
    {outcome.zero&&<p>{outcome.zero}</p>}
    <ul>{outcome.parameters.filter(row=>row.done).map(row=><li key={row.id} className={`is-${row.status}`}><b>{row.label}</b><span>{row.levels?(row.level?`Nível ${row.level} de ${row.levels}`:"Abaixo do nível 1"):{met:"Sem descontos",partial:"Com descontos","not-yet":"Vale zero"}[row.status]}</span>{row.next[0]&&<small>{row.next[0]}</small>}</li>)}</ul>
  </section>;
}

export function SelectionQuestion({item,value,onChange}){
  const id=useId(),current=portugueseSelectionValue(item,value);
  if(item.responseType==="gap-selection")return <div className="selectionQuestion">
    <p className="gapText">{gapPieces(item).map((piece,index)=>piece.gap
      ?<span key={index} className={"gapSlot"+(current[piece.gap.id]===null?"":" is-filled")}>{current[piece.gap.id]===null?`${piece.gap.id})`:piece.gap.options[current[piece.gap.id]]}</span>
      :piece.text)}</p>
    {item.gaps.map(gap=><div key={gap.id} className="ptx-options gapOptions" role="radiogroup" aria-labelledby={`${id}-${gap.id}`}>
      <b id={`${id}-${gap.id}`}>Espaço {gap.id})</b>
      {gap.options.map((option,index)=><button type="button" key={index} role="radio" aria-checked={current[gap.id]===index} className={current[gap.id]===index?"is-selected":""} onClick={()=>onChange({...current,[gap.id]:index})}><span>{index+1}</span>{option}</button>)}
    </div>)}
  </div>;
  const full=current.length===item.pick;
  return <div className="ptx-options selectionQuestion" role="group" aria-label={`Escolhe ${item.pick} afirmações`}>
    {item.statements.map((statement,index)=>{
      const selected=current.includes(index);
      return <button type="button" key={index} role="checkbox" aria-checked={selected} aria-disabled={full&&!selected} className={(selected?"is-selected":"")+(full&&!selected?" is-full":"")} onClick={()=>onChange(toggleStatement(item,current,index))}><span>{statementNumber(index)}</span>{statement}</button>;
    })}
    <small aria-live="polite">{full?`Já tens ${item.pick}. Para trocar, toca primeiro numa das que escolheste.`:`${current.length} de ${item.pick} escolhidas`}</small>
  </div>;
}

export function SelectionReview({item,value,correct}){
  const given=portugueseSelectionText(item,value),key=portugueseSelectionText(item,portugueseSelectionKey(item));
  return <>
    {item.responseType==="gap-selection"
      ?<p className="gapText">{gapPieces(item).map((piece,index)=>piece.gap?<span key={index} className="gapSlot is-filled">{piece.gap.options[piece.gap.answerIndex]}</span>:piece.text)}</p>
      :<ol className="statementReview">{item.statements.map((statement,index)=><li key={index} className={item.answerIndexes.includes(index)?"is-true":""}><span>{statementNumber(index)}</span>{statement}</li>)}</ol>}
    <p><b>A tua resposta:</b> {given||"—"}{given&&!portugueseSelectionAnswered(item,value)?" (incompleta)":""}</p>
    {!correct&&<p><b>Resposta correta:</b> {key}</p>}
  </>;
}
