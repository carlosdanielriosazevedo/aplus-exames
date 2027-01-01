import {PHYSICS_CHEMISTRY_A_ITEMS} from "./physicsChemistryFoundation.js";

const itemById=id=>PHYSICS_CHEMISTRY_A_ITEMS.find(item=>item.id===id);

// Cotações da prova 715: 12 pontos cada problema de cálculo, 10 os outros itens. São 5 problemas de
// cálculo nos 15 obrigatórios, que assim somam 160 pontos.
const mandatory=[
  ["FQA-AUTH-ELEM-G1",10],["FQA-C-ELEM-01",12],["FQA-AUTH-MAT-D1",10],["FQA-R-MAT-01",10],
  ["FQA-AUTH-ENE-G1",10],["FQA-C-ENE-01",12],["FQA-DATA-ENE-01",10],
  ["FQA-AUTH-MEC-D1",10],["FQA-C-MEC-01",12],["FQA-AUTH-WAV-G1",10],["FQA-C-WAV-01",12],
  ["FQA-AUTH-EQ-G1",10],["FQA-C-EQ-01",12],["FQA-AUTH-AQ-D1",10],["FQA-R-AQ-01",10]
];

const optional=[
  ["FQA-AUTH-ELEM-D1",10],["FQA-AUTH-MAT-G1",10],["FQA-AUTH-ENE-D1",10],["FQA-AUTH-MEC-G1",10],
  ["FQA-AUTH-WAV-D1",10],["FQA-AUTH-EQ-D1",10],["FQA-AUTH-AQ-G1",10],["FQA-AQ-04",10]
];

// Monta um modelo do Exame Completo (mesma estrutura em todos): [id, pontos] de itens
// do banco ou de itens só de exame (extraItems).
export function buildPhysicsChemistryExamBlueprint({id,label,mandatory,optional,extraItems=[]}){
  const lookup=itemId=>extraItems.find(item=>item.id===itemId)||itemById(itemId);
  const buildRows=(source,kind)=>source.map(([itemId,examPoints],index)=>{
    const item=lookup(itemId);
    if(!item)throw new Error("FQ A exam blueprint references missing item: "+itemId);
    return {...item,examPoints,examSection:kind,examOrder:index+1};
  });
  return {
    id,
    label,
    status:"editorial-prototype",
    officialStructureReference:"Prova 715 · 2026",
    durationMinutes:120,
    toleranceMinutes:30,
    totalPoints:200,
    mandatoryItems:buildRows(mandatory,"mandatory"),
    optionalItems:buildRows(optional,"optional"),
    optionalCounted:4,
    scoringNote:"São considerados os 15 itens obrigatórios e, dos 8 itens opcionais, os 4 com melhor pontuação.",
    originality:"Conteúdo original APProva+; estrutura inspirada na Prova 715 de 2026, sem reprodução de itens oficiais."
  };
}

export const PHYSICS_CHEMISTRY_A_FULL_EXAM_BLUEPRINT=buildPhysicsChemistryExamBlueprint({
  id:"fqa-715-sim-1",
  label:"Exame Completo · Modelo 1",
  mandatory,
  optional
});

export function physicsChemistryExamScore({mandatoryResults=[],optionalResults=[]}={}){
  const mandatoryScore=mandatoryResults.reduce((sum,row)=>sum+Math.max(0,Number(row?.points)||0),0);
  const optionalScores=optionalResults.map(row=>Math.max(0,Number(row?.points)||0)).sort((a,b)=>b-a);
  const optionalScore=optionalScores.slice(0,PHYSICS_CHEMISTRY_A_FULL_EXAM_BLUEPRINT.optionalCounted).reduce((sum,value)=>sum+value,0);
  return {
    mandatoryScore,
    optionalScore,
    total:Math.min(200,mandatoryScore+optionalScore),
    optionalScores,
    countedOptionalScores:optionalScores.slice(0,4)
  };
}
