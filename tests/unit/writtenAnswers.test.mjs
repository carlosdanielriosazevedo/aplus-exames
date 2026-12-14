import {readFileSync} from "node:fs";
import {describe,expect,it} from "vitest";
import {MIN_WRITTEN_ANSWER_WORDS,requiresWrittenMinimum,textAnswerGiven,writtenAnswerLongEnough,writtenAnswerMinimumHint,writtenAnswerTooShort,writtenWordCount} from "../../app/lib/writtenAnswerMinimum.js";
import {gradePhysicsChemistryResponse,gradePhysicsChemistryStudentResponse} from "../../app/lib/physicsChemistryEngine.js";
import {PHYSICS_CHEMISTRY_WRITTEN_AUTOMATIC_GRADING,physicsChemistrySelfAssessmentMap,physicsChemistrySelfAssessmentResult,physicsChemistryWrittenGuide,restorePhysicsChemistrySelfAssessment,unscoredPhysicsChemistryWrittenResult} from "../../app/lib/physicsChemistryRubric.js";
import {advanceSubjectSession} from "../../app/lib/subjectProgress.js";
import {recordErrorPatternEvidence} from "../../app/lib/recurringErrorMemory.js";
import {PHYSICS_CHEMISTRY_A_ITEMS} from "../../app/data/physicsChemistryFoundation.js";
import {beginSubjectSession,recordSubjectSession,subjectProgressFor} from "../../app/lib/subjectProgress.js";
import {missionEffortXp,subjectXp} from "../../app/lib/subjectXp.js";
import {validateCloudSnapshot} from "../../app/lib/cloudSnapshotValidation.js";
import {safeCloudMerge} from "../../app/lib/cloudStateMerge.js";

const read=path=>readFileSync(new URL(`../../${path}`,import.meta.url),"utf8");
const FQA="physics-chemistry-a";
const written=PHYSICS_CHEMISTRY_A_ITEMS.find(item=>item.id==="FQA-R-EQ-01");
const choice=PHYSICS_CHEMISTRY_A_ITEMS.find(item=>item.responseType==="multiple-choice");
const LONG="Ao aquecer, o equilíbrio desloca-se no sentido endotérmico e a constante muda; o catalisador só acelera os dois sentidos.";

// Decisão do product owner (2026-12-14): uma resposta escrita só conta com pelo menos 8 palavras.
describe("mínimo de 8 palavras nas respostas escritas",()=>{
  it("conta só palavras com letras ou algarismos",()=>{
    expect(MIN_WRITTEN_ANSWER_WORDS).toBe(8);
    expect(writtenWordCount("")).toBe(0);
    expect(writtenWordCount("  a  ")).toBe(1);
    expect(writtenWordCount("— — — ... a b")).toBe(2);
    expect(writtenWordCount("o catalisador não altera Kc nem a composição")).toBe(8);
  });
  it("aplica-se às respostas restritas e aos textos, não às respostas curtas nem à escolha múltipla",()=>{
    expect(requiresWrittenMinimum({responseType:"restricted-response"})).toBe(true);
    expect(requiresWrittenMinimum({responseType:"extended-writing"})).toBe(true);
    expect(requiresWrittenMinimum({responseType:"short-answer"})).toBe(false);
    expect(requiresWrittenMinimum({responseType:"multiple-choice"})).toBe(false);
    expect(requiresWrittenMinimum({responseType:"stepwise"})).toBe(false);
    // «Metáfora» é uma resposta curta completa; numa resposta restrita não chega.
    expect(textAnswerGiven({responseType:"short-answer"},"Metáfora")).toBe(true);
    expect(textAnswerGiven({responseType:"restricted-response"},"Metáfora")).toBe(false);
    expect(textAnswerGiven({responseType:"restricted-response"},"um dois três quatro cinco seis sete oito")).toBe(true);
  });
  it("diz quantas palavras faltam, e nada quando já chega",()=>{
    expect(writtenAnswerMinimumHint("")).toBe("Escreve pelo menos 8 palavras para a resposta contar.");
    expect(writtenAnswerMinimumHint("um dois três")).toBe("Faltam 5 palavras para a resposta contar (mínimo 8).");
    expect(writtenAnswerMinimumHint("um dois três quatro cinco seis sete")).toBe("Falta 1 palavra para a resposta contar (mínimo 8).");
    expect(writtenAnswerMinimumHint(LONG)).toBeNull();
    expect(writtenAnswerTooShort("a")).toBe(true);
    expect(writtenAnswerTooShort("")).toBe(false);
    expect(writtenAnswerLongEnough(LONG)).toBe(true);
  });
  it("Português e FQ A usam o mínimo em todos os ecrãs de resposta escrita",()=>{
    for(const file of ["app/components/PortugueseSubject.js","app/components/PortuguesePassageMiniExam.js","app/components/PhysicsChemistryMiniExam.js","app/components/PhysicsChemistryExam.js"]){
      expect(read(file),file).toMatch(/textAnswerGiven\(item,(answer|value)\)/u);
    }
    expect(read("app/components/PhysicsChemistrySubject.js")).toMatch(/return writtenAnswerLongEnough\(answer\);/u);
  });
});

