// Teclado do telemóvel aberto num campo de escrita (pedido do product owner,
// 2026-12-01). Com o teclado aberto, a barra de ação colada ao fundo tapava o fim
// do campo — exatamente onde está o cursor. Enquanto o teclado está aberto, a
// <html> recebe a classe «keyboardOpen» e a barra deixa de flutuar: volta ao seu
// lugar, logo a seguir ao campo, e continua alcançável com scroll.
import {useEffect} from "react";

// Campos que abrem o teclado do sistema (os que pedem inputmode="none" não abrem).
const EDITABLE='textarea, input:not([type]), input[type="text"], input[type="search"], input[type="email"], input[type="number"], input[type="tel"], input[type="url"], input[type="password"], [contenteditable="true"]';
export const KEYBOARD_OPEN_CLASS="keyboardOpen";
// O teclado ocupa pelo menos ~20% da altura: abaixo disso não é teclado.
export const KEYBOARD_SHRINK_RATIO=0.8;
// Ao tocar num botão, o campo perde o foco a meio do toque. Se a barra voltasse logo a flutuar, o botão
// saía de debaixo do dedo e o toque perdia-se: nos exames de Português, com a barra fixa ao fundo, o
// primeiro toque em «Seguinte» não fazia nada. A barra só volta a flutuar depois de o toque acabar.
export const KEYBOARD_CLOSE_DELAY_MS=250;

export function isTextEntry(element){
  return !!element&&typeof element.matches==="function"&&element.matches(EDITABLE)
    &&!element.disabled&&!element.readOnly&&element.getAttribute?.("inputmode")!=="none";
}

// Regra pura (testada à parte): há um campo de escrita focado e
// - a área visível encolheu face à altura normal deste ecrã (teclado), ou
// - o aparelho é tátil (o teclado do sistema abre ao focar, mesmo que o browser
//   não reduza a área visível).
export function keyboardLikelyOpen({focusedTextEntry,viewportHeight,baselineHeight,coarsePointer}){
  if(!focusedTextEntry)return false;
  if(Number.isFinite(baselineHeight)&&baselineHeight>0&&Number.isFinite(viewportHeight)&&viewportHeight<baselineHeight*KEYBOARD_SHRINK_RATIO)return true;
  return !!coarsePointer;
}

let installs=0;
let teardown=null;

function install(){
  const win=globalThis.window;
  if(!win||!win.document)return ()=>{};
  const root=win.document.documentElement;
  const viewport=()=>win.visualViewport?.height||win.innerHeight;
  // Altura «sem teclado», por largura (rodar o telemóvel muda a referência).
  let baseline={width:win.innerWidth,height:Math.max(win.innerHeight,viewport())};
  const coarse=()=>{try{return win.matchMedia("(pointer: coarse)").matches}catch{return false}};
  const update=()=>{
    if(win.innerWidth!==baseline.width)baseline={width:win.innerWidth,height:Math.max(win.innerHeight,viewport())};
    const focused=isTextEntry(win.document.activeElement);
    // Sem campo focado, a altura atual passa a ser a referência (teclado fechado).
    if(!focused)baseline.height=Math.max(baseline.height,win.innerHeight,viewport());
    const open=keyboardLikelyOpen({focusedTextEntry:focused,viewportHeight:viewport(),baselineHeight:baseline.height,coarsePointer:coarse()});
    root.classList.toggle(KEYBOARD_OPEN_CLASS,open);
  };
  let timer=null;
  const deferred=()=>{win.clearTimeout(timer);timer=win.setTimeout(()=>{timer=null;update()},KEYBOARD_CLOSE_DELAY_MS)};
  const onFocusIn=event=>isTextEntry(event.target)?update():deferred();
  // O teclado a fechar também muda a altura: enquanto se espera pelo fim do toque, não conta.
  const onResize=()=>{if(timer===null)update()};
  win.document.addEventListener("focusin",onFocusIn);
  win.document.addEventListener("focusout",deferred);
  win.addEventListener("resize",onResize);
  win.visualViewport?.addEventListener("resize",onResize);
  update();
  return ()=>{
    win.clearTimeout(timer);
    win.document.removeEventListener("focusin",onFocusIn);
    win.document.removeEventListener("focusout",deferred);
    win.removeEventListener("resize",onResize);
    win.visualViewport?.removeEventListener("resize",onResize);
    root.classList.remove(KEYBOARD_OPEN_CLASS);
  };
}

// Pode ser usado por vários ecrãs ao mesmo tempo: instala uma única vez.
export function useKeyboardAwareness(){
  useEffect(()=>{
    if(installs++===0)teardown=install();
    return ()=>{if(--installs===0&&teardown){teardown();teardown=null}};
  },[]);
}
