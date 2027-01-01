import {describe,it,expect} from "vitest";
import {PHYSICS_CHEMISTRY_A_FULL_EXAM_2_BLUEPRINT as bp,PHYSICS_CHEMISTRY_A_EXAM2_CONSTRUCTED} from "../../app/data/physicsChemistryExamModel2.js";
import {PHYSICS_CHEMISTRY_A_FULL_EXAM_BLUEPRINT} from "../../app/data/physicsChemistryExamBlueprint.js";
import {PHYSICS_CHEMISTRY_A_FULL_EXAMS,physicsChemistryFullExamByExamId} from "../../app/data/physicsChemistryExams.js";
import {PHYSICS_CHEMISTRY_A_MINI_EXAMS} from "../../app/data/physicsChemistryMiniExams.js";
import {PHYSICS_CHEMISTRY_A_ITEMS,PHYSICS_CHEMISTRY_A_DOMAINS,physicsChemistryItemById} from "../../app/data/physicsChemistryFoundation.js";
import {PHYSICS_CHEMISTRY_A_EXTRA_FULL_EXAM_ROUTES} from "../../app/lib/physicsChemistryFullExamDraft.js";
import {gradePhysicsChemistryResponse} from "../../app/lib/physicsChemistryEngine.js";

const rows=[...bp.mandatoryItems,...bp.optionalItems];
const ids=rows.map(row=>row.id);
const newItem=id=>PHYSICS_CHEMISTRY_A_EXAM2_CONSTRUCTED.find(item=>item.id===id);
const stepValue=(id,stepId)=>newItem(id).steps.find(step=>step.id===stepId).value;

