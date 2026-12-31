"use client";
import {localDayKey} from "../lib/engagement";
import {SaveProgressPrompt} from "./SaveProgressPrompt";
import dynamic from "next/dynamic";
const InstallAppPrompt=dynamic(()=>import("./InstallAppPrompt"),{ssr:false});
// «Rever matéria» só se descarrega quando o aluno a abre (Fase 1 do plano «app de topo»).
const PortugueseLearnPanel=dynamic(()=>import("./PortugueseLearnPanel"),{ssr:false,loading:()=><div className="cloudLoading" role="status">A abrir a matéria…</div>});
import {useEffect,useState} from "react";
import {Apronso,ApronsoNudge,FriendsBetaRibbon,Shell,StudentNav,StudentTop,StudySessionHeader} from "./chrome";
import PausedActivityEyebrow,{PausedSessionMeta,PausedSessionStatus,pausedPosition} from "./PausedActivityEyebrow";
import PausedSessionCard from "./PausedSessionCard";
import StudyModeHub from "./StudyModeHub";
import {PORTUGUESE_COMPETENCIES} from "../data/portugueseFoundation";
import {PORTUGUESE_ITEMS,portugueseItemById} from "../data/portugueseContent";
import {withoutSuspendedItems} from "../lib/contentSuspensions";
import {portugueseLiteraryWorkById,portugueseLiteraryWorksForYear} from "../data/portugueseLiteraryWorks";
import {PORTUGUESE_RUBRIC_EVIDENCE,assessPortugueseRubricObservation,buildAdaptivePortugueseMission,buildPortugueseDiagnostic,PORTUGUESE_SELF_ASSESSMENT_MODE,gradePortugueseResponse,gradePortugueseStudentResponse,portugueseCoverage,portugueseRubricGuidance,restorePortugueseRubricEvidence,portugueseRevisionCompare,portugueseRevisionEvidenceCompare,rubricObservationEvidenceSnapshot} from "../lib/portugueseEngine";
import {portugueseObservationGuidance} from "../lib/portugueseObservationGuidance";
import {portugueseWordLimitFeedback} from "../lib/portugueseWordLimit";
import {advanceSubjectSession,beginSubjectSession,createSubjectSessionId,recordSubjectSession,resetSubjectProgress,subjectProgressFor,quarantineUnrecoverableSubjectSession,restoredSubjectAnswer,todaysMissionAssignment,assignDailyMission} from "../lib/subjectProgress";
import {clearPortugueseMiniExamDraft} from "../lib/portugueseMiniExamDraft";
import {engagementSummary,subjectMissionCompletedToday} from "../lib/engagement";
import {STUDY_MODE_COPY,practiceModeCopy} from "../lib/studyModeCopy";
import {answerOptionState} from "../lib/feedbackCopy";
import {activateSubjectState,finishSubjectOnboardingState,subjectGoal,subjectOnboardingStep} from "../lib/subjectWorkspace";
import {portugueseTaxonomyForYear} from "../data/portugueseTaxonomy";
import {portugueseMiniExamMeta,portugueseMiniExamsForYear} from "../data/portuguesePassagePrototype";
import {PORTUGUESE_FULL_EXAM_MODELS,isPortugueseFullExamId,portugueseFullExamModel} from "../lib/portugueseFullExams";
import {isFriendsBeta} from "../lib/friendsBeta";
import ScoreLossExplanation from "./ScoreLossExplanation";
import ContentReportButton from "./ContentReportButton";
import {useOnboardingDraft,clearOnboardingDraft} from "../lib/onboardingDraft";
import {useRequiredFields,RequiredMark,RequiredMessage,MissingSummary} from "./RequiredFields";
import {useRevealFeedback} from "../lib/revealFeedback";
import {COLLECTING_OVERALL_COPY,PARTIAL_OVERALL_COPY,PRUDENT_ESTIMATE_COPY,areaEvidencePercent,collectingEvidenceLabel,overallEvidencePercent,wholeEvidence} from "../lib/progressEvidence";
import {capturePortugueseValidationCase,graderValidationConsent} from "../lib/graderValidationCapture";
import {textAnswerGiven,writtenAnswerMinimumHint} from "../lib/writtenAnswerMinimum";
import {announceMissionCompleted} from "../lib/studyFeedback";
const PORTUGUESE_DOMAIN_LABELS={leitura:"Leitura","educacao-literaria":"Educação Literária",escrita:"Escrita",gramatica:"Gramática"};

const SCHOOL_YEARS=["10.º","11.º","12.º"];
const PORTUGUESE_SCOPE_DETAILS={
  "pt-leitura-informacao":"Tema, ideias principais e secundárias, informação explícita e organização do texto.",
  "pt-leitura-inferencia":"Inferências, pontos de vista, argumentos, exemplos e leitura crítica.",
  "pt-leitura-coesao":"Conectores, coesão, referência e cadeias anafóricas.",
  "pt-leitura-organizacao":"Estrutura, intenção comunicativa, eficácia persuasiva e organização textual.",
  "pt-escrita-exposicao":"Exposição, resposta a questões de leitura e organização clara da informação.",
  "pt-escrita-argumentacao":"Tese, argumentos, contra-argumentos, exemplos e fundamentação.",
  "pt-escrita-opiniao":"Texto de opinião e apreciação crítica com posição sustentada.",
  "pt-escrita-revisao":"Planificação, coerência, coesão, sintaxe, pontuação, léxico e revisão.",
  "pt-gramatica-sintaxe":"Funções sintáticas e relações entre constituintes.",
  "pt-gramatica-oracoes":"Coordenação, subordinação e articulação de orações.",
  "pt-gramatica-coesao":"Referência, conectores, cadeias anafóricas e coesão textual.",
  "pt-gramatica-morfologia-semantica":"Formação de palavras, valores aspetuais e modais e discurso."
};

function capitalizeScopeLabel(value=""){
  return value?value.charAt(0).toLocaleUpperCase("pt-PT")+value.slice(1):value;
}

function yearsThrough(year){
  const index=SCHOOL_YEARS.indexOf(year);
  return index<0?SCHOOL_YEARS:SCHOOL_YEARS.slice(0,index+1);
}

function portugueseScopeRows(year){
  const units=portugueseTaxonomyForYear(year,{includePrevious:false})[0]?.units||[];
  const availableCompetencies=new Set(withoutSuspendedItems(PORTUGUESE_ITEMS)
    .filter(item=>item.year===year&&item.domain!=="educacao-literaria"&&item.competencyId)
    .map(item=>item.competencyId));
  const general=units
    .filter(unit=>unit.domain!=="educacao-literaria")
    .map(unit=>{
      const competencyRows=PORTUGUESE_COMPETENCIES
        .filter(row=>row.writtenExam&&row.domain===unit.domain&&availableCompetencies.has(row.id))
        .map(row=>({
          id:`competency:${row.id}`,
          label:row.label,
          detail:PORTUGUESE_SCOPE_DETAILS[row.id]||unit.summary
        }));
      return {
        id:unit.domain,
        label:PORTUGUESE_DOMAIN_LABELS[unit.domain],
        rows:competencyRows.length?competencyRows:[{
          id:`domain:${unit.domain}`,
          label:capitalizeScopeLabel(unit.title.replace(/^.*? · /u,"")),
          detail:unit.summary
        }]
      };
    });
  const literature=portugueseLiteraryWorksForYear(year)
    .map(work=>({id:`work:${work.id}`,label:work.title,detail:`${work.author} · ${work.curriculumLabel}`}));
  return [
    {id:"educacao-literaria",label:"Educação Literária",rows:literature},
    ...general
  ];
}

function portugueseScopeDomain(id){
  if(id.startsWith("work:"))return "educacao-literaria";
  if(id.startsWith("domain:"))return id.slice("domain:".length);
  if(id.startsWith("competency:")){
    const competencyId=id.slice("competency:".length);
    return PORTUGUESE_COMPETENCIES.find(row=>row.id===competencyId)?.domain||null;
  }
  return null;
}

function initialPortugueseScope(settings,year){
  const groups=portugueseScopeRows(year);
  const all=groups.flatMap(group=>group.rows.map(row=>row.id));
  const byDomain=domain=>all.filter(id=>portugueseScopeDomain(id)===domain);
  if(Array.isArray(settings?.taughtUnitIds)){
    const expanded=settings.taughtUnitIds.flatMap(id=>{
      if(all.includes(id))return [id];
      if(id.startsWith("domain:"))return byDomain(id.slice("domain:".length));
      return [];
    });
    return [...new Set(expanded)];
  }
  if(Array.isArray(settings?.taughtDomains))return all.filter(id=>settings.taughtDomains.includes(portugueseScopeDomain(id)));
  return [];
}

