"use client";
import {localDayKey} from "../lib/engagement";
import {SaveProgressPrompt} from "./SaveProgressPrompt";
import dynamic from "next/dynamic";
const InstallAppPrompt=dynamic(()=>import("./InstallAppPrompt"),{ssr:false});
// «Rever matéria» só se descarrega quando o aluno a abre (Fase 1 do plano «app de topo»).
const PhysicsChemistryLearnPanel=dynamic(()=>import("./PhysicsChemistryLearnPanel"),{ssr:false,loading:()=><div className="cloudLoading" role="status">A abrir a matéria…</div>});
import {useEffect,useState} from "react";
import {Apronso,ApronsoNudge,FriendsBetaRibbon,Shell,StudentNav,StudentTop,StudySessionHeader} from "./chrome";
import StudyModeHub from "./StudyModeHub";
import PausedActivityEyebrow,{PausedSessionMeta,PausedSessionStatus,pausedPosition} from "./PausedActivityEyebrow";
import PausedSessionCard from "./PausedSessionCard";
import PhysicsChemistryStimulus from "./PhysicsChemistryStimulus";
import {PhysicsChemistryStepwiseEditor,PhysicsChemistryStepwiseReview} from "./PhysicsChemistryStepwise";
import {gradePhysicsChemistryStepwise} from "../lib/physicsChemistryStepwiseGrader";
import {PHYSICS_CHEMISTRY_A_DOMAINS,PHYSICS_CHEMISTRY_A_ITEMS,physicsChemistryDomainById,physicsChemistryItemById} from "../data/physicsChemistryFoundation";
import {withoutSuspendedItems} from "../lib/contentSuspensions";
import {physicsChemistrySubtopicById,physicsChemistrySubtopicsForDomain} from "../data/physicsChemistryTaxonomy";
import {physicsChemistryMiniExamById} from "../data/physicsChemistryMiniExams";
import {PHYSICS_CHEMISTRY_A_FULL_EXAMS,physicsChemistrySessionItemById} from "../data/physicsChemistryExams";
import {buildAdaptivePhysicsChemistryMission,buildPhysicsChemistryDiagnostic,gradePhysicsChemistryStudentResponse,physicsChemistryCoverage,physicsChemistryScope} from "../lib/physicsChemistryEngine";
import {advanceSubjectSession,beginSubjectSession,createSubjectSessionId,recordSubjectSession,resetSubjectProgress,subjectDomainEvidence,subjectProgressFor,quarantineUnrecoverableSubjectSession,restoredSubjectAnswer,todaysMissionAssignment,assignDailyMission} from "../lib/subjectProgress";
import {activateSubjectState,finishSubjectOnboardingState,subjectGoal,subjectOnboardingStep} from "../lib/subjectWorkspace";
import {subjectMissionCompletedToday} from "../lib/engagement";
import {loadPhysicsChemistryExamDraft,physicsChemistryDraftAgeLabel} from "../lib/physicsChemistryExamDraft";
import {migratePhysicsChemistryExamDraft} from "../lib/physicsChemistryExamDraftMigration";
import {answerOptionState} from "../lib/feedbackCopy";
import PhysicsChemistryWrittenReview from "./PhysicsChemistryWrittenReview";
import {isPhysicsChemistrySelfAssessment,physicsChemistrySelfAssessmentMap,physicsChemistrySelfAssessmentResult,restorePhysicsChemistrySelfAssessment} from "../lib/physicsChemistryRubric";
import {writtenAnswerLongEnough,writtenAnswerMinimumHint} from "../lib/writtenAnswerMinimum";
import ContentReportButton from "./ContentReportButton";
import ScienceText from "./ScienceText";
import {useOnboardingDraft,clearOnboardingDraft} from "../lib/onboardingDraft";
import {useRequiredFields,RequiredMark,RequiredMessage,MissingSummary} from "./RequiredFields";
import {useRevealFeedback} from "../lib/revealFeedback";
import {COLLECTING_OVERALL_COPY,PARTIAL_OVERALL_COPY,PRUDENT_ESTIMATE_COPY,areaEvidencePercent,collectingEvidenceLabel,overallEvidencePercent,wholeEvidence} from "../lib/progressEvidence";
import {announceMissionCompleted} from "../lib/studyFeedback";

const SUBJECT_ID="physics-chemistry-a";
const SCHOOL_YEARS=["10.º","11.º"];

function curriculumYear(profileYear){
  return profileYear==="10.º"?"10.º":"11.º";
}

function allDomainIdsForYear(year){
  return PHYSICS_CHEMISTRY_A_DOMAINS.filter(row=>row.year===year).map(row=>row.id);
}

function allDomainIds(){
  return PHYSICS_CHEMISTRY_A_DOMAINS.map(row=>row.id);
}

function allSubtopicIdsForYear(year){
  return PHYSICS_CHEMISTRY_A_DOMAINS.filter(row=>row.year===year).flatMap(row=>physicsChemistrySubtopicsForDomain(row.id).map(topic=>topic.id));
}

function allSubtopicIds(){
  return PHYSICS_CHEMISTRY_A_DOMAINS.flatMap(row=>physicsChemistrySubtopicsForDomain(row.id).map(topic=>topic.id));
}

function initialTaught(settings,year){
  const allowedSubtopics=new Set(allSubtopicIdsForYear(year));
  const allowedDomains=new Set(allDomainIdsForYear(year));
  const saved=Array.isArray(settings?.taughtUnitIds)?settings.taughtUnitIds:[];
  const expanded=[];
  for(const id of saved){
    if(allowedSubtopics.has(id))expanded.push(id);
    else if(allowedDomains.has(id))expanded.push(...physicsChemistrySubtopicsForDomain(id).map(topic=>topic.id));
  }
  return [...new Set(expanded)];
}

