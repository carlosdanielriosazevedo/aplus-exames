import {describe,expect,it} from "vitest";
import {
  backButtonAction,
  externalLinkTarget,
  isNativeApp,
  isNativeAppUserAgent,
  nativePlatform,
  nativePlugin,
  parseCssColor,
  statusBarStyleAtTop,
  statusBarStyleForColor
} from "../../app/lib/nativeShell.js";
import {installPlatform} from "../../app/lib/installPlatform.js";
import {enabledSocialProviders} from "../../app/lib/socialSignIn.js";

const UA={
  androidApp:"Mozilla/5.0 (Linux; Android 14; Pixel 8 Build/AP2A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0 Mobile Safari/537.36 APProvaApp/1",
  iphoneApp:"Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 APProvaApp/1",
  androidChrome:"Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36",
  iphoneSafari:"Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1"
};

describe("apps das lojas: deteção",()=>{
  it("reconhece o user agent da app e só esse",()=>{
    expect(isNativeAppUserAgent(UA.androidApp)).toBe(true);
    expect(isNativeAppUserAgent(UA.iphoneApp)).toBe(true);
    expect(isNativeAppUserAgent(UA.androidChrome)).toBe(false);
    expect(isNativeAppUserAgent(UA.iphoneSafari)).toBe(false);
    expect(isNativeAppUserAgent("Mozilla xAPProvaApp/1")).toBe(false);
    expect(isNativeAppUserAgent(undefined)).toBe(false);
  });
  it("usa a ponte do Capacitor quando existe e o user agent como reserva",()=>{
    expect(isNativeApp({Capacitor:{isNativePlatform:()=>true},navigator:{userAgent:UA.androidChrome}})).toBe(true);
    expect(isNativeApp({navigator:{userAgent:UA.iphoneApp}})).toBe(true);
    expect(isNativeApp({Capacitor:{isNativePlatform:()=>false},navigator:{userAgent:UA.iphoneSafari}})).toBe(false);
    expect(isNativeApp(null)).toBe(false);
    expect(nativePlatform({Capacitor:{getPlatform:()=>"ios"},navigator:{userAgent:""}})).toBe("ios");
    expect(nativePlatform({navigator:{userAgent:UA.androidApp}})).toBe("android");
    expect(nativePlatform({navigator:{userAgent:UA.androidChrome}})).toBe(null);
    expect(nativePlugin("App",{Capacitor:{Plugins:{App:{ok:1}}}})).toEqual({ok:1});
    expect(nativePlugin("App",{})).toBe(null);
  });
  it("dentro da app não ensina a instalar a app",()=>{
    expect(installPlatform({userAgent:UA.androidApp})).toBe("installed");
    expect(installPlatform({userAgent:UA.iphoneApp})).toBe("installed");
    expect(installPlatform({userAgent:UA.iphoneSafari})).toBe("ios-safari");
  });
  it("dentro da app esconde o login social até haver login nativo",()=>{
    expect(enabledSocialProviders("google,microsoft",{native:true})).toEqual([]);
    expect(enabledSocialProviders("google,microsoft",{native:false}).map(p=>p.id)).toEqual(["google","microsoft"]);
  });
});

describe("apps das lojas: botão voltar do Android",()=>{
  it("recua um ecrã quando há histórico e vai para segundo plano no início",()=>{
    expect(backButtonAction({canGoBack:true})).toBe("history-back");
    expect(backButtonAction({canGoBack:false})).toBe("minimize");
    expect(backButtonAction({})).toBe("minimize");
  });
  it("deixa um ecrã aberto tratar o voltar primeiro",()=>{
    expect(backButtonAction({canGoBack:true,handled:true})).toBe("handled");
  });
});

