"use client";
import {pendingPhysicsChemistryAssessment} from "./lib/physicsChemistryFullExamDraft";
import {hasPendingAssessment} from "./lib/pendingAssessment";
import {screenNeedsMathEngine} from "./lib/mathEngineScreens";
import {useEffect,useLayoutEffect,useMemo,useRef,useState} from "react";
import {AUTH_CHANGED_EVENT,cloudSessionHinted} from "./lib/cloudSessionHint";
import {SaveProgressPrompt} from "./components/SaveProgressPrompt";
import {flushFunnel} from "./lib/funnelClient";
import {funnelStepsReached} from "./lib/funnel";
import ContentReportButton from "./components/ContentReportButton";
import dynamic from "next/dynamic";
import {insertMathText} from "./lib/mathInput";
import {answerOptionState,conciseMathExplanation} from "./lib/feedbackCopy";
import {STUDY_MODE_COPY,practiceModeCopy} from "./lib/studyModeCopy";
import {
  TAXONOMY,PREREQUISITES,QUESTION_BANK,DIAGNOSTIC_BLUEPRINT,microcompetencyId
} from "./data/content";
import {curriculumSubtopicsForTheme,curriculumSubtopicId} from "./data/curriculumVnext";
import {BrandName,Logo,Apronso,ApronsoNudge,Back,StudentNav,StudentTop,Shell,FriendsBetaRibbon,StudySessionHeader,markFocusTab,wasInSessionThisTab} from "./components/chrome";
import StudyModeHub from "./components/StudyModeHub";
import {useRequiredFields,RequiredMark,RequiredMessage,MissingSummary} from "./components/RequiredFields";
import PausedActivityEyebrow,{PausedSessionMeta,PausedSessionStatus,pausedPosition} from "./components/PausedActivityEyebrow";
import PausedSessionCard from "./components/PausedSessionCard";
import {hasMathFullExamDraft} from "./lib/mathFullExamDraft";
// Exames Completos de Matemática A: um ecrã por modelo (os ids são os de data/mathFullExams.js).
const MATH_FULL_EXAM_MODELS=[
  {id:"mat-635-sim-1",screen:"mathFullExam",label:"Exame Completo · Modelo 1"},
  {id:"mat-635-sim-2",screen:"mathFullExam2",label:"Exame Completo · Modelo 2"}
];
import {discardAnonymousArchive,OPEN_HOME_AFTER_SIGNIN_KEY} from "./lib/accountDeviceStorage";
import {Welcome} from "./components/Welcome";
import ScoreLossExplanation from "./components/ScoreLossExplanation";
// Ranking importado diretamente (não à parte): carregado à parte, o primeiro
// toque mostrava um instante o ecrã vazio antes do topo — parecia movimento.
import Ranking from "./components/RankingScreen";
import {miniExamReviewItemLabel,CONTENT_REPORT_SAVED_MESSAGE} from "./lib/scoreReviewCopy";
const ReviewerDashboard=dynamic(()=>import("./components/ReviewerDashboard").then(module=>module.ReviewerDashboard),{ssr:false});
const AccountCloud=dynamic(()=>import("./components/AccountCloud").then(module=>module.AccountCloud),{ssr:false});
const CloudSyncLayer=dynamic(()=>import("./components/CloudSyncLayer"),{ssr:false});
const InstallAppPrompt=dynamic(()=>import("./components/InstallAppPrompt"),{ssr:false});
// Conta obrigatória para estudar (beta pública). Ativa apenas quando a variável
// pública está definida, para poder ser ligada/desligada sem alterar código.
const MAINTENANCE_MESSAGE=String(process.env.NEXT_PUBLIC_APPROVA_MAINTENANCE_MESSAGE||"").trim().slice(0,240);
const REQUIRE_ACCOUNT=process.env.NEXT_PUBLIC_APPROVA_REQUIRE_ACCOUNT==="1"&&cloudAuthAvailable();
const ACCOUNT_GATE_TIMEOUT_MS=4000;
const MathReviewMatter=dynamic(()=>import("./components/MathReviewMatter"),{ssr:false});
const BetaDashboard=dynamic(()=>import("./components/InternalDashboards").then(module=>module.BetaDashboard),{ssr:false});
const QualityPanel=dynamic(()=>import("./components/InternalDashboards").then(module=>module.QualityPanel),{ssr:false});
const PortuguesePassageMiniExamRoute=dynamic(()=>import("./components/PortuguesePassageMiniExamRoute"),{ssr:false});
const PhysicsChemistrySubject=dynamic(()=>import("./components/PhysicsChemistrySubject"),{ssr:false});
const PhysicsChemistryExam=dynamic(()=>import("./components/PhysicsChemistryExam"),{ssr:false});
const MathFullExam=dynamic(()=>import("./components/MathFullExam"),{ssr:false});
const PhysicsChemistryMiniExam=dynamic(()=>import("./components/PhysicsChemistryMiniExam"),{ssr:false});
const IdentityLab=dynamic(()=>import("./components/SecondaryScreens").then(module=>module.IdentityLab),{ssr:false});
const Parent=dynamic(()=>import("./components/SecondaryScreens").then(module=>module.Parent),{ssr:false});
const StudentProfile=dynamic(()=>import("./components/SetupScreens").then(module=>module.StudentProfile),{ssr:false});
const TaughtCurriculum=dynamic(()=>import("./components/SetupScreens").then(module=>module.TaughtCurriculum),{ssr:false});
const GoalScreen=dynamic(()=>import("./components/SetupScreens").then(module=>module.GoalScreen),{ssr:false});
import {SUBJECT_GROUPS,SECONDARY_EXAM_SUBJECTS,AVAILABLE_SUBJECT_IDS,examCodesLabel,subjectStatusLabel} from "./data/subjects";
import {migrateSubjectProgress,subjectProgressFor} from "./lib/subjectProgress";
import {DEFAULT_TRAINING_QUESTIONS,MATH_MINI_EXAM_QUESTIONS,STUDY_SESSION_MIN_QUESTIONS} from "./lib/sessionPolicy";
import {activateSubjectState,finishSubjectOnboardingState,normalizeSubjectWorkspaceState,onboardingResumeScreen,subjectGoal,subjectOnboardingStep,uniqueSubjectIds} from "./lib/subjectWorkspace";
import {useOnboardingDraft,clearOnboardingDraft} from "./lib/onboardingDraft";
import {useKeyboardAwareness} from "./lib/keyboardAwareness";
import {useRevealFeedback} from "./lib/revealFeedback";
import {announceMissionCompleted} from "./lib/studyFeedback";
import {forgetDevicePreferences} from "./lib/devicePreferences";
import DailyReminderLayer from "./components/DailyReminderLayer";
import "./portugues-mini-exame/passage-mini-exam.css";
import {betaEvent,sessionStart,sessionFinish,betaSummary} from "./lib/beta";
import {
  migrateProductAnalytics,recordAppOpen,recordMilestone,recordProductEvent
} from "./lib/productAnalytics";
import {
  loadLocalStateStatus,saveLocalState,clearLocalState,FRIENDS_STORAGE_KEY
} from "./lib/persistence";
// Sessões a meio em dois espaços (2026-11-22): estudo (por omissão) e provas ("exam").
import {
  saveLaneDraft as saveSessionDraft,loadLaneDraft as loadSessionDraft,loadLaneDraftStatus as loadSessionDraftStatus,
  clearLaneDraft as clearSessionDraft,loadAllSessionDrafts,clearAllLaneDrafts,draftScreen
} from "./lib/sessionLanes";
import {reconcileDiagnosticRuntimeSessions} from "./lib/diagnosticRuntime";
import {
  academicScopeThemes,diagnosticBlueprintForProfile,currentYearThemes,normalizeTaughtSubtopics
} from "./lib/curriculumScope";
import {
  claimSessionCompletion,clearCompletionRegistry,latestOpenSessionId
} from "./lib/reliability";
import {
  ROLES,normalizeIdentity,can,defaultScreenForRole,createParentInvite,
  activeParentLink,requestLinkRemoval,confirmLinkRemoval,demoIdentity
} from "./lib/identity";
import {migrateCloudSync} from "./lib/cloudReliability";
import {
  TESTER_SEGMENTS,PUBLIC_ENTRY_SEGMENTS,friendsBetaRequested,activateFriendsBeta,markFriendsBetaConsent,
  isFriendsBeta,friendsBetaReport,testerSegmentInfo,currentTesterSegment,
  isTargetStudentTester,friendsFeedbackSummary
} from "./lib/friendsBeta";
import {addSubjectXp,migrateSubjectXp,missionEffortXp} from "./lib/subjectXp";
import {
  emptyEngagement,recordStudyActivity,engagementSummary,migrateEngagement,
  subjectMissionCompletedToday,todayMissionRecord
} from "./lib/engagement";
import {
  emptyDailyMission,ensureDailyMissionAssignment,missionPlanForToday,
  markDailyMissionPromptShown,dismissDailyMissionPrompt,markDailyMissionStarted,
  dailyMissionPromptDecision,migrateDailyMission
} from "./lib/dailyMission";
import {
  emptyCompetition,recordCompetitiveActivity,effortXp,competitionSummary,latestCompetitiveActivity,demoLeaderboard,
  leaderboardAroundUser,leagueProjection,updateCompetitionProfile,scopeAvailability,
  PORTUGAL_REGIONS,DIVISIONS,PROMOTION_COUNT,DEMOTION_COUNT,
  SCHOOL_MIN_PARTICIPANTS,DISTRICT_MIN_PARTICIPANTS,migrateCompetition
} from "./lib/competition";
import {
  responseType,isConstructedResponse,isResponseAnswered,completionFilledCount,
  expectedResponseLabel,studentResponseLabel,examScoreLabel,stepFeedback
} from "./lib/constructedResponseView";
import {captureMathematicsValidationCase} from "./lib/graderValidationCapture";
import {apiUrl,cloudAuthAvailable} from "./lib/appShell";


let constructedResponseGraderPromise=null;
function loadConstructedResponseGrader(){
  if(!constructedResponseGraderPromise)constructedResponseGraderPromise=import("./lib/constructedResponse");
  return constructedResponseGraderPromise;
}
function gradeMathResponse(question,answer){
  return loadConstructedResponseGrader().then(module=>module.gradeResponse(question,answer));
}
function legacyMiniExamPointSummary(questions,answers){
  return loadConstructedResponseGrader().then(module=>module.miniExamPointSummary(questions,answers));
}

let mathEngineModule=null;
let mathEnginePromise=null;
function loadMathEngine(){
  if(mathEngineModule)return Promise.resolve(mathEngineModule);
  // Se o descarregamento falhar (rede, versão nova do site), a próxima tentativa volta a pedir.
  if(!mathEnginePromise)mathEnginePromise=import("./lib/engine").then(module=>{
    mathEngineModule=module;
    return module;
  },error=>{mathEnginePromise=null;throw error});
  return mathEnginePromise;
}
function mathEngineFn(name){
  return (...args)=>{
    if(!mathEngineModule)throw new Error(`Motor matemático ainda não carregado: ${name}`);
    return mathEngineModule[name](...args);
  };
}
let diagnosticRecoveryModule=null;
let diagnosticRecoveryPromise=null;
function loadDiagnosticRecovery(){
  if(diagnosticRecoveryModule)return Promise.resolve(diagnosticRecoveryModule);
  if(!diagnosticRecoveryPromise)diagnosticRecoveryPromise=loadMathEngine()
    .then(()=>import("./lib/diagnosticRecovery"))
    .then(module=>{
      diagnosticRecoveryModule=module;
      return module;
    },error=>{diagnosticRecoveryPromise=null;throw error});
  return diagnosticRecoveryPromise;
}
function diagnosticRecoveryFn(name){
  return (...args)=>{
    if(!diagnosticRecoveryModule)throw new Error(`Recovery do diagnóstico ainda não carregado: ${name}`);
    return diagnosticRecoveryModule[name](...args);
  };
}
const createDiagnosticDraft=diagnosticRecoveryFn("createDiagnosticDraft");
const recoverDiagnosticTransaction=diagnosticRecoveryFn("recoverDiagnosticTransaction");
const transactDiagnosticAnswer=diagnosticRecoveryFn("transactDiagnosticAnswer");
const emptyScores=()=>TAXONOMY.reduce((acc,t)=>{acc[t.id]={domain:null,conf:0,evidence:[]};return acc;},{});
const theme=id=>TAXONOMY.find(t=>t.id===id);
const byYear=year=>TAXONOMY.filter(t=>t.year===year);
const getQuestions=mathEngineFn("getQuestions");
const diagnosticAnchor=mathEngineFn("diagnosticAnchor");
const certaintyLabel=mathEngineFn("certaintyLabel");
const certaintyHelp=mathEngineFn("certaintyHelp");
const applyEvidence=mathEngineFn("applyEvidence");
const measuredThemes=mathEngineFn("measuredThemes");
const prepIndex=mathEngineFn("prepIndex");
const selectMissionTheme=mathEngineFn("selectMissionTheme");
const selectMissionQuestion=mathEngineFn("selectMissionQuestion");
const selectPrereqQuestion=mathEngineFn("selectPrereqQuestion");
const shouldEndMission=mathEngineFn("shouldEndMission");
const missionStopDecision=mathEngineFn("missionStopDecision");
const trainingQuestions=mathEngineFn("trainingQuestions");
const missionPracticeQuestion=mathEngineFn("missionPracticeQuestion");
const startingDifficulty=mathEngineFn("startingDifficulty");
const missionContentExhaustedDecision=mathEngineFn("missionContentExhaustedDecision");
const canStartMissionDetour=mathEngineFn("canStartMissionDetour");
const estimateMissionSeconds=mathEngineFn("estimateMissionSeconds");
const dailyMissionPlan=mathEngineFn("dailyMissionPlan");
const missionCandidateQueue=mathEngineFn("missionCandidateQueue");
const markTrainingSignalConfirmed=mathEngineFn("markTrainingSignalConfirmed");
const selectQuestionForPlan=mathEngineFn("selectQuestionForPlan");
const buildMiniExam=mathEngineFn("buildMiniExam");
const applyMiniExam=mathEngineFn("applyMiniExam");
const hasTrainingContent=mathEngineFn("hasTrainingContent");
const hasGenerator=mathEngineFn("hasGenerator");
const eligibleQuestions=mathEngineFn("eligibleQuestions");
const eligibleCount=mathEngineFn("eligibleCount");
const rankedStudyPriorities=mathEngineFn("rankedStudyPriorities");
const focusScore=mathEngineFn("focusScore");
const focusRows=mathEngineFn("focusRows");
const competenceMap=mathEngineFn("competenceMap");
const selectCausalProbe=mathEngineFn("selectCausalProbe");
const causalVerdict=mathEngineFn("causalVerdict");
const recordLearningHypothesis=mathEngineFn("recordLearningHypothesis");
const activeLearningHypotheses=mathEngineFn("activeLearningHypotheses");
const allLearningHypotheses=mathEngineFn("allLearningHypotheses");
const refreshLearningHypotheses=mathEngineFn("refreshLearningHypotheses");
const recalibrateAllScores=mathEngineFn("recalibrateAllScores");
const migratePedagogicalIds=mathEngineFn("migratePedagogicalIds");
const scopedThemeScore=mathEngineFn("scopedThemeScore");
const questionById=mathEngineFn("questionById");

function subjectDiagnosticDone(state,subjectId){
  if(subjectId==="math-a")return !!state.diagnosticDone;
  return !!subjectProgressFor(state,subjectId).diagnosticDone;
}
function hasPendingSelectedDiagnostics(state){
  const selected=uniqueSubjectIds(state.selectedSubjectIds||[]).filter(id=>AVAILABLE_SUBJECT_IDS.includes(id));
  return selected.length>1&&selected.some(id=>!subjectDiagnosticDone(state,id));
}

const DEFAULT_SUBJECT_ID="math-a";

function subjectById(id){
  return SECONDARY_EXAM_SUBJECTS.find(subject=>subject.id===id)||SECONDARY_EXAM_SUBJECTS.find(subject=>subject.id===DEFAULT_SUBJECT_ID);
}

function normalizeSubjectWorkspace(state){
  return migrateSubjectProgress(normalizeSubjectWorkspaceState(state,AVAILABLE_SUBJECT_IDS,DEFAULT_SUBJECT_ID));
}

function activeSubjectDiagnosticDone(state){
  if(["portuguese","physics-chemistry-a"].includes(state.activeSubjectId))return subjectProgressFor(state,state.activeSubjectId).diagnosticDone;
  return !!state.diagnosticDone;
}

const initial={
  goal:17,
  xp:0,
  // Sem xpBySubject aqui: o estado guardado junta-se a este, e um objeto vazio por
  // defeito esconderia um estado antigo da migração (ver migrateSubjectXp).
  streak:0,
  engagement:emptyEngagement(),
  engagementModelVersion:1,
  competition:emptyCompetition(),
  competitionModelVersion:1,
  dailyMission:emptyDailyMission(),
  dailyMissionModelVersion:1,
  scores:emptyScores(),
  diagnosticDone:false,
  diagnosticAnswers:0,
  lastMission:null,
  missionHistory:[],
  freeTrainingSignals:[],
  examHistory:[],
  lastExam:null,
  contentReports:[],
  editorialOverrides:{},
  reviewBatches:[],
  reviewImports:[],
  betaParticipant:{code:null,cohort:"Piloto Matemática A"},
  betaEvents:[],
  betaSessions:[],
  betaFeedback:[],
  productAnalytics:{version:1,firstSeenAt:null,firstSeenDay:null,lastSeenAt:null,activeDays:[],appOpenCount:0,milestones:{},events:[]},
  productAnalyticsVersion:1,
  betaMode:"internal",
  betaTesterMeta:null,
  syncMeta:{lastAttemptAt:null,lastSuccessAt:null,lastStatus:"local_only"},
  identity:demoIdentity("student"),
  cloudMeta:{lastLoadedAt:null,lastSavedAt:null,lastRemoteUpdatedAt:null},
  cloudSync:{version:1,deviceId:null,baseRevision:0,baseFingerprint:null,lastRemoteRevision:null,lastRemoteDeviceId:null,lastSyncedAt:null,lastConflictAt:null,lastConflict:null,pendingCount:0},
  cloudSyncModelVersion:1,
  learningHypotheses:[],
  pedagogicalIdVersion:1,
  pedagogicalMemoryVersion:2,
  selectedSubjectIds:[],
  activeSubjectId:null,
  subjectProgress:{},
  subjectProgressModelVersion:1,
  firstUseTourCompleted:false,
  parentInvites:[],
  profile:{schoolYear:"12.º",recentGrade:"",syllabus:"most",examTiming:"thisYear",optionalTopics:[],taughtSubtopicIds:[]}
};