export default function PhysicsChemistrySubject({s,setS,go,view="home",autoResumeDiagnostic=false}){
  const currentYear=curriculumYear(s.profile?.schoolYear);
  const settings=s.subjectSettings?.[SUBJECT_ID]||{};
  const taughtUnitIds=initialTaught(settings,currentYear);
  const finishedSecondary=s.profile?.schoolYear==="Já terminei o secundário";
  const completedFqaCourse=finishedSecondary||s.profile?.schoolYear==="12.º";
  // Na configuração inicial, a matéria assinalada sobrevive a recarregar a página.
  const scopeDraftKey=view==="curriculumOnboard"&&!completedFqaCourse?"curriculum:physics-chemistry-a":null;
  const [scopeDraft,setScopeDraft]=useOnboardingDraft(scopeDraftKey,()=>completedFqaCourse?allSubtopicIds():taughtUnitIds,{accept:value=>Array.isArray(value)&&value.every(id=>typeof id==="string")});
  const scopeIncomplete=view==="curriculumOnboard"&&currentYear!=="10.º"&&scopeDraft.length===0;
  const scopeFields=useRequiredFields(scopeIncomplete?[{key:"curriculum",label:"assinalar a matéria dada"}]:[]);
  const initialPracticeDomain=allDomainIdsForYear(currentYear)[0]||null;
  const [practiceYear,setPracticeYear]=useState(currentYear);
  const [practiceDomain,setPracticeDomain]=useState(initialPracticeDomain);
  const [practiceSubtopic,setPracticeSubtopic]=useState(()=>initialPracticeDomain?physicsChemistrySubtopicsForDomain(initialPracticeDomain)[0]?.id||null:null);
  const [practiceLevel,setPracticeLevel]=useState("auto");
  const [session,setSession]=useState(null);
  const [answer,setAnswer]=useState(null);
  const [feedback,setFeedback]=useState(null);
  // Depois de Responder: descer até ao início da correção se estiver fora do ecrã.
  useRevealFeedback(!!feedback);
  const [results,setResults]=useState([]);
  const [rubricAssessment,setRubricAssessment]=useState({});
  const [examDrafts,setExamDrafts]=useState([]);
  const progress=subjectProgressFor(s,SUBJECT_ID);
  // Perguntas suspensas (erro conhecido) ficam de fora de tudo o que o aluno faz.
  const studentItems=withoutSuspendedItems(PHYSICS_CHEMISTRY_A_ITEMS);
  const scopedItems=completedFqaCourse?studentItems:physicsChemistryScope(studentItems,currentYear,taughtUnitIds);
  const coverage=physicsChemistryCoverage(studentItems);
  const scopedCoverage=physicsChemistryCoverage(scopedItems);
  const onboardingStep=subjectOnboardingStep(s,SUBJECT_ID);
  const onboardingDoneScreen="home";
  // Uma Missão principal por disciplina por dia: a de outra disciplina não fecha esta.
  // Enquanto o diagnóstico desta disciplina não estiver feito, ele é a ação dominante.
  const missionDone=subjectMissionCompletedToday(s,SUBJECT_ID)&&!!progress.diagnosticDone;
  // Missão feita e exame em pausa: retomá-lo passa a ser a ação principal da Home.
  const promotedExamDraft=missionDone&&!progress.lastPosition?(examDrafts[0]||null):null;
  useEffect(()=>{
    if(!["home","exams"].includes(view))return;
    const mini1=physicsChemistryMiniExamById("fqa-mini-1");
    const mini2=physicsChemistryMiniExamById("fqa-mini-2");
    const candidates=[
      {id:mini1.id,title:mini1.label,route:"physicsChemistryMini1",itemIds:mini1.items.map(row=>row.id)},
      {id:mini2.id,title:mini2.label,route:"physicsChemistryMini2",itemIds:mini2.items.map(row=>row.id)},
      ...PHYSICS_CHEMISTRY_A_FULL_EXAMS.map(({examId,route,title,blueprint})=>({id:examId,title,route,itemIds:[...blueprint.mandatoryItems,...blueprint.optionalItems].map(row=>row.id)}))
    ];
    setExamDrafts(candidates.map(candidate=>{
      migratePhysicsChemistryExamDraft(candidate.id,candidate.itemIds);
      const draft=loadPhysicsChemistryExamDraft(candidate.id,candidate.itemIds);
      return draft?{...candidate,draft}:null;
    }).filter(Boolean));
  },[view]);

  useEffect(()=>{
    if(!session||session.finished)return;
    setS(prev=>{
      const active=subjectProgressFor(prev,SUBJECT_ID).lastPosition;
      if(!active||active.sessionId!==session.sessionId)return prev;
      return advanceSubjectSession(prev,SUBJECT_ID,{sessionId:session.sessionId,
        current:session.current,
        results,
        currentResult:feedback,
        currentAnswer:answer
      });
    });
  },[answer,feedback,results,session?.current,session?.finished,session?.sessionId,setS]);

  const sharedTop=<StudentTop s={s} go={go}><details className="studentMenu"><summary aria-label="Abrir menu">•••</summary><div>
    <button onClick={()=>go("curriculumSettings")}>Matéria dada na escola</button>
    <button onClick={()=>go("profileSettings")}>Ano e percurso escolar</button>
    <button onClick={()=>go("goalSettings")}>Objetivo: {subjectGoal(s,SUBJECT_ID)} valores</button>
    {(progress.sessions.length>0||progress.lastPosition||examDrafts.length>0)&&<button onClick={resetPhysicsChemistry}>Repor progresso de Física e Química A</button>}
  </div></details></StudentTop>;
  const sharedNav=<StudentNav active={view==="home"?"home":view==="progress"?"progress":"train"} go={go} s={s}/>;

  function start(kind,items,label,domain=null){
    // Nunca substituir uma tentativa pendente: apenas permitir a retoma.
    if(progress.lastPosition){resume();return}
    const sessionId=createSubjectSessionId(SUBJECT_ID,kind);
    setSession({sessionId,kind,label,domain,items,current:0});
    setAnswer(null);setFeedback(null);setResults([]);setRubricAssessment({});
    setS(prev=>beginSubjectSession(prev,{subjectId:SUBJECT_ID,sessionId,kind,label,domain,items}));
  }

  function startDiagnostic(){start("diagnostic",buildPhysicsChemistryDiagnostic(scopedItems),"Diagnóstico")}
  function startMission(domain=null){
    // A Missão recomendada do dia fica congelada: reabrir no mesmo dia repete as mesmas perguntas.
    const day=localDayKey(Date.now());
    if(!domain){
      const frozen=todaysMissionAssignment(s,SUBJECT_ID,day);
      const frozenItems=frozen?frozen.itemIds.map(physicsChemistryItemById).filter(Boolean):[];
      if(frozen&&frozenItems.length===frozen.itemIds.length){start("mission",frozenItems,frozen.label||"Missão recomendada",null);return}
    }
    const built=buildAdaptivePhysicsChemistryMission(scopedItems,{progress,domain,size:7});
    const label=domain?"Missão · "+(physicsChemistryDomainById(domain)?.shortTitle||domain):"Missão recomendada";
    if(!domain&&!progress.lastPosition)setS(prev=>assignDailyMission(prev,SUBJECT_ID,{day,itemIds:built.items.map(item=>item.id),label}));
    start("mission",built.items,label,domain);
  }
  function startPractice(){
    const available=practiceSubtopic?(coverage.bySubtopic[practiceSubtopic]||0):(coverage.byDomain[practiceDomain]||0);
    const size=Math.max(7,Math.min(8,available));
    const built=buildAdaptivePhysicsChemistryMission(studentItems,{progress,domain:practiceDomain,subtopicId:practiceSubtopic,year:practiceYear,level:practiceLevel,size});
    const domainLabel=physicsChemistryDomainById(practiceDomain)?.shortTitle||practiceYear;
    const subtopicLabel=physicsChemistrySubtopicById(practiceSubtopic)?.label;
    start("training",built.items,"Praticar · "+[domainLabel,subtopicLabel].filter(Boolean).join(" · "),practiceDomain);
  }

  function answerReady(item){
    if(item.responseType==="multiple-choice")return Number.isInteger(answer);
    if(item.responseType==="stepwise")return Object.values(answer?.steps||{}).some(value=>value&&typeof value==="object"?Object.values(value).some(part=>String(part??"").trim().length>0):String(value??"").trim().length>0);
    // Explicação escrita: pelo menos 8 palavras (decisão de 2026-12-14).
    return writtenAnswerLongEnough(answer);
  }

  function submit(){
    if(feedback)return;
    const item=session.items[session.current];
    if(!answerReady(item))return;
    const result=gradePhysicsChemistryStudentResponse(item,answer);
    const nextResults=[...results,result];
    setFeedback(result);setResults(nextResults);
    setS(prev=>advanceSubjectSession(prev,SUBJECT_ID,{sessionId:session.sessionId,current:session.current,results:nextResults,currentResult:result,currentAnswer:answer}));
  }

  // Autoavaliação da explicação escrita: cada escolha fica guardada na sessão em pausa.
  function assessWritten(assessment){
    if(!isPhysicsChemistrySelfAssessment(feedback))return;
    const item=session.items[session.current];
    const result=physicsChemistrySelfAssessmentResult(item,feedback.responseText,assessment);
    const nextResults=[...results.slice(0,-1),result];
    setFeedback(result);setResults(nextResults);
    setS(prev=>advanceSubjectSession(prev,SUBJECT_ID,{sessionId:session.sessionId,current:session.current,results:nextResults,currentResult:result,currentAnswer:answer}));
  }

  function next(){
    if(!feedback)return;
    // Como em Português, só se avança depois de avaliar todos os critérios.
    if(isPhysicsChemistrySelfAssessment(feedback)&&!feedback.rubricCompleted)return;
    if(session.current>=session.items.length-1){
      const finalResults=feedback?[...results.slice(0,-1),feedback]:results;
      setResults(finalResults);
      setS(prev=>recordSubjectSession(prev,{subjectId:SUBJECT_ID,kind:session.kind,label:session.label,domain:session.domain,items:session.items,results:finalResults,sessionId:session.sessionId,itemById:physicsChemistrySessionItemById}));
      setSession(current=>({...current,finished:true}));
      if(session.kind==="mission")announceMissionCompleted(SUBJECT_ID);
      return;
    }
    const current=session.current+1;
    setSession(prev=>({...prev,current}));
    setAnswer(null);setFeedback(null);setRubricAssessment({});
    setS(prev=>advanceSubjectSession(prev,SUBJECT_ID,{sessionId:session.sessionId,current,results,currentResult:null,currentAnswer:null}));
  }

  const unrecoverableSession=!!progress.lastPosition?.itemIds?.length&&progress.lastPosition.itemIds.some(itemId=>!physicsChemistryItemById(itemId));
  function recoverUnrecoverableSession(){
    if(!unrecoverableSession)return;
    if(!window.confirm("Esta sessão não pode ser retomada porque faltam perguntas. Arquivar a tentativa interrompida por erro técnico, sem XP nem alterações ao Domínio, e permitir uma nova avaliação?"))return;
    setS(prev=>quarantineUnrecoverableSubjectSession(prev,SUBJECT_ID,progress.lastPosition.itemIds.filter(itemId=>!!physicsChemistryItemById(itemId))));
    setSession(null);
    go("home");
  }

  function resume(){
    const saved=progress.lastPosition;
    if(!saved)return;
    const items=saved.itemIds.map(physicsChemistryItemById).filter(Boolean);
    if(items.length!==saved.itemIds.length){
      window.alert("Não foi possível recuperar esta sessão porque faltam perguntas. O teu progresso continua guardado.");
      return;
    }
    const current=Math.min(saved.current,items.length-1);
    setSession({sessionId:saved.sessionId,kind:saved.kind,label:saved.label,domain:saved.domain,items,current});
    const item=items[current],savedAnswer=restoredSubjectAnswer(saved,item);
    // O resultado guardado de um problema por etapas não tem as mensagens: refaz-se a partir da resposta.
    const savedResult=saved.currentResult&&item.responseType==="stepwise"&&savedAnswer?gradePhysicsChemistryStepwise(item,savedAnswer):saved.currentResult;
    setResults(saved.results||[]);setAnswer(savedAnswer);setFeedback(restorePhysicsChemistrySelfAssessment(item,saved.currentResult)||savedResult||null);
  }

  useEffect(()=>{
    if(autoResumeDiagnostic&&progress.lastPosition)resume();
  },[]);

  function resetPhysicsChemistry(){
    if(progress.lastPosition||examDrafts.length){window.alert("Há uma avaliação em curso. Continua e conclui a sessão antes de repor o progresso.");return}
    if(!window.confirm("Repor apenas o progresso de Física e Química A?"))return;
    setS(prev=>resetSubjectProgress(prev,SUBJECT_ID));setSession(null);setResults([]);setAnswer(null);setFeedback(null);setRubricAssessment({});
  }

  if(session?.finished){
    const deterministic=results.filter(result=>result?.final===true&&typeof result.correct==="boolean");
    const correct=deterministic.filter(result=>result.correct).length;
    // Explicações escritas sem nota (2026-12-14) contam à parte: não ficam «por corrigir».
    // Conta-se pelo tipo de pergunta, para uma sessão começada antes da mudança também ficar certa.
    const isWritten=index=>session.items[index]?.responseType==="restricted-response";
    const written=results.filter((result,index)=>isWritten(index)&&result&&result.status!=="unanswered").length;
    const pending=results.filter((result,index)=>!isWritten(index)&&result&&result.final!==true&&result.status!=="unanswered").length;
    const unanswered=results.filter(result=>result?.status==="unanswered").length;
    const title=session.kind==="mission"?"Missão concluída":session.kind==="diagnostic"?"Diagnóstico concluído":"Treino concluído";
    const primaryLabel=session.kind==="diagnostic"?"Ir para o menu inicial":"Voltar ao menu inicial";
    const primaryTarget="home";
    return <Shell>
      <div className="centered completionMoment">
        <Apronso pose="celebrate" className="resultApronso" alt={"Apronso celebra: "+title}/>
        <p className="eyebrow">{session.label.toUpperCase()}</p>
        <h1>{title}</h1>
        <p className="muted">{session.kind==="training"?"O Treino Livre serviu para praticar e não altera diretamente o teu Domínio.":"A sessão ficou guardada no teu progresso de Física e Química A."}</p>
      </div>
      <div className="subjectStats">
        <div><b>{session.items.length}</b><span>itens</span></div>
        <div><b>{deterministic.length?correct+"/"+deterministic.length:"—"}</b><span>respostas objetivas corretas</span></div>
        {pending>0&&<div><b>{pending}</b><span>problemas por etapas com correção provisória</span></div>}
        {written>0&&<div><b>{written}</b><span>{written===1?"resposta escrita com autoavaliação":"respostas escritas com autoavaliação"}</span></div>}
      </div>
      {pending>0&&<div className="notice warning"><b>Resultado académico incompleto</b><span>A app corrigiu automaticamente o que conseguiu nos problemas por etapas. Quando não tem a certeza da correção, o resultado aparece como provisório e com indicação de confiança.</span></div>}
      {written>0&&<div className="notice"><b>Respostas escritas sem nota</b><span>A app não dá nota a explicações escritas. A tua autoavaliação serve para veres o que faltou: não entra no Domínio, nas percentagens nem no XP.</span></div>}
      {unanswered>0&&<div className="notice"><b>{unanswered+" "+(unanswered===1?"resposta em branco":"respostas em branco")}</b><span>Ficam registadas como ausência de resposta, sem inventar evidência de domínio.</span></div>}
      {session.kind==="diagnostic"&&<SaveProgressPrompt s={s} setS={setS} go={go} place="diagResult"/>}
      <button className="primary" onClick={()=>{setSession(null);setAnswer(null);setFeedback(null);setResults([]);setRubricAssessment({});go(primaryTarget)}}>{primaryLabel}</button>
      {session.kind!=="diagnostic"&&<button className="secondary" onClick={()=>{const kind=session.kind;setSession(null);setAnswer(null);setFeedback(null);setResults([]);setRubricAssessment({});go(kind==="mission"?"progress":"train")}}>{session.kind==="mission"?"Ver progresso detalhado":"Treinar outra coisa"}</button>}
    </Shell>;
  }

  if(session){
    const item=session.items[session.current];
    const domain=physicsChemistryDomainById(item.domain);
    const position=session.current+1;
    return <Shell className="wideStudentShell">
      <StudySessionHeader progress={position/session.items.length*100} label={position+"/"+session.items.length} onExit={()=>{setSession(null);go("home")}} exitLabel="Guardar e sair"/>
      <p className="eyebrow">{session.label.toUpperCase()}</p>
      <h1>{domain?.shortTitle||"Física e Química A"}</h1>
      <div className="trainingScopeNote"><b>{item.year+" · "+domain?.area}</b><span>{domain?.title}</span></div>
      <div className="questionCard">
        <PhysicsChemistryStimulus item={item}/>
        <h2><ScienceText text={item.prompt}/></h2>
        {item.responseType==="multiple-choice"&&<div className="opts">{item.options.map((option,index)=><button type="button" key={option} disabled={!!feedback} className={answerOptionState({index,selectedIndex:answer,correctIndex:item.answerIndex,submitted:!!feedback?.final})} onClick={()=>setAnswer(index)}><b>{String.fromCharCode(65+index)}</b><ScienceText text={option}/></button>)}</div>}
        {item.responseType==="stepwise"&&<PhysicsChemistryStepwiseEditor item={item} value={answer} onChange={setAnswer} disabled={!!feedback}/>} 
        {item.responseType==="restricted-response"&&<div className="fqaRestricted"><div className="notice"><b>Resposta escrita · sem nota</b><span>Explica o raciocínio com linguagem científica. A app não dá nota a esta resposta: depois de responderes, comparas com a grelha e avalias cada critério.</span></div><textarea disabled={!!feedback} value={typeof answer==="string"?answer:""} onChange={event=>setAnswer(event.target.value)} rows={8} placeholder="Escreve a tua resposta..."/>{!feedback&&writtenAnswerMinimumHint(answer)&&<small className="writtenMinimumHint">{writtenAnswerMinimumHint(answer)}</small>}</div>}
        {!feedback?<div className="questionActionBar"><button className="primary" disabled={!answerReady(item)} onClick={submit}>Responder</button></div>:<>
          {item.responseType==="multiple-choice"&&<div data-feedback-start className={"feedback answerFeedback "+(feedback.correct?"good":"bad")}><b>{feedback.correct?"✓ Muito bem!":"Não é essa."}</b><span>{feedback.correct?<ScienceText text={item.explanation}/>:<>A resposta correta é:<strong><ScienceText text={item.options[item.answerIndex]}/></strong>{item.explanation&&<small><ScienceText text={item.explanation}/></small>}</>}</span></div>}
          {item.responseType==="stepwise"&&<><div data-feedback-start/><PhysicsChemistryStepwiseReview item={item} result={feedback}/></>}
          {item.responseType==="restricted-response"&&<div data-feedback-start className="fqaConstructedReview"><PhysicsChemistryWrittenReview item={item} assessment={physicsChemistrySelfAssessmentMap(feedback)} onChange={isPhysicsChemistrySelfAssessment(feedback)?assessWritten:null}/></div>}
          <ContentReportButton item={item} s={s} setS={setS} subjectId="physics-chemistry-a" compact/>
          {(()=>{const assessing=isPhysicsChemistrySelfAssessment(feedback)&&!feedback.rubricCompleted;return <div className="questionActionBar"><button className="primary" disabled={assessing} onClick={next}>{assessing?"Avalia todos os critérios":position===session.items.length?"Ver resultado":"Seguinte"}</button></div>})()}
        </>}
      </div>
    </Shell>;
  }

  if(view==="curriculumOnboard"||view==="curriculum"){
    const rows=PHYSICS_CHEMISTRY_A_DOMAINS.filter(row=>row.year===currentYear);
    if(completedFqaCourse){
      return <Shell className="wideStudentShell">
        <p className="eyebrow">{view==="curriculumOnboard"?"MATÉRIA DADA · "+onboardingStep.position+" DE "+onboardingStep.total+" · FÍSICA E QUÍMICA A":"MATÉRIA DADA NA ESCOLA"}</p>
        <div className="completedCurriculumHero"><span>✓</span><div><small>{finishedSecondary?"MATÉRIA ASSUMIDA COMO DADA":"FQ A JÁ CONCLUÍDA"}</small><h1>Todo o programa de Física e Química A fica disponível.</h1><p>{finishedSecondary?"Como já terminaste o secundário, a app assume automaticamente a matéria do 10.º e 11.º anos, incluindo Física, Química e trabalho prático.":"Como estás no 12.º ano, Física e Química A já ficou concluída no 11.º. A app disponibiliza automaticamente a matéria do 10.º e 11.º anos, incluindo Física, Química e trabalho prático."}</p></div></div>
        <button className="primary" onClick={()=>{
          setS(prev=>{
            const configured={...prev,subjectSettings:{...(prev.subjectSettings||{}),[SUBJECT_ID]:{...(prev.subjectSettings?.[SUBJECT_ID]||{}),taughtUnitIds:allSubtopicIds(),curriculumConfigured:true}}};
            return view==="curriculumOnboard"&&onboardingStep.nextId?activateSubjectState(configured,onboardingStep.nextId):view==="curriculumOnboard"?finishSubjectOnboardingState(configured,onboardingStep.firstId):configured;
          });
          go(view==="curriculumOnboard"?(onboardingStep.nextId?"onboard":onboardingDoneScreen):"progress");
        }}>{view==="curriculumOnboard"?(onboardingStep.nextId?"Configurar próxima disciplina":"Continuar"):"Guardar"}</button>
      </Shell>;
    }
    const totalSubtopics=rows.flatMap(row=>physicsChemistrySubtopicsForDomain(row.id)).length;
    return <Shell className="wideStudentShell">
      
      <p className="eyebrow">{view==="curriculumOnboard"?"MATÉRIA DADA · "+onboardingStep.position+" DE "+onboardingStep.total+" · FÍSICA E QUÍMICA A":"MATÉRIA DADA NA ESCOLA"}</p>
      <h1>O que já deste no {currentYear}?{view==="curriculumOnboard"&&currentYear!=="10.º"&&<RequiredMark/>}</h1>
      <p className="muted">A matéria do ano anterior fica disponível. No ano atual, abre cada matéria e assinala apenas as submatérias que a tua turma já trabalhou.</p>
      <div className="scopeCounter"><b>{scopeDraft.length}</b><span>de {totalSubtopics} submatérias assinaladas</span></div>
      <div data-required-field="curriculum"><RequiredMessage fields={scopeFields} name="curriculum">Abre uma matéria e assinala pelo menos uma submatéria para continuares.</RequiredMessage></div>
      <div className="curriculumPicker fqaCurriculumPicker">{rows.map((row,index)=>{const topics=physicsChemistrySubtopicsForDomain(row.id);const ids=topics.map(topic=>topic.id);const count=ids.filter(id=>scopeDraft.includes(id)).length;const all=count===ids.length&&ids.length>0;return <details key={row.id} open={count>0}>
        <summary data-required-focus={index===0?"curriculum":undefined}><div><b>{row.title}</b><small>{row.area} · {count}/{ids.length} selecionadas</small></div><span>⌄</span></summary>
        <button type="button" className="selectTheme" onClick={()=>setScopeDraft(current=>all?current.filter(id=>!ids.includes(id)):[...new Set([...current,...ids])])}>{all?"Desmarcar esta matéria":"Selecionar toda esta matéria"}</button>
        <div>{topics.map(topic=><label key={topic.id}><input type="checkbox" checked={scopeDraft.includes(topic.id)} onChange={()=>setScopeDraft(current=>current.includes(topic.id)?current.filter(id=>id!==topic.id):[...current,topic.id])}/><span>{topic.label}</span></label>)}</div>
      </details>})}</div>
      {!scopeDraft.length&&!scopeIncomplete&&<div className="notice warning"><b>Ainda não assinalaste nenhuma submatéria deste ano</b><span>{currentYear==="10.º"?"Assinala pelo menos uma para fazeres o diagnóstico.":"A app usa só a matéria do ano anterior."}</span></div>}
    {view!=="curriculumOnboard"&&<details className="progressHelp"><summary>ⓘ E se desmarcar uma matéria?</summary><p>Os resultados anteriores não são apagados; só deixam de contar para o plano enquanto ela estiver desmarcada.</p></details>}
      <MissingSummary fields={scopeFields}/>
      <button className="primary" aria-describedby={scopeIncomplete?"required-summary":undefined} onClick={scopeFields.guard(()=>{
        clearOnboardingDraft(scopeDraftKey);
        setS(prev=>{
          const configured={...prev,subjectSettings:{...(prev.subjectSettings||{}),[SUBJECT_ID]:{...(prev.subjectSettings?.[SUBJECT_ID]||{}),taughtUnitIds:scopeDraft,curriculumConfigured:true}}};
          return view==="curriculumOnboard"&&onboardingStep.nextId?activateSubjectState(configured,onboardingStep.nextId):view==="curriculumOnboard"?finishSubjectOnboardingState(configured,onboardingStep.firstId):configured;
        });
        go(view==="curriculumOnboard"?(onboardingStep.nextId?"onboard":onboardingDoneScreen):"progress");
      })}>{view==="curriculumOnboard"?(onboardingStep.nextId?"Configurar próxima disciplina":"Continuar"):"Guardar matéria dada"}</button>
    </Shell>;
  }

  if(view==="diagnostic")return <Shell>
    <p className="eyebrow">DIAGNÓSTICO INICIAL · FÍSICA E QUÍMICA A · PROVA 715</p>
    <div className="diagApronsoHero"><div><h1>Diagnóstico de Física e Química A</h1><div className="diagPurposeHero"><small>8 PERGUNTAS · SÓ MATÉRIA DO TEU PERCURSO</small><strong>8 perguntas para localizar o ponto de partida, usando apenas matéria do teu percurso.</strong></div></div><Apronso pose="thinking" alt="Apronso a pensar"/></div>
    <div className="diagIntroGrid">
      <div><span>⏱</span><b>8 perguntas</b><small>Uma avaliação inicial breve para identificar o teu ponto de partida.</small></div>
      <div><span>🎯</span><b>Só matéria dada</b><small>As perguntas respeitam os conteúdos do teu percurso escolar.</small></div>
      <div><span>🧠</span><b>Sem nota final</b><small>Recebes feedback e o teu perfil de aprendizagem continua a evoluir.</small></div>
    </div>
    {!scopedCoverage.diagnosticReady&&<div className="notice warning"><b>Primeiro atualiza a matéria dada</b><span>O diagnóstico precisa de cobertura suficiente dos domínios já lecionados.</span></div>}
    {progress.lastPosition&&<PausedSessionStatus kind={progress.lastPosition.kind} position={pausedPosition(progress.lastPosition.current||0,progress.lastPosition.itemIds?.length)}/>}
    <button className="primary" disabled={!progress.lastPosition&&!scopedCoverage.diagnosticReady} onClick={progress.lastPosition?resume:startDiagnostic}>{progress.lastPosition?(progress.lastPosition.kind==="diagnostic"?"Continuar diagnóstico":"Continuar sessão"):"Começar diagnóstico"}</button>
    {!scopedCoverage.diagnosticReady&&<button className="secondary" onClick={()=>go("curriculumSettings")}>Indicar matéria dada</button>}
  </Shell>;

  if(view==="trainingSetup"){
    const rows=PHYSICS_CHEMISTRY_A_DOMAINS.filter(row=>row.year===practiceYear);
    const subtopics=practiceDomain?physicsChemistrySubtopicsForDomain(practiceDomain):[];
    const availableInSelection=practiceSubtopic?(coverage.bySubtopic[practiceSubtopic]||0):practiceDomain?(coverage.byDomain[practiceDomain]||0):0;
    const selectedDomain=physicsChemistryDomainById(practiceDomain);
    const selectedSubtopic=physicsChemistrySubtopicById(practiceSubtopic);
    const levelLabel={auto:"Adaptado ao meu nível",basic:"Básico",mid:"Intermédio",adv:"Avançado",challenge:"Desafio"}[practiceLevel];
    return <Shell className="wideStudentShell trainingSetupPage">
      <p className="eyebrow">TREINO LIVRE</p><h1>O que queres praticar?</h1>
      <details className="progressHelp"><summary>ⓘ Conta para o meu Domínio?</summary><div className="notice"><span><b>Não sobe nem desce diretamente o teu Domínio.</b> O Treino Livre serve para praticar. Um bom desempenho pode gerar um sinal para confirmar mais tarde numa Missão ou Exame.</span></div></details>

      <h3>1. Ano</h3><div className="chips yearSelector">{SCHOOL_YEARS.map(year=><button type="button" key={year} className={practiceYear===year?"sel":""} onClick={()=>{const firstDomain=allDomainIdsForYear(year)[0]||null;setPracticeYear(year);setPracticeDomain(firstDomain);setPracticeSubtopic(firstDomain?physicsChemistrySubtopicsForDomain(firstDomain)[0]?.id||null:null)}}>{year}</button>)}</div>

      <h3>2. Tema</h3><div className="themeGrid">{rows.map(row=><button type="button" key={row.id} className={practiceDomain===row.id?"sel":""} onClick={()=>{setPracticeDomain(row.id);const first=physicsChemistrySubtopicsForDomain(row.id).find(topic=>(coverage.bySubtopic[topic.id]||0)>=7);setPracticeSubtopic(first?.id||null)}}><b>{row.shortTitle}</b><small>{row.area}</small></button>)}</div>

      {practiceDomain&&<><h3>3. Em que queres focar-te?</h3><div className="chips fqaSubtopicChips">{subtopics.map(row=><button type="button" key={row.id} className={practiceSubtopic===row.id?"sel":""} onClick={()=>setPracticeSubtopic(row.id)}>{row.label}{(coverage.bySubtopic[row.id]||0)?` (${coverage.bySubtopic[row.id]})`:""}</button>)}</div></>}

      {practiceDomain&&<><h3>4. Nível</h3><div className="levelGrid">{[
        ["auto","✨","Adaptado ao meu nível"],["basic","🟢","Básico"],["mid","🔵","Intermédio"],["adv","🟣","Avançado"],["challenge","🔥","Desafio"]
      ].map(row=><button type="button" key={row[0]} className={practiceLevel===row[0]?"sel":""} onClick={()=>setPracticeLevel(row[0])}><span>{row[1]}</span><b>{row[2]}</b></button>)}</div></>}

      {practiceDomain&&practiceSubtopic&&availableInSelection>=7&&<div className="trainingSummary"><b>{selectedDomain?.shortTitle} → {selectedSubtopic?.label}</b><span>{availableInSelection} perguntas disponíveis neste foco · nível: {levelLabel}. A sessão escolhe 7–8 perguntas e evita repetições recentes sempre que possível.</span></div>}
      {practiceSubtopic&&availableInSelection<7&&<div className="notice"><b>Conteúdo ainda em construção</b><span>Esta submatéria ainda não tem perguntas suficientes para uma sessão completa.</span></div>}

      {progress.lastPosition?<>
        <PausedSessionStatus kind={progress.lastPosition.kind} position={pausedPosition(progress.lastPosition.current||0,progress.lastPosition.itemIds?.length)}/>
        <p className="pausedSessionNote">Tens uma sessão de estudo a meio. Continua-a antes de começares um treino.</p>
        <button className="primary" onClick={resume}>Continuar sessão</button>
      </>:<button className="primary" disabled={!practiceDomain||!practiceSubtopic||availableInSelection<7} onClick={startPractice}>Começar treino</button>}
    </Shell>;
  }

  if(view==="train")return <Shell className="wideStudentShell trainHub">{sharedTop}<StudyModeHub subjectId={SUBJECT_ID} go={go}/>{sharedNav}</Shell>;
  if(view==="reviewMatter")return <Shell className="wideStudentShell reviewStudyPage">{sharedTop}<PhysicsChemistryLearnPanel schoolYear={currentYear}/>{sharedNav}</Shell>;

  if(view==="exams")return <Shell className="wideStudentShell examHub">{sharedTop}<div className="sectionIntro"><div className="mobileMainTitle"><h1>Exames <small className="examCode">· prova 715</small></h1><Apronso className="mobileHeadingApronso" pose="crossed" alt=""/></div></div>
    {examDrafts.map(({id,title,route,draft})=><div className="pausedSession" key={id}><div><PausedActivityEyebrow kind={draft.review?"review":title.toLowerCase().includes("completo")?"full_exam":"mini_exam"}/><b>{title}</b><div className="missionCardMeta"><PausedSessionMeta position={[draft.review?null:pausedPosition(draft.index||0,draft.itemIds?.length),physicsChemistryDraftAgeLabel(draft.updatedAt)].filter(Boolean).join(" · ")}/></div></div><button onClick={()=>go(route)}>Continuar sessão</button></div>)}
    {examDrafts.length===0&&<div className="trainChoices">
      <button onClick={()=>go("physicsChemistryMini1")}><span>📝</span><div><b>Mini-exame · Modelo 1</b><small>12 itens · 45 min · seleção, construção e suportes científicos</small></div><em>→</em></button>
      <button onClick={()=>go("physicsChemistryMini2")}><span>🧪</span><div><b>Mini-exame · Modelo 2</b><small>12 itens · 45 min · combinação diferente de 10.º e 11.º</small></div><em>→</em></button>
      <button onClick={()=>go("physicsChemistryExam")}><span>⏱️</span><div><b>Exame Completo · 715 · Modelo 1</b><small>23 itens · 200 pontos · 120 min + 30 min de tolerância</small></div><em>→</em></button>
      <button onClick={()=>go("physicsChemistryExam2")}><span>⏱️</span><div><b>Exame Completo · 715 · Modelo 2</b><small>23 itens · 200 pontos · 120 min + 30 min de tolerância · itens diferentes do Modelo 1</small></div><em>→</em></button>
    </div>}
    <details className="progressHelp"><summary>ⓘ Como funciona um exame?</summary><div className="notice"><span>Não dou pistas durante as perguntas; no fim, vês o resultado e revês as respostas. O Exame Completo segue a estrutura 15 obrigatórios + 8 opcionais, contando os 4 melhores opcionais.</span></div></details>{sharedNav}</Shell>;

  if(view==="progress"){
    // As competências de FQ A atravessam todos os domínios: cada área usa a sua própria
    // evidência objetiva (subjectDomainEvidence), não as linhas de competência.
    const domainEvidence=subjectDomainEvidence(s,SUBJECT_ID,physicsChemistrySessionItemById);
    const rows=PHYSICS_CHEMISTRY_A_DOMAINS.map(domain=>{
      const attempts=domainEvidence[domain.id]?.deterministicAttempts||0;
      const correct=domainEvidence[domain.id]?.correct||0;
      return {...domain,attempts,correct,percent:areaEvidencePercent({positive:correct,signals:attempts})};
    });
    const dimensions=[
      {id:"knowledge",label:"Conhecimento científico",competencies:["fqa-concepts","fqa-data"],note:"Inclui interpretação de dados, gráficos e modelos."},
      {id:"practical",label:"Trabalho prático",competencies:["fqa-experimental"],note:"Procedimentos, variáveis, incerteza e análise experimental."},
      {id:"problems",label:"Resolução de problemas",competencies:["fqa-problems"],note:"Estratégia, relações quantitativas e coerência do resultado."},
      // Decisão do product owner (2026-12-13, opção c): sem percentagem. Esta competência vê-se
      // sobretudo nas respostas abertas e o banco tem poucas perguntas objetivas para ela.
      {id:"communication",label:"Comunicação científica",competencies:["fqa-communication"],note:"Explicações, justificações e conclusões cientificamente rigorosas.",countsOnly:true}
    ].map(dimension=>{
      const evidence=dimension.competencies.map(id=>progress.competence[id]).filter(Boolean);
      const deterministic=evidence.reduce((sum,row)=>sum+(row.deterministicAttempts||0),0);
      const correct=evidence.reduce((sum,row)=>sum+(row.correct||0),0);
      // Explicações escritas sem nota (2026-12-14): só a contagem. Os critérios que a antiga
      // correção por palavras-chave assinalou deixaram de ser mostrados.
      const written=evidence.reduce((sum,row)=>sum+(row.writtenAnswers||0),0);
      const structuredScored=evidence.reduce((sum,row)=>sum+(row.structuredScoredAttempts||0),0);
      const structuredEarned=evidence.reduce((sum,row)=>sum+(row.structuredNormalizedEarned||0),0);
      const structuredNeedsReview=evidence.reduce((sum,row)=>sum+(row.structuredNeedsReview||0),0);
      // Decisão do product owner (2026-12-13): a percentagem usa só o que a app verifica
      // sozinha (respostas objetivas e problemas por etapas). Os critérios assinalados nas
      // respostas escritas não entram na conta.
      const objective=deterministic+structuredScored;
      const positive=correct+structuredEarned;
      return {...dimension,objective,positive,deterministic,correct,written,structuredScored,structuredEarned,structuredNeedsReview,percent:dimension.countsOnly?null:areaEvidencePercent({positive,signals:objective,answers:objective})};
    });
    // D2 (2026-12-12) e decisão de 2026-12-13: o índice usa as mesmas áreas que o aluno vê
    // nas linhas (só respostas objetivas), e só as que já têm pelo menos 5 respostas.
    const overall=overallEvidencePercent(rows.map(row=>({positive:row.correct,signals:row.attempts})));
    return <Shell className="wideStudentShell progressPage">{sharedTop}<div className="sectionIntro progressIntro"><div className="mobileMainTitle"><p className="eyebrow">PROGRESSO</p><h1>Como estás a evoluir.</h1><Apronso className="mobileHeadingApronso" pose="progress" alt="Apronso acompanha o teu progresso"/></div></div>
      <div className="progressHero"><div><small>PREPARAÇÃO</small><b>{overall??"—"}<em>{overall!==null?"/100":""}</em></b><div className="bar"><i style={{width:(overall??0)+"%"}}/></div><span>{overall===null?COLLECTING_OVERALL_COPY:PARTIAL_OVERALL_COPY}</span></div><p><small>OBJETIVO</small><b>{subjectGoal(s,SUBJECT_ID)} valores</b><span>O índice não prevê a tua nota de exame.</span></p></div>
      <div className="progressOverview">{rows.map(row=><div key={row.id} className={row.percent===null?"collecting":undefined}><span>{row.shortTitle}</span>{row.percent===null?<small>A recolher dados<em>{collectingEvidenceLabel(row.attempts)}</em></small>:<><div className="bar"><i style={{width:row.percent+"%"}}/></div><b>{row.percent}</b></>}</div>)}</div>
      <div className="progressActions"><button className="secondary" onClick={()=>go("curriculumSettings")}>Atualizar matéria dada</button><button className="secondary" onClick={()=>go("profileSettings")}>Ano e percurso escolar</button></div>
      <details className="progressDetails"><summary>Ver detalhe por matéria →</summary>
        <p className="muted">Consulta domínio, evidência e competências científicas quando precisares de perceber melhor o resultado.</p>
        <section className="fqaCompetencyProgress"><div className="fqaCompetencyProgressHead"><div><small>COMPETÊNCIAS DE FQ A</small><h2>O que o teu trabalho já mostra</h2></div><span>Não é uma nota.</span></div>
          <p className="muted">A percentagem usa só respostas objetivas e problemas por etapas, que a app verifica sozinha. As respostas escritas não têm nota: aparecem à parte, só como contagem, e a tua autoavaliação também não entra na percentagem.</p>
          <div className="fqaCompetencyGrid">{dimensions.map(row=><article key={row.id} className={row.countsOnly?"countsOnly":undefined}><div><b>{row.label}</b><small>{row.note}</small></div>{row.countsOnly?<small className="countsOnlyNote">Sem percentagem: esta competência vê-se sobretudo nas respostas escritas, que a app não corrige.</small>:<><strong>{row.percent===null?"—":row.percent+"%"}</strong><div className="bar"><i style={{width:(row.percent??0)+"%"}}/></div>{row.percent===null&&<small className="collectingNote">A recolher dados · {collectingEvidenceLabel(row.objective)}</small>}</>}<footer><span>{wholeEvidence(row.deterministic)} respostas objetivas</span><span>{row.structuredScored} problemas por etapas{row.structuredNeedsReview>0?` · ${row.structuredNeedsReview} a rever`:""}</span></footer>{row.written>0&&<p className="fqaOpenEvidence"><b>{row.written===1?"1 resposta escrita":row.written+" respostas escritas"} · sem nota</b><span>Treino de escrita com autoavaliação, fora da percentagem.</span></p>}</article>)}</div>
        </section>
        {rows.map(row=><div className={"prog "+(row.percent===null?"unmeasured":"")} key={row.id}><div className="progHead"><b>{row.shortTitle}</b><small>{row.area} · {row.year}</small></div>{row.percent===null?<div className="noEvidence"><b>A recolher dados</b><span>{collectingEvidenceLabel(row.attempts)} objetivas nesta área. A app mostra uma estimativa quando houver 5.</span></div>:<><span>Domínio estimado: {row.percent}/100</span><div className="bar"><i style={{width:row.percent+"%"}}/></div><div className="certaintyRow"><span>Evidência objetiva</span><b>{wholeEvidence(row.attempts)} respostas</b><small>As respostas escritas não contam e os problemas por etapas têm evidência separada.</small></div></>}</div>)}
      </details>
      <details className="progressHelp"><summary>ⓘ Como interpretar o teu progresso</summary><div className="notice"><b>Preparação ≠ nota de exame</b><span>O índice resume apenas a evidência disponível nesta disciplina e pode mudar com novas respostas.</span></div><div className="notice"><b>Estimativa prudente</b><span>{PRUDENT_ESTIMATE_COPY}</span></div><div className="notice"><b>Respostas escritas</b><span>A app não dá nota às explicações escritas e não as usa no progresso, nem a tua autoavaliação: contam só as respostas objetivas e os problemas por etapas.</span></div></details>
      {progress.lastPosition&&<><PausedSessionStatus kind={progress.lastPosition.kind} position={pausedPosition(progress.lastPosition.current||0,progress.lastPosition.itemIds?.length)}/><button className="primary" onClick={resume}>Retomar sessão em pausa</button></>}{sharedNav}</Shell>;
  }

  return <main className="learnHome"><section className="wrap studentSurface">{sharedTop}<FriendsBetaRibbon s={s}/>
    {unrecoverableSession&&<div className="notice warning"><b>Sessão impossível de recuperar</b><span>Uma ou mais perguntas deixaram de estar disponíveis. A tentativa será arquivada sem pontuação adicional.</span><button className="secondary" onClick={recoverUnrecoverableSession}>Resolver sessão irrecuperável</button></div>}
    <div className="learnIntro"><div className="mobileMainTitle"><p>Olá 👋</p><h1>O teu próximo passo.</h1></div><span>{missionDone?"Missão feita. Podes continuar por tua conta.":progress.diagnosticDone?"Uma recomendação curta, escolhida a partir do teu percurso.":"Primeiro, vamos encontrar o melhor ponto de partida."}</span></div>
    <section className="adaptivePath" aria-label="Caminho adaptativo de Física e Química A">
      <div className={`pathNode ${progress.diagnosticDone?"done":"current"}`}><span>{progress.diagnosticDone?"✓":"●"}</span><div><small>{progress.diagnosticDone?"ÚLTIMO PASSO":"PRIMEIRO PASSO"}</small><b>{progress.diagnosticDone?"Diagnóstico concluído":"Conhecer o teu ponto de partida"}</b></div></div>
      <div className="pathLine active"/>
      <div className={`pathNode current ${missionDone&&!progress.lastPosition?"complete":""}`}><span>{missionDone&&!progress.lastPosition?"✓":"●"}</span><article>{progress.lastPosition?<PausedActivityEyebrow kind={progress.lastPosition.kind}/>:<small>{progress.diagnosticDone?(missionDone?"MISSÃO CONCLUÍDA":"MISSÃO DE HOJE"):"PRÓXIMO PASSO"}</small>}<h2>{progress.lastPosition?.kind==="diagnostic"?"Diagnóstico de Física e Química A":progress.lastPosition?.label&&progress.lastPosition.kind!=="mission"?progress.lastPosition.label:progress.diagnosticDone?"Física e Química A adaptada ao teu percurso":"Diagnóstico de Física e Química A"}</h2><div className="missionCardMeta">{progress.lastPosition?<PausedSessionMeta position={pausedPosition(progress.lastPosition.current||0,progress.lastPosition.itemIds?.length)}/>:<><span>{progress.diagnosticDone?"~3–5 min":"8 perguntas"}</span>{progress.diagnosticDone&&<span>{currentYear}</span>}</>}</div>{!progress.lastPosition&&!progress.diagnosticDone&&!scopedCoverage.diagnosticReady?<button onClick={()=>go("curriculumSettings")}>Indicar matéria dada</button>:<button disabled={(!progress.lastPosition&&((!progress.diagnosticDone&&!scopedCoverage.diagnosticReady)||(!missionDone&&progress.diagnosticDone&&!scopedCoverage.missionReady)))} onClick={progress.lastPosition?resume:missionDone?(promotedExamDraft?()=>go(promotedExamDraft.route):()=>go("train")):progress.diagnosticDone?()=>startMission():()=>go("diag")}>{progress.lastPosition?"Continuar sessão":missionDone?(promotedExamDraft?(promotedExamDraft.title.toLowerCase().includes("completo")?"Continuar exame em pausa":"Continuar mini-exame em pausa"):"Continuar a estudar"):progress.diagnosticDone?"Começar Missão":"Começar diagnóstico"}</button>}</article></div>
      <div className="pathLine"/>
      <div className="pathNode next"><span>○</span><div><small>PRÓXIMO PASSO PROVÁVEL</small><b>{progress.diagnosticDone?"Praticar, rever matéria ou fazer um exame":"Primeira Missão adaptada"}</b><p>Pode mudar com nova evidência.</p></div></div>
    </section>
    {examDrafts.filter(entry=>entry!==promotedExamDraft).map(({id,title,route,draft})=><PausedSessionCard key={id} kind={draft.review?"review":title.toLowerCase().includes("completo")?"full_exam":"mini_exam"} title={title} position={[draft.review?null:pausedPosition(draft.index||0,draft.itemIds?.length),physicsChemistryDraftAgeLabel(draft.updatedAt)].filter(Boolean).join(" · ")} onContinue={()=>go(route)}/>)}
    {!scopedCoverage.diagnosticReady&&<div className="notice warning homeScopeWarning"><b>Atualiza a matéria dada</b><span>O diagnóstico precisa de 8 perguntas disponíveis dentro da matéria que assinalaste. Podes começar mesmo que ainda só tenhas dado uma pequena parte do programa.</span>{(progress.lastPosition||progress.diagnosticDone)&&<button onClick={()=>go("curriculumSettings")}>Indicar matéria dada</button>}</div>}
    <InstallAppPrompt eligible={!!progress.diagnosticDone}/>
    {sharedNav}</section></main>;
}
