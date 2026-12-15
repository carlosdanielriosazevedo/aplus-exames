// Onde corre o código da APProva+ (Fase 2 do plano «app de topo», 2026-12-15).
//
// - "web": o site approvamais.pt, no browser ou dentro da app atual que abre o site
//   (`server.url` no Capacitor). Tudo igual ao que sempre foi: pedidos relativos.
// - "packaged": o código vai dentro da app Android/iOS (build estático em
//   `mobile/www`, gerado por `scripts/build-mobile-web.mjs`). A app abre sem rede e
//   fala com o servidor por endereço absoluto: o Capacitor envia esses pedidos pelo
//   canal nativo do telemóvel (CapacitorHttp), com os cookies da sessão.
//
// As variáveis NEXT_PUBLIC_* são substituídas no build; por isso aparecem escritas
// por extenso.
export const SITE_ORIGIN="https://approvamais.pt";

export const PACKAGED_APP=process.env.NEXT_PUBLIC_APP_SHELL==="packaged";

// Servidor da API para a app empacotada. Tem de ser um endereço diferente da
// origem da app (https://approvamais.pt no Android, para manter os dados locais dos
// testadores): pedidos para a origem da própria app ficam dentro da app.
export const APP_API_ORIGIN=PACKAGED_APP
  ?String(process.env.NEXT_PUBLIC_APP_API_ORIGIN||"").replace(/\/+$/u,"")
  :"";

// Caminho da API ("/api/...") → endereço a usar em fetch(). No site fica igual.
export function apiUrl(path){
  const value=String(path||"");
  if(!value.startsWith("/api/"))throw new Error(`apiUrl: caminho inesperado ${value}`);
  return `${APP_API_ORIGIN}${value}`;
}

// Versão do código dentro da app (commit e data do build), para os testadores a
// indicarem nos reportes. Vazio no site.
export const APP_BUILD_LABEL=PACKAGED_APP?String(process.env.NEXT_PUBLIC_APP_BUILD||""):"";

// Há login? No site, só com o Neon Auth configurado; na app empacotada, o login
// passa sempre pelo servidor (/api/auth).
export function cloudAuthAvailable(){
  return PACKAGED_APP?!!APP_API_ORIGIN:!!process.env.NEXT_PUBLIC_NEON_AUTH_URL;
}

// Na app empacotada não existe a página /eliminar-conta (fica no site). Depois de
// o servidor confirmar a eliminação, a app volta ao início e mostra o aviso uma vez.
export const ACCOUNT_DELETED_NOTICE_KEY="approva-account-deleted-notice";

// Marca dos pedidos da app empacotada ao servidor. Os pedidos nativos não levam o
// cabeçalho Origin (o servidor recusa-os por proteção CSRF). O servidor aceita-os
// só com esta marca e sem Origin (app/lib/server/packagedAppRequest.js): um site
// de outro domínio não a consegue enviar, porque o browser exige autorização
// prévia (CORS) para cabeçalhos próprios e o servidor nunca a dá.
export const PACKAGED_APP_HEADER="X-APProva-App";
export const PACKAGED_APP_HEADER_VALUE="packaged";

function requestUrl(resource){
  if(typeof resource==="string")return resource;
  if(resource instanceof URL)return resource.href;
  return String(resource?.url||"");
}

// Acrescenta a marca a todos os pedidos para APP_API_ORIGIN, incluindo os do
// cliente do Neon Auth (que usa o fetch global). Não toca nos outros pedidos.
export function installPackagedApiFetch(win,apiOrigin=APP_API_ORIGIN){
  if(!win?.fetch||!apiOrigin||win.__approvaPackagedFetch)return false;
  const original=win.fetch;
  const prefix=`${apiOrigin}/`;
  // Sempre com a janela como "this": fetch nativo chamado como método de outro
  // objeto dá "Illegal invocation".
  win.fetch=function approvaPackagedFetch(resource,options){
    if(!requestUrl(resource).startsWith(prefix))return original.call(win,resource,options);
    const headers=new Headers(options?.headers??(resource instanceof Request?resource.headers:undefined));
    headers.set(PACKAGED_APP_HEADER,PACKAGED_APP_HEADER_VALUE);
    return original.call(win,resource,{...(options||{}),headers});
  };
  win.__approvaPackagedFetch=true;
  return true;
}

if(PACKAGED_APP&&typeof window!=="undefined")installPackagedApiFetch(window);