export default function App(){
  // Teclado aberto num campo de escrita: a barra de ação deixa de flutuar.
  useKeyboardAwareness();
  const [s,setS]=useState(initial);
  const [screen,setScreen]=useState("welcome");
  const stateRefForFunnel=useRef(null);
  const [trainingCfg,setTrainingCfg]=useState(null);
  const [examSession,setExamSession]=useState(null);
  const [recoveredSession,setRecoveredSession]=useState(null);
  const [hydrated,setHydrated]=useState(false);
  const [mathEngineReady,setMathEngineReady]=useState(()=>!!mathEngineModule);
  const [diagnosticRecoveryReady,setDiagnosticRecoveryReady]=useState(()=>!!diagnosticRecoveryModule);
  const [cloudHint,setCloudHint]=useState(false);
  const [accountGate,setAccountGate]=useState(REQUIRE_ACCOUNT?"checking":"open");

  useEffect(()=>{
    if(!hydrated||!REQUIRE_ACCOUNT||typeof window==="undefined")return;
    let live=true;
    const check=async()=>{
      // Rede lenta ou ausente: ao fim de ACCOUNT_GATE_TIMEOUT_MS abre-se a app e o
      // estudo fica local (nunca prender o aluno em «A verificar sessão…»).
      let timer=null;
      const timeout=new Promise(resolve=>{timer=setTimeout(()=>resolve("timeout"),ACCOUNT_GATE_TIMEOUT_MS)});
      try{
        const response=await Promise.race([fetch(apiUrl("/api/auth/session"),{credentials:"include",cache:"no-store"}),timeout]);
        if(!live)return;
        if(response==="timeout"){setAccountGate(gate=>gate==="checking"?"open":gate);return}
        // Falha do serviço de autenticação: não bloquear o estudo (fica local).
        setAccountGate(response.status===401?"required":"open");
      }catch{if(live)setAccountGate("open")}
      finally{clearTimeout(timer)}
    };
    check();
    window.addEventListener(AUTH_CHANGED_EVENT,check);
    return ()=>{live=false;window.removeEventListener(AUTH_CHANGED_EVENT,check)};
  },[hydrated]);

  // A sincronização automática só é carregada depois de ter havido sessão
  // iniciada neste dispositivo; visitantes anónimos não fazem pedidos extra.
  useEffect(()=>{
    if(!hydrated||typeof window==="undefined")return;
    const update=()=>setCloudHint(cloudSessionHinted());
    update();
    window.addEventListener(AUTH_CHANGED_EVENT,update);
    return ()=>window.removeEventListener(AUTH_CHANGED_EVENT,update);
  },[hydrated]);

  // As quatro expressões do topo (Aprender, Treinar, Ranking, Progresso) ficam
  // descarregadas e descodificadas antes da primeira troca de separador: sem isto,
  // a imagem aparece um instante depois do texto e parece movimento.
  useEffect(()=>{
    if(!hydrated||typeof window==="undefined")return;
    const warm=()=>{for(const pose of ["welcome","books","celebrate","progress"]){const img=new window.Image();img.decoding="async";img.src=`/mascot/apronso-${pose}.webp`;img.decode?.().catch(()=>{})}};
    const idle=window.requestIdleCallback?window.requestIdleCallback(warm,{timeout:1500}):window.setTimeout(warm,300);
    return ()=>{window.cancelIdleCallback&&window.requestIdleCallback?window.cancelIdleCallback(idle):window.clearTimeout(idle)};
  },[hydrated]);

  // Matemática A escolhida (ou já ativa): o motor descarrega-se em segundo plano enquanto o aluno
  // ainda está no onboarding ou na Home, para não aparecer «A preparar Matemática A…» ao abrir o
  // diagnóstico ou a Missão (visto no emulador, 2026-12-15). Quem só estuda Português ou FQ A
  // continua sem o descarregar.
  const warmMathEngine=hydrated&&s.activeSubjectId==="math-a";
  const warmDiagnosticRecovery=warmMathEngine&&!s.diagnosticDone;
  useEffect(()=>{
    if(!warmMathEngine||typeof window==="undefined")return;
    if(mathEngineModule&&(!warmDiagnosticRecovery||diagnosticRecoveryModule))return;
    const warm=()=>{(warmDiagnosticRecovery?loadDiagnosticRecovery():loadMathEngine()).catch(()=>{})};
    const idle=window.requestIdleCallback?window.requestIdleCallback(warm,{timeout:2000}):window.setTimeout(warm,400);
    return ()=>{window.cancelIdleCallback&&window.requestIdleCallback?window.cancelIdleCallback(idle):window.clearTimeout(idle)};
  },[warmMathEngine,warmDiagnosticRecovery]);

  useEffect(()=>{
    if(typeof window==="undefined"||!("scrollRestoration" in window.history))return;
    const previous=window.history.scrollRestoration;
    window.history.scrollRestoration="manual";
    window.scrollTo({top:0,left:0,behavior:"auto"});
    return ()=>{window.history.scrollRestoration=previous};
  },[]);

  useEffect(()=>{
    let live=true;
    (async()=>{
    const requested=typeof window!=="undefined"&&friendsBetaRequested(window.location.search);
    const storageKey=requested?FRIENDS_STORAGE_KEY:undefined;
    // «Não é meu» deixou de existir (2026-11-22): arquivos anónimos antigos saem.
    discardAnonymousArchive();
    const loaded=loadLocalStateStatus(initial,emptyScores,storageKey);
    if(loaded.error){setScreen("storageRecoveryError");return}
    const x=loaded.state;
    const draftPreviews=x?loadAllSessionDrafts(x.betaMode||"internal").drafts:[];
    const needsMathAtHydration=!!x&&(
      x.activeSubjectId==="math-a"||
      x.pedagogicalIdVersion!==1||
      draftPreviews.some(row=>["diagnostic","training","mini_exam"].includes(row?.kind))
    );
    if(needsMathAtHydration){
      await loadMathEngine();
      if(!live)return;
      setMathEngineReady(true);
    }
    const migratedX=x&&mathEngineModule
      ?migratePedagogicalIds({...x,scores:recalibrateAllScores(x.scores)})
      :x;
    const base=migratedX
      ?migrateSubjectXp(migrateProductAnalytics(migrateCloudSync(migrateDailyMission(migrateCompetition(migrateEngagement(migratedX))))))
      :migrateProductAnalytics(migrateCloudSync(initial));
    const subjectReady=normalizeSubjectWorkspace(base);
    const betaState=requested?activateFriendsBeta(subjectReady):subjectReady;
    const next=recordAppOpen(betaState,{source:"initial_load"});
    const draftStatus=loadSessionDraftStatus(next.betaMode||"internal");
    const examDraftStatus=loadSessionDraftStatus(next.betaMode||"internal","exam");
    if(draftStatus.error||examDraftStatus.error){setScreen("storageRecoveryError");return}
    const draft=draftStatus.draft;
    const examDraft=examDraftStatus.draft;
    let recoveredState=next;
    let validDraft=draft;
    let recoveryError=null;
    let recoveredCompletion=false;
    const openDiagnostic=(next.betaSessions||[]).some(x=>x.kind==="diagnostic"&&!x.finishedAt);
    const legacyDiagnostic=openDiagnostic&&(!draft||(draft.kind==="diagnostic"&&![2,3,4].includes(draft.version)));
    if(legacyDiagnostic||draft?.kind==="diagnostic"){
      await loadDiagnosticRecovery();
      if(!live)return;
      setMathEngineReady(true);
      setDiagnosticRecoveryReady(true);
    }
    if(!next.diagnosticDone&&legacyDiagnostic){
      // A legacy attempt needs explicit recovery; never erase its draft automatically.
      recoveryError="legacy_diagnostic_requires_recovery";
      validDraft=null;
    }else if(draft?.kind==="diagnostic"){
      const recovery=recoverDiagnosticTransaction({
        state:next,draft,saveState:saveLocalState,saveDraft:saveSessionDraft,
        clearDraft:()=>clearSessionDraft(next.betaMode||"internal"),
        startState:ensureDiagnosticStarted,completeState:finalizeDiagnosticState
      });
      if(recovery.ok){recoveredState=recovery.state;validDraft=recovery.draft;recoveredCompletion=!!recovery.completed&&!next.diagnosticDone}
      else if(String(recovery.reason).includes("write_failed")||String(recovery.reason).includes("advance_failed")){
        recoveredState=recovery.state;validDraft=recovery.draft;
      }else{
        validDraft=null;
        recoveryError=recovery.reason;
        console.warn(`Draft de diagnóstico ignorado: ${recovery.reason}`);
      }
    }

    setS(recoveredState);

    if(draft?.kind==="training" && draft.cfg)setTrainingCfg(draft.cfg);
    if(examDraft?.session)setExamSession(examDraft.session);

    // Pode haver uma sessão de estudo e um Mini-exame a meio. Recarregar a página
    // volta à que estava aberta (a gravada mais recentemente).
    const studyRecoverable=validDraft&&(validDraft.kind==="diagnostic"?!recoveredState.diagnosticDone:recoveredState.diagnosticDone)?validDraft:null;
    const examRecoverable=examDraft&&recoveredState.diagnosticDone?examDraft:null;
    const recoverDraft=[studyRecoverable,examRecoverable].filter(Boolean).sort((a,b)=>(b.savedAt||0)-(a.savedAt||0))[0]||null;
    const recovered=draftScreen(recoverDraft);
    const canRecover=!!recovered;
    const activeSubjectId=recoveredState.activeSubjectId;
    const pausedDiagnostic=["portuguese","physics-chemistry-a"].includes(activeSubjectId)
      &&subjectProgressFor(recoveredState,activeSubjectId).lastPosition?.kind==="diagnostic";
    const preview=typeof window!=="undefined"?new URLSearchParams(window.location.search).get("preview"):null;
    if(preview==="subjects"){
      setScreen("subjectOnboard");
    }else if(preview==="portuguese"){
      recoveredState=normalizeSubjectWorkspace({...recoveredState,selectedSubjectIds:[...(recoveredState.selectedSubjectIds||[]),"portuguese"],activeSubjectId:"portuguese"});
      setS(recoveredState);
      setScreen("home");
    }else if(recoveryError){
      setScreen("diagRecoveryError");
    }else if(recoveredCompletion){
      setScreen("diagResult");

    }else if(canRecover){
      setRecoveredSession(recoverDraft);
      // Reabrir a app: menu com "Continuar". Recarregar a página a meio: a pergunta.
      // Só com Matemática A ativa: estes rascunhos são dela. Com Português ou FQ A ativo,
      // recarregar mantém a disciplina onde o aluno estava; a sessão de Matemática A fica em pausa.
      setScreen(!wasInSessionThisTab()?"home"
        :pausedDiagnostic?"resumeSubjectDiagnostic"
        :!activeSubjectId||activeSubjectId==="math-a"?recovered:"home");
    }else{
      const subjectPaused=!!activeSubjectId&&(
        !!subjectProgressFor(recoveredState,activeSubjectId).lastPosition||
        (activeSubjectId==="portuguese"&&!!recoveredState.subjectSettings?.portuguese?.miniExamDraft)
      );
      const activeSubjectConfigured=!!activeSubjectId
        &&(recoveredState.selectedSubjectIds||[]).includes(activeSubjectId)
        &&(recoveredState.subjectSettings?.[activeSubjectId]?.profileConfigured===true||recoveredState.onboardingSharedProfileDone===true);
      if(pausedDiagnostic&&wasInSessionThisTab())setScreen("resumeSubjectDiagnostic");
      else if(activeSubjectDiagnosticDone(recoveredState)||subjectPaused)setScreen("home");
      else{
        let fromLanding=false,openAccount=false,openHome=false;
        // Entrou numa conta com progresso e o dispositivo foi limpo: abrir no menu
        // enquanto o progresso da conta chega (e não no início do onboarding).
        try{openHome=window.sessionStorage.getItem(OPEN_HOME_AFTER_SIGNIN_KEY)==="1";window.sessionStorage.removeItem(OPEN_HOME_AFTER_SIGNIN_KEY)}catch{}
        try{fromLanding=window.sessionStorage.getItem("a25-onboarding-entry")==="1"}catch{}
        // "Já tens conta? Entrar" no ecrã inicial: ir direto à conta, sem onboarding.
        try{openAccount=window.sessionStorage.getItem("approva-open-account")==="1";window.sessionStorage.removeItem("approva-open-account")}catch{}
        // A meio da configuração (ano, nota, matéria dada…): voltar ao mesmo passo.
        const onboardingScreen=onboardingResumeScreen(recoveredState);
        setScreen(openHome?"home":openAccount?"account":onboardingScreen||(activeSubjectConfigured?"home":(fromLanding?"subjectOnboard":"welcome")));
      }
    }
    setHydrated(true);
    })();
    return ()=>{live=false};
  },[]);

  useEffect(()=>{
    if(hydrated)saveLocalState(s);
  },[s,hydrated]);

  // Funil anónimo: só quando um novo passo é atingido (e nunca na beta privada).
  stateRefForFunnel.current=s;
  // Nunca durante uma avaliação: sem tráfego extra enquanto o aluno responde.
  const funnelQuiet=["diag","diagRun","mission","trainingSetup","trainingRun","miniExamIntro","miniExamRun","miniExamReview","mathFullExam","mathFullExam2","portugueseMiniExam","physicsChemistryMini1","physicsChemistryMini2","physicsChemistryExam","physicsChemistryExam2"].includes(screen);
  const funnelKey=hydrated&&!isFriendsBeta(s)&&!funnelQuiet?funnelStepsReached(s).join(","):"";
  useEffect(()=>{
    if(!funnelKey)return;
    const id=setTimeout(()=>{flushFunnel(stateRefForFunnel.current).catch(()=>{})},1500);
    return ()=>clearTimeout(id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[funnelKey]);

  useEffect(()=>{
    if(!hydrated||!screenNeedsMathEngine(screen,s.activeSubjectId)){
      if(mathEngineModule&&!mathEngineReady)setMathEngineReady(true);
      return;
    }
    const needsRecovery=["diag","diagRun","diagResult"].includes(screen);
    if(mathEngineModule&&(!needsRecovery||diagnosticRecoveryModule)){
      if(!mathEngineReady)setMathEngineReady(true);
      if(needsRecovery&&!diagnosticRecoveryReady)setDiagnosticRecoveryReady(true);
      return;
    }
    let live=true;
    const loader=needsRecovery?loadDiagnosticRecovery():loadMathEngine();
    loader.then(()=>{
      if(!live)return;
      setMathEngineReady(true);
      if(needsRecovery)setDiagnosticRecoveryReady(true);
    });
    return ()=>{live=false};
  },[hydrated,screen,s.activeSubjectId,mathEngineReady,diagnosticRecoveryReady]);

  useEffect(()=>{
    if(!hydrated||typeof document==="undefined")return;
    const register=()=>{
      if(document.visibilityState==="visible"){
        setS(prev=>recordAppOpen(prev,{source:"visibility"}));
      }
    };
    document.addEventListener("visibilitychange",register);
    return ()=>document.removeEventListener("visibilitychange",register);
  },[hydrated]);

  useEffect(()=>{
    if(examSession && ["miniExamIntro","miniExamRun","miniExamReview"].includes(screen)){
      saveSessionDraft({kind:"mini_exam",betaMode:s.betaMode||"internal",screen,session:examSession});
    }
  },[examSession,screen,s.betaMode]);

  useEffect(()=>{
    if(typeof window==="undefined")return;
    window.scrollTo({top:0,left:0,behavior:"auto"});
    const frame=window.requestAnimationFrame(()=>window.scrollTo({top:0,left:0,behavior:"auto"}));
    return ()=>window.cancelAnimationFrame(frame);
  },[screen]);

  useEffect(()=>{
    if(!hydrated||typeof window==="undefined")return;
    window.history.replaceState({...window.history.state,approvaScreen:screen,approvaSubjectId:s.activeSubjectId||null},"");
    const onPopState=event=>{
      const target=event.state?.approvaScreen;
      const targetSubjectId=event.state?.approvaSubjectId;
      if(typeof targetSubjectId==="string"){
        setS(prev=>(prev.selectedSubjectIds||[]).includes(targetSubjectId)?activateSubjectState(prev,targetSubjectId):prev);
      }
      if(typeof target==="string")setScreen(target);
    };
    window.addEventListener("popstate",onPopState);
    return ()=>window.removeEventListener("popstate",onPopState);
  },[hydrated]);

  const subjectDiagnosticRunning=["portuguese","physics-chemistry-a"].includes(s.activeSubjectId)
    &&s.subjectProgress?.[s.activeSubjectId]?.lastPosition?.kind==="diagnostic";
  useEffect(()=>{if(hydrated&&typeof window!=="undefined")markFocusTab(screen,subjectDiagnosticRunning)},[hydrated,screen,subjectDiagnosticRunning]);

  useEffect(()=>{
    if(!hydrated||typeof window==="undefined")return;
    if(window.history.state?.approvaScreen!==screen||window.history.state?.approvaSubjectId!==(s.activeSubjectId||null)){
      window.history.replaceState({...window.history.state,approvaScreen:screen,approvaSubjectId:s.activeSubjectId||null},"");
    }
  },[hydrated,screen,s.activeSubjectId]);

  const go=x=>{
    if(typeof window!=="undefined"&&hydrated&&window.history.state?.approvaScreen!==x){
      // approvaDepth: quantos ecrãs da app há atrás deste. Com 0, "Voltar" nunca
      // usa o histórico do browser (sairia da app); vai para o menu inicial.
      window.history.pushState({...window.history.state,approvaScreen:x,approvaSubjectId:s.activeSubjectId||null,approvaDepth:(Number(window.history.state?.approvaDepth)||0)+1},"");
    }
    setScreen(x);
  };

  const view=(()=>{
  // Fase 2 (conta obrigatória): como no Duolingo, primeiro o aluno vê valor
  // (onboarding + diagnóstico + resultado); a conta é pedida a seguir.
  const studiedOnce=!!s.diagnosticDone||Object.values(s.subjectProgress||{}).some(row=>row?.diagnosticDone||(row?.sessions||[]).length>0)||(s.missionHistory||[]).length>0;
  const gateExempt=["welcome","diagResult","account","diag","diagRun","resumeSubjectDiagnostic"].includes(screen);
  if(REQUIRE_ACCOUNT&&hydrated&&studiedOnce&&!gateExempt&&!isFriendsBeta(s)){
    if(accountGate==="checking")return <Shell><Logo/><div className="cloudLoading">A verificar sessão…</div></Shell>;
    if(accountGate==="required")return <AccountCloud s={s} setS={setS} go={go} gate/>;
  }
  // Resolve pending attempts before mounting an assessment, including popstate.
  const assessmentRoutes=["diag","diagRun","mission","trainingSetup","trainingRun","miniExamIntro","miniExamRun","miniExamReview","portugueseMiniExam","physicsChemistryMini1","physicsChemistryMini2","physicsChemistryExam","physicsChemistryExam2"];
  if(hydrated&&assessmentRoutes.includes(screen)){
    const subject=s.activeSubjectId||"math-a";
    const position=s.subjectProgress?.[subject]?.lastPosition;
    // Estudo e provas são independentes (2026-11-22): só há conflito com uma
    // tentativa do mesmo espaço. As provas só existem depois do diagnóstico.
    const mathExamScreen=["miniExamIntro","miniExamRun","miniExamReview"].includes(screen);
    const math=subject==="math-a"?loadSessionDraft(s.betaMode||"internal",mathExamScreen?"exam":"study"):null;
    const fqa=subject==="physics-chemistry-a"?pendingPhysicsChemistryAssessment():null;
    const pt=subject==="portuguese"&&s.subjectSettings?.portuguese?.miniExamDraft;
    const examRoutes=["portugueseMiniExam","physicsChemistryMini1","physicsChemistryMini2","physicsChemistryExam","physicsChemistryExam2"];
    let target=null;
    if(subject==="math-a")target=math?draftScreen(math):null;
    else if(examRoutes.includes(screen)){
      if(position?.kind==="diagnostic")target="resumeSubjectDiagnostic";
      else if(fqa?.route&&fqa.route!==screen)target=fqa.route;
    }
    const sameMathExam=math?.kind==="mini_exam"&&["miniExamIntro","miniExamRun","miniExamReview"].includes(screen);
    if(target&&target!==screen&&!sameMathExam&&!(math?.kind==="diagnostic"&&screen==="diag"))return <Shell><Logo/><PausedSessionStatus kind={subject==="math-a"?math?.kind:target==="resumeSubjectDiagnostic"?"diagnostic":["physicsChemistryExam","physicsChemistryExam2"].includes(fqa?.route)?"full_exam":"mini_exam"}/><div className="notice"><b>Tens uma avaliação em curso</b><span>Continua a tentativa guardada, com as tuas respostas.</span></div><button className="btn" onClick={()=>{
      if(math){setRecoveredSession(math);if(math.cfg)setTrainingCfg(math.cfg);if(math.session)setExamSession(math.session)}
      go(target);
    }}>Continuar</button></Shell>;
  }

  const mathSurface=screenNeedsMathEngine(screen,s.activeSubjectId);
  const diagnosticSurface=mathSurface&&["diag","diagRun","diagResult"].includes(screen);
  // Módulo já descarregado (por exemplo, durante o onboarding) conta como pronto logo no primeiro
  // desenho: o estado React só é atualizado depois e o ecrã de espera piscava.
  const engineReady=mathEngineReady||!!mathEngineModule;
  const recoveryReady=diagnosticRecoveryReady||!!diagnosticRecoveryModule;
  if(mathSurface&&(!engineReady||(diagnosticSurface&&!recoveryReady)))return <Shell><Logo/><div className="cloudLoading">{screen==="parent"?"A preparar a Área dos Pais…":"A preparar Matemática A…"}</div></Shell>;

  // Retomar a sessão de Matemática A em pausa, seja ela qual for (Missão, treino,
  // diagnóstico ou Mini-exame), sempre por um botão «Continuar sessão» explícito.
  const resumePendingMath=(lane="study")=>{
    const pending=loadSessionDraft(s.betaMode||"internal",lane);
    if(!pending)return;
    setRecoveredSession(pending);if(pending.session)setExamSession(pending.session);if(pending.cfg)setTrainingCfg(pending.cfg);
    go(draftScreen(pending));
  };
  if(screen==="welcome")return <Welcome s={s} setS={setS} go={go}/>;
  if(screen==="subjectOnboard")return <SubjectSelection s={s} setS={setS} go={go}/>;
  if(screen==="subjectManager")return <SubjectManager s={s} setS={setS} go={go}/>;
  if(screen==="resumeSubjectDiagnostic"&&s.activeSubjectId==="portuguese")return <PortugueseSubject s={s} setS={setS} go={go} view="home" autoResumeDiagnostic/>;
  if(screen==="resumeSubjectDiagnostic"&&s.activeSubjectId==="physics-chemistry-a")return <PhysicsChemistrySubject s={s} setS={setS} go={go} view="home" autoResumeDiagnostic/>;

  if(["home","train","progress","exams"].includes(screen)&&s.activeSubjectId==="portuguese")return <PortugueseSubject s={s} setS={setS} go={go} view={screen}/>;
  if(["home","train","progress","exams"].includes(screen)&&s.activeSubjectId==="physics-chemistry-a")return <PhysicsChemistrySubject s={s} setS={setS} go={go} view={screen}/>;
  if(screen==="reviewMatter"&&s.activeSubjectId==="portuguese")return <PortugueseSubject s={s} setS={setS} go={go} view="reviewMatter"/>;
  if(screen==="reviewMatter"&&s.activeSubjectId==="physics-chemistry-a")return <PhysicsChemistrySubject s={s} setS={setS} go={go} view="reviewMatter"/>;
  const mathFullExamModel=MATH_FULL_EXAM_MODELS.find(model=>model.screen===screen);
  if(mathFullExamModel)return <MathFullExam key={mathFullExamModel.id} examId={mathFullExamModel.id} s={s} setS={setS} go={go}/>;
  if(screen==="physicsChemistryExam"&&s.activeSubjectId==="physics-chemistry-a")return <PhysicsChemistryExam key="fqa-full-715" examId="fqa-full-715" s={s} setS={setS} go={go}/>;
  if(screen==="physicsChemistryExam2"&&s.activeSubjectId==="physics-chemistry-a")return <PhysicsChemistryExam key="fqa-full-715-2" examId="fqa-full-715-2" s={s} setS={setS} go={go}/>;
  if(screen==="physicsChemistryMini1"&&s.activeSubjectId==="physics-chemistry-a")return <PhysicsChemistryMiniExam modelId="fqa-mini-1" s={s} setS={setS} go={go}/>;
  if(screen==="physicsChemistryMini2"&&s.activeSubjectId==="physics-chemistry-a")return <PhysicsChemistryMiniExam modelId="fqa-mini-2" s={s} setS={setS} go={go}/>;
  if(screen==="reviewMatter")return <MathReviewMatter s={s} go={go}/>;
  if(screen==="portugueseMiniExam")return <PortuguesePassageMiniExamRoute s={s} setS={setS} go={go} onExit={()=>go("exams")}/>;
  if(screen==="onboard")return <StudentProfile s={s} setS={setS} go={go} initialProfile={initial.profile}/>;
  if(screen==="profileSettings")return <StudentProfile s={s} setS={setS} go={go} editing initialProfile={initial.profile}/>;
  if(screen==="curriculumOnboard"&&s.activeSubjectId==="portuguese")return <PortugueseSubject s={s} setS={setS} go={go} view="curriculumOnboard"/>;
  if(screen==="curriculumOnboard"&&s.activeSubjectId==="physics-chemistry-a")return <PhysicsChemistrySubject s={s} setS={setS} go={go} view="curriculumOnboard"/>;
  if(screen==="curriculumSettings"&&s.activeSubjectId==="portuguese")return <PortugueseSubject s={s} setS={setS} go={go} view="curriculum"/>;
  if(screen==="curriculumSettings"&&s.activeSubjectId==="physics-chemistry-a")return <PhysicsChemistrySubject s={s} setS={setS} go={go} view="curriculum"/>;
  if(screen==="curriculumOnboard")return <TaughtCurriculum s={s} setS={setS} go={go} onboarding/>;
  if(screen==="curriculumSettings")return <TaughtCurriculum s={s} setS={setS} go={go}/>;
  if(screen==="goalOnboard")return <GoalScreen s={s} setS={setS} go={go} onboarding/>;
  if(screen==="goalSettings")return <GoalScreen s={s} setS={setS} go={go}/>;
  if(screen==="apronsoIntro")return <ApronsoIntro setS={setS} go={go}/>;
  if(screen==="diag"&&s.activeSubjectId==="portuguese")return <PortugueseSubject s={s} setS={setS} go={go} view="diagnostic"/>;
  if(screen==="diag"&&s.activeSubjectId==="physics-chemistry-a")return <PhysicsChemistrySubject s={s} setS={setS} go={go} view="diagnostic"/>;
  if(screen==="diag")return <DiagIntro s={s} setS={setS} go={go}/>;
  if(screen==="diagRecoveryError")return <Shell><Logo/><div className="notice warning"><b>Não foi possível recuperar esta sessão</b><span>O estado académico não foi alterado. O progresso guardado foi conservado para uma nova tentativa.</span></div></Shell>;
  if(screen==="storageRecoveryError")return <Shell><Logo/><div className="notice warning"><b>Não foi possível ler o progresso guardado</b><span>Nenhum dado foi substituído. Reabre a app para tentar novamente.</span></div></Shell>;
  if(screen==="diagRun")return <DiagRun s={s} setS={setS} go={go} recoveredDraft={recoveredSession?.kind==="diagnostic"?recoveredSession:null} onRecovered={()=>setRecoveredSession(null)}/>;
  if(screen==="diagResult")return <DiagResult s={s} setS={setS} go={go}/>;
  if(screen==="mission")return <Mission s={s} setS={setS} go={go} recoveredDraft={recoveredSession?.kind==="mission"?recoveredSession:null} onRecovered={()=>setRecoveredSession(null)}/>;
  if(screen==="missionResult")return <MissionResult s={s} setS={setS} go={go}/>;
  if(screen==="train")return <TrainHub s={s} go={go}/>;
  if(screen==="trainingSetup"&&s.activeSubjectId==="portuguese")return <PortugueseSubject s={s} setS={setS} go={go} view="trainingSetup"/>;
  if(screen==="trainingSetup"&&s.activeSubjectId==="physics-chemistry-a")return <PhysicsChemistrySubject s={s} setS={setS} go={go} view="trainingSetup"/>;
  if(screen==="trainingSetup")return <Train s={s} setS={setS} go={go} resumePending={()=>resumePendingMath("study")} start={cfg=>{setTrainingCfg(cfg);go("trainingRun")}}/>;
  if(screen==="trainingRun")return <TrainingRun s={s} setS={setS} go={go} cfg={trainingCfg} recoveredDraft={recoveredSession?.kind==="training"?recoveredSession:null} onRecovered={()=>setRecoveredSession(null)}/>;
  if(screen==="progress")return <Progress s={s} go={go}/>;
  if(screen==="ranking")return <Ranking s={s} setS={setS} go={go}/>;
  if(screen==="exams")return <Exams s={s} go={go} resumePending={()=>resumePendingMath("exam")} startMini={()=>{
    // Com um Mini-exame a meio, «Começar» não faz nada (o botão está bloqueado e o
    // cartão de pausa mostra «Continuar sessão»). Uma Missão ou um treino a meio não
    // bloqueiam: ficam no outro espaço e não se misturam.
    if(loadSessionDraft(s.betaMode||"internal","exam"))return;
    setRecoveredSession(null);
    const questions=buildMiniExam(s,MATH_MINI_EXAM_QUESTIONS);
    const ses=sessionStart("mini_exam",{questionCount:questions.length});
    setS(prev=>({...prev,betaSessions:[...(prev.betaSessions||[]),ses],betaEvents:[...(prev.betaEvents||[]),betaEvent("mini_exam_started",{sessionId:ses.id,questionCount:questions.length})]}));
    setExamSession({sessionId:ses.id,questions,answers:Array(questions.length).fill(null),markedForReview:[],current:0,startedAt:Date.now()});
    go("miniExamIntro");
  }}/>;
  if(screen==="miniExamIntro")return <MiniExamIntro session={examSession} go={go}/>;
  if(screen==="miniExamRun")return <MiniExamRun session={examSession} setSession={setExamSession} go={go}/>;
  if(screen==="miniExamReview")return <MiniExamReview session={examSession} setSession={setExamSession} s={s} setS={setS} go={go}/>;
  if(screen==="miniExamResult")return <MiniExamResult s={s} setS={setS} go={go}/>;
  if(screen==="miniExamCompletedReview")return <MiniExamCompletedReview s={s} setS={setS} go={go}/>;
  if(screen==="qa")return <QualityPanel s={s} setS={setS} go={go}/>;
  if(screen==="review")return <ReviewerDashboard s={s} setS={setS} go={go}/>;
  if(screen==="beta")return <BetaDashboard s={s} setS={setS} go={go}/>;
  if(screen==="identity")return <IdentityLab s={s} setS={setS} go={go}/>;
  if(screen==="account")return <AccountCloud s={s} setS={setS} go={go}/>;
  if(screen==="parent")return <Parent s={s} setS={setS} go={go} prepIndex={prepIndex} measuredThemes={measuredThemes}/>;
  if(screen==="friendsBetaInfo")return <FriendsBetaInfo s={s} go={go}/>;

  return <Home s={s} setS={setS} go={go} resumeExam={()=>resumePendingMath("exam")} reset={()=>{
    if(hasPendingAssessment(s))return;
    clearLocalState(s.betaMode==="friends_beta"?FRIENDS_STORAGE_KEY:undefined);
    clearAllLaneDrafts(s.betaMode||"internal");
    forgetDevicePreferences();
    clearCompletionRegistry();
    setRecoveredSession(null);
    setS(isFriendsBeta(s)?activateFriendsBeta(initial):initial);go("welcome");
  }}/>;
  })();

  return <>{MAINTENANCE_MESSAGE&&<div role="status" style={{position:"sticky",top:0,zIndex:9500,background:"#fff8e8",borderBottom:"1px solid #f0dfae",color:"#6b4e00",padding:"8px 14px",fontSize:13,textAlign:"center"}}>{MAINTENANCE_MESSAGE}</div>}{view}{hydrated&&cloudHint&&!isFriendsBeta(s)&&<CloudSyncLayer s={s} setS={setS} hydrated={hydrated} screen={screen} go={go}/>}{hydrated&&<DailyReminderLayer s={s} setS={setS} go={go} screen={screen}/>}</>;
}

function FriendsBetaDisclaimer({s,compact=false}){
  if(!isFriendsBeta(s))return null;
  return <div className={"friendsBetaDisclaimer "+(compact?"compact":"")}>
    <b>Teste de experiência — não é uma avaliação real do teu nível.</b>
    <span>Estamos a testar a app com conteúdo ainda em revisão pedagógica. Índice, Domínio, Certeza e notas servem para avaliar o funcionamento da experiência e podem mudar.</span>
  </div>;
}

function FriendsBetaPanel({s}){
  if(!isFriendsBeta(s))return null;
  const sum=betaSummary(s);
  const segment=testerSegmentInfo(currentTesterSegment(s));
  const fx=friendsFeedbackSummary(s);

  function downloadReport(){
    const payload=friendsBetaReport(s);
    const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"});
    const url=URL.createObjectURL(blob);
    const a=document.createElement("a");
    a.href=url;
    a.download=`teste-amigos-${s.betaParticipant?.code||"participante"}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return <div className="friendsBetaPanel">
    <div className="friendsBetaPanelHead"><div><small>BETA PRIVADA · EXPERIÊNCIA</small><b>Código {s.betaParticipant?.code||"—"}</b></div><span>{sum.sessions} sessões</span></div>
    <div className="testerSegmentTag"><b>{segment.short}</b><span>{segment.group==="target"?"Público-alvo":segment.group==="near_target"?"Próximo do público-alvo":segment.group==="buyer"?"Perspetiva de compra":"Observador"}</span></div>
    <p>Testa como aluno normal e diz-nos onde ficaste confuso, aborrecido ou surpreendido. Os resultados académicos desta versão são provisórios.</p>
    <div className="friendsBetaPanelMeta"><span>{sum.feedbackCount} feedbacks</span><span>{sum.reports} perguntas reportadas</span><span>{sum.completionRate}% conclusão</span></div>
    {(fx.personalization!==null||fx.returnIntent!==null)&&<div className="friendExperienceNumbers">
      <div><span>Personalização</span><b>{fx.personalization??"—"}/5</b></div>
      <div><span>{isTargetStudentTester(s)?"Vontade de voltar amanhã":"Potencial de regresso"}</span><b>{fx.returnIntent??"—"}/5</b></div>
    </div>}
    <button onClick={downloadReport}>Exportar relatório do teste</button>
    <small>No fim, envia este ficheiro a quem te deu o link. Não inclui nome nem email.</small>
  </div>;
}

function FriendsBetaInfo({s,go}){
  return <Shell><Back go={go}/><p className="eyebrow">TESTE PRIVADO</p><h1>Informação do teste</h1><FriendsBetaPanel s={s}/></Shell>;
}


// Objetivo diário de cada disciplina = a Missão dessa disciplina (decisão de 2026-12-13);
// o XP de outras atividades é XP extra. Estes cartões vivem nos fluxos de Matemática A.
function DailyEngagementCard({s}){
  const e=engagementSummary(s,Date.now(),"math-a");
  return <section className={"dailyEngagement "+e.nudge.state}>
    <div className="dailyEngagementHead">
      <div><small>RITMO DIÁRIO</small><h3>{e.nudge.title}</h3><p>{e.nudge.detail}</p></div>
      <div className="streakOrb"><b>🔥 {e.streak}</b><span>{e.streak===1?"dia":"dias"}</span></div>
    </div>
    <div className="dailyGoalLine"><div><span>Objetivo diário</span><b>{e.dailyGoalComplete?"Concluído":"Falta a Missão de hoje"}</b></div>
      <div className="dailyGoalBar"><i style={{width:(e.dailyGoalComplete?100:0)+"%"}}/></div>
      <small>A Missão de hoje completa o objetivo e dá pelo menos {e.dailyGoalXp} XP. Treino Livre, Mini-exames e Exames dão XP extra.</small>
    </div>
    <div className="weekRhythm">{e.last7.map(d=>{
      const label=new Date(`${d.key}T12:00:00`).toLocaleDateString("pt-PT",{weekday:"short"}).replace(".","");
      return <div key={d.key} className={d.goalComplete?"goal":d.active?"active":""}><span>{label}</span><b>{d.goalComplete?"✓":d.active?"•":"·"}</b></div>;
    })}</div>
    <div className="dailyStats"><span>Melhor sequência: <b>{e.longestStreak}</b></span><span>Dias ativos: <b>{e.activeDays}</b></span><span>Objetivos cumpridos: <b>{e.goalDays}</b></span></div>
  </section>;
}

function DailyCompletionNote({s}){
  const e=engagementSummary(s,Date.now(),"math-a");
  if(!e.activeToday)return null;
  return <div className={"dailyCompletionNote "+(e.dailyGoalComplete?"done":"partial")}>
    <b>{e.dailyGoalComplete?"🔥 Objetivo diário concluído":`🔥 Sequência de ${e.streak} ${e.streak===1?"dia":"dias"} protegida`}</b>
    <span>{e.dailyGoalComplete
      ?"A Missão de hoje está feita. O que fizeres a mais dá XP extra, e a sequência de hoje já está garantida."
      :"Já conta como dia de estudo, e este XP é extra. O objetivo diário de Matemática A completa-se com a Missão de hoje."}</span>
  </div>;
}


// Usada nos ecrãs de resultado de Matemática A: mostra o XP competitivo dessa disciplina.
function CompetitionXpNote({s}){
  const row=latestCompetitiveActivity(s,Date.now(),"math-a");
  if(!row)return null;
  return <div className="competitionXpNote">
    <div><small>🏆 XP COMPETITIVO · ESTA SEMANA</small><b>+{row.rankedXp} XP</b></div>
    <span>{row.reason}</span>
  </div>;
}

function SubjectSelection({s,setS,go}){
  const [selected,setSelected]=useOnboardingDraft("subjects",[],{accept:value=>Array.isArray(value)&&value.every(id=>AVAILABLE_SUBJECT_IDS.includes(id))});

  function toggleSubject(subject){
    if(!subject.available)return;
    setSelected(current=>current.includes(subject.id)
      ?current.filter(id=>id!==subject.id)
      :[...current,subject.id]);
  }

  function save(){
    if(!selected.length)return;
    const ordered=selected.filter(id=>AVAILABLE_SUBJECT_IDS.includes(id));
    clearOnboardingDraft("subjects");
    setS(prev=>recordMilestone({
      ...prev,
      selectedSubjectIds:ordered,
      activeSubjectId:ordered[0],
      onboardingSharedProfileDone:false,
      onboardingSubjectIds:ordered,
      onboardingReturnSubjectId:ordered[0],
      subjectOnboardingMode:"initial"
    },"subjects_selected",{subjectIds:ordered}));
    go("onboard");
  }
  const fields=useRequiredFields(selected.length?[]:[{key:"subjects",label:"escolher uma disciplina"}]);
  const firstAvailableId=SECONDARY_EXAM_SUBJECTS.find(subject=>subject.available)?.id;

  return <Shell><Logo/>
    <p className="eyebrow">O TEU PLANO DE ESTUDO</p>
    <h1>Que disciplinas queres preparar?<RequiredMark/></h1>
    <p className="muted">Escolhe os exames em que queres melhorar. Cada disciplina terá o seu diagnóstico, objetivo e plano de estudo.</p>
    <div data-required-field="subjects">
    <div className="subjectSelectionSummary">
      <div><span>{selected.length}</span><p><b>{selected.length===0?"Nenhuma disciplina selecionada":selected.length===1?"Disciplina selecionada":"Disciplinas selecionadas"}</b>{!!selected.length&&<small>Podes adicionar outras mais tarde.</small>}</p></div>
    </div>
    <RequiredMessage fields={fields} name="subjects">Seleciona pelo menos uma disciplina para continuares.</RequiredMessage>
    </div>
    <p className="subjectAvailabilityNote">Atualmente disponíveis: Matemática A, Português e Física e Química A.</p>
    {(()=>{
      const card=subject=>{
        const isSelected=selected.includes(subject.id);
        return <button
          type="button"
          key={subject.id}
          className={`subjectCard ${isSelected?"selected":""} ${subject.available?"available":subject.releaseStage==="foundation"?"preparing":"coming"}`}
          data-required-focus={subject.id===firstAvailableId?"subjects":undefined}
          disabled={!subject.available}
          aria-pressed={subject.available?isSelected:undefined}
          onClick={()=>toggleSubject(subject)}
        >
          <span className="subjectIcon" aria-hidden="true">{subject.icon}</span>
          <span className="subjectInfo">
            <b>{subject.shortName||subject.name}</b>
            <small>{subject.examYear} ano · Prova {examCodesLabel(subject)}</small>
          </span>
          <span className="subjectStatus">{subjectStatusLabel(subject,isSelected)}</span>
        </button>;
      };
      const available=SECONDARY_EXAM_SUBJECTS.filter(subject=>subject.available);
      const coming=SECONDARY_EXAM_SUBJECTS.filter(subject=>!subject.available);
      // Primeiro só o que se pode escolher; as disciplinas futuras ficam recolhidas.
      return <div className="subjectCatalog">
        <section className="subjectGroup subjectGroupAvailable" aria-labelledby="subject-group-available">
          <h2 id="subject-group-available">Disponíveis agora</h2>
          <div>{available.map(card)}</div>
        </section>
        {coming.length>0&&<details className="subjectComingSoon">
          <summary>Ver as disciplinas que vêm a seguir ({coming.length})</summary>
          {SUBJECT_GROUPS.map(group=>{
            const subjects=coming.filter(subject=>subject.group===group.id);
            if(!subjects.length)return null;
            return <section key={group.id} className="subjectGroup" aria-labelledby={`subject-group-${group.id}`}>
              <h2 id={`subject-group-${group.id}`}>{group.label}</h2>
              <div>{subjects.map(card)}</div>
            </section>;
          })}
        </details>}
      </div>;
    })()}

    <MissingSummary fields={fields}/>
    <button className="primary" aria-describedby={selected.length?undefined:"required-summary"} onClick={fields.guard(save)}>Continuar</button>
  </Shell>;
}


function SubjectManager({s,setS,go}){
  const selected=uniqueSubjectIds(s.selectedSubjectIds||[],AVAILABLE_SUBJECT_IDS);
  const active=subjectById(s.activeSubjectId);
  const subjectHomeScreen=id=>"home";

  function activate(subject){
    if(!subject.available)return;
    const isNew=!selected.includes(subject.id);
    setS(prev=>activateSubjectState(normalizeSubjectWorkspace({
      ...prev,
      selectedSubjectIds:[...(prev.selectedSubjectIds||[]),subject.id],
      activeSubjectId:subject.id,
      ...(isNew?{onboardingSubjectIds:[subject.id],onboardingReturnSubjectId:subject.id,subjectOnboardingMode:"add"}:{})
    }),subject.id));
    go(isNew?"onboard":subjectHomeScreen(subject.id));
  }

  return <Shell><Back go={go} to={subjectHomeScreen(active.id)}/><p className="eyebrow">AS TUAS DISCIPLINAS</p><h1>O que queres estudar?</h1>
    <p className="muted">A sequência é uma só. O XP é de cada disciplina e não se soma. Cada disciplina tem o seu diagnóstico, domínio, missões e exames.</p>
    <section className="subjectManagerSection"><h2>Disciplina atual</h2>
      <button type="button" className="subjectWorkspaceCard current" onClick={()=>go(subjectHomeScreen(active.id))}>
        <span className="subjectIcon" aria-hidden="true">{active.icon}</span><span><b>{active.name}</b><small>Continuar onde ficaste</small></span><strong>Ativa</strong>
      </button>
    </section>
    {selected.length>1&&<section className="subjectManagerSection"><h2>As tuas disciplinas</h2>{selected.filter(id=>id!==active.id).map(id=>{const subject=subjectById(id);return <button type="button" key={id} className="subjectWorkspaceCard" onClick={()=>activate(subject)}><span className="subjectIcon" aria-hidden="true">{subject.icon}</span><span><b>{subject.name}</b><small>Abrir plano de estudo</small></span><strong>Mudar</strong></button>})}</section>}
    <section className="subjectManagerSection"><h2>Adicionar disciplina</h2>
      {SECONDARY_EXAM_SUBJECTS.filter(subject=>!selected.includes(subject.id)).map(subject=><button type="button" key={subject.id} className={`subjectWorkspaceCard ${subject.available?"":"unavailable"}`} disabled={!subject.available} onClick={()=>activate(subject)}><span className="subjectIcon" aria-hidden="true">{subject.icon}</span><span><b>{subject.name}</b><small>{subject.examYear} ano · Prova {examCodesLabel(subject)}</small></span><strong>{subjectStatusLabel(subject)}</strong></button>)}
    </section>
    <div className="notice"><b>Uma estrutura comum para todas as disciplinas</b><span>Cada disciplina usa o mesmo espaço de estudo e mantém progresso próprio. O conteúdo e os motores de resposta são validados separadamente antes de ficarem disponíveis para todos os alunos.</span></div>
  </Shell>;
}

const PortugueseSubject=dynamic(()=>import("./components/PortugueseSubject"),{ssr:false});

const PRE_DIAGNOSTIC_TOUR_STEPS=[
  {mascot:"welcome",eyebrow:"PASSO 1 DE 4",title:"Conhece o Apronso",text:<>Sou o teu parceiro de estudo na <BrandName/>. Vou ajudar-te a perceber o que estudar e acompanhar-te até aos exames.</>},
  {mascot:"thinking",eyebrow:"PASSO 2 DE 4",title:"Primeiro, quero conhecer-te",text:"O diagnóstico não é uma nota. Serve para encontrar um bom ponto de partida em cada disciplina."},
  {mascot:"books",eyebrow:"PASSO 3 DE 4",title:"Missões curtas e focadas",text:"Na Home vais encontrar uma Missão diária escolhida a partir do teu percurso e da evidência que fores criando."},
  {mascot:"progress",eyebrow:"PASSO 4 DE 4",title:"Treinar, fazer exames e acompanhar a evolução",text:["Em Praticar escolhes matéria e submatéria.","Em Exames fazes Mini-exames e, quando disponível, o Exame Completo.","Em Progresso acompanhas a evolução de cada disciplina."]}
];

function ApronsoIntro({setS,go}){
  function finish(skipped=false){
    setS(prev=>recordMilestone({...prev,firstUseTourCompleted:true},"apronso_intro_completed",{skipped,steps:skipped?null:PRE_DIAGNOSTIC_TOUR_STEPS.length}));
    go("diag");
  }
  return <FirstUseTour
    steps={PRE_DIAGNOSTIC_TOUR_STEPS}
    ariaLabel="Conhece o Apronso antes do diagnóstico"
    finalLabel="Ir para o diagnóstico →"
    onComplete={()=>finish(false)}
    onSkip={()=>finish(true)}
  />;
}

function reportDiagnosticFlowIssue(stage,reason){
  if(typeof window==="undefined")return;
  const safeStage=String(stage||"flow").replace(/[^a-z0-9_-]/giu,"_").slice(0,24);
  const safeReason=String(reason||"unknown").replace(/[^a-z0-9_-]/giu,"_").slice(0,40);
  import("./lib/clientRuntimeReport").then(({reportClientError})=>{
    const error=new Error("Diagnostic flow issue");
    error.name=`Diagnostic_${safeStage}_${safeReason}`;
    reportClientError({kind:"runtime",error,source:"diagnostic"});
  }).catch(()=>{});
}

function ensureDiagnosticStarted(state,draft){
  const matching=(state.betaSessions||[]).filter(x=>x.id===draft.sessionId&&x.kind==="diagnostic");
  const otherOpen=(state.betaSessions||[]).filter(x=>x.kind==="diagnostic"&&!x.finishedAt&&x.id!==draft.sessionId);
  if(otherOpen.length||matching.length>1||matching.some(x=>x.finishedAt))return {ok:false,reason:"ambiguous_session"};
  if(matching.length===1)return {ok:true,state};
  const eventExists=(state.betaEvents||[]).some(e=>e.type==="diagnostic_started"&&e.payload?.sessionId===draft.sessionId);
  const base={...state,betaSessions:[...(state.betaSessions||[]),draft.session],
    betaEvents:eventExists?(state.betaEvents||[]):[...(state.betaEvents||[]),betaEvent("diagnostic_started",{sessionId:draft.sessionId})]};
  return {ok:true,state:recordMilestone(base,"diagnostic_started",{sessionId:draft.sessionId})};
}

function finalizeDiagnosticState(nextState,draft){
  if(nextState.diagnosticDone&&(nextState.betaSessions||[]).some(x=>x.id===draft.sessionId&&x.kind==="diagnostic"&&x.finishedAt))return {ok:true,state:nextState};
  const matching=(nextState.betaSessions||[]).map((x,index)=>({x,index})).filter(({x})=>x.id===draft.sessionId&&x.kind==="diagnostic"&&!x.finishedAt);
  const otherOpen=(nextState.betaSessions||[]).filter(x=>x.kind==="diagnostic"&&!x.finishedAt&&x.id!==draft.sessionId);
  if(matching.length!==1||otherOpen.length)return {ok:false,reason:"ambiguous_session"};
  const at=draft.completionAt||Date.now(),sessions=[...(nextState.betaSessions||[])],idx=matching[0].index;
  sessions[idx]={...sessions[idx],finishedAt:at,durationSeconds:Math.max(1,Math.round((at-sessions[idx].startedAt)/1000)),meta:{...(sessions[idx].meta||{}),answers:nextState.diagnosticAnswers}};
  const eventExists=(nextState.betaEvents||[]).some(e=>e.type==="diagnostic_finished"&&e.payload?.sessionId===draft.sessionId);
  let completed={...nextState,diagnosticDone:true,betaSessions:sessions,
    betaEvents:eventExists?(nextState.betaEvents||[]):[...(nextState.betaEvents||[]),betaEvent("diagnostic_finished",{answers:nextState.diagnosticAnswers,sessionId:draft.sessionId})]};
  completed=recordStudyActivity(completed,{kind:"diagnostic",subjectId:"math-a",xpEarned:0,sessionId:draft.sessionId,at});
  completed=recordCompetitiveActivity(completed,{kind:"diagnostic",subjectId:"math-a",sessionId:draft.sessionId,at});
  completed=refreshLearningHypotheses(completed,at);
  completed=recordMilestone(completed,"diagnostic_completed",{answers:nextState.diagnosticAnswers,sessionId:draft.sessionId},{at});
  return {ok:true,state:completed};
}

function DiagIntro({s,setS,go}){
  const [saveError,setSaveError]=useState(false);
  const difficulty=startingDifficulty(s.profile,s.goal);
  const hasIndicatedScope=academicScopeThemes(s.profile).length>0;
  const profileBlueprint=diagnosticBlueprintForProfile(s.profile);
  const blueprint=profileBlueprint.filter(themeId=>diagnosticAnchor(themeId,difficulty,s));
  const gated=blueprint.length===0;
  const pendingDiagnostic=loadSessionDraft(s.betaMode||"internal")?.kind==="diagnostic";
  return <Shell><Logo/><p className="eyebrow">DIAGNÓSTICO INICIAL · MATEMÁTICA A · PROVA 635</p>
    <div className="diagApronsoHero"><div><h1>Diagnóstico de Matemática A</h1><div className="diagPurposeHero"><small>PARA ENCONTRAR O MELHOR PONTO DE PARTIDA</small><strong>Não é uma avaliação. A app usa apenas matéria do teu percurso e aprofunda só quando precisa de perceber melhor uma dificuldade.</strong></div></div><Apronso pose="thinking" alt="Apronso a pensar"/></div>
    <div className="diagIntroGrid">
      <div><span>⏱</span><b>~10–20 min</b><small>Pode terminar mais cedo se já houver evidência suficiente.</small></div>
      <div><span>🎯</span><b>Só o necessário</b><small>As perguntas adaptam-se ao que vais respondendo.</small></div>
      <div><span>🧠</span><b>Sem nota final</b><small>O perfil continua a ser afinado nas Missões seguintes.</small></div>
    </div>
    {saveError&&<div className="notice warning"><b>Não foi possível guardar o progresso</b><span>Tenta novamente antes de começar.</span></div>}
    {gated&&<div className="notice warning"><b>{profileBlueprint.length?"Ainda não há perguntas suficientes para este diagnóstico":hasIndicatedScope?"As submatérias indicadas ainda não entram no diagnóstico":"Primeiro indica a matéria que já deste"}</b><span>{profileBlueprint.length
      ?"Para não te avaliar com perguntas que ainda não passaram pela nossa revisão, este diagnóstico fica temporariamente indisponível com a matéria selecionada. Podes atualizar a matéria dada e tentar novamente."
      :hasIndicatedScope
        ?"A tua seleção ficou guardada. O diagnóstico inicial atual ainda não tem perguntas adequadas para essas submatérias; não precisas de voltar a indicá-las. Podes acrescentar outra matéria já lecionada para começares."
        :"Não vamos avaliar matéria que a tua escola ainda não ensinou. Assinala pelo menos uma submatéria do teu ano para começares."}</span></div>}
    {gated&&!profileBlueprint.length&&<button className="secondary" onClick={()=>go("curriculumSettings")}>{hasIndicatedScope?"Adicionar outra matéria dada":"Indicar matéria dada"}</button>}
    {pendingDiagnostic&&<PausedSessionStatus kind="diagnostic"/>}
    <button className="primary" disabled={gated&&!pendingDiagnostic} onClick={()=>{
      const existing=loadSessionDraft(s.betaMode||"internal");
      if(existing?.kind==="diagnostic"){go("diagRun");return}
      const startState=reconcileDiagnosticRuntimeSessions(s);
      if(startState!==s)setS(startState);
      const ses=sessionStart("diagnostic",{goal:startState?.goal||null});
      const current=diagnosticAnchor(blueprint[0],difficulty,startState);
      if(!current){reportDiagnosticFlowIssue("start","anchor_unavailable");setSaveError(true);return}
      const draft=createDiagnosticDraft({session:ses,item:current,betaMode:startState.betaMode||"internal",difficulty,blueprint});
      if(!saveSessionDraft(draft)){reportDiagnosticFlowIssue("start","draft_write_failed");setSaveError(true);return}
      const started=ensureDiagnosticStarted(startState,draft);
      if(!started.ok){
        reportDiagnosticFlowIssue("start",started.reason||"ensure_failed");
        setSaveError(true);
        return;
      }
      if(!saveLocalState(started.state)){reportDiagnosticFlowIssue("start","state_write_failed");setSaveError(true);return}
      setSaveError(false);
      setS(started.state);
      go("diagRun");
    }}>{pendingDiagnostic?"Continuar diagnóstico":"Começar diagnóstico"}</button>
  </Shell>
}


function DiagRun({s,setS,go,recoveredDraft=null,onRecovered=()=>{}}){
  const [draft,setDraft]=useState(()=>recoveredDraft||loadSessionDraft(s.betaMode||"internal"));
  const [saveError,setSaveError]=useState(false);
  const [ready,setReady]=useState(false);
  function retryRecovery(){
    const recoveryState=reconcileDiagnosticRuntimeSessions(s,draft?.sessionId||null);
    const result=recoverDiagnosticTransaction({state:recoveryState,draft,saveState:saveLocalState,saveDraft:saveSessionDraft,
      clearDraft:()=>clearSessionDraft(s.betaMode||"internal"),startState:ensureDiagnosticStarted,completeState:finalizeDiagnosticState});
    if(!result.ok){
      reportDiagnosticFlowIssue("recovery",result.reason||"unknown");
      if(recoveryState!==s)setS(recoveryState);
      setReady(false);setSaveError(true);setDraft(result.draft);return;
    }
    setReady(true);setSaveError(false);setS(result.state);setDraft(result.draft);
    if(result.completed)go("diagResult");
  }
  // Antes do primeiro desenho (useLayoutEffect): a verificação é imediata e o aluno não deve
  // ver o aviso de recuperação a piscar em cada diagnóstico (visto no emulador, 2026-12-15).
  useLayoutEffect(()=>{onRecovered();retryRecovery()},[]);
  const current=draft.current,sel=draft.sel,fb=draft.fb,difficulty=draft.difficulty;
  const anchorResults=draft.anchorResults,probeCount=draft.probeCount;
  useRevealFeedback(!!fb);

  const anchorsDone=anchorResults.length;
  const blueprintLength=Math.max(1,draft.blueprint?.length||DIAGNOSTIC_BLUEPRINT.length);
  const estimate=Math.min(94,Math.round(((anchorsDone+Math.min(probeCount,1)*.5)/blueprintLength)*100));

  function answer(n){
    if(!ready||fb||draft.pendingResponse)return;
    const selected={...draft,sel:n,fb:null};
    if(!saveSessionDraft(selected)){setSaveError(true);return}
    setSaveError(false);setDraft(selected);
  }

  function submitAnswer(){
    if(!ready||sel===null||fb||draft.pendingResponse)return;
    const submitted={...draft,fb:{correct:sel===current.a}};
    if(!saveSessionDraft(submitted)){setSaveError(true);return}
    setSaveError(false);setDraft(submitted);
  }

  function finish(nextState,nextDraft){
    const final=finalizeDiagnosticState(nextState,nextDraft);
    if(!final.ok||!saveLocalState(final.state)){setSaveError(true);setDraft(nextDraft);return}
    clearSessionDraft(s.betaMode||"internal");setS(final.state);go("diagResult");
  }

  function next(){
    if(draft.pendingResponse||draft.phase==="completion_pending"){retryRecovery();return}
    if(!fb)return;
    const result=transactDiagnosticAnswer({state:s,draft,sel,saveDraft:saveSessionDraft,saveState:saveLocalState});
    if(!result.ok){setReady(false);setSaveError(true);setDraft(result.draft);return}
    setSaveError(false);setS(result.state);setDraft(result.draft);
    if(result.completed)finish(result.state,result.draft);
  }

  if(draft.phase==="completion_pending")return <Shell><div className="topline"><Logo/><span>Diagnóstico em progresso</span></div>
    <div className="notice"><b>A concluir com segurança</b><span>O teu progresso está guardado.</span></div>
    {saveError&&<div className="notice warning"><b>Não foi possível concluir agora</b><span>Tenta novamente sem fechar esta página.</span></div>}
    <button className="primary" onClick={retryRecovery}>Tentar novamente</button></Shell>;

  // O aviso e «Tentar novamente» só aparecem quando a verificação falhou de facto.
  if(!ready&&!saveError)return <Shell><div className="topline" aria-busy="true"><Logo/><span>Diagnóstico em progresso</span></div></Shell>;
  if(!ready)return <Shell><div className="topline"><Logo/><span>Diagnóstico em progresso</span></div>
    <div className="notice warning"><b>Estamos a confirmar o teu progresso</b><span>Nenhuma resposta será repetida enquanto a sessão não estiver segura.</span></div>
    <button className="primary" onClick={retryRecovery}>Tentar novamente</button></Shell>;

  return <Shell>
    <StudySessionHeader progress={Math.max(8,estimate)} label={`${Math.min(blueprintLength,anchorsDone+1)}/${blueprintLength}`} onExit={()=>go("home")} exitLabel="Guardar e sair"/>
    {saveError&&<div className="notice warning"><b>Estamos a conservar o teu progresso</b><span>Tenta continuar novamente. A resposta guardada não será repetida.</span></div>}
    <p className="questionContext">{theme(current.themeId).short}</p>
    <details className="focusDisclosure"><summary>ⓘ Sobre esta pergunta</summary>
      <div className="questionMeta"><span>{current.role==="probe"?"Pergunta de aprofundamento":"Pergunta-âncora"}</span><span>{current.cognitive} · nível {current.difficulty}</span><span>{anchorsDone?`${anchorsDone} áreas-âncora já observadas`:"A construir o primeiro mapa"}</span><span>Dificuldade atual: {difficulty===1?"base":difficulty===2?"intermédia":"elevada"}</span></div>
      {current.role==="probe"&&<div className="branchNote"><span>A resposta anterior deixou dúvidas. Esta pergunta mais simples ajuda a distinguir uma lacuna de base de um erro pontual.</span></div>}
    </details>
    <h2>{current.q}</h2>
    <QuestionOptions q={current} sel={sel} fb={fb} answer={answer}/>
    {fb&&<div data-feedback-start className={"feedback answerFeedback "+(fb.correct?"good":"bad")}><b>{fb.correct?"✓ Muito bem!":"Não é essa."}</b><span>{fb.correct?conciseMathExplanation(current.sol):<>A resposta correta é:<strong>{current.o[current.a]}</strong>{current.sol&&<small>{conciseMathExplanation(current.sol)}</small>}</>}</span></div>}
    <div className="questionActionBar">{!fb
      ?<button className="primary" disabled={sel===null} onClick={submitAnswer}>Responder</button>
      :<button className="primary" onClick={next}>Próxima pergunta →</button>}</div>
  </Shell>
}

function DiagResult({s,setS,go}){
  const measured=measuredThemes(s);
  const scopedTotal=academicScopeThemes(s.profile).length;
  const priority=selectMissionTheme(s);
  const index=prepIndex(s);
  const ranked=[...measured].sort((a,b)=>(s.scores[a.id].domain??100)-(s.scores[b.id].domain??100)).slice(0,4);

  return <Shell><div className="centered"><Logo/><Apronso pose="celebrate" className="resultApronso" alt="Apronso celebra o diagnóstico concluído"/>
    <p className="eyebrow">JÁ TEMOS INFORMAÇÃO SUFICIENTE</p>
    <h1>Podemos criar o teu primeiro plano.</h1>
    <div className="indexCircle"><strong>{index}</strong><span>/100</span></div>
    <p className="indexQualifier">Índice inicial parcial · {measured.length}/{scopedTotal} áreas do teu percurso com evidência</p>
    <p className="muted">Não é uma fotografia completa da Matemática A. A app vai preencher as áreas em falta e recalibrar as restantes durante as próximas Missões.</p>
  </div>

  {priority&&<div className="notice"><b>Primeira prioridade: {priority.short}</b>
    <span>A escolha combina Domínio, certeza da app, relevância para o exame e pré-requisitos. Não é simplesmente “o score mais baixo”.</span></div>}

  <div className="resultSkills">{ranked.map(t=>{
    const v=s.scores[t.id];
    return <div className="resultSkill" key={t.id}><div><b>{t.short}</b><small>Domínio estimado: {v.domain}/100</small></div>
      <div className="certainty"><span>Certeza do Apronso</span><strong>{certaintyLabel(v.conf,v.evidence.length)}</strong></div></div>
  })}</div>

  <FriendsBetaDisclaimer s={s}/>
  {isFriendsBeta(s)&&<BetaSessionFeedback s={s} setS={setS} kind="diagnostic"/>}
  <SaveProgressPrompt s={s} setS={setS} go={go} place="diagResult"/>
  <button className="primary" onClick={()=>{
    setS(prev=>recordMilestone(dismissDailyMissionPrompt(prev),"first_plan_viewed",{
      measuredThemes:measured.length,
      firstPriority:priority?.id||null
    }));
    go("home");
  }}>Ir para o menu inicial</button>
  </Shell>
}



function DailyMissionModal({s,plan,mode="new",onStart,onDismiss}){
  if(!plan||plan.type==="blocked")return null;
  const t=plan.themeId?theme(plan.themeId):null;
  const typeMeta={
    priority:{icon:"🎯",label:"Prioridade"},
    calibration:{icon:"🧭",label:"Calibração"},
    confirmation:{icon:"✅",label:"Confirmação"},
    investigation:{icon:"🔎",label:"Investigação"}
  }[plan.type]||{icon:"🎯",label:"Missão"};
  const duration="~3–5 min";
  const daily=engagementSummary(s);

  return <div className="dailyMissionOverlay" role="dialog" aria-modal="true" aria-label="Missão de Hoje">
    <section className="dailyMissionModal">
      <div className="dailyMissionContent">
      <div className="dailyMissionModalTop">
        {mode==="resume"?<PausedActivityEyebrow kind="mission"/>:<small>NOVA MISSÃO DISPONÍVEL</small>}
        <span>🔥 {daily.streak} {daily.streak===1?"dia":"dias"}</span>
      </div>
      <div className="dailyMissionHero">
        <div className="dailyMissionTitle">
          <span>{typeMeta.icon}</span>
          <div><small>A TUA MISSÃO DE HOJE · {typeMeta.label.toUpperCase()}</small>
            <h2>{mode==="resume"?"Continuamos de onde ficaste?":t?.short||"Missão de Hoje"}</h2>
            {mode==="resume"&&<div className="missionCardMeta"><PausedSessionMeta/></div>}
            {plan.focus&&<b>{plan.focus}</b>}
          </div>
        </div>
        <Apronso pose="thinking" className="dailyMissionApronso" alt="Apronso apresenta a Missão de hoje"/>
        <span className="apronsoThought" aria-hidden="true"><i/><i/><i/></span>
      </div>

      <p className="dailyMissionReason">{mode==="resume"
        ?"O teu progresso ficou guardado. Não começamos outra Missão: continuas exatamente a Missão de hoje."
        :plan.reason}</p>

      <p className="dailyMissionScope"><b>Matéria desta Missão:</b> apenas submatérias já lecionadas no teu ano, incluindo automaticamente a matéria dos anos anteriores.</p>

      {plan.reasons?.length>0&&mode!=="resume"&&<div className="dailyMissionWhy">
        <small>PORQUE ESTA MISSÃO?</small>
        {plan.reasons.slice(0,2).map((r,i)=><div key={`${r.kind||"reason"}-${i}`}><span>✓</span><p><b>{r.title}</b><small>{r.detail}</small></p></div>)}
      </div>}

      <div className="dailyMissionRewards">
        <div><span>⏱</span><b>{duration}</b><small>duração estimada</small></div>
        <div><span>🏆</span><b>+50 XP</b><small>competitivo</small></div>
        <div><span>🔥</span><b>{daily.streak?`Dia ${daily.streak+1}`:"Começar"}</b><small>{daily.streak?"se mantiveres amanhã":"a tua sequência"}</small></div>
      </div>
      </div>

      <div className="dailyMissionActions">
        <button className="dailyMissionStart" onClick={onStart}>{mode==="resume"?"Continuar Missão →":"Começar Missão →"}</button>
        <button className="dailyMissionLater" onClick={onDismiss}>Agora não · ver a Home</button>
        <small className="dailyMissionFoot">Existe uma Missão principal por dia em cada disciplina. Depois podes continuar com Treino Livre ou Exames.</small>
      </div>
    </section>
  </div>;
}

const FIRST_USE_TOUR_STEPS=[
  {mascot:"pointing",eyebrow:"PASSO 1 DE 2",title:"Onde encontras o Apronso",text:"Estou contigo na Missão diária, onde a app escolhe uma sessão curta com base no que será mais útil estudar a seguir."},
  {mascot:"progress",eyebrow:"PASSO 2 DE 2",title:"Treina e acompanha a evolução",text:["Em Praticar escolhes qualquer matéria.","Em Exames encontras Mini-exames e, quando disponível, o Exame Completo.","Em Progresso vês o teu Domínio e a certeza da app."]}
];

function FirstUseTour({onComplete,onSkip,steps=FIRST_USE_TOUR_STEPS,ariaLabel="Como funciona a APProva+",finalLabel="Começar →"}){
  const [step,setStep]=useState(0);
  const item=steps[step];
  const last=step===steps.length-1;
  return <div className="dailyMissionOverlay firstUseTourOverlay" role="dialog" aria-modal="true" aria-label={ariaLabel}>
    <section className="firstUseTourModal">
      <div className="firstUseTourProgress" aria-label={`Passo ${step+1} de ${steps.length}`}>
        {steps.map((_,i)=><i key={i} className={i<=step?"active":""}/>) }
      </div>
      <Apronso pose={item.mascot} className="firstUseTourMascot" alt=""/>
      <small>{item.eyebrow}</small>
      <h2>{item.title}</h2>
      {Array.isArray(item.text)?<div className="firstUseTourText">{item.text.map(line=><p key={line}>{line}</p>)}</div>:<p>{item.text}</p>}
      <button className="firstUseTourNext" onClick={()=>last?onComplete():setStep(current=>current+1)}>{last?finalLabel:"Seguinte →"}</button>
      <button className="firstUseTourSkip" onClick={onSkip}>Saltar explicação</button>
    </section>
  </div>;
}


function Home({s,setS,go,reset,resumeExam}){
  const missionDone=subjectMissionCompletedToday(s,"math-a");
  const completedMission=todayMissionRecord(s);
  const devView=typeof window!=="undefined" && new URLSearchParams(window.location.search).get("dev")==="1";
  const computedPlan=dailyMissionPlan(s);
  const persistedPlan=missionPlanForToday(s,null);
  // Lido a cada render (leitura local, barata): depois de entrar na conta ou de
  // sincronizar, o cartão tem de mostrar logo «Continuar», e não «Começar».
  const pausedDraft=typeof window!=="undefined"?loadSessionDraft(s.betaMode||"internal"):null;
  // Um Mini-exame a meio fica no seu próprio espaço: não substitui a Missão.
  const pausedExam=typeof window!=="undefined"?loadSessionDraft(s.betaMode||"internal","exam"):null;
  const plan=pausedDraft?.kind==="mission"&&pausedDraft.plan
    ?pausedDraft.plan
    :(persistedPlan||computedPlan);
  const t=plan.themeId?theme(plan.themeId):null;
  const ranked=rankedStudyPriorities(s,4);
  const [showMissionModal,setShowMissionModal]=useState(false);
  const [missionModalMode,setMissionModalMode]=useState("new");
  const showFirstUseTour=s.diagnosticDone&&s.firstUseTourCompleted!==true;
  const pendingSelectedDiagnostics=hasPendingSelectedDiagnostics(s);

  useEffect(()=>{
    if(typeof window==="undefined"||missionDone||showFirstUseTour||pendingSelectedDiagnostics)return;

    const assignmentPlan=pausedDraft?.kind==="mission"&&pausedDraft.plan
      ?pausedDraft.plan
      :(persistedPlan||computedPlan);

    if(!s.diagnosticDone||!assignmentPlan||assignmentPlan.type==="blocked")return;
    if(pausedDraft&&pausedDraft.kind!=="mission")return;

    if(!persistedPlan){
      setS(prev=>ensureDailyMissionAssignment(prev,assignmentPlan));
    }

    const decision=dailyMissionPromptDecision(s,{
      plan:assignmentPlan,
      diagnosticDone:s.diagnosticDone,
      pausedDraft
    });
    if(!decision.show)return;

    if(decision.mode==="resume"){
      const resumeKey=`a25-daily-mission-resume:${decision.sessionId||"unknown"}`;
      if(sessionStorage.getItem(resumeKey))return;
      sessionStorage.setItem(resumeKey,"1");
      setMissionModalMode("resume");
      setShowMissionModal(true);
      setS(prev=>{
        let next=ensureDailyMissionAssignment(prev,decision.plan||assignmentPlan);
        next=markDailyMissionPromptShown(next);
        next=recordMilestone(next,"first_daily_mission_prompt_shown",{
          mode:"resume",
          themeId:decision.plan?.themeId||assignmentPlan.themeId
        });
        return {...next,betaEvents:[...(next.betaEvents||[]),betaEvent("daily_mission_prompt_shown",{
          mode:"resume",sessionId:decision.sessionId||null,
          themeId:decision.plan?.themeId||assignmentPlan.themeId,
          focus:decision.plan?.focus||assignmentPlan.focus||null
        })]};
      });
      return;
    }

    setMissionModalMode("new");
    setShowMissionModal(true);
    setS(prev=>{
      let next=ensureDailyMissionAssignment(prev,decision.plan||assignmentPlan);
      next=markDailyMissionPromptShown(next);
      next=recordMilestone(next,"first_daily_mission_prompt_shown",{
        mode:"new",themeId:assignmentPlan.themeId,type:assignmentPlan.type
      });
      return {...next,betaEvents:[...(next.betaEvents||[]),betaEvent("daily_mission_prompt_shown",{
        mode:"new",themeId:assignmentPlan.themeId,focus:assignmentPlan.focus||null,
        type:assignmentPlan.type
      })]};
    });
  },[s.firstUseTourCompleted,pendingSelectedDiagnostics]);

  function finishFirstUseTour(skipped=false){
    setS(prev=>recordMilestone({...prev,firstUseTourCompleted:true},"first_use_tour_completed",{skipped,steps:skipped?null:FIRST_USE_TOUR_STEPS.length}));
  }

  function startDailyMission(source="home_card"){
    // Uma Missão nova não pode substituir outra avaliação já em curso.
    if(pausedDraft&&pausedDraft.kind!=="mission"){
      go(pausedDraft.kind==="mini_exam"?(pausedDraft.screen||"miniExamRun"):pausedDraft.kind==="training"?"trainingRun":(pausedDraft.screen||"mission"));
      return;
    }
    setShowMissionModal(false);

    if(pausedDraft?.kind==="mission"){
      setS(prev=>{
        let next=markDailyMissionStarted(prev);
        next=recordMilestone(next,"first_mission_started",{
          source,sessionId:pausedDraft.sessionId||null,themeId:plan.themeId,resumed:true
        });
        return {...next,betaEvents:[...(next.betaEvents||[]),betaEvent("daily_mission_prompt_resumed",{
          source,sessionId:pausedDraft.sessionId||null,themeId:plan.themeId,focus:plan.focus||null
        })]};
      });
      go("mission");
      return;
    }

    if(missionDone||plan.type==="blocked")return;
    const ses=sessionStart("mission",{
      type:plan.type,themeId:plan.themeId,focus:plan.focus||null,
      microcompetencyId:plan.microcompetencyId||microcompetencyId(plan.themeId,plan.focus)||null,
      decisionSource:plan.decisionMeta?.source||null,
      dailyMission:true
    });
    setS(prev=>{
      let next=ensureDailyMissionAssignment(prev,plan);
      next=markDailyMissionStarted(next);
      next=recordMilestone(next,"first_mission_started",{
        source,sessionId:ses.id,themeId:plan.themeId
      });
      return {...next,
        betaSessions:[...(next.betaSessions||[]),ses],
        betaEvents:[...(next.betaEvents||[]),betaEvent("mission_started",{
          sessionId:ses.id,type:plan.type,themeId:plan.themeId,focus:plan.focus||null,
          microcompetencyId:plan.microcompetencyId||microcompetencyId(plan.themeId,plan.focus)||null,
          decisionSource:plan.decisionMeta?.source||null,
          source,dailyMission:true
        })]
      };
    });
    go("mission");
  }

  function dismissMissionModal(){
    setShowMissionModal(false);
    setS(prev=>{
      const next=dismissDailyMissionPrompt(prev);
      return {...next,betaEvents:[...(next.betaEvents||[]),betaEvent("daily_mission_prompt_dismissed",{
        mode:missionModalMode,themeId:plan.themeId,focus:plan.focus||null
      })]};
    });
  }

  const probableNext=ranked[0]?.theme;
  return <main className="learnHome">
    {showFirstUseTour
      ?<FirstUseTour onComplete={()=>finishFirstUseTour(false)} onSkip={()=>finishFirstUseTour(true)}/>
      :showMissionModal&&<DailyMissionModal s={s} plan={plan} mode={missionModalMode} onStart={()=>startDailyMission("daily_modal")} onDismiss={dismissMissionModal}/>}
    <section className="wrap studentSurface">
    <StudentTop s={s} go={go}><details className="studentMenu"><summary aria-label="Abrir menu">•••</summary><div><button onClick={()=>go("curriculumSettings")}>Matéria dada na escola</button><button onClick={()=>go("profileSettings")}>Ano e percurso escolar</button><button onClick={()=>go("goalSettings")}>Objetivo: {s.goal} valores</button><button onClick={()=>setS(prev=>({...prev,firstUseTourCompleted:false}))}>Apronso e como funciona a app</button>{isFriendsBeta(s)?<button onClick={()=>go("friendsBetaInfo")}>Informação do teste</button>:<button onClick={()=>go("account")}>Conta e progresso</button>}<button onClick={()=>go("parent")}>Área dos pais</button>{devView&&<><button onClick={()=>go("identity")}>Identidade demo</button><button onClick={()=>go("qa")}>Qualidade</button><button onClick={()=>go("review")}>Revisão pedagógica</button><button onClick={()=>go("beta")}>Beta Dashboard</button>{!hasPendingAssessment(s)&&<button onClick={reset}>Recomeçar protótipo</button>}</>}</div></details></StudentTop>
    <FriendsBetaRibbon s={s}/><div className="learnIntro"><div className="mobileMainTitle"><p>Olá 👋</p><h1>O teu próximo passo.</h1></div><span>{missionDone?"Missão feita. Podes continuar por tua conta.":"Uma recomendação curta, escolhida a partir do teu percurso."}</span></div>


    {!s.diagnosticDone?<section className="adaptivePath" aria-label="Caminho adaptativo de Matemática A">
      <div className="pathNode current"><span>●</span><div><small>PRIMEIRO PASSO</small><b>Conhecer o teu ponto de partida</b></div></div>
      <div className="pathLine active"/>
      <div className="pathNode current"><span>●</span><article>{pausedDraft?.kind==="diagnostic"?<PausedActivityEyebrow kind="diagnostic"/>:<small>PRÓXIMO PASSO</small>}<h2>Diagnóstico de Matemática A</h2><div className="missionCardMeta">{pausedDraft?.kind==="diagnostic"?<PausedSessionMeta/>:<span>Diagnóstico inicial</span>}</div><button onClick={()=>go(pausedDraft?.kind==="diagnostic"?"diagRun":"diag")}>{pausedDraft?.kind==="diagnostic"?"Continuar diagnóstico":"Começar Diagnóstico"}</button></article></div>
      <div className="pathLine"/>
      <div className="pathNode next"><span>○</span><div><small>PRÓXIMO PASSO PROVÁVEL</small><b>Primeira Missão adaptada</b><p>Pode mudar com nova evidência.</p></div></div>
    </section>:<section className="adaptivePath" aria-label="Caminho adaptativo">
      <div className="pathNode done"><span>✓</span><div><small>ÚLTIMO PASSO</small><b>{completedMission?.focus||theme(completedMission?.themeId)?.short||"Diagnóstico concluído"}</b></div></div>
      <div className="pathLine active"/>
      <div className={"pathNode current "+(missionDone&&!pausedDraft?"complete":"")}><span>{missionDone&&!pausedDraft?"✓":"●"}</span><article>{pausedDraft?<PausedActivityEyebrow kind={pausedDraft.kind}/>:<small>{missionDone?"MISSÃO CONCLUÍDA":"MISSÃO DE HOJE"}</small>}<h2>{pausedDraft?.kind==="mini_exam"?"Mini-exame de Matemática A":pausedDraft?.kind==="training"?"Treino Livre de Matemática A":pausedDraft?.kind==="diagnostic"?"Diagnóstico de Matemática A":missionDone?(completedMission?.focus||theme(completedMission?.themeId)?.short||"Bom trabalho"):(plan.type==="blocked"?"Ainda não há Missão para hoje":(plan.focus||t?.short||"Missão de hoje"))}</h2><div className="missionCardMeta">{pausedDraft?<PausedSessionMeta position={pausedPosition(pausedDraft.i,pausedDraft.questions?.length)}/>:plan.type==="blocked"&&!missionDone?null:<><span>~3–5 min</span>{!missionDone&&t?.year&&<span>{t.year}</span>}</>}</div>{pausedDraft?<button onClick={()=>{if(pausedDraft.kind==="mini_exam")go(pausedDraft.screen||"miniExamRun");else if(pausedDraft.kind==="training")go("trainingRun");else if(pausedDraft.kind==="diagnostic")go(pausedDraft.screen||"diag");else startDailyMission("home_card")}}>Continuar sessão</button>:missionDone?(pausedExam?<button onClick={resumeExam}>Continuar mini-exame em pausa</button>:<button onClick={()=>go("train")}>Continuar a estudar</button>):plan.type==="blocked"
        // Sem perguntas elegíveis para a matéria indicada: nunca um beco sem saída.
        ?<><p className="missionBlockedNote">Com a matéria que indicaste ainda não temos perguntas suficientes. Confirma a matéria dada ou treina livremente.</p><button onClick={()=>go("curriculumSettings")}>Confirmar matéria dada</button></>
        :<button onClick={()=>startDailyMission("home_card")}>Começar Missão</button>}{!pausedDraft&&!missionDone&&plan.reasons?.length>0&&<details><summary>Porquê esta Missão?</summary><p>{plan.reason}</p></details>}</article></div>
      <div className="pathLine"/>
      <div className="pathNode next"><span>○</span><div><small>PRÓXIMO PASSO PROVÁVEL</small><b>{probableNext?.short||"A definir após esta sessão"}</b><p>Pode mudar com nova evidência.</p></div></div>
    </section>}
    {/* Missão feita: o mini-exame em pausa passa a ser a ação principal do cartão acima. */}
    {pausedExam&&!(missionDone&&!pausedDraft)&&<PausedSessionCard kind="mini_exam" title="Mini-exame de Matemática A" onContinue={resumeExam}/>}
    <SaveProgressPrompt s={s} setS={setS} go={go} place="home"/>
    <InstallAppPrompt eligible={!!s.diagnosticDone}/>
    <StudentNav active="home" go={go}/>
  </section></main>
}


function Mission({s,setS,go,recoveredDraft=null,onRecovered=()=>{}}){
  const completingRef=useRef(false);
  // Lido uma única vez, ao abrir a Missão: o rascunho que a própria sessão vai
  // gravando a cada resposta não é uma retoma (antes, a faixa «Sessão retomada»
  // aparecia sem ter havido recarregamento e ficava nas perguntas seguintes).
  const [draft]=useState(()=>recoveredDraft || (typeof window!=="undefined" ? loadSessionDraft(s.betaMode||"internal") : null));
  const [resumeNotice,setResumeNotice]=useState(()=>!!draft);
  const [sessionId]=useState(()=>draft?.sessionId||latestOpenSessionId(s,"mission"));
  const [plan]=useState(()=>draft?.plan||missionPlanForToday(s,dailyMissionPlan(s)));
  const targetId=plan.themeId;
  const [before]=useState(()=>draft?.before||scopedThemeScore(s,targetId));
  const [beforeFocus]=useState(()=>draft?.beforeFocus??(plan.focus?focusScore(s,targetId,plan.focus):null));
  const [current,setCurrent]=useState(()=>draft?.current||({...selectQuestionForPlan(s,plan,[],[]),sessionRole:"target"}));
  const [sel,setSel]=useState(draft?.sel??null);
  const [fb,setFb]=useState(draft?.fb??null);
  useRevealFeedback(!!fb);
  const [usedIds,setUsedIds]=useState(draft?.usedIds||[]);
  const [usedSignatures,setUsedSignatures]=useState(draft?.usedSignatures||[]);
  const [targetItems,setTargetItems]=useState(draft?.targetItems||[]);
  const [targetCount,setTargetCount]=useState(draft?.targetCount||0);
  const [totalCount,setTotalCount]=useState(draft?.totalCount||0);
  const [estimatedSeconds,setEstimatedSeconds]=useState(draft?.estimatedSeconds||0);
  const [pendingError,setPendingError]=useState(draft?.pendingError||null);
  const [detour,setDetour]=useState(draft?.detour||null);

  useEffect(()=>{
    if(draft)onRecovered();
  },[]);

  useEffect(()=>{
    if(!targetId || !current)return;
    saveSessionDraft({
      kind:"mission",betaMode:s.betaMode||"internal",sessionId,plan,before,beforeFocus,current,sel,fb,
      usedIds,usedSignatures,targetItems,targetCount,totalCount,pendingError,detour,estimatedSeconds
    });
  },[plan,current,sel,fb,usedIds,usedSignatures,targetItems,targetCount,totalCount,pendingError,detour,estimatedSeconds]);

  if(subjectMissionCompletedToday(s,"math-a") && !draft){
    return <Shell><Back go={go}/><div className="centered"><div className="check">✓</div><p className="eyebrow">MISSÃO DE HOJE CONCLUÍDA</p>
      <h1>Volta amanhã para uma nova Missão.</h1><p className="muted">Hoje podes continuar com Treino Livre ou Exames. O que fizeres será tido em conta quando o motor preparar a próxima Missão.</p></div>
      <button className="primary" onClick={()=>go("train")}>Treino Livre</button><button className="secondary" onClick={()=>go("exams")}>Exames</button></Shell>;
  }

  function answer(n){if(!fb)setSel(n)}
  async function submitAnswer(){
    setResumeNotice(false);
    if(!fb&&isResponseAnswered(current,sel)){
      const result=await gradeMathResponse(current,sel);
      captureMathematicsValidationCase({item:current,response:sel,result});
      setFb(result);
    }
  }

  function closeMission(finalState,finalDetour=detour,newTargetCount=targetCount,newTotal=totalCount+1,stopDecision=null,newEstimatedSeconds=estimatedSeconds){
    if(completingRef.current)return;
    completingRef.current=true;

    if(!claimSessionCompletion(sessionId)){
      clearSessionDraft(s.betaMode||"internal");
      go("missionResult");
      return;
    }

    const now=finalState.scores[targetId];
    const afterFocus=plan.focus?focusScore(finalState,targetId,plan.focus):null;
    const historyItem={
      type:plan.type,themeId:targetId,focus:plan.focus||null,
      microcompetencyId:plan.microcompetencyId||microcompetencyId(targetId,plan.focus)||null,
      at:Date.now(),
      completionId:sessionId||null,
      beforeDomain:before.domain,afterDomain:now.domain,
      beforeConf:before.conf,afterConf:now.conf,
      beforeFocusDomain:beforeFocus?.domain??null,afterFocusDomain:afterFocus?.domain??null,
      beforeFocusConf:beforeFocus?.conf??0,afterFocusConf:afterFocus?.conf??0,
      beforeFocusEvidence:beforeFocus?.evidence?.length||0,afterFocusEvidence:afterFocus?.evidence?.length||0,
      totalCount:newTotal,interactionCount:newTotal,
      estimatedSeconds:newEstimatedSeconds,
      stopCode:stopDecision?.code||"unknown",
      stopTitle:stopDecision?.title||null,
      stopDetail:stopDecision?.detail||null,
      decisionSource:plan.decisionMeta?.source||null,
      decisionUtility:plan.decisionMeta?.utility??null,
      alternatives:plan.alternatives||[]
    };
    const sessions=[...(finalState.betaSessions||[])];
    const openIdx=[...sessions].map(x=>x.kind==="mission"&&!x.finishedAt).lastIndexOf(true);
    if(openIdx>=0)sessions[openIdx]=sessionFinish(sessions[openIdx],{themeId:targetId,focus:plan.focus||null,type:plan.type,totalCount:newTotal});

    const baseFinished={...finalState,
      betaSessions:sessions,
      betaEvents:[...(finalState.betaEvents||[]),betaEvent("mission_finished",{
        sessionId:sessionId||null,themeId:targetId,focus:plan.focus||null,
        microcompetencyId:plan.microcompetencyId||microcompetencyId(targetId,plan.focus)||null,
        type:plan.type,totalCount:newTotal
      })],
      missionHistory:[...(finalState.missionHistory||[]),historyItem],
      freeTrainingSignals:plan.type==="confirmation"
        ? markTrainingSignalConfirmed(finalState.freeTrainingSignals,plan.signal)
        : finalState.freeTrainingSignals,
      lastMission:{
        ...historyItem,
        planReason:plan.reason,
        targetCount:newTargetCount,
        detour:finalDetour,
        signal:plan.signal||null
      }
    };
    const activityAt=Date.now();
    // A Missão dá sempre pelo menos o objetivo diário (decisão de 2026-12-13). Cada
    // interação já creditou 25 XP; aqui só se completa o que faltar até esse mínimo.
    const missionXp=missionEffortXp(newTotal);
    const missionTopUp=Math.max(0,missionXp-newTotal*25);
    let finished=recordStudyActivity(missionTopUp>0?addSubjectXp(baseFinished,"math-a",missionTopUp):baseFinished,{
      kind:"mission",
      subjectId:"math-a",
      xpEarned:missionXp,
      sessionId:sessionId||historyItem.completionId,
      at:activityAt
    });
    finished=recordCompetitiveActivity(finished,{
      kind:"mission",
      subjectId:"math-a",
      total:newTotal,
      focusKey:plan.microcompetencyId||microcompetencyId(targetId,plan.focus)||`${targetId}:${plan.focus||""}`,
      sessionId:sessionId||historyItem.completionId,
      at:activityAt
    });
    finished=refreshLearningHypotheses(finished,activityAt);
    finished=recordMilestone(finished,"first_mission_completed",{
      sessionId:sessionId||historyItem.completionId,
      themeId:targetId,
      type:plan.type,
      totalCount:newTotal
    },{at:activityAt});
    clearSessionDraft(s.betaMode||"internal");
    setS(finished);go("missionResult");
    announceMissionCompleted("math-a");
  }

  function next(){
    setResumeNotice(false);
    const correct=fb?.correct===true;
    const newUsed=[...usedIds,current.id];
    const newSigs=[...usedSignatures,current.signature||current.id];
    const newTotal=totalCount+1;
    const newEstimatedSeconds=estimatedSeconds+estimateMissionSeconds(current);
    setUsedIds(newUsed);setUsedSignatures(newSigs);setTotalCount(newTotal);
    setEstimatedSeconds(newEstimatedSeconds);

    if(current.sessionRole==="target" && !correct && !detour && plan.type!=="calibration"
      && canStartMissionDetour(newTotal)){
      const probe=selectCausalProbe(s,targetId,current.focus||plan.focus,newUsed,newSigs);
      if(probe?.question){
        setS(prev=>addSubjectXp(prev,"math-a",25));
        setPendingError(current);
        setDetour({
          preId:probe.question.themeId,
          preFocus:probe.dependency.focus||probe.question.focus||null,
          targetFocus:current.focus||plan.focus||null,
          dependency:probe.dependency,
          result:null,
          verdict:null
        });
        setCurrent({...probe.question,sessionRole:"prereq"});
        setSel(null);setFb(null);
        return;
      }
    }

    let nextState={...addSubjectXp(s,"math-a",25),scores:{...s.scores}};
    let newTargetCount=targetCount;
    let newTargetItems=[...targetItems];
    let finalDetour=detour;

    if(current.sessionRole==="prereq"){
      nextState.scores[current.themeId]=applyEvidence(nextState.scores[current.themeId],current,correct,"mission");

      const verdict=causalVerdict({
        probeCorrect:correct,
        targetThemeId:targetId,
        targetFocus:pendingError?.focus||plan.focus||null,
        dependency:detour?.dependency
      });

      if(pendingError){
        nextState.scores[targetId]=applyEvidence(
          nextState.scores[targetId],pendingError,false,"mission",verdict?.targetStrength??1
        );
        newTargetCount=targetCount+1;
        newTargetItems=[...targetItems,pendingError];
        setTargetCount(newTargetCount);setTargetItems(newTargetItems);
      }

      finalDetour={...detour,result:correct,verdict};
      nextState.learningHypotheses=recordLearningHypothesis(nextState.learningHypotheses,{
        targetThemeId:targetId,
        targetFocus:pendingError?.focus||plan.focus||null,
        dependency:detour?.dependency,
        verdict
      });
      setDetour(finalDetour);setPendingError(null);
    }else if(!current.practiceOnly){
      nextState.scores[targetId]=applyEvidence(nextState.scores[targetId],current,correct,"mission");
      newTargetCount=targetCount+1;
      newTargetItems=[...targetItems,current];
      setTargetCount(newTargetCount);setTargetItems(newTargetItems);
    }

    setS(nextState);

    const targetScore=nextState.scores[targetId];
    const currentFocusScore=plan.focus?focusScore(nextState,targetId,plan.focus):null;
    const stopDecision=missionStopDecision({
      missionType:plan.type,
      targetCount:newTargetCount,
      totalCount:newTotal,
      beforeConf:before.conf,
      currentScore:targetScore,
      sessionTargetItems:newTargetItems,
      beforeFocusConf:beforeFocus?.conf??null,
      currentFocusScore,
      estimatedSeconds:newEstimatedSeconds
    });

    if(stopDecision.stop){
      closeMission(nextState,finalDetour,newTargetCount,newTotal,stopDecision,newEstimatedSeconds);return;
    }

    const practice=missionPracticeQuestion(nextState,plan,newTotal,newUsed);
    const planned=selectQuestionForPlan(nextState,plan,newUsed,newSigs);
    const minimumFallback=newTotal<STUDY_SESSION_MIN_QUESTIONS?selectMissionQuestion(nextState,targetId,newUsed,newSigs):null;
    const nxt=practice||planned||minimumFallback;
    if(!nxt){
      closeMission(nextState,finalDetour,newTargetCount,newTotal,missionContentExhaustedDecision(),newEstimatedSeconds);return
    }
    setCurrent({...nxt,sessionRole:nxt.practiceOnly?"guided":"target"});setSel(null);setFb(null);
  }

  if(!current)return <Shell><Back go={go}/><h1>Ainda não existem perguntas suficientes para esta Missão.</h1></Shell>;

  const missionStage=totalCount===0?"A começar":totalCount<3?"A aprofundar":"Quase concluída";
  return <Shell>
    <StudySessionHeader progress={Math.min(88,22+totalCount*22)} label={missionStage} onExit={()=>go("home")}/>
    {resumeNotice&&<div className="resumeBanner"><b>↻ Sessão retomada</b><span>Continuaste exatamente no ponto onde tinhas ficado.</span></div>}
    <p className="questionContext">{theme(current.themeId).short}{current.focus&&<> · {current.focus}</>}</p>
    <details className="focusDisclosure"><summary>ⓘ Sobre esta pergunta</summary>
      <div className="questionMeta"><span>{current.cognitive} · nível {current.difficulty}</span><span>{current.sessionRole==="prereq"?"Verificação de pré-requisito":`Foco da Missão: ${plan.focus||theme(targetId).short}`}</span><span>{missionStage} · sessão curta</span>{current.generated&&<span>Números novos a cada vez · a resposta é verificada automaticamente</span>}</div>
      {plan.type==="confirmation"&&current.sessionRole==="target"&&<div className="notice"><b>Porque estamos aqui?</b>
      <span>Treinaste {plan.focus}. O desempenho foi promissor, mas o Treino Livre não altera o Domínio. Esta Missão serve para confirmar se a evolução se mantém.</span></div>}

    {plan.type==="calibration"&&<div className="notice"><b>Missão de calibração</b>
      <span>A app ainda conhece pouco esta área. Uma pequena sequência de interações úteis ajuda a começar o mapa sem transformar a Missão num teste.</span></div>}

      {plan.type==="investigation"&&current.sessionRole==="target"&&<div className="decisionExplain"><b>Porque estamos a voltar a esta competência?</b>
      {(plan.reasons||[]).map((r,i)=><div key={`${r.kind}-${i}`}><span>{i+1}</span><p><strong>{r.title}</strong><small>{r.detail}</small></p></div>)}
      <footer>A app não assume que a hipótese anterior estava certa. Esta Missão existe precisamente para tentar confirmá-la ou enfraquecê-la.</footer>
    </div>}

      {plan.type==="priority"&&current.sessionRole==="target"&&<div className="decisionExplain"><b>Porque é esta a próxima melhor ação?</b>
      {(plan.reasons||[]).map((r,i)=><div key={`${r.kind}-${i}`}><span>{i+1}</span><p><strong>{r.title}</strong><small>{r.detail}</small></p></div>)}
      {plan.unlocks?.length>0&&<footer>Se melhorares esta base, o motor poderá avançar com mais segurança para <b>{plan.unlocks.slice(0,2).map(x=>x.label).join(" e ")}</b>.</footer>}
      </div>}
      {current.sessionRole==="prereq"&&<div className="branchNote strong"><b>↳ Verificação rápida da causa</b>
      <span>Antes de concluir que a dificuldade está em <b>{detour?.targetFocus||theme(targetId).short}</b>, a app vai testar <b>{detour?.preFocus||theme(current.themeId).short}</b>. Uma pergunta não prova a causa — apenas torna uma hipótese mais ou menos provável.</span></div>}
    </details>
    <h2>{current.q}</h2>
    {current.practiceOnly?<PracticeResponse question={current} value={sel} onChange={answer} feedback={fb} guided/>:<QuestionOptions q={current} sel={sel} fb={fb} answer={answer}/>}

    {fb&&!current.practiceOnly&&<div data-feedback-start className={"feedback answerFeedback "+(fb.correct?"good":"bad")}><b>{fb.correct?"✓ Muito bem!":"Não é essa."}</b><span>{fb.correct?conciseMathExplanation(current.sol):<>A resposta correta é:<strong>{current.o[current.a]}</strong>{current.sol&&<small>{conciseMathExplanation(current.sol)}</small>}</>}</span></div>}
    {fb&&<ReportButton item={current} s={s} setS={setS}/>}
    <div className="questionActionBar">{!fb?<button disabled={!isResponseAnswered(current,sel)} className="primary" onClick={submitAnswer}>Responder</button>:<button className="primary" onClick={next}>Próxima pergunta</button>}</div>
    <button className="pauseLink" onClick={()=>go("home")}>Guardar e continuar depois</button>
  </Shell>
}


function MissionResult({s,setS,go}){
  const m=s.lastMission;
  if(!m)return <Shell><Back go={go}/><h1>Missão concluída.</h1></Shell>;
  const t=theme(m.themeId);
  const now=scopedThemeScore(s,m.themeId);
  const delta=(m.afterDomain??0)-(m.beforeDomain??0);
  const typeName=m.type==="confirmation"?"Confirmação concluída":m.type==="calibration"?"Calibração concluída":"Missão concluída";

  return <Shell><div className="centered completionMoment"><Logo/><Apronso pose="celebrate" className="resultApronso" alt="Apronso celebra a missão concluída"/>
    <p className="eyebrow">{typeName.toUpperCase()}</p><h1>Missão concluída</h1><h2>Hoje reforçaste {m.focus||t.short}.</h2>
    {m.stopCode!=="time_budget_reached"&&<p className="muted">{m.stopDetail
      ?m.stopDetail
      :m.type==="calibration"
        ?"A app já tem primeiras observações nesta área. Ainda é cedo para tratar esta estimativa como robusta."
        :`A sessão terminou após ${m.interactionCount||m.totalCount} interações úteis.`}</p>}</div>

    <details className="resultDetails"><summary>Ver detalhes do progresso</summary>
    {m.stopTitle&&m.stopDetail&&<div className="stopReason"><small>PORQUE TERMINOU AGORA?</small><b>{m.stopTitle}</b><span>{m.stopDetail}</span></div>}

    {m.focus&&<div className="competenceOutcome"><small>COMPETÊNCIA TRABALHADA</small><h2>{m.focus}</h2><div>
      <p><span>Domínio</span><b>{m.beforeFocusDomain??"—"} → {m.afterFocusDomain??"—"}/100</b></p>
      <p><span>Certeza do Apronso</span><b>{certaintyLabel(m.beforeFocusConf,m.beforeFocusEvidence)} → {certaintyLabel(m.afterFocusConf,m.afterFocusEvidence)}</b></p>
    </div></div>}
    <div className="missionOutcome">
      <div><span>{m.focus?"Tema — visão agregada":"Domínio estimado"}</span><b>{m.beforeDomain??"—"} → {m.afterDomain}/100</b><small>{m.beforeDomain===null?"primeira estimativa":delta>0?`+${delta}`:delta===0?"sem alteração":delta}</small></div>
      <div><span>Certeza do tema</span><b>{certaintyLabel(m.beforeConf,m.beforeDomain===null?0:1)} → {certaintyLabel(now.conf,now.evidence.length)}</b><small>O tema agrega evidência de várias competências.</small></div>
    </div>

    {m.type==="confirmation"&&<div className="notice"><b>Sinal do Treino Livre confirmado</b>
      <span>O resultado deixou de ser apenas prática livre e passou a contar como evidência avaliativa desta competência.</span></div>}

    {m.detour?.verdict&&<div className={"causeCard "+(m.detour.verdict.code==="prerequisite_suspected"?"suspect":"clear")}>
      <small>CAUSA PROVÁVEL · AINDA NÃO É UMA CONCLUSÃO</small>
      <h3>{m.detour.verdict.title}</h3>
      <p>{m.detour.verdict.detail}</p>
      <span>{m.detour.verdict.code==="prerequisite_suspected"
        ?`Por isso, o erro anterior em ${m.detour.targetFocus||t.short} teve peso reduzido. A base será observada novamente noutra evidência independente.`
        :"O erro do foco principal manteve o seu peso normal, porque a verificação da base não revelou a mesma dificuldade."}</span>
    </div>}

    <div className="notice"><b>Porque mudou?</b>
      <span>O Domínio reage ao desempenho. A certeza da app cresce sobretudo com evidências independentes, tipos de raciocínio diferentes e contextos avaliativos.</span></div>
    <div className="notice"><b>O plano vai ser recalculado agora</b><span>A próxima Missão não está pré-programada. O motor volta a comparar dificuldades, certeza, pré-requisitos, relevância, recência e objetivo com esta nova evidência.</span></div></details>

    <FriendsBetaDisclaimer s={s}/>
    <DailyCompletionNote s={s}/>
    <CompetitionXpNote s={s}/>
    <BetaSessionFeedback s={s} setS={setS} kind="mission"/>
    <button className="primary" onClick={()=>go("home")}>Voltar à Home</button>
    <button className="secondary" onClick={()=>go("progress")}>Ver progresso detalhado</button>
  </Shell>
}


function TrainHub({s,go}){
  return <Shell className="wideStudentShell trainHub"><StudentTop s={s} go={go}/><StudyModeHub subjectId={s.activeSubjectId||"math-a"} go={go}/><StudentNav active="train" go={go}/></Shell>;
}


function Train({s,setS,go,start,resumePending}){
  const preferredYear=["10.º","11.º","12.º"].includes(s.profile?.schoolYear)?s.profile.schoolYear:"12.º";
  const [year,setYear]=useState(preferredYear);
  const themes=byYear(year);
  const [themeId,setThemeId]=useState(themes[0].id);
  const current=theme(themeId)||themes[0];
  const [focus,setFocus]=useState(current.focus[0]);
  const [level,setLevel]=useState("auto");

  function changeYear(y){
    const first=byYear(y)[0];setYear(y);setThemeId(first.id);setFocus(first.focus[0]);
  }
  function changeTheme(id){
    const t=theme(id);setThemeId(id);setFocus(t.focus[0]);
  }

  const curatedAvailable=eligibleQuestions(s,themeId,"training").length;
  const generatedAvailable=(s.betaMode||"internal")==="internal" && hasGenerator(themeId);
  const available=hasTrainingContent(themeId,focus,s);
  const exactCurated=eligibleQuestions(s,themeId,"training",focus).filter(q=>q.focus===focus).length;
  const exactGenerated=(s.betaMode||"internal")==="internal" && hasGenerator(themeId,focus);
  const pendingSession=typeof window!=="undefined"?loadSessionDraft(s.betaMode||"internal"):null;

  return <Shell className="wideStudentShell trainingSetupPage">
    <p className="eyebrow">TREINO LIVRE</p><h1>O que queres praticar?</h1>
    <details className="progressHelp"><summary>ⓘ Conta para o meu Domínio?</summary><div className="notice"><span><b>Não sobe nem desce diretamente o teu Domínio.</b> O Treino Livre serve para praticar. Um bom desempenho pode gerar um sinal para confirmar mais tarde numa Missão ou Exame.</span></div></details>

    <h3>1. Ano</h3><div className="chips yearSelector">{["10.º","11.º","12.º"].map(y=><button key={y} className={year===y?"sel":""} onClick={()=>changeYear(y)}>{y}</button>)}</div>
    <h3>2. Tema</h3><div className="themeGrid">{themes.map(t=>{
      const count=eligibleQuestions(s,t.id,"training").length;
      const generated=(s.betaMode||"internal")==="internal" && hasGenerator(t.id);
      return <button key={t.id} className={themeId===t.id?"sel":""} onClick={()=>changeTheme(t.id)}>{t.short}{!generated&&!count&&<small> · em construção</small>}</button>
    })}</div>

    <h3>3. Em que queres focar-te?</h3><div className="chips">{current.focus.map(x=><button key={x} className={focus===x?"sel":""} onClick={()=>setFocus(x)}>{x}</button>)}</div>

    <h3>4. Nível</h3><div className="levelGrid">{[
      ["auto","✨","Adaptado ao meu nível"],["basic","🟢","Básico"],["mid","🔵","Intermédio"],["adv","🟣","Avançado"],["challenge","🔥","Desafio"]
    ].map(x=><button key={x[0]} className={level===x[0]?"sel":""} onClick={()=>setLevel(x[0])}><span>{x[1]}</span><b>{x[2]}</b></button>)}</div>

    {available
      ? <div className="trainingSummary"><b>{current.short} → {focus}</b><span>{exactGenerated
        ?"Os números mudam a cada pergunta, por isso podes treinar este foco as vezes que quiseres."
        :exactCurated
        ?`${exactCurated} ${exactCurated===1?"pergunta":"perguntas"} sobre este foco.`
        :"Ainda há poucas perguntas sobre este foco: vais treinar com perguntas próximas do mesmo tema."}</span></div>
      : <div className="notice"><b>Ainda em construção</b><span>Ainda não temos perguntas suficientes para treinar esta matéria. Escolhe outro foco por agora.</span></div>}

    {pendingSession&&<PausedSessionStatus kind={pendingSession.kind} position={pendingSession.kind==="training"?pausedPosition(pendingSession.i,pendingSession.questions?.length):null}/>}
    <button className="primary" disabled={!available&&!pendingSession} onClick={()=>{
      if(pendingSession){if(resumePending)resumePending();else go("home");return}
      const ses=sessionStart("training",{themeId,focus,level});
      setS(prev=>({...prev,betaSessions:[...(prev.betaSessions||[]),ses],betaEvents:[...(prev.betaEvents||[]),betaEvent("training_started",{sessionId:ses.id,themeId,focus,level})]}));
      start({themeId,focus,level});
    }}>{pendingSession?"Continuar sessão":"Começar treino"}</button>
  </Shell>
}

function TrainingRun({s,setS,go,cfg,recoveredDraft=null,onRecovered=()=>{}}){
  const completingRef=useRef(false);
  // Lido uma única vez, ao abrir o treino (ver Mission): só há retoma se já havia
  // um rascunho antes de o ecrã abrir.
  const [storedDraft]=useState(()=>cfg ? (recoveredDraft || (typeof window!=="undefined" ? loadSessionDraft(s.betaMode||"internal") : null)) : null);
  const conflictingDraft=!!storedDraft&&storedDraft.kind!=="training";
  const draft=conflictingDraft?null:storedDraft;
  const [resumeNotice,setResumeNotice]=useState(()=>!!draft);
  const [sessionId]=useState(()=>draft?.sessionId||latestOpenSessionId(s,"training"));
  const questions=useMemo(()=>{
    if(!cfg)return [];
    // Uma sessão retomada mantém exatamente a ordem e identidade das perguntas originais.
    if(draft?.kind==="training"&&draft.questions?.length)return draft.questions;
    return trainingQuestions(s,cfg,DEFAULT_TRAINING_QUESTIONS);
  },[cfg]);
  const [i,setI]=useState(draft?.i||0);
  const [sel,setSel]=useState(draft?.sel??null);
  const [fb,setFb]=useState(draft?.fb??null);
  useRevealFeedback(!!fb);
  const [correct,setCorrect]=useState(draft?.correct||0);
  const [earnedPoints,setEarnedPoints]=useState(draft?.earnedPoints||0);
  const [hasIncomplete,setHasIncomplete]=useState(draft?.hasIncomplete||false);
  const [done,setDone]=useState(false);
  const q=questions[i];
  const maxPoints=questions.reduce((sum,item)=>sum+(Number(item.points)||5),0);

  useEffect(()=>{if(draft)onRecovered()},[]);

  useEffect(()=>{
    if(!cfg || conflictingDraft || done || !questions.length)return;
    saveSessionDraft({kind:"training",betaMode:s.betaMode||"internal",sessionId,cfg,questions,i,sel,fb,correct,earnedPoints,hasIncomplete});
  },[cfg,questions,i,sel,fb,correct,earnedPoints,hasIncomplete,done]);

  if(conflictingDraft)return <Shell><h1>Já tens uma avaliação em curso.</h1><PausedSessionStatus kind={storedDraft.kind}/><button onClick={()=>go("home")}>Continuar sessão</button></Shell>;
  if(!cfg)return <Shell><Back go={go} to="train"/><h1>Escolhe primeiro o que queres treinar.</h1></Shell>;
  if(questions.length<STUDY_SESSION_MIN_QUESTIONS)return <Shell><Back go={go} to="train"/><h1>Ainda não há perguntas úteis suficientes neste foco.</h1><p className="muted">O treino só começa quando consegue garantir uma sessão completa entre 7 e 10 perguntas.</p></Shell>;

  function answer(n){if(!fb)setSel(n)}
  async function submitAnswer(){
    setResumeNotice(false);
    if(!fb&&isResponseAnswered(q,sel)){
      const result=await gradeMathResponse(q,sel);
      captureMathematicsValidationCase({item:q,response:sel,result});
      setFb(result);
    }
  }
  function next(){
    setResumeNotice(false);
    const was=fb?.correct===true;
    const newCorrect=correct+(was?1:0);
    const newEarnedPoints=earnedPoints+(Number(fb?.points)||0);
    const newHasIncomplete=hasIncomplete||fb?.reviewRequired===true;
    if(was)setCorrect(newCorrect);
    setEarnedPoints(newEarnedPoints);
    setHasIncomplete(newHasIncomplete);
    if(i===questions.length-1){
      if(completingRef.current)return;
      completingRef.current=true;

      if(!claimSessionCompletion(sessionId)){
        clearSessionDraft(s.betaMode||"internal");
        setDone(true);
        return;
      }

      const ratio=newCorrect/questions.length;
      const potential=ratio>=.75 && cfg.level!=="basic" && !questions.some(item=>item.practiceOnly);
      setS(prev=>{
        const sessions=[...(prev.betaSessions||[])];
        const openIdx=[...sessions].map(x=>x.kind==="training"&&!x.finishedAt).lastIndexOf(true);
        if(openIdx>=0)sessions[openIdx]=sessionFinish(sessions[openIdx],{themeId:cfg.themeId,focus:cfg.focus,correct:newCorrect,total:questions.length,earnedPoints:newEarnedPoints,maxPoints,reviewRequired:newHasIncomplete});
        const base={
          ...addSubjectXp(prev,"math-a",effortXp("training",{answered:questions.length})),
          betaSessions:sessions,
          betaEvents:[...(prev.betaEvents||[]),betaEvent("training_finished",{sessionId:sessionId||null,themeId:cfg.themeId,focus:cfg.focus,correct:newCorrect,total:questions.length,earnedPoints:newEarnedPoints,maxPoints,reviewRequired:newHasIncomplete})],
          freeTrainingSignals:potential?[
            ...(prev.freeTrainingSignals||[]).filter(x=>!(x.themeId===cfg.themeId && x.focus===cfg.focus && !x.confirmed)),
            {
              themeId:cfg.themeId,focus:cfg.focus,
              microcompetencyId:microcompetencyId(cfg.themeId,cfg.focus)||null,
              ratio,at:Date.now(),confirmed:false,originSessionId:sessionId||null
            }
          ]:(prev.freeTrainingSignals||[])
        };
        const activityAt=Date.now();
        let completed=recordStudyActivity(base,{
          kind:"training",
          subjectId:"math-a",
          xpEarned:effortXp("training",{answered:questions.length}),
          sessionId:sessionId||null,
          at:activityAt
        });
        completed=recordCompetitiveActivity(completed,{
          kind:"training",
          subjectId:"math-a",
          total:questions.length,
          focusKey:microcompetencyId(cfg.themeId,cfg.focus)||`${cfg.themeId}:${cfg.focus||""}`,
          sessionId:sessionId||null,
          at:activityAt
        });
        return completed;
      });
      clearSessionDraft(s.betaMode||"internal");
      setDone(true);return;
    }
    setI(i+1);setSel(null);setFb(null);
  }

  if(done){
    const ratio=correct/questions.length;
    const potential=ratio>=.75 && cfg.level!=="basic" && !questions.some(item=>item.practiceOnly);
    return <Shell><div className="centered"><Logo/><Apronso pose="celebrate" className="resultApronso" alt="Apronso celebra o treino concluído"/>
      <p className="eyebrow">TREINO CONCLUÍDO</p><h1>{correct}/{questions.length} totalmente corretas</h1>
      <p className="muted"><b>{String(earnedPoints).replace(".",",")}/{maxPoints} pontos{hasIncomplete?" confirmados":""}</b>{hasIncomplete?" · avaliação incompleta":""}</p>
      <p className="muted">{theme(cfg.themeId).short} → {cfg.focus}</p></div>
      {potential?<div className="notice"><b>Possível evolução detetada</b><span>O Treino Livre não altera o teu Domínio. A app guardou apenas um sinal e tentará confirmá-lo numa próxima Missão ou avaliação.</span></div>
      :<div className="notice"><b>Treino registado</b><span>Ganhaste XP pela prática, mas esta sessão não altera a avaliação pedagógica da app.</span></div>}
      <FriendsBetaDisclaimer s={s}/>
      <DailyCompletionNote s={s}/>
      <CompetitionXpNote s={s}/>
      <BetaSessionFeedback s={s} setS={setS} kind="training"/>
      <button className="primary" onClick={()=>go("home")}>Voltar à Home</button>
      <button className="secondary" onClick={()=>go("train")}>Treinar outra coisa</button>
    </Shell>
  }

  return <Shell><StudySessionHeader progress={((i+1)/questions.length)*100} label={`${i+1}/${questions.length}`} onExit={()=>go("home")}/>
    {resumeNotice&&<div className="resumeBanner"><b>↻ Treino retomado</b><span>As respostas anteriores desta sessão foram preservadas.</span></div>}
    <p className="questionContext">{theme(cfg.themeId).short}{q.focus&&<> · {q.focus}</>}</p>
    <details className="focusDisclosure"><summary>ⓘ Sobre esta pergunta</summary><div className="questionMeta"><span>{q.cognitive} · nível {q.difficulty}</span>{q.generated&&<span>Números novos a cada vez · a resposta é verificada automaticamente</span>}</div></details>
    <h2>{q.q}</h2>
    {q.practiceOnly?<PracticeResponse question={q} value={sel} onChange={answer} feedback={fb}/>:<QuestionOptions q={q} sel={sel} fb={fb} answer={answer}/>}
    {fb&&!q.practiceOnly&&<div data-feedback-start className={"feedback answerFeedback "+(fb.correct?"good":"bad")}><b>{fb.correct?"✓ Muito bem!":"Não é essa."}</b><span>{fb.correct?conciseMathExplanation(q.sol):<>A resposta correta é:<strong>{q.o[q.a]}</strong>{q.sol&&<small>{conciseMathExplanation(q.sol)}</small>}</>}</span></div>}
    {fb&&<ReportButton item={q} s={s} setS={setS}/>}
    <div className="questionActionBar">{!fb?<button className="primary" disabled={!isResponseAnswered(q,sel)} onClick={submitAnswer}>Responder</button>:<button className="primary" onClick={next}>Próxima pergunta</button>}</div>
    <button className="pauseLink" onClick={()=>go("home")}>Guardar e continuar depois</button>
  </Shell>
}

function Progress({s,go}){
  const scopedThemes=academicScopeThemes(s.profile);
  const allowedYears=["10.º","11.º","12.º"].filter(y=>scopedThemes.some(t=>t.year===y));
  const preferredYear=["10.º","11.º","12.º"].includes(s.profile?.schoolYear)&&allowedYears.includes(s.profile.schoolYear)
    ?s.profile.schoolYear
    :(allowedYears.at(-1)||"10.º");
  const [year,setYear]=useState(preferredYear);
  useEffect(()=>{if(!allowedYears.includes(year))setYear(preferredYear)},[s.profile?.schoolYear]);
  const scopeIds=new Set(scopedThemes.map(t=>t.id));
  const hypotheses=allLearningHypotheses(s,8).filter(h=>scopeIds.has(h.targetThemeId));
  const activeHypotheses=hypotheses.filter(h=>h.active);
  const closedHypotheses=hypotheses.filter(h=>!h.active).slice(0,3);
  const overview=measuredThemes(s).sort((a,b)=>(scopedThemeScore(s,b.id).domain??0)-(scopedThemeScore(s,a.id).domain??0)).slice(0,5);
  const index=prepIndex(s);
  return <Shell className="wideStudentShell progressPage"><StudentTop s={s} go={go}/><div className="sectionIntro progressIntro"><div className="mobileMainTitle"><p className="eyebrow">PROGRESSO</p><h1>Como estás a evoluir.</h1><Apronso className="mobileHeadingApronso" pose="progress" alt="Apronso acompanha o teu progresso"/></div></div>
    <div className="progressHero"><div><small>PREPARAÇÃO</small><b>{index??"—"}<em>/100</em></b><div className="bar"><i style={{width:(index??0)+"%"}}/></div><span>Índice parcial</span></div><p><small>OBJETIVO</small><b>{s.goal} valores</b><span>O índice não prevê a tua nota de exame.</span></p></div>
    {overview.length>0&&<div className="progressOverview">{overview.map(t=>{const score=scopedThemeScore(s,t.id);return <div key={t.id}><span>{t.short}</span><div className="bar"><i style={{width:(score.domain??0)+"%"}}/></div><b>{score.domain??"—"}</b></div>})}</div>}
    <div className="progressActions"><button className="secondary" onClick={()=>go("curriculumSettings")}>Atualizar matéria dada</button><button className="secondary" onClick={()=>go("profileSettings")}>Ano e percurso escolar</button></div>
    <FriendsBetaDisclaimer s={s} compact/>
    <details className="progressDetails"><summary>Ver detalhe por matéria →</summary>
    <p className="muted">Consulta Domínio, Certeza e evidência quando precisares de perceber melhor o resultado.</p>
    <div className="chips">{allowedYears.map(y=><button key={y} className={year===y?"sel":""} onClick={()=>setYear(y)}>{y}</button>)}</div>

    {hypotheses.length>0&&<div className="hypothesisPanel"><div><small>O QUE A APP ESTÁ A ACOMPANHAR</small><h3>Pontos a confirmar</h3></div>
      {activeHypotheses.length>0?<>{activeHypotheses.slice(0,5).map(h=><div className={"hypothesisRow lifecycle-"+h.lifecycleStatus} key={h.key}>
        <span>{h.icon}</span>
        <div><b>{h.targetFocus||theme(h.targetThemeId)?.short}</b><small>{
          h.lifecycleStatus==="probable_prerequisite"
            ?`Base provável: ${h.prerequisiteFocus||theme(h.prerequisiteThemeId)?.short}. Vamos confirmar se continua a bloquear esta competência.`
            :h.lifecycleStatus==="probable_target"
              ?`A base ${h.prerequisiteFocus||theme(h.prerequisiteThemeId)?.short} tem respondido melhor; a dificuldade parece mais específica do alvo.`
              :h.lifecycleStatus==="ambiguous"
                ?"A evidência aponta em direções diferentes. A app não vai fingir que já sabe a causa."
                :`Ainda estamos a investigar se ${h.prerequisiteFocus||theme(h.prerequisiteThemeId)?.short} explica parte da dificuldade.`
        }</small><em className="hypothesisLifecycleLabel">{h.label}</em></div>
        <em>{h.observations} {h.observations===1?"verificação":"verificações"}</em>
      </div>)}</>:<div className="memoryQuiet"><b>Sem hipóteses ativas neste momento.</b><span>A app continua a observar o teu desempenho e reabre uma hipótese se surgirem novas contradições.</span></div>}

      {closedHypotheses.length>0&&<details className="closedHypotheses"><summary>Ver memória recente resolvida/desatualizada ({closedHypotheses.length})</summary>
        {closedHypotheses.map(h=><div className={"hypothesisRow closed lifecycle-"+h.lifecycleStatus} key={h.key}>
          <span>{h.icon}</span><div><b>{h.targetFocus||theme(h.targetThemeId)?.short}</b><small>{h.lifecycleStatus==="resolved"
            ?(h.resolutionReason||"A evidência recente permitiu fechar esta hipótese.")
            :"Passou demasiado tempo sem nova evidência causal. Não influencia a Missão até surgir um novo sinal."}</small><em className="hypothesisLifecycleLabel">{h.label}</em></div>
          <em>{h.reopenCount?`${h.reopenCount} reab.`:""}</em>
        </div>)}
      </details>}

      <p>Estes sinais podem mudar com novas respostas. <b>Não são conclusões definitivas.</b></p>
    </div>}

    {scopedThemes.filter(t=>t.year===year).map(t=>{
      const v=scopedThemeScore(s,t.id),has=v.domain!==null;
      return <div className={"prog "+(!has?"unmeasured":"")} key={t.id}>
        <div className="progHead"><b>{t.short}</b><small>{t.name}</small></div>
        {has?<>
          <span>Domínio estimado: {v.domain}/100</span><div className="bar"><i style={{width:v.domain+"%"}}/></div>
          <div className="certaintyRow"><span>Certeza do Apronso</span><b>{certaintyLabel(v.conf,v.evidence.length)}</b><small>{certaintyHelp(v.conf,v.evidence.length)}</small></div>
          <div className="evidenceMeta">{new Set(v.evidence.map(e=>e.signature)).size} evidências independentes · {new Set(v.evidence.map(e=>e.cognitive)).size} tipos de raciocínio</div>
          <div className="focusMap"><b>Competências dentro deste tema</b>{focusRows(s,t.id).filter(f=>f.questionCount>0).map(f=><div key={f.focus} className={f.domain===null?"unknown":""}><span>{f.focus}</span><div className="focusMiniBar"><i style={{width:(f.domain??0)+"%"}}/></div><strong>{f.domain??"—"}</strong><small>{f.domain===null?"Sem evidência":certaintyLabel(f.conf,f.evidence.length)}</small></div>)}</div>
        </>:<div className="noEvidence"><b>Ainda sem estimativa</b><span>A app vai recolher evidência quando esta área se tornar relevante.</span></div>}
      </div>
    })}</details>
    <details className="progressHelp"><summary>ⓘ Como interpretar o teu progresso</summary>
      <div className="notice"><b>Domínio ≠ Certeza do Apronso</b><span><b>Domínio</b> é quanto a app estima que sabes. <b>Certeza do Apronso</b> é quão segura está dessa estimativa. Não mede a tua autoconfiança.</span></div>
      <div className="notice"><b>Variantes não contam como “provas novas” infinitas</b><span>Se responderes várias vezes ao mesmo molde com números diferentes, a app reconhece que são semanticamente semelhantes e reduz o peso dessas repetições na Certeza.</span></div>
    </details>
    <StudentNav active="progress" go={go}/>
  </Shell>
}

function Exams({s,go,startMini,resumePending}){
  const pausedExamDraft=typeof window!=="undefined"?loadSessionDraft(s.betaMode||"internal","exam"):null;
  const last=s.lastExam;
  const miniQuestions=buildMiniExam(s,MATH_MINI_EXAM_QUESTIONS);
  const miniAvailable=miniQuestions.length;
  const miniReady=miniAvailable>=MATH_MINI_EXAM_QUESTIONS;
  const miniConstructed=miniQuestions.filter(isConstructedResponse).length;
  const miniSelection=miniQuestions.length-miniConstructed;
  const miniYears=[...new Set(miniQuestions.map(q=>theme(q.themeId)?.year).filter(Boolean))];
  // Como em Português: 12.º ano ou quem já terminou o secundário (p. ex. para melhorar nota).
  const fullExamYear=["12.º","Já terminei o secundário"].includes(s.profile?.schoolYear);
  return <Shell className="wideStudentShell examHub"><StudentTop s={s} go={go}/><div className="sectionIntro"><div className="mobileMainTitle"><h1>Exames <small className="examCode">· prova 635</small></h1><Apronso className="mobileHeadingApronso" pose="crossed" alt=""/></div></div>
    <FriendsBetaDisclaimer s={s} compact/>
    {pausedExamDraft&&<div className="pausedSession"><div><PausedActivityEyebrow kind={pausedExamDraft.kind}/><b>{pausedExamDraft.kind==="mini_exam"?"Mini-exame de Matemática A":pausedExamDraft.kind==="training"?"Treino Livre de Matemática A":pausedExamDraft.kind==="diagnostic"?"Diagnóstico de Matemática A":(pausedExamDraft.plan?.focus||"Missão de hoje")}</b><div className="missionCardMeta"><PausedSessionMeta position={pausedExamDraft.kind==="training"?pausedPosition(pausedExamDraft.i,pausedExamDraft.questions?.length):null}/></div></div><button onClick={()=>resumePending?resumePending():go(draftScreen(pausedExamDraft)||"home")}>Continuar sessão</button></div>}
    <button className="exam examAction" disabled={!miniReady||!!pausedExamDraft} onClick={()=>miniReady&&!pausedExamDraft&&startMini()}>
      <div><b>⚡ Mini-exame misto</b><span>{miniReady?`${miniSelection} seleção + ${miniConstructed} construção · ~25–30 min · ${miniYears.join(" · ")}`:`${miniAvailable}/${MATH_MINI_EXAM_QUESTIONS} questões elegíveis neste modo`}</span></div><strong>{miniReady&&!pausedExamDraft?"Começar →":"🔒"}</strong>
    </button>
    {!miniReady&&<div className="notice warning"><b>Mini-exame protegido</b><span>Ainda não há perguntas suficientes para montar este Mini-exame de 12 itens. Não o completamos com perguntas por rever só para chegar ao número.</span></div>}
    {last&&<div className="lastExam"><div><small>ÚLTIMO MINI-EXAME</small><b>{examScoreLabel(last)}</b></div><span>{last.earnedPoints!==undefined?`${String(last.earnedPoints).replace(".",",")}/${last.maxPoints} pontos${last.reviewRequired?" confirmados":""}`:`${last.correctCount}/${last.total} corretas`}</span></div>}
    {/* Exames Completos (2026-12-04): cobrem 10.º–12.º, por isso só no 12.º ano. */}
    {fullExamYear?MATH_FULL_EXAM_MODELS.map(model=>{
      const draft=typeof window!=="undefined"&&hasMathFullExamDraft(model.id);
      return <button key={model.id} className="exam examAction mathFullExamAction" onClick={()=>go(model.screen)}>
        <div><b>⏱️ {model.label}</b><span>{draft?"Em pausa · o relógio está parado e as respostas estão guardadas":"18 itens · 200 pontos · 150 min + 30 min de tolerância · 10.º · 11.º · 12.º"}</span></div><strong>{draft?"Continuar →":"Começar →"}</strong>
      </button>;
    }):<button className="exam examAction mathFullExamAction" disabled>
      <div><b>⏱️ Exames Completos · {MATH_FULL_EXAM_MODELS.length} modelos</b><span>Disponíveis no 12.º ano: cobrem a matéria dos três anos.</span></div><strong>🔒</strong>
    </button>}
    <p className="examSoon">🔒 Em breve: exames oficiais.</p>
    <details className="progressHelp"><summary>ⓘ Como funciona um exame?</summary><div className="notice"><span>Não dou pistas durante as perguntas; no fim, vês o resultado e revês as respostas. Não há feedback pergunta a pergunta: o resultado só aparece no fim e conta mais para o teu plano do que uma Missão. Não é uma previsão da tua nota no Exame Nacional.</span></div></details><StudentNav active="train" go={go}/>
  </Shell>
}

function MiniExamIntro({session,go}){
  if(!session?.questions?.length)return <Shell><Back go={go} to="exams"/><h1>Ainda não existem perguntas suficientes.</h1></Shell>;
  const years=[...new Set(session.questions.map(q=>theme(q.themeId).year))];
  const constructed=session.questions.filter(isConstructedResponse).length;
  const selection=session.questions.length-constructed;
  const maxPoints=session.questions.reduce((sum,q)=>sum+(q.points||0),0);
  return <Shell><Back go={go} to="exams"/><Logo/><p className="eyebrow">MINI-EXAME</p>
    <h1>Agora é prova. O feedback fica para o fim.</h1>
    <p className="muted">Este Mini-exame combina seleção e resposta construída, aproximando o treino do formato real da prova.</p>
    <div className="examIntroGrid">
      <div><span>📝</span><b>{selection} seleção + {constructed} construção</b><small>{maxPoints} pontos · ponderação 30/70</small></div>
      <div><span>⏱</span><b>~25–30 min</b><small>12 itens · podes avançar ao teu ritmo</small></div>
      <div><span>📚</span><b>{years.join(' · ')}</b><small>Cobertura transversal</small></div>
    </div>
    <div className="notice"><b>Regras do Mini-exame</b><span>Podes voltar atrás e alterar respostas antes de entregar. Nas respostas construídas, desenvolve a resolução etapa a etapa: cada uma tem cotação própria. Não mostramos a correção durante a prova.</span></div>
    <button className="primary" onClick={()=>go("miniExamRun")}>Começar Mini-exame</button>
  </Shell>
}

function MathWritingBar({inputRef,value,onChange,multiline=true}){
  function insert(text){
    const field=inputRef.current;if(!field)return;
    const next=insertMathText(value,field.selectionStart,field.selectionEnd,text);
    onChange(next.value);
    window.requestAnimationFrame(()=>{field.focus();field.setSelectionRange(next.cursor,next.cursor);});
  }
  const keys=[["/","Fração"],["²","Quadrado"],["³","Cubo"],["^","Potência"],["√(","Raiz quadrada"],["π","Pi"],["(","Abrir parênteses"],[")","Fechar parênteses"],["×","Multiplicar"],["−","Subtrair"],["=","Igual"],["≠","Diferente"],["≤","Menor ou igual"],["≥","Maior ou igual"],["∞","Infinito"],["′","Derivada"],["\n","Nova linha"]];
  return <div className="mathWritingBar" role="group" aria-label="Símbolos matemáticos">{keys.filter(([symbol])=>multiline||symbol!=="\n").map(([symbol,label])=><button type="button" key={label} aria-label={label} title={label} onMouseDown={event=>event.preventDefault()} onClick={()=>insert(symbol)}>{symbol==="\n"?"↵":symbol}</button>)}</div>;
}

function PracticeResponse({question,value,onChange,feedback,guided=false}){
  const steps=question.response.steps;
  return <div className="practiceResponse">
    <p className="muted">{guided?"Vamos construir a resolução por etapas. Em cada etapa basta o que é pedido; se escreveres mais passos, também contam, desde que estejam certos. Este exercício guiado serve para praticar e não altera o teu domínio.":"Escreve a resolução ao teu ritmo. Podes pedir uma pista antes de responder."}</p>
    <fieldset disabled={!!feedback} className="practiceFields">
      {guided?<div className="constructedResponse">{steps.map(row=><label key={row.id} htmlFor={`practice-${question.id}-${row.id}`}>
        <b>{row.label}</b>
        <textarea id={`practice-${question.id}-${row.id}`} rows={2} maxLength={2000} value={value?.steps?.[row.id]||""} onChange={event=>onChange({steps:{...(value?.steps||{}),[row.id]:event.target.value}})} placeholder="Escreve esta etapa da resolução"/>
      </label>)}</div>:<>
        <ConstructedResponseField question={question} value={value} onChange={onChange}/>
        {!feedback&&<details className="focusDisclosure"><summary>Preciso de uma pista</summary><p>Organiza o raciocínio nestes passos:</p><ol>{steps.map(row=><li key={row.id}>{row.label.replace(/^\d+\.\s*/,"")}</li>)}</ol></details>}
      </>}
    </fieldset>
    {feedback&&<div data-feedback-start className="notice"><b>{feedback.reviewRequired?"Avaliação incompleta":feedback.correct?"Muito bem!":feedback.points>0?"Tens etapas corretas":"Vamos rever a resolução"}</b>
      {feedback.points===feedback.maxPoints&&<p>{feedback.points}/{feedback.maxPoints} pontos</p>}
      <ScoreLossExplanation result={feedback} detailsProvided/>
      {feedback.errorDiagnosis&&feedback.errorDiagnosis.code!=="correct_or_near_correct"&&<p><b>{feedback.errorDiagnosis.label}:</b> {feedback.errorDiagnosis.message}</p>}
      <div className="stepResults">{feedback.stepResults.map(row=><div key={row.stepId} className={row.status==="needs_review"?"unverified":row.correct?"correct":"incorrect"}><span>{row.status==="needs_review"?"?":row.correct?"✓":"×"}</span><div><b>{row.label} · {row.status==="needs_review"?"Por classificar":`${row.points}/${row.maxPoints} pontos`}</b><small>{stepFeedback(row)}</small>{!row.correct&&<small>Exemplo: {row.expected}</small>}</div></div>)}</div>
      <details><summary>Ver resolução completa</summary><p>{question.sol}</p></details>
    </div>}
  </div>;
}

function ConstructedResponseField({question,value,onChange}){
  const inputRef=useRef(null);
  const spec=question.response;
  if(spec.type==="completion")return <div className="completionResponse">
    <p className="muted">Cada espaço tem o mesmo peso. Podes mudar ou limpar as escolhas até entregares.</p>
    {spec.blanks.map(blank=><label key={blank.id} htmlFor={`${question.id}-${blank.id}`}>
      <span>{blank.label}</span>
      <select id={`${question.id}-${blank.id}`} value={Number.isInteger(value?.[blank.id])?value[blank.id]:""} onChange={event=>{
        const next={...(value&&typeof value==="object"?value:{})};
        if(event.target.value==="")delete next[blank.id];else next[blank.id]=Number(event.target.value);
        onChange(next);
      }}>
        <option value="">Escolhe uma opção</option>
        {blank.options.map((option,index)=><option key={index} value={index}>{option}</option>)}
      </select>
    </label>)}
    <small>{completionFilledCount(question,value)}/{spec.blanks.length} espaços preenchidos · {question.points} pontos</small>
  </div>;
  if(spec.type==="stepwise"){
    const legacySteps=value&&typeof value==="object"?spec.steps.map(row=>value.steps?.[row.id]).filter(Boolean).join("\n"):"";
    const answer=typeof value==="string"?value:typeof value?.working==="string"?value.working:legacySteps;
    return <div className="constructedResponse stepwiseResponse">
      <div className="constructedHeading"><b>Resolução por etapas</b><span>{question.points} pontos · pontuação parcial</span></div>
      <label htmlFor={`working-${question.id}`}><b>Escreve a tua resolução completa</b></label>
      <textarea
        ref={inputRef}
        maxLength={8000}
        id={`working-${question.id}`}
        value={answer}
        placeholder={"Apresenta os cálculos e a conclusão.\nUsa uma linha nova para cada etapa."}
        onChange={event=>onChange(event.target.value)}
        aria-describedby={`working-help-${question.id}`}
      />
      <MathWritingBar inputRef={inputRef} value={answer} onChange={onChange}/>
      <small id={`working-help-${question.id}`} className="workingHint"><b>Dica de escrita:</b> carrega em Enter sempre que avançares para uma nova etapa. Assim conseguimos analisar melhor o teu raciocínio e atribuir pontuação parcial.</small>
    </div>;
  }
  return <div className="constructedResponse">
    <label htmlFor={`response-${question.id}`}><b>{spec.label}</b><span>{question.points} pontos · resposta construída</span></label>
    <input
      ref={inputRef}
      id={`response-${question.id}`}
      inputMode={spec.type==="numeric"?"decimal":"text"}
      autoComplete="off"
      value={typeof value==="string"?value:""}
      placeholder={spec.placeholder}
      onChange={event=>onChange(event.target.value)}
      aria-describedby={`response-help-${question.id}`}
    />
    <MathWritingBar inputRef={inputRef} value={typeof value==="string"?value:""} onChange={onChange} multiline={false}/>
    <small id={`response-help-${question.id}`}>{spec.type==="fraction"?"Escreve uma fração, por exemplo 1/2. Frações equivalentes são corrigidas matematicamente.":"Podes usar vírgula ou ponto nos números decimais."}</small>
  </div>;
}

function MiniExamRun({session,setSession,go}){
  if(!session?.questions?.length)return <Shell><Back go={go} to="exams"/><h1>Sessão indisponível.</h1></Shell>;
  const i=session.current||0,q=session.questions[i],answer=session.answers[i];
  function setAnswer(value){
    const answers=[...session.answers];answers[i]=value;setSession({...session,answers});
  }
  function move(n){setSession({...session,current:Math.max(0,Math.min(session.questions.length-1,n))})}
  function toggleMarked(){const marked=session.markedForReview||[];setSession({...session,markedForReview:marked.includes(q.id)?marked.filter(id=>id!==q.id):[...marked,q.id]})}
  return <Shell>
    <StudySessionHeader progress={((i+1)/session.questions.length)*100} label={`${i+1}/${session.questions.length}`} onExit={()=>go("home")}/>
    <p className="questionContext">{theme(q.themeId).short}</p>
    <details className="focusDisclosure"><summary>ⓘ Sobre esta pergunta</summary><div className="questionMeta"><span>{q.cognitive} · nível {q.difficulty}</span><span>{q.points} pontos · {isConstructedResponse(q)?"resposta construída":"seleção"}</span></div></details>
    <h2>{q.q}</h2>
    {responseType(q)==="choice"
      ?<div className="opts examOpts">{q.o.map((x,n)=><button key={`${q.id}-${n}`} className={answer===n?"sel":""} onClick={()=>setAnswer(n)}><b>{String.fromCharCode(65+n)}</b>{x}</button>)}</div>
      :<ConstructedResponseField question={q} value={answer} onChange={setAnswer}/>}
    <button type="button" className={"examMarkButton "+((session.markedForReview||[]).includes(q.id)?"is-marked":"")} onClick={toggleMarked}>{(session.markedForReview||[]).includes(q.id)?"★ Marcada para rever":"☆ Marcar para rever"}</button>
    <div className="examNav questionActionBar">
      <button className="secondary small" disabled={i===0} onClick={()=>move(i-1)}>← Anterior</button>
      <button className="primary small" disabled={!isResponseAnswered(q,answer)} onClick={()=>i<session.questions.length-1?move(i+1):go("miniExamReview")}>Responder</button>
    </div>
    {i<session.questions.length-1&&<button className="pauseLink" onClick={()=>move(i+1)}>Saltar por agora</button>}
    <button className="reviewLink" onClick={()=>go("miniExamReview")}>Ver mapa de respostas</button>
    <button className="pauseLink" onClick={()=>go("home")}>Guardar e continuar depois</button>
  </Shell>
}

function MiniExamReview({session,setSession,s,setS,go}){
  const submittingRef=useRef(false);
  if(!session?.questions?.length)return <Shell><Back go={go} to="exams"/><h1>Sessão indisponível.</h1></Shell>;
  const unanswered=session.questions.filter((q,i)=>!isResponseAnswered(q,session.answers[i])).length;
  const markedForReview=session.markedForReview||[];
  function jump(i){setSession({...session,current:i});go("miniExamRun")}
  function submit(){
    if(submittingRef.current)return;
    submittingRef.current=true;

    if(!claimSessionCompletion(session.sessionId)){
      clearSessionDraft(s.betaMode||"internal","exam");
      go("miniExamResult");
      return;
    }

    const elapsed=Math.max(1,Math.round((Date.now()-session.startedAt)/1000));
    let updated=applyMiniExam(s,session.questions,session.answers,elapsed);
    const sessions=[...(updated.betaSessions||[])];
    const openIdx=[...sessions].map(x=>x.kind==="mini_exam"&&!x.finishedAt).lastIndexOf(true);
    if(openIdx>=0)sessions[openIdx]=sessionFinish(sessions[openIdx],{score20:updated.lastExam?.score20,total:session.questions.length});
    updated={
      ...updated,
      lastExam:updated.lastExam?{...updated.lastExam,completionId:session.sessionId||null}:updated.lastExam,
      examHistory:(updated.examHistory||[]).map((x,i,arr)=>i===arr.length-1?{...x,completionId:session.sessionId||null}:x),
      betaSessions:sessions,
      betaEvents:[...(updated.betaEvents||[]),betaEvent("mini_exam_finished",{sessionId:session.sessionId||null,score20:updated.lastExam?.score20,total:session.questions.length})]
    };
    const activityAt=Date.now();
    updated=recordStudyActivity(updated,{
      kind:"mini_exam",
      subjectId:"math-a",
      xpEarned:effortXp("mini_exam",{total:updated.lastExam?.total||0,answered:updated.lastExam?.answeredCount??updated.lastExam?.total??0}),
      sessionId:session.sessionId||updated.lastExam?.completionId||null,
      at:activityAt
    });
    updated=recordCompetitiveActivity(updated,{
      kind:"mini_exam",
      subjectId:"math-a",
      total:session.questions.length,
      sessionId:session.sessionId||updated.lastExam?.completionId||null,
      at:activityAt
    });
    updated=refreshLearningHypotheses(updated,activityAt);
    clearSessionDraft(s.betaMode||"internal","exam");
    setS(updated);go("miniExamResult");
  }
  return <Shell><Back go={go} to="miniExamRun"/><p className="eyebrow">REVER ANTES DE ENTREGAR</p><h1>Confirma as tuas respostas.</h1>
    <p className="muted">Ainda podes voltar a qualquer questão. A correção só acontece quando entregares.</p>
    <div className="answerMap">{session.questions.map((q,i)=>{const answered=isResponseAnswered(q,session.answers[i]),marked=markedForReview.includes(q.id);return <button key={q.id} className={(answered?"answered ":"empty ")+(marked?"marked":"")} onClick={()=>jump(i)}><b>{i+1}</b><span>{marked?"Marcada para rever":responseType(q)==="completion"?`${completionFilledCount(q,session.answers[i])}/${q.response.blanks.length} espaços preenchidos`:answered?(isConstructedResponse(q)?responseType(q)==="stepwise"?"Resolução escrita":String(session.answers[i]).trim().slice(0,14):String.fromCharCode(65+session.answers[i])):"Por responder"}</span></button>})}</div>
    {markedForReview.length>0&&<div className="notice"><b>{markedForReview.length} {markedForReview.length===1?"questão marcada para rever":"questões marcadas para rever"}</b><span>Usa o mapa para voltar a elas antes de entregar.</span></div>}
    {session.questions.some((q,i)=>responseType(q)==="completion"&&completionFilledCount(q,session.answers[i])<q.response.blanks.length)&&<p className="notice warning">Há espaços por preencher nas perguntas de completamento. Podes voltar à pergunta ou entregar com esses espaços em branco.</p>}
    {unanswered>0&&<div className="notice warning"><b>{unanswered} {unanswered===1?"questão por responder":"questões por responder"}</b><span>Podes entregar assim, mas as não-respostas contam para o resultado. Pedagogicamente recebem um peso ligeiramente menor do que uma resposta explicitamente errada.</span></div>}
    <button className="primary" onClick={submit}>Entregar Mini-exame</button>
  </Shell>
}

function MiniExamResult({s,setS,go}){
  const r=s.lastExam;
  const [fallbackSummary,setFallbackSummary]=useState(null);
  const questions=useMemo(()=>r?.questionIds?.map(questionById).filter(Boolean)||[],[r]);
  useEffect(()=>{
    let live=true;
    if(r&&!r.itemResults)legacyMiniExamPointSummary(questions,r.answers).then(summary=>{if(live)setFallbackSummary(summary)});
    return ()=>{live=false};
  },[r,questions]);
  if(!r)return <Shell><Back go={go} to="exams"/><h1>Ainda não há resultado.</h1></Shell>;
  if(!r.itemResults&&!fallbackSummary)return <Shell><Logo/><p className="muted">A recuperar a avaliação deste Mini-exame…</p></Shell>;
  const itemResults=r.itemResults||fallbackSummary.results;
  const earnedPoints=r.earnedPoints??fallbackSummary.earnedPoints;
  const maxPoints=r.maxPoints??fallbackSummary.maxPoints;
  const mins=Math.floor(r.elapsedSeconds/60),secs=r.elapsedSeconds%60;
  return <Shell><div className="centered completionMoment"><Logo/><Apronso pose="celebrate" className="resultApronso" alt="Apronso celebra o Mini-exame concluído"/><p className="eyebrow">MINI-EXAME CONCLUÍDO</p>
    <h1>{examScoreLabel(r)}</h1>
    {r.reviewRequired&&<p className="notice warning">Avaliação incompleta: {r.pendingPoints} pontos não puderam ser verificados automaticamente. A nota final não está disponível. Consulta os pontos confirmados e a resolução de cada pergunta; as respostas não verificadas não alteraram o teu domínio.</p>}
    <p className="muted"><b>{String(earnedPoints).replace(".",",")}/{maxPoints} pontos{r.reviewRequired?" confirmados":""}</b> · {r.correctCount}/{r.total} itens totalmente corretos · {mins}:{String(secs).padStart(2,'0')}</p>
    <small className="resultDisclaimer">Resultado deste Mini-exame <BrandName/> — não é uma previsão da nota do Exame Nacional.</small></div>
    <FriendsBetaDisclaimer s={s}/>
    <DailyCompletionNote s={s}/>
    <CompetitionXpNote s={s}/>
    <button className="primary" onClick={()=>go("miniExamCompletedReview")}>Rever o Mini-exame</button>

    <div className="examChanges"><h3>O que mudou no teu mapa?</h3>{r.changes.map(c=>{
      const t=theme(c.themeId);
      const beforeLabel=certaintyLabel(c.before.conf,c.before.evidenceCount);
      const afterLabel=certaintyLabel(c.after.conf,c.after.evidenceCount);
      return <div className="examChange" key={c.themeId}><div><b>{t.short}</b><small>Domínio {c.before.domain??'—'} → {c.after.domain}/100</small></div><div><span>Certeza do Apronso</span><strong>{beforeLabel} → {afterLabel}</strong></div></div>
    })}</div>

    <div className="notice"><b>Porque é que esta prova pesa mais?</b><span>Num Mini-exame respondes sem ajuda nem feedback imediato e em contexto misto. Por isso esta evidência tem mais peso do que uma resposta de Missão — mas continua a ser apenas uma parte do teu histórico.</span></div>

    <BetaSessionFeedback s={s} setS={setS} kind="mini_exam"/>
    <button className="primary" onClick={()=>go("home")}>Voltar à Home</button>
    <button className="secondary" onClick={()=>go("exams")}>Área de Exames</button>
  </Shell>
}

function MiniExamCompletedReview({s,setS,go}){
  const r=s.lastExam;
  const [fallbackSummary,setFallbackSummary]=useState(null);
  const questions=useMemo(()=>r?.questionIds?.map(questionById).filter(Boolean)||[],[r]);
  useEffect(()=>{
    let live=true;
    if(r&&!r.itemResults)legacyMiniExamPointSummary(questions,r.answers).then(summary=>{if(live)setFallbackSummary(summary)});
    return ()=>{live=false};
  },[r,questions]);
  if(!r)return <Shell><Back go={go} to="exams"/><h1>Ainda não há um Mini-exame para rever.</h1></Shell>;
  if(!r.itemResults&&!fallbackSummary)return <Shell><Logo/><p className="muted">A recuperar a avaliação deste Mini-exame…</p></Shell>;
  const itemResults=r.itemResults||fallbackSummary.results;
  const rows=questions.map((q,i)=>({q,i,answer:r.answers[i],grade:itemResults[i]||fallbackSummary.results[i]}));

  return <Shell><Back go={go} to="miniExamResult"/><Logo/><p className="eyebrow">REVISÃO DO MINI-EXAME</p>
    <h1>Revê as tuas respostas.</h1>
    <p className="muted">O Mini-exame já terminou e as respostas estão bloqueadas. Aqui podes perceber o que acertaste, o que falhou e como resolver cada pergunta.</p>
    {r.reviewRequired&&<p className="notice warning">A app não conseguiu avaliar toda a resolução. Os pontos apresentados são apenas os confirmados, sem estimativa de nota final. Compara as etapas com a resolução abaixo; não há uma revisão humana pendente.</p>}
    <div className="completedExamSummary"><b>{examScoreLabel(r)}</b><span>{String(r.earnedPoints??fallbackSummary.earnedPoints).replace(".",",")}/{r.maxPoints??fallbackSummary.maxPoints} pontos{r.reviewRequired?" confirmados":""}</span></div>
    <div className="completedExamReview">{rows.map(({q,i,answer,grade})=><details key={q.id} open={grade?.status!=="correct"} className={`reviewItem ${grade?.status||"unanswered"}`}>
      <summary><span>Questão {i+1} · {theme(q.themeId).short}</span><strong>{miniExamReviewItemLabel(grade,q.points)}</strong></summary>
      <div className="reviewItemBody"><h2>{q.q}</h2>
        <div className="reviewAnswer"><small>A tua resposta</small><p>{studentResponseLabel(q,answer)}</p></div>
        {responseType(q)==="completion"&&<div className="stepResults">{q.response.blanks.map(blank=><div key={blank.id} className={answer?.[blank.id]===blank.correct?"correct":"incorrect"}><div><b>{blank.label}</b><small>A tua escolha: {blank.options[answer?.[blank.id]]??"Sem resposta"}</small><small>Resposta correta: {blank.options[blank.correct]}</small></div></div>)}</div>}
        {grade?.errorDiagnosis&&grade.errorDiagnosis.code!=="correct_or_near_correct"&&<div className="notice"><b>{grade.errorDiagnosis.label}</b><span>{grade.errorDiagnosis.message}</span></div>}
        <ScoreLossExplanation result={grade} detailsProvided/>
        {grade?.stepResults?.length
          ?<div className="stepResults">{grade.stepResults.map(row=><div key={row.stepId} className={row.status==="needs_review"?"unverified":row.correct?"correct":"incorrect"}><span>{row.status==="needs_review"?"?":row.correct?"✓":"×"}</span><div><b>{row.label} · {row.status==="needs_review"?`${row.maxPoints} pontos não avaliados`:`${row.points}/${row.maxPoints} pontos`}</b><small>{stepFeedback(row)}</small>{!row.correct&&<small>Exemplo de resposta: {row.expected}</small>}</div></div>)}</div>
          :<div className="reviewAnswer correctAnswer"><small>Resposta correta</small><p>{expectedResponseLabel(q)}</p></div>}
        <div className="reviewResolution"><small>Resolução</small><p>{q.sol||"Ainda não existe uma resolução explicada para esta pergunta."}</p></div>
        <ReportButton item={q} s={s} setS={setS} compact/>
      </div>
    </details>)}</div>
    <button className="primary" onClick={()=>go("home")}>Voltar à Home</button>
    <button className="secondary" onClick={()=>go("exams")}>Área de Exames</button>
  </Shell>;
}


function BetaSessionFeedback({s,setS,kind}){
  const [done,setDone]=useState(false);
  const [clarity,setClarity]=useState(4);
  const [difficultyFit,setDifficultyFit]=useState(4);
  const [usefulness,setUsefulness]=useState(4);
  const [personalization,setPersonalization]=useState(4);
  const [returnIntent,setReturnIntent]=useState(4);
  const [comment,setComment]=useState("");
  const friends=isFriendsBeta(s);
  const segment=currentTesterSegment(s);
  const target=isTargetStudentTester(s);
  const showExperience=friends&&["diagnostic","mission","mini_exam"].includes(kind);

  if(done)return <div className="betaThanks">✓ Feedback guardado. Obrigado por ajudares a melhorar a <BrandName/>.</div>;

  function save(){
    const row={
      id:`fb-${Date.now()}-${Math.random().toString(16).slice(2)}`,
      kind,at:Date.now(),clarity,difficultyFit,usefulness,comment,
      testerSegment:segment||null,
      testerGroup:testerSegmentInfo(segment).group,
      targetTester:target,
      personalization:showExperience?personalization:null,
      returnIntent:showExperience?returnIntent:null
    };
    setS(prev=>({...prev,
      betaFeedback:[...(prev.betaFeedback||[]),row],
      betaEvents:[...(prev.betaEvents||[]),betaEvent("beta_feedback",{
        kind,clarity,difficultyFit,usefulness,
        testerSegment:segment||null,
        targetTester:target,
        personalization:showExperience?personalization:null,
        returnIntent:showExperience?returnIntent:null
      })]
    }));
    setDone(true);
  }

  return <div className="betaFeedback"><b>{friends?"Ajuda-nos a perceber a experiência":"Ajuda-nos a calibrar a beta"}</b>
    <span>1 = fraco · 5 = excelente</span>
    <label>As perguntas foram claras?<input type="range" min="1" max="5" value={clarity} onChange={e=>setClarity(Number(e.target.value))}/><em>{clarity}/5</em></label>
    <label>A dificuldade pareceu adequada?<input type="range" min="1" max="5" value={difficultyFit} onChange={e=>setDifficultyFit(Number(e.target.value))}/><em>{difficultyFit}/5</em></label>
    <label>Esta sessão foi útil?<input type="range" min="1" max="5" value={usefulness} onChange={e=>setUsefulness(Number(e.target.value))}/><em>{usefulness}/5</em></label>
    {showExperience&&<>
      <label>Sentiste que a app reagiu ao que tinhas feito antes?<input type="range" min="1" max="5" value={personalization} onChange={e=>setPersonalization(Number(e.target.value))}/><em>{personalization}/5</em></label>
      <label>{target?"Se estivesses a estudar para o exame, voltarias amanhã?":"Se fosses aluno hoje, achas que isto daria vontade de voltar no dia seguinte?"}<input type="range" min="1" max="5" value={returnIntent} onChange={e=>setReturnIntent(Number(e.target.value))}/><em>{returnIntent}/5</em></label>
    </>}
    <textarea placeholder={friends?"O que te fez gostar, hesitar ou ter vontade de sair?":"Comentário opcional"} value={comment} onChange={e=>setComment(e.target.value)}/>
    <button onClick={save}>Enviar feedback</button>
  </div>
}

function ReportButton({item,s,setS,compact=false}){
  return <ContentReportButton item={item} s={s} setS={setS} subjectId="math-a" compact={compact}/>;
}


function QuestionOptions({q,sel,fb,answer}){
  return <div className="opts">{q.o.map((x,n)=><button key={`${q.id}-${n}`}
    className={answerOptionState({index:n,selectedIndex:sel,correctIndex:q.a,submitted:!!fb})}
    disabled={!!fb}
    onClick={()=>answer(n)}><b>{String.fromCharCode(65+n)}</b>{x}</button>)}</div>
}
