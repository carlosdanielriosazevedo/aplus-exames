"use client";
import {useEffect,useMemo,useRef,useState} from "react";
import {Shell,StudySessionHeader} from "./chrome";
import ExamSubmissionCheck from "./ExamSubmissionCheck";
import {MATH_FULL_EXAM_BLUEPRINTS,mathFullExamBlueprint} from "../data/mathFullExams";
import {applyMathFullExam,gradeMathFullExam,mathFullExamRows} from "../lib/mathFullExam";
import {clearMathFullExamDraft,hasMathFullExamDraft,loadMathFullExamDraft,saveMathFullExamDraft} from "../lib/mathFullExamDraft";
import {isResponseAnswered,responseType,stepFeedback,studentResponseLabel,expectedResponseLabel} from "../lib/constructedResponse";
import {recordStudyActivity} from "../lib/engagement";
import {effortXp,recordCompetitiveActivity} from "../lib/competition";
import {claimSessionCompletion} from "../lib/reliability";

const pts=value=>String(value).replace(".",",");

function StepEditor({item,value,onChange,disabled=false}){
  const steps=item.response.steps;
  const current=value?.steps||{};
  return <div className="constructedResponse mathExamSteps">
    <p className="muted">Responde etapa a etapa. Cada etapa vale pontos próprios; uma etapa errada não anula as seguintes.</p>
    {steps.map(step=><label key={step.id} htmlFor={`mfe-${item.id}-${step.id}`}>
      <b>{step.label}</b><span>{step.points} {step.points===1?"ponto":"pontos"}</span>
      <input id={`mfe-${item.id}-${step.id}`} type="text" autoComplete="off" spellCheck={false} disabled={disabled}
        value={current[step.id]||""} placeholder={step.placeholder||"Escreve esta etapa"}
        onChange={event=>onChange({steps:{...current,[step.id]:event.target.value}})}/>
    </label>)}
  </div>;
}

function ResponseEditor({item,value,onChange}){
  if(responseType(item)==="choice")return <div className="opts examOpts">{item.o.map((option,index)=><button type="button" key={`${item.id}-${index}`} className={value===index?"sel":""} onClick={()=>onChange(index)}><b>{String.fromCharCode(65+index)}</b>{option}</button>)}</div>;
  return <StepEditor item={item} value={value} onChange={onChange}/>;
}

function answered(item,value){
  if(responseType(item)==="stepwise")return Object.values(value?.steps||{}).some(row=>String(row??"").trim());
  return isResponseAnswered(item,value);
}

