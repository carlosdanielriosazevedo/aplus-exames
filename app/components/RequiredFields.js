"use client";
import {useState} from "react";
import {revealRequiredField} from "../lib/requiredFields";

// Campos em falta no onboarding (testador, 2026-12-31): um botão desativado não diz
// porquê. O botão fica sempre ativo; ao carregar, a página sobe até ao primeiro campo
// em falta, foca-o e destaca a mensagem junto dele. Junto ao botão, uma frase diz o que falta.
// `missing`: lista [{key,label}] pela ordem do ecrã. Em cada campo: data-required-field no
// bloco e data-required-focus no elemento que recebe o foco.
export function useRequiredFields(missing){
  // null: ainda não tentou; "all": todos os campos; lista: só os que essa ação pede.
  const [attempted,setAttempted]=useState(null);
  const flagged=key=>(attempted==="all"||!!attempted?.includes(key))&&missing.some(row=>row.key===key);
  function guard(action,only=null){
    return ()=>{
      const pending=only?missing.filter(row=>only.includes(row.key)):missing;
      if(pending.length){
        setAttempted(only||"all");
        // Dentro do toque: no iPhone, o teclado só abre com foco pedido pelo próprio gesto.
        revealRequiredField(pending[0].key);
        return;
      }
      action();
    };
  }
  return {
    guard,missing,flagged,
    attempted:missing.some(row=>flagged(row.key)),
    reset:()=>setAttempted(null),
    isMissing:key=>missing.some(row=>row.key===key)
  };
}

export const RequiredMark=()=><span className="requiredMark"> (obrigatório)</span>;

// `quiet`: a mensagem só aparece depois de o aluno tentar continuar.
export function RequiredMessage({fields,name,quiet=false,children}){
  if(!fields.isMissing(name)||(quiet&&!fields.flagged(name)))return null;
  return <p id={`required-${name}`} className={`requiredMessage ${fields.flagged(name)?"attention":""}`}>{children}</p>;
}

export function MissingSummary({fields}){
  if(!fields.missing.length)return null;
  return <p id="required-summary" role="status" className={`missingSummary ${fields.attempted?"attention":""}`}>Falta: {fields.missing.map(row=>row.label).join(", ")}.</p>;
}
