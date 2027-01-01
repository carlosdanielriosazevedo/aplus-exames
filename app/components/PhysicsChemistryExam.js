"use client";
import {useEffect,useMemo,useRef,useState} from "react";
import {Shell,StudySessionHeader} from "./chrome";
import PhysicsChemistryStimulus from "./PhysicsChemistryStimulus";
import ExamSubmissionCheck from "./ExamSubmissionCheck";
import ScienceText from "./ScienceText";
import PhysicsChemistryWrittenReview from "./PhysicsChemistryWrittenReview";
import {textAnswerGiven,writtenAnswerMinimumHint} from "../lib/writtenAnswerMinimum";
import {PhysicsChemistryStepwiseEditor,PhysicsChemistryStepwiseReview} from "./PhysicsChemistryStepwise";
import {PHYSICS_CHEMISTRY_A_FULL_EXAMS,physicsChemistryFullExamByExamId,physicsChemistrySessionItemById} from "../data/physicsChemistryExams";
import {gradePhysicsChemistryStudentResponse} from "../lib/physicsChemistryEngine";
import {isPhysicsChemistrySelfAssessment,physicsChemistrySelfAssessmentResult} from "../lib/physicsChemistryRubric";
import {recordSubjectSession} from "../lib/subjectProgress";
import {hasPhysicsChemistryExamDraft,clearPhysicsChemistryExamDraft,loadPhysicsChemistryExamDraft,savePhysicsChemistryExamDraft} from "../lib/physicsChemistryExamDraft";
import {migratePhysicsChemistryExamDraft} from "../lib/physicsChemistryExamDraftMigration";
import {markStoredDraftOrder,physicsChemistryDraftKey,storedDraftInCurrentOrder} from "../lib/optionOrderDrafts";
import {clearExamElapsed,useExamClock} from "../lib/examClock";

const SUBJECT_ID="physics-chemistry-a";

function answered(item,value){
  if(item.responseType==="multiple-choice")return Number.isInteger(value);
  if(item.responseType==="stepwise")return Object.values(value?.steps||{}).some(row=>row&&typeof row==="object"?Object.values(row).some(part=>String(part??"").trim()):String(row??"").trim());
  // Explicação escrita: pelo menos 8 palavras (decisão de 2026-12-14).
  return textAnswerGiven(item,value);
}

// Explicações escritas sem nota (decisão de 2026-12-14): ficam fora da nota do exame, que passa
// a ser sobre os pontos que a app corrige. Nos opcionais contam os melhores entre esses.
function physicsChemistryExamScorable(item){
  return item?.responseType!=="restricted-response";
}

function examPointsFor(item,result){
  if(!physicsChemistryExamScorable(item))return {points:0,provisional:false,pending:false,unscored:true};
  if(!result||result.status==="unanswered")return {points:0,provisional:false,pending:false};
  if(item.responseType==="multiple-choice")return {points:result.correct?item.examPoints:0,provisional:false,pending:false};
  if(item.responseType==="stepwise"){
    // Com uma etapa por confirmar, contam os pontos das outras.
    const raw=Number(result.provisionalPoints??result.confirmedPoints)||0;
    const max=Number(result.maxPoints)||1;
    return {points:Math.round(raw/max*item.examPoints*10)/10,provisional:true,pending:!!result.requiresReview};
  }
  return {points:0,provisional:true,pending:true};
}

function Stimulus({item}){return <PhysicsChemistryStimulus item={item}/>;}

function ResponseEditor({item,value,onChange,disabled=false}){
  if(item.responseType==="multiple-choice")return <div className="opts">{item.options.map((option,index)=><button type="button" key={option} disabled={disabled} className={value===index?"selected":""} onClick={()=>onChange(index)}><span>{String.fromCharCode(65+index)}</span><ScienceText text={option}/></button>)}</div>;
  if(item.responseType==="stepwise")return <PhysicsChemistryStepwiseEditor item={item} value={value} onChange={onChange} disabled={disabled}/>;
  const hint=disabled?null:writtenAnswerMinimumHint(value);
  return <><textarea className="fqaExamText" disabled={disabled} rows={9} value={typeof value==="string"?value:""} onChange={event=>onChange(event.target.value)} placeholder="Escreve a tua resposta científica..."/>{hint&&<small className="writtenMinimumHint">{hint}</small>}<small className="writtenUnscoredNote">Resposta escrita · sem nota: na revisão, avalias a tua resposta com a grelha. Estes pontos ficam fora da nota da app.</small></>;
}

