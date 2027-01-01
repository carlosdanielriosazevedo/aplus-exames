import {describe,expect,it} from "vitest";
import {cases,grade,pauseBetweenTests,shown} from "./mathGradingHelpers.mjs";
import {CONCEPT_ERRORS,INCOMPLETE_RESOLUTIONS,ONE_SLIP,PAPER_RESOLUTIONS} from "./mathPaperResolutions.fixture.mjs";

pauseBetweenTests();

// Num telemóvel, a resolução vem muitas vezes toda seguida. A mesma resolução vale o mesmo, com uma igualdade por
// linha ou com tudo na mesma (layoutsOf, em plainWriting.js).
describe("a mesma resolução, toda na mesma linha",()=>{
  const inOneLine=(text,mark)=>{const lines=text.split("\n").map(line=>line.trim()).filter(Boolean);return lines.length<2?null:lines.map((line,index)=>index<lines.length-1?line.replace(/[.;,]$/,""):line).join(mark)};
  const joined=(table,mark)=>cases(table).flatMap(([id,...row])=>{const text=inOneLine(row.at(-1),mark);return text?[[id,...row.slice(0,-1),text]]:[]});
  it.each([[". "],["; "],[", logo "],[" então "],[" => "],[", "]])("separada por «%s», uma resolução certa continua a valer tudo",mark=>{
    const rows=joined(PAPER_RESOLUTIONS,mark),lost=rows.flatMap(([id,text])=>{const result=grade(id,text);return result.points===result.maxPoints?[]:[shown(id,text,result)]});
    expect(rows.length).toBeGreaterThan(380);
    // Com vírgulas, uma lista («4800, 2400, 1600») e as igualdades confundem-se: uma em cada cinquenta pode perder.
    expect(lost.length,lost.join("\n")).toBeLessThanOrEqual(mark===", "?9:3);
  },120000);
  it.each([[". "],["; "],[", logo "],[" => "]])("separada por «%s», um erro não passa a valer mais",mark=>{
    const over=[CONCEPT_ERRORS,INCOMPLETE_RESOLUTIONS].flatMap(table=>joined(table,mark)).flatMap(([id,max,text])=>{const result=grade(id,text);return result.points<=max?[]:[`${shown(id,text,result)} (máximo ${max})`]});
    expect(over).toEqual([]);
  },120000);
  it.each([[". "],["; "],[", logo "]])("separada por «%s», um engano continua a custar pouco, e não passa despercebido",mark=>{
    const slips=joined(ONE_SLIP,mark).map(([id,min,text])=>({id,min,text,result:grade(id,text)}));
    expect(slips.filter(({min,result})=>result.points<min||result.points===result.maxPoints).map(({id,text,result})=>shown(id,text,result))).toEqual([]);
  },120000);
  it("não demora: a pior resposta errada corrige-se num instante",()=>{
    const started=Date.now();
    for(const text of ["x-1>0 <=> x>1, x-1=3, x=4, 4>1 logo S={4}","x-1>0 <=> x>1; x-1=3²=9; x=10; 10>1 logo S={10}"])grade("CRV2-12EXPL-LOG-STEPS-1",text);
    expect(Date.now()-started).toBeLessThan(3000);
  });
});

describe("uma resposta enorme não prende o ecrã",()=>{
  // O tempo cresce com o tamanho, e não com o quadrado dele.
  it.each([["palavras","a soma dos valores é ".repeat(200)],["pontos","x=4. ".repeat(500)],["sem espaços","3x=12;".repeat(500)],["letras","x de ".repeat(600)]])("uma só linha com milhares de letras: %s",(name,text)=>{
    const started=Date.now();
    grade("MFE1-11SUC-PG",text);
    expect(Date.now()-started).toBeLessThan(5000);
  });
  it("um parágrafo comprido, como quem explica tudo, vale o mesmo",()=>{
    expect(grade("CRV2-11CD-MON-STEPS-1","Para estudar a monotonia começo por calcular a derivada, porque o sinal dela diz-me onde a função cresce e onde decresce. A função é f(x)=x²-4x, logo f'(x)=2x-4. A seguir procuro os zeros da derivada, ou seja, resolvo a equação 2x-4=0, que dá 2x=4, logo x=2. Agora estudo o sinal da derivada à esquerda e à direita de 2. Se x for menor do que 2, por exemplo 0, a derivada é negativa porque dá -4. Se x for maior do que 2, por exemplo 3, a derivada é positiva porque dá 2. Então f é decrescente em ]-∞,2] e crescente em [2,+∞[. Como a função passa de decrescente a crescente em x=2, tem aí um mínimo. O valor do mínimo é f(2)=4-8=-4. Portanto f tem mínimo -4 em x=2.").points).toBe(35);
  });
  it("200 linhas corrigem-se em poucos segundos",()=>{
    const started=Date.now();
    grade("CRV2-10FUN-STEPS-1",Array.from({length:200},(_,index)=>`3x=${index}=√(${index}+1)+2`).join("\n"));
    expect(Date.now()-started).toBeLessThan(5000);
  });
});
