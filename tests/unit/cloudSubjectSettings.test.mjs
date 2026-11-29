// Percurso de cada disciplina (subjectSettings) e perfil comum na cópia da conta.
// Dados sintéticos: nenhum aluno real.
import {describe,expect,it} from "vitest";
import {studentStateForCloud,mergeStudentCloudState} from "../../app/lib/cloud.js";
import {mergeSubjectSettings,safeCloudMerge,subjectSettingsForCloud} from "../../app/lib/cloudStateMerge.js";
import {validateCloudSnapshot} from "../../app/lib/cloudSnapshotValidation.js";
import {validateCloudWrite} from "../../app/lib/server/cloud-state-validation.js";
import {decideSync,markAutosynced} from "../../app/lib/cloudAutosync.js";
import {startScreenWithoutSession} from "../../app/lib/onboardingProgress.js";

const PT_UNITS=["pt-10-leitura","pt-10-gramatica"];
const FQ_UNITS=["fqa-10-q1","fqa-10-f1"];

// Dispositivo A: aluno configurou três disciplinas, fez o diagnóstico de Matemática
// e tem um Mini-exame de Português a meio (com respostas que nunca podem sair daqui).
function deviceA(){
  return {
    schema:undefined,xp:120,streak:2,goal:16,diagnosticDone:true,diagnosticAnswers:8,
    selectedSubjectIds:["math-a","portuguese","physics-chemistry-a"],activeSubjectId:"portuguese",
    onboardingSharedProfileDone:true,
    profile:{schoolYear:"11.º",recentGrade:14,examTiming:"nextYear",optionalTopics:[],taughtSubtopicIds:["10-fun:1"]},
    subjectSettings:{
      "math-a":{profileConfigured:true,curriculumConfigured:true,recentGrade:14,examTiming:"nextYear",goal:16},
      portuguese:{profileConfigured:true,curriculumConfigured:true,recentGrade:13,examTiming:"nextYear",goal:15,taughtUnitIds:PT_UNITS,taughtDomains:["leitura","gramatica"],
        selectedMiniExamId:"pt-mini-1",miniExamDraftOptionOrder:2,
        miniExamDraft:{examId:"pt-mini-1",attemptId:"a1",index:2,answers:{q1:"texto do aluno"},startedAt:1,updatedAt:2}},
      "physics-chemistry-a":{profileConfigured:true,curriculumConfigured:true,recentGrade:12,examTiming:"nextYear",goal:14,taughtUnitIds:FQ_UNITS}
    },
    subjectProgress:{portuguese:{subjectId:"portuguese",version:4,diagnosticDone:false,sessions:[],missionHistory:[],competence:{},errorPatterns:{},lastPosition:null,lastActivityAt:null}},
    missionHistory:[{completionId:"m1",themeId:"10-fun",at:1}]
  };
}

describe("cópia na conta: percurso de cada disciplina",()=>{
  it("leva a matéria dada, os objetivos e o perfil comum, e nunca um Mini-exame a meio",()=>{
    const wire=studentStateForCloud(deviceA());
    expect(wire.onboardingSharedProfileDone).toBe(true);
    expect(wire.subjectSettings.portuguese).toEqual({profileConfigured:true,curriculumConfigured:true,recentGrade:13,examTiming:"nextYear",goal:15,taughtUnitIds:PT_UNITS,taughtDomains:["leitura","gramatica"]});
    expect(wire.subjectSettings["physics-chemistry-a"].taughtUnitIds).toEqual(FQ_UNITS);
    expect(JSON.stringify(wire)).not.toContain("miniExamDraft");
    expect(JSON.stringify(wire)).not.toContain("texto do aluno");
    expect(JSON.stringify(wire)).not.toContain("selectedMiniExamId");
    expect(validateCloudWrite({operation:"insert",expectedRevision:0,state:wire})).toMatchObject({ok:true});
  });

  it("valores inesperados ficam de fora em vez de bloquear toda a sincronização",()=>{
    const wire=studentStateForCloud({subjectSettings:{
      portuguese:{goal:"muito",taughtUnitIds:["ok",7],recentGrade:15},
      "Nao Valido":{goal:15},
      __proto__x:{goal:15}
    }});
    expect(wire.subjectSettings).toEqual({portuguese:{recentGrade:15}});
    expect(validateCloudWrite({operation:"insert",expectedRevision:0,state:wire})).toMatchObject({ok:true});
  });

  it("o servidor recusa chaves fora da lista e valores inválidos, e aceita cópias antigas",()=>{
    const base={schema:"aplus-student-state-v8",xp:0,streak:0};
    expect(validateCloudSnapshot(base).ok).toBe(true);
    expect(validateCloudSnapshot({...base,subjectSettings:{portuguese:{goal:15}},onboardingSharedProfileDone:false}).ok).toBe(true);
    expect(validateCloudSnapshot({...base,subjectSettings:{portuguese:{miniExamDraft:{index:1}}}}).ok).toBe(false);
    expect(validateCloudSnapshot({...base,subjectSettings:{portuguese:{goal:25}}}).ok).toBe(false);
    expect(validateCloudSnapshot({...base,subjectSettings:{"x y":{goal:15}}}).ok).toBe(false);
    expect(validateCloudSnapshot({...base,onboardingSharedProfileDone:"sim"}).ok).toBe(false);
    // Em modo local, o que nunca é enviado (Mini-exame a meio) não invalida o estado.
    expect(validateCloudSnapshot({...base,subjectSettings:deviceA().subjectSettings},{local:true}).ok).toBe(true);
  });
});

