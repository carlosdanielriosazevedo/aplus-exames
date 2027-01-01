"use client";
import {useRef,useState} from "react";
import {flushSync} from "react-dom";
import ScienceText from "./ScienceText";
import {insertMathText} from "../lib/mathInput";

function rowFor(value,stepId){
  const raw=value?.steps?.[stepId];
  if(raw&&typeof raw==="object")return {work:raw.work||"",result:raw.result??raw.value??"",unit:raw.unit||""};
  return {work:"",result:raw??"",unit:""};
}

// Símbolos que o teclado do telemóvel esconde. O teclado numérico do resultado não tem «×10^» nem «−».
const SYMBOLS=[["×10^","Potência de dez"],["×","Multiplicar"],["/","Dividir"],["√(","Raiz quadrada"],["²","Quadrado"],["^","Expoente"],["(","Abrir parênteses"],[")","Fechar parênteses"],["−","Menos"],["Δ","Delta"],["λ","Lambda"],["η","Eta"]];
function ScienceWritingBar({field,onInsert}){
  function insert(symbol){
    const input=field.current;if(!input)return;
    const next=insertMathText(input.value,input.selectionStart,input.selectionEnd,symbol);
    // A caixa fica logo com o texto novo: uma letra escrita a seguir não pode cair antes do símbolo.
    flushSync(()=>onInsert(next.value));
    input.focus();input.setSelectionRange(next.cursor,next.cursor);
  }
  return <div className="mathWritingBar fqaWritingBar" role="group" aria-label="Símbolos">{SYMBOLS.map(([symbol,label])=><button type="button" key={label} aria-label={label} title={label} onMouseDown={event=>event.preventDefault()} onClick={()=>insert(symbol)}>{symbol==="×10^"?<>×10<sup>n</sup></>:symbol}</button>)}</div>;
}

export function PhysicsChemistryStepwiseEditor({item,value,onChange,disabled=false}){
  const [active,setActive]=useState(null);
  const field=useRef(null);
  function update(stepId,patch){
    const current=rowFor(value,stepId);
    onChange({
      ...(value&&typeof value==="object"?value:{}),
      steps:{...(value?.steps||{}),[stepId]:{...current,...patch}}
    });
  }
  const focus=(stepId,part)=>event=>{field.current=event.target;setActive({stepId,part})};
  return <div className="fqaStepwise">
    <div className="notice fqaConstructedIntro"><div><b>Resposta construída por etapas</b><span>Mostra as contas: no exame, o resultado sozinho não dá pontos. Escreve como no papel: 5,4/27 = 0,2 ou 6,02x10^23.</span></div><strong>{item.steps.length+" etapas"}</strong></div>
    {item.steps.map((step,index)=>{
      const row=rowFor(value,step.id);
      return <section className="fqaStep" key={step.id}>
        <header className="fqaStepHead"><span>{String(index+1).padStart(2,"0")}</span><div><b><ScienceText text={step.label}/></b><small>{step.type==="numeric"?"Escreve a relação e a conta; depois, o resultado.":"Explicita a relação ou expressão usada."}</small></div></header>
        <label>Relação / processo
          <textarea rows={2} maxLength={2000} disabled={disabled} value={row.work} onFocus={focus(step.id,"work")} onChange={event=>update(step.id,{work:event.target.value})} placeholder={step.type==="numeric"?"Ex.: v = fλ = …":"Ex.: Kc = [B]²/[A]"} autoComplete="off" autoCapitalize="off" spellCheck={false}/>
        </label>
        {step.type==="numeric"&&<div className="fqaStepResultRow">
          <label>Resultado
            <input maxLength={200} disabled={disabled} value={row.result} onFocus={focus(step.id,"result")} onChange={event=>update(step.id,{result:event.target.value})} placeholder="Valor numérico" inputMode="decimal" autoComplete="off"/>
          </label>
          {step.unit&&<label>Unidade
            <input maxLength={60} disabled={disabled} value={row.unit} onFocus={()=>setActive(null)} onChange={event=>update(step.id,{unit:event.target.value})} placeholder="Unidade" autoComplete="off" autoCapitalize="off" spellCheck={false}/>
          </label>}
        </div>}
        {!disabled&&active?.stepId===step.id&&<ScienceWritingBar field={field} onInsert={text=>update(step.id,{[active.part]:text})}/>}
      </section>;
    })}
  </div>;
}

