import {STUDY_SESSION_MIN_QUESTIONS,STUDY_SESSION_MAX_QUESTIONS,DEFAULT_MISSION_QUESTIONS} from "./sessionPolicy.js";
import {PHYSICS_CHEMISTRY_A_DOMAINS} from "../data/physicsChemistryFoundation.js";
import {PHYSICS_CHEMISTRY_A_SUBTOPICS} from "../data/physicsChemistryTaxonomy.js";
import {PHYSICS_CHEMISTRY_WRITTEN_AUTOMATIC_GRADING,automaticPhysicsChemistryRubricResult,physicsChemistryRubricFor,physicsChemistrySelfAssessmentResult} from "./physicsChemistryRubric.js";
import {gradePhysicsChemistryStepwise} from "./physicsChemistryStepwiseGrader.js";
import {capturePhysicsChemistryValidationCase,graderValidationConsent} from "./graderValidationCapture.js";
import {requiresWrittenMinimum,writtenAnswerLongEnough} from "./writtenAnswerMinimum.js";

function normalizeScientificNumber(value){
  const normalized=String(value??"").trim().replace(",",".").replace(/[×·]10\^?/iu,"e").replace(/\s+/g,"");
  const parsed=Number(normalized);
  return Number.isFinite(parsed)?parsed:null;
}

function stepAnswered(step,value){
  return step.type==="numeric"?normalizeScientificNumber(value)!==null:String(value??"").trim().length>0;
}

function gradeStructuredStep(step,value){
  if(!stepAnswered(step,value))return {id:step.id,status:"unanswered",points:0,maxPoints:step.points,expected:step.expected};
  if(step.type==="numeric"){
    const parsed=normalizeScientificNumber(value);
    const correct=Math.abs(parsed-Number(step.value))<=Math.max(0,Number(step.tolerance)||0);
    return {id:step.id,status:correct?"correct":"incorrect",correct,points:correct?step.points:0,maxPoints:step.points,expected:step.expected,answer:value};
  }
  const input=String(value).trim().toLowerCase().replace(/\s+/g,"");
  const accepted=[step.expected,...(step.accepted||[])].map(row=>String(row).toLowerCase().replace(/\s+/g,""));
  const correct=accepted.includes(input);
  return {id:step.id,status:correct?"correct":"incorrect",correct,points:correct?step.points:0,maxPoints:step.points,expected:step.expected,answer:value};
}

export function gradePhysicsChemistryResponse(item,value){
  if(item.responseType==="multiple-choice"){
    if(!Number.isInteger(value))return {status:"unanswered",final:true,correct:null,points:0,maxPoints:item.maxPoints||10,gradingMode:item.gradingMode};
    const correct=Number(value)===item.answerIndex;
    return {status:"final",final:true,correct,points:correct?(item.maxPoints||10):0,maxPoints:item.maxPoints||10,gradingMode:item.gradingMode};
  }
  if(item.responseType==="stepwise"){
    const result=gradePhysicsChemistryStepwise(item,value);
    capturePhysicsChemistryValidationCase({item,response:value,result});
    return result;
  }
  const text=String(value??"").trim();
  if(!text)return {status:"unanswered",final:false,correct:null,points:null,maxPoints:item.maxPoints||10,gradingMode:item.gradingMode};
  const result=automaticPhysicsChemistryRubricResult(item,text);
  capturePhysicsChemistryValidationCase({item,response:text,result});
  return result;
}

// O que o aluno recebe. Como em Português (gradePortugueseStudentResponse), a correção
// automática das explicações escritas fica desligada (decisão do product owner, 2026-12-14):
// gradePhysicsChemistryResponse continua a ser o corretor medido pelas auditorias, mas o aluno
// recebe uma resposta «sem nota». A escolha múltipla e os problemas por etapas não mudam.
export function gradePhysicsChemistryStudentResponse(item,value){
  if(item?.responseType!=="restricted-response"||PHYSICS_CHEMISTRY_WRITTEN_AUTOMATIC_GRADING)return gradePhysicsChemistryResponse(item,value);
  const text=String(value??"").trim();
  if(!text)return {status:"unanswered",final:false,correct:null,points:null,maxPoints:item.maxPoints||10,gradingMode:item.gradingMode};
  // Menos de 8 palavras não conta como resposta (decisão de 2026-12-14).
  if(requiresWrittenMinimum(item)&&!writtenAnswerLongEnough(text))return {status:"unanswered",final:false,correct:null,points:null,maxPoints:item.maxPoints||10,gradingMode:item.gradingMode,responseText:text,tooShort:true};
  // Com consentimento, a correção automática continua a ser registada neste dispositivo,
  // sem a mostrar, para medir a sua qualidade antes de a voltar a ligar.
  if(graderValidationConsent())capturePhysicsChemistryValidationCase({item,response:text,result:automaticPhysicsChemistryRubricResult(item,text)});
  // Sem nota, com autoavaliação: o aluno avalia cada critério depois de responder.
  return physicsChemistrySelfAssessmentResult(item,text);
}

export function physicsChemistryCoverage(items=[]){
  const byDomain=Object.fromEntries(PHYSICS_CHEMISTRY_A_DOMAINS.map(domain=>[domain.id,items.filter(item=>item.domain===domain.id).length]));
  const byYear=Object.fromEntries(["10.º","11.º"].map(year=>[year,items.filter(item=>item.year===year).length]));
  const bySubtopic=Object.fromEntries(PHYSICS_CHEMISTRY_A_SUBTOPICS.map(row=>[row.id,items.filter(item=>item.subtopicId===row.id).length]));
  const diagnosticEligible=items.filter(item=>item.responseType==="multiple-choice").length;
  return {total:items.length,byDomain,byYear,bySubtopic,diagnosticEligible,missionEligibleByDomain:Object.fromEntries(Object.entries(byDomain).map(([id,count])=>[id,count>=STUDY_SESSION_MIN_QUESTIONS])),diagnosticReady:diagnosticEligible>=8,missionReady:items.length>=STUDY_SESSION_MIN_QUESTIONS};
}

