"use client";
// Sincronização automática do progresso com a conta. Só é carregada quando já
// houve sessão iniciada neste dispositivo (ver clientApp), por isso visitantes
// anónimos não fazem pedidos adicionais.
import {useCallback,useEffect,useRef,useState} from "react";
import {saveStudentCloudState,loadStudentCloudState,studentStateForCloud,mergeStudentCloudState} from "../lib/cloud";
import {getOrCreateDeviceId,saveLocalSnapshot,cloudConflict,safeCloudMerge} from "../lib/cloudReliability";
import {describePendingAssessment,hasPendingAssessment,preservePendingAssessment} from "../lib/pendingAssessment";
import {FOCUS_SCREENS} from "./chrome";
import {
  AUTH_CHANGED_EVENT,decideSync,markAutosynced,bindCloudAccount,payloadFingerprint,
  registerCloudFlush,retryDelayMs,rememberCloudSession
} from "../lib/cloudAutosync";
import {cloudMathEngineReady,loadCloudMathEngine,normalizeAfterCloud} from "../lib/cloudApply";
import {settleDeviceForAccount,OPEN_HOME_AFTER_SIGNIN_KEY} from "../lib/signInDevice";
import {completeSocialSignIn} from "../lib/socialSignIn";
import {apiUrl} from "../lib/appShell";
import {nativePlugin} from "../lib/nativeShell";

const DEBOUNCE_MS=8000;
// O aviso «Sem ligação» é só informativo: aparece uns segundos quando a ligação falha,
// nunca bloqueia toques nem fica por cima do estudo; a app volta a tentar sozinha.
const OFFLINE_NOTICE_MS=6000;

const COPY={
  // "A guardar"/"Guardado" não aparecem durante o estudo (silêncio = está tudo
  // bem); o estado detalhado está no ecrã Conta e progresso.
  paused:{icon:"⏸",text:"A gravação online está em pausa por manutenção. O progresso continua guardado neste dispositivo."},
  offline:{icon:"!",text:"Sem ligação. O progresso está guardado neste dispositivo e vamos tentar de novo."},
  conflict:{icon:"⚠",text:"Há progresso diferente noutro dispositivo. Nada foi substituído.",action:"Resolver"},
  conflict_profile:{icon:"⚠",text:"O teu perfil escolar é diferente noutro dispositivo. Nada foi substituído.",action:"Escolher"},
  blocked_other_account:{icon:"⚠",text:"Este dispositivo tem progresso de outra conta. Não vamos misturar os dados.",action:"Ver conta"},
  wait_assessment:{icon:"⏸",text:"Há progresso mais recente online. Será aplicado quando terminares a avaliação em curso."},
  error:{icon:"!",text:"Não foi possível guardar online. O progresso continua neste dispositivo.",action:"Ver conta"}
};

async function verifiedSession(){
  try{
    const response=await fetch(apiUrl("/api/auth/session"),{credentials:"include",cache:"no-store"});
    if(response.status===401)return {user:null};
    if(!response.ok)return {user:null,unavailable:true};
    const body=await response.json().catch(()=>null);
    return body?.ok&&body.user?.id?{user:body.user}:{user:null};
  }catch{return {user:null,unavailable:true,network:true}}
}

