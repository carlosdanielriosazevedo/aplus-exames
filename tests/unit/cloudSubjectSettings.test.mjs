import {describe,expect,it} from "vitest";
import {studentStateForCloud,mergeStudentCloudState} from "../../app/lib/cloud.js";
import {safeCloudMerge} from "../../app/lib/cloudStateMerge.js";
import {decideSync} from "../../app/lib/cloudAutosync.js";
import {validateCloudWrite} from "../../app/lib/server/cloud-state-validation.js";
import {validateCloudSnapshot} from "../../app/lib/cloudSnapshotValidation.js";
import {subjectSettingsForCloud,mergeSubjectSettings} from "../../app/lib/cloudSubjectSettings.js";
import {onboardingResumeScreen,screenAfterSignIn} from "../../app/lib/subjectWorkspace.js";

// Auditoria de lançamento (2026-12-01): a configuração por disciplina e o ano escolar
// já indicado viajam com a conta. Dados sintéticos; nenhum dado real de alunos.
const NOW=Date.UTC(2026,11,1,10);
const PT_UNITS=["pt-10-leitura-informacao","pt-10-gramatica-classes"];
const FQ_UNITS=["fqa-10-elementos","fqa-10-energia"];

function deviceA(){
  return {
    goal:16,xp:240,streak:3,diagnosticDone:true,diagnosticAnswers:8,
    profile:{schoolYear:"11.º",recentGrade:14,examTiming:"nextYear",syllabus:"most",optionalTopics:[],taughtSubtopicIds:["10-funcoes:zeros"]},
    selectedSubjectIds:["math-a","portuguese","physics-chemistry-a"],activeSubjectId:"portuguese",
    onboardingSharedProfileDone:true,
    subjectSettings:{
      "math-a":{profileConfigured:true,curriculumConfigured:true,recentGrade:14,examTiming:"nextYear",goal:16},
      portuguese:{profileConfigured:true,curriculumConfigured:true,recentGrade:13,examTiming:"nextYear",goal:15,taughtUnitIds:PT_UNITS,taughtDomains:["leitura","gramatica"],
        // Só deste dispositivo: nunca sobem.
        selectedMiniExamId:"mini-1",miniExamDraftOptionOrder:2,
        miniExamDraft:{examId:"mini-1",index:2,itemIds:["PT639-FND-001"],answers:{"PT639-FND-001":"texto do aluno"}}},
      "physics-chemistry-a":{profileConfigured:true,curriculumConfigured:true,recentGrade:12,examTiming:"nextYear",goal:14,taughtUnitIds:FQ_UNITS}
    },
    subjectProgress:{portuguese:{subjectId:"portuguese",version:4,diagnosticDone:true,diagnosticCompletedAt:NOW-1000,sessions:[],missionHistory:[],competence:{},errorPatterns:{},errorMemoryVersion:1,lastPosition:null,lastActivityAt:NOW-1000}}
  };
}

// Dispositivo novo depois de entrar: estado inicial, sem progresso.
const freshDevice=()=>({goal:17,xp:0,streak:0,diagnosticDone:false,selectedSubjectIds:[],activeSubjectId:null,subjectProgress:{}});

