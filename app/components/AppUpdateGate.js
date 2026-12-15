"use client";
import {useEffect,useState} from "react";
import {PACKAGED_APP} from "../lib/appShell";
import {isNativeApp,nativePlatform,nativePlugin} from "../lib/nativeShell";
import {appUpdateRequired} from "../lib/contentSuspensions";
import {CONTENT_STATUS_EVENT,refreshContentStatus} from "../lib/contentStatusClient";

const ANDROID_STORE_URL="market://details?id=pt.approvamais.app";

// App empacotada: pede ao servidor a lista de perguntas suspensas (ao abrir e ao voltar à
// app) e, se esta versão for mais antiga do que a mínima, pede para atualizar. O progresso
// fica no telemóvel. No site e na app que abre o site não faz nada.
export default function AppUpdateGate(){
  const [platform,setPlatform]=useState(null);
  const [required,setRequired]=useState(false);

  useEffect(()=>{
    if(!PACKAGED_APP||!isNativeApp())return undefined;
    let live=true;
    let build=null;
    const current=nativePlatform();
    setPlatform(current);
    const evaluate=()=>{if(live&&build!==null)setRequired(appUpdateRequired({platform:current,build}))};
    const App=nativePlugin("App");
    Promise.resolve(App?.getInfo?.()).then(info=>{build=info?.build??null;evaluate()}).catch(()=>{});
    window.addEventListener(CONTENT_STATUS_EVENT,evaluate);
    refreshContentStatus();
    const resume=App?.addListener?.("resume",()=>{refreshContentStatus()});
    return ()=>{
      live=false;
      window.removeEventListener(CONTENT_STATUS_EVENT,evaluate);
      Promise.resolve(resume).then(handle=>handle?.remove?.()).catch(()=>{});
    };
  },[]);

  if(!required)return null;
  return <div className="appUpdateGate" role="dialog" aria-modal="true" aria-labelledby="appUpdateTitle">
    <div className="appUpdateCard">
      <h1 id="appUpdateTitle">Atualiza a APProva+</h1>
      <p>Esta versão da app já não é suportada. Atualiza para continuares a estudar.</p>
      <p>O teu progresso está guardado neste telemóvel e continua lá depois de atualizares.</p>
      {platform==="android"
        ?<a className="appUpdateButton" href={ANDROID_STORE_URL}>Abrir a Google Play</a>
        :<p className="appUpdateHint">Abre a App Store e atualiza a APProva+.</p>}
    </div>
  </div>;
}