describe("Exame Completo de FQ A · Modelo 2 · estrutura",()=>{
  it("15 obrigatórios (160 pontos) + 8 opcionais, contam os 4 melhores (40 pontos)",()=>{
    expect(bp.id).toBe("fqa-715-sim-2");
    expect(bp.mandatoryItems).toHaveLength(15);
    expect(bp.optionalItems).toHaveLength(8);
    expect(bp.mandatoryItems.reduce((sum,row)=>sum+row.examPoints,0)).toBe(160);
    expect([...bp.optionalItems].map(row=>row.examPoints).sort((a,b)=>b-a).slice(0,bp.optionalCounted).reduce((a,b)=>a+b,0)).toBe(40);
    expect([bp.durationMinutes,bp.toleranceMinutes,bp.totalPoints]).toEqual([120,30,200]);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it("os obrigatórios cobrem os sete domínios de 10.º e 11.º",()=>{
    expect(new Set(bp.mandatoryItems.map(row=>row.domain))).toEqual(new Set(PHYSICS_CHEMISTRY_A_DOMAINS.map(row=>row.id)));
    expect(new Set(rows.map(row=>row.year))).toEqual(new Set(["10.º","11.º"]));
  });
  it("não repete nenhum item do Modelo 1 nem dos Mini-exames",()=>{
    const used=new Set([
      ...[...PHYSICS_CHEMISTRY_A_FULL_EXAM_BLUEPRINT.mandatoryItems,...PHYSICS_CHEMISTRY_A_FULL_EXAM_BLUEPRINT.optionalItems].map(row=>row.id),
      ...PHYSICS_CHEMISTRY_A_MINI_EXAMS.flatMap(model=>model.items.map(row=>row.id))
    ]);
    expect(ids.filter(id=>used.has(id))).toEqual([]);
  });
  it("os itens novos são originais, só de exame, e não entram no Treino",()=>{
    expect(PHYSICS_CHEMISTRY_A_EXAM2_CONSTRUCTED).toHaveLength(4);
    for(const item of PHYSICS_CHEMISTRY_A_EXAM2_CONSTRUCTED){
      expect(item.contexts).toEqual(["full_exam"]);
      expect(item.reviewStatus).toBe("prototype");
      expect(item.sourceOrigin).toBe("original");
      expect(physicsChemistryItemById(item.id)).toBeFalsy();
      expect(PHYSICS_CHEMISTRY_A_ITEMS.some(row=>row.id===item.id)).toBe(false);
      expect(item.steps.reduce((sum,step)=>sum+step.points,0)).toBe(item.maxPoints);
    }
  });
  it("o registo de modelos coincide com as rotas usadas para detetar rascunhos",()=>{
    expect(PHYSICS_CHEMISTRY_A_FULL_EXAMS.map(row=>[row.examId,row.route])).toEqual([["fqa-full-715","physicsChemistryExam"],...PHYSICS_CHEMISTRY_A_EXTRA_FULL_EXAM_ROUTES]);
    expect(physicsChemistryFullExamByExamId("fqa-full-715-2").blueprint).toBe(bp);
    expect(physicsChemistryFullExamByExamId("fqa-full-715").blueprint).toBe(PHYSICS_CHEMISTRY_A_FULL_EXAM_BLUEPRINT);
  });
});

describe("Exame Completo de FQ A · Modelo 2 · cálculo independente dos itens novos",()=>{
  it("9,00 g de água",()=>{
    const n=9.00/18.0,N=n*6.02e23;
    expect(stepValue("FQA-FE2-C-ELEM-01","n")).toBeCloseTo(n,10);
    expect(stepValue("FQA-FE2-C-ELEM-01","N")/N).toBeCloseTo(1,10);
    expect(stepValue("FQA-FE2-C-ELEM-01","NH")/(2*N)).toBeCloseTo(1,10);
  });
  it("aquecedor de imersão: energia útil, energia fornecida e rendimento",()=>{
    const Q=0.400*4.18e3*(43.0-18.0),E=500*100;
    expect(stepValue("FQA-FE2-C-ENE-01","Q")).toBeCloseTo(Q,6);
    expect(stepValue("FQA-FE2-C-ENE-01","E")).toBe(E);
    expect(Math.round(Q/E*1000)/10).toBe(stepValue("FQA-FE2-C-ENE-01","eta"));
  });
  it("queda livre de 20,0 m com g=9,80 m s⁻² (tabela de constantes da prova 715 de 2027)",()=>{
    const t=Math.sqrt(2*20.0/9.80),v=9.80*t;
    // Valores com 3 algarismos significativos, como os dados.
    expect(stepValue("FQA-FE2-C-MEC-01","t")).toBe(Number(t.toPrecision(3)));
    expect(stepValue("FQA-FE2-C-MEC-01","v")).toBe(Number(v.toPrecision(3)));
    // Conservação da energia mecânica: Ec no solo = mgh = ½mv².
    expect(stepValue("FQA-FE2-C-MEC-01","Ec")).toBeCloseTo(0.500*9.80*20.0,10);
    expect(0.5*0.500*v*v).toBeCloseTo(0.500*9.80*20.0,10);
  });
  it("síntese do amoníaco: concentrações de equilíbrio e Kc",()=>{
    const V=2.00,nNH3=0.800,nN2=1.00-nNH3/2,nH2=3.00-3*nNH3/2;
    const c={nh3:nNH3/V,n2:nN2/V,h2:nH2/V};
    for(const key of ["nh3","n2","h2"])expect(stepValue("FQA-FE2-C-EQ-01",key)).toBeCloseTo(c[key],10);
    const Kc=c.nh3**2/(c.n2*c.h2**3);
    expect(Math.abs(Kc-stepValue("FQA-FE2-C-EQ-01","Kc"))).toBeLessThan(0.001);
  });
});

// Resoluções completas e certas (como um aluno as escreve) para todos os itens por etapas do Modelo 2.
const PERFECT={
  "FQA-FE2-C-ELEM-01":{n:{work:"n=m/M",result:"0,500",unit:"mol"},N:{work:"N=n×NA",result:"3,01×10²³",unit:"moléculas"},NH:{work:"N(H)=2N",result:"6,02×10^23",unit:"átomos"}},
  "FQA-FE2-C-ENE-01":{Q:{work:"Q=mcΔT",result:"4,18×10⁴",unit:"J"},E:{work:"E=P×Δt",result:"5,00×10⁴",unit:"J"},eta:{work:"η=Q/E×100",result:"83,6",unit:"%"}},
  "FQA-FE2-C-MEC-01":{t:{work:"h=1/2gt^2",result:"2,02",unit:"s"},v:{work:"v=gt",result:"19,8",unit:"m/s"},Ec:{work:"Ec=1/2mv^2",result:"98,0",unit:"J"}},
  "FQA-FE2-C-EQ-01":{nh3:{work:"c=n/V",result:"0,400",unit:"mol dm-3"},n2:{work:"(1,00-0,400)/2,00",result:"0,300",unit:"mol dm-3"},h2:{work:"(3,00-1,20)/2,00",result:"0,900",unit:"mol dm-3"},Kc:{work:"Kc=[NH3]^2/([N2][H2]^3)",result:"0,732",unit:""}},
  "FQA-W3-C-AQ-01":{n:{work:"n=c×V",result:"2,040×10⁻³",unit:"mol"},c:{work:"c=n/V",result:"0,0816",unit:"mol dm⁻³"}},
  "FQA-C-AQ-01":{h:{work:"[H3O+]=10^-pH",result:"3,98×10⁻⁴",unit:"mol dm⁻³"},oh:{work:"[OH-]=Kw/[H3O+]",result:"2,51×10⁻¹¹",unit:"mol dm⁻³"}}
};

describe("Exame Completo de FQ A · Modelo 2 · correção por etapas",()=>{
  it("uma resolução completa e certa tem a cotação toda e não fica «por rever»",()=>{
    const stepwise=rows.filter(row=>row.responseType==="stepwise");
    expect(stepwise.map(row=>row.id).sort()).toEqual(Object.keys(PERFECT).sort());
    for(const row of stepwise){
      const result=gradePhysicsChemistryResponse(row,{steps:PERFECT[row.id]});
      expect(result.requiresReview,row.id).toBe(false);
      expect(result.provisionalPoints,row.id).toBe(row.maxPoints);
    }
  });
  it("um erro de cálculo arrastado perde só 1 ponto (follow-through)",()=>{
    const row=newItem("FQA-FE2-C-ENE-01");
    // Q com ΔT=22,5 °C por engano: 37 620 J → η=75,2 % (coerente e com significado físico).
    const result=gradePhysicsChemistryResponse(row,{steps:{Q:{work:"ΔT=43,0-18,0=22,5; Q=mcΔT=0,400×4180×22,5",result:"37620",unit:"J"},E:{work:"E=PΔt",result:"50000",unit:"J"},eta:{work:"η=Q/E×100",result:"75,2",unit:"%"}}});
    expect(result.steps.map(step=>step.status)).toEqual(["numeric-error","correct","follow-through"]);
    expect(result.provisionalPoints).toBe(row.maxPoints-1);
  });
  it("resultado final sem unidade perde 2 pontos (erro tipo 2)",()=>{
    const row=newItem("FQA-FE2-C-MEC-01");
    const steps={...PERFECT["FQA-FE2-C-MEC-01"],Ec:{work:"Ec=mgh",result:"98,0",unit:""}};
    expect(gradePhysicsChemistryResponse(row,{steps}).provisionalPoints).toBe(row.maxPoints-2);
  });
});

describe("FQ A · itens de cálculo da vaga 3 deixam de ficar sempre «por rever»",()=>{
  const W3={
    "FQA-W3-C-ELEM-01":{n:{work:"n=N/NA",result:"0,0500",unit:"mol"},m:{work:"m=n×M",result:"2,20",unit:"g"}},
    "FQA-W3-C-MAT-01":{molar:{work:"E/n",result:"72,0",unit:"kJ/mol"},energy:{work:"E=n×Em",result:"43,2",unit:"kJ"}},
    "FQA-W3-C-ENE-01":{joule:{work:"E=P×Δt",result:"5,76×10⁵",unit:"J"},kwh:{work:"E/3,6×10^6",result:"0,160",unit:"kWh"}},
    "FQA-W3-C-MEC-01":{fr:{work:"FR=F-Fa",result:"12",unit:"N"},a:{work:"a=FR/m",result:"3,0",unit:"m s⁻²"}},
    "FQA-W3-C-WAV-01":{v:{work:"v=c/n",result:"2,00×10⁸",unit:"m/s"},lambda:{work:"λ=v/f",result:"400",unit:"nm"}},
    "FQA-W3-C-EQ-01":{yield:{work:"η=m(obtida)/m(teórica)×100",result:"77,5",unit:"%"},mass:{work:"m=0,850×12,0",result:"10,2",unit:"g"}},
    "FQA-W3-C-AQ-01":PERFECT["FQA-W3-C-AQ-01"]
  };
  for(const [id,steps] of Object.entries(W3)){
    it(id,()=>{
      const item=physicsChemistryItemById(id);
      const result=gradePhysicsChemistryResponse(item,{steps});
      expect(result.requiresReview).toBe(false);
      expect(result.provisionalPoints).toBe(item.maxPoints);
    });
  }
});