describe("configuração por disciplina na cópia da conta",()=>{
  it("sobe só os campos de configuração (sem rascunhos de provas)",()=>{
    const payload=studentStateForCloud(deviceA());
    expect(payload.onboardingSharedProfileDone).toBe(true);
    expect(payload.subjectSettings.portuguese).toEqual({profileConfigured:true,curriculumConfigured:true,recentGrade:13,examTiming:"nextYear",goal:15,taughtUnitIds:PT_UNITS,taughtDomains:["leitura","gramatica"]});
    expect(payload.subjectSettings["physics-chemistry-a"].taughtUnitIds).toEqual(FQ_UNITS);
    expect(JSON.stringify(payload)).not.toContain("miniExamDraft");
    expect(JSON.stringify(payload)).not.toContain("texto do aluno");
    expect(JSON.stringify(payload)).not.toContain("selectedMiniExamId");
  });

  it("o servidor aceita a nova cópia e recusa rascunhos ou campos desconhecidos",()=>{
    const payload=studentStateForCloud(deviceA());
    expect(validateCloudWrite({operation:"insert",expectedRevision:0,state:payload}).ok).toBe(true);
    const withDraft={...payload,subjectSettings:{portuguese:{...payload.subjectSettings.portuguese,miniExamDraft:{examId:"mini-1"}}}};
    expect(validateCloudSnapshot(withDraft).ok).toBe(false);
    expect(validateCloudSnapshot({...payload,subjectSettings:{portuguese:{goal:"vinte"}}}).ok).toBe(false);
    expect(validateCloudSnapshot({...payload,onboardingSharedProfileDone:"sim"}).ok).toBe(false);
    // Cópias antigas (sem os campos novos) continuam válidas.
    const {subjectSettings,onboardingSharedProfileDone,...legacy}=payload;
    expect(validateCloudSnapshot(legacy).ok).toBe(true);
  });

  it("dois dispositivos: o segundo recebe a matéria dada, os objetivos e não volta às boas-vindas",()=>{
    const stored=studentStateForCloud(deviceA());
    const remote={revision:7,state_json:stored,last_device_id:"device-a"};
    const local=freshDevice();
    const decision=decideSync({state:local,payload:studentStateForCloud(local),accountId:"account-1",remote,pendingAssessment:false});
    expect(decision.action).toBe("apply_remote");
    const applied=mergeStudentCloudState(local,remote.state_json);
    expect(applied.onboardingSharedProfileDone).toBe(true);
    expect(applied.selectedSubjectIds).toEqual(["math-a","portuguese","physics-chemistry-a"]);
    expect(applied.subjectSettings.portuguese.taughtUnitIds).toEqual(PT_UNITS);
    expect(applied.subjectSettings.portuguese.goal).toBe(15);
    expect(applied.subjectSettings["physics-chemistry-a"].taughtUnitIds).toEqual(FQ_UNITS);
    expect(applied.subjectSettings["math-a"].curriculumConfigured).toBe(true);
    // A regra de arranque (clientApp): disciplina ativa configurada → Home, não boas-vindas.
    const active=applied.activeSubjectId;
    expect(applied.subjectSettings?.[active]?.profileConfigured===true||applied.onboardingSharedProfileDone===true).toBe(true);
    expect(onboardingResumeScreen(applied)).toBe(null);
  });

  it("avaliação a meio no dispositivo: o progresso da conta espera e o rascunho local fica",()=>{
    const local=deviceA();
    const remote={revision:9,state_json:{...studentStateForCloud(local),xp:400}};
    const decision=decideSync({state:{...local,cloudSync:{accountId:"account-1",baseRevision:3}},payload:studentStateForCloud(local),accountId:"account-1",remote,pendingAssessment:true});
    expect(decision.action).toBe("wait_assessment");
    // Mesmo quando se junta (ex.: depois da prova), os campos só deste dispositivo mantêm-se.
    const merged=mergeStudentCloudState(local,remote.state_json);
    expect(merged.subjectSettings.portuguese.miniExamDraft).toEqual(local.subjectSettings.portuguese.miniExamDraft);
    expect(merged.subjectSettings.portuguese.selectedMiniExamId).toBe("mini-1");
  });

  it("ao aplicar a conta manda nos campos sincronizados; ao juntar, prevalece este dispositivo",()=>{
    const local={subjectSettings:{portuguese:{goal:18,taughtUnitIds:["a"],selectedMiniExamId:"mini-2"}},onboardingSharedProfileDone:false};
    const remote={schema:"aplus-student-state-v8",subjectSettings:{portuguese:{goal:12,taughtUnitIds:["b"],profileConfigured:true},"math-a":{goal:19}},onboardingSharedProfileDone:true};
    const applied=mergeStudentCloudState(local,remote);
    expect(applied.subjectSettings.portuguese).toEqual({goal:12,taughtUnitIds:["b"],profileConfigured:true,selectedMiniExamId:"mini-2"});
    expect(applied.subjectSettings["math-a"]).toEqual({goal:19});
    expect(applied.onboardingSharedProfileDone).toBe(true);
    const merged=safeCloudMerge(local,remote);
    expect(merged.subjectSettings.portuguese).toEqual({goal:18,taughtUnitIds:["a"],profileConfigured:true,selectedMiniExamId:"mini-2"});
    expect(merged.subjectSettings["math-a"]).toEqual({goal:19});
    expect(merged.onboardingSharedProfileDone).toBe(true);
  });

  it("cópias antigas sem configuração não apagam a do dispositivo",()=>{
    const local=deviceA();
    const legacyRemote={schema:"aplus-student-state-v8",xp:500};
    expect(mergeStudentCloudState(local,legacyRemote).subjectSettings.portuguese.taughtUnitIds).toEqual(PT_UNITS);
    expect(mergeStudentCloudState(local,legacyRemote).onboardingSharedProfileDone).toBe(true);
  });

  it("limpa valores fora dos limites em vez de os enviar",()=>{
    expect(subjectSettingsForCloud({portuguese:{goal:40,recentGrade:"",examTiming:"x".repeat(80),taughtUnitIds:["ok",7,"ok"]},"__proto__":{goal:12}}))
      .toEqual({portuguese:{taughtUnitIds:["ok"]}});
    expect(mergeSubjectSettings(null,{portuguese:{goal:15}})).toEqual({portuguese:{goal:15}});
  });
});

