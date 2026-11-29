// Recarregar a meio do onboarding volta ao mesmo passo, com o que já foi escolhido.
import {describe,expect,it} from "vitest";
import {
  activeSubjectConfigured,clearOnboardingProgress,draftList,onboardingDraft,onboardingResumeScreen,
  recordOnboardingScreen,saveOnboardingDraft,startScreenWithoutSession
} from "../../app/lib/onboardingProgress.js";
import {finishSubjectOnboardingState} from "../../app/lib/subjectWorkspace.js";
import {studentStateForCloud} from "../../app/lib/cloud.js";

// Estado logo depois de escolher Matemática A e Português.
function afterSubjects(){
  return {selectedSubjectIds:["math-a","portuguese"],activeSubjectId:"math-a",onboardingSharedProfileDone:false,
    onboardingSubjectIds:["math-a","portuguese"],onboardingReturnSubjectId:"math-a",subjectOnboardingMode:"initial",
    profile:{schoolYear:"11.º"}};
}

describe("progresso do onboarding",()=>{
  it("a escolha de disciplinas começa vazia e repõe o que foi marcado antes de recarregar",()=>{
    expect(onboardingDraft({}, "subjectOnboard")).toBeNull();
    let s=recordOnboardingScreen({},"subjectOnboard");
    s=saveOnboardingDraft(s,"subjectOnboard",null,{selected:["portuguese","math-a","portuguese",3]});
    expect(draftList(onboardingDraft(s,"subjectOnboard"),"selected")).toEqual(["portuguese","math-a"]);
    expect(onboardingResumeScreen(s)).toBe("subjectOnboard");
    expect(startScreenWithoutSession(s)).toBe("subjectOnboard");
  });

  it("recarregar no perfil volta ao perfil, com o rascunho dessa disciplina",()=>{
    let s=recordOnboardingScreen(afterSubjects(),"onboard");
    s=saveOnboardingDraft(s,"onboard","math-a",{profile:{schoolYear:"11.º",recentGrade:14}});
    expect(startScreenWithoutSession(s)).toBe("onboard");
    expect(onboardingDraft(s,"onboard","math-a").profile.recentGrade).toBe(14);
    expect(onboardingDraft(s,"onboard","portuguese")).toBeNull();
  });

  it("recarregar na matéria dada não salta para o menu (antes saltava)",()=>{
    let s=afterSubjects();
    s={...s,onboardingSharedProfileDone:true,subjectSettings:{"math-a":{profileConfigured:true}}};
    // Sem progresso guardado, o perfil configurado mandava o aluno para o menu.
    expect(activeSubjectConfigured(s)).toBe(true);
    expect(startScreenWithoutSession(s)).toBe("home");
    s=recordOnboardingScreen(s,"curriculumOnboard");
    s=saveOnboardingDraft(s,"curriculumOnboard","math-a",{selected:["10-fun:1"]});
    expect(startScreenWithoutSession(s)).toBe("curriculumOnboard");
    expect(draftList(onboardingDraft(s,"curriculumOnboard","math-a"),"selected")).toEqual(["10-fun:1"]);
  });

  it("matéria dada sem perfil guardado volta ao perfil; disciplina trocada não retoma",()=>{
    let s=recordOnboardingScreen(afterSubjects(),"curriculumOnboard");
    expect(onboardingResumeScreen(s)).toBe("onboard");
    expect(onboardingResumeScreen({...s,activeSubjectId:"portuguese"})).toBeNull();
    expect(onboardingResumeScreen({...s,subjectOnboardingMode:null})).toBeNull();
  });

  it("mudar de passo descarta o rascunho do passo anterior",()=>{
    let s=recordOnboardingScreen(afterSubjects(),"onboard");
    s=saveOnboardingDraft(s,"onboard","math-a",{profile:{recentGrade:12}});
    const same=recordOnboardingScreen(s,"onboard");
    expect(same).toBe(s);
    const moved=recordOnboardingScreen(s,"curriculumOnboard");
    expect(moved.onboardingProgress).toEqual({screen:"curriculumOnboard",subjectId:"math-a",draft:null});
    expect(recordOnboardingScreen(s,"home")).toBe(s);
  });

  it("terminar o onboarding apaga o passo guardado; nunca vai para a conta",()=>{
    let s=recordOnboardingScreen(afterSubjects(),"onboard");
    const done=finishSubjectOnboardingState(s,"math-a");
    expect(done.onboardingProgress).toBeNull();
    expect(onboardingResumeScreen(done)).toBeNull();
    expect(clearOnboardingProgress(s).onboardingProgress).toBeNull();
    expect(JSON.stringify(studentStateForCloud(s))).not.toContain("onboardingProgress");
  });

  it("ordem de prioridade do primeiro ecrã",()=>{
    const s=recordOnboardingScreen(afterSubjects(),"onboard");
    expect(startScreenWithoutSession(s,{openHome:true})).toBe("home");
    expect(startScreenWithoutSession(s,{openAccount:true})).toBe("account");
    expect(startScreenWithoutSession({}, {fromLanding:true})).toBe("subjectOnboard");
    expect(startScreenWithoutSession({})).toBe("welcome");
  });
});