describe("apps das lojas: cor dos ícones da barra de estado",()=>{
  it("lê cores CSS calculadas",()=>{
    expect(parseCssColor("rgb(1, 19, 61)")).toEqual({r:1,g:19,b:61,a:1});
    expect(parseCssColor("rgba(255, 255, 255, 0.5)")).toEqual({r:255,g:255,b:255,a:0.5});
    expect(parseCssColor("rgb(243 245 249 / 80%)")).toEqual({r:243,g:245,b:249,a:0.8});
    expect(parseCssColor("transparent")).toBe(null);
  });
  it("fundo escuro → ícones claros; fundo claro → ícones escuros; transparente → continua a procurar",()=>{
    expect(statusBarStyleForColor({r:1,g:19,b:61,a:1})).toBe("DARK");
    expect(statusBarStyleForColor({r:8,g:19,b:46,a:1})).toBe("DARK");
    expect(statusBarStyleForColor({r:255,g:255,b:255,a:1})).toBe("LIGHT");
    expect(statusBarStyleForColor({r:243,g:245,b:249,a:1})).toBe("LIGHT");
    expect(statusBarStyleForColor({r:112,g:82,b:245,a:1})).toBe("DARK");
    expect(statusBarStyleForColor({r:0,g:0,b:0,a:0})).toBe(null);
  });
  it("sobe na árvore até encontrar um fundo opaco",()=>{
    const body={backgroundColor:"rgb(255, 255, 255)"};
    const dark={parentElement:null,bg:"rgb(8, 19, 46)"};
    const inner={parentElement:dark,bg:"rgba(0, 0, 0, 0)"};
    const doc={documentElement:{},body:{bg:body.backgroundColor},elementFromPoint:()=>inner};
    const win={innerWidth:390,getComputedStyle:el=>({backgroundColor:el.bg||"rgba(0, 0, 0, 0)"})};
    expect(statusBarStyleAtTop({doc,win})).toBe("DARK");
    const docLight={documentElement:{},body:{bg:"rgb(255, 255, 255)"},elementFromPoint:()=>null};
    expect(statusBarStyleAtTop({doc:docLight,win})).toBe("LIGHT");
  });
});

describe("apps das lojas: links",()=>{
  const origin="https://approvamais.pt";
  it("outros sites abrem no browser dentro da app",()=>{
    expect(externalLinkTarget({href:"https://www.iave.pt/",origin})).toBe("https://www.iave.pt/");
    expect(externalLinkTarget({href:"http://exemplo.pt/x",origin})).toBe("http://exemplo.pt/x");
  });
  it("páginas do próprio site navegam dentro da app, salvo se pedirem separador novo",()=>{
    expect(externalLinkTarget({href:"/privacidade",origin})).toBe(null);
    expect(externalLinkTarget({href:"/privacidade",target:"_blank",origin})).toBe("https://approvamais.pt/privacidade");
  });
  it("app empacotada: só o ecrã principal fica dentro da app; o resto abre no site",()=>{
    const packaged={packaged:true,siteOrigin:"https://approvamais.pt"};
    expect(externalLinkTarget({href:"/",origin,...packaged})).toBe(null);
    expect(externalLinkTarget({href:"/?conta=1",origin,...packaged})).toBe(null);
    expect(externalLinkTarget({href:"#topo",origin,...packaged})).toBe(null);
    expect(externalLinkTarget({href:"/privacidade",origin,...packaged})).toBe("https://approvamais.pt/privacidade");
    expect(externalLinkTarget({href:"/termos",target:"_blank",origin,...packaged})).toBe("https://approvamais.pt/termos");
    expect(externalLinkTarget({href:"/eliminar-conta#dados",origin,...packaged})).toBe("https://approvamais.pt/eliminar-conta#dados");
    // iOS: a app corre em capacitor://localhost.
    const ios="capacitor://localhost";
    expect(externalLinkTarget({href:"/privacidade",origin:ios,...packaged})).toBe("https://approvamais.pt/privacidade");
    expect(externalLinkTarget({href:"/",origin:ios,...packaged})).toBe(null);
    // Links para fora continuam a abrir fora; mailto fica com o sistema.
    expect(externalLinkTarget({href:"https://www.iave.pt/",origin,...packaged})).toBe("https://www.iave.pt/");
    expect(externalLinkTarget({href:"mailto:ajuda@approvamais.pt",origin,...packaged})).toBe(null);
  });
  it("mailto, tel e âncoras ficam com o sistema/página",()=>{
    expect(externalLinkTarget({href:"mailto:ajuda@approvamais.pt",origin})).toBe(null);
    expect(externalLinkTarget({href:"tel:+351000000000",origin})).toBe(null);
    expect(externalLinkTarget({href:"#topo",origin})).toBe(null);
    expect(externalLinkTarget({href:"",origin})).toBe(null);
  });
});
