"use client";

import dynamic from "next/dynamic";
import {useEffect,useState} from "react";
import {captureFunnelSource} from "./lib/funnelClient";
import {ACCOUNT_DELETED_NOTICE_KEY} from "./lib/appShell";

// Android/Chrome: o pedido de instalação chega cedo; guardamo-lo para o cartão
// «Instala a APProva+» (só aparece depois do diagnóstico).
if(typeof window!=="undefined"&&!window.__approvaInstallListener){
  window.__approvaInstallListener=true;
  window.addEventListener("beforeinstallprompt",event=>{window.__approvaInstallPrompt=event;window.dispatchEvent(new Event("approva:install-available"))});
}

const ClientApp=dynamic(()=>import("./clientApp"),{ssr:false,loading:({error})=>error?<Loading failed/>:<Loading/>});
const STORAGE_KEYS=["a25","a25-friends-beta"];
const ENTRY_KEY="a25-onboarding-entry";
const OPEN_ACCOUNT_KEY="approva-open-account";
// Entrou numa conta com progresso e o dispositivo foi limpo antes de recarregar
// (2026-11-22): abrir a app (no menu), e não o ecrã inicial público.
const OPEN_HOME_AFTER_SIGNIN_KEY="approva-open-home-after-signin";

function storedProgress(){
  for(const name of ["localStorage","sessionStorage"])try{
    const store=window[name];
    if(STORAGE_KEYS.some(key=>store?.getItem(key))||(name==="sessionStorage"&&(store?.getItem(ENTRY_KEY)==="1"||store?.getItem(OPEN_HOME_AFTER_SIGNIN_KEY)==="1")))return true;
  }catch{}
  return false;
}
function privateEntry(){
  const q=new URLSearchParams(window.location.search);
  return q.get("beta")==="friends"||q.get("mode")==="friends_beta";
}
function Brand(){return <span className="brandName" aria-label="APProva+"><span className="brandAP">APP</span><span className="brandProva">rova</span><span className="brandPlus">+</span></span>}
function Loading({failed=false,prehydration=false}){return <main aria-busy={!failed} aria-live="polite" aria-label={failed?"Não foi possível carregar a APProva+":"A preparar a APProva+"} className={prehydration?"prehydrationStartup":"apronsoStartup"}><span className="apronsoStartupSr">{failed?"O arranque falhou":"A preparar o teu espaço de estudo"}</span><form className="apronsoStartupRecovery" action="/" method="get"><button type="submit" name="recuperar" value="inicio">{failed?"Não foi possível abrir. Voltar ao início":"Não abriu? Voltar ao início sem perder o progresso"}</button></form></main>}
// Ecrã de abertura único da app instalada: imagem aprovada durante ~2,5 s.
// Só aparece em modo app (display-mode standalone, via CSS) e desaparece sozinho
// por animação CSS — nunca bloqueia, mesmo que o JavaScript falhe.
function LaunchScreen(){return <div className="approvaLaunch" aria-hidden="true"/>}
function Landing({onStart,accountDeleted=false,prehydration=false}){return <main className={prehydration?"dark center landingPrehydration":"dark center"}><section className="hero">
  {accountDeleted&&<p className="accountDeletedNotice" role="status"><b>A tua conta foi eliminada.</b> Apagámos a conta e o progresso guardado online, e também os dados de estudo deste dispositivo. Se quiseres voltar, podes criar uma conta nova.</p>}
  <div className="logo brandLogo"><img src="/brand/approva-logo-light.webp" alt="APProva+" width={637} height={194} fetchPriority="high"/></div>
  <div className="welcomeApronso"><img className="apronso apronso-motion-idle" src="/mascot/apronso-welcome.webp" alt="Apronso, a mascote da APProva+"/><div><small>OLÁ, EU SOU O APRONSO</small><b>O teu parceiro de estudo.</b><span>Vou ajudar-te a perceber o que estudar, explicar dificuldades e celebrar cada conquista.</span></div></div>
  <p className="eyebrow">PREPARAÇÃO INTELIGENTE PARA EXAMES NACIONAIS</p>
  <h1>A tua melhor nota<br/><em>começa aqui.</em></h1>
  <p>A <Brand/> descobre onde estás a perder pontos e decide o que vale mais a pena estudar hoje.</p>
  <form action="/" method="get" className="landingEntryForm"><button type="submit" name="entrada" value="1" onClick={onStart?event=>{event.preventDefault();onStart()}:undefined}>Descobrir o meu nível →</button></form>
  <form action="/" method="get" className="landingAccountForm"><button type="submit" name="conta" value="1" onClick={onStart?event=>{event.preventDefault();onStart({account:true})}:undefined}>Já tens conta? <u>Entrar</u></button></form>
  <div className="features"><span>⚡ 10–20 min/dia</span><span>🎯 Adaptativo</span><span>📈 Progresso real</span></div>
  <div aria-label="Informação legal" className="publicLegalLinks"><a href="/privacidade">Privacidade</a><a href="/termos">Termos de utilização</a></div>
</section></main>}

export default function Page(){
  const [ready,setReady]=useState(false),[boot,setBoot]=useState(false),[accountDeleted,setAccountDeleted]=useState(false);
  useEffect(()=>{
    captureFunnelSource();
    // App empacotada: aviso depois de eliminar a conta (ver AccountCloud.js).
    try{if(window.sessionStorage.getItem(ACCOUNT_DELETED_NOTICE_KEY)==="1"){window.sessionStorage.removeItem(ACCOUNT_DELETED_NOTICE_KEY);setAccountDeleted(true)}}catch{}
    const url=new URL(window.location.href);
    const fromAccountForm=url.searchParams.get("conta")==="1";
    if(fromAccountForm){
      try{window.sessionStorage.setItem(OPEN_ACCOUNT_KEY,"1")}catch{}
      url.searchParams.delete("conta");
      window.history.replaceState(window.history.state,"",url.pathname+url.search+url.hash);
    }
    const fromEntryForm=url.searchParams.get("entrada")==="1";
    if(fromEntryForm){
      try{window.sessionStorage.setItem(ENTRY_KEY,"1")}catch{}
      url.searchParams.delete("entrada");
      window.history.replaceState(window.history.state,"",url.pathname+url.search+url.hash);
    }
    setBoot(url.searchParams.get("recuperar")!=="inicio"&&(storedProgress()||privateEntry()||url.searchParams.has("preview")||fromEntryForm||fromAccountForm));
    setReady(true);
  },[]);
  function start({account=false}={}){
    try{window.sessionStorage.setItem(account?OPEN_ACCOUNT_KEY:ENTRY_KEY,"1")}catch{}
    setBoot(true);
  }
  // Se a hidratação falhar, manter HTML navegável em vez de um splash infinito.
  // Antes de hidratar: a página de entrada (navegável sem JavaScript). Na app, para quem já
  // tem progresso, o ecrã de arranque fica no lugar dela (classe posta em layout.js).
  if(!ready)return <><LaunchScreen/><Landing onStart={null} prehydration/><Loading prehydration/></>;
  return <><LaunchScreen/>{boot?<ClientApp/>:<Landing onStart={start} accountDeleted={accountDeleted}/>}</>;
}
