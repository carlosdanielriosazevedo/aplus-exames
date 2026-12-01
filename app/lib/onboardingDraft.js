// Rascunho do passo de configuração em curso (escolhas ainda não confirmadas com
// «Continuar»). Fica no sessionStorage do separador: sobrevive a recarregar a
// página, mas não a fechar o separador, e nunca sai do dispositivo.
import {useEffect,useState} from "react";

const PREFIX="approva-onboarding-draft:";

function read(key){
  try{
    const raw=globalThis.sessionStorage?.getItem(PREFIX+key);
    return raw===null||raw===undefined?undefined:JSON.parse(raw);
  }catch{return undefined}
}

// `key` nulo desliga a persistência (ex.: o mesmo ecrã aberto fora da configuração).
export function useOnboardingDraft(key,initial,{accept=()=>true}={}){
  const [value,setValue]=useState(()=>{
    const fallback=typeof initial==="function"?initial():initial;
    if(!key)return fallback;
    const saved=read(key);
    return saved!==undefined&&accept(saved)?saved:fallback;
  });
  useEffect(()=>{
    if(!key)return;
    try{globalThis.sessionStorage?.setItem(PREFIX+key,JSON.stringify(value))}catch{}
  },[key,value]);
  return [value,setValue];
}

export function clearOnboardingDraft(key){
  if(!key)return;
  try{globalThis.sessionStorage?.removeItem(PREFIX+key)}catch{}
}
