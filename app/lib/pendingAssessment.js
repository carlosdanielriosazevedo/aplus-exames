import {loadAllSessionDrafts} from "./sessionLanes.js";
import {pendingPhysicsChemistryAssessment} from "./physicsChemistryFullExamDraft.js";
import {pendingMathFullExamId} from "./mathFullExamDraft.js";
import {isPortugueseFullExamId} from "./portugueseFullExams.js";

// Incoming progress must never replace the local attempt or its academic baseline.
export function hasPendingAssessment(state){
  if(Object.values(state?.subjectProgress||{}).some(row=>row?.lastPosition))return true;
  if(state?.subjectSettings?.portuguese?.miniExamDraft)return true;
  const math=loadAllSessionDrafts(state?.betaMode||"internal");
  return math.error||math.drafts.length>0||!!pendingMathFullExamId()||!!pendingPhysicsChemistryAssessment();
}

export function preservePendingAssessment(current,incoming){
  return hasPendingAssessment(current)?current:incoming;
}

const SUBJECT_NAMES={"math-a":"Matemática A","portuguese":"Português","physics-chemistry-a":"Física e Química A"};
const KIND_NAMES={diagnostic:"um diagnóstico",mission:"uma Missão",training:"um treino",review:"uma revisão",mini_exam:"um Mini-exame",full_exam:"um Exame Completo"};
const EXAM_KINDS=new Set(["mini_exam","full_exam"]);

// Para o aviso de sincronização: que sessão está a meio, de que disciplina, e para onde ir
// para a continuar. Devolve null se não houver nenhuma (ou se não for possível identificá-la).
export function describePendingAssessment(state){
  const describe=(subjectId,kind)=>{
    const subject=SUBJECT_NAMES[subjectId];
    const what=KIND_NAMES[kind]||"uma sessão";
    return {subjectId,kind:kind||"session",screen:EXAM_KINDS.has(kind)?"exams":"home",
      text:`Tens ${what}${subject?` de ${subject}`:""} a meio. Termina-${what.startsWith("uma ")?"a":"o"} para atualizar o teu progresso.`};
  };
  for(const [subjectId,row] of Object.entries(state?.subjectProgress||{})){
    if(row?.lastPosition)return describe(subjectId,row.lastPosition.kind);
  }
  if(state?.subjectSettings?.portuguese?.miniExamDraft){
    const draft=state.subjectSettings.portuguese.miniExamDraft;
    return describe("portuguese",isPortugueseFullExamId(draft?.examId)?"full_exam":"mini_exam");
  }
  const math=loadAllSessionDrafts(state?.betaMode||"internal");
  if(math.drafts.length>0)return describe("math-a",math.drafts[0]?.kind);
  if(pendingMathFullExamId())return describe("math-a","full_exam");
  const fqa=pendingPhysicsChemistryAssessment();
  if(fqa&&!fqa.error)return describe("physics-chemistry-a",String(fqa.examId).startsWith("fqa-full-715")?"full_exam":"mini_exam");
  return null;
}
