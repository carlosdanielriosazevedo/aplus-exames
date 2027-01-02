import {afterEach,beforeEach,describe,it,expect,vi} from "vitest";
import {MATH_FULL_EXAM_BLUEPRINT,MATH_FULL_EXAM_CONSTRUCTED,MATH_OPTIONAL_THEMES,mathFullExamScore} from "../../app/data/mathFullExamModel1.js";
import {MATH_FULL_EXAM_BLUEPRINTS} from "../../app/data/mathFullExams.js";
import {applyMathFullExam,gradeMathFullExam,mathFullExamDefaultTheme,mathFullExamDraftItemIds,mathFullExamRows} from "../../app/lib/mathFullExam.js";
import {loadMathFullExamDraft,saveMathFullExamDraft} from "../../app/lib/mathFullExamDraft.js";
import {gradeResponse} from "../../app/lib/constructedResponse.js";
import {emptyScores} from "../../app/lib/engine.js";
import {effortXp} from "../../app/lib/competition.js";

const byId=Object.fromEntries(MATH_FULL_EXAM_CONSTRUCTED.map(item=>[item.id,item]));
const stepOf=(id,stepId)=>byId[id].response.steps.find(step=>step.id===stepId);
const comb=(n,k)=>{let r=1;for(let i=1;i<=k;i++)r=r*(n-k+i)/i;return r};
const gcd=(a,b)=>b?gcd(b,a%b):Math.abs(a);

const THEMES=MATH_OPTIONAL_THEMES.map(theme=>theme.id);
const OPTIONAL_THEME_IDS={inferencia:"12-ie",integrais:"12-int",matrizes:"12-mat"};

// Informação-Prova 635 de 2027 (verificada em 2026-12-06): o 12.º item obrigatório tem
// três versões, uma por tema opcional, e o aluno responde só à do tema que estudou.
describe("Exames Completos de Matemática A · estrutura de 2027 (todos os modelos)",()=>{
  for(const bp of MATH_FULL_EXAM_BLUEPRINTS){
    it(bp.id+": 12 obrigatórios (160 pontos), um deles com três versões, + 6 opcionais (contam 4)",()=>{
      expect(bp.mandatoryItems).toHaveLength(11);
      expect(bp.optionalThemeItems).toHaveLength(3);
      expect(bp.optionalItems).toHaveLength(6);
      expect(bp.optionalThemeItems.map(row=>row.optionalTheme)).toEqual(THEMES);
      expect(bp.optionalThemeItems.every(row=>row.examPoints===15&&row.examSection==="mandatory"&&row.optionalThemeGroup)).toBe(true);
      for(const theme of THEMES){
        const rows=mathFullExamRows(bp,theme);
        expect(rows).toHaveLength(18);
        expect(rows.filter(row=>row.examSection==="mandatory").reduce((sum,row)=>sum+row.examPoints,0)).toBe(160);
        expect(rows.filter(row=>row.optionalThemeGroup).map(row=>row.optionalTheme)).toEqual([theme]);
      }
      const best=[...bp.optionalItems].map(row=>row.examPoints).sort((a,b)=>b-a).slice(0,bp.optionalCounted);
      expect(best.reduce((a,b)=>a+b,0)).toBe(40);
      expect(bp.durationMinutes).toBe(150);
      expect(bp.toleranceMinutes).toBe(30);
      const ids=mathFullExamDraftItemIds(bp);
      expect(ids).toHaveLength(20);
      expect(new Set(ids).size).toBe(ids.length);
    });
    it(bp.id+": cada versão é do seu tema e os temas opcionais só aparecem nesse item",()=>{
      for(const row of bp.optionalThemeItems)expect(row.themeId).toBe(OPTIONAL_THEME_IDS[row.optionalTheme]);
      const optionalThemeIds=Object.values(OPTIONAL_THEME_IDS);
      for(const row of [...bp.mandatoryItems,...bp.optionalItems])expect(optionalThemeIds,row.id).not.toContain(row.themeId);
    });
  }
  it("sem tema escolhido, as linhas levam a primeira versão (escondida no ecrã)",()=>{
    expect(mathFullExamRows(MATH_FULL_EXAM_BLUEPRINT,null).find(row=>row.optionalThemeGroup).optionalTheme).toBe("inferencia");
    expect(mathFullExamRows(MATH_FULL_EXAM_BLUEPRINT,"desconhecido").find(row=>row.optionalThemeGroup).optionalTheme).toBe("inferencia");
  });
  it("o tema vem do perfil só quando o aluno indicou exatamente um tema opcional",()=>{
    expect(mathFullExamDefaultTheme({optionalTopics:["matrizes"]})).toBe("matrizes");
    expect(mathFullExamDefaultTheme({optionalTopics:["integrais","integrais"]})).toBe("integrais");
    expect(mathFullExamDefaultTheme({optionalTopics:["inferencia","matrizes"]})).toBeNull();
    expect(mathFullExamDefaultTheme({optionalTopics:[]})).toBeNull();
    expect(mathFullExamDefaultTheme({optionalTopics:["outro"]})).toBeNull();
    expect(mathFullExamDefaultTheme(undefined)).toBeNull();
  });
});