export default function CloudSyncLayer({s,setS,hydrated,screen,go}){
  const stateRef=useRef(s);stateRef.current=s;
  const [account,setAccount]=useState(null);
  const [status,setStatus]=useState(null);
  const [waitDismissed,setWaitDismissed]=useState(false);
  // A sessão ainda não foi confirmada porque não havia rede (ou o servidor falhou).
  const [sessionPending,setSessionPending]=useState(false);
  const [offlineNotice,setOfflineNotice]=useState(false);
  const adoptionRef=useRef(false);
  const busy=useRef(false);
  const again=useRef(false);
  const attempts=useRef(0);
  const timer=useRef(null);
  const accountRef=useRef(null);accountRef.current=account;

  const refreshAccount=useCallback(async()=>{
    const result=await verifiedSession();
    if(result.unavailable){
      // App aberta sem rede: o estudo continua neste dispositivo e a sessão é
      // confirmada quando a rede voltar (sem isto, o progresso só subia ao reabrir a app).
      if(!accountRef.current){setSessionPending(true);if(result.network)setStatus("offline")}
      return;
    }
    setSessionPending(false);
    // Regresso de "Continuar com Google/Microsoft": registar o consentimento e
    // separar o progresso por conta, como no login por email.
    if(result.user){
      const social=await completeSocialSignIn(result.user).catch(()=>({handled:false,reload:false}));
      if(social.reload){rememberCloudSession(true);try{sessionStorage.setItem(OPEN_HOME_AFTER_SIGNIN_KEY,"1")}catch{};window.location.reload();return}
      if(social.handled)rememberCloudSession(true);
    }
    setAccount(result.user?{id:String(result.user.id),email:result.user.email||null}:null);
    if(!result.user){setStatus(null);rememberCloudSession(false)}
  },[]);

  const cycle=useCallback(async({fetchRemote=false}={})=>{
    const user=accountRef.current;
    if(!user)return {status:"signed_out"};
    if(busy.current){again.current=true;return {status:"busy"}}
    busy.current=true;
    try{
      let state=stateRef.current;
      let remote;
      for(let step=0;step<3;step++){
        const payload=studentStateForCloud(state);
        const decision=decideSync({state,payload,accountId:user.id,remote,
          pendingAssessment:hasPendingAssessment(state),adoptionConfirmed:adoptionRef.current});
        if(decision.action==="fetch_remote"||(fetchRemote&&remote===undefined&&decision.action!=="needs_adoption"&&decision.action!=="blocked_other_account")){
          remote=await loadStudentCloudState({expectedOwner:user.id});fetchRemote=false;if(accountRef.current?.id!==user.id)return {status:"account_changed"};continue;
        }
        if(decision.action==="needs_adoption"){
          // Estudo feito sem conta neste dispositivo (2026-11-22): a conta manda.
          // Conta com progresso → recarregar com o progresso da conta (o deste
          // dispositivo é apagado); conta vazia → fica com o que foi feito aqui.
          const settled=await settleDeviceForAccount(user.id,{load:loadStudentCloudState});
          if(accountRef.current?.id!==user.id)return {status:"account_changed"};
          if(settled.action==="replaced"){rememberCloudSession(true);window.location.reload();return {status:"replaced"}}
          if(settled.action==="adopt"){
            adoptionRef.current=true;
            state=bindCloudAccount(state,user.id,{adopted:true});
            setS(prev=>bindCloudAccount(prev,user.id,{adopted:true}));
            continue;
          }
          setStatus("error");return {status:"error"};
        }
        if(["blocked_other_account","wait_assessment"].includes(decision.action)){setStatus(decision.action);return {status:decision.action}}
        if(decision.action==="idle"){setStatus("saved");attempts.current=0;return {status:"saved"}}
        if(decision.action==="conflict"){
          setS(prev=>cloudConflict(prev,{remoteRevision:remote?.revision,remoteDeviceId:remote?.last_device_id,remoteUpdatedAt:remote?.updated_at,remoteState:remote?.state_json}));
          const kind=decision.reason==="profile"?"conflict_profile":"conflict";
          setStatus(kind);return {status:kind};
        }
        if((decision.action==="apply_remote"||decision.action==="merge_remote")&&!cloudMathEngineReady()){
          // O motor de Matemática A só é preciso para juntar o progresso da conta:
          // carrega-se aqui, não no arranque. Depois, a decisão volta a ser tomada
          // com o estado atual (o aluno pode ter continuado a estudar entretanto).
          try{await loadCloudMathEngine()}catch{const error=new Error("Não foi possível carregar a sincronização.");error.code="CLOUD_NETWORK_ERROR";throw error}
          if(accountRef.current?.id!==user.id)return {status:"account_changed"};
          state=stateRef.current;step--;continue;
        }
        if(decision.action==="apply_remote"){
          saveLocalSnapshot(state,{label:"Antes de aplicar progresso de outro dispositivo"});
          let next=normalizeAfterCloud(mergeStudentCloudState(state,remote.state_json));
          next=markAutosynced(next,{accountId:user.id,revision:Number(remote.revision)||0,payload:studentStateForCloud(next),deviceId:getOrCreateDeviceId()});
          setS(prev=>preservePendingAssessment(prev,next));
          setStatus("saved");attempts.current=0;return {status:"saved"};
        }
        if(decision.action==="merge_remote"){
          // Os dois lados mudaram (ou o aluno adotou progresso anónimo numa conta que
          // já tinha progresso): juntar os dois (nada é descartado) e gravar.
          setStatus("saving");
          saveLocalSnapshot(state,{label:"Antes de juntar com o progresso da conta"});
          const deviceId=getOrCreateDeviceId();
          const combined=normalizeAfterCloud(safeCloudMerge(state,remote.state_json));
          const result=await saveStudentCloudState(combined,{expectedRevision:decision.expectedRevision,deviceId,knownRemote:true,expectedOwner:user.id});
          if(accountRef.current?.id!==user.id)return {status:"account_changed"};
          if(result.conflict){remote=result.remote;state=stateRef.current;continue}
          const revision=Number(result.data?.revision)||decision.expectedRevision+1;
          const next=markAutosynced(combined,{accountId:user.id,revision,payload:studentStateForCloud(combined),deviceId});
          setS(prev=>preservePendingAssessment(prev,next));
          setStatus("saved");attempts.current=0;return {status:"saved"};
        }
        if(decision.action==="push"){
          setStatus("saving");
          const deviceId=getOrCreateDeviceId();
          const result=await saveStudentCloudState(state,{expectedRevision:decision.expectedRevision,deviceId,knownRemote:decision.operation==="update",expectedOwner:user.id});
          if(accountRef.current?.id!==user.id)return {status:"account_changed"};
          if(result.conflict){remote=result.remote;state=stateRef.current;continue}
          const revision=Number(result.data?.revision)||decision.expectedRevision+1;
          // Marca a impressão do payload efetivamente enviado; alterações feitas
          // durante o pedido continuam "por guardar" e geram novo ciclo.
          setS(prev=>markAutosynced(prev,{accountId:user.id,revision,payload,deviceId}));
          setStatus("saved");attempts.current=0;return {status:"saved"};
        }
        return {status:"idle"};
      }
      setStatus("conflict");return {status:"conflict"};
    }catch(error){
      if(error?.status===401){setAccount(null);setStatus(null);rememberCloudSession(false);return {status:"signed_out"}}
      // A sessão mudou de conta durante o pedido (outro separador): nada foi aplicado.
      if(error?.code==="ACCOUNT_MISMATCH"){setStatus(null);refreshAccount();return {status:"account_changed"}}
      if(error?.code==="CLOUD_WRITES_DISABLED"){
        setStatus("paused");
        clearTimeout(timer.current);
        timer.current=setTimeout(()=>cycle(),retryDelayMs(3));
        return {status:"paused"};
      }
      if(error?.retryable||error?.code==="CLOUD_NETWORK_ERROR"){
        setStatus("offline");
        clearTimeout(timer.current);
        timer.current=setTimeout(()=>cycle(),retryDelayMs(attempts.current++));
        return {status:"offline"};
      }
      setStatus("error");return {status:"error",code:error?.code||null};
    }finally{
      busy.current=false;
      if(again.current){again.current=false;clearTimeout(timer.current);timer.current=setTimeout(()=>cycle(),DEBOUNCE_MS)}
    }
  },[setS,refreshAccount]);

  useEffect(()=>{if(hydrated)refreshAccount()},[hydrated,refreshAccount]);
  // Sessão por confirmar: tentar de novo quando a rede voltar, quando o aluno volta à
  // app e, entretanto, com intervalos crescentes (5 s até 1 min).
  useEffect(()=>{
    if(!sessionPending)return undefined;
    let stopped=false,inFlight=false,attempt=0,retryTimer=null;
    const retry=async()=>{
      if(stopped||inFlight)return;
      inFlight=true;
      try{await refreshAccount()}finally{inFlight=false}
    };
    const schedule=()=>{
      clearTimeout(retryTimer);
      retryTimer=setTimeout(async()=>{await retry();if(!stopped)schedule()},retryDelayMs(attempt++));
    };
    const onVisible=()=>{if(document.visibilityState==="visible")retry()};
    window.addEventListener("online",retry);
    document.addEventListener("visibilitychange",onVisible);
    let resume=null;
    try{resume=nativePlugin("App")?.addListener?.("resume",retry)}catch{}
    schedule();
    return ()=>{
      stopped=true;
      clearTimeout(retryTimer);
      window.removeEventListener("online",retry);
      document.removeEventListener("visibilitychange",onVisible);
      Promise.resolve(resume).then(handle=>handle?.remove?.()).catch(()=>{});
    };
  },[sessionPending,refreshAccount]);
  useEffect(()=>{
    const onAuth=()=>refreshAccount();
    window.addEventListener(AUTH_CHANGED_EVENT,onAuth);
    return ()=>window.removeEventListener(AUTH_CHANGED_EVENT,onAuth);
  },[refreshAccount]);
  useEffect(()=>{if(account)cycle({fetchRemote:true})},[account,cycle]);
  useEffect(()=>registerCloudFlush(()=>cycle()),[cycle]);

  // Alterações ao estado: gravação com debounce (não em cada tecla/resposta).
  const fingerprint=account?payloadFingerprint(studentStateForCloud(s)):null;
  useEffect(()=>{
    if(!account||!fingerprint)return;
    clearTimeout(timer.current);
    timer.current=setTimeout(()=>cycle(),DEBOUNCE_MS);
    return ()=>clearTimeout(timer.current);
  },[fingerprint,account,cycle]);


  // Voltar à janela (ex.: estudou no telemóvel e regressa ao computador com o
  // separador aberto): ver se outro dispositivo avançou. Sem consultas periódicas,
  // para a base de dados poder adormecer quando ninguém está a estudar.
  useEffect(()=>{
    if(!account)return;
    let last=0;
    const onFocus=()=>{const now=Date.now();if(now-last<30_000)return;last=now;cycle({fetchRemote:true})};
    window.addEventListener("focus",onFocus);
    window.addEventListener("pageshow",onFocus);
    return ()=>{window.removeEventListener("focus",onFocus);window.removeEventListener("pageshow",onFocus)};
  },[account,cycle]);

  // Ao sair da página ou mudar de separador: gravar já; ao voltar: ver se outro
  // dispositivo avançou.
  useEffect(()=>{
    if(!account)return;
    const onVisibility=()=>{
      if(document.visibilityState==="hidden")cycle();
      else cycle({fetchRemote:true});
    };
    document.addEventListener("visibilitychange",onVisibility);
    return ()=>document.removeEventListener("visibilitychange",onVisibility);
  },[account,cycle]);


  useEffect(()=>{
    if(status!=="offline"){setOfflineNotice(false);return undefined}
    setOfflineNotice(true);
    const hide=setTimeout(()=>setOfflineNotice(false),OFFLINE_NOTICE_MS);
    return ()=>clearTimeout(hide);
  },[status]);

  const copy=COPY[status];
  if(!copy||screen==="account")return null;
  if(status==="offline"){
    if(!offlineNotice||FOCUS_SCREENS.has(screen))return null;
    return <div role="status" aria-live="polite" style={{...styles.pill,pointerEvents:"none"}}>
      <span aria-hidden="true">{copy.icon}</span><span>{copy.text}</span>
    </div>;
  }
  if(status==="wait_assessment"){
    // Dentro da própria sessão não interrompe; fora dela diz qual é e leva lá.
    if(waitDismissed||FOCUS_SCREENS.has(screen))return null;
    const pending=describePendingAssessment(s);
    if(!pending)return null;
    const resume=()=>{
      const state={...(window.history.state||{}),approvaScreen:pending.screen,approvaSubjectId:pending.subjectId};
      window.history.pushState(state,"");
      window.dispatchEvent(new PopStateEvent("popstate",{state}));
    };
    return <div role="status" aria-live="polite" style={styles.pill}>
      <span aria-hidden="true">⏸</span><span>{pending.text}</span>
      <button type="button" style={styles.link} onClick={resume}>Continuar</button>
      <button type="button" aria-label="Fechar aviso" style={styles.close} onClick={()=>setWaitDismissed(true)}>✕</button>
    </div>;
  }
  return <div role="status" aria-live="polite" style={styles.pill}>
    <span aria-hidden="true">{copy.icon}</span><span>{copy.text}</span>
    {copy.action&&<button type="button" style={styles.link} onClick={()=>go("account")}>{copy.action}</button>}
  </div>;
}

