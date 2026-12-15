// Perguntas suspensas e versão mínima da app (Fase 2, ponto 5). Módulo puro, sem rede nem
// armazenamento: os motores perguntam aqui se uma pergunta pode aparecer ao aluno.
// A lista em vigor junta a que vem dentro da app (app/data/contentStatus.js) com a última que
// o servidor enviou (app/lib/contentStatusClient.js). Juntar, e não substituir, é de propósito:
// uma pergunta suspensa quando esta versão da app foi construída tem o erro dentro da app.
import {CONTENT_STATUS} from "../data/contentStatus.js";

const ITEM_ID=/^[A-Za-z0-9][A-Za-z0-9._:-]{0,159}$/;
const MAX_SUSPENDED=2000;
const MAX_BUILD=2_000_000_000;

function buildNumber(value){
  const n=Number(value);
  return Number.isInteger(n)&&n>=0&&n<=MAX_BUILD?n:0;
}

// Aceita só o formato esperado; qualquer outra coisa vale como «nada suspenso».
export function normalizeContentStatus(raw){
  const source=raw&&typeof raw==="object"?raw:{};
  const ids=Array.isArray(source.suspendedItemIds)?source.suspendedItemIds:[];
  const suspendedItemIds=[...new Set(ids.filter(id=>typeof id==="string"&&ITEM_ID.test(id)))].slice(0,MAX_SUSPENDED);
  const min=source.minAppBuild&&typeof source.minAppBuild==="object"?source.minAppBuild:{};
  return {
    schemaVersion:1,
    updatedAt:typeof source.updatedAt==="string"?source.updatedAt.slice(0,40):null,
    suspendedItemIds,
    minAppBuild:{android:buildNumber(min.android),ios:buildNumber(min.ios)}
  };
}

export function mergeContentStatus(...statuses){
  const list=statuses.filter(Boolean).map(normalizeContentStatus);
  const ids=new Set();
  const min={android:0,ios:0};
  let updatedAt=null;
  for(const status of list){
    status.suspendedItemIds.forEach(id=>ids.add(id));
    min.android=Math.max(min.android,status.minAppBuild.android);
    min.ios=Math.max(min.ios,status.minAppBuild.ios);
    if(status.updatedAt&&(!updatedAt||status.updatedAt>updatedAt))updatedAt=status.updatedAt;
  }
  return {schemaVersion:1,updatedAt,suspendedItemIds:[...ids].slice(0,MAX_SUSPENDED),minAppBuild:min};
}

const BUNDLED=normalizeContentStatus(CONTENT_STATUS);
let current=BUNDLED;
let suspended=new Set(BUNDLED.suspendedItemIds);

export function bundledContentStatus(){return BUNDLED}
export function currentContentStatus(){return current}

// Junta a lista do servidor à que vem dentro da app. Devolve true se algo mudou.
export function applyRemoteContentStatus(remote){
  const next=mergeContentStatus(BUNDLED,remote);
  const changed=JSON.stringify(next)!==JSON.stringify(current);
  current=next;
  suspended=new Set(next.suspendedItemIds);
  return changed;
}

export function isItemSuspended(item){
  if(!suspended.size||!item)return false;
  if(typeof item==="string")return suspended.has(item);
  return [item.id,item.templateId,item.sourceId,item.baseId].some(id=>typeof id==="string"&&suspended.has(id));
}

export function withoutSuspendedItems(items){
  if(!suspended.size||!Array.isArray(items))return items;
  return items.filter(item=>!isItemSuspended(item));
}

// true quando esta app nativa é mais antiga do que a versão mínima da sua plataforma.
export function appUpdateRequired({platform,build},status=current){
  if(platform!=="android"&&platform!=="ios")return false;
  const min=status?.minAppBuild?.[platform]||0;
  const installed=Number(build);
  if(!min||!Number.isFinite(installed)||installed<=0)return false;
  return installed<min;
}
