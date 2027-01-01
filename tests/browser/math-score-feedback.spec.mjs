import {test,expect} from "@playwright/test";
import {emptyScores,questionById} from "../../app/lib/engine.js";

for(const complete of [true,false]){
 test(`CRV2-10FUN-STEPS-1 · ${complete?"35 pontos com conclusão correta":"25 pontos e explicação sem duplicações"}`,async({page},testInfo)=>{
  const now=Date.now(),subjectId="math-a",sessionId="score-feedback-"+complete;
  const state={goal:17,xp:120,diagnosticDone:true,diagnosticAnswers:0,scores:emptyScores(),selectedSubjectIds:[subjectId],activeSubjectId:subjectId,firstUseTourCompleted:true,onboardingSharedProfileDone:true,onboardingSubjectIds:[],subjectSettings:{[subjectId]:{profileConfigured:true,goal:17}},subjectProgress:{},profile:{schoolYear:"Já terminei o secundário",syllabus:"most",taughtSubtopicIds:[]},betaMode:"internal",_stateVersion:31,_savedAt:now};
  const current={...questionById("CRV2-10FUN-STEPS-1"),practiceOnly:true};
  const draft={kind:"mission",sessionId,current,plan:{type:"target",themeId:current.themeId,focus:current.focus},savedAt:now};
  await page.addInitScript(({state,draft})=>{sessionStorage.setItem("approva-focus-tab-v1","1");/* sessão a decorrer neste separador */localStorage.setItem("a25",JSON.stringify(state));localStorage.setItem("a25-active-session-v1",JSON.stringify(draft))},{state,draft});
  await page.goto("/");
  await expect(page.getByRole("heading",{name:current.q,exact:true})).toBeVisible({timeout:30_000});
  // Resposta de um testador (2026-12-31): a equação pedida, a resolução e um ponto do teclado.
  await page.locator('[id="practice-CRV2-10FUN-STEPS-1-equation"]').fill(complete?"3x-12 =.  0\n<=> 3x = 12 <=>\nx= 4":"3x-12=0");
  await page.locator('[id="practice-CRV2-10FUN-STEPS-1-value"]').fill("x=4");
  await page.locator('[id="practice-CRV2-10FUN-STEPS-1-conclusion"]').fill(complete?"O zero de f é 4.":"Não sei concluir.");
  await page.getByRole("button",{name:"Responder",exact:true}).click();
  const feedback=page.locator(".practiceResponse>.notice");
  await expect(feedback).toBeVisible();
  if(complete){
   await expect(feedback.getByText("35/35 pontos",{exact:true})).toBeVisible();
   await expect(feedback.locator(".scoreLossExplanation")).toHaveCount(0);
  }else{
   await expect(feedback.locator(".scoreExplainSummary")).toContainText("Por classificar — a app não conseguiu verificar esta resposta.");
   await expect(feedback.locator(".scoreExplainSummary")).not.toContainText("aguarda revisão");
   await expect(feedback.locator(".scoreExplainSummary")).toHaveCount(1);
   await expect(feedback.locator(".scoreMissingForFullCredit")).toHaveCount(0);
   await expect(feedback.locator(".stepResults .unverified").first()).toBeVisible();
   await expect(feedback.getByText("Etapa ainda não validada:",{exact:false})).toBeVisible();
   await expect(feedback.getByText("Exemplo: O zero de f é 4.",{exact:true})).toHaveCount(1);
  }
  await expect(feedback.locator(".stepResults>div")).toHaveCount(3);
  await expect(feedback.getByText("Ver resolução completa",{exact:true})).toBeVisible();
  await expect(feedback.locator("details")).not.toHaveAttribute("open");
  await testInfo.attach("feedback",{body:await page.screenshot(),contentType:"image/png"});
 });
}

