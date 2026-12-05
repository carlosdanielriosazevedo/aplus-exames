import {describe,it,expect} from "vitest";
import {PHYSICS_CHEMISTRY_A_ITEMS} from "../../app/data/physicsChemistryFoundation.js";
import {PHYSICS_CHEMISTRY_A_EXAM2_CONSTRUCTED} from "../../app/data/physicsChemistryExamModel2.js";
import {physicsChemistryStepwisePolicyFor} from "../../app/data/physicsChemistryStepwisePolicy.js";
import {gradePhysicsChemistryStepwise} from "../../app/lib/physicsChemistryStepwiseGrader.js";

// Segunda revisão por IA (2026-12-05): 4 problemas graves confirmados em FQ A, acima do
// limite de 3 do critério de aceitação (docs/content-quality/segunda-revisao-ia.md).
// Por isso, as sondas do revisor passam a correr sobre todos os itens por etapas.
const ITEMS=[...PHYSICS_CHEMISTRY_A_ITEMS,...PHYSICS_CHEMISTRY_A_EXAM2_CONSTRUCTED].filter(item=>item.responseType==="stepwise");
const decimal=value=>String(value).replace(".",",");

function perfect(item){
  const policy=physicsChemistryStepwisePolicyFor(item);
  return Object.fromEntries(item.steps.map(step=>{
    const relation=policy.steps[step.id].acceptedRelations[0];
    const unit=(policy.steps[step.id].acceptedUnits||[])[0]||"";
    return [step.id,step.type==="numeric"?{work:relation,result:decimal(step.value),unit}:{work:relation,result:"",unit:""}];
  }));
}

describe("FQ A · todos os itens por etapas · sondas da segunda revisão",()=>{
  it("há 18 itens por etapas (14 do banco e 4 do Modelo 2)",()=>{
    expect(ITEMS).toHaveLength(18);
  });

  for(const item of ITEMS){
    it(item.id,()=>{
      const policy=physicsChemistryStepwisePolicyFor(item);
      // 1. Uma resolução certa, com a primeira relação aceite, vale a cotação toda.
      const full=gradePhysicsChemistryStepwise(item,{steps:perfect(item)});
      expect(full.requiresReview,"resolução certa").toBe(false);
      expect(full.provisionalPoints,"resolução certa").toBe(item.maxPoints);

      for(const step of item.steps){
        const relations=policy.steps[step.id].acceptedRelations;
        // 2. Nenhuma relação aceite é só uma palavra (nomear o método não o demonstra).
        for(const relation of relations)expect(/^[a-zà-ú\s]{5,}$/u.test(relation),relation).toBe(false);

        const base=perfect(item);
        // 3. O símbolo da grandeza, sozinho, não demonstra o método.
        const symbol=relations[0].split("=")[0].trim()||step.id;
        if(relations[0].includes("=")){
          const isolated=gradePhysicsChemistryStepwise(item,{steps:{...base,[step.id]:{...base[step.id],work:symbol}}});
          expect(isolated.provisionalPoints,`${step.id}: «${symbol}» sozinho`).not.toBe(item.maxPoints);
        }
        // 4. Um fator a mais no último membro da relação deixa de coincidir.
        const extra=gradePhysicsChemistryStepwise(item,{steps:{...base,[step.id]:{...base[step.id],work:relations[0]+" × 10"}}});
        expect(extra.provisionalPoints,`${step.id}: fator a mais`).not.toBe(item.maxPoints);
      }
    });
  }
});
