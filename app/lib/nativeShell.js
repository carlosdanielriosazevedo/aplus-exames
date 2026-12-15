// APProva+ dentro das apps Android e iOS (Capacitor).
//
// As apps carregam https://approvamais.pt (mobile/capacitor.config.json, server.url)
// e o Capacitor injeta a ponte nativa em window.Capacitor. Este módulo não importa
// nada do Capacitor: usa só o que a ponte expõe (window.Capacitor.Plugins.<Nome>),
// para o site continuar igual no browser.
//
// Sinais de que estamos na app:
// - user agent com "APProvaApp/<versão>" (appendUserAgent na configuração);
// - window.Capacitor.isNativePlatform() === true.

export const NATIVE_APP_UA_PATTERN=/\bAPProvaApp\/\d+/;
export const NATIVE_BACK_EVENT="approva:native-back";

export function isNativeAppUserAgent(userAgent){
  return NATIVE_APP_UA_PATTERN.test(String(userAgent||""));
}

export function isNativeApp(win=typeof window==="undefined"?null:window){
  if(!win)return false;
  try{if(win.Capacitor?.isNativePlatform?.()===true)return true}catch{}
  return isNativeAppUserAgent(win.navigator?.userAgent);
}

export function nativePlatform(win=typeof window==="undefined"?null:window){
  if(!win)return null;
  let platform=null;
  try{platform=win.Capacitor?.getPlatform?.()||null}catch{}
  if(platform==="android"||platform==="ios")return platform;
  if(!isNativeAppUserAgent(win.navigator?.userAgent))return null;
  const ua=String(win.navigator?.userAgent||"");
  if(/Android/i.test(ua))return "android";
  if(/iPhone|iPad|iPod/i.test(ua))return "ios";
  return null;
}

export function nativePlugin(name,win=typeof window==="undefined"?null:window){
  try{return win?.Capacitor?.Plugins?.[name]||null}catch{return null}
}

// Botão "voltar" do Android. Os ecrãs da app usam o histórico do browser
// (pushState com approvaScreen), por isso recuar no histórico é recuar um ecrã.
// Sem histórico (ecrã inicial), a app vai para segundo plano em vez de fechar:
// o aluno volta exatamente onde estava.
export function backButtonAction({canGoBack=false,handled=false}={}){
  if(handled)return "handled";
  return canGoBack?"history-back":"minimize";
}

// Cor dos ícones da barra de estado a partir da cor de fundo no topo do ecrã.
// "DARK" = fundo escuro (ícones claros); "LIGHT" = fundo claro (ícones escuros).
export function parseCssColor(value){
  const match=String(value||"").match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)/i);
  if(!match)return null;
  let alpha=match[4]===undefined?1:match[4].endsWith("%")?Number.parseFloat(match[4])/100:Number(match[4]);
  if(!Number.isFinite(alpha))alpha=1;
  return {r:Number(match[1]),g:Number(match[2]),b:Number(match[3]),a:alpha};
}

export function relativeLuminance({r,g,b}){
  const channel=value=>{const v=value/255;return v<=0.03928?v/12.92:((v+0.055)/1.055)**2.4};
  return 0.2126*channel(r)+0.7152*channel(g)+0.0722*channel(b);
}

export function statusBarStyleForColor(color){
  if(!color||color.a<0.5)return null;
  return relativeLuminance(color)<0.4?"DARK":"LIGHT";
}

// Percorre o elemento no topo do ecrã e os seus pais até encontrar um fundo opaco.
export function statusBarStyleAtTop({doc,win}){
  try{
    const x=Math.max(1,Math.round((win.innerWidth||360)/2));
    let element=doc.elementFromPoint(x,2);
    while(element&&element!==doc.documentElement){
      const style=statusBarStyleForColor(parseCssColor(win.getComputedStyle(element).backgroundColor));
      if(style)return style;
      element=element.parentElement;
    }
    return statusBarStyleForColor(parseCssColor(win.getComputedStyle(doc.body).backgroundColor))
      ||statusBarStyleForColor(parseCssColor(win.getComputedStyle(doc.documentElement).backgroundColor))
      ||"LIGHT";
  }catch{
    return null;
  }
}

// Links que saem da app: páginas de outros sites (e separadores novos) abrem no
// browser dentro da app (Custom Tabs / Safari View Controller), com botão para
// voltar. mailto:/tel: ficam com o sistema. Links normais do próprio site navegam
// dentro da app.
function sameAppLocation(url,origin){
  try{const base=new URL(origin);return url.protocol===base.protocol&&url.host===base.host}catch{return false}
}

export function externalLinkTarget({href,target,origin,packaged=false,siteOrigin="https://approvamais.pt"}){
  if(!href)return null;
  let url;
  try{url=new URL(href,origin)}catch{return null}
  const sameOrigin=url.origin===origin;
  // App empacotada (Fase 2): só o ecrã principal vem dentro da app. As outras
  // páginas do site (Privacidade, Termos, Eliminar conta) abrem no browser, no site.
  // Compara protocolo e anfitrião: no iOS a app corre em capacitor://localhost, que
  // não tem "origin" no sentido dos URL (dá "null").
  if(packaged&&sameAppLocation(url,origin)){
    if(url.pathname==="/"||url.pathname==="")return null;
    return `${siteOrigin}${url.pathname}${url.search}${url.hash}`;
  }
  if(url.protocol!=="https:"&&url.protocol!=="http:")return null;
  if(sameOrigin&&String(target||"").toLowerCase()!=="_blank")return null;
  return url.href;
}
