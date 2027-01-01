import {describe,it,expect} from "vitest";
import {readFileSync} from "node:fs";
import {PHYSICS_CHEMISTRY_A_ITEMS} from "../../app/data/physicsChemistryFoundation.js";
import {PHYSICS_CHEMISTRY_A_EXAM2_CONSTRUCTED} from "../../app/data/physicsChemistryExamModel2.js";
import {gradePhysicsChemistryStepwise} from "../../app/lib/physicsChemistryStepwiseGrader.js";

// Segunda revisão por IA (2026-12-05): 4 problemas graves confirmados em FQ A, acima do
// limite de 3 do critério de aceitação (docs/content-quality/segunda-revisao-ia.md).
// Por isso, as sondas do revisor correm sobre todos os itens por etapas. Desde 2026-12-31 o processo
// confirma-se por cálculo; as relações que a app aceitava ficaram guardadas como prova.
const ACCEPTED=JSON.parse(readFileSync(new URL("../fixtures/fqaAcceptedRelations.json",import.meta.url),"utf8"));
const ITEMS=[...PHYSICS_CHEMISTRY_A_ITEMS,...PHYSICS_CHEMISTRY_A_EXAM2_CONSTRUCTED].filter(item=>item.responseType==="stepwise");
const decimal=value=>String(value).replace(".",",");
const perfect=item=>Object.fromEntries(item.steps.map(step=>[step.id,{work:ACCEPTED[item.id][step.id][0],result:step.type==="numeric"?decimal(step.value):"",unit:step.unit||""}]));

describe("FQ A · todos os itens por etapas · sondas da segunda revisão",()=>{
  it("há 18 itens por etapas (14 do banco e 4 do Modelo 2)",()=>{
    expect(ITEMS).toHaveLength(18);
  });

  for(const item of ITEMS){
    it(item.id,()=>{
      // 1. Uma resolução certa, com a primeira relação aceite, vale a cotação toda.
      const full=gradePhysicsChemistryStepwise(item,{steps:perfect(item)});
      expect(full.requiresReview,"resolução certa").toBe(false);
      expect(full.provisionalPoints,"resolução certa").toBe(item.maxPoints);

      for(const step of item.steps){
        const relations=ACCEPTED[item.id][step.id],base=perfect(item);
        // 2. O símbolo da grandeza, sozinho, não demonstra o método: sem cálculos, a etapa vale zero. Só
        // conta se outra etapa a mostrar: em FQA-C-EQ-01, a expressão e o valor são os dois de Kc; em
        // FQA-W3-C-ENE-01, «E=PΔt» serve para J e para kWh.
        if(relations[0].includes("=")&&!["FQA-C-EQ-01/expr","FQA-C-EQ-01/Kc","FQA-W3-C-ENE-01/joule"].includes(`${item.id}/${step.id}`)){
          const symbol=relations[0].split("=")[0].trim();
          const isolated=gradePhysicsChemistryStepwise(item,{steps:{...base,[step.id]:{...base[step.id],work:symbol}}});
          expect(isolated.provisionalPoints,`${step.id}: «${symbol}» sozinho`).not.toBe(item.maxPoints);
        }
        // 3. Um fator a mais no último membro da relação deixa de a tornar verdadeira.
        const extra=gradePhysicsChemistryStepwise(item,{steps:{...base,[step.id]:{...base[step.id],work:relations[0]+" × 10"}}});
        expect(extra.provisionalPoints,`${step.id}: fator a mais`).not.toBe(item.maxPoints);
      }
    });
  }
});
