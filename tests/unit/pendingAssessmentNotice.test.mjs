import {describe,expect,it} from "vitest";
import {describePendingAssessment} from "../../app/lib/pendingAssessment.js";

const base={betaMode:"internal",subjectProgress:{},subjectSettings:{}};

describe("aviso de sessão a meio",()=>{
  it("Português: Missão a meio leva ao Aprender",()=>{
    const notice=describePendingAssessment({...base,subjectProgress:{portuguese:{lastPosition:{kind:"mission"}}}});
    expect(notice).toMatchObject({subjectId:"portuguese",screen:"home"});
    expect(notice.text).toBe("Tens uma Missão de Português a meio. Termina-a para atualizar o teu progresso.");
  });
  it("FQ A: diagnóstico a meio",()=>{
    const notice=describePendingAssessment({...base,subjectProgress:{"physics-chemistry-a":{lastPosition:{kind:"diagnostic"}}}});
    expect(notice.text).toBe("Tens um diagnóstico de Física e Química A a meio. Termina-o para atualizar o teu progresso.");
  });
  it("Português: Mini-exame e Exame Completo levam aos Exames",()=>{
    expect(describePendingAssessment({...base,subjectSettings:{portuguese:{miniExamDraft:{examId:"mini-1"}}}})).toMatchObject({screen:"exams",kind:"mini_exam"});
    expect(describePendingAssessment({...base,subjectSettings:{portuguese:{miniExamDraft:{examId:"full-1"}}}}).text).toContain("um Exame Completo de Português");
  });
  it("sem sessão a meio não há aviso",()=>{
    expect(describePendingAssessment(base)).toBeNull();
  });
});
