import {DEFAULT_MISSION_QUESTIONS,clampStudySessionSize,STUDY_SESSION_MIN_QUESTIONS} from "./sessionPolicy.js";
import {PORTUGUESE_DOMAINS,PORTUGUESE_RELEASE_POLICY} from "../data/portugueseFoundation.js";
import {assessEvidence,aggregateCriterionAssessment,automaticRubricSummary,automaticFeedbackForCriteria} from "./automaticEvidenceGrader.js";
import {portugueseObservationGuidance} from "./portugueseObservationGuidance.js";
import {buildScoreExplainability} from "./scoreExplainability.js";
import {writtenWordCount} from "./writtenAnswerMinimum.js";
import {currentGridAssessment,portugueseExamChecks,portugueseExamGrid} from "./portugueseExamGrid.js";
import {isPortugueseSelection,portugueseSelectionAnswered,portugueseSelectionCorrect} from "./portugueseSelection.js";

const WRITTEN_DOMAIN_IDS=PORTUGUESE_DOMAINS.filter(domain=>domain.writtenExam).map(domain=>domain.id);
const RESPONSE_PRIORITY={"multiple-choice":0,"short-answer":1,"restricted-response":2,"extended-writing":3};
const STRUCTURAL_CHALLENGE={reconhecer:1,interpretar:2,raciocinar:3,criar:4};

export const PORTUGUESE_RUBRIC_EVIDENCE=[
  {id:"observed",label:"Encontro claramente",description:"Consigo localizar este elemento na minha resposta."},
  {id:"partial",label:"Encontro em parte",description:"O elemento aparece, mas está incompleto ou pouco claro."},
  {id:"not-observed",label:"Não encontro",description:"Este elemento não aparece na minha resposta."},
  {id:"unsure",label:"Não tenho a certeza",description:"Preciso de revisão para decidir com segurança."}
];
const RUBRIC_EVIDENCE_IDS=new Set(PORTUGUESE_RUBRIC_EVIDENCE.map(option=>option.id));

// Decisão do product owner (2026-12-06): a correção automática das respostas abertas
// de Português fica desligada. Medida contra respostas escritas para o efeito, errava
// mesmo em respostas curtas: uma leitura forte e uma leitura errada tinham a mesma
// nota (docs/content-quality/segunda-revisao-ia-triagem-modelo2.md). O aluno corrige a
// resposta com a grelha da prova 639 (docs/PORTUGUESE_639_GRADING.md). A app não atribui
// pontos, não gera feedback automático e não usa a correção automática como evidência.
// gradePortugueseResponse continua disponível para auditorias e calibração. Voltar a
// ligar esta opção não basta: as missões e a revisão dos exames só mostram a grelha.
export const PORTUGUESE_OPEN_RESPONSE_AUTOMATIC_GRADING=false;
export const PORTUGUESE_SELF_ASSESSMENT_MODE="self-assessment-rubric";
const AUTOMATIC_RUBRIC_MODE="automatic-rubric-provisional";

export function isPortugueseOpenResponse(item){
  return ["restricted-response","extended-writing"].includes(item?.responseType);
}

function criterionStatus(observations=[]){
  const statuses=observations.map(observation=>observation.status);
  if(!statuses.length||statuses.some(status=>!RUBRIC_EVIDENCE_IDS.has(status)))return "pending";
  if(statuses.every(status=>status==="observed"))return "observed";
  if(statuses.every(status=>status==="not-observed"))return "not-observed";
  if(statuses.some(status=>status==="unsure"))return "unsure";
  return "partial";
}

function withRubricCompletion(result,criteria){
  const rubricCompleted=criteria.length>0&&criteria.every(criterion=>criterion.observations?.length>0&&criterion.observations.every(observation=>RUBRIC_EVIDENCE_IDS.has(observation.status)));
  return {...result,criteria,rubricCompleted,status:rubricCompleted?"self-assessed-awaiting-review":"awaiting-rubric",finalScore:null};
}

function fingerprintOf(signature){
  let fingerprint=2166136261;
  for(let index=0;index<signature.length;index++)fingerprint=Math.imul(fingerprint^signature.charCodeAt(index),16777619);
  return (fingerprint>>>0).toString(36);
}
function rubricIdFor(item){
  const signature=(item.rubric?.criteria||[]).map(criterion=>`${criterion.id}:${criterion.points}:${criterion.label}:${(criterion.observations||[]).map(observation=>`${observation.id}=${observation.label}`).join(";")}`).join("|");
  return `${item.id}:rubric-v1:${fingerprintOf(signature)}`;
}
// Versão da grelha do exame com que o aluno se corrige (app/lib/portugueseExamGrid.js).
function examGridIdFor(item){
  const signature=portugueseExamGrid(item).parameters.map(parameter=>`${parameter.id}:${parameter.points}:${parameter.checks.map(check=>`${check.id}=${check.label}`).join(";")}`).join("|");
  return `${item.id}:exam-grid-v1:${fingerprintOf(signature)}`;
}

