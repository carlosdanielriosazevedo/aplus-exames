// Relógio dos exames com tempo (decisão do product owner, 2026-12-06): o relógio
// pausa quando o aluno sai e só conta o tempo com o exame aberto, tal como no Exame
// Completo de Matemática A. Antes, FQ A e Português contavam o tempo de relógio desde
// o início: um exame retomado no dia seguinte já tinha o tempo esgotado.
//
// O tempo decorrido fica numa chave própria do dispositivo, porque os formatos dos
// rascunhos de FQ A e de Português estão congelados para recuperação entre versões
// (scripts/release-recovery-compatibility.mjs).
import {useEffect,useState} from "react";

const PREFIX="applus:exam-clock:v1:";

function storage(){
  if(typeof window==="undefined")return null;
  try{return window.localStorage}catch{return null}
}

const finite=value=>Number.isFinite(Number(value))&&value!==null&&value!==""?Number(value):null;

export function loadExamElapsed(clockId,startedAt){
  const store=storage();
  if(!store||!clockId)return null;
  try{
    const stored=JSON.parse(store.getItem(PREFIX+clockId)||"null");
    // O tempo guardado só vale para a mesma tentativa.
    if(!stored||stored.startedAt!==startedAt)return null;
    const elapsed=finite(stored.elapsedSeconds);
    return elapsed===null?null:Math.max(0,Math.floor(elapsed));
  }catch{return null}
}

export function saveExamElapsed(clockId,startedAt,elapsedSeconds){
  const store=storage();
  if(!store||!clockId||finite(startedAt)===null)return false;
  try{
    store.setItem(PREFIX+clockId,JSON.stringify({startedAt,elapsedSeconds:Math.max(0,Math.floor(Number(elapsedSeconds)||0)),savedAt:Date.now()}));
    return true;
  }catch{return false}
}

export function clearExamElapsed(clockId){
  try{storage()?.removeItem(PREFIX+clockId)}catch{}
}

// Tempo já usado ao retomar. Sem registo (exame começado antes desta mudança, ou
// rascunho de Português vindo de outro dispositivo), conta o tempo entre o início e a
// última gravação do rascunho: é a melhor estimativa do tempo com o exame aberto.
export function resumeExamElapsed(clockId,startedAt,lastActiveAt){
  const stored=loadExamElapsed(clockId,startedAt);
  if(stored!==null)return stored;
  const start=finite(startedAt),last=finite(lastActiveAt);
  if(start===null||last===null)return 0;
  return Math.max(0,Math.floor((last-start)/1000));
}

// Segundos de exame decorridos, com pausa fora do exame. Grava o tempo a cada 5 s,
// ao esconder a página e ao sair do componente.
export function useExamClock(clockId,startedAt,{lastActiveAt=null,running=true}={}){
  const [baseElapsed]=useState(()=>resumeExamElapsed(clockId,startedAt,lastActiveAt));
  const [activeSince]=useState(Date.now);
  const [now,setNow]=useState(Date.now);
  const elapsedSeconds=baseElapsed+Math.max(0,Math.floor((now-activeSince)/1000));

  useEffect(()=>{
    if(!running)return undefined;
    const timer=window.setInterval(()=>setNow(Date.now()),1000);
    return ()=>window.clearInterval(timer);
  },[running]);

  useEffect(()=>{
    if(running&&elapsedSeconds%5===0)saveExamElapsed(clockId,startedAt,elapsedSeconds);
  },[clockId,elapsedSeconds,running,startedAt]);

  useEffect(()=>{
    if(!running)return undefined;
    const current=()=>baseElapsed+Math.max(0,Math.floor((Date.now()-activeSince)/1000));
    const persist=()=>saveExamElapsed(clockId,startedAt,current());
    const onVisibility=()=>{if(document.visibilityState==="hidden")persist()};
    window.addEventListener("pagehide",persist);
    document.addEventListener("visibilitychange",onVisibility);
    return ()=>{persist();window.removeEventListener("pagehide",persist);document.removeEventListener("visibilitychange",onVisibility)};
  },[activeSince,baseElapsed,clockId,running,startedAt]);

  return elapsedSeconds;
}
