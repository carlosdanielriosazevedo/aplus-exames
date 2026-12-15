import {describe,expect,it,vi} from "vitest";
import {
  PACKAGED_APP_HEADER,
  PACKAGED_APP_HEADER_VALUE,
  PACKAGED_APP_TRUSTED_ORIGIN,
  isPackagedAppRequest,
  packagedAppAuthHeaders
} from "../../app/lib/server/packagedAppRequest.js";
import {sameOriginRequest} from "../../app/lib/server/csrf.js";
import {middleware} from "../../middleware.js";
import * as appShell from "../../app/lib/appShell.js";

// Fase 2 (app empacotada): pedidos nativos sem Origin, com a marca da app.
const API="https://aplus-exames.vercel.app";
const appHeaders=(extra={})=>new Headers({[PACKAGED_APP_HEADER]:PACKAGED_APP_HEADER_VALUE,"content-type":"application/json",...extra});
const request=(headers,url=`${API}/api/cloud/state`,method="POST")=>new Request(url,{method,headers});

describe("a marca da app é a mesma no cliente e no servidor",()=>{
  it("nome e valor",()=>{
    expect(appShell.PACKAGED_APP_HEADER.toLowerCase()).toBe(PACKAGED_APP_HEADER);
    expect(appShell.PACKAGED_APP_HEADER_VALUE).toBe(PACKAGED_APP_HEADER_VALUE);
    expect(appShell.SITE_ORIGIN).toBe(PACKAGED_APP_TRUSTED_ORIGIN);
  });
});

describe("isPackagedAppRequest",()=>{
  it("aceita o pedido nativo da app: sem Origin, com a marca",()=>{
    expect(isPackagedAppRequest(appHeaders())).toBe(true);
    // Pedido GET da app pelo canal do Capacitor: pode trazer sec-fetch-site da própria app.
    expect(isPackagedAppRequest(appHeaders({"sec-fetch-site":"same-origin"}))).toBe(true);
  });
  it("recusa sem a marca, com outro valor ou com Origin",()=>{
    expect(isPackagedAppRequest(new Headers({"content-type":"application/json"}))).toBe(false);
    expect(isPackagedAppRequest(appHeaders({[PACKAGED_APP_HEADER]:"1"}))).toBe(false);
    // Um browser envia sempre Origin num POST de outro domínio: nunca é a app.
    expect(isPackagedAppRequest(appHeaders({origin:"https://evil.example"}))).toBe(false);
    expect(isPackagedAppRequest(appHeaders({origin:API}))).toBe(false);
  });
  it("recusa pedidos que o browser marca como vindos de outro site",()=>{
    expect(isPackagedAppRequest(appHeaders({"sec-fetch-site":"cross-site"}))).toBe(false);
    expect(isPackagedAppRequest(appHeaders({"sec-fetch-site":"same-site"}))).toBe(false);
  });
  it("sem cabeçalhos não rebenta",()=>{
    expect(isPackagedAppRequest(null)).toBe(false);
    expect(isPackagedAppRequest(undefined)).toBe(false);
  });
});

describe("sameOriginRequest (proteção CSRF das rotas da API)",()=>{
  it("o site continua igual: mesma origem passa, outra origem e sem Origin falham",()=>{
    expect(sameOriginRequest(request(new Headers({origin:API})))).toEqual({ok:true});
    expect(sameOriginRequest(request(new Headers({origin:"https://evil.example"})))).toEqual({ok:false,code:"CSRF_ORIGIN_MISMATCH"});
    expect(sameOriginRequest(request(new Headers({})))).toEqual({ok:false,code:"ORIGIN_REQUIRED"});
    expect(sameOriginRequest(request(new Headers({origin:API,"sec-fetch-site":"cross-site"})))).toEqual({ok:false,code:"CSRF_FETCH_SITE_MISMATCH"});
  });
  it("a app empacotada passa sem Origin, só com a marca",()=>{
    expect(sameOriginRequest(request(appHeaders()))).toEqual({ok:true,packagedApp:true});
  });
  it("a marca não salva um pedido de outro domínio",()=>{
    expect(sameOriginRequest(request(appHeaders({origin:"https://evil.example"})))).toEqual({ok:false,code:"CSRF_ORIGIN_MISMATCH"});
    expect(sameOriginRequest(request(appHeaders({"sec-fetch-site":"cross-site"})))).toEqual({ok:false,code:"ORIGIN_REQUIRED"});
  });
});