function portugueseItemInScope(item,currentYear,scopeIds){
  if(item.year!==currentYear)return true;
  if(item.literaryWorkId)return scopeIds.includes(`work:${item.literaryWorkId}`);
  if(item.domain==="educacao-literaria")return scopeIds.some(id=>id.startsWith("work:"));
  if(item.competencyId&&scopeIds.includes(`competency:${item.competencyId}`))return true;
  return scopeIds.includes(`domain:${item.domain}`);
}

function PortugueseSubject({s,setS,go,view="home",autoResumeDiagnostic=false}){
  const [session,setSession]=useState(null);
  const [answer,setAnswer]=useState(null);
  const [feedback,setFeedback]=useState(null);
  // Depois de Responder: descer até ao início da correção se estiver fora do ecrã.
  useRevealFeedback(!!feedback);
  const [editingCriterionId,setEditingCriterionId]=useState(null);
  const [results,setResults]=useState([]);
  const [missionFocus,setMissionFocus]=useState(null);
  const missionEvidenceFocus=missionFocus?.targetEvidenceObservations||[];
  const currentYear=SCHOOL_YEARS.includes(s.profile?.schoolYear)?s.profile.schoolYear:"12.º";
  const portugueseSettings=s.subjectSettings?.portuguese||{};
  const taughtUnitIds=initialPortugueseScope(portugueseSettings,currentYear);
  const finishedSecondary=s.profile?.schoolYear==="Já terminei o secundário";
  const allCurrentScopeIds=portugueseScopeRows(currentYear).flatMap(group=>group.rows.map(row=>row.id));
  // Na configuração inicial, a matéria assinalada sobrevive a recarregar a página.
  const scopeDraftKey=view==="curriculumOnboard"&&!finishedSecondary?"curriculum:portuguese":null;
  const [scopeDraft,setScopeDraft]=useOnboardingDraft(scopeDraftKey,()=>finishedSecondary?allCurrentScopeIds:taughtUnitIds,{accept:value=>Array.isArray(value)&&value.every(id=>allCurrentScopeIds.includes(id))});
  const scopeIncomplete=view==="curriculumOnboard"&&currentYear!=="10.º"&&scopeDraft.length===0;
  const scopeFields=useRequiredFields(scopeIncomplete?[{key:"curriculum",label:"assinalar a matéria dada"}]:[]);
  const [practiceYear,setPracticeYear]=useState(currentYear);
  const [practiceDomain,setPracticeDomain]=useState("leitura");
  const [practiceCompetencyId,setPracticeCompetencyId]=useState("pt-leitura-informacao");
  const [practiceLiteraryWorkId,setPracticeLiteraryWorkId]=useState(null);
  const [practiceLevel,setPracticeLevel]=useState("auto");
  const allowedYears=yearsThrough(currentYear);
  // Perguntas suspensas (erro conhecido) ficam de fora de tudo o que o aluno faz.
  const studentItems=withoutSuspendedItems(PORTUGUESE_ITEMS);
  const scopedItems=studentItems.filter(item=>allowedYears.includes(item.year)&&portugueseItemInScope(item,currentYear,taughtUnitIds));
  // O diagnóstico e as missões respeitam o percurso e a matéria dada. O Treino
  // Livre é uma escolha explícita do aluno, por isso deixa consultar os três anos.
  const practiceItems=studentItems;
  const coverage=portugueseCoverage(studentItems);
  const scopedCoverage=portugueseCoverage(scopedItems);
  const progress=subjectProgressFor(s,"portuguese");
  const miniExamDraft=s.subjectSettings?.portuguese?.miniExamDraft||null;
  const onboardingStep=subjectOnboardingStep(s,"portuguese");
  const onboardingDoneScreen="home";
  const competenceRows=Object.entries(progress.competence);
  const pendingRubrics=competenceRows.reduce((sum,[,row])=>sum+(row.pendingRubrics||0),0);
  // Uma Missão principal por disciplina por dia: a de outra disciplina não fecha esta.
  // Enquanto o diagnóstico desta disciplina não estiver feito, ele é a ação dominante.
  const missionDone=subjectMissionCompletedToday(s,"portuguese")&&!!progress.diagnosticDone;
  // Missão feita e exame em pausa: retomá-lo passa a ser a ação principal da Home.
  const promoteExamDraft=!!(missionDone&&!progress.lastPosition&&miniExamDraft);
  const continueMiniExamDraft=()=>{setS(prev=>({...prev,subjectSettings:{...(prev.subjectSettings||{}),portuguese:{...(prev.subjectSettings?.portuguese||{}),selectedMiniExamId:miniExamDraft.examId}}}));go("portugueseMiniExam")};
  const sharedTop=<StudentTop s={s} go={go}><details className="studentMenu"><summary aria-label="Abrir menu">•••</summary><div><button onClick={()=>go("curriculumSettings")}>Matéria dada na escola</button><button onClick={()=>go("profileSettings")}>Ano e percurso escolar</button><button onClick={()=>go("goalSettings")}>Objetivo: {subjectGoal(s,"portuguese")} valores</button><button onClick={()=>setS(prev=>({...prev,firstUseTourCompleted:false}))}>Apronso e como funciona a app</button>{isFriendsBeta(s)?<button onClick={()=>go("friendsBetaInfo")}>Informação do teste</button>:<button onClick={()=>go("account")}>Conta e progresso</button>}<button onClick={()=>go("parent")}>Área dos pais</button>{(progress.sessions.length>0||progress.lastPosition||miniExamDraft)&&<button onClick={resetPortuguese}>Repor progresso de Português</button>}</div></details></StudentTop>;
  const sharedNav=<StudentNav active={view==="home"?"home":view==="progress"?"progress":"train"} go={go}/>;
  function sharedShell(content){
    if(view==="home")return <main className="learnHome"><section className="wrap studentSurface">{sharedTop}<FriendsBetaRibbon s={s}/>{content}<InstallAppPrompt eligible={!!progress.diagnosticDone}/>{sharedNav}</section></main>;
    return <Shell>{sharedTop}{content}{sharedNav}</Shell>;
  }

  function start(kind,items,label,domain=null){
    // Nunca substituir uma tentativa pendente: apenas permitir a retoma.
    if(progress.lastPosition){resume();return}
    const sessionId=createSubjectSessionId("portuguese",kind);
    setSession({sessionId,kind,label,domain,items,current:0});
    setAnswer(null);setFeedback(null);setEditingCriterionId(null);setResults([]);
    setS(prev=>beginSubjectSession(clearPortugueseMiniExamDraft(prev),{subjectId:"portuguese",sessionId,kind,label,domain,items}));
  }

  function startDiagnostic(){
    start("diagnostic",buildPortugueseDiagnostic(scopedItems),"Diagnóstico");
  }

  function startMission(domain){
    const mission=buildAdaptivePortugueseMission(scopedItems,{progress,domain});
    setMissionFocus({targetEvidenceCompetencyIds:mission.targetEvidenceCompetencyIds||[],targetEvidenceObservations:mission.targetEvidenceObservations||[],label:PORTUGUESE_DOMAIN_LABELS[domain]});
    start("mission",mission.items,`Missão · ${PORTUGUESE_DOMAIN_LABELS[domain]}`,domain);
  }

  function startRecommendedMission(){
    // A Missão do dia fica congelada: reabrir no mesmo dia repete as mesmas perguntas.
    const day=localDayKey(Date.now());
    const frozen=todaysMissionAssignment(s,"portuguese",day);
    const frozenItems=frozen?frozen.itemIds.map(portugueseItemById).filter(Boolean):[];
    if(frozen&&frozenItems.length===frozen.itemIds.length){
      setMissionFocus({targetEvidenceCompetencyIds:[],targetEvidenceObservations:[],label:"Missão recomendada"});
      start("mission",frozenItems,frozen.label||"Missão recomendada",frozen.domain||null);
      return;
    }
    const mission=buildAdaptivePortugueseMission(scopedItems,{progress});
    setMissionFocus({targetEvidenceCompetencyIds:mission.targetEvidenceCompetencyIds||[],targetEvidenceObservations:mission.targetEvidenceObservations||[],label:"Missão recomendada"});
    if(!progress.lastPosition)setS(prev=>assignDailyMission(prev,"portuguese",{day,itemIds:mission.items.map(item=>item.id),label:"Missão recomendada"}));
    start("mission",mission.items,"Missão recomendada");
  }

  function startPractice(domain=null,year=null,competencyId=null,literaryWorkId=null,level="auto"){
    const years=year?[year]:SCHOOL_YEARS;
    const mission=buildAdaptivePortugueseMission(practiceItems,{progress,domain,competencyId,literaryWorkId,years,level});
    const competencyLabel=PORTUGUESE_COMPETENCIES.find(row=>row.id===competencyId)?.label;
    const workLabel=portugueseLiteraryWorkById(literaryWorkId)?.title;
    const labelParts=["Praticar",workLabel,competencyLabel||(!workLabel&&domain?PORTUGUESE_DOMAIN_LABELS[domain]:null),year].filter(Boolean);
    start("training",mission.items,labelParts.join(" · "),domain);
  }

  function startWritingTask(year,competencyId=null){
    const candidates=practiceItems.filter(item=>item.year===year&&item.domain==="escrita"&&item.responseType==="extended-writing"&&(!competencyId||item.competencyId===competencyId));
    if(!candidates.length)return;
    const recentIds=new Set((progress.sessions||[]).slice(-4).flatMap(row=>row.itemIds||[]));
    const item=candidates.find(row=>!recentIds.has(row.id))||candidates[0];
    start("practice",[item],"Produção escrita longa · "+year,"escrita");
  }

  function selectMiniExam(id){
    // Estudo e provas são independentes (2026-11-22); uma prova a meio nunca é
    // substituída: escolher outra prova abre a que está guardada.
    const selectedId=miniExamDraft?.examId||id;
    setS(prev=>({...prev,subjectSettings:{...(prev.subjectSettings||{}),portuguese:{...(prev.subjectSettings?.portuguese||{}),selectedMiniExamId:selectedId}}}));
    go("portugueseMiniExam");
  }

  const unrecoverableSession=!!progress.lastPosition?.itemIds?.length&&progress.lastPosition.itemIds.some(itemId=>!portugueseItemById(itemId));
  function recoverUnrecoverableSession(){
    if(!unrecoverableSession)return;
    if(!window.confirm("Esta sessão não pode ser retomada porque faltam perguntas. Arquivar a tentativa interrompida por erro técnico, sem XP nem alterações ao Domínio, e permitir uma nova avaliação?"))return;
    setS(prev=>quarantineUnrecoverableSubjectSession(prev,"portuguese",progress.lastPosition.itemIds.filter(itemId=>!!portugueseItemById(itemId))));
    setSession(null);
    go("home");
  }

  function resume(){
    const saved=progress.lastPosition;
    if(!saved)return;
    const items=saved.itemIds.map(portugueseItemById).filter(Boolean);
    if(items.length!==saved.itemIds.length){
      // Falta conteúdo no catálogo: preservar o progresso até existir recuperação segura.
      window.alert("Não foi possível recuperar esta sessão porque faltam perguntas. O teu progresso continua guardado.");
      return;
    }
    const current=Math.min(saved.current,items.length-1);
    setSession({sessionId:saved.sessionId,kind:saved.kind,label:saved.label,domain:saved.domain,items,current});
    setResults(saved.results||[]);
    const restored=saved.currentResult?.final?saved.currentResult:restorePortugueseRubricEvidence(items[current],saved.currentResult);
    setAnswer(restoredSubjectAnswer(saved,items[current])??restored?.responseText??null);setFeedback(restored);setEditingCriterionId(null);
  }

  useEffect(()=>{
    if(autoResumeDiagnostic&&progress.lastPosition)resume();
  },[]);

  useEffect(()=>{
    if(!session||session.finished)return;
    setS(prev=>advanceSubjectSession(prev,"portuguese",{sessionId:session.sessionId,current:session.current,results,currentResult:feedback,currentAnswer:answer}));
  },[session,answer,feedback,results,setS]);

  function resetPortuguese(){
    if(progress.lastPosition||miniExamDraft){window.alert("Há uma avaliação em curso. Continua e conclui a sessão antes de repor o progresso.");return}
    if(!window.confirm("Repor apenas o progresso de Português? O progresso de Matemática A não será alterado."))return;
    setS(prev=>clearPortugueseMiniExamDraft(resetSubjectProgress(prev,"portuguese")));
    setSession(null);setResults([]);setAnswer(null);setFeedback(null);setEditingCriterionId(null);setMissionFocus(null);
  }

  if(!session&&view==="diagnostic")return <Shell>
    <p className="eyebrow">DIAGNÓSTICO INICIAL · PORTUGUÊS · PROVA 639</p>
    <div className="diagApronsoHero"><div><h1>Diagnóstico de Português</h1><div className="diagPurposeHero"><small>PARA ENCONTRAR O MELHOR PONTO DE PARTIDA</small><strong>Não é uma avaliação. A app usa apenas matéria do teu percurso e, em 8 perguntas, procura perceber onde faz mais sentido começares.</strong></div></div><Apronso pose="thinking" alt="Apronso a pensar"/></div>
    <div className="diagIntroGrid">
      <div><span>⏱</span><b>8 perguntas</b><small>Oito perguntas para perceber o que já sabes e onde precisas de ajuda.</small></div>
      <div><span>🎯</span><b>Só matéria dada</b><small>Não aparecem obras ou conteúdos que ainda não estudaste.</small></div>
      <div><span>🧠</span><b>Sem nota final</b><small>Vês feedback depois de responder e o perfil continua a evoluir.</small></div>
    </div>
    {!scopedCoverage.diagnosticReady&&<div className="notice warning"><b>Primeiro atualiza a matéria dada</b><span>O diagnóstico não usa áreas que ainda não deste no teu ano atual.</span></div>}
    {progress.lastPosition&&<PausedSessionStatus kind={progress.lastPosition.kind} position={pausedPosition(progress.lastPosition.current||0,progress.lastPosition.itemIds?.length)}/>}
    <button className="primary" disabled={!progress.lastPosition&&!scopedCoverage.diagnosticReady} onClick={progress.lastPosition?resume:startDiagnostic}>{progress.lastPosition?(progress.lastPosition.kind==="diagnostic"?"Continuar diagnóstico":"Continuar sessão"):"Começar diagnóstico"}</button>
    {!scopedCoverage.diagnosticReady&&<button className="secondary" onClick={()=>go("curriculumSettings")}>Indicar matéria dada</button>}
  </Shell>;

  if(!session&&["curriculum","curriculumOnboard"].includes(view)&&finishedSecondary)return <Shell>
    <p className="eyebrow">{view==="curriculumOnboard"?`MATÉRIA DADA · ${onboardingStep.position} DE ${onboardingStep.total} · PORTUGUÊS`:"MATÉRIA DADA NA ESCOLA"}</p>
    <div className="completedCurriculumHero"><span>✓</span><div><small>MATÉRIA ASSUMIDA COMO DADA</small><h1>Todo o programa de Português fica disponível.</h1><p>Como já terminaste o secundário, a app assume automaticamente as obras e os conteúdos do 10.º, 11.º e 12.º anos. Podes alterar esta informação mais tarde nas definições de matéria dada.</p></div></div>
    <button className="primary" onClick={()=>{const domains=[...new Set(allCurrentScopeIds.map(portugueseScopeDomain).filter(Boolean))];setS(prev=>{const configured={...prev,subjectSettings:{...(prev.subjectSettings||{}),portuguese:{...(prev.subjectSettings?.portuguese||{}),taughtUnitIds:allCurrentScopeIds,taughtDomains:domains,curriculumConfigured:true}}};return view==="curriculumOnboard"&&onboardingStep.nextId?activateSubjectState(configured,onboardingStep.nextId):view==="curriculumOnboard"?finishSubjectOnboardingState(configured,onboardingStep.firstId):configured});go(view==="curriculumOnboard"?(onboardingStep.nextId?"onboard":onboardingDoneScreen):"progress")}}>{view==="curriculumOnboard"?(onboardingStep.nextId?"Configurar próxima disciplina":"Continuar"):"Guardar"}</button>
  </Shell>;

  if(!session&&["curriculum","curriculumOnboard"].includes(view))return <Shell>
    
    <p className="eyebrow">{view==="curriculumOnboard"?`MATÉRIA DADA · ${onboardingStep.position} DE ${onboardingStep.total} · PORTUGUÊS`:"MATÉRIA DADA NA ESCOLA"}</p><h1>O que já deste no {currentYear}?{view==="curriculumOnboard"&&currentYear!=="10.º"&&<RequiredMark/>}</h1>
    <p className="muted">A matéria dos anos anteriores fica disponível. No teu ano atual, assinala as obras e os conteúdos que a escola já trabalhou. Assim, a app não te pergunta sobre uma leitura que ainda não deste.</p>
    <div className="scopeCounter"><b>{scopeDraft.length}</b><span>de {portugueseScopeRows(currentYear).flatMap(group=>group.rows).length} matérias/submatérias assinaladas</span></div>
    <div data-required-field="curriculum"><RequiredMessage fields={scopeFields} name="curriculum">Abre uma matéria e assinala pelo menos uma obra ou conteúdo para continuares.</RequiredMessage></div>
    <div className="curriculumPicker portugueseCurriculumPicker">{portugueseScopeRows(currentYear).map((group,index)=>{const ids=group.rows.map(row=>row.id);const count=ids.filter(id=>scopeDraft.includes(id)).length;const all=count===ids.length&&ids.length>0;return <details key={group.id} open={count>0}>
      <summary data-required-focus={index===0?"curriculum":undefined}><div><b>{group.label}</b><small>{count}/{ids.length} selecionados</small></div><span>⌄</span></summary>
      <button type="button" className="selectTheme" onClick={()=>setScopeDraft(current=>all?current.filter(id=>!ids.includes(id)):[...new Set([...current,...ids])])}>{all?"Desmarcar esta matéria":"Selecionar toda esta matéria"}</button>
      <div>{group.rows.map(row=><label key={row.id}><input type="checkbox" checked={scopeDraft.includes(row.id)} onChange={()=>setScopeDraft(current=>current.includes(row.id)?current.filter(id=>id!==row.id):[...current,row.id])}/><span><b>{row.label}</b><small>{row.detail}</small></span></label>)}</div>
    </details>})}</div>
    {!scopeDraft.length&&!scopeIncomplete&&<div className="notice warning"><b>Ainda não assinalaste matéria deste ano</b><span>{currentYear==="10.º"?"Assinala pelo menos uma para fazeres o diagnóstico.":"A app usa só a matéria dos anos anteriores."}</span></div>}
    {view!=="curriculumOnboard"&&<details className="progressHelp"><summary>ⓘ E se desmarcar uma matéria?</summary><p>Os resultados anteriores não são apagados; só deixam de contar para o plano enquanto ela estiver desmarcada.</p></details>}
    <MissingSummary fields={scopeFields}/>
    <button className="primary" aria-describedby={scopeIncomplete?"required-summary":undefined} onClick={scopeFields.guard(()=>{clearOnboardingDraft(scopeDraftKey);setS(prev=>{const domains=[...new Set(scopeDraft.map(portugueseScopeDomain).filter(Boolean))];const configured={...prev,subjectSettings:{...(prev.subjectSettings||{}),portuguese:{...(prev.subjectSettings?.portuguese||{}),taughtUnitIds:scopeDraft,taughtDomains:domains,curriculumConfigured:true}}};return view==="curriculumOnboard"&&onboardingStep.nextId?activateSubjectState(configured,onboardingStep.nextId):view==="curriculumOnboard"?finishSubjectOnboardingState(configured,onboardingStep.firstId):configured});go(view==="curriculumOnboard"?(onboardingStep.nextId?"onboard":onboardingDoneScreen):"progress")})}>{view==="curriculumOnboard"?(onboardingStep.nextId?"Configurar próxima disciplina":"Continuar"):"Guardar matéria dada"}</button>
  </Shell>;

  if(!session&&view==="trainingSetup"){
    const practiceYearItems=practiceItems.filter(item=>item.year===practiceYear);
    const practiceYearCoverage=portugueseCoverage(practiceYearItems);
    const literaryWorks=portugueseLiteraryWorksForYear(practiceYear).map(work=>({
      ...work,
      count:practiceYearItems.filter(item=>item.literaryWorkId===work.id&&item.responseType!=="extended-writing").length
    }));
    const practiceCompetencies=PORTUGUESE_COMPETENCIES
      .filter(row=>row.writtenExam&&row.domain===practiceDomain)
      .map(row=>({...row,count:practiceYearItems.filter(item=>item.competencyId===row.id&&item.responseType!=="extended-writing").length}));
    const selectedCompetency=practiceCompetencies.find(row=>row.id===practiceCompetencyId)||null;
    const selectedWork=literaryWorks.find(row=>row.id===practiceLiteraryWorkId)||null;
    const selectedFocusCount=practiceDomain==="educacao-literaria"?(selectedWork?.count||0):(selectedCompetency?.count||0);
    const selectedFocusLabel=practiceDomain==="educacao-literaria"?selectedWork?.title:selectedCompetency?.label;
    const levelLabel={auto:"Adaptado ao meu nível",basic:"Básico",mid:"Intermédio",adv:"Avançado",challenge:"Desafio"}[practiceLevel];

    function chooseDomain(domain){
      setPracticeDomain(domain);
      if(domain==="educacao-literaria"){
        const first=literaryWorks.find(row=>row.count>=7);
        setPracticeLiteraryWorkId(first?.id||null);
        setPracticeCompetencyId(null);
        return;
      }
      const first=PORTUGUESE_COMPETENCIES
        .filter(row=>row.writtenExam&&row.domain===domain)
        .map(row=>({...row,count:practiceYearItems.filter(item=>item.competencyId===row.id&&item.responseType!=="extended-writing").length}))
        .find(row=>row.count>=7);
      setPracticeCompetencyId(first?.id||null);
      setPracticeLiteraryWorkId(null);
    }

    return <Shell className="wideStudentShell trainingSetupPage">
      <p className="eyebrow">TREINO LIVRE</p><h1>O que queres praticar?</h1>
      <details className="progressHelp"><summary>ⓘ Conta para o meu Domínio?</summary><div className="notice"><span><b>Não sobe nem desce diretamente o teu Domínio.</b> O Treino Livre serve para praticar. Um bom desempenho pode gerar um sinal para confirmar mais tarde numa Missão ou Exame.</span></div></details>

      <h3>1. Ano</h3><div className="chips yearSelector" aria-label="Escolher ano para praticar Português">{SCHOOL_YEARS.map(year=><button type="button" key={year} className={practiceYear===year?"sel":""} aria-pressed={practiceYear===year} onClick={()=>{setPracticeYear(year);setPracticeDomain("leitura");setPracticeCompetencyId("pt-leitura-informacao");setPracticeLiteraryWorkId(null)}}>{year}</button>)}</div>

      <h3>2. Tema</h3><div className="themeGrid">{Object.entries(PORTUGUESE_DOMAIN_LABELS).map(([domain,label])=>{const available=practiceYearCoverage.missionEligibleByDomain[domain]>=7;return <button type="button" key={domain} className={practiceDomain===domain?"sel":""} disabled={!available} onClick={()=>chooseDomain(domain)}><b>{label}</b>{!available&&<small> · em construção</small>}</button>})}</div>

      {practiceDomain&&<><h3>3. Em que queres focar-te?</h3>
        <div className="chips">{practiceDomain==="educacao-literaria"
          ?literaryWorks.map(work=><button type="button" key={work.id} disabled={work.count<7} className={practiceLiteraryWorkId===work.id?"sel":""} onClick={()=>{setPracticeLiteraryWorkId(work.id);setPracticeCompetencyId(null)}}>{work.title}{work.count>=7?` (${work.count})`:""}</button>)
          :practiceCompetencies.map(row=><button type="button" key={row.id} disabled={row.count<7} className={practiceCompetencyId===row.id?"sel":""} onClick={()=>{setPracticeCompetencyId(row.id);setPracticeLiteraryWorkId(null)}}>{row.label}{row.count>=7?` (${row.count})`:""}</button>)}</div>
      </>}

      {practiceDomain&&<><h3>4. Nível</h3><div className="levelGrid">{[
        ["auto","✨","Adaptado ao meu nível"],["basic","🟢","Básico"],["mid","🔵","Intermédio"],["adv","🟣","Avançado"],["challenge","🔥","Desafio"]
      ].map(row=><button type="button" key={row[0]} className={practiceLevel===row[0]?"sel":""} onClick={()=>setPracticeLevel(row[0])}><span>{row[1]}</span><b>{row[2]}</b></button>)}</div></>}

      {practiceDomain&&selectedFocusCount>=7&&<div className="trainingSummary"><b>{PORTUGUESE_DOMAIN_LABELS[practiceDomain]} → {selectedFocusLabel}</b><span>{selectedFocusCount} perguntas disponíveis neste foco · nível: {levelLabel}. A sessão escolhe 7–10 perguntas e evita repetições recentes sempre que possível.</span></div>}
      {practiceDomain&&selectedFocusCount<7&&<div className="notice"><b>Conteúdo ainda em construção</b><span>Ainda não há perguntas suficientes neste foco para uma sessão completa. Escolhe outro foco por agora.</span></div>}

      {progress.lastPosition?<>
        <PausedSessionStatus kind={progress.lastPosition.kind} position={pausedPosition(progress.lastPosition.current||0,progress.lastPosition.itemIds?.length)}/>
        <p className="pausedSessionNote">Tens uma sessão de estudo a meio. Continua-a antes de começares um treino.</p>
        <button className="primary" onClick={resume}>Continuar sessão</button>
      </>:<button className="primary" disabled={!practiceDomain||selectedFocusCount<7} onClick={()=>startPractice(
        practiceDomain,
        practiceYear,
        practiceDomain==="educacao-literaria"?null:practiceCompetencyId,
        practiceDomain==="educacao-literaria"?practiceLiteraryWorkId:null,
        practiceLevel
      )}>Começar treino</button>}
    </Shell>;
  }

  if(!session&&view==="train")return <Shell className="wideStudentShell trainHub">{sharedTop}<StudyModeHub subjectId="portuguese" go={go}/>{sharedNav}</Shell>;

  if(!session&&view==="reviewMatter")return <Shell className="wideStudentShell reviewStudyPage">{sharedTop}<PortugueseLearnPanel schoolYear={currentYear}/>{sharedNav}</Shell>;

  if(!session&&view==="progress"){
    const overview=Object.entries(PORTUGUESE_DOMAIN_LABELS).map(([domain,label])=>{
      const rows=competenceRows.filter(([,row])=>row.domain===domain||row.domainId===domain);
      const attempts=rows.reduce((sum,[,row])=>sum+(row.deterministicAttempts||0),0);
      const correct=rows.reduce((sum,[,row])=>sum+(row.correct||0),0);
      return {domain,label,attempts,correct,percent:areaEvidencePercent({positive:correct,signals:attempts})};
    });
    // D2 (2026-12-12): sem 5 respostas numa área, a área e o índice mostram «A recolher dados».
    const overall=overallEvidencePercent(overview.map(row=>({positive:row.correct,signals:row.attempts})));
    return <Shell className="wideStudentShell progressPage">{sharedTop}<div className="sectionIntro progressIntro"><div className="mobileMainTitle"><p className="eyebrow">PROGRESSO</p><h1>Como estás a evoluir.</h1><Apronso className="mobileHeadingApronso" pose="progress" alt="Apronso acompanha o teu progresso"/></div></div>
      <div className="progressHero"><div><small>PREPARAÇÃO</small><b>{overall??"—"}<em>{overall!==null?"/100":""}</em></b><div className="bar"><i style={{width:(overall??0)+"%"}}/></div><span>{overall===null?COLLECTING_OVERALL_COPY:PARTIAL_OVERALL_COPY}</span></div><p><small>OBJETIVO</small><b>{subjectGoal(s,"portuguese")} valores</b><span>O índice não prevê a tua nota de exame.</span></p></div>
      <div className="progressOverview">{overview.map(row=><div key={row.domain} className={row.percent===null?"collecting":undefined}><span>{row.label}</span>{row.percent===null?<small>A recolher dados<em>{collectingEvidenceLabel(row.attempts)}</em></small>:<><div className="bar"><i style={{width:row.percent+"%"}}/></div><b>{row.percent}</b></>}</div>)}</div>
      <div className="progressActions"><button className="secondary" onClick={()=>go("curriculumSettings")}>Atualizar matéria dada</button><button className="secondary" onClick={()=>go("profileSettings")}>Ano e percurso escolar</button></div>
      <details className="progressDetails"><summary>Ver detalhe por matéria →</summary><p className="muted">Consulta domínio, evidência e respostas abertas quando precisares de perceber melhor o resultado.</p>
      {overview.map(row=><div className={"prog "+(row.percent===null?"unmeasured":"")} key={row.domain}><div className="progHead"><b>{row.label}</b><small>Domínio de Português</small></div>{row.percent===null?<div className="noEvidence"><b>A recolher dados</b><span>{collectingEvidenceLabel(row.attempts)} objetivas nesta área. A app mostra uma estimativa quando houver 5.</span></div>:<><span>Domínio estimado: {row.percent}/100</span><div className="bar"><i style={{width:row.percent+"%"}}/></div><div className="certaintyRow"><span>Evidência da app</span><b>{wholeEvidence(row.attempts)} respostas objetivas</b><small>As respostas abertas são acompanhadas por critérios observáveis e não recebem uma classificação automática final.</small></div><div className="focusMap"><b>Competências dentro deste domínio</b>{competenceRows.filter(([,r])=>r.domain===row.domain||r.domainId===row.domain).map(([id,r])=>{const percent=areaEvidencePercent({positive:r.correct,signals:r.deterministicAttempts});return <div key={id}><span>{r.label||id}</span><div className="focusMiniBar"><i style={{width:(percent??0)+"%"}}/></div><strong>{percent??"—"}</strong><small>{percent===null?"A recolher dados · "+collectingEvidenceLabel(r.deterministicAttempts):wholeEvidence(r.deterministicAttempts)+" respostas objetivas"}</small></div>})}</div></>}</div>)}</details>
      <details className="progressHelp"><summary>ⓘ Como interpretar o teu progresso</summary><div className="notice"><b>Domínio ≠ certeza da app</b><span>O Domínio resume a evidência disponível. A app mantém separadas as respostas objetivas e a evidência das grelhas de respostas abertas.</span></div><div className="notice"><b>Estimativa prudente</b><span>{PRUDENT_ESTIMATE_COPY}</span></div><div className="notice"><b>Respostas abertas</b><span>As respostas abertas não têm nota automática. Comparas a tua resposta com a grelha, critério a critério, e a app usa essa autoavaliação só para escolher o que treinar a seguir.</span></div></details>{sharedNav}</Shell>;
  }

  if(!session&&view==="exams")return <Shell className="wideStudentShell examHub">
    {sharedTop}
    <div className="sectionIntro"><div className="mobileMainTitle"><h1>Exames <small className="examCode">· prova 639</small></h1><Apronso className="mobileHeadingApronso" pose="crossed" alt=""/></div></div>
    {miniExamDraft&&<div className="pausedSession"><div><PausedActivityEyebrow kind={miniExamDraft.review?"review":isPortugueseFullExamId(miniExamDraft.examId)?"full_exam":"mini_exam"}/><b>{portugueseFullExamModel(miniExamDraft.examId)?.pausedTitle||portugueseMiniExamMeta(miniExamDraft.examId)?.title||"Mini-exame de Português"}</b><div className="missionCardMeta"><PausedSessionMeta position={miniExamDraft.review?null:pausedPosition(miniExamDraft.index||0,miniExamDraft.itemIds?.length||6)}/></div></div><button onClick={()=>{setS(prev=>({...prev,subjectSettings:{...(prev.subjectSettings||{}),portuguese:{...(prev.subjectSettings?.portuguese||{}),selectedMiniExamId:miniExamDraft.examId}}}));go("portugueseMiniExam")}}>Continuar sessão</button></div>}
    {!miniExamDraft&&portugueseMiniExamsForYear(currentYear).map(exam=><button key={exam.id} className="exam examAction" onClick={()=>selectMiniExam(exam.id)}><div><b>⚡ {exam.title}</b><span>{exam.description}</span></div><strong>Começar →</strong></button>)}
    <div className="lastExam"><div><small>MINI-EXAMES REALIZADOS</small><b>{progress.sessions.filter(row=>row.kind==="mini_exam").length||"Ainda nenhum"}</b></div><span>{progress.sessions.filter(row=>row.kind==="mini_exam").length?"O histórico de Português fica separado das restantes disciplinas.":"Escolhe um mini-exame para criar histórico."}</span></div>
    {!miniExamDraft&&(currentYear==="12.º"?PORTUGUESE_FULL_EXAM_MODELS.map(model=><button key={model.id} className="exam examAction" onClick={()=>selectMiniExam(model.id)}><div><b>📝 {model.label}</b><span>{model.summary}</span></div><strong>Começar →</strong></button>):<div className="exam locked"><b>📝 Exames Completos · 2 modelos</b><span>Disponíveis no percurso do 12.º ano, para preparação do exame nacional.</span></div>)}
    <p className="examSoon">🔒 Em breve: exames oficiais.</p>
    <details className="progressHelp"><summary>ⓘ Como funciona um exame?</summary><div className="notice"><span>Não dou pistas durante as perguntas; no fim, vês o resultado e revês as respostas. Não há feedback pergunta a pergunta: o resultado aparece no fim. As respostas abertas são revistas por critérios, sem nota final automática.</span></div></details>
    {sharedNav}
  </Shell>;
  if(!session)return sharedShell(<>
    {unrecoverableSession&&<div className="notice warning"><b>Sessão impossível de recuperar</b><span>Uma ou mais perguntas deixaram de estar disponíveis. A tentativa será arquivada sem pontuação adicional.</span><button className="secondary" onClick={recoverUnrecoverableSession}>Resolver sessão irrecuperável</button></div>}
    <div className="learnIntro"><div className="mobileMainTitle"><p>Olá 👋</p><h1>O teu próximo passo.</h1></div><span>{missionDone?"Missão feita. Podes continuar por tua conta.":progress.diagnosticDone?"Uma recomendação curta, escolhida a partir do teu percurso.":"Primeiro, vamos encontrar o melhor ponto de partida."}</span></div>
    <section className="adaptivePath" aria-label="Caminho adaptativo de Português">
      <div className={`pathNode ${progress.diagnosticDone?"done":"current"}`}><span>{progress.diagnosticDone?"✓":"●"}</span><div><small>{progress.diagnosticDone?"ÚLTIMO PASSO":"PRIMEIRO PASSO"}</small><b>{progress.diagnosticDone?"Diagnóstico concluído":"Conhecer o teu ponto de partida"}</b></div></div>
      <div className="pathLine active"/>
      <div className={`pathNode current ${missionDone&&!progress.lastPosition?"complete":""}`}><span>{missionDone&&!progress.lastPosition?"✓":"●"}</span><article>{progress.lastPosition?<PausedActivityEyebrow kind={progress.lastPosition.kind}/>:<small>{progress.diagnosticDone?(missionDone?"MISSÃO CONCLUÍDA":"MISSÃO DE HOJE"):"PRÓXIMO PASSO"}</small>}<h2>{progress.lastPosition?.kind==="diagnostic"?"Diagnóstico de Português":progress.lastPosition?.label&&progress.lastPosition.kind!=="mission"?progress.lastPosition.label:progress.diagnosticDone?"Português adaptado ao teu percurso":"Diagnóstico de Português"}</h2><div className="missionCardMeta">{progress.lastPosition?<PausedSessionMeta position={pausedPosition(progress.lastPosition.current||0,progress.lastPosition.itemIds?.length)}/>:<><span>{progress.diagnosticDone?"~3–5 min":"8 perguntas"}</span>{progress.diagnosticDone&&<span>{currentYear}</span>}</>}</div>{!progress.lastPosition&&!progress.diagnosticDone&&!scopedCoverage.diagnosticReady?<button onClick={()=>go("curriculumSettings")}>Indicar matéria dada</button>:<button disabled={(!progress.lastPosition&&((!progress.diagnosticDone&&!scopedCoverage.diagnosticReady)||(!missionDone&&progress.diagnosticDone&&scopedItems.length<7)))} onClick={progress.lastPosition?resume:missionDone?(promoteExamDraft?continueMiniExamDraft:()=>go("train")):progress.diagnosticDone?startRecommendedMission:()=>go("diag")}>{progress.lastPosition?"Continuar sessão":missionDone?(promoteExamDraft?(isPortugueseFullExamId(miniExamDraft.examId)?"Continuar exame em pausa":"Continuar mini-exame em pausa"):"Continuar a estudar"):progress.diagnosticDone?"Começar Missão":"Começar diagnóstico"}</button>}</article></div>
      <div className="pathLine"/>
      <div className="pathNode next"><span>○</span><div><small>PRÓXIMO PASSO PROVÁVEL</small><b>{progress.diagnosticDone?"Praticar, rever matéria ou fazer um exame":"Primeira Missão adaptada"}</b><p>Pode mudar com nova evidência.</p></div></div>
    </section>
    {miniExamDraft&&!promoteExamDraft&&<PausedSessionCard kind={miniExamDraft.review?"review":isPortugueseFullExamId(miniExamDraft.examId)?"full_exam":"mini_exam"} title={portugueseFullExamModel(miniExamDraft.examId)?.pausedTitle||portugueseMiniExamMeta(miniExamDraft.examId)?.title||"Mini-exame de Português"} position={miniExamDraft.review?null:pausedPosition(miniExamDraft.index||0,miniExamDraft.itemIds?.length||6)} onContinue={continueMiniExamDraft}/>}
    {!scopedCoverage.diagnosticReady&&<div className="notice warning homeScopeWarning"><b>Atualiza a matéria dada</b><span>Não há matéria assinalada suficiente para um diagnóstico equilibrado no teu ano atual.</span>{(progress.lastPosition||progress.diagnosticDone)&&<button onClick={()=>go("curriculumSettings")}>Indicar matéria dada</button>}</div>}
  </>);

  if(session.finished){
    const finalResults=results;
    const daily=engagementSummary(s,Date.now(),"portuguese");
    const deterministic=finalResults.filter(result=>result.final&&result.status!=="unanswered");
    const correct=deterministic.filter(result=>result.correct).length;
    const awaiting=finalResults.filter(result=>!result.final&&result.status!=="unanswered").length;
    if(session.kind==="diagnostic"){
      const rows=Object.entries(PORTUGUESE_DOMAIN_LABELS).map(([domain,label])=>{const domainRows=session.items.map((item,index)=>({item,result:finalResults[index]})).filter(row=>row.item.domain===domain&&row.result?.status!=="unanswered");const d=domainRows.filter(row=>row.result?.final);const c=d.filter(row=>row.result.correct).length;return {domain,label,total:domainRows.length,objective:d.length,correct:c,pending:domainRows.filter(row=>!row.result.final).length,percent:d.length?Math.round(c/d.length*100):null};});
      const priority=[...rows].sort((a,b)=>(a.percent===null?-1:a.percent)-(b.percent===null?-1:b.percent))[0];
      return <Shell><div className="centered completionMoment"><Apronso pose="celebrate" className="resultApronso" alt="Apronso celebra o diagnóstico concluído"/><p className="eyebrow">DIAGNÓSTICO CONCLUÍDO · PORTUGUÊS</p><h1>Já temos um ponto de partida.</h1><p className="muted">Isto não é uma nota. É uma primeira leitura do teu desempenho para escolher o próximo treino.</p></div>
        <div className="portugueseSubjectStats"><div><b>{correct}/{deterministic.length}</b><span>respostas objetivas corretas</span></div><div><b>{awaiting}</b><span>respostas abertas autoavaliadas</span></div><div><b>{session.items.length}</b><span>itens diagnosticados</span></div></div>
        <div className="notice"><b>Como ler este resultado</b><span>As respostas objetivas dão uma indicação inicial. As respostas abertas não têm nota: comparaste-as tu com a grelha, e isso orienta o treino sem mudar esta leitura.</span></div>
        <section className="portugueseProgressCard diagnosticDomainSummary"><h2>Primeira leitura por domínio</h2><div className="portugueseMissionGrid">{rows.map(row=><article className="portugueseSubjectAction" key={row.domain}><div><b>{row.label}</b><strong>{row.percent===null?"—":`${row.percent}%`}</strong></div><span>{row.percent===null?"Ainda sem respostas objetivas suficientes":`${row.correct} ${row.correct===1?"certa":"certas"} em ${row.objective} ${row.objective===1?"resposta objetiva":"respostas objetivas"}`}</span>{row.pending>0&&<small>{row.pending} resposta(s) aberta(s) autoavaliada(s), sem nota</small>}</article>)}</div></section>
        {priority&&<div className="notice"><b>Próximo foco: {priority.label}</b><span>Vamos começar por aqui e ajustar a missão àquilo que já respondeste, evitando repetir conteúdo sem necessidade.</span></div>}
        <SaveProgressPrompt s={s} setS={setS} go={go} place="diagResult"/>
        {/* Como em Matemática A e FQ A: o resultado regressa ao menu inicial, que passa
            pela conta obrigatória (fase 2). Arrancar aqui a Missão contornava esse passo. */}
        <button className="primary" onClick={()=>{setSession(null);setResults([]);setAnswer(null);setFeedback(null);go("home")}}>Ir para o menu inicial</button>
      </Shell>;
    }
    return <Shell><div className="centered completionMoment"><Apronso pose="celebrate" className="resultApronso" alt="Apronso celebra a sessão concluída"/><p className="eyebrow">{session.label}</p><h1>Sessão concluída</h1></div><div className="portugueseResultHero"><b>{correct}/{deterministic.length}</b><span>respostas certas nas perguntas de correção automática</span></div>{missionEvidenceFocus.length>0&&<div className="notice"><b>Esta missão foi ajustada ao teu histórico</b><span>Incluiu critérios que ficaram parciais, em falta ou por confirmar em respostas anteriores. Isto orienta o treino; as respostas abertas não têm nota.</span><ul>{missionEvidenceFocus.slice(0,3).map(row=><li key={row.competencyId+row.observationId}>{row.label}</li>)}</ul></div>}
      <div className="portugueseSubjectStats"><div><b>{session.items.length}</b><span>itens</span></div><div><b>{awaiting}</b><span>respostas abertas autoavaliadas</span></div><div><b>{results.filter(result=>result.status==="unanswered").length}</b><span>não respondidas</span></div></div>
      <div className={`dailyCompletionNote ${daily.dailyGoalComplete?"done":"partial"}`}><b>{daily.dailyGoalComplete?"Objetivo de hoje concluído":"Sessão registada"}</b><span>{daily.dailyGoalComplete?"A tua sequência está protegida por hoje.":"O XP desta sessão é extra. O objetivo diário de Português completa-se com a Missão de hoje."}</span></div>
      {awaiting>0&&<div className="notice"><b>Respostas abertas sem nota</b><span>As respostas abertas ficam com a tua autoavaliação e não têm nota. Orientam as próximas missões; o resultado acima conta só as perguntas de correção automática.</span></div>}
      <button className="primary" onClick={()=>{setSession(null);go("home")}}>Voltar à Home</button><button className="secondary" onClick={()=>{setSession(null);go(session.kind==="mission"?"progress":"train")}}>{session.kind==="mission"?"Ver progresso detalhado":"Treinar outra coisa"}</button>
    </Shell>;
  }

  const item=session.items[session.current];
  const isChoice=item.responseType==="multiple-choice";
  const isShort=item.responseType==="short-answer";
  // Respostas escritas: pelo menos 8 palavras (decisão de 2026-12-14). As respostas curtas
  // (um recurso expressivo, uma função sintática) só precisam de texto.
  const answered=isChoice?Number.isInteger(answer):textAnswerGiven(item,answer);
  const minimumHint=!isChoice&&!isShort&&!feedback?writtenAnswerMinimumHint(answer):null;
  const rubricGuidance=feedback&&!feedback.final&&feedback.rubricCompleted?portugueseRubricGuidance(feedback):null;
  const wordLimitFeedback=!isChoice&&!isShort?portugueseWordLimitFeedback(item,answer):null;

  function submit(){
    if(!answered||feedback)return;
    const nextFeedback=gradePortugueseStudentResponse(item,answer);
    // Nas respostas abertas, a correção automática está desligada (decisão do product
    // owner, 2026-12-06). Com consentimento, continua a ser registada neste dispositivo,
    // sem a mostrar ao aluno, para medir a sua qualidade antes de a voltar a ligar.
    if(!nextFeedback.final&&graderValidationConsent())capturePortugueseValidationCase({item,response:answer,result:gradePortugueseResponse(item,answer)});
    setFeedback(nextFeedback);
    setS(prev=>advanceSubjectSession(prev,"portuguese",{sessionId:session.sessionId,current:session.current,results,currentResult:nextFeedback,currentAnswer:answer}));
  }

  function recordRubricEvidence(criterionId,observationId,evidence){
    const nextFeedback=assessPortugueseRubricObservation(feedback,criterionId,observationId,evidence);
    setFeedback(nextFeedback);setEditingCriterionId(null);
    setS(prev=>advanceSubjectSession(prev,"portuguese",{sessionId:session.sessionId,current:session.current,results,currentResult:nextFeedback,currentAnswer:nextFeedback.responseText}));
  }


  function next(){
    if(feedback&&!feedback.final&&!feedback.rubricCompleted)return;
    const nextResults=[...results,feedback];
    if(session.current===session.items.length-1){
      setS(prev=>recordSubjectSession(prev,{subjectId:"portuguese",sessionId:session.sessionId,kind:session.kind,label:session.label,domain:session.domain,items:session.items,results:nextResults}));
      setResults(nextResults);setSession(current=>({...current,finished:true}));
      if(session.kind==="mission")announceMissionCompleted("portuguese");
      return;
    }
    setS(prev=>advanceSubjectSession(prev,"portuguese",{sessionId:session.sessionId,current:session.current+1,results:nextResults,currentAnswer:null}));
    setResults(nextResults);setSession(current=>({...current,current:current.current+1}));setAnswer(null);setFeedback(null);setEditingCriterionId(null);
  }

  function pauseSession(){
    setS(prev=>advanceSubjectSession(prev,"portuguese",{sessionId:session.sessionId,current:session.current,results,currentResult:feedback,currentAnswer:answer}));
    setSession(null);setEditingCriterionId(null);go("home");
  }

  return <Shell className="studySessionShell"><StudySessionHeader progress={((session.current+1)/session.items.length)*100} label={`${session.current+1}/${session.items.length}`} onExit={pauseSession} exitLabel="Guardar e sair"/><div className="sessionContext"><small>{session.label}</small><b>{PORTUGUESE_DOMAIN_LABELS[item.domain]} · {item.year}</b></div>
    {session.kind==="mission"&&missionEvidenceFocus.length>0&&session.current===0&&<section className="notice" aria-label="Foco desta missão"><b>Foco desta missão</b><span>Vamos dar atenção extra a pontos que ficaram incompletos ou por confirmar em respostas anteriores.</span><ul>{missionEvidenceFocus.slice(0,3).map(row=><li key={row.competencyId+row.observationId}>{row.label} <small>· {row.status==="partial"?"em parte":row.status==="not-observed"?"não identificado":"por confirmar"}</small></li>)}</ul></section>}
    <article className="portugueseQuestion"><div className="portugueseStimulus">{item.stimulus}</div><h2>{item.prompt}</h2>
      {isChoice?<div className="portugueseOptions">{item.options.map((option,index)=><button type="button" disabled={!!feedback} key={option} className={answerOptionState({index,selectedIndex:answer,correctIndex:item.answerIndex,submitted:!!feedback?.final})} onClick={()=>setAnswer(index)}><span>{String.fromCharCode(65+index)}</span>{option}</button>)}</div>
      :isShort?<input className="portugueseShortAnswer" disabled={!!feedback} value={answer??""} onChange={event=>setAnswer(event.target.value)} placeholder="Escreve uma resposta curta"/>
      :feedback&&answer===null?<div className="rubricRecoveryNote"><b>Resposta já submetida</b><span>A resposta foi recuperada juntamente com a evidência assinalada na grelha.</span></div>:<><textarea className="portugueseOpenAnswer" disabled={!!feedback} value={answer??""} onChange={event=>setAnswer(event.target.value)} placeholder="Escreve a tua resposta…" rows={9}/><div className={`portugueseWordCount ${wordLimitFeedback.status}`}><b>{wordLimitFeedback.label}</b><span>{wordLimitFeedback.count} palavras · pedido: {wordLimitFeedback.min}–{wordLimitFeedback.max}</span>{wordLimitFeedback.caution&&<small>{wordLimitFeedback.caution}</small>}</div>{minimumHint&&<small className="writtenMinimumHint">{minimumHint}</small>}</>}
    </article>
    {feedback&&<div data-feedback-start className={`portugueseFeedback ${feedback.final?(feedback.correct?"correct":"incorrect"):"provisional"}`}><b>{feedback.final?(feedback.correct?"✓ Muito bem!":"Não é essa."):feedback.gradingMode===PORTUGUESE_SELF_ASSESSMENT_MODE?(feedback.rubricCompleted?"Autoavaliação concluída":"Compara a tua resposta com a grelha"):feedback.rubricCompleted?"Avaliação automática provisória":"A app está a avaliar a tua resposta"}</b>
      {feedback.final&&<><span className="portugueseCorrectAnswer"><b>Resposta certa: {isChoice?`${String.fromCharCode(65+item.answerIndex)} — ${item.options[item.answerIndex]}`:isShort?(item.acceptedAnswers?.[0]||""):item.referenceAnswer||""}</b></span><span className="portugueseAnswerExplanation">{item.explanation}</span></>}
      {!feedback.final&&(!feedback.rubricCompleted||editingCriterionId)&&(()=>{const observations=feedback.criteria.flatMap(criterion=>criterion.observations.map(observation=>({criterion,observation})));const selected=observations.find(row=>row.observation.id===editingCriterionId)||observations.find(row=>row.observation.status==="pending");if(!selected)return null;const {criterion,observation}=selected;const index=observations.indexOf(selected);return <div className="guidedRubric"><div className="guidedRubricProgress"><span>Verificação {index+1} de {observations.length}</span><span>{criterion.label} · {criterion.points} pt na grelha</span></div><p>{observation.label}</p><span className="guidedRubricPrompt">Na tua resposta, que evidência encontras desta observação?</span>{(()=>{const guidance=portugueseObservationGuidance(item,criterion,observation);return <div className="rubricEvidenceGuide"><div><b>Conta como evidência</b><span>{guidance.counts}</span></div><div><b>Não chega</b><span>{guidance.notEnough}</span></div></div>})()}<div className="guidedRubricChoices">{PORTUGUESE_RUBRIC_EVIDENCE.map(option=><button type="button" className={observation.status===option.id?"selected":""} key={option.id} onClick={()=>recordRubricEvidence(criterion.id,observation.id,option.id)}><b>{option.label}</b><small>{option.description}</small></button>)}</div></div>})()}
      {!feedback.final&&feedback.rubricCompleted&&!editingCriterionId&&<><span>{feedback.gradingMode===PORTUGUESE_SELF_ASSESSMENT_MODE?"Esta é a tua autoavaliação: a app não dá nota às respostas abertas. A resposta submetida fica fechada; compara-a com a resposta de referência e leva os pontos em falta para a próxima resposta.":"A app analisou automaticamente a tua resposta por observação. A resposta submetida fica fechada; usa esta correção para aprender e responder melhor numa próxima questão."}</span>{Number.isFinite(feedback.provisionalPoints)&&<><div className="autoAssessmentScore"><b>{String(feedback.provisionalPoints).replace(".",",")} / {feedback.maxPoints} pontos</b><small>estimativa provisória · confiança {feedback.autoAssessmentConfidence??"—"}%</small></div><ScoreLossExplanation result={feedback}/></>}
      {feedback.feedbackSummary&&<div className="automaticFeedbackPanel">
        {feedback.feedbackSummary.strengths.length>0&&<section className="automaticFeedbackGood"><b>O que fizeste bem</b>{feedback.feedbackSummary.strengths.map(row=><div key={row.id}><strong>✓ {row.label}</strong>{row.evidence&&<blockquote>“{row.evidence}”</blockquote>}<span>{row.message}</span></div>)}</section>}
        {feedback.feedbackSummary.gaps.length>0&&<section className="automaticFeedbackImprove"><b>O que falta melhorar</b>{feedback.feedbackSummary.gaps.map(row=><div key={row.id}><strong>{row.message}</strong><span>{row.label}</span>{row.evidence&&<blockquote>Na tua resposta: “{row.evidence}”</blockquote>}</div>)}</section>}
        {feedback.feedbackSummary.errorDiagnosis&&feedback.feedbackSummary.errorDiagnosis.code!=="correct_or_near_correct"&&<p className="automaticFeedbackNext"><b>{feedback.feedbackSummary.errorDiagnosis.label}:</b> {feedback.feedbackSummary.errorDiagnosis.message}</p>}
        {feedback.feedbackSummary.diagnosticCard?.preserveCorrectWork&&<p className="automaticFeedbackNext"><b>Mantém:</b> {feedback.feedbackSummary.diagnosticCard.whatYouKnow}</p>}
        <p className="automaticFeedbackNext"><b>Para subir este resultado:</b> {feedback.feedbackSummary.nextAction}</p>
      </div>}<ul className="rubricEvidenceSummary">{feedback.criteria.map(criterion=>{const option=PORTUGUESE_RUBRIC_EVIDENCE.find(row=>row.id===criterion.status);return <li key={criterion.id}><span>{criterion.label}</span><b>{option?.label||"Pendente"}</b><ul className="rubricObservationSummary">{criterion.observations.map(observation=>{const observationOption=PORTUGUESE_RUBRIC_EVIDENCE.find(row=>row.id===observation.status);return <li key={observation.id}><span>{observation.label}</span><b>{observationOption?.label||"Pendente"}</b></li>})}</ul></li>})}</ul><div className="rubricGuidance"><b>Próximo passo</b><p>{rubricGuidance.nextAction}</p><small>A resposta atual não pode ser alterada depois de veres a correção.</small>{rubricGuidance.reviewObservations.length>0&&<ul className="rubricGuidanceTargets">{rubricGuidance.reviewObservations.map(observation=><li key={`${observation.criterionId}:${observation.id}`}><span><b>{observation.action.title}</b><small>{observation.label}</small><em>{observation.action.action}</em><i>{observation.action.hint}</i></span></li>)}</ul>}<div><span><strong>{rubricGuidance.observed.length}</strong> critérios sólidos</span><span><strong>{rubricGuidance.needsReview.length}</strong> a rever</span><span><strong>{rubricGuidance.uncertain.length}</strong> dúvidas</span></div></div>{feedback.revisionHistory?.length>0&&<details><summary>Ver histórico de revisões</summary><div className="rubricRevisionHistory">{feedback.revisionHistory.map((row,index)=>{const next=feedback.revisionHistory[index+1]?.responseText??feedback.responseText;const delta=portugueseRevisionCompare(row.responseText,next);const evidenceRows=Array.isArray(row.rubricObservationEvidence)?row.rubricObservationEvidence:[];const nextEvidence=feedback.revisionHistory[index+1]?.rubricObservationEvidence??rubricObservationEvidenceSnapshot(feedback);const evidenceEvolution=portugueseRevisionEvidenceCompare(evidenceRows,{criteria:nextEvidence.map(evidence=>({id:evidence.criterionId,observations:[{id:evidence.observationId,status:evidence.evidence,evidence:evidence.studentEvidence||[]}]}))});return <div key={row.revision}><b>{row.revision===0?"Resposta inicial":`Revisão ${row.revision}`}</b><p>{row.responseText}</p>{delta.changed&&<small>Evolução para a versão seguinte: {delta.afterWords} palavras · {delta.addedWords} palavras novas · {delta.removedWords} removidas.</small>}{evidenceRows.length>0&&<div className="rubricRevisionEvidence"><span>Evidência desta versão</span><ul>{evidenceRows.map(evidence=>{const criterion=feedback.criteria.find(row=>row.id===evidence.criterionId);const observation=criterion?.observations?.find(row=>row.id===evidence.observationId);const option=PORTUGUESE_RUBRIC_EVIDENCE.find(row=>row.id===evidence.evidence);return <li key={`${evidence.criterionId}:${evidence.observationId}`}><b>{observation?.label||evidence.observationId}</b><span>{criterion?.label||evidence.criterionId} · {option?.label||"Pendente"}</span></li>})}</ul>{evidenceEvolution.some(evidence=>evidence.direction!=="same")&&<div className="rubricRevisionTransitions"><span>Evolução por critério</span><ul>{evidenceEvolution.filter(evidence=>evidence.direction!=="same").map(evidence=><li key={`${evidence.criterionId}:${evidence.observationId}`}><b>{evidence.beforeLabel} → {evidence.afterLabel}</b><span>{feedback.criteria.find(criterion=>criterion.id===evidence.criterionId)?.observations?.find(observation=>observation.id===evidence.observationId)?.label||evidence.observationId}</span></li>)}</ul></div>}</div>}</div>})}</div></details>}{item.referenceAnswer&&<details><summary>Comparar com uma resposta de referência</summary><p>{item.referenceAnswer}</p></details>}</>}
    </div>}
    {feedback&&<ContentReportButton item={item} s={s} setS={setS} subjectId="portuguese" compact/>}
    <div className="questionActionBar">{!feedback?<button className="primary" disabled={!answered} onClick={submit}>Responder</button>:<button className="primary" disabled={!feedback.final&&!feedback.rubricCompleted} onClick={next}>{!feedback.final&&!feedback.rubricCompleted?"Avalia todas as observações":session.current===session.items.length-1?"Ver resultado":"Próxima pergunta"}</button>}</div>
    <button className="pauseLink" onClick={pauseSession}>Guardar e continuar depois</button>
  </Shell>;
}


export default PortugueseSubject;
