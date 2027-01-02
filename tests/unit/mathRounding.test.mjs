import {describe,expect,it} from "vitest";
import {grade,pauseBetweenTests} from "./mathGradingHelpers.mjs";
import {MATH_ROUNDING} from "../../app/data/mathRounding.js";
import {stepFeedback} from "../../app/lib/constructedResponse.js";
import {STEP_QUESTIONS,questionWith} from "./mathQuestions.fixture.mjs";

pauseBetweenTests();

// Critérios gerais da prova 635 (IAVE, 2026), por palavras nossas: um resultado final com outro número de casas, ou mal
// arredondado, tira 1 ponto a essa etapa (situação 15); uma conta intermédia, 1 ponto ao total (situação 11); uma
// aproximação usada onde não devia deixa a etapa e as que dependem dela em metade (situação 14).
const E="CRV2-12EXPL-MOD-STEPS-1",A="MFE1-11PE-ANGULO",P="MFE1-12IE-PROPORCAO";
const angle=text=>`u·v=2-2+4=4\n‖u‖=√9=3, ‖v‖=√9=3\ncosθ=4/9\n${text}`,share=(ep,me,lower,upper)=>`p=150/600=0,25\n√(0,25×0,75/600)=${ep}\nME=1,96×${ep}=${me}\n0,25-${me}=${lower}\n0,25+${me}=${upper}`;

describe("os arredondamentos que o enunciado pede",()=>{
  it("todas as perguntas que pedem um arredondamento têm as suas regras, e o valor por arredondar bate certo",()=>{
    const asks=STEP_QUESTIONS.filter(({q})=>/arredond|casas?\s+decima|[àa]s\s+(?:unidades|d[ée]cimas|cent[ée]simas|mil[ée]simas)/iu.test(q)).map(({id})=>id);
    expect(asks.sort()).toEqual(Object.keys(MATH_ROUNDING).sort());
    for(const [id,{final}] of Object.entries(MATH_ROUNDING))for(const [step,value] of Object.entries(final.values)){
      const spec=questionWith(id).response.steps.find(row=>row.id===step);
      expect(Number(value.toFixed(final.decimals)),`${id}/${step}`).toBe(spec.value);
    }
  });
  it.each([
    [E,35,"P(5)=1000×1,07^5≈1403"],[E,35,"P(5)=1000×1,07^5=1402,55≈1403"],[E,35,"P(5)=1000×1,07^5=1402,55. A população é cerca de 1403"],[E,35,"P(5)=1000×1,4026=1402,6≈1403"],
    // Situação 15: outras casas decimais, ou mal arredondado.
    [E,34,"P(5)=1000×1,07^5=1402,55"],[E,34,"P(5)=1000×1,07^5≈1402"],[E,34,"P(5)=1000×1,07^5=1402,55≈1402"],[E,34,"P(5)=1000×1,07^5=1402,55≈1400"],[E,34,"P(5)=1000×1,07^5=1402,55\narredondando: 1402"],
    // Situação 14: 1,07⁵ é 1,40255…, e com 1,4 o resultado já não é o mesmo.
    [E,22,"P(5)=1000×1,07^5=1000×1,4=1400"],
    // Situação 3: só o resultado, arredondado ou não.
    [E,0,"1403"],[E,0,"1402,55"],
    [A,15,angle("θ=63,6°")],[A,15,angle("θ=cos⁻¹(4/9)=63,61°≈63,6°")],[A,14,angle("θ=63,61°")],[A,14,angle("θ=64°")],[A,14,angle("θ=63,7°")],[A,11,angle("θ=53°")],
    // Situação 10: falta só a passagem final. Situação 12: não está na forma pedida. Situação 18: a igualdade está mal.
    [A,14,angle("θ=cos⁻¹(4/9)")],[A,14,angle("θ=1,11 rad")],[A,14,angle("").replace("4/9\n","4/9=63,6°")],
    [A,13,angle("θ=63,9°").replace("4/9","4/9=0,44")],
    [P,15,share("0,0177","0,0347","0,215","0,285")],[P,15,share("0,017678","0,034649","0,215","0,285")],
    // Os dois extremos são um resultado só: desconta-se uma vez.
    [P,14,share("0,0177","0,0347","0,2153","0,2847")],[P,14,share("0,0177","0,0347","0,22","0,28")],
    // Situação 11: as contas intermédias pedem-se com quatro casas.
    [P,14,share("0,018","0,0353","0,215","0,285")],[P,14,share("0,0177","0,035","0,215","0,285")],[P,13,share("0,018","0,0353","0,2147","0,2853")]
  ])("%s: %i pontos",(id,points,text)=>{expect([text,grade(id,text).points]).toEqual([text,points])});
  it("diz ao aluno o que falhou e quanto custa",()=>{
    const said=(id,text,step)=>stepFeedback(grade(id,text).stepResults.find(row=>row.stepId===step));
    expect(said(E,"P(5)=1000×1,07^5=1402,55","rounded")).toBe("O caminho está certo, mas «1402,55» não está arredondado às unidades, como se pede. Perdes 1 ponto, como no exame nacional.");
    expect(said(E,"P(5)=1000×1,07^5=1402,55≈1402","rounded")).toBe("O caminho está certo, mas «1402» está mal arredondado. Perdes 1 ponto, como no exame nacional.");
    expect(said(P,share("0,018","0,0353","0,215","0,285"),"standardError")).toBe("O resultado está certo, mas «0,018» não tem as 4 casas decimais que se pedem nos cálculos intermédios. Perdes 1 ponto no total da pergunta, como no exame nacional.");
    expect(said(E,"P(5)=1000×1,07^5=1000×1,4=1400","raw")).toBe("Arredondaste cedo de mais, e isso mudou o resultado. No exame nacional, deixa a etapa em metade dos pontos, no máximo.");
  });
  it("nas caixas de cada etapa vale o mesmo",()=>{
    expect(grade(E,{steps:{substitution:"P(5)=1000×1,07^5",raw:"1402,55",rounded:"1402,55"}}).points).toBe(34);
    expect(grade(E,{steps:{substitution:"P(5)=1000×1,07^5",raw:"1402,55",rounded:"1403"}}).points).toBe(35);
    // Duas respostas diferentes na mesma caixa continuam a não valer.
    expect(grade(E,{steps:{substitution:"P(5)=1000×1,07^5",raw:"1402,55",rounded:"1403\n987"}}).points).toBe(22);
  });
});
