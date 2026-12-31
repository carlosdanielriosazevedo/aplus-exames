// Que ecrãs precisam do motor de Matemática A, conforme a disciplina ativa. Fonte única
// para o efeito que carrega o motor e para o ecrã de espera (app/clientApp.js): se
// divergirem, um ecrã chama o motor antes de ele estar carregado e a app rebenta.
export const MATH_ENGINE_SCREENS=new Set([
  "home","diag","diagRun","diagResult","mission","missionResult",
  "trainingSetup","trainingRun","progress","exams","miniExamIntro","miniExamRun",
  "miniExamReview","miniExamResult","miniExamCompletedReview","parent"
]);

// Nestes ecrãs, Português e FQ A mostram o seu próprio componente e não usam o motor. Todos
// os outros (Área dos Pais, Missão de Matemática A retomada…) são iguais em qualquer disciplina.
const SUBJECT_OWNED_SCREENS=new Set(["home","diag","trainingSetup","progress","exams"]);
const SUBJECTS_WITH_OWN_SCREENS=new Set(["portuguese","physics-chemistry-a"]);

export function screenNeedsMathEngine(screen,activeSubjectId){
  if(!MATH_ENGINE_SCREENS.has(screen))return false;
  return !(SUBJECTS_WITH_OWN_SCREENS.has(activeSubjectId)&&SUBJECT_OWNED_SCREENS.has(screen));
}