function stablePick(items,count,offset=0){
  if(!items.length)return [];
  return Array.from({length:Math.min(count,items.length)},(_,index)=>items[(offset+index)%items.length]);
}

export function buildPhysicsChemistryDiagnostic(items=[]){
  const selected=[];
  const plan=[["10.º","q10-elements"],["10.º","q10-matter"],["10.º","f10-energy"],["10.º","q10-elements"],["11.º","f11-mechanics"],["11.º","f11-waves"],["11.º","q11-equilibrium"],["11.º","q11-aqueous"]];
  for(const [year,domain] of plan){
    const pool=items.filter(item=>item.responseType==="multiple-choice"&&item.year===year&&item.domain===domain&&!selected.some(row=>row.id===item.id));
    const fallback=items.filter(item=>item.responseType==="multiple-choice"&&item.year===year&&!selected.some(row=>row.id===item.id));
    const next=(pool[0]||fallback[0]);
    if(next)selected.push(next);
  }
  const eligible=items.filter(item=>item.responseType==="multiple-choice"&&!selected.some(row=>row.id===item.id));
  const representedSubtopics=new Set(selected.map(item=>item.subtopicId).filter(Boolean));
  for(const item of eligible){if(selected.length>=8)break;if(item.subtopicId&&representedSubtopics.has(item.subtopicId))continue;selected.push(item);if(item.subtopicId)representedSubtopics.add(item.subtopicId)}
  for(const item of eligible){if(selected.length>=8)break;if(!selected.some(row=>row.id===item.id))selected.push(item)}
  return selected.slice(0,8);
}

export function buildAdaptivePhysicsChemistryMission(items=[],{progress={},domain=null,subtopicId=null,year=null,level="auto",size=DEFAULT_MISSION_QUESTIONS}={}){
  const bounded=Math.max(STUDY_SESSION_MIN_QUESTIONS,Math.min(STUDY_SESSION_MAX_QUESTIONS,size));
  let pool=items.filter(item=>(!domain||item.domain===domain)&&(!subtopicId||item.subtopicId===subtopicId)&&(!year||item.year===year));
  const sessions=progress.sessions||[];
  const recent=new Set(sessions.slice(-4).flatMap(row=>row.itemIds||[]));
  const exposure=new Map();
  const itemById=new Map(items.map(item=>[item.id,item]));
  const templateExposure=new Map();
  for(const id of sessions.flatMap(row=>row.itemIds||[])){exposure.set(id,(exposure.get(id)||0)+1);const templateId=itemById.get(id)?.templateId;if(templateId)templateExposure.set(templateId,(templateExposure.get(templateId)||0)+1)}
  const unseen=pool.filter(item=>(exposure.get(item.id)||0)===0);if(unseen.length>=bounded)pool=unseen;
  const competence=progress.competence||{};
  const explicitDifficulty={basic:1,mid:2,adv:3,challenge:4}[level]||null;
  pool=[...pool].sort((a,b)=>{const seenA=exposure.get(a.id)||0,seenB=exposure.get(b.id)||0;if(seenA!==seenB)return seenA-seenB;const familyA=a.templateId?(templateExposure.get(a.templateId)||0):0;const familyB=b.templateId?(templateExposure.get(b.templateId)||0):0;if(familyA!==familyB)return familyA-familyB;if(recent.has(a.id)!==recent.has(b.id))return recent.has(a.id)?1:-1;if(explicitDifficulty){const da=Math.abs((a.difficultyTarget||2)-explicitDifficulty);const db=Math.abs((b.difficultyTarget||2)-explicitDifficulty);if(da!==db)return da-db}const ra=competence[a.competencyId]||{},rb=competence[b.competencyId]||{};const aa=ra.deterministicAttempts||0,ab=rb.deterministicAttempts||0,pa=aa?(ra.correct||0)/aa:0.5,pb=ab?(rb.correct||0)/ab:0.5;return pa-pb||aa-ab||String(a.id).localeCompare(String(b.id))});
  const selected=[];
  for(const item of pool){if(selected.length>=bounded)break;const sameDomain=selected.filter(row=>row.domain===item.domain).length;if(!domain&&sameDomain>=3)continue;const constructed=selected.filter(row=>row.responseType!=="multiple-choice").length;if(item.responseType!=="multiple-choice"&&constructed>=2)continue;selected.push(item)}
  if(selected.length<bounded){for(const item of pool){if(selected.length>=bounded)break;if(!selected.some(row=>row.id===item.id))selected.push(item)}}
  return {items:selected,targetDomain:domain||null,targetSubtopicId:subtopicId||null,year:year||null};
}

export function physicsChemistryScope(items,currentYear,taughtUnitIds=[]){
  const allowedYears=currentYear==="10.º"?["10.º"]:["10.º","11.º"];
  const selected=new Set(taughtUnitIds||[]);
  return items.filter(item=>{if(!allowedYears.includes(item.year))return false;if(item.year!==currentYear||currentYear==="12.º")return true;return selected.has(item.domain)||selected.has(item.subtopicId)});
}