export default function MathFullExam({examId,s,setS,go}){
  const blueprint=mathFullExamBlueprint(examId)||MATH_FULL_EXAM_BLUEPRINTS[0];
  const EXAM_ID=blueprint.id;
  const rows=useMemo(()=>mathFullExamRows(blueprint),[blueprint]);
  const itemIds=useMemo(()=>rows.map(row=>row.id),[rows]);
  const [initialDraft]=useState(()=>loadMathFullExamDraft(EXAM_ID,itemIds));
  // Um rascunho que já não corresponde a esta prova (versão antiga) não é apagado em silêncio.
  const [staleDraft]=useState(()=>!initialDraft&&hasMathFullExamDraft(EXAM_ID));
  const [current,setCurrent]=useState(()=>Math.max(0,Math.min(rows.length-1,initialDraft?.index||0)));
  const [answers,setAnswers]=useState(()=>initialDraft?.answers||{});
  const [markedForReview,setMarkedForReview]=useState(()=>initialDraft?.markedForReview||[]);
  const [startedAt]=useState(()=>initialDraft?.startedAt||Date.now());
  // Relógio pausável: tempo já gasto (guardado) + tempo desde que este ecrã abriu.
  const [baseElapsed]=useState(()=>Math.max(0,Number(initialDraft?.elapsedSeconds)||0));
  const [activeSince]=useState(Date.now);
  const [resumeNotice,setResumeNotice]=useState(()=>!!initialDraft);
  const [submitCheck,setSubmitCheck]=useState(false);
  const [result,setResult]=useState(null);
  const [now,setNow]=useState(Date.now);
  const finishedRef=useRef(false);
  const elapsedRef=useRef(0);
  const item=rows[current];

  const baseSeconds=blueprint.durationMinutes*60;
  const toleranceSeconds=blueprint.toleranceMinutes*60;
  const elapsedSeconds=baseElapsed+Math.max(0,Math.floor((now-activeSince)/1000));
  const inTolerance=elapsedSeconds>=baseSeconds&&elapsedSeconds<baseSeconds+toleranceSeconds;
  const timeExpired=elapsedSeconds>=baseSeconds+toleranceSeconds;
  elapsedRef.current=elapsedSeconds;
  const remainingSeconds=inTolerance?Math.max(0,toleranceSeconds-(elapsedSeconds-baseSeconds)):Math.max(0,baseSeconds-elapsedSeconds);

  useEffect(()=>{
    if(result||staleDraft)return undefined;
    const timer=window.setInterval(()=>setNow(Date.now()),1000);
    return ()=>window.clearInterval(timer);
  },[result,staleDraft]);
  useEffect(()=>{
    if(result||staleDraft||finishedRef.current)return;
    saveMathFullExamDraft(EXAM_ID,{itemIds,index:current,answers,startedAt,elapsedSeconds:elapsedRef.current,markedForReview});
  },[answers,current,itemIds,markedForReview,result,staleDraft,startedAt]);
  // Guarda o tempo gasto a cada 15 s (e ao sair), para retomar sem perder minutos.
  useEffect(()=>{if(!result&&!staleDraft&&elapsedSeconds%15===0&&elapsedSeconds>0)saveMathFullExamDraft(EXAM_ID,{itemIds,index:current,answers,startedAt,elapsedSeconds,markedForReview})},[elapsedSeconds]);
  useEffect(()=>{if(timeExpired&&!result&&!staleDraft)deliver()},[timeExpired,result,staleDraft]);

  function deliver(){
    if(finishedRef.current)return;
    finishedRef.current=true;
    const finishedAt=Date.now();
    const examSeconds=elapsedRef.current;
    const sessionId="math-full-"+EXAM_ID+"-"+startedAt;
    const graded=gradeMathFullExam(rows,answers);
    setResult(graded);
    setSubmitCheck(false);
    clearMathFullExamDraft(EXAM_ID);
    if(!claimSessionCompletion(sessionId))return;
    setS(prev=>{
      let next=applyMathFullExam(prev,{blueprint,rows,answers,startedAt:finishedAt-examSeconds*1000,finishedAt,sessionId});
      const answeredCount=next.lastFullExam?.answeredCount||0;
      next=recordStudyActivity(next,{kind:"full_exam",subjectId:"math-a",xpEarned:effortXp("full_exam",{total:rows.length,answered:answeredCount}),sessionId,at:finishedAt});
      next=recordCompetitiveActivity(next,{kind:"full_exam",subjectId:"math-a",total:rows.length,answered:answeredCount,sessionId,at:finishedAt});
      return next;
    });
  }

  function toggleMarked(id){setMarkedForReview(list=>list.includes(id)?list.filter(row=>row!==id):[...list,id])}
  function saveAndExit(){saveMathFullExamDraft(EXAM_ID,{itemIds,index:current,answers,startedAt,elapsedSeconds,markedForReview});go("exams")}

  if(staleDraft)return <Shell><div role="alert" className="notice warning"><b>Não foi possível retomar este exame.</b><span>O rascunho guardado neste dispositivo pertence a uma versão anterior da prova e foi conservado.</span></div><button className="secondary" onClick={()=>go("exams")}>Voltar aos exames</button></Shell>;

  if(result){
    const {graded,score}=result;
    const counted=new Set(score.countedOptionalIds);
    return <Shell className="wideStudentShell mathFullExamReview">
      <p className="eyebrow">EXAME COMPLETO · PROVA 635 · {blueprint.label.replace("Exame Completo · ","").toUpperCase()}</p>
      <h1>{pts(score.total)} / {blueprint.totalPoints} pontos</h1>
      <div className="fqaExamScoreGrid">
        <div><small>Obrigatórios</small><b>{pts(score.mandatoryScore)} / 160</b></div>
        <div><small>Opcionais</small><b>{pts(score.optionalScore)} / 40</b><span>Contam os 4 melhores.</span></div>
        <div><small>Respondidas</small><b>{rows.filter(row=>answered(row,answers[row.id])).length} / {rows.length}</b></div>
      </div>
      <small className="resultDisclaimer">Resultado deste exame de treino — não é uma previsão da tua nota no Exame Nacional.</small>
      <div className="completedExamReview">{graded.map(({item:row,grade,points},index)=><details key={row.id} open={grade.status!=="correct"} className={`reviewItem ${grade.status||"unanswered"}`}>
        <summary><span>Questão {index+1} · {row.examSection==="mandatory"?"obrigatória":counted.has(row.id)?"opcional · conta":"opcional · não conta"}</span><strong>{pts(points)}/{row.examPoints}</strong></summary>
        <div className="reviewItemBody"><h2>{row.q}</h2>
          {responseType(row)==="choice"
            ?<><div className="reviewAnswer"><small>A tua resposta</small><p>{studentResponseLabel(row,answers[row.id])}</p></div><div className="reviewAnswer correctAnswer"><small>Resposta correta</small><p>{expectedResponseLabel(row)}</p></div></>
            :<div className="stepResults">{grade.stepResults.map(step=><div key={step.stepId} className={step.correct?"correct":"incorrect"}><span>{step.correct?"✓":step.status==="partial"?"◐":"×"}</span><div><b>{step.label} · {pts(step.points)}/{step.maxPoints} pontos</b><small>A tua resposta: {String(answers[row.id]?.steps?.[step.stepId]||"").trim()||"Sem resposta"}</small>{!step.correct&&String(answers[row.id]?.steps?.[step.stepId]||"").trim()&&<small>{stepFeedback(step)}</small>}{!step.correct&&<small>Resposta esperada: {step.expected}</small>}</div></div>)}</div>}
          <div className="reviewResolution"><small>Resolução</small><p>{row.sol||"Ainda não existe uma resolução explicada para esta pergunta."}</p></div>
        </div>
      </details>)}</div>
      <button className="primary" onClick={()=>go("exams")}>Voltar aos exames</button>
    </Shell>;
  }

  if(submitCheck)return <Shell className="wideStudentShell mathFullExamSubmit">
    <ExamSubmissionCheck items={rows} answers={answers} isAnswered={answered} markedIds={markedForReview}
      isRequired={row=>row.examSection==="mandatory"}
      onBack={()=>setSubmitCheck(false)} onJump={next=>{setSubmitCheck(false);setCurrent(next)}} onConfirm={deliver}/>
  </Shell>;

  return <Shell className="wideStudentShell mathFullExamPage">
    <StudySessionHeader progress={(current+1)/rows.length*100} label={(current+1)+"/"+rows.length} onExit={saveAndExit} exitLabel="Guardar e sair"/>
    {resumeNotice&&<div className="notice"><b>Exame retomado</b><span>As respostas e o tempo já gasto foram recuperados deste dispositivo. O relógio esteve parado enquanto estiveste fora.</span></div>}
    <div className="fqaExamMeta"><span>{item.examSection==="mandatory"?"ITEM OBRIGATÓRIO":"ITEM OPCIONAL"}</span><b>{item.examPoints} pontos</b><strong className={inTolerance?"is-tolerance":""}>{inTolerance?"Tolerância · ":"Tempo · "}{String(Math.floor(remainingSeconds/60)).padStart(2,"0")}:{String(remainingSeconds%60).padStart(2,"0")}</strong></div>
    <div className="questionCard">
      <h2>{item.q}</h2>
      <ResponseEditor item={item} value={answers[item.id]} onChange={value=>{setResumeNotice(false);setAnswers(prev=>({...prev,[item.id]:value}))}}/>
      <button type="button" className={"examMarkButton "+(markedForReview.includes(item.id)?"is-marked":"")} onClick={()=>toggleMarked(item.id)}>{markedForReview.includes(item.id)?"★ Marcada para rever":"☆ Marcar para rever"}</button>
    </div>
    <div className="fqaExamNavigation questionActionBar">
      <button className="secondary" disabled={current===0} onClick={()=>setCurrent(value=>value-1)}>← Anterior</button>
      <div className="fqaExamDots">{rows.map((row,index)=><button type="button" key={row.id} className={(index===current?"current ":"")+(answered(row,answers[row.id])?"done ":"")+(markedForReview.includes(row.id)?"marked":"")} onClick={()=>setCurrent(index)} aria-label={"Questão "+(index+1)}>{index+1}</button>)}</div>
      {current<rows.length-1?<button className="primary" onClick={()=>setCurrent(value=>value+1)}>Seguinte →</button>:<button className="primary" onClick={()=>setSubmitCheck(true)}>Terminar e entregar</button>}
    </div>
    <p className="muted fqaExamRule">{inTolerance?"Entraste nos 30 minutos de tolerância. ":""}Durante o Exame Completo não mostramos correções. Podes voltar atrás e alterar respostas antes de entregar. «Guardar e sair» para o relógio; ao esgotar a tolerância, a prova é entregue automaticamente. {blueprint.scoringNote}</p>
  </Shell>;
}
