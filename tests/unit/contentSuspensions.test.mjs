import {afterEach,describe,expect,it,vi} from "vitest";
import {
  appUpdateRequired,
  applyRemoteContentStatus,
  bundledContentStatus,
  currentContentStatus,
  isItemSuspended,
  mergeContentStatus,
  normalizeContentStatus,
  withoutSuspendedItems
} from "../../app/lib/contentSuspensions.js";
import {
  CONTENT_STATUS_EVENT,
  CONTENT_STATUS_STORAGE_KEY,
  loadStoredContentStatus,
  refreshContentStatus,
  resetContentStatusRefreshForTests
} from "../../app/lib/contentStatusClient.js";
import {CONTENT_STATUS} from "../../app/data/contentStatus.js";
import {GET} from "../../app/api/app/content-status/route.js";
import {isEligibleForContext} from "../../app/lib/quality.js";
import {QUESTION_BANK} from "../../app/data/content.js";

// Fase 2, ponto 5: perguntas suspensas e versão mínima da app.
function memoryWindow(initial={}){
  const data=new Map(Object.entries(initial));
  const events=[];
  return {
    events,
    localStorage:{getItem:k=>data.has(k)?data.get(k):null,setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k)},
    dispatchEvent:event=>{events.push(event);return true}
  };
}
const reset=()=>{applyRemoteContentStatus({suspendedItemIds:[]});resetContentStatusRefreshForTests()};
afterEach(reset);

describe("formato da lista",()=>{
  it("aceita só ids válidos, sem repetidos, e números de build inteiros",()=>{
    const status=normalizeContentStatus({updatedAt:"2026-12-15",suspendedItemIds:["PT639-A-1","PT639-A-1","","../x",42,"<script>","VN12IE-EST-046"],minAppBuild:{android:"17",ios:-3}});
    expect(status.suspendedItemIds).toEqual(["PT639-A-1","VN12IE-EST-046"]);
    expect(status.minAppBuild).toEqual({android:17,ios:0});
  });
  it("lixo vale como nada suspenso",()=>{
    for(const raw of [null,"x",[],{suspendedItemIds:"PT"},{minAppBuild:"9"}]){
      const status=normalizeContentStatus(raw);
      expect(status.suspendedItemIds).toEqual([]);
      expect(status.minAppBuild).toEqual({android:0,ios:0});
    }
  });
  it("juntar listas: união das perguntas e o maior mínimo",()=>{
    const merged=mergeContentStatus({suspendedItemIds:["A"],minAppBuild:{android:3}},{suspendedItemIds:["B"],minAppBuild:{android:2,ios:5}});
    expect(merged.suspendedItemIds.sort()).toEqual(["A","B"]);
    expect(merged.minAppBuild).toEqual({android:3,ios:5});
  });
  it("a lista publicada está válida e começa vazia",()=>{
    expect(normalizeContentStatus(CONTENT_STATUS)).toEqual({...normalizeContentStatus(CONTENT_STATUS),suspendedItemIds:CONTENT_STATUS.suspendedItemIds});
    expect(bundledContentStatus().suspendedItemIds).toEqual(CONTENT_STATUS.suspendedItemIds);
  });
});

describe("perguntas suspensas",()=>{
  it("saem das listas por id, modelo ou origem; o resto fica igual",()=>{
    applyRemoteContentStatus({suspendedItemIds:["Q2","TPL-1"]});
    const items=[{id:"Q1"},{id:"Q2"},{id:"Q3",templateId:"TPL-1"},{id:"Q4",sourceId:"Q2"}];
    expect(withoutSuspendedItems(items).map(i=>i.id)).toEqual(["Q1"]);
    expect(isItemSuspended("Q2")).toBe(true);
    expect(isItemSuspended({id:"Q1"})).toBe(false);
  });
  it("sem suspensas devolve a mesma lista (sem custo)",()=>{
    const items=[{id:"Q1"}];
    expect(withoutSuspendedItems(items)).toBe(items);
  });
  it("uma pergunta de Matemática A suspensa deixa de ser escolhida pelo motor",()=>{
    const item=QUESTION_BANK.find(q=>q.contexts?.includes("training")&&isEligibleForContext(q,"training",{},"internal"));
    expect(item).toBeTruthy();
    applyRemoteContentStatus({suspendedItemIds:[item.id]});
    expect(isEligibleForContext(item,"training",{},"internal")).toBe(false);
    applyRemoteContentStatus({suspendedItemIds:[]});
    expect(isEligibleForContext(item,"training",{},"internal")).toBe(true);
  });
});

