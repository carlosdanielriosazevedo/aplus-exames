import {describe,it,expect} from "vitest";
import {PHYSICS_CHEMISTRY_A_EXAM2_CONSTRUCTED} from "../../app/data/physicsChemistryExamModel2.js";
import {gradePhysicsChemistryStepwise} from "../../app/lib/physicsChemistryStepwiseGrader.js";
import {evaluateFormula} from "../../app/lib/physicsProcess.js";
import {physicsChemistryConstructedItemById} from "../../app/data/physicsChemistryConstructed.js";

// Segunda revisão por IA do Modelo 2 (PR #548, 2026-12-05): cada caso de FQ A
// reportado é reproduzido aqui com a resposta exata do revisor. Desde 2026-12-31 as cotações seguem os
// critérios gerais da prova 715: 12 pontos por problema, e uma relação sem a conta à vista só conta com
// o resultado certo. Onde isso muda o resultado, o caso di-lo.
const item=id=>PHYSICS_CHEMISTRY_A_EXAM2_CONSTRUCTED.find(row=>row.id===id);
const grade=(id,steps)=>gradePhysicsChemistryStepwise(item(id),{steps});
const statuses=result=>result.steps.map(step=>step.status);

const ELEM={n:{work:"n=m/M",result:"0,500",unit:"mol"},N:{work:"N=n×NA",result:"3,01×10²³",unit:"moléculas"},NH:{work:"N(H)=2N",result:"6,02×10²³",unit:"átomos"}};
const ENE={Q:{work:"Q=mcΔT",result:"4,18×10⁴",unit:"J"},E:{work:"E=P×Δt",result:"5,00×10⁴",unit:"J"},eta:{work:"η=Q/E×100",result:"83,6",unit:"%"}};
// Desde 2026-12-06, g=9,80 m s⁻² (tabela de constantes da prova 715 de 2027); o revisor
// usou g=10 m s⁻² e 100 J. Os casos mantêm a mesma forma, com os valores novos.
const MEC={t:{work:"h=1/2gt^2",result:"2,02",unit:"s"},v:{work:"v=gt",result:"19,8",unit:"m/s"},Ec:{work:"Ec=1/2mv^2",result:"98,0",unit:"J"}};
const EQ={nh3:{work:"c=n/V",result:"0,400",unit:"mol dm-3"},n2:{work:"(1,00-0,400)/2,00",result:"0,300",unit:"mol dm-3"},h2:{work:"(3,00-1,20)/2,00",result:"0,900",unit:"mol dm-3"},Kc:{work:"Kc=[NH3]^2/([N2][H2]^3)",result:"0,732",unit:""}};

describe("FQ A · Modelo 2 · enunciados corrigidos",()=>{
  it("#9 pede a quantidade de matéria e #13 dá os dados com 3 algarismos significativos",()=>{
    expect(item("FQA-FE2-C-ELEM-01").prompt).toContain("quantidade de matéria de água");
    expect(item("FQA-FE2-C-ENE-01").prompt).toContain("5,00×10² W");
    expect(item("FQA-FE2-C-ENE-01").prompt).toContain("1,00×10² s");
    expect(item("FQA-FE2-C-ENE-01").prompt).toContain("em percentagem");
    expect(item("FQA-FE2-C-ELEM-01").steps.find(step=>step.id==="NH").label).toContain("hidrogénio (H)");
  });
});

