"use client";
import {useEffect,useMemo,useRef,useState} from "react";
import {Shell,StudySessionHeader} from "./chrome";
import ExamSubmissionCheck from "./ExamSubmissionCheck";
import {MATH_FULL_EXAM_BLUEPRINTS,mathFullExamBlueprint} from "../data/mathFullExams";
import {MATH_OPTIONAL_THEMES} from "../data/mathFullExamModel1";
import {applyMathFullExam,gradeMathFullExam,isMathOptionalTheme,mathFullExamDefaultTheme,mathFullExamDraftItemIds,mathFullExamRows} from "../lib/mathFullExam";
import {clearMathFullExamDraft,hasMathFullExamDraft,loadMathFullExamDraft,saveMathFullExamDraft} from "../lib/mathFullExamDraft";
import {isResponseAnswered,responseType,stepFeedback,stepOutcome,studentResponseLabel,expectedResponseLabel} from "../lib/constructedResponse";
import {recordStudyActivity} from "../lib/engagement";
import {effortXp,recordCompetitiveActivity} from "../lib/competition";
import {claimSessionCompletion} from "../lib/reliability";

const pts=value=>String(value).replace(".",",");

function StepEditor({item,value,onChange,disabled=false}){
  const steps=item.response.steps;
  const current=value?.steps||{};
  return <div className="constructedResponse mathExamSteps">
    <p className="muted">Responde etapa a etapa. Cada etapa vale pontos próprios; uma etapa errada não anula as seguintes. Basta o que a etapa pede. Se escreveres mais passos, um engano numa conta desconta 1 ponto, como no exame nacional.</p>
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

const themeLabel=id=>MATH_OPTIONAL_THEMES.find(theme=>theme.id===id)?.label||"";

// Informação-Prova 635 de 2027: o item do tema opcional tem três versões; só conta a do
// tema escolhido. A escolha vem do perfil quando o aluno indicou um só tema.
function ThemeChoice({value,onChoose}){
  return <div className="mathThemeChoice" role="group" aria-label="Tema opcional">
    <p><b>Item do tema opcional.</b> Este número tem três itens, um por tema opcional. Responde só ao do tema que estudaste; só esse conta.</p>
    <div className="mathThemeChoiceOptions">{MATH_OPTIONAL_THEMES.map(theme=><button type="button" key={theme.id} aria-pressed={value===theme.id} className={value===theme.id?"sel":""} onClick={()=>onChoose(theme.id)}>{theme.label}</button>)}</div>
  </div>;
}

function answered(item,value){
  if(responseType(item)==="stepwise")return Object.values(value?.steps||{}).some(row=>String(row??"").trim());
  return isResponseAnswered(item,value);
}

// Recomeçar depois de um rascunho de outra versão da prova monta uma tentativa nova
// (relógio, respostas e início a zero).
export default function MathFullExam(props){
  const [attempt,setAttempt]=useState(0);
  return <MathFullExamAttempt key={attempt} {...props} onRestart={()=>setAttempt(value=>value+1)}/>;
}

function MathFullExamAttempt({examId,s,setS,go,onRestart}){
  const blueprint=mathFullExamBlueprint(examId)||MATH_FULL_EXAM_BLUEPRINTS[0];
  const EXAM_ID=blueprint.id;
  const itemIds=useMemo(()=>mathFullExamDraftItemIds(blueprint),[blueprint]);
  const [initialDraft]=useState(()=>loadMathFullExamDraft(EXAM_ID,itemIds));
  const [themeChoice,setThemeChoice]=useState(()=>isMathOptionalTheme(initialDraft?.themeChoice)?initialDraft.themeChoice:mathFullExamDefaultTheme(s?.profile));
  const rows=useMemo(()=>mathFullExamRows(blueprint,themeChoice),[blueprint,themeChoice]);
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
    saveMathFullExamDraft(EXAM_ID,{itemIds,index:current,answers,startedAt,elapsedSeconds:elapsedRef.current,markedForReview,themeChoice});
  },[answers,current,itemIds,markedForReview,result,staleDraft,startedAt,themeChoice]);
  // Guarda o tempo gasto a cada 15 s (e ao sair), para retomar sem perder minutos.
  useEffect(()=>{if(!result&&!staleDraft&&elapsedSeconds%15===0&&elapsedSeconds>0)saveMathFullExamDraft(EXAM_ID,{itemIds,index:current,answers,startedAt,elapsedSeconds,markedForReview,themeChoice})},[elapsedSeconds]);
  useEffect(()=>{if(timeExpired&&!result&&!staleDraft)deliver()},[timeExpired,result,staleDraft]);

  function deliver(){
    if(finishedRef.current)return;
    finishedRef.current=true;
    const finishedAt=Date.now();
    const examSeconds=elapsedRef.current;
    const sessionId="math-full-"+EXAM_ID+"-"+startedAt;
    // Só as respostas dos itens que contam: a de outro tema opcional não entra no registo.
    const deliveredAnswers=Object.fromEntries(rows.filter(row=>answers[row.id]!==undefined&&!(row.optionalThemeGroup&&!themeChoice)).map(row=>[row.id,answers[row.id]]));
    const graded=gradeMathFullExam(rows,deliveredAnswers);
    setResult(graded);
    setSubmitCheck(false);
    clearMathFullExamDraft(EXAM_ID);
    if(!claimSessionCompletion(sessionId))return;
    setS(prev=>{
      let next=applyMathFullExam(prev,{blueprint,rows,answers:deliveredAnswers,startedAt:finishedAt-examSeconds*1000,finishedAt,sessionId,optionalTheme:themeChoice});
      const answeredCount=next.lastFullExam?.answeredCount||0;
      next=recordStudyActivity(next,{kind:"full_exam",subjectId:"math-a",xpEarned:effortXp("full_exam",{total:rows.length,answered:answeredCount}),sessionId,at:finishedAt});
      next=recordCompetitiveActivity(next,{kind:"full_exam",subjectId:"math-a",total:rows.length,answered:answeredCount,sessionId,at:finishedAt});
      return next;
    });
  }

  function toggleMarked(id){setMarkedForReview(list=>list.includes(id)?list.filter(row=>row!==id):[...list,id])}
  function saveAndExit(){saveMathFullExamDraft(EXAM_ID,{itemIds,index:current,answers,startedAt,elapsedSeconds,markedForReview,themeChoice});go("exams")}
  // Trocar de tema mantém as respostas de cada versão e passa a marca «rever» para a nova.
  function chooseTheme(theme){
    const groupIds=(blueprint.optionalThemeItems||[]).map(row=>row.id);
    const nextId=(blueprint.optionalThemeItems||[]).find(row=>row.optionalTheme===theme)?.id;
    setResumeNotice(false);
    setMarkedForReview(list=>nextId&&list.some(id=>groupIds.includes(id))?[...list.filter(id=>!groupIds.includes(id)),nextId]:list);
    setThemeChoice(theme);
  }

  function restart(){
    if(typeof window!=="undefined"&&!window.confirm("Recomeçar apaga as respostas guardadas deste exame neste dispositivo. Queres recomeçar?"))return;
    clearMathFullExamDraft(EXAM_ID);
    onRestart?.();
  }
  if(staleDraft)return <Shell><div role="alert" className="notice warning"><b>Não foi possível retomar este exame.</b><span>O rascunho guardado neste dispositivo pertence a uma versão anterior da prova, que entretanto mudou. Podes recomeçar o exame do início; o rascunho antigo só é apagado se recomeçares.</span></div><button className="primary" onClick={restart}>Recomeçar este exame</button><button className="secondary" onClick={()=>go("exams")}>Voltar aos exames</button></Shell>;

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
        <summary><span>Questão {index+1} · {row.optionalThemeGroup?(themeChoice?`obrigatória · tema opcional: ${themeLabel(themeChoice)}`:"obrigatória · tema opcional não escolhido"):row.examSection==="mandatory"?"obrigatória":counted.has(row.id)?"opcional · conta":"opcional · não conta"}</span><strong>{pts(points)}/{row.examPoints}</strong></summary>
        {row.optionalThemeGroup&&!themeChoice?<div className="reviewItemBody"><p>Não escolheste o tema opcional, por isso este item ficou sem resposta. No exame nacional respondes só ao item do tema que estudaste.</p></div>
        :<div className="reviewItemBody"><h2>{row.q}</h2>
          {responseType(row)==="choice"
            ?<><div className="reviewAnswer"><small>A tua resposta</small><p>{studentResponseLabel(row,answers[row.id])}</p></div><div className="reviewAnswer correctAnswer"><small>Resposta correta</small><p>{expectedResponseLabel(row)}</p></div></>
            :<div className="stepResults">{grade.stepResults.map(step=><div key={step.stepId} className={stepOutcome(step).className}><span>{stepOutcome(step).mark}</span><div><b>{step.label} · {pts(step.points)}/{step.maxPoints} pontos</b><small>A tua resposta: {String(answers[row.id]?.steps?.[step.stepId]||"").trim()||"Sem resposta"}</small>{(!step.correct||step.reason||step.unverifiedSteps)&&String(answers[row.id]?.steps?.[step.stepId]||"").trim()&&<small>{stepFeedback(step)}</small>}{!step.correct&&<small>Resposta esperada: {step.expected}</small>}</div></div>)}</div>}
          <div className="reviewResolution"><small>Resolução</small><p>{row.sol||"Ainda não existe uma resolução explicada para esta pergunta."}</p></div>
        </div>}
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
    <div className="fqaExamMeta"><span>{item.optionalThemeGroup?"ITEM OBRIGATÓRIO · TEMA OPCIONAL":item.examSection==="mandatory"?"ITEM OBRIGATÓRIO":"ITEM OPCIONAL"}</span><b>{item.examPoints} pontos</b><strong className={inTolerance?"is-tolerance":""}>{inTolerance?"Tolerância · ":"Tempo · "}{String(Math.floor(remainingSeconds/60)).padStart(2,"0")}:{String(remainingSeconds%60).padStart(2,"0")}</strong></div>
    <div className="questionCard">
      {item.optionalThemeGroup&&<ThemeChoice value={themeChoice} onChoose={chooseTheme}/>}
      {item.optionalThemeGroup&&!themeChoice?<p className="muted mathThemeChoicePending">Escolhe o tema para ver o item.</p>:<>
        <h2>{item.q}</h2>
        <ResponseEditor key={item.id} item={item} value={answers[item.id]} onChange={value=>{setResumeNotice(false);setAnswers(prev=>({...prev,[item.id]:value}))}}/>
      </>}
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