describe("Exame Completo de Matemática A · rascunho com o tema escolhido",()=>{
  let entries;
  beforeEach(()=>{
    entries=new Map();
    vi.stubGlobal("window",{localStorage:{getItem:key=>entries.get(key)??null,setItem:(key,value)=>entries.set(key,value),removeItem:key=>entries.delete(key)}});
  });
  afterEach(()=>vi.unstubAllGlobals());
  it("guarda e recupera o tema; um rascunho da estrutura antiga não é retomado",()=>{
    const itemIds=mathFullExamDraftItemIds(MATH_FULL_EXAM_BLUEPRINT);
    saveMathFullExamDraft("mat-635-sim-1",{itemIds,index:11,answers:{},startedAt:1000,elapsedSeconds:30,themeChoice:"matrizes"});
    expect(loadMathFullExamDraft("mat-635-sim-1",itemIds).themeChoice).toBe("matrizes");
    saveMathFullExamDraft("mat-635-sim-1",{itemIds,index:11,answers:{},startedAt:1000,elapsedSeconds:40});
    expect(loadMathFullExamDraft("mat-635-sim-1",itemIds).themeChoice).toBeNull();
    const oldIds=[...MATH_FULL_EXAM_BLUEPRINT.mandatoryItems.map(row=>row.id),"MFE1-12INT-AREA",...MATH_FULL_EXAM_BLUEPRINT.optionalItems.map(row=>row.id)];
    expect(loadMathFullExamDraft("mat-635-sim-1",oldIds)).toBeNull();
  });
});

