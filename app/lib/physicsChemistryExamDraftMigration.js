// Até 2026-12-31, o Modelo 1 tinha uma explicação escrita no lugar de um problema de cálculo de ondas.
// Um exame deixado a meio com essa composição continua a abrir: perde só a resposta à pergunta trocada.
const KEY="applus:fqa-exam-draft:v1:fqa-full-715";
const REPLACED=Object.freeze({from:"FQA-R-WAV-01",to:"FQA-C-WAV-01"});

export function migratePhysicsChemistryExamDraft(examId,itemIds){
  if(examId!=="fqa-full-715"||typeof window==="undefined")return false;
  try{
    const draft=JSON.parse(window.localStorage.getItem(KEY)||"null");
    if(draft?.version!==1||!Array.isArray(draft.itemIds)||!draft.itemIds.includes(REPLACED.from))return false;
    const updated=draft.itemIds.map(id=>id===REPLACED.from?REPLACED.to:id);
    if(JSON.stringify(updated)!==JSON.stringify(itemIds))return false;
    const without=rows=>Object.fromEntries(Object.entries(rows||{}).filter(([id])=>id!==REPLACED.from));
    window.localStorage.setItem(KEY,JSON.stringify({...draft,itemIds:updated,answers:without(draft.answers),rubricAssessments:without(draft.rubricAssessments),markedForReview:(draft.markedForReview||[]).filter(id=>id!==REPLACED.from)}));
    return true;
  }catch{return false}
}