describe("dois dispositivos",()=>{
  it("o segundo dispositivo recebe o percurso e abre no menu, não nas boas-vindas",()=>{
    const wire=studentStateForCloud(deviceA());
    const remote={revision:7,state_json:wire};
    const fresh={xp:0};
    const decision=decideSync({state:fresh,payload:studentStateForCloud(fresh),accountId:"conta-a",remote});
    expect(decision.action).toBe("apply_remote");
    let next=mergeStudentCloudState(fresh,remote.state_json);
    next=markAutosynced(next,{accountId:"conta-a",revision:7,payload:studentStateForCloud(next)});
    expect(next.subjectSettings.portuguese.taughtUnitIds).toEqual(PT_UNITS);
    expect(next.subjectSettings.portuguese.goal).toBe(15);
    expect(next.subjectSettings["physics-chemistry-a"].taughtUnitIds).toEqual(FQ_UNITS);
    expect(next.onboardingSharedProfileDone).toBe(true);
    expect(next.subjectSettings.portuguese.miniExamDraft).toBeUndefined();
    // Recarregar: Português ainda sem diagnóstico, mas configurado → menu.
    expect(startScreenWithoutSession(next)).toBe("home");
    // Sem a correção (cópia sem estes campos) o mesmo aluno caía nas boas-vindas.
    const legacy={...wire};delete legacy.subjectSettings;delete legacy.onboardingSharedProfileDone;
    const unbound=mergeStudentCloudState(fresh,legacy);
    expect(startScreenWithoutSession(unbound)).toBe("welcome");
    // Conta já ligada com cópia antiga: quem já estudou também não volta às boas-vindas.
    const bound=markAutosynced(unbound,{accountId:"conta-a",revision:7,payload:studentStateForCloud(unbound)});
    expect(startScreenWithoutSession(bound)).toBe("home");
  });

  it("aplicar a conta não toca no Mini-exame a meio deste dispositivo",()=>{
    const local=deviceA();
    const remote={...studentStateForCloud(local),subjectSettings:{portuguese:{goal:18,taughtUnitIds:["pt-11-leitura"]}}};
    const merged=mergeStudentCloudState(local,remote);
    expect(merged.subjectSettings.portuguese.goal).toBe(18);
    expect(merged.subjectSettings.portuguese.taughtUnitIds).toEqual(["pt-11-leitura"]);
    expect(merged.subjectSettings.portuguese.miniExamDraft).toEqual(local.subjectSettings.portuguese.miniExamDraft);
    expect(merged.subjectSettings["physics-chemistry-a"]).toEqual(local.subjectSettings["physics-chemistry-a"]);
  });

  it("com avaliação em curso continua a esperar (a regra não enfraquece)",()=>{
    const local=markAutosynced(deviceA(),{accountId:"conta-a",revision:3,payload:studentStateForCloud(deviceA())});
    const remote={revision:9,state_json:{...studentStateForCloud(deviceA()),subjectSettings:{portuguese:{goal:19}}}};
    const decision=decideSync({state:local,payload:studentStateForCloud(local),accountId:"conta-a",remote,pendingAssessment:true});
    expect(decision.action).toBe("wait_assessment");
  });

  it("quando os dois lados mudaram: vale o deste dispositivo e a conta completa o que falta",()=>{
    const local={subjectSettings:{portuguese:{goal:15,miniExamDraft:{index:1}}},onboardingSharedProfileDone:false};
    const remote={subjectSettings:{portuguese:{goal:18,taughtUnitIds:PT_UNITS},"math-a":{goal:17}},onboardingSharedProfileDone:true};
    const merged=safeCloudMerge(local,remote);
    expect(merged.subjectSettings.portuguese).toEqual({goal:15,taughtUnitIds:PT_UNITS,miniExamDraft:{index:1}});
    expect(merged.subjectSettings["math-a"]).toEqual({goal:17});
    expect(merged.onboardingSharedProfileDone).toBe(true);
    expect(mergeSubjectSettings(undefined,undefined)).toEqual({});
    expect(subjectSettingsForCloud(null)).toEqual({});
  });
});