const styles={
  overlay:{position:"fixed",inset:0,zIndex:10000,background:"rgba(15,13,35,.72)",display:"flex",alignItems:"center",justifyContent:"center",padding:18},
  dialog:{background:"#fff",borderRadius:18,padding:24,maxWidth:440,display:"grid",gap:12,color:"#111a32",textAlign:"center"},
  text:{margin:0,fontSize:14,lineHeight:1.55,color:"#4d566b"},
  // Cores da marca (antes roxo): ação principal azul-escuro, como no resto da app.
  primary:{border:0,background:"var(--app-card-dark, #0f3047)",color:"#fff",borderRadius:12,padding:"14px 16px",fontWeight:900},
  secondary:{border:"1px solid #dfe4eb",background:"#fff",color:"#4d566b",borderRadius:12,padding:"12px 16px",fontWeight:700},
  pill:{position:"fixed",left:12,right:12,bottom:"calc(env(safe-area-inset-bottom, 0px) + 84px)",zIndex:9000,margin:"0 auto",maxWidth:520,display:"flex",gap:8,alignItems:"center",background:"#20293d",color:"#fff",borderRadius:12,padding:"10px 12px",fontSize:13,boxShadow:"0 8px 24px #17203c33"},
  link:{marginLeft:"auto",border:0,background:"transparent",color:"#ffb13b",fontWeight:900,whiteSpace:"nowrap"},
  close:{border:0,background:"transparent",color:"#aeb6c7",fontSize:16,lineHeight:1,padding:"4px 2px",cursor:"pointer"}
};
