import {describe,expect,it} from "vitest";
import {readFileSync} from "node:fs";

// Pedido do product owner (2026-12-12, teste na app Android): no Progresso, as caixas
// Preparação e Objetivo têm a cor dos cartões do Treinar e o mesmo rótulo nas duas.
const globals=readFileSync(new URL("../../app/globals.css",import.meta.url),"utf8");

function lastDeclaration(selector,property){
  const rules=globals.split("}").map(rule=>rule.trim()).filter(rule=>rule.split("{")[0].trim().endsWith(selector));
  const values=rules.map(rule=>(rule.split("{")[1]||"").match(new RegExp(`(?:^|;)${property}:([^;]+)`))).filter(Boolean).map(match=>match[1]);
  return values.at(-1);
}

describe("Progresso: caixas Preparação e Objetivo",()=>{
  it("usam o fundo dos cartões do Treinar",()=>{
    expect(lastDeclaration(".trainChoices>button,.trainChoices>button:nth-child(even)","background")).toBe("var(--app-card-dark)");
    expect(lastDeclaration(".progressHero>div,.progressHero>p","background")).toBe("var(--app-card-dark)");
  });
  it("os dois rótulos têm o mesmo tipo de letra (referência: Objetivo)",()=>{
    const selector=".progressHero>div>small,.progressHero>p>small";
    expect(lastDeclaration(selector,"font-size")).toBe("12px");
    expect(lastDeclaration(selector,"font-weight")).toBe("950");
    expect(lastDeclaration(selector,"letter-spacing")).toBe(".06em");
  });
  it("o valor de cada área não se parte em duas linhas («10» / «0»)",()=>{
    expect(lastDeclaration(".progressOverview>div>b","white-space")).toBe("nowrap");
  });
});
