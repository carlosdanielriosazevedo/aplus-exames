// Depois de «Responder», a correção é o que importa (pedido do product owner,
// 2026-12-01). Com a barra de ação fixa no fundo, «Próxima pergunta» fica sempre à
// mão e a correção podia ficar abaixo da dobra. Se o início da correção estiver
// fora da área visível, a página desce até ele; com prefers-reduced-motion, sem
// animação. Se já estiver à vista, nada mexe.
import {useEffect,useRef} from "react";
import {studyFeedback} from "./studyFeedback";

export const FEEDBACK_START_ATTRIBUTE="data-feedback-start";

// Certo ou errado, lido das classes da correção que todos os ecrãs já usam
// ("good"/"bad" em Matemática A e FQ A, "correct"/"incorrect" em Português).
// Respostas abertas sem nota (autoavaliação) não têm nenhuma: nem vibração nem som.
export function feedbackOutcome(element){
  const list=element?.classList;
  if(!list)return null;
  if(list.contains("good")||list.contains("correct"))return "correct";
  if(list.contains("bad")||list.contains("incorrect"))return "incorrect";
  return null;
}

// Regra pura (testada à parte). Devolve a posição de scroll pretendida, ou null
// quando o início da correção já está à vista entre o cabeçalho e a barra.
export function feedbackScrollTarget({top,scrollY=0,viewportHeight,topInset=0,bottomInset=0,minVisible=48,gap=12}){
  if(!Number.isFinite(top)||!Number.isFinite(viewportHeight))return null;
  const visibleTop=topInset;
  const visibleBottom=viewportHeight-bottomInset;
  if(top>=visibleTop&&top+minVisible<=visibleBottom)return null;
  return Math.max(0,Math.round(scrollY+top-topInset-gap));
}

function stuckHeight(element,edge,viewportHeight){
  if(!element)return 0;
  const style=globalThis.getComputedStyle?.(element);
  if(!style||style.display==="none"||style.visibility==="hidden")return 0;
  if(!["sticky","fixed"].includes(style.position))return 0;
  const rect=element.getBoundingClientRect();
  if(edge==="top")return rect.top<=1&&rect.bottom>0?rect.bottom:0;
  return rect.bottom>=viewportHeight-1&&rect.top<viewportHeight?viewportHeight-rect.top:0;
}

export function revealFeedbackStart(doc=globalThis.document,win=globalThis.window){
  const target=doc?.querySelector?.(`[${FEEDBACK_START_ATTRIBUTE}]`);
  if(!target||!win)return null;
  const viewportHeight=win.visualViewport?.height||win.innerHeight;
  const top=feedbackScrollTarget({
    top:target.getBoundingClientRect().top,
    scrollY:win.scrollY,
    viewportHeight,
    topInset:stuckHeight(doc.querySelector(".sessionTop, .focusTop"),"top",viewportHeight),
    bottomInset:stuckHeight(doc.querySelector(".questionActionBar"),"bottom",viewportHeight)
  });
  if(top===null)return null;
  let reduce=false;
  try{reduce=win.matchMedia("(prefers-reduced-motion: reduce)").matches}catch{}
  const behavior=reduce?"auto":"smooth";
  win.scrollTo({top,behavior});
  return {top,behavior};
}

// `shown`: há correção visível nesta pergunta. Só reage à passagem de «sem
// correção» para «com correção» (o aluno carregou em Responder); retomar uma
// pergunta que já tinha correção não mexe na página.
export function useRevealFeedback(shown){
  const previous=useRef(!!shown);
  useEffect(()=>{
    const was=previous.current;
    previous.current=!!shown;
    if(!shown||was||typeof window==="undefined")return;
    const frame=window.requestAnimationFrame(()=>{
      // Vibração/som da Fase 3 (só na app; respeita as definições do aluno).
      const outcome=feedbackOutcome(document.querySelector(`[${FEEDBACK_START_ATTRIBUTE}]`));
      if(outcome)studyFeedback(outcome);
      revealFeedbackStart();
    });
    return ()=>window.cancelAnimationFrame(frame);
  },[shown]);
}