// Decisões do product owner (2026-12-14): as explicações escritas de FQ A não têm nota; o
// aluno avalia cada critério da grelha (autoavaliação), sem pontos e fora de toda a evidência.
describe("FQ A: explicações escritas sem nota, com autoavaliação",()=>{
  it("a correção automática fica desligada: o aluno recebe a grelha por avaliar",()=>{
    expect(PHYSICS_CHEMISTRY_WRITTEN_AUTOMATIC_GRADING).toBe(false);
    const result=gradePhysicsChemistryStudentResponse(written,LONG);
    expect(result).toMatchObject({status:"awaiting-self-assessment",final:false,correct:null,points:null,provisionalPoints:null,gradingMode:"fqa-self-assessment",countsForExamScore:false,requiresReview:false,responseText:LONG,rubricCompleted:false});
    expect(result.criteria.length).toBeGreaterThanOrEqual(2);
    expect(result.criteria.every(criterion=>criterion.status==="pending")).toBe(true);
    // Nada vem do corretor automático: nem feedback, nem critérios marcados pela app.
    expect(result.feedbackSummary).toBeUndefined();
    expect(result.scoreExplainability).toBeUndefined();
  });
  it("o aluno avalia cada critério; níveis desconhecidos ficam por avaliar e nunca há pontos",()=>{
    const [first,second,...rest]=physicsChemistryWrittenGuide(written);
    const partial=physicsChemistrySelfAssessmentResult(written,LONG,{[first.id]:{status:"observed"},[second.id]:{status:"inventado"}});
    expect(partial.rubricCompleted).toBe(false);
    expect(partial.criteria.find(row=>row.id===second.id).status).toBe("pending");
    const all=Object.fromEntries([first,second,...rest].map(row=>[row.id,{status:"observed"}]));
    const complete=physicsChemistrySelfAssessmentResult(written,LONG,all);
    expect(complete).toMatchObject({status:"self-assessed",rubricCompleted:true,points:null,provisionalPoints:null,correct:null,countsForExamScore:false});
    expect(physicsChemistrySelfAssessmentMap(complete)).toEqual(all);
  });
  it("menos de 8 palavras não conta como resposta",()=>{
    expect(gradePhysicsChemistryStudentResponse(written,"o catalisador acelera")).toMatchObject({status:"unanswered",tooShort:true});
    expect(gradePhysicsChemistryStudentResponse(written,"").status).toBe("unanswered");
  });
  it("o corretor continua disponível para ser medido, e a escolha múltipla não muda",()=>{
    const graded=gradePhysicsChemistryResponse(written,LONG);
    expect(graded.gradingMode).toBe("automatic-rubric-provisional");
    expect(Number.isFinite(graded.provisionalPoints)).toBe(true);
    expect(gradePhysicsChemistryStudentResponse(choice,choice.answerIndex)).toEqual(gradePhysicsChemistryResponse(choice,choice.answerIndex));
  });
  it("a grelha mostra cada critério e o que a resposta tem de dizer, sem repetir o critério",()=>{
    const guide=physicsChemistryWrittenGuide(written);
    expect(guide.length).toBeGreaterThanOrEqual(2);
    expect(guide[0]).toMatchObject({label:"Interpreta o aumento de temperatura"});
    expect(guide[0].checks.length).toBeGreaterThan(0);
    const generic=physicsChemistryWrittenGuide(PHYSICS_CHEMISTRY_A_ITEMS.find(item=>item.id==="FQA-W3-R-MAT-01"));
    expect(generic.every(row=>row.checks.length===0)).toBe(true);
  });
  it("numa Missão, a resposta escrita conta como respondida (XP) mas a autoavaliação não é evidência",()=>{
    const items=[written,choice];
    // Tudo «Cumpri»: marcar o máximo não pode dar Domínio, percentagem nem XP a mais.
    const allMet=Object.fromEntries(physicsChemistryWrittenGuide(written).map(row=>[row.id,{status:"observed"}]));
    const results=[physicsChemistrySelfAssessmentResult(written,LONG,allMet),gradePhysicsChemistryStudentResponse(choice,choice.answerIndex)];
    const at=Date.UTC(2026,11,14,12);
    const base={xp:0,xpBySubject:{},subjectProgress:{},subjectProgressModelVersion:4};
    const started=beginSubjectSession(base,{subjectId:FQA,kind:"mission",label:"Missão",sessionId:"m1",items,startedAt:at-1000});
    const itemById=id=>items.find(item=>item.id===id)||null;
    const done=recordSubjectSession(started,{subjectId:FQA,kind:"mission",label:"Missão",items,results,sessionId:"m1",completedAt:at,itemById});
    const progress=subjectProgressFor(done,FQA);
    const row=progress.competence[written.competencyId];
    expect(row.writtenAnswers).toBe(1);
    expect(row.deterministicAttempts).toBe(0);
    expect(row.rubricObserved).toBe(0);
    expect(row.rubricNeedsReview).toBe(0);
    expect(row.attempts).toBe(0);
    // A evidência por domínio só conta a escolha múltipla.
    const domainAttempts=Object.values(progress.domainEvidence||{}).reduce((sum,entry)=>sum+entry.deterministicAttempts,0);
    expect(domainAttempts).toBe(1);
    expect(subjectXp(done,FQA)).toBe(missionEffortXp(2));
    expect(progress.sessions.at(-1).results[0]).toMatchObject({status:"self-assessed",gradingMode:"fqa-self-assessment",responseText:LONG,rubricCompleted:true});
    // A memória de erros também não usa os níveis do aluno.
    expect(progress.errorPatterns).toEqual({});
    expect(recordErrorPatternEvidence({},written,physicsChemistrySelfAssessmentResult(written,LONG,{}))).toEqual({});
  });
  it("cada escolha fica guardada na sessão em pausa e volta na retoma",()=>{
    const items=[written,choice];
    const at=Date.UTC(2026,11,14,12);
    const base={xp:0,xpBySubject:{},subjectProgress:{},subjectProgressModelVersion:4};
    const started=beginSubjectSession(base,{subjectId:FQA,kind:"mission",label:"Missão",sessionId:"m2",items,startedAt:at});
    const [first]=physicsChemistryWrittenGuide(written);
    const assessed=physicsChemistrySelfAssessmentResult(written,LONG,{[first.id]:{status:"partial"}});
    const paused=advanceSubjectSession(started,FQA,{sessionId:"m2",current:0,results:[assessed],currentResult:assessed,currentAnswer:LONG,updatedAt:at+1});
    const saved=subjectProgressFor(paused,FQA).lastPosition.currentResult;
    expect(saved.criteria.find(row=>row.id===first.id)).toEqual({id:first.id,status:"partial"});
    const schema="aplus-student-state-v8";
    expect(validateCloudSnapshot({schema,subjectProgress:paused.subjectProgress},{privateFields:false}).ok).toBe(true);
    const restored=restorePhysicsChemistrySelfAssessment(written,saved);
    expect(restored.criteria.find(row=>row.id===first.id).status).toBe("partial");
    expect(restored.rubricCompleted).toBe(false);
    expect(restored.criteria.find(row=>row.id===first.id).label).toBe(first.label);
  });
  it("uma resposta gravada como «sem nota» retoma com a autoavaliação por fazer",()=>{
    const restored=restorePhysicsChemistrySelfAssessment(written,unscoredPhysicsChemistryWrittenResult(written,LONG));
    expect(restored).toMatchObject({gradingMode:"fqa-self-assessment",responseText:LONG,rubricCompleted:false});
    expect(restorePhysicsChemistrySelfAssessment(choice,{gradingMode:"fqa-self-assessment"})).toBeNull();
    expect(restorePhysicsChemistrySelfAssessment(written,{gradingMode:"structured-provisional"})).toBeNull();
  });
  it("a contagem sobrevive à nuvem",()=>{
    // A nuvem fica com a linha do dispositivo que estudou mais recentemente.
    const local={subjectProgress:{[FQA]:{subjectId:FQA,version:4,lastActivityAt:1,competence:{"fqa-communication":{writtenAnswers:3}}}}};
    const remote={subjectProgress:{[FQA]:{subjectId:FQA,version:4,lastActivityAt:2,competence:{"fqa-communication":{writtenAnswers:5}}}}};
    const schema="aplus-student-state-v8";
    expect(validateCloudSnapshot({schema,subjectProgress:remote.subjectProgress},{privateFields:false}).ok).toBe(true);
    expect(validateCloudSnapshot({schema,subjectProgress:{[FQA]:{subjectId:FQA,version:4,competence:{"fqa-communication":{writtenAnswers:-1}}}}},{privateFields:false}).ok).toBe(false);
    const merged=safeCloudMerge(local,remote);
    expect(merged.subjectProgress[FQA].competence["fqa-communication"].writtenAnswers).toBe(5);
  });
});
