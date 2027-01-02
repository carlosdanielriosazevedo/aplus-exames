import {describe,expect,it} from "vitest";
import {CONSTRUCTED_RESPONSE_BANK,gradeResponse,stepFeedback} from "../../app/lib/constructedResponse.js";
import {stepFeedback as stepFeedbackInView} from "../../app/lib/constructedResponseView.js";
import {MATH_FULL_EXAM_CONSTRUCTED} from "../../app/data/mathFullExamModel1.js";
import {MATH_FULL_EXAM_2_CONSTRUCTED} from "../../app/data/mathFullExamModel2.js";

// Pontuação de resoluções com um erro, como no exame nacional (critérios gerais da prova 635, 2026).
// As pontuações esperadas foram feitas à mão, etapa a etapa.
const questions=[...CONSTRUCTED_RESPONSE_BANK,...MATH_FULL_EXAM_CONSTRUCTED,...MATH_FULL_EXAM_2_CONSTRUCTED];
const byId=id=>questions.find(question=>question.id===id);
const grade=(id,answer)=>gradeResponse(byId(id),answer);
const rowOf=(id,stepId,text)=>grade(id,{steps:{[stepId]:text}}).stepResults.find(row=>row.stepId===stepId);

// [pergunta, respostas por etapa, pontos de cada etapa, desconto no total]
const CHAINS=[
  ["CRV2-10GA-STEPS-1",{deltaY:"4−2=3",deltaX:"4",slope:"3/4",conclusion:"O declive é o quociente entre a variação das ordenadas e a variação das abcissas."},[7,8,12,7]],
  ["CRV2-10GA-STEPS-1",{deltaY:"2",deltaX:"1",slope:"m=2",conclusion:""},[8,0,6,0]],
  ["CRV2-10GA-STEPS-1",{deltaY:"2",deltaX:"5+1=6",slope:"2/6"},[8,0,12,0]],
  ["CRV2-11CONT-STEPS-1",{expression:"C(6,2)",value:"15"},[0,12,15],1],
  ["CRV2-12FCONT-STEPS-1",{factorization:"(x−3)(x−3)",simplification:"x−3",conclusion:"Como x−3 é contínua, substitui-se x=3 e o limite é 0"},[0,10,15]],
  ["CRV2-12INT-STEPS-1",{primitive:"x²",barrow:"1²−0²",value:"1"},[7,10,10]],
  ["CRV2-10FIN-STEPS-1",{interest:"1000×0,05=500",capital:"1500",conclusion:"O capital ao fim de um ano é 1500 €."},[11,15,8]],
  ["CRV2-10EST-STEPS-1",{sum:"2+4+4+6=15",count:"4",mean:"15/4"},[9,8,17]],
  ["CRV2-10EST-STEPS-1",{sum:"2+4+4+6=15",count:"4",mean:"3,75"},[9,8,17]],
  ["CRV2-11TRIG-STEPS-1",{reference:"π/3",second:"2π/3",set:"S={π/3; 2π/3}"},[0,12,13]],
  ["CRV2-11PE-STEPS-1",{expression:"2×3+1×4",value:"10",conclusion:"Os vetores não são perpendiculares porque o produto escalar não é zero."},[12,13,10],1],
  ["CRV2-11SUC-STEPS-1",{formula:"uₙ=3+3(n−1)",substitution:"3+3(10−1)",value:"30"},[12,10,13],1],
  // «3+2n» dá o mesmo trabalho; «3+n» poupa duas das três contas, e as etapas seguintes valem metade.
  ["CRV2-11SUC-STEPS-1",{formula:"u_n=3+2n",substitution:"3+2×10",value:"23"},[6,10,13]],
  ["CRV2-11SUC-STEPS-1",{formula:"uₙ=3+n",substitution:"3+10",value:"13"},[0,5,6]],
  ["CRV2-12CPLX-STEPS-1",{real:"3",imaginary:"4",result:"3+4i"},[10,0,15]],
  ["CRV2-12PROB-STEPS-1",{favourable:"2",possible:"5",probability:"2/5"},[0,8,12,0]],
  // «8=2⁴», porque 2×4=8: confunde potência com produto. Metade da etapa (situação 9), e o resto segue o erro.
  ["CRV2-12EXPL-STEPS-1",{rewrite:"8=2⁴",equation:"2ˣ=2⁴",value:"x=4"},[6,10,13]],
  ["CRV2-10FUN-EXT-STEPS-1",{form:"(x−2)²+1",abscissa:"2",minimum:"1",conclusion:"O mínimo de f é 1 e é atingido em x=2."},[0,8,8,7]],
  ["CRV2-10GA-VET-STEPS-1",{dx:"3",dy:"6−2=5",vector:"(3,5)",length:"√34"},[7,6,10,11]],
  ["CRV2-10GA-VET-STEPS-1",{dx:"3",dy:"6−2=5",vector:"(3,5)",length:"5,83"},[7,6,10,10]],
  ["CRV2-11CD-MON-STEPS-1",{derivative:"2x+4",critical:"−2",variation:"f decresce se x<−2 e cresce se x>−2",extreme:"f tem mínimo 12 em x=−2."},[5,8,10,7]],
  ["CRV2-12FCD-CHAIN-STEPS-1",{inner:"x²+1",outer:"3u²",innerDerivative:"x",result:"3x(x²+1)²"},[7,8,2,12]],
  ["CRV2-12RAE-STEPS-1",{lower:"1,9781",upper:"2,0164",comparison:"1,9781<2<2,0164",conclusion:"Logo, 1,41<√2<1,42."},[0,10,8,7]],
  ["CRV2-12INT-AREA-STEPS-1",{integral:"∫₀² x dx",primitive:"x²",barrow:"2²−0²",area:"4"},[10,0,9,8]],
  ["CRV2-12CPLX-MOD-STEPS-1",{squares:"3²−4²",sum:"−7",root:"√7",modulus:"√7"},[0,8,0,0]],
  ["CRV2-12CPLX-MOD-STEPS-1",{squares:"3²+(−4)²",sum:"9+16=24",root:"√24",modulus:"√24"},[10,7,8,9]],
  ["CRV2-10GS-BAR-STEPS-1",{formula:"G=((0+6+0)/2,(0+0+3)/2)",xg:"3",yg:"1,5",point:"(3; 1,5)"},[0,9,9,9]],
  ["CRV2-11FUN-RUFFINI-STEPS-1",{verification:"P(2)=8−16+2+6=0",quotient:"x²+2x−3",factorization:"x−2; x−1; x+3"},[10,0,13]],
  ["CRV2-12IE-IC-STEPS-1",{lower:"50−3=46",upper:"53",interval:"[46;53]",interpretation:"Com 95% de confiança, a média populacional encontra-se entre 46 e 53."},[7,8,9,10]],
  ["CRV2-12MAT-PROD-STEPS-1",{row1:"(4,4)",row2:"(10,9)",product:"[[4,4],[10,9]]"},[10,0,10,0]],
  ["CRV2-10FUN-AFIM-STEPS-1",{model:"C(x)=4+1,6x",substitution:"4+1,6×10",value:"20"},[12,10,13],1],
  ["CRV2-10FUN-AFIM-STEPS-1",{model:"C(x)=4x+1,5",substitution:"4×10+1,5",value:"41,5"},[6,10,13]],
  ["CRV2-11CD-TV-STEPS-1",{derivative:"s′(t)=2t",substitution:"2×2",velocity:"4"},[6,5,6]],
  ["CRV2-12EXPL-MOD-STEPS-1",{substitution:"1000×1,07⁴",raw:"1310,79601",rounded:"1311"},[10,12,13],1],
  ["CRV2-10FUN-MOD-STEPS-1",{vertex:"(2;−1)",equation:"|x−2|=3",branches:"x−2=3 ou x−2=−3",zeros:"{−1;5}"},[9,0,9,8]],
  ["CRV2-11CD-TAN-STEPS-1",{point:"(1,1)",derivative:"3x",slope:"3",line:"y=3x−2"},[7,3,8,11]],
  ["CRV2-12CPLX-TRIG-STEPS-1",{modulus:"2",quadrant:"Segundo quadrante.",argument:"5π/6",trig:"2(cos(5π/6)+i sin(5π/6))"},[9,7,0,10]],
  ["CRV2-12EXPL-LOG-STEPS-1",{domain:"x>1",exponential:"x−1=3²",solution:"x−1=9 ⇔ x=10",check:"Como 10>1, a solução é S={10}."},[8,0,9,8]],
  ["CRV2-10GA-LG-STEPS-1",{dx:"3",dy:"3−1=2",radius:"√13",equation:"(x−2)²+(y+1)²=13"},[7,7,9,12],1],
  ["CRV2-11CONT-PERM-STEPS-1",{block:"A e B formam um bloco.",objects:"5",orders:"5!=120",internal:"2",total:"240"},[8,0,8,5,7]],
  ["CRV2-11TRIG-MOD-STEPS-1",{ratio:"",model:"tg(45°)=h/20",value:"√3",height:"20√3"},[8,10,0,10]],
  ["CRV2-12CPLX-POW-STEPS-1",{modulus:"6",argument:"π/2",trig:"6(cos(π/2)+i sin(π/2))",algebraic:"6i"},[0,8,10,10]],
  ["CRV2-12INT-BARROW-STEPS-1",{primitive:"x³+1",barrow:"F(2)−F(0)",values:"9−1",result:"8"},[5,9,8,8]],
  ["MFE1-11TRIG-EQUACAO",{sine:"1/2",solutions:"x=π/6 ∨ x=5π/6"},[0,6]],
  ["MFE1-12EXPL-LOGEQ",{domain:"x>1",polynomial:"x²+2x−3=0",solution:"S=∅"},[4,0,6]],
  ["MFE1-12FCD-MAXIMO",{derivative:"(2−x)e^(−x)",critical:"2",maximum:"2/e²"},[2,4,5]],
  ["MFE2-12CPLX-EQUACAO",{discriminant:"16−52=−34",roots:"2±(√34/2)i",modulus:""},[3,6,0]],
  ["MFE2-12FCONT-CONTINUIDADE",{leftLimit:"6",value:"4+k",k:"2"},[0,4,6]],
  ["MFE2-12INT-PRIMITIVA",{general:"e^x+2x²+C",particular:"e^x+2x²+2",integral:"e+1"},[2,4,7]],
  ["MFE2-10GA-CIRCUNFERENCIA",{reduced:"(x−2)²+(y+3)²=12",centre:"(2,−3)",radius:"√12"},[0,3,3]],
  ["MFE2-11FUN-INEQUACAO",{reduced:"(x−3)/(x+1)≥0",solution:"]−∞,−1[∪[3,+∞["},[0,6]],
  ["MFE2-12FCD-MINIMO",{derivative:"1−3/x",critical:"3",minimum:"3−2ln(3)"},[2,4,6]]
];
describe("um erro não volta a descontar nas etapas seguintes (Nota 2)",()=>{
  it.each(CHAINS)("%s %j",(id,steps,points,global=0)=>{
    const result=grade(id,{steps});
    expect(result.stepResults.map(row=>row.points)).toEqual(points);
    expect(result.globalPenalty||0).toBe(global);
    expect(result.points).toBe(points.reduce((sum,value)=>sum+value,0)-global);
    expect(result.correct).toBe(false);
  });
});

