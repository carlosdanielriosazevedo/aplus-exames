import {describe,it,expect} from "vitest";
import {MATH_FULL_EXAM_2_BLUEPRINT,MATH_FULL_EXAM_2_CONSTRUCTED} from "../../app/data/mathFullExamModel2.js";
import {MATH_FULL_EXAM_BLUEPRINT,MATH_OPTIONAL_THEME_IDS} from "../../app/data/mathFullExamModel1.js";
import {MATH_FULL_EXAM_BLUEPRINTS,mathFullExamBlueprint} from "../../app/data/mathFullExams.js";
import {MATH_FULL_EXAM_IDS} from "../../app/lib/mathFullExamDraft.js";
import {applyMathFullExam,gradeMathFullExam,mathFullExamDraftItemIds,mathFullExamRows} from "../../app/lib/mathFullExam.js";
import {gradeResponse} from "../../app/lib/constructedResponse.js";
import {emptyScores} from "../../app/lib/engine.js";
import {effortXp} from "../../app/lib/competition.js";

const bp=MATH_FULL_EXAM_2_BLUEPRINT;
const byId=Object.fromEntries(MATH_FULL_EXAM_2_CONSTRUCTED.map(item=>[item.id,item]));
const stepOf=(id,stepId)=>byId[id].response.steps.find(step=>step.id===stepId);
const gcd=(a,b)=>b?gcd(b,a%b):Math.abs(a);

