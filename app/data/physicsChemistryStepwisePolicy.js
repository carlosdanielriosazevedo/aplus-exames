import {PHYSICS_CHEMISTRY_PROBLEM_MODELS} from "./physicsChemistryProblemModels.js";

// Critérios gerais da prova 715 para os itens de cálculo, por palavras nossas. O texto oficial não se
// copia para a app. Aplicação e limites em docs/FQA_STEPWISE_GRADING.md.
export const PHYSICS_CHEMISTRY_A_STEPWISE_SOURCE={
  authority:"IAVE",
  exam:"Prova 715 · 1.ª e 2.ª Fases · 2026",
  criteriaUrl:"https://iave.pt/wp-content/uploads/2026/06/EX-FQA715-F1-2026-CC-VT_net.pdf",
  criteriaPhase2Url:"https://eduqa.pt/wp-content/uploads/2026/08/EX-FQA715-F2-2026-CC-VD_net.pdf"
};

export const PHYSICS_CHEMISTRY_A_STEPWISE_RULES={
  // Cotação de um item de cálculo no exame.
  itemPoints:12,
  type1Penalty:1,
  oneType2Penalty:2,
  multipleType2Penalty:4,
  finalAnswerOnlyZero:true,
  alternativeValidMethods:true,
  downstreamDependency:true,
  wrongExpressionStepZero:true,
  physicallyMeaninglessStepZero:true,
  missingCalculationStepZero:true,
  intermediateUnitOmissionNoAutomaticPenalty:true,
  finalUnitRequiredWhenApplicable:true,
  roundingNoAutomaticPenalty:true
};

// O modelo do problema (dados, fórmulas de cada etapa e nomes das grandezas) é a política de correção.
export function physicsChemistryStepwisePolicyFor(item){
  return PHYSICS_CHEMISTRY_PROBLEM_MODELS[item?.id]||null;
}
