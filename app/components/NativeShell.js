"use client";
import {useEffect} from "react";
import {
  NATIVE_BACK_EVENT,
  backButtonAction,
  externalLinkTarget,
  isNativeApp,
  nativePlatform,
  nativePlugin,
  statusBarStyleAtTop
} from "../lib/nativeShell";
import {flushCloudNow} from "../lib/cloudAutosync";
import {PACKAGED_APP,SITE_ORIGIN} from "../lib/appShell";

function removeListener(handle){
  Promise.resolve(handle).then(h=>h?.remove?.()).catch(()=>{});
}

// Comportamento nativo das apps Android/iOS. No browser não faz nada.
export default function NativeShell(){
  useEffect(()=>{
    if(!isNativeApp())return undefined;
    const root=document.documentElement;
    root.classList.add("nativeApp");
    const platform=nativePlatform();
    if(platform)root.dataset.nativePlatform=platform;

    const App=nativePlugin("App");
    const SystemBars=nativePlugin("SystemBars");
    const Browser=nativePlugin("Browser");
    const cleanups=[];

    try{nativePlugin("SplashScreen")?.hide?.()}catch{}

    // Botão "voltar" (Android): primeiro, um ecrã aberto pode tratá-lo
    // (evento cancelável); depois recua um ecrã; no início, vai para segundo plano.
    if(App?.addListener){
      cleanups.push(App.addListener("backButton",data=>{
        const handled=!window.dispatchEvent(new CustomEvent(NATIVE_BACK_EVENT,{cancelable:true}));
        const action=backButtonAction({canGoBack:!!data?.canGoBack,handled});
        if(action==="history-back")window.history.back();
        else if(action==="minimize")Promise.resolve(App.minimizeApp?.()).catch(()=>{});
      }));
      // A app vai para segundo plano: gravar já o progresso na conta.
      cleanups.push(App.addListener("pause",()=>{flushCloudNow()}));
    }

    // Ícones da barra de estado legíveis sobre o fundo de cada ecrã.
    let lastStyle=null,timer=null;
    const updateBars=()=>{
      timer=null;
      const style=statusBarStyleAtTop({doc:document,win:window});
      if(!style||style===lastStyle||!SystemBars?.setStyle)return;
      lastStyle=style;
      Promise.resolve(SystemBars.setStyle({style})).catch(()=>{});
    };
    const scheduleBars=()=>{
      if(timer)return;
      timer=setTimeout(()=>window.requestAnimationFrame(updateBars),120);
    };
    let observer=null;
    if(SystemBars?.setStyle){
      updateBars();
      observer=new MutationObserver(scheduleBars);
      observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:["class"]});
      window.addEventListener("scroll",scheduleBars,{passive:true,capture:true});
      window.addEventListener("popstate",scheduleBars);
      window.addEventListener("resize",scheduleBars);
      document.addEventListener("animationend",scheduleBars,true);
    }

    // Links para fora da app: browser dentro da app, com botão para voltar.
    const onClick=event=>{
      if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
      const anchor=event.target?.closest?.("a[href]");
      if(!anchor||anchor.hasAttribute("download"))return;
      const url=externalLinkTarget({href:anchor.getAttribute("href"),target:anchor.getAttribute("target"),origin:window.location.origin,packaged:PACKAGED_APP,siteOrigin:SITE_ORIGIN});
      if(!url||!Browser?.open)return;
      event.preventDefault();
      Promise.resolve(Browser.open({url})).catch(()=>{window.location.href=url});
    };
    document.addEventListener("click",onClick);

    return ()=>{
      cleanups.forEach(removeListener);
      observer?.disconnect();
      clearTimeout(timer);
      window.removeEventListener("scroll",scheduleBars,{capture:true});
      window.removeEventListener("popstate",scheduleBars);
      window.removeEventListener("resize",scheduleBars);
      document.removeEventListener("animationend",scheduleBars,true);
      document.removeEventListener("click",onClick);
    };
  },[]);
  return null;
}