describe("versão mínima da app",()=>{
  it("pede atualização só abaixo do mínimo da própria plataforma",()=>{
    const status=normalizeContentStatus({minAppBuild:{android:20,ios:0}});
    expect(appUpdateRequired({platform:"android",build:"19"},status)).toBe(true);
    expect(appUpdateRequired({platform:"android",build:"20"},status)).toBe(false);
    expect(appUpdateRequired({platform:"ios",build:"1"},status)).toBe(false);
    expect(appUpdateRequired({platform:null,build:"1"},status)).toBe(false);
    expect(appUpdateRequired({platform:"android",build:""},status)).toBe(false);
  });
});

describe("lista do servidor, guardada no telemóvel",()=>{
  it("o servidor devolve a lista publicada, pública e em cache curta",async()=>{
    const response=GET();
    expect(response.headers.get("cache-control")).toMatch(/public/);
    expect(await response.json()).toEqual(normalizeContentStatus(CONTENT_STATUS));
  });
  it("recebe, guarda, aplica e avisa a app",async()=>{
    const win=memoryWindow();
    const fetchImpl=vi.fn(async url=>({ok:true,json:async()=>({suspendedItemIds:["PT-X"],minAppBuild:{android:9}}),url}));
    const result=await refreshContentStatus({win,fetchImpl,force:true});
    expect(result).toEqual({ok:true,changed:true});
    expect(fetchImpl.mock.calls[0][0]).toMatch(/\/api\/app\/content-status$/);
    expect(isItemSuspended("PT-X")).toBe(true);
    expect(JSON.parse(win.localStorage.getItem(CONTENT_STATUS_STORAGE_KEY)).suspendedItemIds).toEqual(["PT-X"]);
    expect(win.events.map(e=>e.type)).toEqual([CONTENT_STATUS_EVENT]);
    expect(currentContentStatus().minAppBuild.android).toBe(9);
  });
  it("sem rede ou com resposta inválida não muda nada",async()=>{
    const win=memoryWindow();
    expect(await refreshContentStatus({win,force:true,fetchImpl:async()=>{throw new Error("offline")}})).toEqual({ok:false});
    expect(await refreshContentStatus({win,force:true,fetchImpl:async()=>({ok:false,status:500})})).toEqual({ok:false});
    expect(win.localStorage.getItem(CONTENT_STATUS_STORAGE_KEY)).toBeNull();
    expect(currentContentStatus().suspendedItemIds).toEqual(bundledContentStatus().suspendedItemIds);
  });
  it("não pede outra vez antes de meia hora, salvo se for forçado",async()=>{
    const win=memoryWindow();
    const fetchImpl=vi.fn(async()=>({ok:true,json:async()=>({suspendedItemIds:[]})}));
    await refreshContentStatus({win,fetchImpl,now:1_000_000});
    expect(await refreshContentStatus({win,fetchImpl,now:1_000_000+60_000})).toEqual({skipped:"recent"});
    await refreshContentStatus({win,fetchImpl,now:1_000_000+31*60_000});
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });
  it("a lista guardada vale sem rede, ao abrir a app",()=>{
    const win=memoryWindow({[CONTENT_STATUS_STORAGE_KEY]:JSON.stringify({suspendedItemIds:["FQA-Y"]})});
    expect(loadStoredContentStatus(win)).toBe(true);
    expect(isItemSuspended("FQA-Y")).toBe(true);
  });
  it("o que está guardado estragado é ignorado",()=>{
    const win=memoryWindow({[CONTENT_STATUS_STORAGE_KEY]:"{nope"});
    expect(loadStoredContentStatus(win)).toBe(false);
  });
});
