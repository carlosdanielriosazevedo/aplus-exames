"use client";
import {useEffect} from "react";
import {PACKAGED_APP} from "../lib/appShell";

// Regista o service worker mínimo (página offline). Só em HTTPS real, para não
// interferir com o desenvolvimento local nem com os testes automáticos.
export default function ServiceWorkerRegistration(){
  useEffect(()=>{
    if(typeof window==="undefined"||!("serviceWorker" in navigator))return;
    // App empacotada (Fase 2): o código já vem dentro da app. Não regista o service
    // worker e retira o que ficou da versão que abria o site, para não haver duas
    // fontes de código.
    if(PACKAGED_APP){
      navigator.serviceWorker.getRegistrations().then(list=>list.forEach(registration=>registration.unregister())).catch(()=>{});
      return;
    }
    if(window.location.protocol!=="https:"||window.location.hostname==="localhost")return;
    navigator.serviceWorker.register("/sw.js",{scope:"/"}).catch(()=>{});
  },[]);
  return null;
}