export function assessPortugueseRubricCriterion(result,criterionId,evidence){
  if(!result||result.final||result.status==="unanswered")return result;
  if(!RUBRIC_EVIDENCE_IDS.has(evidence))throw new Error(`Unsupported rubric evidence: ${evidence}`);
  if(!result.criteria?.some(criterion=>criterion.id===criterionId))throw new Error(`Unknown rubric criterion: ${criterionId}`);
  const criteria=result.criteria.map(criterion=>criterion.id===criterionId?{...criterion,status:evidence,observations:(criterion.observations||[]).map(observation=>({...observation,status:evidence,studentEvidence:evidence==="observed"||evidence==="partial"?[String(result.responseText||"")].filter(Boolean):[]}))}:criterion);
  return withRubricCompletion(result,criteria);
}

// `value` é o que o aluno escolheu além do estado: o nível do exame ou o número de erros.
export function assessPortugueseRubricObservation(result,criterionId,observationId,evidence,value=null){
  if(!result||result.final||result.status==="unanswered")return result;
  if(!RUBRIC_EVIDENCE_IDS.has(evidence))throw new Error(`Unsupported rubric evidence: ${evidence}`);
  const criterion=result.criteria?.find(row=>row.id===criterionId);
  if(!criterion)throw new Error(`Unknown rubric criterion: ${criterionId}`);
  if(!criterion.observations?.some(observation=>observation.id===observationId))throw new Error(`Unknown rubric observation: ${criterionId}/${observationId}`);
  const criteria=result.criteria.map(row=>{
    if(row.id!==criterionId)return row;
    const observations=row.observations.map(observation=>observation.id===observationId?{...observation,status:evidence,...(value?{value}:{}),studentEvidence:evidence==="observed"||evidence==="partial"?[String(result.responseText||"")].filter(Boolean):[]}:observation);
    return {...row,observations,status:criterionStatus(observations)};
  });
  return withRubricCompletion(result,criteria);
}

export function rubricEvidenceSnapshot(result){
  if(!result||result.final)return [];
  return (result.criteria||[]).map(criterion=>({criterionId:criterion.id,evidence:RUBRIC_EVIDENCE_IDS.has(criterion.status)?criterion.status:"pending"}));
}

export function rubricObservationEvidenceSnapshot(result){
  if(!result||result.final)return [];
  return (result.criteria||[]).flatMap(criterion=>(criterion.observations||[]).map(observation=>({criterionId:criterion.id,observationId:observation.id,evidence:RUBRIC_EVIDENCE_IDS.has(observation.status)?observation.status:"pending",...(observation.value?{value:observation.value}:{}),studentEvidence:Array.isArray(observation.studentEvidence)?observation.studentEvidence.slice(0,3):Array.isArray(observation.evidence)?observation.evidence.slice(0,3):[]})));
}

export function restorePortugueseRubricEvidence(item,snapshot){
  const selfAssessed=!PORTUGUESE_OPEN_RESPONSE_AUTOMATIC_GRADING&&isPortugueseOpenResponse(item);
  if(!snapshot)return null;
  // A grelha mudou enquanto a sessão esteve em pausa: a resposta fica e a autoavaliação recomeça.
  if(snapshot.rubricId!==(selfAssessed?examGridIdFor(item):rubricIdFor(item)))return selfAssessed&&snapshot.responseText?portugueseSelfAssessmentResult(item,snapshot.responseText):null;
  const responseText=snapshot.responseText||"resposta submetida";
  let result=selfAssessed?portugueseSelfAssessmentResult(item,responseText):gradePortugueseResponse(item,responseText);
  if(!result.final){
    result={...result,
      revisionCount:Number.isFinite(snapshot.revisionCount)?snapshot.revisionCount:0,
      previousResponseText:String(snapshot.previousResponseText||""),
      revisionHistory:Array.isArray(snapshot.revisionHistory)?snapshot.revisionHistory.map(row=>({revision:Number.isFinite(row?.revision)?row.revision:0,responseText:String(row?.responseText||""),rubricCompleted:!!row?.rubricCompleted,rubricObservationEvidence:Array.isArray(row?.rubricObservationEvidence)?row.rubricObservationEvidence.map(observation=>({criterionId:observation.criterionId,observationId:observation.observationId,evidence:observation.evidence||"pending",studentEvidence:Array.isArray(observation.studentEvidence)?observation.studentEvidence.slice(0,3):[]})):[]})):[]
    };
  }
  // Os estados gravados pela correção automática não foram escolhidos pelo aluno: uma
  // resposta retomada volta à autoavaliação, com todas as observações por assinalar.
  if(selfAssessed&&snapshot.gradingMode===AUTOMATIC_RUBRIC_MODE)return result;
  if(Array.isArray(snapshot.rubricObservationEvidence)){
    for(const row of snapshot.rubricObservationEvidence){
      const criterion=result.criteria.find(candidate=>candidate.id===row.criterionId);
      if(RUBRIC_EVIDENCE_IDS.has(row.evidence)&&criterion?.observations.some(observation=>observation.id===row.observationId)){
        result=assessPortugueseRubricObservation(result,row.criterionId,row.observationId,row.evidence,row.value);
        if(Array.isArray(row.studentEvidence)) result={...result,criteria:result.criteria.map(candidate=>candidate.id===row.criterionId?{...candidate,observations:candidate.observations.map(observation=>observation.id===row.observationId?{...observation,studentEvidence:row.studentEvidence.slice(0,3)}:observation)}:candidate)};
      }
    }
  }else{
    for(const row of snapshot.rubricEvidence||[]){
      if(RUBRIC_EVIDENCE_IDS.has(row.evidence)&&result.criteria.some(criterion=>criterion.id===row.criterionId)){
        result=assessPortugueseRubricCriterion(result,row.criterionId,row.evidence);
      }
    }
  }
  return result;
}

