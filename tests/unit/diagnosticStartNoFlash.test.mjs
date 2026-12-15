import {describe,expect,it} from "vitest";
import {readFileSync} from "node:fs";

// Emulador Android (2026-12-15): ao começar um diagnóstico normal, o aviso amarelo
// «Estamos a confirmar o teu progresso» com «Tentar novamente» aparecia um instante, porque o
// primeiro desenho acontecia antes da verificação (imediata). O aviso só pode aparecer quando a
// verificação falhou de facto.
const source=readFileSync(new URL("../../app/clientApp.js",import.meta.url),"utf8");
const diagRun=source.slice(source.indexOf("function DiagRun("),source.indexOf("\nfunction DiagResult("));

describe("início do diagnóstico sem aviso de recuperação a piscar",()=>{
  it("a verificação corre antes do primeiro desenho",()=>{
    expect(diagRun).toContain("useLayoutEffect(()=>{onRecovered();retryRecovery()},[]);");
    expect(diagRun).not.toContain("useEffect(()=>{onRecovered();retryRecovery()},[]);");
  });
  it("antes da primeira verificação não há aviso nem botão",()=>{
    const neutral=diagRun.indexOf("if(!ready&&!saveError)return");
    const warning=diagRun.indexOf("Estamos a confirmar o teu progresso");
    expect(neutral).toBeGreaterThan(-1);
    expect(warning).toBeGreaterThan(neutral);
    const neutralBranch=diagRun.slice(neutral,diagRun.indexOf("\n",neutral));
    expect(neutralBranch).not.toContain("Tentar novamente");
    expect(neutralBranch).not.toContain("warning");
  });
  it("uma falha real continua a mostrar o aviso e «Tentar novamente»",()=>{
    expect(diagRun).toMatch(/setReady\(false\);setSaveError\(true\);setDraft\(result\.draft\);return;/u);
    expect(diagRun).toMatch(/Estamos a confirmar o teu progresso[\s\S]{0,200}Tentar novamente/u);
  });
  it("com o motor de Matemática A já descarregado, «A preparar Matemática A…» não pisca",()=>{
    expect(source).toContain("const engineReady=mathEngineReady||!!mathEngineModule;");
    expect(source).toContain("const recoveryReady=diagnosticRecoveryReady||!!diagnosticRecoveryModule;");
    expect(source).toMatch(/if\(mathSurface&&\(!engineReady\|\|\(diagnosticSurface&&!recoveryReady\)\)\)return/u);
  });
});
