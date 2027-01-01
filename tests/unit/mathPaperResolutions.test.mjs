import {describe,expect,it} from "vitest";
import {gradeResponse,stepFeedback} from "../../app/lib/constructedResponse.js";
import {wrongLines} from "../../app/lib/lineChecks.js";
import {asMath} from "../../app/lib/plainWriting.js";
import {CONCEPT_ERRORS,INCOMPLETE_RESOLUTIONS,MISSING_ONE_THING,ONE_SLIP,PAPER_RESOLUTIONS} from "./mathPaperResolutions.fixture.mjs";
import {STEP_QUESTIONS,questionWith} from "./mathQuestions.fixture.mjs";

const grade=(id,text)=>gradeResponse(questionWith(id),text);
const cases=table=>Object.entries(table).flatMap(([id,rows])=>rows.map(row=>Array.isArray(row)?[id,...row]:[id,row]));
const shown=(id,text,result)=>`${id} «${text.replace(/\n/g," ⏎ ")}» ${result.points}/${result.maxPoints} ${result.stepResults.filter(row=>row.points<row.maxPoints).map(row=>`${row.stepId}:${row.points}`).join(" ")}`;

// Mini-exames e exames: uma caixa só, como a folha de prova. Critérios gerais da prova 635 (IAVE, 2026): um passo
// que se vê sem dúvida noutra parte da resolução conta por inteiro (situação 5).
describe("uma resolução certa, escrita como no papel",()=>{
  it("há pelo menos duas por pergunta, do banco e dos exames",()=>{
    expect(STEP_QUESTIONS.filter(({id})=>!((PAPER_RESOLUTIONS[id]||[]).length>1)).map(({id})=>id)).toEqual([]);
  });
  it("vale a cotação toda",()=>{
    const lost=cases(PAPER_RESOLUTIONS).flatMap(([id,text])=>{const result=grade(id,text);return result.points===result.maxPoints?[]:[shown(id,text,result)]});
    expect(lost).toEqual([]);
  },60000);
  it("com a resposta-modelo de cada etapa em cada linha, também",()=>{
    const lost=STEP_QUESTIONS.flatMap(({id,response})=>{const text=response.steps.map(({expected})=>expected).join("\n"),result=grade(id,text);return result.points===result.maxPoints?[]:[shown(id,text,result)]});
    expect(lost).toEqual([]);
  },60000);
  it("nenhuma linha dá um falso alarme",()=>{
    const roots={"CRV2-10FUN-STEPS-1":{x:[4]},"CRV2-10FUN-EXT-STEPS-1":{x:[2]},"CRV2-11CD-MON-STEPS-1":{x:[2]},"CRV2-12FCONT-ASS-STEPS-1":{x:[3]},"CRV2-12EXPL-STEPS-1":{x:[3]},"CRV2-12EXPL-LOG-STEPS-1":{x:[9]},"CRV2-10FUN-MOD-STEPS-1":{x:[1,3]},"CRV2-11TRIG-STEPS-1":{x:[Math.PI/6,5*Math.PI/6]},"CRV2-11TRIG-MOD-STEPS-1":{h:[20]}};
    const alarms=cases(PAPER_RESOLUTIONS).flatMap(([id,text])=>{const {q}=questionWith(id),variable=/(?<!\p{L})x(?!\p{L})/u.test(q);return wrongLines(asMath(text,{variable}).split("\n"),{rounds:/arredond/iu.test(q),solutions:roots[id]||{},statement:q}).map(({note})=>`${id} «${text.replace(/\n/g," ⏎ ")}»: ${note}`)});
    expect(alarms).toEqual([]);
  });
});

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
  it("e um erro não passa a valer mais",()=>{
    const over=[". ","; ",", logo "," => "].flatMap(mark=>[CONCEPT_ERRORS,INCOMPLETE_RESOLUTIONS].flatMap(table=>joined(table,mark)).flatMap(([id,max,text])=>{const result=grade(id,text);return result.points<=max?[]:[`${shown(id,text,result)} (máximo ${max})`]}));
    expect(over).toEqual([]);
    const slips=[". ","; ",", logo "].flatMap(mark=>joined(ONE_SLIP,mark)).map(([id,min,text])=>({id,min,text,result:grade(id,text)}));
    expect(slips.filter(({min,result})=>result.points<min||result.points===result.maxPoints).map(({id,text,result})=>shown(id,text,result))).toEqual([]);
  },120000);
  it("não demora: a pior resposta errada corrige-se num instante",()=>{
    const started=Date.now();
    for(const text of ["x-1>0 <=> x>1, x-1=3, x=4, 4>1 logo S={4}","x-1>0 <=> x>1; x-1=3²=9; x=10; 10>1 logo S={10}"])grade("CRV2-12EXPL-LOG-STEPS-1",text);
    expect(Date.now()-started).toBeLessThan(3000);
  });
});