export function portugueseRevisionCompare(previous,current){
  const before=String(previous||"").trim();
  const after=String(current||"").trim();
  const beforeWords=before?before.split(/\s+/u).filter(Boolean):[];
  const afterWords=after?after.split(/\s+/u).filter(Boolean):[];
  const beforeSet=new Set(beforeWords.map(word=>word.toLocaleLowerCase("pt-PT")));
  const afterSet=new Set(afterWords.map(word=>word.toLocaleLowerCase("pt-PT")));
  const added=afterWords.filter(word=>!beforeSet.has(word.toLocaleLowerCase("pt-PT"))).length;
  const removed=beforeWords.filter(word=>!afterSet.has(word.toLocaleLowerCase("pt-PT"))).length;
  return {beforeWords:beforeWords.length,afterWords:afterWords.length,addedWords:added,removedWords:removed,changed:before!==after};
}

export function portugueseRevisionEvidenceCompare(previousSnapshot=[],currentResult){
  const previous=new Map((Array.isArray(previousSnapshot)?previousSnapshot:[]).map(row=>[
    `${row?.criterionId}::${row?.observationId}`,
    RUBRIC_EVIDENCE_IDS.has(row?.evidence)?row.evidence:"pending"
  ]));
  const current=new Map(rubricObservationEvidenceSnapshot(currentResult).map(row=>[
    `${row.criterionId}::${row.observationId}`,
    RUBRIC_EVIDENCE_IDS.has(row.evidence)?row.evidence:"pending"
  ]));
  const rank={pending:0,"not-observed":1,unsure:2,partial:3,observed:4};
  const labels=Object.fromEntries(PORTUGUESE_RUBRIC_EVIDENCE.map(option=>[option.id,option.label]));
  return [...new Set([...previous.keys(),...current.keys()])].map(key=>{
    const [criterionId,observationId]=key.split("::");
    const before=previous.get(key)||"pending";
    const after=current.get(key)||"pending";
    const direction=before===after?"same":rank[after]>rank[before]?"improved":"changed";
    return {criterionId,observationId,before,after,beforeLabel:labels[before]||"Ainda não assinalado",afterLabel:labels[after]||"Ainda não assinalado",direction};
  });
}
export function portugueseObservationAction(observation){
  const status=observation?.status;
  if(status==="not-observed")return {
    title:"Falta tornar este elemento visível",
    action:"Acrescenta numa próxima resposta uma formulação que responda diretamente a este ponto, depois de reveres este conteúdo.",
    hint:"Não precisas de copiar a resposta de referência: mostra, com as tuas palavras, onde este elemento fica demonstrado."
  };
  if(status==="partial")return {
    title:"Este elemento está incompleto",
    action:"Desenvolve melhor esta ideia numa próxima resposta: torna-a mais explícita e liga-a diretamente ao que foi pedido.",
    hint:"Procura uma afirmação concreta e verifica se explicas o suficiente para o leitor perceber a relação."
  };
  if(status==="unsure")return {
    title:"Vale a pena confirmar",
    action:"Relê o enunciado e a correção e confirma que sabes reconhecer este ponto numa próxima questão.",
    hint:"Se continuares com dúvidas, compara depois com a resposta de referência e identifica a diferença."
  };
  return {
    title:"Elemento identificado",
    action:"Mantém este princípio nas próximas respostas e procura formulá-lo com a mesma clareza.",
    hint:"A evidência deve estar na tua própria resposta."
  };
}