describe("FQ A · Modelo 2 · casos do revisor",()=>{
  it("#10 a contagem de átomos sem unidade escrita não perde pontos; uma unidade errada continua a perder",()=>{
    const blank=grade("FQA-FE2-C-ELEM-01",{...ELEM,N:{...ELEM.N,unit:""},NH:{work:"N(H)=2N",result:"6,02×10²³",unit:""}});
    expect(blank.provisionalPoints).toBe(12);
    expect(grade("FQA-FE2-C-ELEM-01",{...ELEM,NH:{...ELEM.NH,unit:"átomos de H"}}).provisionalPoints).toBe(12);
    const wrong=grade("FQA-FE2-C-ELEM-01",{...ELEM,NH:{...ELEM.NH,unit:"mol"}});
    expect(wrong.type2Count).toBe(1);
    expect(wrong.provisionalPoints).toBe(10);
  });

  it("#11 reconhece N=n×N_A e N=n×NA",()=>{
    for(const work of ["N=n×N_A","N = n × N_A","N=n·NA","N = 0,500 × 6,02×10²³","N = n × NA = 0,500 × 6,02x10^23 = 3,01x10^23"]){
      const result=grade("FQA-FE2-C-ELEM-01",{...ELEM,N:{...ELEM.N,work}});
      expect(result.requiresReview,work).toBe(false);
      expect(result.provisionalPoints,work).toBe(12);
    }
  });

  it("#12 η escrito como razão (0,836) é erro de apresentação, não de cálculo",()=>{
    const result=grade("FQA-FE2-C-ENE-01",{...ENE,eta:{work:"η=Q/E",result:"0,836",unit:""}});
    expect(result.steps[2].status).toBe("presentation-error");
    expect(result.type1Count).toBe(0);
    expect(result.type2Count).toBe(1);
    expect(result.provisionalPoints).toBe(10);
    // «0,836 %» é o mesmo engano: falta multiplicar por 100 (tipo 2, como qualquer conversão em falta).
    const percent=grade("FQA-FE2-C-ENE-01",{...ENE,eta:{work:"η=Q/E",result:"0,836",unit:"%"}});
    expect(percent.steps[2].status).toBe("presentation-error");
    expect(percent.provisionalPoints).toBe(10);
  });

  it("#14 um rendimento de 120 % não recebe crédito de propagação",()=>{
    const result=grade("FQA-FE2-C-ENE-01",{Q:{work:"Q=mcΔT=0,400×4180×25,0",result:"60000",unit:"J"},E:{work:"E=PΔt",result:"50000",unit:"J"},eta:{work:"η=Q/E×100",result:"120",unit:"%"}});
    expect(statuses(result)).toEqual(["numeric-error","correct","physically-invalid"]);
    expect(result.steps[2].points).toBe(0);
    expect(result.provisionalPoints).toBe(12-5-1);
  });

  it("#15 «Ec=Ep=0 no ponto de chegada» com o valor certo deixa de receber 12/12",()=>{
    const result=grade("FQA-FE2-C-MEC-01",{...MEC,Ec:{work:"Ec=Ep=0 no ponto de chegada",result:"98,0",unit:"J"}});
    expect(result.provisionalPoints).toBe(null);
    expect(result.requiresReview).toBe(true);
    // Uma cadeia que termina noutro valor tem um erro, mesmo com o resultado certo ao lado.
    const contradiction=grade("FQA-FE2-C-MEC-01",{...MEC,Ec:{work:"Ec = mgh = 0",result:"98,0",unit:"J"}});
    expect(contradiction.steps[2].status).toBe("numeric-error");
    expect(contradiction.provisionalPoints).toBe(11);
    // As formas corretas da conservação da energia continuam a valer a cotação toda.
    for(const work of ["Ec,f = Epg,i = mgh","ΔEc = −ΔEpg","Ec = mgh = 0,500 × 9,80 × 20,0 = 98,0 J","Pela conservação da energia mecânica, Ec = mgh","Ec = mgh = 9,80x10^1 J","Ec = mgh = 9,80 × 10¹ J"]){
      expect(grade("FQA-FE2-C-MEC-01",{...MEC,Ec:{work,result:"98,0",unit:"J"}}).provisionalPoints,work).toBe(12);
    }
  });

  it("#16 um fator a mais na expressão de Kc não passa; o × explícito passa",()=>{
    const extra=grade("FQA-FE2-C-EQ-01",{...EQ,Kc:{work:"Kc=[NH₃]²/([N₂][H₂]³) × 10",result:"0,732",unit:""}});
    expect(extra.provisionalPoints).toBe(null);
    expect(extra.requiresReview).toBe(true);
    for(const work of ["Kc=[NH₃]²/([N₂]×[H₂]³)","Kc = [NH3]^2 / ([N2] × [H2]^3)","Kc=[NH₃]²/([N₂][H₂]³)"]){
      const result=grade("FQA-FE2-C-EQ-01",{...EQ,Kc:{work,result:"0,732",unit:""}});
      expect(result.requiresReview,work).toBe(false);
      expect(result.provisionalPoints,work).toBe(12);
    }
  });

  it("#17 só a expressão de Kc e o valor, sem concentrações, não dá pontos",()=>{
    const result=grade("FQA-FE2-C-EQ-01",{Kc:{work:"Kc=[NH3]^2/([N2][H2]^3)",result:"0,732",unit:""}});
    expect(result.steps[3].status).toBe("dependency-missing");
    expect(result.provisionalPoints).toBe(0);
    // Com a substituição feita na própria etapa, o cálculo fica demonstrado.
    const substituted=grade("FQA-FE2-C-EQ-01",{Kc:{work:"Kc = 0,400²/(0,300×0,900³)",result:"0,732",unit:""}});
    expect(substituted.steps[3].status).toBe("correct");
    expect(substituted.provisionalPoints).toBe(3);
  });

  it("#18 converte unidades equivalentes e penaliza unidades de outra grandeza",()=>{
    expect(grade("FQA-FE2-C-ENE-01",{...ENE,Q:{work:"Q=mcΔT",result:"41,8",unit:"kJ"}}).provisionalPoints).toBe(12);
    expect(grade("FQA-FE2-C-MEC-01",{...MEC,Ec:{work:"Ec=1/2mv^2",result:"0,0980",unit:"kJ"}}).provisionalPoints).toBe(12);
    expect(grade("FQA-FE2-C-EQ-01",{...EQ,nh3:{work:"c=n/V",result:"400",unit:"mol m⁻³"}}).provisionalPoints).toBe(12);
    const watts=grade("FQA-FE2-C-ENE-01",{...ENE,Q:{work:"Q=mcΔT",result:"41800",unit:"W"},E:{work:"E=PΔt",result:"50000",unit:"W"}});
    expect(watts.steps.slice(0,2).map(step=>step.status)).toEqual(["unit-error","unit-error"]);
    expect(watts.provisionalPoints).toBe(12-4);
  });

  it("#19 propagação a partir de qualquer etapa demonstrada",()=>{
    const eta=grade("FQA-FE2-C-ENE-01",{...ENE,E:{work:"E=PΔt=500×100",result:"60000",unit:"J"},eta:{work:"η=Q/E×100",result:"69,7",unit:"%"}});
    expect(statuses(eta)).toEqual(["correct","numeric-error","follow-through"]);
    expect(eta.provisionalPoints).toBe(11);
    const ec=grade("FQA-FE2-C-MEC-01",{...MEC,v:{work:"v=gt=9,80×2,02",result:"18,0",unit:"m/s"},Ec:{work:"Ec=1/2mv^2",result:"81,0",unit:"J"}});
    expect(statuses(ec)).toEqual(["correct","numeric-error","follow-through"]);
    expect(ec.provisionalPoints).toBe(11);
    const kc=grade("FQA-FE2-C-EQ-01",{...EQ,n2:{work:"(1,00-0,400)/2,00",result:"0,400",unit:"mol dm-3"},Kc:{work:"Kc=[NH3]^2/([N2][H2]^3)",result:"0,549",unit:""}});
    expect(statuses(kc)).toEqual(["correct","numeric-error","correct","follow-through"]);
    expect(kc.provisionalPoints).toBe(11);
  });

  it("#20 um símbolo isolado não demonstra o método",()=>{
    const cases=[
      ["FQA-FE2-C-ELEM-01",{...ELEM,n:{work:"n",result:"0,500",unit:"mol"}}],
      ["FQA-FE2-C-ENE-01",{...ENE,Q:{work:"Q",result:"41800",unit:"J"}}],
      ["FQA-FE2-C-MEC-01",{...MEC,t:{work:"t",result:"2,02",unit:"s"}}],
      ["FQA-FE2-C-EQ-01",{...EQ,Kc:{work:"Kc",result:"0,732",unit:""}}]
    ];
    // Sem cálculos, a etapa vale zero; as seguintes contam, porque o valor está certo.
    for(const [id,steps] of cases){
      const result=grade(id,steps),empty=result.steps.find(step=>step.status==="process-missing");
      expect(empty,id).toBeTruthy();
      expect(result.provisionalPoints,id).toBe(12-empty.maxPoints);
    }
  });
});

