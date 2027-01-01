import {describe,expect,it} from "vitest";
import {stepFeedback} from "../../app/lib/constructedResponse.js";
import {NATURAL_ANSWERS,WRONG_ANSWERS,answersIn} from "./mathNaturalAnswers.fixture.mjs";
import {gradeOnly,stepWith} from "./mathQuestions.fixture.mjs";

// Critérios gerais da prova 635 (IAVE, 2026): vale qualquer forma cientificamente correta de dizer a resposta.
// Omitir a unidade não desconta (situação 16), e o que se escreve a mais sem contradizer também não (17).
describe("respostas certas, escritas com as palavras do aluno",()=>{
  const answers=answersIn(NATURAL_ANSWERS);
  it("são de etapas que existem",()=>{
    expect(answers.length).toBeGreaterThan(1700);
    expect([...new Set(answers.filter(({id,step})=>!stepWith(id,step)).map(({id,step})=>`${id}/${step}`))]).toEqual([]);
  });
  it("valem a cotação toda da etapa, sem desconto nenhum",()=>{
    const lost=answers.flatMap(({id,step,answer})=>{const row=gradeOnly(id,step,answer);return row.points===row.maxPoints&&!row.globalPenalty?[]:[`${id}/${step} «${answer}» ${row.points}/${row.maxPoints} ${row.reason}`]});
    expect(lost).toEqual([]);
  },60000);
});

describe("respostas erradas, ou com o nome de outra grandeza",()=>{
  const answers=answersIn(WRONG_ANSWERS);
  it("nunca valem o mesmo que uma resposta certa",()=>{
    expect(answers.length).toBeGreaterThan(700);
    const full=answers.flatMap(({id,step,answer})=>{const row=gradeOnly(id,step,answer);return row.points<row.maxPoints||row.globalPenalty?[]:[`${id}/${step} «${answer}»`]});
    expect(full).toEqual([]);
  },60000);
});

// [pergunta, etapa, resposta, pontos, desconto no total, texto que o aluno lê]
const CASES=[
  // Situação 18: a grandeza certa com o nome de outra, mas com as contas à vista, é um erro de escrita.
  ["CRV2-11CD-STEPS-1","value","f(2)=3×2²−2=10",12,1,"O resultado está certo, mas «f(2)» é outra coisa: aqui pede-se «f′(2)». Perdes 1 ponto no total da pergunta, como no exame nacional."],
  ["CRV2-11CD-TV-STEPS-1","derivative","s'(x)=2x+3",12,1,"Está certo, mas a variável é t, não x. Perdes 1 ponto no total da pergunta, como no exame nacional."],
  // Sem contas, não se sabe de que grandeza o aluno fala.
  ["CRV2-10GA-STEPS-1","deltaY","Δx=2",0,0,"O valor está certo, mas «Δx» é outra coisa: aqui pede-se «Δy»."],
  // A unidade errada não está nos critérios gerais com um desconto próprio; tira 1 ponto, como uma escrita errada.
  ["CRV2-10FIN-STEPS-1","interest","50 anos",12,1,"O número está certo, mas a unidade não: «anos» em vez de «€». Perdes 1 ponto no total da pergunta."],
  ["CRV2-10FIN-STEPS-1","interest","50",12,0,null],
  // Situação 10: falta só a passagem final.
  ["CRV2-10GA-LG-STEPS-1","radius","r²=25",8,0,"Está certo, mas falta calcular a raiz quadrada. Perdes 1 ponto, como no exame nacional."],
  ["MFE2-12INT-PRIMITIVA","particular","C=2",3,0,"Está certo, mas falta escrever a primitiva com esse valor de C. Perdes 1 ponto, como no exame nacional."],
  ["MFE2-12EXPL-SUBSTITUICAO","admissible","y=4 ∨ y=−1",2,0,"Está certo, mas falta rejeitar y=−1, porque 2ˣ é sempre positivo. Uma etapa incompleta vale metade dos pontos, no máximo, como no exame nacional."],
  // Situação 12: −1 só quando a pergunta pede essa forma.
  ["CRV2-10GA-STEPS-1","slope","m=0,5",11,0,"Está certo, mas não está na forma pedida. Perdes 1 ponto, como no exame nacional."],
  ["CRV2-12INT-STEPS-1","value","0,5",10,0,null],
  // Um valor sozinho e errado: não se vê em que conta está o engano.
  ["CRV2-10FIN-STEPS-1","interest","J=60",0,0,"Este valor não está certo e não se vê como lá chegaste. Mostra as contas: no exame nacional, um engano numa conta tira só 1 ponto."],
  // «5% é 0,5»: não é um dado mal copiado, é não saber passar a percentagem a número.
  ["CRV2-10FIN-STEPS-1","interest","1000×0,5=500",6,0,"Há aqui uma regra mal aplicada: 5% é 0,05, não 0,5. No exame nacional, um erro destes deixa a etapa em metade dos pontos, no máximo."],
  // Três enganos seguidos: a grandeza é a pedida, e a mensagem não pode dizer que é outra.
  ["CRV2-10FUN-STEPS-1","value","3x-12=0 ⇔ 3x=13 ⇔ 3x=14 ⇔ x=6",0,0,"O valor não está certo, e não se consegue ver em que conta está o engano. Confirma-as uma a uma."]
];
describe("o que cada desconto vale, e o que o aluno lê",()=>{
  it.each(CASES)("%s/%s «%s» → %i (total −%i)",(id,step,answer,points,penalty,text)=>{
    const row=gradeOnly(id,step,answer);
    expect([row.points,row.globalPenalty]).toEqual([points,penalty]);
    if(text)expect(stepFeedback(row)).toBe(text);
  });
});

