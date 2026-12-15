// Pedidos da app empacotada (Fase 2 do plano «app de topo»).
//
// A app Android/iOS fala com o servidor pelo canal nativo do telemóvel
// (CapacitorHttp). Esses pedidos não levam o cabeçalho Origin, que o servidor usa
// contra CSRF. A app marca-os com X-APProva-App: packaged (app/lib/appShell.js).
//
// Porque é seguro aceitar "sem Origin + marca":
// - Um browser envia sempre Origin num POST para outro domínio; aqui exige-se que
//   não haja Origin nenhum.
// - Um site de outro domínio não consegue enviar um cabeçalho próprio sem
//   autorização prévia (CORS); o servidor não tem CORS, por isso o browser bloqueia
//   o pedido antes de ele sair. Formulários HTML não enviam cabeçalhos próprios.
// - Fora do browser (curl, scripts), o Origin pode ser falsificado à vontade; a
//   proteção CSRF nunca serviu contra isso, só contra páginas no browser do aluno.
// Edge-safe: sem imports (usado pelo middleware).
export const PACKAGED_APP_HEADER="x-approva-app";
export const PACKAGED_APP_HEADER_VALUE="packaged";
// Origem que o Neon Auth já conhece (o site). Os pedidos de login da app usam-na.
export const PACKAGED_APP_TRUSTED_ORIGIN="https://approvamais.pt";

export function isPackagedAppRequest(headers){
  if(!headers?.get)return false;
  if(headers.get("origin"))return false;
  if(headers.get(PACKAGED_APP_HEADER)!==PACKAGED_APP_HEADER_VALUE)return false;
  const site=headers.get("sec-fetch-site");
  return !site||site==="same-origin"||site==="none";
}

// Cabeçalhos para o pedido de login da app chegar ao Neon Auth com uma origem
// conhecida. Nunca substitui um Origin que já exista. null = não mexer.
export function packagedAppAuthHeaders(headers){
  if(!isPackagedAppRequest(headers))return null;
  const next=new Headers(headers);
  next.set("origin",PACKAGED_APP_TRUSTED_ORIGIN);
  return next;
}
