import {readFileSync} from "node:fs";
import {describe,expect,it} from "vitest";

const css=readFileSync(new URL("../../app/exam-hub-contrast.css",import.meta.url),"utf8");
const math=readFileSync(new URL("../../app/clientApp.js",import.meta.url),"utf8");
const portuguese=readFileSync(new URL("../../app/components/PortugueseSubject.js",import.meta.url),"utf8");
const physicsChemistry=readFileSync(new URL("../../app/components/PhysicsChemistrySubject.js",import.meta.url),"utf8");

describe("exam hub Apronso contrast",()=>{
  it("forces readable navy text inside the light exam callout",()=>{
    expect(css).toContain(".examHub .apronsoNudge.dark p");
    expect(css).toContain("color:var(--app-navy)");
  });

  it.each([
    ["Matemática A",math],
    ["Português",portuguese],
    ["Física e Química A",physicsChemistry]
  ])("keeps the exam rules one tap away in %s",(_subject,source)=>{
    expect(source).toContain("examHub");
    // Product owner (2026-11-28): sem caixa do Apronso no ecrã de exames; a regra
    // «sem pistas durante as perguntas» fica em «Como funciona um exame?».
    expect(source).not.toContain('ApronsoNudge pose="crossed" tone="dark">Aqui não dou pistas');
    expect(source).toContain("ⓘ Como funciona um exame?");
    expect(source).toContain("Não dou pistas durante as perguntas");
  });
});