export default function PhysicsChemistryExam({examId:requestedExamId="fqa-full-715",s,setS,go}){
  const model=physicsChemistryFullExamByExamId(requestedExamId)||PHYSICS_CHEMISTRY_A_FULL_EXAMS[0];
  const blueprint=model.blueprint;
  const rows=useMemo(()=>[...blueprint.mandatoryItems,...blueprint.optionalItems],[blueprint]);
  const examId=model.examId;
  const itemIds=useMemo(()=>rows.map(row=>row.id),[rows]);
  const [initialDraft]=useState(()=>{migratePhysicsChemistryExamDraft(examId,rows.map(row=>row.id));return storedDraftInCurrentOrder(physicsChemistryDraftKey(examId),loadPhysicsChemistryExamDraft(examId,rows.map(row=>row.id)),rows)});
  const [current,setCurrent]=useState(()=>Math.max(0,Math.min(rows.length-1,initialDraft?.index||0)));
  const [answers,setAnswers]=useState(()=>initialDraft?.answers||{});
  const [review,setReview]=useState(()=>!!initialDraft?.review);
  const [submitCheck,setSubmitCheck]=useState(false);
  const [rubricAssessments,setRubricAssessments]=useState(()=>initialDraft?.rubricAssessments||{});
  const [markedForReview,setMarkedForReview]=useState(()=>initialDraft?.markedForReview||[]);
  const [startedAt]=useState(()=>initialDraft?.startedAt||Date.now());
  // Aviso de retoma: só quando havia rascunho ao abrir, e só até à primeira resposta.
  const [resumeNotice,setResumeNotice]=useState(()=>!!initialDraft);
  const [recoveryBlocked]=useState(()=>!initialDraft&&hasPhysicsChemistryExamDraft(examId));
  const recordedRef=useRef(false);
  const item=rows[current];
  const filled=rows.filter(row=>answered(row,answers[row.id])).length;

  const baseResults=useMemo(()=>rows.map(row=>gradePhysicsChemistryStudentResponse(row,answers[row.id])),[rows,answers]);
  // Explicações escritas: o resultado leva a autoavaliação feita na revisão (sem pontos).
  const results=useMemo(()=>baseResults.map((result,i)=>isPhysicsChemistrySelfAssessment(result)?physicsChemistrySelfAssessmentResult(rows[i],result.responseText,rubricAssessments[rows[i].id]||{}):result),[baseResults,rows,rubricAssessments]);
  const scored=useMemo(()=>rows.map((row,index)=>({...examPointsFor(row,results[index]),item:row,result:results[index]})),[rows,results]);
  const mandatory=scored.slice(0,blueprint.mandatoryItems.length);
  const optional=scored.slice(blueprint.mandatoryItems.length);
  const mandatoryKnown=mandatory.reduce((sum,row)=>sum+row.points,0);
  const mandatoryMax=mandatory.filter(row=>!row.unscored).reduce((sum,row)=>sum+row.item.examPoints,0);
  const scorableOptional=optional.filter(row=>!row.unscored);
  const bestOptional=[...scorableOptional].sort((a,b)=>b.points-a.points).slice(0,blueprint.optionalCounted);
  const optionalKnown=bestOptional.reduce((sum,row)=>sum+row.points,0);
  const optionalMax=scorableOptional.map(row=>row.item.examPoints).sort((a,b)=>b-a).slice(0,blueprint.optionalCounted).reduce((sum,points)=>sum+points,0);
  const scorableMax=mandatoryMax+optionalMax;
  const writtenMandatoryPoints=mandatory.filter(row=>row.unscored).reduce((sum,row)=>sum+row.item.examPoints,0);
  const writtenAnswered=scored.filter(row=>row.unscored&&row.result?.status!=="unanswered").length;
  const writtenSelfAssessed=results.filter(row=>isPhysicsChemistrySelfAssessment(row)&&row.rubricCompleted).length;
  const pendingOpen=scored.filter(row=>row.pending).length;
  const hasProvisional=scored.some(row=>row.provisional);
  const baseSeconds=blueprint.durationMinutes*60;
  const toleranceSeconds=blueprint.toleranceMinutes*60;
  // O relógio pausa quando o aluno sai (lib/examClock.js).
  const elapsedSeconds=useExamClock("fqa:"+examId,startedAt,{lastActiveAt:initialDraft?.updatedAt,running:!review});
  const inTolerance=elapsedSeconds>=baseSeconds&&elapsedSeconds<baseSeconds+toleranceSeconds;
  const timeExpired=elapsedSeconds>=baseSeconds+toleranceSeconds;
  const remainingSeconds=inTolerance
    ?Math.max(0,toleranceSeconds-(elapsedSeconds-baseSeconds))
    :Math.max(0,baseSeconds-elapsedSeconds);

  useEffect(()=>{if(timeExpired&&!review)finish({force:true})},[timeExpired,review]);
  useEffect(()=>{
    if(recoveryBlocked)return;
    // As respostas em memória já estão na ordem atual das opções.
    if(savePhysicsChemistryExamDraft(examId,{itemIds,index:current,answers,startedAt,review,rubricAssessments,markedForReview})===true)markStoredDraftOrder(physicsChemistryDraftKey(examId));
  },[answers,current,examId,itemIds,markedForReview,review,rubricAssessments,startedAt]);

  function toggleMarked(id){setMarkedForReview(current=>current.includes(id)?current.filter(row=>row!==id):[...current,id]);}
  function finish({force=false}={}){if(force){setReview(true);return;}setSubmitCheck(true);}

  function saveReviewAndExit(){
    if(!recordedRef.current){
      recordedRef.current=true;
      setS(prev=>recordSubjectSession(prev,{
        subjectId:SUBJECT_ID,
        kind:"full_exam",
        label:blueprint.label,
        items:rows,
        results,
        sessionId:(examId==="fqa-full-715"?"fqa-full-":examId+"-")+startedAt,
        itemById:physicsChemistrySessionItemById
      }));
    }
    clearPhysicsChemistryExamDraft(examId);
    clearExamElapsed("fqa:"+examId);
    go("exams");
  }

  if(recoveryBlocked)return <Shell><div role="alert">Não foi possível recuperar esta prova. As respostas guardadas foram conservadas.</div></Shell>;

  if(submitCheck&&!review)return <Shell className="wideStudentShell fqaSubmitCheckPage">
    <ExamSubmissionCheck
      items={rows}
      answers={answers}
      isAnswered={answered}
      markedIds={markedForReview}
      isRequired={row=>row.examSection==="mandatory"}
      onBack={()=>setSubmitCheck(false)}
      onJump={next=>{setSubmitCheck(false);setCurrent(next)}}
      onConfirm={()=>{setSubmitCheck(false);setReview(true)}}
    />
  </Shell>;

  if(review)return <Shell className="wideStudentShell fqaExamReviewPage">
    <button className="back" onClick={saveReviewAndExit}>← Guardar revisão e voltar aos exames</button>
    <p className="eyebrow">EXAME COMPLETO · PROVA 715 · {blueprint.label.replace("Exame Completo · ","").toUpperCase()}</p>
    <h1>Revisão do Exame Completo</h1>
    <div className="notice"><b>{"Pontos que a app corrige: "+(mandatoryKnown+optionalKnown).toFixed(1)+" / "+scorableMax}</b><span>{"As explicações escritas não têm nota e ficam fora desta conta"+(writtenMandatoryPoints?" ("+writtenMandatoryPoints+" pontos obrigatórios no exame real)":"")+", mesmo depois da tua autoavaliação. "}{pendingOpen?pendingOpen+" problema(s) por etapas têm confiança reduzida. ":""}{hasProvisional?"Os problemas por etapas ficam com classificação provisória quando a app não tem a certeza da correção.":""}</span></div>
    <div className="fqaExamScoreGrid">
      <div><small>Obrigatórios</small><b>{mandatoryKnown.toFixed(1)} / {mandatoryMax}</b><span>Sem as explicações escritas.</span></div>
      <div><small>Opcionais</small><b>{optionalKnown.toFixed(1)} / {optionalMax}</b><span>{"Contam os "+blueprint.optionalCounted+" melhores entre os que a app corrige."}</span></div>
      <div><small>Respostas escritas</small><b>{writtenAnswered}</b><span>{writtenAnswered?"sem nota · "+writtenSelfAssessed+" de "+writtenAnswered+" autoavaliadas":"sem nota"}</span></div>
      <div><small>Respondidas</small><b>{filled} / {rows.length}</b></div>
    </div>
    <p className="muted">Este resultado não é uma nota de exame em 200 pontos: deixa de fora as explicações escritas e é provisório quando inclui problemas por etapas em que a app não tem a certeza da correção.</p>
    <div className="fqaExamReviewList">{rows.map((row,index)=>{
      const result=results[index],score=scored[index],value=answers[row.id];
      const resultLabel=row.responseType==="multiple-choice"?(result.correct?"Correto":"A rever"):result.tooShort?"Curta demais":result.status==="unanswered"?"Sem resposta":row.responseType==="restricted-response"?(result.rubricCompleted?"Autoavaliada":"Por avaliar"):"Provisório";
      return <details id={"fqa-review-"+row.id} key={row.id} className="reviewChapter"><summary><div><small>{row.examSection==="mandatory"?"OBRIGATÓRIO":"OPCIONAL"} · {row.examPoints} pts</small><b>{index+1}. <ScienceText text={row.prompt}/></b></div><span>{resultLabel}</span></summary><div className="reviewChapterBody">
        <Stimulus item={row}/>
        {row.responseType==="multiple-choice"&&<><p><b>A tua resposta:</b> {Number.isInteger(value)?<ScienceText text={row.options[value]}/>:"Sem resposta"}</p><p><b>Resposta correta:</b> <ScienceText text={row.options[row.answerIndex]}/></p><p><ScienceText text={row.explanation}/></p></>}
        {row.responseType==="stepwise"&&<PhysicsChemistryStepwiseReview item={row} result={result}/>}
        {row.responseType==="restricted-response"&&<PhysicsChemistryWrittenReview item={row} responseText={value} assessment={rubricAssessments[row.id]||{}} onChange={isPhysicsChemistrySelfAssessment(result)?assessment=>setRubricAssessments(currentAssessments=>({...currentAssessments,[row.id]:assessment})):null} compact/>}
      </div></details>;
    })}</div>
    {pendingOpen>0&&<div className="notice warning"><b>{pendingOpen} {pendingOpen===1?"problema por etapas com correção":"problemas por etapas com correção"} de confiança reduzida</b><span>A app já atribuiu uma estimativa provisória. Não precisas de preencher nenhuma grelha.</span></div>}
    <button className="primary" onClick={saveReviewAndExit}>Guardar revisão e terminar</button>
  </Shell>;

  return <Shell className="wideStudentShell fqaFullExamPage">
    <StudySessionHeader progress={(current+1)/rows.length*100} label={(current+1)+"/"+rows.length} onExit={()=>{savePhysicsChemistryExamDraft(examId,{itemIds,index:current,answers,startedAt,review,rubricAssessments,markedForReview});go("exams")}} exitLabel="Guardar e sair"/>
    {resumeNotice&&<div className="notice"><b>Rascunho retomado</b><span>As respostas e o tempo de início foram recuperados deste dispositivo.</span></div>}
    <div className="fqaExamMeta"><span>{item.examSection==="mandatory"?"ITEM OBRIGATÓRIO":"ITEM OPCIONAL"}</span><b>{item.examPoints} pontos{physicsChemistryExamScorable(item)?"":" · sem nota"}</b><small>{item.year}</small><strong className={inTolerance?"is-tolerance":""}>{inTolerance?"Tolerância · ":"Tempo · "}{String(Math.floor(remainingSeconds/60)).padStart(2,"0")}:{String(remainingSeconds%60).padStart(2,"0")}</strong></div>
    <Stimulus item={item}/>
    <div className="questionCard">
      <h2><ScienceText text={item.prompt}/></h2>
      <ResponseEditor item={item} value={answers[item.id]} onChange={value=>{setResumeNotice(false);setAnswers(prev=>({...prev,[item.id]:value}))}}/>
      <button type="button" className={"examMarkButton "+(markedForReview.includes(item.id)?"is-marked":"")} onClick={()=>toggleMarked(item.id)}>{markedForReview.includes(item.id)?"★ Marcada para rever":"☆ Marcar para rever"}</button>
    </div>
    <div className="fqaExamNavigation questionActionBar">
      <button className="secondary" disabled={current===0} onClick={()=>setCurrent(value=>value-1)}>← Anterior</button>
      <div className="fqaExamDots">{rows.map((row,index)=><button type="button" key={row.id} className={(index===current?"current ":"")+(answered(row,answers[row.id])?"done ":"")+(markedForReview.includes(row.id)?"marked":"")} onClick={()=>setCurrent(index)} aria-label={"Questão "+(index+1)}>{index+1}</button>)}</div>
      {current<rows.length-1?<button className="primary" onClick={()=>setCurrent(value=>value+1)}>Seguinte →</button>:<button className="primary" onClick={()=>finish()}>Terminar e rever</button>}
    </div>
    <p className="muted fqaExamRule">{inTolerance?"Entraste nos 30 minutos de tolerância. ":""}Durante o Exame Completo não mostramos correções. Podes voltar atrás e alterar respostas antes de terminar; ao esgotar a tolerância, a prova termina automaticamente.</p>
  </Shell>;
}
