import {describe,it,expect} from "vitest";
import {MATH_FULL_EXAM_BLUEPRINT,MATH_FULL_EXAM_CONSTRUCTED,mathFullExamScore} from "../../app/data/mathFullExamModel1.js";
import {applyMathFullExam,gradeMathFullExam,mathFullExamRows} from "../../app/lib/mathFullExam.js";
import {gradeResponse} from "../../app/lib/constructedResponse.js";
import {emptyScores} from "../../app/lib/engine.js";
import {effortXp} from "../../app/lib/competition.js";

const byId=Object.fromEntries(MATH_FULL_EXAM_CONSTRUCTED.map(item=>[item.id,item]));
const stepOf=(id,stepId)=>byId[id].response.steps.find(step=>step.id===stepId);
const comb=(n,k)=>{let r=1;for(let i=1;i<=k;i++)r=r*(n-k+i)/i;return r};
const gcd=(a,b)=>b?gcd(b,a%b):Math.abs(a);

describe("Exame Completo de Matemática A · estrutura",()=>{
  it("12 obrigatórios (160 pontos) + 6 opcionais, contam os 4 melhores (40 pontos)",()=>{
    const bp=MATH_FULL_EXAM_BLUEPRINT;
    expect(bp.mandatoryItems).toHaveLength(12);
    expect(bp.optionalItems).toHaveLength(6);
    expect(bp.mandatoryItems.reduce((sum,row)=>sum+row.examPoints,0)).toBe(160);
    const best=[...bp.optionalItems].map(row=>row.examPoints).sort((a,b)=>b-a).slice(0,bp.optionalCounted);
    expect(best.reduce((a,b)=>a+b,0)).toBe(40);
    expect(bp.durationMinutes).toBe(150);
    expect(bp.toleranceMinutes).toBe(30);
    const ids=mathFullExamRows().map(row=>row.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it("cobre os três anos e os itens de escolha vêm do banco de exame",()=>{
    const rows=mathFullExamRows();
    const years=new Set(rows.map(row=>row.themeId.slice(0,2)));
    expect([...years].sort()).toEqual(["10","11","12"]);
    for(const row of rows.filter(row=>!row.response)){
      expect(row.contexts).toContain("exam");
      expect(row.o).toHaveLength(4);
      expect(Number.isInteger(row.a)).toBe(true);
    }
  });
  it("cada item de construção tem etapas que somam os pontos do item e não usa etapas de texto livre",()=>{
    for(const item of MATH_FULL_EXAM_CONSTRUCTED){
      expect(item.response.steps.reduce((sum,step)=>sum+step.points,0)).toBe(item.points);
      expect(item.response.steps.every(step=>step.type!=="text")).toBe(true);
      expect(item.sol.length).toBeGreaterThan(40);
    }
  });
});

describe("Exame Completo de Matemática A · oráculo independente",()=>{
  it("probabilidade da comissão",()=>{
    const possible=comb(20,3),favourable=comb(8,2)*comb(12,1),g=gcd(favourable,possible);
    expect(stepOf("MFE1-12PROB-COMISSAO","possible").value).toBe(possible);
    expect(stepOf("MFE1-12PROB-COMISSAO","favourable").value).toBe(favourable);
    const p=stepOf("MFE1-12PROB-COMISSAO","probability");
    expect([p.numerator,p.denominator]).toEqual([favourable/g,possible/g]);
  });
  it("equação logarítmica: só x=2 verifica a equação e o domínio",()=>{
    const ok=x=>x>1&&Math.abs(Math.log(x+3)+Math.log(x-1)-Math.log(5))<1e-12;
    expect(ok(2)).toBe(true);expect(ok(-4)).toBe(false);
  });
  it("máximo de x·e^(−x) em x=1, valor 1/e",()=>{
    const f=x=>x*Math.exp(-x),d=x=>(f(x+1e-6)-f(x-1e-6))/2e-6;
    expect(Math.abs(d(1))).toBeLessThan(1e-6);
    expect(f(1)).toBeGreaterThan(f(0.9));expect(f(1)).toBeGreaterThan(f(1.1));
    expect(f(1)).toBeCloseTo(1/Math.E,12);
  });
  it("assíntota oblíqua de (2x²+1)/(x−1)",()=>{
    const g=x=>(2*x*x+1)/(x-1),x=1e7;
    expect(g(x)/x).toBeCloseTo(stepOf("MFE1-12FCONT-ASSINTOTAS","slope").value,5);
    expect(g(x)-2*x).toBeCloseTo(stepOf("MFE1-12FCONT-ASSINTOTAS","intercept").value,5);
  });
  it("quociente complexo (1+3i)/(1−i) = −1+2i, módulo √5",()=>{
    const [a,b,c,d]=[1,3,1,-1],den=c*c+d*d;
    const re=(a*c+b*d)/den,im=(b*c-a*d)/den;
    expect([re,im]).toEqual([-1,2]);
    expect(Math.hypot(re,im)).toBeCloseTo(Math.sqrt(5),12);
  });
  it("ângulo entre (1,2,2) e (2,−1,2)",()=>{
    const u=[1,2,2],v=[2,-1,2],dot=u.reduce((s,x,i)=>s+x*v[i],0),nu=Math.hypot(...u),nv=Math.hypot(...v);
    expect(dot).toBe(stepOf("MFE1-11PE-ANGULO","dot").value);
    expect(nu).toBe(3);expect(nv).toBe(3);
    const deg=Math.acos(dot/(nu*nv))*180/Math.PI;
    expect(Math.abs(Math.round(deg*10)/10-stepOf("MFE1-11PE-ANGULO","angle").value)).toBeLessThan(1e-9);
  });
  it("progressão geométrica u2=6, u5=162",()=>{
    const r=Math.cbrt(162/6),u1=6/r,s6=[0,1,2,3,4,5].reduce((s,k)=>s+u1*r**k,0);
    expect(Math.round(r)).toBe(3);expect(Math.round(u1)).toBe(2);expect(Math.round(s6)).toBe(728);
  });
  it("área entre y=x² e y=2x",()=>{
    let area=0;const n=200000,h=2/n;
    for(let i=0;i<n;i++){const x=(i+.5)*h;area+=(2*x-x*x)*h}
    expect(area).toBeCloseTo(4/3,6);
  });
  it("2sen(x)+1=0 em [0,2π] e restantes itens curtos",()=>{
    for(const x of [7*Math.PI/6,11*Math.PI/6])expect(2*Math.sin(x)+1).toBeCloseTo(0,12);
    expect(5*8-(6+7+9+10)).toBe(8);
    const h=x=>Math.log(x)+x,dh=(h(1+1e-6)-h(1-1e-6))/2e-6;
    expect(dh).toBeCloseTo(2,6);expect(h(1)).toBe(1);
  });
});

const W={
  "MFE1-12PROB-COMISSAO":[[{possible:"1140",favourable:"336",probability:"28/95"},15],[{possible:"20C3=1140",favourable:"8C2×12C1=336",probability:"P=28/95"},15],[{possible:"1140",favourable:"28",probability:"7/285"},4]],
  "MFE1-12EXPL-LOGEQ":[[{domain:"x>1",polynomial:"x^2+2x-8=0",solution:"S={2}"},15],[{domain:"x > 1",polynomial:"(x+3)(x-1)=5",solution:"x=2"},15],[{domain:"",polynomial:"x²+2x−8=0",solution:"S={2,-4}"},5]],
  "MFE1-12FCD-MAXIMO":[[{derivative:"f'(x)=(1-x)e^(-x)",critical:"1",maximum:"1/e"},15],[{derivative:"f′(x)=e^(−x)−xe^(−x)",critical:"x=1",maximum:"f(1)=e^(-1)"},15],[{derivative:"f'(x)=e^(-x)",critical:"1",maximum:"1/e"},9]],
  "MFE1-12FCONT-ASSINTOTAS":[[{vertical:"x=1",slope:"2",intercept:"2",oblique:"y=2x+2"},15],[{vertical:"x=1",slope:"m=2",intercept:"b=0",oblique:"y=2x"},8]],
  "MFE1-12CPLX-QUOCIENTE":[[{numerator:"-2+4i",algebraic:"-1+2i",modulus:"√5"},15],[{numerator:"4+4i",algebraic:"2+2i",modulus:"√8"},0]],
  "MFE1-11PE-ANGULO":[[{dot:"4",norms:"3",cosine:"4/9",angle:"63,6"},15],[{dot:"8",norms:"3",cosine:"8/9",angle:"27,3"},3]],
  "MFE1-11SUC-PG":[[{ratioCube:"r^3=27",ratio:"3",first:"2",sum:"728"},15],[{ratioCube:"r^2=27",ratio:"5,2",first:"1,15",sum:"900"},0]],
  "MFE1-12INT-AREA":[[{intersections:"x=0 ∨ x=2",primitive:"x^2-x^3/3",area:"4/3"},15],[{intersections:"x=0 ∨ x=2",primitive:"x^3/3-x^2",area:"-4/3"},4],[{intersections:"x=0 ∨ x=2",primitive:"x^2-x^3/3",area:"1,33"},14]],
  "MFE1-11TRIG-EQUACAO":[[{sine:"-1/2",solutions:"x=7π/6 ∨ x=11π/6"},10],[{sine:"-1/2",solutions:"x=π/6 ∨ x=5π/6"},4]],
  "MFE1-10EST-MEDIA":[[{total:"40",missing:"8"},10],[{total:"32",missing:"0"},0]],
  "MFE1-12FCD-TANGENTE":[[{slope:"2",tangent:"y=2x-1"},10],[{slope:"2",tangent:"y=2x"},4]]
};

describe("Exame Completo de Matemática A · correção determinística por etapas",()=>{
  for(const item of MATH_FULL_EXAM_CONSTRUCTED){
    it(item.id,()=>{
      expect(W[item.id]?.length).toBeGreaterThan(1);
      for(const [steps,expected] of W[item.id]){
        const grade=gradeResponse(item,{steps});
        expect(grade.pendingPoints||0).toBe(0);
        expect(grade.points).toBe(expected);
      }
    });
  }
});

describe("Exame Completo de Matemática A · classificação e registo",()=>{
  const rows=mathFullExamRows();
  const perfect=Object.fromEntries(rows.map(row=>[row.id,row.response?{steps:Object.fromEntries(W[row.id][0][0]?Object.entries(W[row.id][0][0]):[])}:row.a]));
  it("respostas certas em tudo dão 200 pontos",()=>{
    expect(gradeMathFullExam(rows,perfect).score.total).toBe(200);
  });
  it("só contam os 4 melhores opcionais",()=>{
    const fake=rows.map(item=>({item,points:item.examSection==="optional"?(item.id.endsWith("038")?0:10):0}));
    const score=mathFullExamScore(fake);
    expect(score.optionalScore).toBe(40);
    expect(score.countedOptionalIds).toHaveLength(4);
  });
  it("regista no histórico sem substituir o último Mini-exame e dá XP de esforço",()=>{
    const lastExam={id:"mini-1",type:"mini"};
    const state={xp:10,scores:emptyScores(),lastExam,examHistory:[lastExam]};
    const next=applyMathFullExam(state,{rows,answers:perfect,startedAt:1000,finishedAt:61000,sessionId:"math-full-1000"});
    expect(next.lastExam).toBe(lastExam);
    expect(next.lastFullExam.type).toBe("full");
    expect(next.lastFullExam.earnedPoints).toBe(200);
    expect(next.lastFullExam.score20).toBe(20);
    expect(next.examHistory).toHaveLength(2);
    expect(next.xp).toBe(10+effortXp("full_exam",{total:rows.length,answered:rows.length}));
    expect(effortXp("full_exam",{total:18,answered:9})).toBe(60);
    const touched=new Set(rows.map(row=>row.themeId));
    for(const themeId of touched)expect(next.scores[themeId].evidence.length).toBeGreaterThan(0);
  });
  it("um exame em branco não dá XP e não inventa evidência de acerto",()=>{
    const state={xp:0,scores:emptyScores(),examHistory:[]};
    const next=applyMathFullExam(state,{rows,answers:{},startedAt:1,finishedAt:2,sessionId:"x"});
    expect(next.xp).toBe(0);
    expect(next.lastFullExam.earnedPoints).toBe(0);
    expect(Object.values(next.scores).flatMap(v=>v.evidence).every(e=>e.correct===false)).toBe(true);
  });
});