// Critérios específicos da prova 635 (2026): uma derivada errada vale pelo menos 1 dos 3 pontos da etapa se se vir
// que o aluno quis derivar; com uma só parcela errada, metade (situação 9).
const DERIVATIVES=[
  ["CRV2-11CD-STEPS-1","derivative","f′(x)=3x²+2",7],
  ["CRV2-11CD-STEPS-1","derivative","f′(x)=3x²",7],
  ["CRV2-11CD-STEPS-1","derivative","f'(x)=6x",5],
  ["CRV2-11CD-STEPS-1","derivative","f′(x)=5",5],
  // Um número solto, a própria função ou a primitiva não mostram que se quis derivar.
  ["CRV2-11CD-STEPS-1","derivative","5",0],
  ["CRV2-11CD-STEPS-1","derivative","f′(x)=x³−2x",0],
  ["CRV2-11CD-STEPS-1","derivative","f′(x)=x⁴/4−x²",0],
  ["CRV2-11CD-STEPS-1","derivative","f′(x)=3x²−2",15],
  ["CRV2-12INT-BARROW-STEPS-1","primitive","x³+x²",5],
  ["CRV2-12INT-BARROW-STEPS-1","primitive","6x",0],
  ["MFE2-12INT-PRIMITIVA","general","e^x+x²",2],
  ["CRV2-12FCD-CHAIN-STEPS-1","result","3(x²+1)²",4]
];
describe("derivadas e primitivas erradas",()=>{
  it.each(DERIVATIVES)("%s/%s «%s» → %i",(id,step,answer,points)=>{expect(gradeOnly(id,step,answer).points).toBe(points)});
  it("dizem ao aluno que parcela está errada",()=>{
    expect(stepFeedback(gradeOnly("CRV2-11CD-STEPS-1","derivative","f′(x)=3x²+2"))).toBe("Só uma parcela está errada: «+2». No exame nacional, um erro numa regra de derivação deixa a etapa em metade dos pontos, no máximo.");
    expect(stepFeedback(gradeOnly("MFE2-12INT-PRIMITIVA","general","e^x+x²"))).toMatch(/^Falta a constante: «\+C»/u);
  });
});
