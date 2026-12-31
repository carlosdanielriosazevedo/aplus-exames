import {test} from "vitest";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const src=path=>readFileSync(new URL("../../"+path,import.meta.url),"utf8");

test("disciplines retain user click order (not fixed catalog order)",()=>{
  const app=src("app/clientApp.js");
  assert.match(app,/const ordered=selected\.filter\(id=>AVAILABLE_SUBJECT_IDS\.includes\(id\)\)/);
  assert.match(app,/onboardingReturnSubjectId:ordered\[0\]/);
});

test("completed onboarding opens Aprender without launching a diagnosis",()=>{
  for(const path of ["app/components/SetupScreens.js","app/components/PortugueseSubject.js","app/components/PhysicsChemistrySubject.js"]){
    const source=src(path);
    assert.doesNotMatch(source,/const onboardingDoneScreen="diag"/,path);
    assert.match(source,/const onboardingDoneScreen="home"/,path);
  }
  const app=src("app/clientApp.js");
  // Depois de entrar numa conta com progresso (dispositivo limpo), abre no menu (2026-11-22).
  // A meio da configuração, recarregar volta ao mesmo passo (2026-12-01).
  assert.match(app,/setScreen\(openHome\?"home":openAccount\?"account":onboardingScreen\|\|\(activeSubjectConfigured\?"home":\(fromLanding\?"subjectOnboard":"welcome"\)\)\)/);
});

test("Math Aprender offers explicit per-subject diagnostic entry",()=>{
  const app=src("app/clientApp.js");
  assert.match(app,/!s\.diagnosticDone\?<section className="adaptivePath"/);
  assert.match(app,/Começar Diagnóstico/);
  assert.match(app,/Continuar diagnóstico/);
  assert.match(app,/go\("diag"\)/);
});

test("Portuguese and FQA keep their own diagnosis completion and resume state",()=>{
  for(const path of ["app/components/PortugueseSubject.js","app/components/PhysicsChemistrySubject.js"]){
    const source=src(path);
    assert.match(source,/progress\.diagnosticDone/,path);
    assert.match(source,/progress\.lastPosition/,path);
    assert.match(source,/startDiagnostic/,path);
  }
});

test("onboarding cannot advance with missing recent grade",()=>{
  const setup=src("app/components/SetupScreens.js");
  assert.match(setup,/if\(profileIncomplete\)return;/);
  assert.match(setup,/onClick=\{fields\.guard\(save\)\}>\{editing/);
  assert.match(setup,/aria-required="true"/);
  assert.match(setup,/p\.recentGrade===""/);
});

// 2026-12-31 (testador): o botão nunca fica desativado; sem os campos, não avança e leva ao que falta.
test("three onboarding steps keep Continue active and guarded for missing required answers",()=>{
 const selection=src("app/clientApp.js");
 assert.doesNotMatch(selection,/disabled=\{!selected\.length\}/);
 assert.match(selection,/onClick=\{fields\.guard\(save\)\}>Continuar<\/button>/);
 const setup=src("app/components/SetupScreens.js");
 assert.match(setup,/const profileIncomplete=gradeMissing/);
 assert.doesNotMatch(setup,/disabled=\{(?:profile|curriculum)Incomplete\}/);
 assert.match(setup,/const curriculumIncomplete=onboarding/);
 assert.match(setup,/if\(curriculumIncomplete\)return;/);
 const pt=src("app/components/PortugueseSubject.js");
 const fqa=src("app/components/PhysicsChemistrySubject.js");
 for(const source of [pt,fqa]){
   assert.match(source,/const scopeIncomplete=view==="curriculumOnboard"&&currentYear!=="10.º"&&scopeDraft\.length===0;/);
   assert.match(source,/onClick=\{scopeFields\.guard\(/);
 }
});

test("10th-year student may finish with zero taught topics",()=>{
 const setup=src("app/components/SetupScreens.js");
 assert.match(setup,/s\.profile\?\.schoolYear!=="10.º"/);
 for(const path of ["app/components/PortugueseSubject.js","app/components/PhysicsChemistrySubject.js"]){
  assert.match(src(path),/currentYear!=="10.º"&&scopeDraft\.length===0/,path);
 }
});

test("main student header includes ellipsis fallback on non-Aprender tabs",()=>{
 const chrome=src("app/components/chrome.js");
 assert.match(chrome,/menu=children\?augmentStudentMenu/);
 assert.match(chrome,/aria-label="Abrir menu"/);
 assert.match(chrome,/Matéria dada na escola/);
});