// Mini-exames: a resolução inteira numa só caixa. [pergunta, resolução, total]
const WORKINGS=[
  ["CRV2-10FUN-STEPS-1","3x−12=0\n3x=12\nx=4\nO zero de f é 4.",35],
  ["CRV2-10FUN-STEPS-1","3x+12=0\n3x=−12\nx=−4\nO zero de f é −4.",34],
  ["CRV2-10FUN-STEPS-1","3x−12=0\n3x=13\nx=13/3\nO zero de f é 13/3.",34],
  ["CRV2-10FUN-STEPS-1","3x−12=0\n3x=−12\nx=−4\nO zero de f é −4.",27],
  ["CRV2-10FUN-STEPS-1","3x−12=0 ⇔ 3x=13 ⇔ x=13/3\nO zero de f é 13/3.",34],
  ["CRV2-10GA-DIST-STEPS-1","Δx=3−(−1)=4\nΔy=5−2=3\nAB=√(4²+3²)\nAB=√25=5",35],
  ["CRV2-10GA-DIST-STEPS-1","Δx=4\nΔy=2\nAB=√(4²+2²)\nAB=√20",28],
  ["CRV2-10GA-DIST-STEPS-1","Δx=4\nΔy=3\nAB=√(4²+3²)=√(16+9)=√26\nAB=5,1",34],
  ["CRV2-10GA-DIST-STEPS-1","Δx=4\nΔy=3\nAB=√(4²+3²)=√25",34],
  ["CRV2-11CD-STEPS-1","f′(x)=3x²+2\nf′(2)=3×2²+2\nf′(2)=14",27],
  ["CRV2-11CD-STEPS-1","f′(x)=3x²−2\nf′(2)=3×2²−2=12−2=11",34],
  ["CRV2-10GA-STEPS-1","Δy=4−2=2\nΔx=5−1=3\nm=2/3\nO declive é o quociente entre a variação das ordenadas e a variação das abcissas.",34],
  ["CRV2-10EST-STEPS-1","S=2+4+4+6=15\nn=4\nmédia=15/4=3,75",34],
  ["CRV2-10EST-STEPS-1","S=2+4+4+6=16\nn=4\nmédia=16/4",34],
  ["CRV2-11SUC-STEPS-1","uₙ=3+2(n−1)\nu₁₀=3+2(10−1)\nu₁₀=3+18=20",34],
  ["CRV2-12INT-AREA-STEPS-1","A=∫₀² x dx\nF(x)=x²\n2²−0²\nA=4",27],
  ["CRV2-10GA-LG-STEPS-1","Δx=3\nΔy=2\nr=√13\n(x−2)²+(y+1)²=13",28],
  ["CRV2-12IE-IC-STEPS-1","LI=50−3=46\nLS=53\n[46;53]\nCom 95% de confiança, a média populacional encontra-se entre 46 e 53.",34],
  ["CRV2-10FUN-AFIM-STEPS-1","C(x)=4+1,5x\nC(10)=4+1,5×10\nC(10)=4+15=20",34],
  ["CRV2-12PROB-STEPS-1","favoráveis=3\npossíveis=5\nP(V)=3/5\nPela regra de Laplace, divide-se o número de casos favoráveis pelo número de casos possíveis.",35],
  ["CRV2-12PROB-STEPS-1","favoráveis=3\npossíveis=6\nP(V)=3/6\nPela regra de Laplace, divide-se o número de casos favoráveis pelo número de casos possíveis.",27]
];
describe("a mesma regra quando a resolução está toda numa caixa",()=>{
  it.each(WORKINGS)("%s %j → %i",(id,working,total)=>expect(grade(id,working).points).toBe(total));
});