// Situação 2: um processo que não respeita as instruções vale zero, e as etapas que dependem dele também.
describe("o processo que o enunciado manda usar",()=>{
  it("com outro processo, vale zero, e diz ao aluno qual era",()=>{
    const result=grade("CRV2-12INT-AREA-STEPS-1","É um triângulo de base 2 e altura 2, A=2×2/2=2");
    expect(result.points).toBe(0);
    expect(stepFeedback(result.stepResults[0])).toBe("A pergunta manda usar a primitiva do integrando, e usaste outro processo. Esta etapa e as que dependem dela valem zero, como no exame nacional.");
  });
  it("quem usa o processo pedido pode falar do triângulo",()=>{
    expect(grade("CRV2-12INT-AREA-STEPS-1","∫₀² x dx=[x²/2]₀²=2-0=2, que é a área do triângulo").points).toBe(35);
  });
});

// O que não está escrito só conta quando se vê noutro sítio. Falta o que o enunciado pede à parte? Situação 10: −1, se
// for só a passagem final; senão, perde-se essa etapa.
describe("uma resolução a que falta alguma coisa",()=>{
  it("perde só o que falta",()=>{
    expect(cases(MISSING_ONE_THING).flatMap(([id,points,text])=>{const result=grade(id,text);return result.points===points?[]:[`${shown(id,text,result)} (devia ter ${points})`]})).toEqual([]);
  });
  it("diz ao aluno o que falta",()=>{
    const row=grade("CRV2-10GS-BAR-STEPS-1","xG=(0+6+0)/3=2\nyG=(0+0+3)/3=1").stepResults.at(-1);
    expect(stepFeedback(row)).toBe("Os valores já lá estão, mas falta apresentar G como um par ordenado. Perdes 1 ponto, como no exame nacional.");
  });
  // Situação 3: só o resultado vale zero, mesmo repetido («x=4», e depois «O zero é 4»).
  it("só o resultado, ou só uma parte, nunca vale mais do que isso",()=>{
    expect(cases(INCOMPLETE_RESOLUTIONS).flatMap(([id,max,text])=>{const result=grade(id,text);return result.points<=max?[]:[`${shown(id,text,result)} (máximo ${max})`]})).toEqual([]);
    for(const text of ["x=4","4","x=4\nO zero é 4","x=5\nO zero é 5","o zero é 4 porque sim"])expect([text,grade("CRV2-10FUN-STEPS-1",text).reason]).toEqual([text,"final_result_only"]);
    for(const [id,text] of [["CRV2-10GA-STEPS-1","O declive é o quociente entre a variação das ordenadas e a variação das abcissas."],["CRV2-10ELE-DHONDT-STEPS-1","A=3, B=1, C=0"],["CRV2-10ELE-DHONDT-STEPS-1","A=3\nB=1\nC=0"],["CRV2-10FIN-STEPS-1","O montante é 1050 euros."],["CRV2-12FCONT-STEPS-1","Como x+3 é contínua, substitui-se x=3 e o limite é 6."]])expect([text,grade(id,text).reason]).toEqual([text,"final_result_only"]);
    for(const text of ["3x=12 <=> x=4","3x=12, logo x=4","3x=12\no zero de f é 4","x=12/3=4"])expect([text,grade("CRV2-10FUN-STEPS-1",text).points]).toEqual([text,35]);
    expect(grade("CRV2-10FIN-STEPS-1","O montante é 1000+50 = 1050 euros.").points).toBe(35);
  });
});