test("revisão do Mini-exame · cada etapa explicada em português, sem códigos internos",async({page},testInfo)=>{
  const now=Date.now(),subjectId="math-a";
  const state={goal:17,xp:120,diagnosticDone:true,diagnosticAnswers:0,scores:emptyScores(),selectedSubjectIds:[subjectId],activeSubjectId:subjectId,firstUseTourCompleted:true,onboardingSharedProfileDone:true,onboardingSubjectIds:[],subjectSettings:{[subjectId]:{profileConfigured:true,goal:17}},subjectProgress:{},profile:{schoolYear:"Já terminei o secundário",syllabus:"most",taughtSubtopicIds:[]},betaMode:"internal",_stateVersion:31,_savedAt:now,
    lastExam:{id:"revisao",at:now,questionIds:["CRV2-12FCONT-STEPS-1","CRV2-10FUN-STEPS-1","CRV2-10EST-STEPS-1"],maxPoints:105,score20:3,total:3,answeredCount:3,correctCount:0,changes:[],answers:[
      {steps:{factorization:"x²−9",simplification:"x+3"}},
      {steps:{equation:"3x-12=0 ⇔ x=5",value:"x=13/3=4"}},
      {steps:{sum:"2+4+4+6=16",mean:"média=4 ⇔ média=5"}}
    ]}};
  await page.addInitScript(state=>{if(!localStorage.getItem("a25"))localStorage.setItem("a25",JSON.stringify(state))},state);
  await page.goto("/");
  await expect(page.locator(".adaptivePath")).toBeVisible({timeout:30_000});
  await page.evaluate(()=>window.dispatchEvent(new PopStateEvent("popstate",{state:{...history.state,approvaScreen:"miniExamCompletedReview"}})));
  const [limit,zero,mean]=[0,1,2].map(index=>page.locator(".reviewItem").nth(index));
  // Copiar «x²−9» do enunciado não é fatorizar: 0/10, com a explicação do que falta.
  await expect(limit.getByText("1. Fatorização de x²−9 · 0/10 pontos",{exact:true})).toBeVisible();
  await expect(limit.getByText("«x²−9» é equivalente, mas ainda não está fatorizado: escreve-o como um produto de fatores.",{exact:true})).toBeVisible();
  await expect(limit.getByText("2. Expressão simplificada para x≠3 · 10/10 pontos",{exact:true})).toBeVisible();
  // Como no exame nacional: a etapa vale pelo que pede e um engano numa conta tira 1 ponto. A etapa
  // com desconto não aparece como errada.
  await expect(zero.getByText("1. Equação que permite determinar o zero · 10/10 pontos",{exact:true})).toBeVisible();
  const slip=zero.locator(".stepResults>div",{hasText:"14/15 pontos"});
  await expect(slip).toHaveClass("partial");
  await expect(slip.locator("span").first()).toHaveText("◐");
  await expect(slip).toContainText("O resultado está certo, mas há um engano no caminho: «13/3» é cerca de 4,3333, não 4. Perdes 1 ponto, como no exame nacional.");
  await expect(mean.getByText("Encontrámos resultados incompatíveis para a mesma grandeza, por isso a etapa não conta. Deixa só um.",{exact:true})).toBeVisible();
  // O painel de pontos carrega à parte: sem esperar por ele, a verificação seguinte passava sempre.
  await expect(page.locator(".completedExamReview .scoreLossExplanation")).toHaveCount(3);
  await expect(page.locator(".completedExamReview")).not.toContainText(/not factored|(calculation|occasional) error|empty justification|conflicting results/iu);
  await expect(page.locator(".completedExamReview .stepResults>div")).toHaveCount(9);
  await testInfo.attach("etapa-com-desconto",{body:await slip.screenshot(),contentType:"image/png"});
});

test("revisão do Mini-exame · um erro não volta a descontar nas etapas seguintes",async({page},testInfo)=>{
  const now=Date.now(),subjectId="math-a";
  const state={goal:17,xp:120,diagnosticDone:true,diagnosticAnswers:0,scores:emptyScores(),selectedSubjectIds:[subjectId],activeSubjectId:subjectId,firstUseTourCompleted:true,onboardingSharedProfileDone:true,onboardingSubjectIds:[],subjectSettings:{[subjectId]:{profileConfigured:true,goal:17}},subjectProgress:{},profile:{schoolYear:"Já terminei o secundário",syllabus:"most",taughtSubtopicIds:[]},betaMode:"internal",_stateVersion:31,_savedAt:now,
    lastExam:{id:"revisao",at:now,questionIds:["CRV2-10FUN-STEPS-1","CRV2-10GA-DIST-STEPS-1"],maxPoints:70,score20:3,total:2,answeredCount:2,correctCount:0,changes:[],answers:[
      "3x+12=0\n3x=−12\nx=−4\nO zero de f é −4.",
      "Δx=4\nΔy=2\nAB=√(4²+2²)\nAB=√20"
    ]}};
  await page.addInitScript(state=>{if(!localStorage.getItem("a25"))localStorage.setItem("a25",JSON.stringify(state))},state);
  await page.goto("/");
  await expect(page.locator(".adaptivePath")).toBeVisible({timeout:30_000});
  await page.evaluate(()=>window.dispatchEvent(new PopStateEvent("popstate",{state:{...history.state,approvaScreen:"miniExamCompletedReview"}})));
  const [zero,distance]=[0,1].map(index=>page.locator(".reviewItem").nth(index));
  // «+12» por «−12»: 1 ponto no total, e o resto conta a partir daí.
  await expect(zero).toContainText("Copiaste mal um dado do enunciado: «+12» em vez de «−12».");
  await expect(zero.getByText("2. Valor obtido para x · 15/15 pontos",{exact:true})).toBeVisible();
  await expect(zero).toContainText("Continuaste bem a partir do teu resultado anterior.");
  await expect(zero.locator(".scoreLossExplanation")).toContainText("Um dado do enunciado mal copiado tira 1 ponto ao total da pergunta, como no exame nacional.");
  // Δy errado vale zero; a fórmula e a distância seguem o valor do aluno e contam por inteiro.
  await expect(distance.getByText("2. Diferença das ordenadas · 0/7 pontos",{exact:true})).toBeVisible();
  await expect(distance.getByText("3. Aplicação da fórmula da distância · 11/11 pontos",{exact:true})).toBeVisible();
  await expect(distance.getByText("4. Distância entre os pontos · 10/10 pontos",{exact:true})).toBeVisible();
  await expect(page.locator(".completedExamReview")).not.toContainText(/upstream|copied data|incomplete step|conceptual error/iu);
  await testInfo.attach("erro-em-cadeia",{body:await distance.screenshot(),contentType:"image/png"});
});