export function revisePortugueseResponse(item,previousResult,response){
  if(!previousResult||previousResult.final)throw new Error("Only rubric-assisted responses can be revised.");
  const revised=gradePortugueseResponse(item,response);
  if(revised.final)return revised;
  const previousText=String(previousResult.responseText||"");
  const revisionCount=(previousResult.revisionCount||0)+1;
  const revisionHistory=[...(previousResult.revisionHistory||[])];
  if(previousText) revisionHistory.push({
    revision:revisionCount-1,
    responseText:previousText,
    rubricCompleted:!!previousResult.rubricCompleted,
    rubricObservationEvidence:rubricObservationEvidenceSnapshot(previousResult)
  });
  return {...revised,revisionCount,previousResponseText:previousText,revisionHistory};
}

export function portugueseRubricGuidance(result){
  const criteria=result?.criteria||[];
  const byStatus=status=>criteria.filter(criterion=>criterion.status===status).map(criterion=>({id:criterion.id,label:criterion.label}));
  const observed=byStatus("observed");
  const partial=byStatus("partial");
  const missing=byStatus("not-observed");
  const uncertain=byStatus("unsure");
  const needsReview=[...missing,...partial];
  const reviewObservations=criteria.flatMap(criterion=>(criterion.observations||[])
    .filter(observation=>observation.status!=="observed")
    .map(observation=>({criterionId:criterion.id,criterionLabel:criterion.label,id:observation.id,label:observation.label,status:observation.status,action:portugueseObservationAction(observation)})));
  const missingObservations=reviewObservations.filter(observation=>observation.status==="not-observed");
  const partialObservations=reviewObservations.filter(observation=>observation.status==="partial");
  const uncertainObservations=reviewObservations.filter(observation=>observation.status==="unsure");
  const nextAction=missingObservations.length
    ?"Acrescenta à resposta os elementos que não conseguiste localizar."
    :partialObservations.length
      ?"Completa ou torna mais explícitos os elementos que encontraste apenas em parte."
      :uncertainObservations.length
        ?"Compara as tuas dúvidas com a resposta de referência antes de rever o texto."
        :"Os critérios estão identificáveis. Confirma apenas se cada ideia está apoiada no texto ou no enunciado.";
  return {observed,partial,missing,uncertain,needsReview,reviewObservations,nextAction,complete:criteria.length>0&&criteria.every(criterion=>RUBRIC_EVIDENCE_IDS.has(criterion.status)),finalScore:null};
}

