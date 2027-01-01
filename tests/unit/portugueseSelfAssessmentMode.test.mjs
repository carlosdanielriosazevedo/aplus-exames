import {describe,expect,it} from "vitest";
import {portugueseItemById} from "../../app/data/portugueseContent.js";
import {PORTUGUESE_FULL_PRACTICE_EXAM_2} from "../../app/data/portuguesePassagePrototype.js";
import {
  PORTUGUESE_OPEN_RESPONSE_AUTOMATIC_GRADING,PORTUGUESE_SELF_ASSESSMENT_MODE,assessPortugueseRubricObservation,
  gradePortugueseResponse,gradePortugueseStudentResponse,portugueseCriterionLevelResult,restorePortugueseRubricEvidence,
  rubricObservationEvidenceSnapshot
} from "../../app/lib/portugueseEngine.js";
import {extractErrorSignals} from "../../app/lib/recurringErrorMemory.js";

// Decisão do product owner (2026-12-06): a correção automática das respostas abertas de
// Português fica desligada. O aluno compara a resposta com a grelha; a app não dá nota.
// Respostas sintéticas, escritas para o teste (sem respostas reais de alunos).
const OPEN=portugueseItemById("PT639-FND-005");
const CHOICE=portugueseItemById("PT639-FND-007");
const ANSWER="O sujeito poético mostra que o tempo passa sem parar e relaciona essa passagem com a perda da infância, apoiando a ideia no excerto.";

function completeAll(result,evidence){
  let next=result;
  for(const criterion of result.criteria)for(const observation of criterion.observations)next=assessPortugueseRubricObservation(next,criterion.id,observation.id,evidence);
  return next;
}

describe("Português · autoavaliação nas respostas abertas",()=>{
  it("a correção automática está desligada",()=>{
    expect(PORTUGUESE_OPEN_RESPONSE_AUTOMATIC_GRADING).toBe(false);
    expect(OPEN.responseType).toBe("restricted-response");
  });

  it("uma resposta aberta fica à espera da autoavaliação, sem pontos nem feedback automático",()=>{
    const result=gradePortugueseStudentResponse(OPEN,ANSWER);
    expect(result).toMatchObject({status:"awaiting-rubric",final:false,points:null,provisionalPoints:null,gradingMode:PORTUGUESE_SELF_ASSESSMENT_MODE,rubricCompleted:false});
    expect(result.feedbackSummary).toBeUndefined();
    expect(result.scoreExplainability).toBeUndefined();
    // Desde 2027-01-01, a grelha é a da prova 639 (app/lib/portugueseExamGrid.js).
    expect(result.criteria.map(criterion=>criterion.id)).toEqual(["conteudo-discurso","correcao-linguistica"]);
    for(const criterion of result.criteria){
      expect(criterion.observations.length).toBeGreaterThan(0);
      expect(criterion.observations.every(observation=>observation.status==="pending")).toBe(true);
    }
  });

  it("escolha múltipla continua com correção determinística",()=>{
    expect(gradePortugueseStudentResponse(CHOICE,CHOICE.answerIndex)).toMatchObject({final:true,correct:true,points:CHOICE.maxPoints});
  });

  it("depois de o aluno assinalar todas as observações, a grelha fica completa e continua sem nota",()=>{
    const done=completeAll(gradePortugueseStudentResponse(OPEN,ANSWER),"partial");
    expect(done).toMatchObject({rubricCompleted:true,status:"self-assessed-awaiting-review",gradingMode:PORTUGUESE_SELF_ASSESSMENT_MODE,points:null,provisionalPoints:null});
  });

  it("retomar uma autoavaliação recupera o que o aluno assinalou",()=>{
    const first=gradePortugueseStudentResponse(OPEN,ANSWER);
    const criterion=first.criteria[0],observation=criterion.observations[0];
    const partial=assessPortugueseRubricObservation(first,criterion.id,observation.id,"not-observed");
    const restored=restorePortugueseRubricEvidence(OPEN,{rubricId:partial.rubricId,responseText:ANSWER,gradingMode:partial.gradingMode,rubricObservationEvidence:rubricObservationEvidenceSnapshot(partial)});
    expect(restored.gradingMode).toBe(PORTUGUESE_SELF_ASSESSMENT_MODE);
    expect(restored.criteria[0].observations[0].status).toBe("not-observed");
    expect(restored.rubricCompleted).toBe(false);
  });

  it("uma resposta corrigida automaticamente antes da mudança volta à autoavaliação",()=>{
    const automatic=gradePortugueseResponse(OPEN,ANSWER);
    expect(automatic.rubricCompleted).toBe(true);
    const restored=restorePortugueseRubricEvidence(OPEN,{rubricId:automatic.rubricId,responseText:ANSWER,gradingMode:automatic.gradingMode,rubricObservationEvidence:rubricObservationEvidenceSnapshot(automatic)});
    expect(restored.gradingMode).toBe(PORTUGUESE_SELF_ASSESSMENT_MODE);
    expect(restored.rubricCompleted).toBe(false);
    expect(restored.criteria.flatMap(row=>row.observations).every(observation=>observation.status==="pending")).toBe(true);
    expect(restored.provisionalPoints).toBeNull();
  });

  it("nos exames, as escolhas do aluno dão a evidência da grelha, sem pontos",()=>{
    const item=PORTUGUESE_FULL_PRACTICE_EXAM_2.items.find(row=>row.id==="PT639-FULL2-G1-Q1");
    const content={"topico-1":{status:"met",source:"student"},"topico-2":{status:"met",source:"student"},ligacao:{status:"met",source:"student"}};
    const halfway=portugueseCriterionLevelResult(item,ANSWER,content);
    expect(halfway.rubricCompleted).toBe(false);
    expect(halfway.criteria[0].observations.every(observation=>observation.status==="observed")).toBe(true);
    const done=portugueseCriterionLevelResult(item,ANSWER,{...content,"correcao-linguistica":{status:"not-yet",value:{a:4,b:0}}});
    expect(done).toMatchObject({rubricCompleted:true,points:null,provisionalPoints:null,gradingMode:PORTUGUESE_SELF_ASSESSMENT_MODE});
    expect(done.criteria[1].status).toBe("not-observed");
    expect(portugueseCriterionLevelResult(item,"",{}).status).toBe("unanswered");
  });

  it("a autoavaliação não alimenta a memória de erros, que afirma perdas de pontos",()=>{
    const selfAssessed=completeAll(gradePortugueseStudentResponse(OPEN,ANSWER),"not-observed");
    expect(extractErrorSignals(OPEN,selfAssessed)).toEqual([]);
    // Controlo: a mesma grelha marcada como medição continua a gerar sinais.
    expect(extractErrorSignals(OPEN,{...selfAssessed,gradingMode:"automatic-rubric-provisional"}).length).toBeGreaterThan(0);
  });
});
