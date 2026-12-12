import {describe,expect,it} from "vitest";
import {readFileSync} from "node:fs";

// Teste na app Android (2026-12-11): com a página por baixo da barra de estado,
// cada ecrã somava env(safe-area-inset-top) à sua maneira e o topo saltava ao
// mudar de menu. Na app, a altura da barra entra uma única vez (no body) e os
// contentores do ecrã usam --approva-safe-top, que vale 0 na app e env() no browser.
const globals=readFileSync(new URL("../../app/globals.css",import.meta.url),"utf8");
const native=readFileSync(new URL("../../app/launch-splash.css",import.meta.url),"utf8");

function rulesUsingTopInset(css){
  return css.split("}").filter(rule=>rule.includes("env(safe-area-inset-top")).map(rule=>rule.trim());
}

describe("barra de estado nas apps",()=>{
  it("na app, a altura da barra entra uma vez no body e os ecrãs ficam como no browser",()=>{
    expect(native).toContain("html.nativeApp{--approva-safe-top:0px}");
    expect(native).toContain("html.nativeApp body{padding-top:env(safe-area-inset-top,0px)}");
  });
  it("os contentores dos ecrãs não somam a barra de estado por conta própria",()=>{
    const bare=rulesUsingTopInset(globals).filter(rule=>rule.replace(/var\(--approva-safe-top,env\(safe-area-inset-top\)\)/g,"").includes("env(safe-area-inset-top"));
    // Só os painéis fixos por cima do ecrã (Missão diária) usam a barra diretamente.
    expect(bare.length).toBeGreaterThan(0);
    for(const rule of bare)expect(rule).toMatch(/\.dailyMission(Overlay|Modal)\{/);
  });
});