// Situações 7 e 8: um engano ocasional numa conta, ou um algarismo mal copiado, tira 1 ponto; o resto conta pelo que
// lá está (Nota 2).
describe("uma resolução com um só engano",()=>{
  it("perde 1 ponto, e o resto conta a partir daí",()=>{
    const rows=cases(ONE_SLIP).map(([id,min,text])=>({id,min,text,result:grade(id,text)}));
    expect(rows.filter(({min,result})=>result.points<min).map(({id,text,result})=>shown(id,text,result))).toEqual([]);
    // Nenhum passa despercebido, e em média não custa mais de 2 pontos em 35.
    expect(rows.filter(({result})=>result.points===result.maxPoints).map(({id,text,result})=>shown(id,text,result))).toEqual([]);
    expect(rows.reduce((sum,{result})=>sum+result.maxPoints-result.points,0)/rows.length).toBeLessThan(2);
  },60000);
  // Um algarismo ou um sinal trocado, em cada sítio das resoluções certas (uma amostra: são mais de dois mil).
  it("um algarismo ou um sinal trocado quase nunca custa mais de 2 pontos",()=>{
    const raised="⁰¹²³⁴⁵⁶⁷⁸⁹",lost=[];let count=0;
    for(const [id,text] of cases(PAPER_RESOLUTIONS))for(let index=0;index<text.length;index++){
      const char=text[index],after=text[index+1]||"";
      const next=/\d/.test(char)?String((Number(char)+1)%10):raised.includes(char)?raised[(raised.indexOf(char)+1)%10]:char==="+"&&after!=="∞"?"-":/[-−]/.test(char)&&!/[∞>\p{L}]/u.test(after)&&!/\p{L}/u.test(text[index-1]||"")?"+":null;
      if(next===null||count++%37)continue;
      const result=grade(id,text.slice(0,index)+next+text.slice(index+1));
      lost.push(result.maxPoints-result.points);
    }
    expect(lost.length).toBeGreaterThan(150);
    expect(lost.filter(points=>points<=2).length/lost.length).toBeGreaterThan(0.85);
    // E quase nenhum passa despercebido.
    expect(lost.filter(points=>points>0).length/lost.length).toBeGreaterThan(0.75);
  },60000);
});

describe("um erro de conceito, ou uma etapa em falta",()=>{
  it("nunca passa por um engano ocasional",()=>{
    const over=cases(CONCEPT_ERRORS).flatMap(([id,max,text])=>{const result=grade(id,text);return result.points<=max?[]:[`${shown(id,text,result)} (máximo ${max})`]});
    expect(over).toEqual([]);
  },60000);
});

// [pergunta, resolução, pontos de cada etapa, [etapa, o que o aluno lê]]
const CASES=[
  ["CRV2-10GS-BAR-STEPS-1","xG=(0+6+0)/3=3\nyG=(0+0+3)/3=1\nG=(3,1)",[8,8,9,9],["xg","Há um engano numa conta: «(0+6+0)/3» é 2, não 3. Perdes só 1 ponto, como no exame nacional, e o resto conta."]],
  ["CRV2-12INT-BARROW-STEPS-1","F(x)=x³+x\nF(2)-F(0)=(6+2)-0=8",null,["values","Há um engano a escrever: escreveste «(6+2)-0» em vez de «(8+2)-0». Perdes só 1 ponto, como no exame nacional, e o resto conta."]],
  ["CRV2-10FUN-MOD-STEPS-1","V(2,-1)\n|x-2|-1=0\n|x-2|=1\nx-2=1 ou x-2=-1\nx=4 ou x=1",[9,9,9,7],["zeros","Há um engano numa conta: escreveste «x=4» em vez de «x=3». Perdes só 1 ponto, como no exame nacional, e o resto conta."]],
  ["CRV2-12CPLX-MOD-STEPS-1","|z|=√(3²+(-4)²)=√(9+18)=√27",[10,7,8,9],["sum","O caminho está certo, mas o último resultado não: «3²+(−4)²» é 25, não 9+18. Perdes 1 ponto, como no exame nacional."]],
  // Nota 2: cada grandeza fica com o seu valor, mesmo com as duas na mesma linha.
  ["CRV2-10GA-DIST-STEPS-1","Δx=3-(-1)=5, Δy=5-2=3\nAB=√(25+9)=√34",[6,7,11,10],["distance",null]],
  // A soma certa só se vê na conta da média; a frase errada conta como engano, na etapa dela.
  ["CRV2-10EST-STEPS-1","A soma é 17\nSão 4 observações\nA média é 16/4 = 4",[9,8,17],["sum","Há um engano numa conta: escreveste «A soma é 17», mas a seguir usaste 16. Perdes só 1 ponto, como no exame nacional, e o resto conta."]],
  ["CRV2-10EST-STEPS-1","A soma é 16. São 5 observações. A média é 16/4 = 4.",[10,7,17],["count","Há um engano a escrever: escreveste «São 5 observações» em vez de «São 4 observações». Perdes só 1 ponto, como no exame nacional, e o resto conta."]],
  // Partir a frase não faz desaparecer o que está errado.
  ["CRV2-11PE-STEPS-1","u·v=6-4=2≠1, logo não são perpendiculares",[12,13,9],["conclusion",null]],
  ["CRV2-12IE-IC-STEPS-1","50-3 = 47\n50+3 = 53\n[47, 53]\nTemos 95% de confiança que a média da população está entre 47 e 54",null,["interpretation",null]],
  // Dois descontos diferentes na mesma etapa: o aluno lê os dois.
  ["CRV2-11FUN-RUFFINI-STEPS-1","P(2)=8-16+2+6=0\nP(x)=(x-2)(x²-2x-3)\nx²-2x-3=0 <=> x=3 ou x=-1\nP(x)=(x-2)(x-3)(x+2)",[10,12,11],["factorization","Está certo até aqui, mas falta a passagem final. Perdes 1 ponto, como no exame nacional. Além disso, há um engano: escreveste «P(x)=(x-2)(x-3)(x+2)», mas é «x³−4x²+x+6». Perdes mais 1 ponto."]]
];
describe("onde está o engano, e o que o aluno lê",()=>{
  it.each(CASES)("%s «%s»",(id,text,points,[step,message])=>{
    const result=grade(id,text),row=result.stepResults.find(({stepId})=>stepId===step);
    if(points)expect(result.stepResults.map(other=>other.points)).toEqual(points);
    else expect(result.points).toBe(result.maxPoints-1);
    if(message)expect(stepFeedback(row)).toBe(message);
  });
  it("mostra sempre o que o aluno escreveu, e não a versão corrigida",()=>{
    const text="xG=(0+6+0)/3=3\nyG=(0+0+3)/3=1\nG=(3,1)";
    for(const row of grade("CRV2-10GS-BAR-STEPS-1",text).stepResults)for(const part of String(row.answer||row.inView).split("; "))expect(text).toContain(part);
  });
});