const STATUS={
  correct:"Certa",
  "follow-through":"Certa com o valor anterior",
  "numeric-error":"Erro de cálculo",
  "data-error":"Dado mal copiado",
  "unit-error":"Unidade em falta ou errada",
  "conversion-error":"Unidades por converter",
  "presentation-error":"Forma de apresentação não pedida",
  "analytical-error":"Relação certa, mal transformada",
  "physically-invalid":"Valor sem significado físico",
  "wrong-relation":"Expressão errada",
  "process-missing":"Falta o processo",
  "calculation-missing":"Falta a conta",
  "result-missing":"Falta o resultado",
  "dependency-missing":"Falta uma etapa anterior",
  "alternative-method-review":"Processo alternativo · não verificado",
  "contradiction-review":"Processo negado ou não demonstrado · por rever"
};
const points=value=>value===1?"1 ponto":value+" pontos";

export function PhysicsChemistryStepwiseReview({item,result}){
  const known=Number.isFinite(result?.provisionalPoints)?result.provisionalPoints:null,confirmed=Number.isFinite(result?.confirmedPoints)?result.confirmedPoints:null;
  const steps=item.steps.map((step,index)=>({step,index,row:(result.steps||[]).find(row=>row.id===step.id)||{status:"unanswered",points:0,maxPoints:step.points}}));
  const pending=steps.filter(({row})=>row.points===null).reduce((sum,{step})=>sum+step.points,0);
  const rule=result.type2Count>1?"Mais do que um erro de tipo 2: 4 pontos ao todo.":result.type2Count===1?"Um erro de tipo 2: 2 pontos.":"Só erros de tipo 1: 1 ponto ao todo, por mais que sejam.";
  return <div className="fqaConstructedReview">
    <div className="notice">
      <b>{known!==null?`Indicação provisória · ${known}/${result.maxPoints} pontos`:`Avaliação automática incompleta${confirmed!==null?` · ${confirmed}/${result.maxPoints} pontos confirmados`:""}`}</b>
      <span>{known===null&&pending>0?`Faltam ${points(pending)} por confirmar. `:""}<ScienceText text={result.note}/></span>
    </div>
    {known!==result.maxPoints&&<b>O que faltou para teres a pontuação completa</b>}
    {steps.map(({step,index,row})=>{
      const whole=["correct","follow-through"].includes(row.status);
      return <article className={"fqaStepReview "+(whole?"ok":"review")} key={step.id}>
        <div><b>{"Etapa "+(index+1)+" · "+(STATUS[row.status]||"Sem resposta")}</b><span className="fqaStepTags">{row.errorType&&<small>{"Erro tipo "+row.errorType}</small>}<small>{row.points===null?"por confirmar":`${row.points}/${step.points}`}</small></span></div>
        {row.note&&<p><ScienceText text={row.note}/></p>}
        <p className="fqaStepAnswer"><ScienceText text={step.label}/>: <b><ScienceText text={step.expected}/></b></p>
      </article>;
    })}
    {result.penalty>0&&<div className="fqaErrorSummary">
      <b>{"Desconto por erros: −"+points(result.penalty)}</b>
      <span>{rule}</span>
    </div>}
    <p className="muted">A app só avalia automaticamente os processos que consegue reconhecer com segurança. Se uma etapa não foi verificada, compara-a com a resolução apresentada; não existe uma revisão humana pendente.</p>
  </div>;
}
