import {describe,expect,it} from "vitest";
import {keyboardLikelyOpen,isTextEntry} from "../../app/lib/keyboardAwareness.js";
import {feedbackScrollTarget} from "../../app/lib/revealFeedback.js";

// Pedido do product owner (2026-12-01): com o teclado aberto a barra de ação não
// pode tapar o campo; depois de Responder, a página desce até à correção só se ela
// estiver fora do ecrã.

describe("teclado aberto num campo de escrita",()=>{
  it("só com um campo de escrita focado",()=>{
    expect(keyboardLikelyOpen({focusedTextEntry:false,viewportHeight:400,baselineHeight:844,coarsePointer:true})).toBe(false);
  });
  it("deteta o teclado pela área visível que encolheu",()=>{
    expect(keyboardLikelyOpen({focusedTextEntry:true,viewportHeight:508,baselineHeight:844,coarsePointer:false})).toBe(true);
    // Teclado fechado (ex.: botão «voltar» do Android) com o campo ainda focado.
    expect(keyboardLikelyOpen({focusedTextEntry:true,viewportHeight:844,baselineHeight:844,coarsePointer:false})).toBe(false);
    // Pequenas variações (barra do browser a esconder-se) não são teclado.
    expect(keyboardLikelyOpen({focusedTextEntry:true,viewportHeight:780,baselineHeight:844,coarsePointer:false})).toBe(false);
  });
  it("em ecrãs táteis, focar um campo de escrita conta como teclado aberto",()=>{
    expect(keyboardLikelyOpen({focusedTextEntry:true,viewportHeight:664,baselineHeight:664,coarsePointer:true})).toBe(true);
  });
  it("campos que não abrem o teclado do sistema não contam",()=>{
    const field=(tag,attrs={})=>({matches:selector=>selector.split(",").some(part=>{part=part.trim();if(part===tag)return true;const m=part.match(/^input\[type="(\w+)"\]$/);return tag==="input"&&m&&attrs.type===m[1]||(tag==="input"&&part==="input:not([type])"&&!attrs.type)}),getAttribute:name=>attrs[name]??null,disabled:!!attrs.disabled,readOnly:!!attrs.readOnly});
    expect(isTextEntry(field("textarea"))).toBe(true);
    expect(isTextEntry(field("input",{type:"text"}))).toBe(true);
    expect(isTextEntry(field("input",{type:"checkbox"}))).toBe(false);
    expect(isTextEntry(field("textarea",{disabled:true}))).toBe(false);
    expect(isTextEntry(field("input",{type:"text",inputmode:"none"}))).toBe(false);
    expect(isTextEntry(null)).toBe(false);
  });
});

describe("descer até ao início da correção",()=>{
  const base={scrollY:300,viewportHeight:844,topInset:60,bottomInset:76};
  it("não mexe quando o início da correção já está à vista",()=>{
    expect(feedbackScrollTarget({...base,top:400})).toBe(null);
    expect(feedbackScrollTarget({...base,top:60})).toBe(null);
  });
  it("desce quando a correção começa debaixo da barra ou abaixo do ecrã",()=>{
    // 844-76=768: com menos de 48 px visíveis antes da barra conta como fora do ecrã.
    expect(feedbackScrollTarget({...base,top:740})).toBe(300+740-60-12);
    expect(feedbackScrollTarget({...base,top:1600})).toBe(300+1600-60-12);
  });
  it("sobe quando a correção ficou escondida por baixo do cabeçalho",()=>{
    expect(feedbackScrollTarget({...base,top:20})).toBe(300+20-60-12);
    expect(feedbackScrollTarget({...base,scrollY:0,top:-10})).toBe(0);
  });
  it("sem medidas válidas, não faz nada",()=>{
    expect(feedbackScrollTarget({top:Number.NaN,viewportHeight:844})).toBe(null);
  });
});