describe("Exame Completo de Matemática A · estrutura",()=>{
  it("cobre os três anos e os itens de escolha vêm do banco de exame",()=>{
    const rows=mathFullExamRows();
    const years=new Set(rows.map(row=>row.themeId.slice(0,2)));
    expect([...years].sort()).toEqual(["10","11","12"]);
    for(const row of MATH_FULL_EXAM_BLUEPRINTS.flatMap(bp=>THEMES.flatMap(theme=>mathFullExamRows(bp,theme))).filter(row=>!row.response)){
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
  it("intervalo de confiança para uma proporção: 150 em 600, z=1,96",()=>{
    const n=600,p=150/n,z=1.96;
    expect(p).toBe(stepOf("MFE1-12IE-PROPORCAO","proportion").value);
    const ep=Math.sqrt(p*(1-p)/n);
    expect(ep).toBeCloseTo(0.0176777,6);
    expect(Math.abs(ep-stepOf("MFE1-12IE-PROPORCAO","standardError").value)).toBeLessThanOrEqual(stepOf("MFE1-12IE-PROPORCAO","standardError").tolerance);
    // Com quatro casas nos cálculos intermédios, como pede o enunciado.
    const ep4=Math.round(ep*1e4)/1e4,me4=Math.round(z*ep4*1e4)/1e4;
    expect(me4).toBe(stepOf("MFE1-12IE-PROPORCAO","margin").value);
    expect(Math.round((p-me4)*1000)/1000).toBe(stepOf("MFE1-12IE-PROPORCAO","lower").value);
    expect(Math.round((p+me4)*1000)/1000).toBe(stepOf("MFE1-12IE-PROPORCAO","upper").value);
    // Sem arredondamentos intermédios, os extremos às milésimas são os mesmos.
    expect(Math.round((p-z*ep)*1000)/1000).toBe(0.215);
    expect(Math.round((p+z*ep)*1000)/1000).toBe(0.285);
  });
  it("rotação e cisalhamento com matrizes: a ordem muda o resultado",()=>{
    const mul=(A,B)=>A.map(row=>B[0].map((_,j)=>row.reduce((sum,value,k)=>sum+value*B[k][j],0)));
    const R=[[0,-1],[1,0]],C=[[1,2],[0,1]],P=[[3],[1]];
    expect(mul(R,P).flat()).toEqual([-1,3]);
    expect(mul(C,mul(R,P)).flat()).toEqual([5,3]);
    expect(mul(mul(C,R),P).flat()).toEqual([5,3]);
    expect(mul(R,C)[0][0]).toBe(stepOf("MFE1-12MAT-TRANSFORMACOES","productRC").value);
    expect(mul(C,R)[0][0]).toBe(stepOf("MFE1-12MAT-TRANSFORMACOES","productCR").value);
    expect(stepOf("MFE1-12MAT-TRANSFORMACOES","rotation").accepted).toContain("(-1,3)");
    expect(stepOf("MFE1-12MAT-TRANSFORMACOES","composition").accepted).toContain("(5,3)");
  });
  it("2sen(x)+1=0 em [0,2π] e restantes itens curtos",()=>{
    for(const x of [7*Math.PI/6,11*Math.PI/6])expect(2*Math.sin(x)+1).toBeCloseTo(0,12);
    expect(5*8-(6+7+9+10)).toBe(8);
    const h=x=>Math.log(x)+x,dh=(h(1+1e-6)-h(1-1e-6))/2e-6;
    expect(dh).toBeCloseTo(2,6);expect(h(1)).toBe(1);
  });
});

// Depois de um erro, as etapas seguintes contam pelo que o aluno fez a partir do seu valor (Nota 2
// dos critérios gerais da prova 635; decisão do product owner de 2026-12-31).
const W={
  "MFE1-12PROB-COMISSAO":[[{possible:"1140",favourable:"336",probability:"28/95"},15],[{possible:"20C3=1140",favourable:"8C2×12C1=336",probability:"P=28/95"},15],[{possible:"1140",favourable:"28",probability:"7/285"},10]],
  "MFE1-12EXPL-LOGEQ":[[{domain:"x>1",polynomial:"x^2+2x-8=0",solution:"S={2}"},15],[{domain:"x > 1",polynomial:"(x+3)(x-1)=5",solution:"x=2"},15],[{domain:"",polynomial:"x²+2x−8=0",solution:"S={2,-4}"},5]],
  "MFE1-12FCD-MAXIMO":[[{derivative:"f'(x)=(1-x)e^(-x)",critical:"1",maximum:"1/e"},15],[{derivative:"f′(x)=e^(−x)−xe^(−x)",critical:"x=1",maximum:"f(1)=e^(-1)"},15],[{derivative:"f'(x)=e^(-x)",critical:"1",maximum:"1/e"},12]],
  "MFE1-12FCONT-ASSINTOTAS":[[{vertical:"x=1",slope:"2",intercept:"2",oblique:"y=2x+2"},15],[{vertical:"x=1",slope:"m=2",intercept:"b=0",oblique:"y=2x"},12]],
  "MFE1-12CPLX-QUOCIENTE":[[{numerator:"-2+4i",algebraic:"-1+2i",modulus:"√5"},15],[{numerator:"4+4i",algebraic:"2+2i",modulus:"√8"},11]],
  "MFE1-11PE-ANGULO":[[{dot:"4",norms:"3",cosine:"4/9",angle:"63,6"},15],[{dot:"8",norms:"3",cosine:"8/9",angle:"27,3"},11]],
  "MFE1-11SUC-PG":[[{ratioCube:"r^3=27",ratio:"3",first:"2",sum:"728"},15],[{ratioCube:"r^2=27",ratio:"5,2",first:"1,15",sum:"900"},4]],
  "MFE1-12INT-AREA":[[{intersections:"x=0 ∨ x=2",primitive:"x^2-x^3/3",area:"4/3"},15],[{intersections:"x=0 ∨ x=2",primitive:"x^3/3-x^2",area:"-4/3"},4],[{intersections:"x=0 ∨ x=2",primitive:"x^2-x^3/3",area:"1,33"},14]],
  "MFE1-11TRIG-EQUACAO":[[{sine:"-1/2",solutions:"x=7π/6 ∨ x=11π/6"},10],[{sine:"-1/2",solutions:"x=π/6 ∨ x=5π/6"},4]],
  "MFE1-10EST-MEDIA":[[{total:"40",missing:"8"},10],[{total:"32",missing:"0"},6]],
  "MFE1-12FCD-TANGENTE":[[{slope:"2",tangent:"y=2x-1"},10],[{slope:"2",tangent:"y=2x"},4]],
  "MFE1-12IE-PROPORCAO":[
    [{proportion:"0,25",standardError:"0,0177",margin:"0,0347",lower:"0,215",upper:"0,285"},15],
    [{proportion:"p̂=150/600=0,25",standardError:"EP=0,0177",margin:"ME=0,0347",lower:"a=0,215",upper:"b=0,285"},15],
    // Os extremos pedem-se às milésimas: com outras casas decimais, 1 ponto a menos no resultado final (situação 15).
    [{proportion:"p̂=150/600=0,25",standardError:"EP=0,0177",margin:"ME=0,0347",lower:"a=0,2153",upper:"b=0,2847"},14],
    // Divide por n sem tirar a raiz quadrada: perde só essa etapa, porque o resto parte do seu valor.
    [{proportion:"0,25",standardError:"0,0003",margin:"0,0006",lower:"0,249",upper:"0,251"},12],
    // Usa 150 em vez de p̂.
    [{proportion:"150",standardError:"0,0177",margin:"0,0347",lower:"0,215",upper:"0,285"},12]
  ],
  "MFE1-12MAT-TRANSFORMACOES":[
    [{rotation:"(-1,3)",composition:"(5,3)",productRC:"0",productCR:"2"},15],
    [{rotation:"P'=(−1, 3)",composition:"(5; 3)",productRC:"(R×C)11=0",productCR:"(C×R)11=2"},15],
    // Cisalhamento antes da rotação: C×P=(5,1), R×(C×P)=(−1,5).
    [{rotation:"(5,1)",composition:"(-1,5)",productRC:"0",productCR:"2"},6],
    // Rotação errada, mas o cisalhamento está bem aplicado à imagem obtida.
    [{rotation:"(3,-1)",composition:"(1,-1)",productRC:"2",productCR:"0"},5]
  ]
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
  const rows=mathFullExamRows(MATH_FULL_EXAM_BLUEPRINT,"integrais");
  const allRows=THEMES.flatMap(theme=>mathFullExamRows(MATH_FULL_EXAM_BLUEPRINT,theme));
  const perfect=Object.fromEntries(allRows.map(row=>[row.id,row.response?{steps:Object.fromEntries(W[row.id][0][0]?Object.entries(W[row.id][0][0]):[])}:row.a]));
  it("respostas certas em tudo dão 200 pontos, seja qual for o tema opcional",()=>{
    for(const theme of THEMES)expect(gradeMathFullExam(mathFullExamRows(MATH_FULL_EXAM_BLUEPRINT,theme),perfect).score.total,theme).toBe(200);
  });
  it("só conta a versão do tema escolhido",()=>{
    const onlyMatrices={...perfect};delete onlyMatrices["MFE1-12MAT-TRANSFORMACOES"];
    expect(gradeMathFullExam(mathFullExamRows(MATH_FULL_EXAM_BLUEPRINT,"matrizes"),onlyMatrices).score.total).toBe(185);
    expect(gradeMathFullExam(mathFullExamRows(MATH_FULL_EXAM_BLUEPRINT,"inferencia"),onlyMatrices).score.total).toBe(200);
  });
  it("sem tema escolhido, o item do tema opcional não dá evidência de Domínio",()=>{
    const state={xp:0,scores:emptyScores(),examHistory:[]};
    const unchosen=mathFullExamRows(MATH_FULL_EXAM_BLUEPRINT,null);
    const answers=Object.fromEntries(unchosen.filter(row=>!row.optionalThemeGroup).map(row=>[row.id,perfect[row.id]]));
    const next=applyMathFullExam(state,{rows:unchosen,answers,startedAt:1,finishedAt:2,sessionId:"sem-tema"});
    expect(next.lastFullExam.optionalTheme).toBeNull();
    expect(next.lastFullExam.earnedPoints).toBe(185);
    expect(next.scores["12-ie"].evidence).toHaveLength(0);
    const chosen=applyMathFullExam(state,{rows:mathFullExamRows(MATH_FULL_EXAM_BLUEPRINT,"inferencia"),answers:perfect,startedAt:1,finishedAt:2,sessionId:"com-tema",optionalTheme:"inferencia"});
    expect(chosen.lastFullExam.optionalTheme).toBe("inferencia");
    expect(chosen.scores["12-ie"].evidence.length).toBeGreaterThan(0);
    expect(chosen.scores["12-int"].evidence).toHaveLength(0);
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
    const next=applyMathFullExam(state,{rows,answers:perfect,startedAt:1000,finishedAt:61000,sessionId:"math-full-1000",optionalTheme:"integrais"});
    expect(next.lastExam).toBe(lastExam);
    expect(next.lastFullExam.type).toBe("full");
    expect(next.lastFullExam.earnedPoints).toBe(200);
    expect(next.lastFullExam.score20).toBe(20);
    expect(next.examHistory).toHaveLength(2);
    expect(next.xp).toBe(10+effortXp("full_exam",{total:rows.length,answered:rows.length}));
    // XP por disciplina (2026-12-13): o Exame Completo de Matemática A credita só Matemática A.
    expect(next.xpBySubject["math-a"]).toBe(10+effortXp("full_exam",{total:rows.length,answered:rows.length}));
    expect(next.xpBySubject.portuguese).toBeUndefined();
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