describe("dentro de uma etapa",()=>{
  const zero="CRV2-10FUN-STEPS-1",distance="CRV2-10GA-VET-STEPS-1",value="CRV2-11CD-STEPS-1";
  it.each([
    // Situação 8: uma conta errada, com o resto coerente, tira 1 ponto.
    [zero,"value","3x−12=0 ⇔ 3x=13 ⇔ x=13/3",14,"occasional_calculation_error"],[zero,"value","3x=12 ⇔ x=5",14,"occasional_calculation_error"],
    [distance,"length","√(3²+4²)=√(9+15)=√24",10,"occasional_calculation_error"],[distance,"length","|AB|=√(3²+4²)=√(9+15)=√24≈4,9",10,"occasional_calculation_error"],
    [value,"value","3×4−2=12−2=9",11,"occasional_calculation_error"],["CRV2-12CPLX-MOD-STEPS-1","root","√25=6",7,"occasional_calculation_error"],
    // Situação 9: uma regra mal aplicada vale no máximo metade.
    [zero,"value","3x=12 ⇔ x=12−3 ⇔ x=9",7,"conceptual_error"],[zero,"value","3x=12 ⇔ x=9",7,"conceptual_error"],[zero,"value","3x=12 ⇔ x=36",7,"conceptual_error"],
    [distance,"length","√(3²+4²)=3+4=7",5,"conceptual_error"],[distance,"length","√(9+16)=√9+√16=7",5,"conceptual_error"],["CRV2-12CPLX-MOD-STEPS-1","root","√25=12,5",4,"conceptual_error"],
    ["MFE2-10GA-CIRCUNFERENCIA","radius","r²=25 ⇔ r=12,5",1,"conceptual_error"],["CRV2-12EXPL-STEPS-1","value","2ˣ=8 ⇔ x=4",6,"conceptual_error"],
    // Situação 10: falta a passagem final (menos 1) ou mais do que isso (metade).
    [zero,"value","3x=12",14,"incomplete_step"],[zero,"value","x=12/3",14,"incomplete_step"],[distance,"length","√25",10,"incomplete_step"],[distance,"length","√(3²+4²)",5,"incomplete_step"],
    ["CRV2-10EST-STEPS-1","mean","média=16/4",16,"incomplete_step"],[zero,"value","3x=14−2",7,"incomplete_step"]
  ])("%s/%s «%s» → %i (%s)",(id,stepId,text,points,reason)=>expect(rowOf(id,stepId,text)).toMatchObject({points,reason,status:"partial",correct:false}));

  it.each([
    // Um valor errado sem contas, a equação da etapa anterior, ou um resultado que não sai de lado nenhum.
    [zero,"value","x=5"],[zero,"value","3x−12=0"],[zero,"value","3x=12 ⇔ x=7 ⇔ x=5"],["CRV2-11PE-STEPS-1","value","2×3+(−1)×4"],[value,"value","3×2²−2"],
    // Outra solução da mesma equação não é um engano na conta: a pergunta era a outra.
    ["CRV2-11TRIG-STEPS-1","second","sen x=1/2 ⇔ x=π/6"],["CRV2-12CPLX-TRIG-STEPS-1","argument","tg θ=−√3 ⇔ θ=−π/3"],
    // Dois resultados para a mesma grandeza.
    [zero,"value","x=4 ⇔ x=5"],[distance,"length","|AB|=5\n|AB|=7"],
    // O que se verifica sempre, ou fala de outra coisa.
    [zero,"value","x²−9=(x−3)(x+3)"],["CRV2-12CPLX-POW-STEPS-1","modulus","|z|=8"],["CRV2-10FUN-MOD-STEPS-1","branches","x+2=±1"],["MFE1-12INT-AREA","intersections","S={02}"]
  ])("não pontua: %s/%s «%s»",(id,stepId,text)=>expect(rowOf(id,stepId,text)).toMatchObject({points:0,correct:false}));
});

