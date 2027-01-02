import {describe,expect,it} from "vitest";
import {grade,pauseBetweenTests,shown} from "./mathGradingHelpers.mjs";
import {EVERYDAY_MISTAKES,EVERYDAY_RESOLUTIONS,KNOWN_LIMITS,rowsIn} from "./mathEverydayResolutions.fixture.mjs";

pauseBetweenTests();

// Como quem escreve num telemóvel: por palavras, com as contas seguidas, com tudo numa linha.
const RIGHT=rowsIn(EVERYDAY_RESOLUTIONS),MISTAKES=rowsIn(EVERYDAY_MISTAKES),PARTS=6;
const part=(rows,index)=>rows.filter((_,position)=>position%PARTS===index);
const lost=rows=>rows.flatMap(([id,text])=>{const result=grade(id,text);return result.points===result.maxPoints?[]:[shown(id,text,result)]});

describe("resoluções certas, com a escrita do dia a dia",()=>{
  it("são mais de quinhentas, escritas antes de experimentar",()=>{expect(RIGHT.length).toBeGreaterThan(500)});
  it.each(Array.from({length:PARTS},(_,index)=>[index+1,index]))("valem a cotação toda (parte %i)",(name,index)=>{expect(lost(part(RIGHT,index))).toEqual([])},60000);
  // A mesma resolução com as linhas juntas. Uma em cada trinta pode perder alguma coisa, mas nunca por um engano que
  // não está lá.
  it.each([[", "],["; "],[". "],[", logo "],[" => "]])("juntas por «%s», não aparece nenhum engano que não existe",mark=>{
    const joined=part(RIGHT,PARTS-1).map(([id,text])=>[id,text.split("\n").map(line=>line.trim()).filter(Boolean).map((line,index,lines)=>index<lines.length-1?line.replace(/[.;,]$/,""):line).join(mark)]);
    expect(joined.length).toBeGreaterThan(80);
    expect(lost(joined).length,lost(joined).join("\n")).toBeLessThanOrEqual(3);
    expect(joined.flatMap(([id,text])=>{const result=grade(id,text);return result.stepResults.some(row=>row.slips?.length)?[shown(id,text,result)]:[]})).toEqual([]);
  },120000);
});

// Cotadas à mão pelos critérios gerais da prova 635 (IAVE, 2026), antes de experimentar.
describe("resoluções com um engano, com a escrita do dia a dia",()=>{
  it.each(Array.from({length:PARTS},(_,index)=>[index+1,index]))("têm os pontos que os critérios dão (parte %i)",(name,index)=>{
    expect(part(MISTAKES,index).flatMap(([id,min,max,text])=>{const result=grade(id,text);return result.points>=min&&result.points<=max?[]:[`${shown(id,text,result)} (devia ter de ${min} a ${max})`]})).toEqual([]);
  },60000);
  it("os limites conhecidos são poucos e não pioram",()=>{
    const limits=rowsIn(KNOWN_LIMITS),away=(points,min,max)=>Math.max(0,min-points,points-max);
    expect(limits.length).toBeLessThanOrEqual(5);
    expect(limits.flatMap(([id,min,max,now,text])=>{const result=grade(id,text);return away(result.points,min,max)<=away(now,min,max)?[]:[shown(id,text,result)]})).toEqual([]);
  });
});
