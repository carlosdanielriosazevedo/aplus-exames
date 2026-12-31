import {describe,expect,it} from "vitest";
import {readFileSync} from "node:fs";
import {hasMeaningfulProgress} from "../../app/lib/cloudAutosync.js";

// Auditoria de lançamento (2026-12-01): antes de entrar numa conta, se este
// dispositivo tiver estudo feito sem conta, o aluno é avisado. A regra não muda
// (a conta manda, 2026-11-22). O fluxo completo precisa de autenticação real, que
// o CI não tem; foi verificado num build com autenticação simulada.
const source=readFileSync(new URL("../../app/components/AccountCloud.js",import.meta.url),"utf8");

describe("aviso antes de entrar com estudo feito sem conta",()=>{
  it("mostra o texto combinado com Entrar e Cancelar",()=>{
    expect(source).toContain("Este dispositivo tem estudo feito sem conta. Ao entrar, fica o progresso da tua conta.");
    expect(source).toMatch(/role="alertdialog"[^>]*aria-label="Entrar na conta"/u);
    expect(source).toMatch(/onClick=\{confirmSignin\}[^>]*>Entrar</u);
    expect(source).toMatch(/onClick=\{\(\)=>setSigninWarning\(null\)\}[^>]*>Cancelar</u);
  });
  it("email e Google/Microsoft passam pelo aviso; criar conta não",()=>{
    expect(source).toMatch(/onClick=\{accountFields\.guard\(\(\)=>requestSignin\(\{kind:"email"\}\)\)\}/u);
    expect(source).toMatch(/onClick=\{accountFields\.guard\(\(\)=>requestSignin\(\{kind:"social",provider:provider\.id\}\),\["consent"\]\)\}/u);
    expect(source).toMatch(/if\(mode==="signin"&&deviceHasStudyWithoutAccount\(\)\)\{setSigninWarning\(action\);return\}/u);
    // A regra «a conta manda» continua igual depois de entrar.
    expect(source).toMatch(/settleDeviceForAccount\(userId,\{load:loadStudentCloudState\}\)/u);
  });
  it("só conta estudo a sério (não apenas a configuração inicial)",()=>{
    expect(hasMeaningfulProgress({xp:0,diagnosticDone:false,subjectSettings:{portuguese:{goal:15}}})).toBe(false);
    expect(hasMeaningfulProgress({diagnosticDone:true})).toBe(true);
    expect(hasMeaningfulProgress({subjectProgress:{portuguese:{sessions:[{sessionId:"s"}]}}})).toBe(true);
  });
});