describe("Exame Completo de Matemática A · Modelo 2 · estrutura",()=>{
  it("12 obrigatórios (160 pontos, um deles com três versões) + 6 opcionais, contam os 4 melhores",()=>{
    expect(bp.id).toBe("mat-635-sim-2");
    expect(bp.mandatoryItems).toHaveLength(11);
    expect(bp.optionalThemeItems.map(row=>[row.id,row.optionalTheme])).toEqual([["MFE2-12IE-INTERVALO","inferencia"],["MFE2-12INT-PRIMITIVA","integrais"],["MFE2-12MAT-ESCALA","matrizes"]]);
    expect(bp.optionalItems).toHaveLength(6);
    expect(bp.mandatoryItems.reduce((sum,row)=>sum+row.examPoints,0)+15).toBe(160);
    const best=[...bp.optionalItems].map(row=>row.examPoints).sort((a,b)=>b-a).slice(0,bp.optionalCounted);
    expect(best.reduce((a,b)=>a+b,0)).toBe(40);
    expect([bp.durationMinutes,bp.toleranceMinutes,bp.totalPoints]).toEqual([150,30,200]);
    const ids=mathFullExamDraftItemIds(bp);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it("não repete nenhum item do Modelo 1",()=>{
    const model1=new Set(mathFullExamDraftItemIds(MATH_FULL_EXAM_BLUEPRINT));
    expect(mathFullExamDraftItemIds(bp).filter(id=>model1.has(id))).toEqual([]);
  });
  it("cobre os três anos e os itens de escolha vêm do banco de exame",()=>{
    const rows=mathFullExamRows(bp);
    expect([...new Set(rows.map(row=>row.themeId.slice(0,2)))].sort()).toEqual(["10","11","12"]);
    expect(rows.some(row=>row.themeId==="10-est")).toBe(true);
    for(const row of rows.filter(row=>!row.response)){
      expect(row.contexts).toContain("exam");
      expect(row.o).toHaveLength(4);
      expect(Number.isInteger(row.a)).toBe(true);
    }
  });
  it("cada item de construção é original, por etapas que somam os pontos e sem texto livre",()=>{
    for(const item of MATH_FULL_EXAM_2_CONSTRUCTED){
      expect(item.id.startsWith("MFE2-")).toBe(true);
      expect(item.reviewStatus).toBe("prototype");
      expect(item.response.steps.reduce((sum,step)=>sum+step.points,0)).toBe(item.points);
      expect(item.response.steps.every(step=>step.type!=="text")).toBe(true);
      expect(item.sol.length).toBeGreaterThan(40);
    }
  });
  it("o registo de modelos coincide com os ids usados para detetar rascunhos",()=>{
    expect(MATH_FULL_EXAM_BLUEPRINTS.map(row=>row.id)).toEqual([...MATH_FULL_EXAM_IDS]);
    expect(mathFullExamBlueprint("mat-635-sim-2")).toBe(bp);
    expect(mathFullExamBlueprint("inexistente")).toBe(null);
  });
});

describe("Exame Completo de Matemática A · Modelo 2 · oráculo independente",()=>{
  it("pelo menos um 6 em quatro lançamentos",()=>{
    let favourable=0;
    for(let a=1;a<=6;a++)for(let b=1;b<=6;b++)for(let c=1;c<=6;c++)for(let d=1;d<=6;d++)if([a,b,c,d].includes(6))favourable++;
    const g=gcd(favourable,1296),p=stepOf("MFE2-12PROB-DADO","atLeastOne");
    expect([p.numerator,p.denominator]).toEqual([favourable/g,1296/g]);
    const none=stepOf("MFE2-12PROB-DADO","none");
    expect(none.numerator/none.denominator).toBeCloseTo((5/6)**4,12);
  });
  it("4^x−3·2^x−4=0 só tem a solução x=2",()=>{
    const f=x=>4**x-3*2**x-4;
    expect(f(2)).toBe(0);
    // f é negativa à esquerda de 2 e positiva à direita: não há outra raiz.
    for(let x=-20;x<2;x+=0.01)expect(f(x)).toBeLessThan(0);
    for(let x=2.01;x<10;x+=0.01)expect(f(x)).toBeGreaterThan(0);
  });
  it("mínimo de x−2ln(x) em x=2, valor 2−2ln(2)",()=>{
    const f=x=>x-2*Math.log(x),d=x=>(f(x+1e-6)-f(x-1e-6))/2e-6;
    expect(Math.abs(d(2))).toBeLessThan(1e-6);
    expect(f(2)).toBeLessThan(f(1.9));expect(f(2)).toBeLessThan(f(2.1));
    expect(f(2)).toBeCloseTo(2-2*Math.log(2),12);
  });
  it("continuidade em x=2 exige k=1",()=>{
    const left=x=>(x*x+x-6)/(x-2);
    expect(left(2-1e-9)).toBeCloseTo(stepOf("MFE2-12FCONT-CONTINUIDADE","leftLimit").value,6);
    const k=stepOf("MFE2-12FCONT-CONTINUIDADE","k").value;
    expect(2*2+k).toBe(5);
  });
  it("z²−4z+13=0 tem soluções 2±3i, de módulo √13",()=>{
    for(const im of [3,-3]){
      const [re,i]=[2,im];
      const sqRe=re*re-i*i,sqIm=2*re*i;
      expect([sqRe-4*re+13,sqIm-4*i]).toEqual([0,0]);
      expect(Math.hypot(re,i)).toBeCloseTo(Math.sqrt(13),12);
    }
    expect(stepOf("MFE2-12CPLX-EQUACAO","discriminant").value).toBe(16-4*13);
  });
  it("sen(α)=3/5 no 2.º quadrante",()=>{
    const alpha=Math.PI-Math.asin(3/5);
    const ratio=step=>step.numerator/step.denominator;
    expect(Math.cos(alpha)).toBeCloseTo(ratio(stepOf("MFE2-11TRIG-RAZOES","cosine")),12);
    expect(Math.tan(alpha)).toBeCloseTo(ratio(stepOf("MFE2-11TRIG-RAZOES","tangent")),12);
    const e=Math.cos(Math.PI-alpha)-2*Math.sin(Math.PI/2+alpha);
    expect(e).toBeCloseTo(ratio(stepOf("MFE2-11TRIG-RAZOES","expression")),12);
  });
  it("progressão aritmética com u3=7 e u10=28",()=>{
    const r=(28-7)/7,u=n=>7+(n-3)*r;
    expect([r,u(1),u(20)]).toEqual([3,1,58]);
    expect(Array.from({length:20},(_,k)=>u(k+1)).reduce((a,b)=>a+b,0)).toBe(590);
  });
  it("primitiva de e^x+2x com F(0)=3 e integral em [0,1]",()=>{
    const F=x=>Math.exp(x)+x*x+2,f=x=>Math.exp(x)+2*x;
    expect(F(0)).toBe(3);
    expect((F(1e-6)-F(-1e-6))/2e-6).toBeCloseTo(f(0),6);
    let integral=0;const n=200000,h=1/n;
    for(let i=0;i<n;i++)integral+=f((i+.5)*h)*h;
    expect(integral).toBeCloseTo(Math.E,6);
  });
  it("circunferência, inequação e intervalo de confiança",()=>{
    // Centro (2,−3) e raio 5: os pontos (7,−3) e (2,2) estão na circunferência.
    const c=(x,y)=>x*x+y*y-4*x+6*y-12;
    expect([c(7,-3),c(2,2),c(-3,-3)]).toEqual([0,0,0]);
    const ok=x=>x!==-1&&(2*x-1)/(x+1)>=1;
    expect([ok(-5),ok(-1.001),ok(-1),ok(0),ok(1.99),ok(2),ok(9)]).toEqual([true,true,false,false,false,true,true]);
    const se=12/Math.sqrt(64),margin=1.96*se;
    expect(se).toBe(stepOf("MFE2-12IE-INTERVALO","standardError").value);
    expect(margin).toBeCloseTo(stepOf("MFE2-12IE-INTERVALO","margin").value,10);
    expect(75-margin).toBeCloseTo(stepOf("MFE2-12IE-INTERVALO","lower").value,10);
    expect(75+margin).toBeCloseTo(stepOf("MFE2-12IE-INTERVALO","upper").value,10);
  });
  it("escala e translação com matrizes: imagem de C e área do triângulo",()=>{
    const mul=(A,B)=>A.map(row=>B[0].map((_,j)=>row.reduce((sum,value,k)=>sum+value*B[k][j],0)));
    const E=[[2,0],[0,3]],T=[-1,4];
    const image=([x,y])=>mul(E,[[x],[y]]).flat().map((value,index)=>value+T[index]);
    expect(mul(E,[[1],[5]]).flat()).toEqual([2,15]);
    const [A,B,C]=[[1,2],[3,2],[1,5]].map(image);
    expect(C).toEqual([1,19]);
    // Fórmula do laço (shoelace), independente da leitura dos catetos.
    const area=Math.abs(A[0]*(B[1]-C[1])+B[0]*(C[1]-A[1])+C[0]*(A[1]-B[1]))/2;
    expect(area).toBe(stepOf("MFE2-12MAT-ESCALA","area").value);
    const det=E[0][0]*E[1][1]-E[0][1]*E[1][0];
    expect(3*det).toBe(area);
    expect(stepOf("MFE2-12MAT-ESCALA","scale").accepted).toContain("(2,15)");
    expect(stepOf("MFE2-12MAT-ESCALA","image").accepted).toContain("(1,19)");
  });
});

// Para cada item: respostas certas (em várias escritas) e erros típicos, com os pontos esperados.
// Depois de um erro, as etapas seguintes contam pelo que o aluno fez a partir do seu valor (Nota 2
// dos critérios gerais da prova 635; decisão do product owner de 2026-12-31).
const W={
  "MFE2-12PROB-DADO":[[{single:"5/6",none:"625/1296",atLeastOne:"671/1296"},15],[{single:"P=5/6",none:"(5/6)^4=625/1296",atLeastOne:"P(A)=671/1296"},15],[{single:"1/6",none:"1/1296",atLeastOne:"4/6"},5],[{single:"5/6",none:"0,482",atLeastOne:"0,518"},13]],
  "MFE2-12EXPL-SUBSTITUICAO":[[{quadratic:"y^2-3y-4=0",admissible:"4",solution:"S={2}"},15],[{quadratic:"y²−3y−4=0",admissible:"2^x=4",solution:"x=2"},15],[{quadratic:"y^2-3y-4=0",admissible:"-1",solution:"S={2,0}"},5]],
  "MFE2-12FCD-MINIMO":[[{derivative:"f'(x)=1-2/x",critical:"2",minimum:"2-2ln(2)"},15],[{derivative:"f′(x)=(x−2)/x",critical:"x=2",minimum:"f(2)=2−ln(4)"},15],[{derivative:"f'(x)=1-2",critical:"1",minimum:"1"},5]],
  "MFE2-12FCONT-CONTINUIDADE":[[{leftLimit:"5",value:"f(2)=4+k",k:"1"},15],[{leftLimit:"lim f(x)=5",value:"k+4",k:"k=1"},15],[{leftLimit:"0",value:"k",k:"5"},0]],
  "MFE2-12CPLX-EQUACAO":[[{discriminant:"-36",roots:"z=2+3i ∨ z=2−3i",modulus:"√13"},15],[{discriminant:"Δ=−36",roots:"z=2±3i",modulus:"|z|=sqrt(13)"},15],[{discriminant:"36",roots:"z=2+3i",modulus:"13"},0]],
  "MFE2-11TRIG-RAZOES":[[{cosine:"-4/5",tangent:"-3/4",expression:"12/5"},15],[{cosine:"cos(α)=−4/5",tangent:"tg(α)=-3/4",expression:"E=12/5"},15],[{cosine:"4/5",tangent:"3/4",expression:"-12/5"},10]],
  "MFE2-11SUC-PA":[[{ratio:"3",first:"1",term:"58",sum:"590"},15],[{ratio:"r=3",first:"u1=1",term:"u20=58",sum:"S20=590"},15],[{ratio:"3",first:"1",term:"61",sum:"620"},12]],
  "MFE2-12INT-PRIMITIVA":[[{general:"e^x+x^2+C",particular:"e^x+x^2+2",integral:"e"},15],[{general:"F(x)=e^x+x²+C",particular:"F(x)=e^x+x²+2",integral:"∫₀¹ f(x) dx=e"},15],[{general:"e^x+x^2",particular:"e^x+x^2+3",integral:"e+1"},2]],
  "MFE2-10GA-CIRCUNFERENCIA":[[{reduced:"(x-2)^2+(y+3)^2=25",centre:"(2,-3)",radius:"5"},10],[{reduced:"(y+3)²+(x−2)²=5²",centre:"C=(2,−3)",radius:"r=√25=5"},10],[{centre:"(2,-3)",radius:"5"},6],
    // Ler o centro com os sinais trocados, ou r² por r, é não saber a regra: metade de cada etapa (situação 9).
    [{centre:"(-2,3)",radius:"25"},2]],
  "MFE2-11FUN-INEQUACAO":[[{reduced:"(x-2)/(x+1)>=0",solution:"]-∞,-1[∪[2,+∞["},10],[{reduced:"(x−2)/(x+1)≥0",solution:"x<−1 ∨ x≥2"},10],[{reduced:"(x-2)/(x+1)≥0",solution:"]-∞,-1]∪[2,+∞["},4]],
  "MFE2-12IE-INTERVALO":[[{standardError:"1,5",margin:"2,94",lower:"72,06",upper:"77,94"},10],[{standardError:"σ/√n=1,5",margin:"margem=2,94",lower:"72.06",upper:"77.94"},10],[{standardError:"0,1875",margin:"0,3675",lower:"74,63",upper:"75,37"},7]],
  "MFE2-12MAT-ESCALA":[
    [{scale:"(2,15)",image:"(1,19)",area:"18"},15],
    [{scale:"E×C=(2; 15)",image:"C'=(1, 19)",area:"Área=18 u.a."},15],
    // Soma T antes de multiplicar por E: E×(C+T)=(0,27).
    [{scale:"(2,15)",image:"(0,27)",area:"18"},10],
    // Esquece de dividir por 2.
    [{scale:"(2,15)",image:"(1,19)",area:"36"},10],
    // Multiplicação errada, mas a translação está bem aplicada ao ponto obtido.
    [{scale:"(2,5)",image:"(1,9)",area:"3"},5]
  ]
};

describe("Exame Completo de Matemática A · Modelo 2 · correção determinística por etapas",()=>{
  for(const item of MATH_FULL_EXAM_2_CONSTRUCTED){
    it(item.id,()=>{
      expect(W[item.id]?.length).toBeGreaterThan(2);
      for(const [steps,expected] of W[item.id]){
        const grade=gradeResponse(item,{steps});
        expect(grade.pendingPoints||0).toBe(0);
        expect(grade.points).toBe(expected);
      }
    });
  }
});

describe("Exame Completo de Matemática A · Modelo 2 · classificação e registo",()=>{
  const rows=mathFullExamRows(bp,"matrizes");
  const allRows=MATH_OPTIONAL_THEME_IDS.flatMap(theme=>mathFullExamRows(bp,theme));
  const perfect=Object.fromEntries(allRows.map(row=>[row.id,row.response?{steps:{...W[row.id][0][0]}}:row.a]));
  it("respostas certas em tudo dão 200 pontos, seja qual for o tema opcional",()=>{
    for(const theme of MATH_OPTIONAL_THEME_IDS)expect(gradeMathFullExam(mathFullExamRows(bp,theme),perfect,bp.optionalCounted).score.total,theme).toBe(200);
  });
  it("regista o Modelo 2 com o seu id, rótulo e tema opcional",()=>{
    const state={xp:0,scores:emptyScores(),examHistory:[]};
    const next=applyMathFullExam(state,{blueprint:bp,rows,answers:perfect,startedAt:1000,finishedAt:61000,sessionId:"math-full-mat-635-sim-2-1000",optionalTheme:"matrizes"});
    expect(next.lastFullExam.optionalTheme).toBe("matrizes");
    expect(next.scores["12-mat"].evidence.length).toBeGreaterThan(0);
    expect(next.lastFullExam.examId).toBe("mat-635-sim-2");
    expect(next.lastFullExam.label).toBe("Exame Completo · Modelo 2");
    expect(next.lastFullExam.earnedPoints).toBe(200);
    expect(next.lastFullExam.maxPoints).toBe(200);
    expect(next.xp).toBe(effortXp("full_exam",{total:rows.length,answered:rows.length}));
  });
});