describe("dado do enunciado mal copiado (situação 6)",()=>{
  it.each([
    ["CRV2-10FUN-STEPS-1","equation","3x+12=0"],["CRV2-10FUN-STEPS-1","equation","4x−12=0"],["CRV2-10FUN-STEPS-1","equation","3x−21=0"],["CRV2-10GA-STEPS-1","deltaY","5−2=3"],["CRV2-11PE-STEPS-1","expression","2.4+(−1).4"],
    ["CRV2-10GA-DIST-STEPS-1","dx","3−1=2"],["CRV2-10FUN-AFIM-STEPS-1","model","C(x)=4+1,6x"],["CRV2-12EXPL-MOD-STEPS-1","substitution","1000×1,07⁴"]
  ])("%s/%s «%s»: a etapa conta e sai 1 ponto do total",(id,stepId,text)=>{
    const result=grade(id,{steps:{[stepId]:text}}),row=result.stepResults.find(step=>step.stepId===stepId);
    expect(row).toMatchObject({points:row.maxPoints,correct:false,reason:"copied_data_error",iaveSituation:"Situação 6"});
    expect(result.globalPenalty).toBe(1);
  });
  // O sinal da conta, a constante da fórmula e o zero da equação não são dados: são escolhas do aluno.
  it.each([
    ["CRV2-10GA-DIST-STEPS-1","dx","3+(−1)=2"],["CRV2-10GA-STEPS-1","deltaY","4+2=6"],["CRV2-11SUC-STEPS-1","formula","3+2(n+1)"],["CRV2-10FUN-STEPS-1","equation","3x−12=4"],
    ["CRV2-12CPLX-MOD-STEPS-1","squares","3²−(−4)²"],["CRV2-12IE-IC-STEPS-1","upper","50−3=47"],["CRV2-10FUN-AFIM-STEPS-1","model","C(x)=1,5+4x"]
  ])("não é um dado mal copiado: %s/%s «%s»",(id,stepId,text)=>expect(rowOf(id,stepId,text).reason).not.toBe("copied_data_error"));
});