// «m=1/2» e, por baixo, «m=1», sem mais nada: nada diz qual dos dois vale. Com o resto da resolução, já se sabe.
describe("dois valores para a mesma grandeza",()=>{
  const step=(result,id)=>result.stepResults.find(({stepId})=>stepId===id);
  it("sem mais nada escrito, não se escolhe nenhum",()=>{
    for(const [id,name,text] of [["CRV2-10GA-STEPS-1","slope","m=1/2\nm=2/2"],["CRV2-10GA-VET-STEPS-1","dx","Δx=3\nΔx=4"],["CRV2-12RAE-STEPS-1","lower","1,41²=1,9881\n1,41²=2,9881"]]){
      const result=grade(id,text);
      expect([text,step(result,name).reason,step(result,name).points,result.reviewRequired]).toEqual([text,"conflicting_results",0,true]);
    }
  });
  it("com as contas à vista, é um engano a escrever",()=>{
    expect(grade("CRV2-10GA-VET-STEPS-1","Δx=3\nΔx=4\nAB=(3,4)\n|AB|=√(9+16)=5").points).toBe(34);
    expect(grade("CRV2-10GA-STEPS-1","Δy=4-2=2\nΔx=5-1=4\nm=2/4\nm=1/3").points).toBe(27);
  });
  // «P» é um nome geral. «P(A)» é sempre o mesmo acontecimento: usá-lo para três é um erro de escrita (situação 18).
  it("o mesmo nome para grandezas diferentes, todas certas",()=>{
    expect(grade("MFE2-12PROB-DADO","P=5/6\nP=625/1296\nP=1-625/1296=671/1296").points).toBe(15);
    const result=grade("MFE2-12PROB-DADO","P(A)=5/6\nP(A)=625/1296\nP(A)=671/1296");
    expect(result.points).toBe(14);
    expect(stepFeedback(step(result,"atLeastOne"))).toBe("O resultado está certo, mas deste o mesmo nome, «P(A)», a valores diferentes. Perdes 1 ponto no total da pergunta, como no exame nacional.");
  });
});

// A procura do algarismo trocado só serve para a resolução inteira numa caixa.
describe("nas caixas de cada etapa, nada muda",()=>{
  it("um valor errado, sozinho na sua caixa, vale zero",()=>{
    const result=gradeResponse(questionWith("CRV2-10FIN-STEPS-1"),{steps:{interest:"J=60",capital:"1050",conclusion:"O montante é 1050 €"}});
    expect(result.stepResults[0].points).toBe(0);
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
