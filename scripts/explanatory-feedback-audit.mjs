import fs from "node:fs";

const grader=fs.readFileSync(new URL("../app/lib/automaticEvidenceGrader.js",import.meta.url),"utf8");
const pt=fs.readFileSync(new URL("../app/components/PortugueseSubject.js",import.meta.url),"utf8");
const ptGrid=fs.readFileSync(new URL("../app/components/PortugueseExamGrid.js",import.meta.url),"utf8");
const fq=fs.readFileSync(new URL("../app/components/PhysicsChemistrySubject.js",import.meta.url),"utf8");
const ptx=fs.readFileSync(new URL("../app/components/PortuguesePassageMiniExam.js",import.meta.url),"utf8");
const fqMini=fs.readFileSync(new URL("../app/components/PhysicsChemistryMiniExam.js",import.meta.url),"utf8");
const fqExam=fs.readFileSync(new URL("../app/components/PhysicsChemistryExam.js",import.meta.url),"utf8");
const writtenReview=fs.readFileSync(new URL("../app/components/PhysicsChemistryWrittenReview.js",import.meta.url),"utf8");

const checks=[
  ["shared explanatory feedback helper exists",grader.includes("automaticFeedbackForCriteria")&&grader.includes("strengths")&&grader.includes("gaps")],
  // Português (2026-12-06): sem correção automática nas respostas abertas. Desde 2027-01-01, o aluno
  // corrige a resposta com a grelha da prova 639, que lhe diz o que falta para o nível seguinte.
  ["Portuguese mission guides self-assessment with the exam grid",pt.includes("gradePortugueseStudentResponse")&&pt.includes("<PortugueseExamGrid")&&ptGrid.includes("Escolhe «Com falhas» se a ideia está incompleta, pouco precisa ou só enunciada")&&ptGrid.includes("row.next.map")],
  // FQ A (2026-12-14): as explicações escritas também deixaram de ter nota e feedback
  // automático; o aluno vê a grelha («O que uma resposta completa tem de dizer»).
  ["FQ A mission shows the grid for written answers, without automatic feedback",fq.includes("PhysicsChemistryWrittenReview")&&writtenReview.includes("O que uma resposta completa tem de dizer")&&!fq.includes("O que fizeste bem")&&!fq.includes("feedbackSummary")],
  ["FQ A mission keeps written answers closed after submission",!fq.includes("Melhorar resposta")&&!fq.includes("reviseOpenResponse")],
  ["Portuguese exam review explains open answers",ptx.includes("<PortugueseExamGrid")&&ptx.includes("Outras respostas certas e erros frequentes")],
  ["FQ A mini-exam review shows the grid for written answers",fqMini.includes("PhysicsChemistryWrittenReview")&&!fqMini.includes("result.feedbackSummary")],
  ["FQ A full-exam review shows the grid for written answers",fqExam.includes("PhysicsChemistryWrittenReview")&&!fqExam.includes("result.feedbackSummary")]
];

const failed=checks.filter(([,ok])=>!ok);
for(const [label,ok] of checks)console.log(`${ok?"✓":"✗"} ${label}`);
if(failed.length){
  console.error("\nExplanatory feedback audit failed: "+failed.map(([label])=>label).join(", "));
  process.exit(1);
}
console.log("\nExplanatory feedback audit passed.");