describe("packagedAppAuthHeaders (login da app no Neon Auth)",()=>{
  it("acrescenta a origem do site só aos pedidos da app",()=>{
    const headers=packagedAppAuthHeaders(appHeaders({cookie:"a=1"}));
    expect(headers.get("origin")).toBe(PACKAGED_APP_TRUSTED_ORIGIN);
    expect(headers.get("cookie")).toBe("a=1");
    expect(headers.get(PACKAGED_APP_HEADER)).toBe(PACKAGED_APP_HEADER_VALUE);
  });
  it("nunca substitui um Origin que já existe nem mexe em pedidos sem a marca",()=>{
    expect(packagedAppAuthHeaders(appHeaders({origin:"https://evil.example"}))).toBeNull();
    expect(packagedAppAuthHeaders(new Headers({}))).toBeNull();
  });
});

describe("middleware em /api/auth",()=>{
  const nextRequest=(headers,path="/api/auth/sign-in/email",method="POST")=>{
    const url=new URL(`${API}${path}`);
    return {method,headers,nextUrl:url,url:url.href};
  };
  it("pedido da app: segue para o Neon Auth com a origem do site",()=>{
    const response=middleware(nextRequest(appHeaders()));
    expect(response.headers.get("x-middleware-next")).toBe("1");
    expect(response.headers.get("x-middleware-request-origin")).toBe(PACKAGED_APP_TRUSTED_ORIGIN);
  });
  it("pedido do browser: segue sem alterações",()=>{
    const response=middleware(nextRequest(new Headers({origin:"https://approvamais.pt"})));
    expect(response.headers.get("x-middleware-next")).toBe("1");
    expect(response.headers.get("x-middleware-request-origin")).toBeNull();
    expect(response.headers.get("x-middleware-override-headers")).toBeNull();
  });
  it("os interruptores de emergência continuam a valer para a app",()=>{
    vi.stubEnv("APPROVA_SIGNUP_ENABLED","0");
    try{
      const response=middleware(nextRequest(appHeaders(),"/api/auth/sign-up/email"));
      expect(response.status).toBe(503);
    }finally{vi.unstubAllEnvs()}
  });
});

describe("installPackagedApiFetch (cliente)",()=>{
  function fakeWindow(){
    const calls=[];
    const win={fetch(resource,options){calls.push({self:this,resource,options});return Promise.resolve("ok")}};
    return {win,calls};
  }
  it("marca só os pedidos para o servidor da API",async()=>{
    const {win,calls}=fakeWindow();
    expect(appShell.installPackagedApiFetch(win,API)).toBe(true);
    await win.fetch(`${API}/api/cloud/state`,{method:"POST",headers:{"Content-Type":"application/json"}});
    await win.fetch("/brand/logo.webp");
    await win.fetch("https://approvamais.pt/api/funnel",{method:"POST"});
    expect(calls[0].options.method).toBe("POST");
    expect(calls[0].options.headers.get("X-APProva-App")).toBe("packaged");
    expect(calls[0].options.headers.get("Content-Type")).toBe("application/json");
    expect(calls[1].options).toBeUndefined();
    expect(calls[2].options).toEqual({method:"POST"});
    // fetch nativo exige a janela como "this".
    expect(calls.every(call=>call.self===win)).toBe(true);
  });
  it("aceita URL e Request, e não instala duas vezes",async()=>{
    const {win,calls}=fakeWindow();
    appShell.installPackagedApiFetch(win,API);
    expect(appShell.installPackagedApiFetch(win,API)).toBe(false);
    await win.fetch(new URL(`${API}/api/auth/get-session`));
    await win.fetch(new Request(`${API}/api/auth/get-session`,{headers:{accept:"application/json"}}));
    expect(calls[0].options.headers.get("X-APProva-App")).toBe("packaged");
    expect(calls[1].options.headers.get("X-APProva-App")).toBe("packaged");
    expect(calls[1].options.headers.get("accept")).toBe("application/json");
  });
  it("sem servidor da API não faz nada",()=>{
    const {win}=fakeWindow();
    expect(appShell.installPackagedApiFetch(win,"")).toBe(false);
  });
});