export function normalizePortugueseAnswer(value){
  return String(value??"")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g,"")
    .toLocaleLowerCase("pt-PT")
    .replace(/[«»“”„\"'’.,;:!?()[\]{}]/g," ")
    .replace(/\s+/g," ")
    .trim();
}

// Resposta curta: retira de ambos os lados enquadramentos que não mudam o conteúdo
// («é», «o/a», «desempenha a função de»…). Como se aplica também às respostas aceites,
// não passa a aceitar nada que antes fosse errado; só deixa de rejeitar formulações completas.
const SHORT_ANSWER_LEADS=["desempenha a funcao sintatica de","desempenha a funcao de","a funcao sintatica e","a funcao sintatica de","funcao sintatica de","a funcao e","a funcao de","funcao de","trata-se de","trata se de","e um","e uma","e o","e a","e","o","a","os","as","um","uma"];
export function shortAnswerCore(value){
  let text=normalizePortugueseAnswer(value);
  let changed=true;
  while(changed){
    changed=false;
    for(const lead of SHORT_ANSWER_LEADS){
      if(text.startsWith(`${lead} `)&&text.length>lead.length+1){text=text.slice(lead.length+1).trim();changed=true;break;}
    }
  }
  return text;
}

export const portugueseWordCount=writtenWordCount;

export function gradePortugueseResponse(item,response){
  if(!item)throw new Error("Portuguese item is required.");
  if(item.responseType==="multiple-choice"){
    const selected=Number.isInteger(response)?response:Number.parseInt(response,10);
    const answered=Number.isInteger(selected)&&selected>=0;
    const correct=answered&&selected===item.answerIndex;
    return {status:answered?"final":"unanswered",final:true,correct:answered?correct:null,points:answered?(correct?item.maxPoints:0):null,maxPoints:item.maxPoints,gradingMode:item.gradingMode};
  }
  if(isPortugueseSelection(item)){
    const answered=portugueseSelectionAnswered(item,response),correct=portugueseSelectionCorrect(item,response);
    return {status:answered?"final":"unanswered",final:true,correct:answered?correct:null,points:answered?(correct?item.maxPoints:0):null,maxPoints:item.maxPoints,gradingMode:item.gradingMode};
  }
  if(item.responseType==="short-answer"){
    const answer=shortAnswerCore(response);
    const accepted=(item.acceptedAnswers||[]).map(shortAnswerCore);
    const answered=answer.length>0;
    const correct=answered&&accepted.includes(answer);
    return {status:answered?"final":"unanswered",final:true,correct:answered?correct:null,points:answered?(correct?item.maxPoints:0):null,maxPoints:item.maxPoints,gradingMode:item.gradingMode};
  }
  if(["restricted-response","extended-writing"].includes(item.responseType)){
    const responseText=String(response??"");
    const words=portugueseWordCount(responseText);
    const answered=words>0;
    const min=item.wordLimit?.min??0;
    const max=item.wordLimit?.max??Number.POSITIVE_INFINITY;
    if(!answered)return {
      status:"unanswered",final:false,responseText,correct:null,points:null,maxPoints:item.maxPoints,
      gradingMode:"automatic-rubric-provisional",rubricId:rubricIdFor(item),rubricCompleted:false,
      wordCount:words,wordLimit:{min,max,within:false},criteria:[]
    };

    const semanticCriteria=(item.rubric?.criteria||[]).filter(criterion=>!["lingua","correcao-linguistica","estrutura","coerencia"].includes(criterion.id));
    const relevantAssessment=semanticCriteria.length
      ?assessEvidence(responseText,...semanticCriteria.map(criterion=>criterion.label),item.referenceAnswer)
      :null;
    const relevantResponseWords=portugueseWordCount(relevantAssessment?.evidence||responseText);

    const structuralAssessment=criterion=>{
      const normalized=normalizePortugueseAnswer(responseText);
      const sentenceCount=(responseText.match(/[.!?]+/gu)||[]).length;
      const paragraphCount=responseText.split(/\n\s*\n/u).filter(row=>row.trim()).length;
      const connectors=["porque","por isso","além disso","alem disso","assim","contudo","porém","porem","logo","portanto","embora","consequentemente","em conclusão","em conclusao"];
      const connectorCount=connectors.filter(token=>normalized.includes(normalizePortugueseAnswer(token))).length;
      if(["lingua","correcao-linguistica"].includes(criterion.id)){
        const status=relevantResponseWords>=Math.max(20,min*.55)?"observed":relevantResponseWords>=10?"partial":"not-observed";
        return {status,scoreRatio:status==="observed"?1:status==="partial"?.5:0,confidence:.48,observations:(criterion.observations||[]).map(observation=>({...observation,status,confidence:.48,studentEvidence:[]}))};
      }
      if(["estrutura","coerencia"].includes(criterion.id)){
        const status=(sentenceCount>=3&&(connectorCount>=1||paragraphCount>=2))?"observed":sentenceCount>=2?"partial":"not-observed";
        return {status,scoreRatio:status==="observed"?1:status==="partial"?.5:0,confidence:.55,observations:(criterion.observations||[]).map(observation=>({...observation,status,confidence:.55,studentEvidence:[]}))};
      }
      return null;
    };

    const criteria=(item.rubric?.criteria||[]).map(criterion=>{
      const structural=structuralAssessment(criterion);
      if(structural)return {...criterion,...structural,observable:true,autoAssessed:true};
      const sourceObservations=(criterion.observations||[]).length
        ?criterion.observations
        :[{id:criterion.id+"-auto",label:criterion.label}];
      const observations=sourceObservations.map(observation=>{
        const guidance=portugueseObservationGuidance(item,criterion,observation);
        const assessed=assessEvidence(responseText,observation.label,criterion.label,guidance.counts,item.referenceAnswer);
        return {...observation,status:assessed.status,confidence:assessed.confidence,scoreRatio:assessed.scoreRatio,semanticScore:assessed.semanticScore,contradictionDetected:!!assessed.contradictionDetected,ambiguityDetected:!!assessed.ambiguityDetected,studentEvidence:assessed.evidence?[assessed.evidence]:[],autoAssessed:true};
      });
      let aggregate=aggregateCriterionAssessment(observations);
      if(criterion.id==="conteudo"&&Number.isFinite(min)&&min>0){
        const evidenceText=[...new Set(observations.flatMap(observation=>observation.studentEvidence||[]).filter(Boolean))].join(" ");
        const evidenceWords=portugueseWordCount(evidenceText||responseText);
        if(evidenceWords<min){
          const ratio=evidenceWords/min;
          const cap=ratio<.45?.45:ratio<.7?.62:.78;
          aggregate={...aggregate,scoreRatio:Math.min(aggregate.scoreRatio,cap),status:aggregate.status==="observed"?"partial":aggregate.status};
        }
      }
      return {...criterion,...aggregate,observations,observable:true,autoAssessed:true};
    });
    const summary=automaticRubricSummary(criteria,item.maxPoints||item.rubric?.maxPoints||0);
    const pointMap=new Map(summary.criterionPoints.map(row=>[row.id,row]));
    const scoredCriteria=criteria.map(criterion=>({...criterion,...(pointMap.get(criterion.id)||{})}));
    const feedbackSummary=automaticFeedbackForCriteria(scoredCriteria,responseText);
    const scoreExplainability=buildScoreExplainability({awardedPoints:summary.provisionalPoints,maxPoints:item.maxPoints,criteria:scoredCriteria,requiresReview:summary.requiresReview});
    return {
      status:"auto-assessed-provisional",
      final:false,
      responseText,
      correct:null,
      points:null,
      provisionalPoints:summary.provisionalPoints,
      maxPoints:item.maxPoints,
      gradingMode:"automatic-rubric-provisional",
      rubricId:rubricIdFor(item),
      rubricCompleted:true,
      requiresReview:summary.requiresReview,
      autoAssessmentConfidence:summary.confidence,
      wordCount:words,
      wordLimit:{min,max,within:words>=min&&words<=max},
      criteria:scoredCriteria,feedbackSummary,scoreExplainability,
      note:"A app avaliou automaticamente a resposta por critérios. A classificação é provisória quando a interpretação não é totalmente determinística."
    };
  }
  throw new Error(`Unsupported Portuguese response type: ${item.responseType}`);
}

// Resposta aberta à espera da autoavaliação do aluno: a grelha do exame, com tudo por assinalar.
export function portugueseSelfAssessmentResult(item,response){
  if(!item)throw new Error("Portuguese item is required.");
  const responseText=String(response??"");
  const words=portugueseWordCount(responseText);
  const min=item.wordLimit?.min??0;
  const max=item.wordLimit?.max??Number.POSITIVE_INFINITY;
  const criteria=words>0?portugueseExamGrid(item).parameters.map(({id,label,points,checks})=>({
    id,label,points,status:"pending",observable:true,observations:checks.map(check=>({id:check.id,label:check.label,status:"pending",studentEvidence:[]}))
  })):[];
  return {
    status:words>0?"awaiting-rubric":"unanswered",final:false,responseText,correct:null,points:null,provisionalPoints:null,finalScore:null,
    maxPoints:item.maxPoints,gradingMode:PORTUGUESE_SELF_ASSESSMENT_MODE,rubricId:examGridIdFor(item),rubricCompleted:false,
    wordCount:words,wordLimit:{min,max,within:words>=min&&words<=max},criteria
  };
}

// O que o aluno escolhe na grelha (portugueseExamGrid.js) passa a evidência, sem pontos: nas missões,
// uma escolha de cada vez; nos exames, todas as da resposta.
const RUBRIC_EVIDENCE_FOR_LEVEL={met:"observed",partial:"partial","not-yet":"not-observed"};
const LEVEL_FOR_RUBRIC_EVIDENCE=Object.fromEntries(Object.entries(RUBRIC_EVIDENCE_FOR_LEVEL).map(([level,evidence])=>[evidence,level]));
export function assessPortugueseGridCheck(result,check,{status,value=null}){
  return assessPortugueseRubricObservation(result,check.parameterId,check.id,RUBRIC_EVIDENCE_FOR_LEVEL[status],value);
}
export function gridAssessmentFromResult(result){
  return Object.fromEntries((result?.criteria||[]).flatMap(criterion=>criterion.observations).filter(observation=>LEVEL_FOR_RUBRIC_EVIDENCE[observation.status]).map(observation=>[observation.id,{status:LEVEL_FOR_RUBRIC_EVIDENCE[observation.status],...(observation.value?{value:observation.value}:{})}]));
}
export function portugueseCriterionLevelResult(item,response,assessment={}){
  let result=portugueseSelfAssessmentResult(item,response);
  if(result.status==="unanswered")return result;
  for(const [id,entry] of Object.entries(currentGridAssessment(item,assessment)))result=assessPortugueseGridCheck(result,portugueseExamChecks(item).find(check=>check.id===id),entry);
  return result;
}

// Ponto de entrada da app: escolha múltipla e resposta curta continuam com correção
// determinística; as respostas abertas passam pela autoavaliação do aluno.
export function gradePortugueseStudentResponse(item,response){
  if(PORTUGUESE_OPEN_RESPONSE_AUTOMATIC_GRADING||!isPortugueseOpenResponse(item))return gradePortugueseResponse(item,response);
  return portugueseSelfAssessmentResult(item,response);
}

export function portugueseCoverage(items){
  const byDomain=Object.fromEntries(WRITTEN_DOMAIN_IDS.map(domain=>[domain,items.filter(item=>item.domain===domain).length]));
  const missionEligibleByDomain=Object.fromEntries(WRITTEN_DOMAIN_IDS.map(domain=>[domain,items.filter(item=>item.domain===domain&&item.responseType!=="extended-writing").length]));
  return {
    total:items.length,
    byDomain,
    missionEligibleByDomain,
    diagnosticReady:WRITTEN_DOMAIN_IDS.every(domain=>byDomain[domain]>=PORTUGUESE_RELEASE_POLICY.minimumDiagnosticItemsPerDomain),
    missionReady:WRITTEN_DOMAIN_IDS.every(domain=>missionEligibleByDomain[domain]>=PORTUGUESE_RELEASE_POLICY.minimumMissionItemsPerDomain),
    pilotReady:items.length>=PORTUGUESE_RELEASE_POLICY.minimumPilotItems,
    productionEligible:false
  };
}

export function buildPortugueseDiagnostic(items,{years=["10.º","11.º","12.º"]}={}){
  const allowed=new Set(years);
  const eligible=items.filter(item=>allowed.has(item.year)&&WRITTEN_DOMAIN_IDS.includes(item.domain));
  const selected=[];
  for(const domain of WRITTEN_DOMAIN_IDS){
    const candidates=eligible
      .filter(item=>item.domain===domain&&item.responseType!=="extended-writing")
      .sort((a,b)=>(RESPONSE_PRIORITY[a.responseType]??9)-(RESPONSE_PRIORITY[b.responseType]??9)||a.id.localeCompare(b.id));
    const domainSelection=[];
    for(const item of candidates){
      if(domainSelection.length>=PORTUGUESE_RELEASE_POLICY.minimumDiagnosticItemsPerDomain)break;
      if(!domainSelection.some(selectedItem=>selectedItem.year===item.year))domainSelection.push(item);
    }
    for(const item of candidates){
      if(domainSelection.length>=PORTUGUESE_RELEASE_POLICY.minimumDiagnosticItemsPerDomain)break;
      if(!domainSelection.includes(item))domainSelection.push(item);
    }
    if(domainSelection.length<PORTUGUESE_RELEASE_POLICY.minimumDiagnosticItemsPerDomain)throw new Error(`Insufficient diagnostic coverage for ${domain}.`);
    selected.push(...domainSelection);
  }
  return selected;
}

export function portugueseMissionPool(items,{domain,years=["10.º","11.º","12.º"]}={}){
  if(!WRITTEN_DOMAIN_IDS.includes(domain))throw new Error(`Invalid written Portuguese domain: ${domain}`);
  const allowed=new Set(years);
  const pool=items.filter(item=>item.domain===domain&&allowed.has(item.year)&&item.responseType!=="extended-writing");
  return {domain,items:pool,ready:pool.length>=PORTUGUESE_RELEASE_POLICY.minimumMissionItemsPerDomain,required:PORTUGUESE_RELEASE_POLICY.minimumMissionItemsPerDomain};
}

export function portugueseCompetencePriorities(items,progress,{domain=null}={}){
  const competenceIds=[...new Set(items.filter(item=>!domain||item.domain===domain).map(item=>item.competencyId))];
  return competenceIds.map(id=>{
    const evidence=progress?.competence?.[id]||{};
    const attempts=evidence.deterministicAttempts||0;
    const correct=evidence.correct||0;
    const accuracy=attempts?correct/attempts:null;
    const evidenceGap=1-Math.min(attempts/3,1);
    const pendingRubrics=evidence.pendingRubrics||0;
    const rubricReviews=evidence.rubricReviews||0;
    const rubricNeedsReview=evidence.rubricNeedsReview||0;
    const reviewRate=rubricReviews?Math.min(rubricNeedsReview/(rubricReviews*4),1):0;
    const rubricNeed=Math.min(1,reviewRate*.75+(pendingRubrics>0?.25:0));
    const baseNeed=accuracy===null ? .7 : ((1-accuracy)*.8+evidenceGap*.2);
    const need=Math.min(1,baseNeed*.72+rubricNeed*.28);
    return {competencyId:id,attempts,correct,accuracy,need,pendingRubrics,rubricReviews,rubricNeedsReview,rubricNeed};
  }).sort((a,b)=>b.need-a.need||a.attempts-b.attempts||a.competencyId.localeCompare(b.competencyId));
}

export function portugueseStructuralChallenge(item){
  return item?.difficulty?.level||STRUCTURAL_CHALLENGE[item?.cognitive]||2;
}

export function buildAdaptivePortugueseMission(items,{progress,domain=null,competencyId=null,literaryWorkId=null,years=["10.º","11.º","12.º"],level="auto",size=DEFAULT_MISSION_QUESTIONS}={}){
  const missionSize=clampStudySessionSize(size);
  const allowedYears=new Set(years);
  const eligible=items.filter(item=>(!domain||item.domain===domain)&&(!competencyId||item.competencyId===competencyId)&&(!literaryWorkId||item.literaryWorkId===literaryWorkId)&&allowedYears.has(item.year)&&item.responseType!=="extended-writing");
  if(eligible.length<missionSize)throw new Error(`Insufficient adaptive Portuguese mission coverage${literaryWorkId?` for ${literaryWorkId}`:competencyId?` for ${competencyId}`:domain?` for ${domain}`:""}.`);
  const priorities=portugueseCompetencePriorities(eligible,progress,{domain});
  const needById=new Map(priorities.map(row=>[row.competencyId,row.need]));
  const evidencePriorityIds=new Set(priorities.filter(row=>row.rubricNeed>0).slice(0,3).map(row=>row.competencyId));
  // O foco usa o nome geral de cada ponto da grelha: o texto do tópico diria a resposta de uma pergunta
  // que ainda vai aparecer.
  const checksByItem=new Map(eligible.filter(isPortugueseOpenResponse).map(item=>[item.id,portugueseExamChecks(item)]));
  const targetEvidenceObservations=[];
  for(const item of eligible){
    if(!evidencePriorityIds.has(item.competencyId))continue;
    for(const check of checksByItem.get(item.id)||[]){
      const stored=progress?.competence?.[item.competencyId]?.rubricEvidenceByObservation?.[check.id];
      if(["partial","not-observed","unsure"].includes(stored?.status)){
        targetEvidenceObservations.push({competencyId:item.competencyId,criterionId:check.parameterId,observationId:check.id,label:check.focus,status:stored.status});
      }
    }
  }
  const uniqueEvidenceObservations=targetEvidenceObservations.filter((row,index,rows)=>rows.findIndex(other=>other.label===row.label)===index).slice(0,4);
  const targetObservationIds=new Set(uniqueEvidenceObservations.map(row=>row.observationId));
  const sessionRows=[...(progress?.sessions||[]),...(progress?.missionHistory||[])];
  const exposure=new Map();
  const itemById=new Map(items.map(item=>[item.id,item]));
  const templateExposure=new Map();
  for(const id of sessionRows.flatMap(session=>session.itemIds||[])){
    exposure.set(id,(exposure.get(id)||0)+1);
    const templateId=itemById.get(id)?.templateId;
    if(templateId)templateExposure.set(templateId,(templateExposure.get(templateId)||0)+1);
  }
  const recentIds=new Set(sessionRows.slice(-4).flatMap(session=>session.itemIds||[]));
  const targetChallenges=level==="basic"?[1,1,2]:level==="mid"?[2,2,3]:level==="adv"?[3,3,4]:level==="challenge"?[4,4,3]:[1,2,2,3,3,4,2];
  const selected=[];
  const domainCounts={};
  let openCount=0;

  for(let slot=0;slot<missionSize;slot++){
    const target=targetChallenges[slot%targetChallenges.length];
    const candidates=eligible.filter(item=>!selected.includes(item)).filter(item=>{
      if(item.responseType==="restricted-response"&&openCount>=2)return false;
      if(!domain&&(domainCounts[item.domain]||0)>=3)return false;
      return true;
    });
    const pool=candidates.length?candidates:eligible.filter(item=>!selected.includes(item));
    pool.sort((a,b)=>{
      const score=item=>{
        const observationMatch=(checksByItem.get(item.id)||[]).some(check=>targetObservationIds.has(check.id));
        const matchBoost=observationMatch?1.15:0;
        const repeatPenalty=(exposure.get(item.id)||0)*1.4;
        const familyPenalty=item.templateId?(templateExposure.get(item.templateId)||0)*.18:0;
        return (needById.get(item.competencyId)||0)+matchBoost-Math.abs(portugueseStructuralChallenge(item)-target)*.12-(recentIds.has(item.id)?.65:0)-repeatPenalty-familyPenalty;
      };
      return score(b)-score(a)||a.id.localeCompare(b.id);
    });
    const chosen=pool[0];
    if(!chosen)break;
    selected.push(chosen);
    domainCounts[chosen.domain]=(domainCounts[chosen.domain]||0)+1;
    if(chosen.responseType==="restricted-response")openCount++;
  }

  if(selected.length<STUDY_SESSION_MIN_QUESTIONS)throw new Error(`A Portuguese mission or training session must contain at least ${STUDY_SESSION_MIN_QUESTIONS} pedagogically useful interactions.`);
  return {
    items:selected,
    priorities,
    targetCompetencyIds:priorities.slice(0,4).map(row=>row.competencyId),
    targetEvidenceCompetencyIds:[...evidencePriorityIds],
    targetEvidenceObservations:uniqueEvidenceObservations,
    challengeSource:selected.every(item=>item.difficulty?.status==="editorial-provisional")?"editorial-provisional":"structural-proxy",
    recentItemsAvoided:selected.filter(item=>!recentIds.has(item.id)).length
  };
}
