// Perguntas suspensas e versão mínima, do lado da app (Fase 2, ponto 5).
// Só a app empacotada pede a lista ao servidor: no site, o código e a lista vêm do mesmo
// deploy. A última lista recebida fica no telemóvel e vale sem rede.
import {PACKAGED_APP,apiUrl} from "./appShell";
import {applyRemoteContentStatus,currentContentStatus,normalizeContentStatus} from "./contentSuspensions";

export const CONTENT_STATUS_STORAGE_KEY="approva-content-status-v1";
export const CONTENT_STATUS_EVENT="approva:content-status";
const REFRESH_TIMEOUT_MS=8000;
const MIN_REFRESH_INTERVAL_MS=30*60*1000;

let lastRefreshAt=0;
let inFlight=null;

function storage(win){try{return win?.localStorage||null}catch{return null}}

// Aplica a lista guardada no telemóvel. Chamado ao carregar este módulo, antes de qualquer
// motor escolher perguntas.
export function loadStoredContentStatus(win=typeof window==="undefined"?null:window){
  const store=storage(win);
  if(!store)return false;
  try{
    const raw=store.getItem(CONTENT_STATUS_STORAGE_KEY);
    if(!raw)return false;
    return applyRemoteContentStatus(normalizeContentStatus(JSON.parse(raw)));
  }catch{return false}
}

export async function refreshContentStatus({win=typeof window==="undefined"?null:window,fetchImpl,force=false,now=Date.now()}={}){
  if(!PACKAGED_APP&&!fetchImpl)return {skipped:"site"};
  if(!force&&lastRefreshAt&&now-lastRefreshAt<MIN_REFRESH_INTERVAL_MS)return {skipped:"recent"};
  if(inFlight)return inFlight;
  const doFetch=fetchImpl||win?.fetch?.bind(win);
  if(!doFetch)return {skipped:"no-fetch"};
  lastRefreshAt=now;
  inFlight=(async()=>{
    let timer=null;
    try{
      const timeout=new Promise(resolve=>{timer=setTimeout(()=>resolve(null),REFRESH_TIMEOUT_MS)});
      const response=await Promise.race([doFetch(apiUrl("/api/app/content-status"),{cache:"no-store",credentials:"omit"}),timeout]);
      if(!response?.ok)return {ok:false};
      const status=normalizeContentStatus(await response.json());
      try{storage(win)?.setItem(CONTENT_STATUS_STORAGE_KEY,JSON.stringify(status))}catch{}
      const changed=applyRemoteContentStatus(status);
      if(changed)try{win?.dispatchEvent?.(new CustomEvent(CONTENT_STATUS_EVENT,{detail:currentContentStatus()}))}catch{}
      return {ok:true,changed};
    }catch{
      return {ok:false};
    }finally{
      clearTimeout(timer);
      inFlight=null;
    }
  })();
  return inFlight;
}

export function resetContentStatusRefreshForTests(){lastRefreshAt=0;inFlight=null}

if(typeof window!=="undefined")loadStoredContentStatus(window);