// Nos mini-exames há uma caixa só. No telemóvel, a resolução vem muitas vezes toda seguida.
test("revisão do Mini-exame · a resolução toda seguida corrige-se como numa folha de prova",async({page},testInfo)=>{
  const now=Date.now(),subjectId="math-a";
  const state={goal:17,xp:120,diagnosticDone:true,diagnosticAnswers:0,scores:emptyScores(),selectedSubjectIds:[subjectId],activeSubjectId:subjectId,firstUseTourCompleted:true,onboardingSharedProfileDone:true,onboardingSubjectIds:[],subjectSettings:{[subjectId]:{profileConfigured:true,goal:17}},subjectProgress:{},profile:{schoolYear:"Já terminei o secundário",syllabus:"most",taughtSubtopicIds:[]},betaMode:"internal",_stateVersion:31,_savedAt:now,
    lastExam:{id:"revisao",at:now,questionIds:["CRV2-11CD-TAN-STEPS-1","CRV2-12INT-BARROW-STEPS-1","CRV2-12INT-AREA-STEPS-1","CRV2-10FUN-STEPS-1"],maxPoints:140,score20:10,total:4,answeredCount:4,correctCount:1,changes:[],answers:[
      "f(1)=1 e f'(x)=2x, logo o declive é f'(1)=2. A reta é y-1=2(x-1), ou seja y=2x-1",
      "Primitiva: x³+x. F(2)-F(0)=(6+2)-0=8",
      "É um triângulo de base 2 e altura 2, A=2×2/2=2",
      "x=4"
    ]}};
  await page.addInitScript(state=>{if(!localStorage.getItem("a25"))localStorage.setItem("a25",JSON.stringify(state))},state);
  await page.goto("/");
  await expect(page.locator(".adaptivePath")).toBeVisible({timeout:30_000});
  await page.evaluate(()=>window.dispatchEvent(new PopStateEvent("popstate",{state:{...history.state,approvaScreen:"miniExamCompletedReview"}})));
  const [tangent,integral,area,zero]=[0,1,2,3].map(index=>page.locator(".reviewItem").nth(index));
  await expect(page.locator(".completedExamReview .scoreLossExplanation")).toHaveCount(3);
  await expect(tangent.locator(".stepResults>div.correct")).toHaveCount(4);
  // Um engano isolado tira 1 ponto, e o aluno lê o que escreveu.
  await expect(integral.locator(".stepResults>div.partial")).toHaveCount(1);
  await expect(integral).toContainText("Há um engano a escrever: escreveste «(6+2)-0» em vez de «(8+2)-0». Perdes só 1 ponto, como no exame nacional, e o resto conta.");
  await expect(area).toContainText("A pergunta manda usar a primitiva do integrando, e usaste outro processo.");
  await expect(zero).toContainText("O resultado final isolado não");
  // Nada sai para fora do ecrã.
  expect(await page.evaluate(()=>document.scrollingElement.scrollWidth-document.scrollingElement.clientWidth)).toBeLessThanOrEqual(1);
  await testInfo.attach("resolucao-seguida",{body:await integral.screenshot(),contentType:"image/png"});
});
