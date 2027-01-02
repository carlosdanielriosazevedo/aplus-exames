"use client";
import {useCallback} from "react";
import PortuguesePassageMiniExam from "./PortuguesePassageMiniExam";
import {portugueseMiniExamMeta,portugueseMiniExamsForYear,portuguesePassagePrototypeExam} from "../data/portuguesePassagePrototype";
import {recordSubjectSession} from "../lib/subjectProgress";
import {clearPortugueseMiniExamDraft,normalizePortugueseMiniExamDraft,savePortugueseMiniExamDraft} from "../lib/portugueseMiniExamDraft";
import {markPortugueseDraftOrder,portugueseDraftInCurrentOrder} from "../lib/optionOrderDrafts";
import {isPortugueseFullExamId,portugueseFullExamModel} from "../lib/portugueseFullExams";

export default function PortuguesePassageMiniExamRoute({s,setS,onExit}){
  const currentYear=["10.º","11.º","12.º"].includes(s?.profile?.schoolYear)?s.profile.schoolYear:"12.º";
  const pending=s?.subjectSettings?.portuguese?.miniExamDraft;
  const savedExamId=pending?.examId||s?.subjectSettings?.portuguese?.selectedMiniExamId||null;
  const savedMeta=portugueseMiniExamMeta(savedExamId);
  const savedAllowed=isPortugueseFullExamId(savedExamId)?currentYear==="12.º":savedMeta?.year===currentYear;
  const examId=(pending||savedAllowed?savedExamId:null)||portugueseMiniExamsForYear(currentYear)[0]?.id||"mini-1";
  const exam=portuguesePassagePrototypeExam(examId,pending?.examId===examId?pending.itemIds:null);
  const fullExam=portugueseFullExamModel(examId);
  const label=fullExam?fullExam.pausedTitle:(portugueseMiniExamMeta(examId)?.title||"Mini-exame de Português");
  const itemIds=exam.items.map(item=>item.id);
  const draft=portugueseDraftInCurrentOrder(normalizePortugueseMiniExamDraft(s?.subjectSettings?.portuguese?.miniExamDraft,{examId,itemIds}),s?.subjectSettings?.portuguese,exam.items);
  // As respostas em memória já estão na ordem atual das opções: marcar o rascunho.
  const saveDraft=useCallback(nextDraft=>setS(prev=>{const next=savePortugueseMiniExamDraft(prev,nextDraft);return next===prev?prev:markPortugueseDraftOrder(next)}),[setS]);
  const complete=useCallback(({items,results,sessionId})=>setS(prev=>prev.subjectSettings?.portuguese?.miniExamDraft?.attemptId&&prev.subjectSettings.portuguese.miniExamDraft.attemptId!==sessionId?prev:recordSubjectSession(clearPortugueseMiniExamDraft(prev),{subjectId:"portuguese",kind:fullExam?"practice_exam":"mini_exam",label,items,results,sessionId})),[examId,fullExam,label,setS]);
  if(pending&&!draft)return <div role="alert">Não foi possível recuperar esta prova. As respostas guardadas foram conservadas.</div>;
  return <PortuguesePassageMiniExam exam={exam} examId={examId} initialDraft={draft} onDraftChange={saveDraft} onExit={onExit} onComplete={complete}/>;
}