describe("recarregar a meio da configuração",()=>{
  const base={subjectOnboardingMode:"initial",onboardingSubjectIds:["portuguese","math-a"],activeSubjectId:"portuguese",selectedSubjectIds:["portuguese","math-a"]};
  it("volta ao perfil, depois à matéria dada da disciplina em configuração",()=>{
    expect(onboardingResumeScreen({...base,subjectSettings:{}})).toBe("onboard");
    expect(onboardingResumeScreen({...base,subjectSettings:{portuguese:{profileConfigured:true}}})).toBe("curriculumOnboard");
    // Segunda disciplina da fila: o ano já foi indicado, falta o perfil desta disciplina.
    expect(onboardingResumeScreen({...base,activeSubjectId:"math-a",onboardingSharedProfileDone:true,subjectSettings:{portuguese:{profileConfigured:true,curriculumConfigured:true}}})).toBe("onboard");
  });
  it("sem configuração em curso não muda nada",()=>{
    expect(onboardingResumeScreen({...base,onboardingSubjectIds:[],subjectOnboardingMode:null})).toBe(null);
    expect(onboardingResumeScreen({...base,subjectSettings:{portuguese:{profileConfigured:true,curriculumConfigured:true}}})).toBe(null);
    expect(onboardingResumeScreen({})).toBe(null);
  });
});

// Teste na app Android (2026-12-11): conta criada pelo «Já tens conta? Entrar»,
// sem disciplinas nem estudo, abria o menu com Matemática A sem perguntar.
describe("ecrã depois de entrar ou criar conta",()=>{
  it("conta vazia vai escolher as disciplinas",()=>{
    expect(screenAfterSignIn({selectedSubjectIds:[],activeSubjectId:null})).toBe("subjectOnboard");
    expect(screenAfterSignIn({})).toBe("subjectOnboard");
  });
  it("com disciplinas escolhidas ou estudo feito, abre o menu",()=>{
    expect(screenAfterSignIn({selectedSubjectIds:["portuguese"],activeSubjectId:"portuguese"})).toBe("home");
    expect(screenAfterSignIn({selectedSubjectIds:[],diagnosticDone:true})).toBe("home");
    expect(screenAfterSignIn({selectedSubjectIds:[],subjectProgress:{portuguese:{sessions:[{id:"s1"}]}}})).toBe("home");
  });
  it("a meio da configuração, volta ao passo em que estava",()=>{
    const state={subjectOnboardingMode:"initial",onboardingSubjectIds:["portuguese"],activeSubjectId:"portuguese",selectedSubjectIds:["portuguese"],subjectSettings:{}};
    expect(screenAfterSignIn(state)).toBe("onboard");
  });
});