describe("FQ A · corretor por etapas · regras gerais",()=>{
  it("as resoluções completas e certas continuam a valer a cotação toda",()=>{
    for(const [id,steps] of [["FQA-FE2-C-ELEM-01",ELEM],["FQA-FE2-C-ENE-01",ENE],["FQA-FE2-C-MEC-01",MEC],["FQA-FE2-C-EQ-01",EQ]]){
      const result=grade(id,steps);
      expect(result.requiresReview,id).toBe(false);
      expect(result.provisionalPoints,id).toBe(item(id).maxPoints);
    }
  });

  it("uma unidade errada numa etapa intermédia do banco continua a não ser verificada se a política não a define",()=>{
    const bank=physicsChemistryConstructedItemById("FQA-C-ELEM-01");
    const result=gradePhysicsChemistryStepwise(bank,{steps:{n:{work:"n=m/M",result:"0,200",unit:""},N:{work:"N=n×NA",result:"1,204×10^23",unit:""}}});
    expect(result.provisionalPoints).toBe(12);
  });

  it("o avaliador das fórmulas dos modelos só conhece números, grandezas, operações e sqrt",()=>{
    expect(evaluateFormula("Q/E*100",{Q:41800,E:50000})).toBeCloseTo(83.6,10);
    expect(evaluateFormula("nh3^2/(n2*h2^3)",{nh3:0.4,n2:0.3,h2:0.9})).toBeCloseTo(0.7316,4);
    expect(evaluateFormula("-2^2",{})).toBe(-4);
    expect(evaluateFormula("sqrt(2*10*20)",{})).toBe(20);
    expect(evaluateFormula("x*2",{})).toBeNaN();
  });
});