describe("o que o aluno lê",()=>{
  it("explica cada desconto, com o mesmo texto nos dois módulos",()=>{
    const result=grade("CRV2-10FUN-STEPS-1",{steps:{equation:"3x+12=0",value:"3x=−12 ⇔ x=−4",conclusion:"O zero de f é −4."}});
    const [equation,value,conclusion]=result.stepResults.map(stepFeedback);
    expect(equation).toContain("«+12» em vez de «−12»");
    expect(equation).toContain("1 ponto no total");
    for(const text of [value,conclusion])expect(text).toMatch(/^Continuaste bem a partir do teu resultado anterior\./u);
    expect(result.scoreExplainability.reasons.at(-1).reason).toContain("mal copiado");
    expect(stepFeedback(rowOf("CRV2-10FUN-STEPS-1","value","x=5"))).toContain("Mostra as contas");
    expect(stepFeedback(rowOf("CRV2-10FUN-STEPS-1","value","3x=12"))).toContain("falta a última conta: «3x=12»");
    expect(stepFeedback(rowOf("CRV2-10FUN-STEPS-1","value","3x=12 ⇔ x=9"))).toContain("metade dos pontos");
    for(const [id,steps] of CHAINS)for(const row of grade(id,{steps}).stepResults)expect(stepFeedback(row)).toBe(stepFeedbackInView(row));
  });
});
