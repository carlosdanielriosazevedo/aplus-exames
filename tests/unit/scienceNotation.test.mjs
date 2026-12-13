import {describe,expect,it} from "vitest";
import {readFileSync} from "node:fs";
import {scienceAccessibleText,scienceTextParts} from "../../app/lib/scienceNotation.js";
import {PHYSICS_CHEMISTRY_A_ALL_ITEMS} from "../../app/data/physicsChemistryFoundation.js";
import {PHYSICS_CHEMISTRY_A_FULL_EXAMS} from "../../app/data/physicsChemistryExams.js";
import {PHYSICS_CHEMISTRY_A_MINI_EXAMS} from "../../app/data/physicsChemistryMiniExams.js";
import {PHYSICS_CHEMISTRY_DEEP_REVIEW_DOMAIN_IDS,physicsChemistryDeepReviewContentFor} from "../../app/data/physicsChemistryDeepReviewRegistry.js";
import {physicsChemistryRubricFor} from "../../app/lib/physicsChemistryRubric.js";

// Fase 0 do plano «app de topo» (2026-12-12): em FQ A apareciam «W_R», «N_A» com o traço
// de baixo visível. O conteúdo não muda; os ecrãs mostram índices.
const render=value=>scienceTextParts(value).map(part=>part.sub===undefined?part.text:`[${part.sub}]`).join("");

describe("índices de FQ A",()=>{
  it.each([
    ["W_R=ΔE_c","W[R]=ΔE[c]"],
    ["N=nN_A","N=nN[A]"],
    ["c_iV_i=c_fV_f","c[i]V[i]=c[f]V[f]"],
    ["ΔE_sistema = E_fornecida","ΔE[sistema] = E[fornecida]"],
    ["P_radiação e K_ps","P[radiação] e K[ps]"],
    ["v = v_0 + at","v = v[0] + at"],
    ["Completa: ____ mol","Completa: ____ mol"],
    ["_A no início","_A no início"],
    ["sem índices","sem índices"]
  ])("%s",(input,expected)=>{
    expect(render(input)).toBe(expected);
  });

  it("o nome acessível não lê o traço de baixo",()=>{
    expect(scienceAccessibleText("N_A = 6,02×10²³ mol⁻¹")).toBe("N A = 6,02×10²³ mol⁻¹");
  });

  it("valores vazios não partem a apresentação",()=>{
    expect(scienceTextParts("")).toEqual([{text:""}]);
    expect(scienceTextParts(undefined)).toEqual([{text:""}]);
  });
});

// Todos os textos que um aluno lê em FQ A: perguntas, opções, correções, critérios,
// Exames Completos, mini-exames e Rever matéria.
const VISIBLE_KEYS=new Set(["prompt","options","explanation","guidance","label","note","expected","caption","columns","rows","lead","goals","title","paragraphs","formulas","steps","result","modelAnswer","answer","remember","pitfalls","observations"]);
function visibleStrings(value,key=null,out=[]){
  if(typeof value==="string"){if(key&&VISIBLE_KEYS.has(key))out.push(value);return out}
  if(Array.isArray(value)){value.forEach(entry=>visibleStrings(entry,key,out));return out}
  if(value&&typeof value==="object"){
    for(const [childKey,child] of Object.entries(value)){
      if(["stepwisePolicy","acceptedRelations","contexts","id","signature"].includes(childKey))continue;
      visibleStrings(child,childKey,out);
    }
  }
  return out;
}

describe("banco real de FQ A",()=>{
  const examItems=PHYSICS_CHEMISTRY_A_FULL_EXAMS.flatMap(exam=>[...exam.blueprint.mandatoryItems,...exam.blueprint.optionalItems]);
  const sources=[
    ...PHYSICS_CHEMISTRY_A_ALL_ITEMS,
    ...examItems,
    ...PHYSICS_CHEMISTRY_A_MINI_EXAMS,
    ...[...PHYSICS_CHEMISTRY_A_ALL_ITEMS,...examItems].map(item=>({rubric:physicsChemistryRubricFor(item)})),
    ...PHYSICS_CHEMISTRY_DEEP_REVIEW_DOMAIN_IDS.map(physicsChemistryDeepReviewContentFor)
  ];
  const strings=visibleStrings(sources);

  it("a notação com «_» existe mesmo no conteúdo (o teste não está vazio)",()=>{
    expect(strings.length).toBeGreaterThan(2000);
    expect(strings.filter(text=>/(?<=\p{L})_/u.test(text)).length).toBeGreaterThan(300);
  });

  it("depois da apresentação não sobra nenhum índice com traço de baixo",()=>{
    const leftovers=strings.map(render).filter(text=>/\p{L}_[\p{L}\d]/u.test(text));
    expect(leftovers).toEqual([]);
  });

  it("os gráficos (SVG) não têm índices: lá não há <sub>",()=>{
    const charts=[...PHYSICS_CHEMISTRY_A_ALL_ITEMS,...examItems].map(item=>item.stimulus).filter(stimulus=>stimulus?.type==="line-chart");
    const svgText=charts.flatMap(chart=>[chart.xLabel,chart.yLabel,...(chart.xTicks||[]),...(chart.yTicks||[])].map(String));
    expect(svgText.filter(text=>/\p{L}_/u.test(text))).toEqual([]);
  });
});

describe("ecrãs de FQ A usam a apresentação de índices",()=>{
  const read=path=>readFileSync(new URL(`../../app/components/${path}`,import.meta.url),"utf8");
  const files=["PhysicsChemistrySubject.js","PhysicsChemistryExam.js","PhysicsChemistryMiniExam.js","PhysicsChemistryStepwise.js","PhysicsChemistryRubricReview.js","PhysicsChemistryStimulus.js"];
  for(const file of files){
    it(file,()=>{
      const source=read(file);
      expect(source).toMatch(/import ScienceText from "\.\/ScienceText";/u);
      expect(source).not.toMatch(/<h2>\{item\.prompt\}<\/h2>/u);
      expect(source).not.toMatch(/\{option\}<\/button>/u);
      expect(source).not.toMatch(/<p>\{row\.explanation\}<\/p>/u);
      expect(source).not.toMatch(/<b>\{criterion\.label\}<\/b>/u);
    });
  }
  it("Rever matéria de FQ A desenha índices (kind science)",()=>{
    expect(read("PhysicsChemistryLearnPanel.js")).toMatch(/<DeepReviewStudy[\s\S]*?kind="science"/u);
    const study=read("DeepReviewStudy.js");
    expect(study).toMatch(/return kind==="science"\?<ScienceText text=\{text\}\/>:text;/u);
    for(const field of ["paragraph","step","answer","note","section\.remember","point"])expect(study).toMatch(new RegExp(`<StudyText kind=\\{kind\\} text=\\{${field}\\}/>`,"u"));
  });
});
