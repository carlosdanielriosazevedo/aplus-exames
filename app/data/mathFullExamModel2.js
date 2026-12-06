// Exame Completo de Matemática A · Modelo 2 (conteúdo original APProva+).
// Mesma estrutura do Modelo 1 (150 min + 30 min de tolerância, 200 pontos,
// 12 itens obrigatórios e 6 opcionais em que contam os 4 melhores), com itens
// e temas diferentes. Desde 2026-12-06, o 12.º item obrigatório é o grupo do tema
// opcional da Informação-Prova de 2027 (três itens alternativos, um por tema). Nenhum item, figura ou critério oficial do IAVE é
// reproduzido ou adaptado. Os itens de construção são corrigidos por etapas,
// de forma determinística (tests/unit/mathFullExam.test.mjs confirma cada
// resposta com cálculo independente).
import {buildMathFullExamBlueprint,mathFullExamStep as step,mathPointForms} from "./mathFullExamModel1.js";

const base={contexts:["full_exam"],reviewStatus:"prototype",origin:"math_full_exam_v2",cognitive:"Raciocínio"};

// Segunda revisão por IA (PR #548, 2026-12-05): textos indicativos sem valores do
// exercício, forma irredutível verificada, notações equivalentes aceites (somas por
// qualquer ordem, «C∈ℝ», ponto e vírgula, parênteses nos extremos abertos), cadeias
// de cálculo, equação em y por equivalência exata e unidades em gramas.
const permutations=terms=>terms.length<=1?[terms]:terms.flatMap((term,index)=>permutations([...terms.slice(0,index),...terms.slice(index+1)]).map(rest=>[term,...rest]));
const sums=terms=>permutations(terms).map(order=>order.join("+"));
const withPrefixes=(forms,prefixes)=>[...forms,...prefixes.flatMap(prefix=>forms.map(form=>prefix+"="+form))];
// P(…) com o acontecimento descrito por palavras: «P(não sair 6 em nenhum)=625/1296».
const EVENT_PREFIX=["^p\\(.+\\)$"];

// O integral definido só se identifica com os limites: «∫f(x) dx=e» (sem limites) é
// uma igualdade falsa entre uma primitiva e um número e deixa de ser aceite.
const INTEGRAL_NAMES=["∫₀¹f(x)dx","∫_0^1f(x)dx","∫0^1f(x)dx","∫(0,1)f(x)dx","∫₀¹(e^x+2x)dx","∫_0^1(e^x+2x)dx","I","∫"];
const INTEGRAL_STEPS=["F(1)-F(0)","[e^x+x^2]₀¹","[e^x+x^2]_0^1","[e^x+x^2]0^1","(e+1)-1","(e+1)-(1+0)","e+1-1","e+1-(1+0)","(e^1+1^2)-(e^0+0^2)","(e+1)-(e^0+0)"];
const INTEGRAL_FORMS=[
  "e","(e+1)-(1+0)","e+1-1",
  ...INTEGRAL_STEPS.map(step=>step+"=e"),
  ...INTEGRAL_NAMES.flatMap(name=>[name+"=e",...INTEGRAL_STEPS.map(step=>name+"="+step+"=e")])
];

export const MATH_FULL_EXAM_2_CONSTRUCTED=[
  {
    ...base,id:"MFE2-12PROB-DADO",themeId:"12-prob",subtopicId:"12-prob-propriedades",
    microcompetencyId:"mc-12-prob-problemas-mistos",focus:"Acontecimento contrário",difficulty:4,
    q:"Lança-se quatro vezes um dado cúbico equilibrado, com as faces numeradas de 1 a 6. Determina a probabilidade de sair a face 6 pelo menos uma vez. Usa o acontecimento contrário: indica a probabilidade de não sair 6 num lançamento, a probabilidade de não sair 6 em nenhum dos quatro lançamentos e o resultado pedido, na forma de fração irredutível.",
    response:{type:"stepwise",steps:[
      step("single","1. Probabilidade de não sair 6 num lançamento","fraction",4,{numerator:5,denominator:6,prefixes:["P(B)","P","p"],prefixPatterns:EVENT_PREFIX,expected:"5/6",placeholder:"Ex.: P(…)=…"}),
      step("none","2. Probabilidade de não sair 6 em nenhum lançamento","fraction",5,{numerator:625,denominator:1296,prefixes:["P(Ā)","P(A̅)","P(nãoA)","P(naoA)","(5/6)^4","(5/6)⁴","P"],prefixPatterns:EVENT_PREFIX,expected:"(5/6)⁴=625/1296",placeholder:"Ex.: P(…)=…"}),
      step("atLeastOne","3. Probabilidade pedida (fração irredutível)","fraction",6,{numerator:671,denominator:1296,prefixes:["P(A)","1-625/1296","1−625/1296","P"],prefixPatterns:EVENT_PREFIX,irreducible:true,expected:"P(A)=671/1296",placeholder:"Ex.: P(…)=…"})
    ]},
    points:15,
    sol:"Num lançamento, P(não sair 6)=5/6. Os lançamentos são independentes, logo P(não sair 6 em nenhum)=(5/6)⁴=625/1296. Pelo acontecimento contrário, P(sair 6 pelo menos uma vez)=1−625/1296=671/1296.",
    hyp:"Pode somar 1/6 quatro vezes (obtendo 4/6) ou esquecer que os quatro lançamentos têm de falhar todos ao mesmo tempo."
  },
  {
    ...base,id:"MFE2-12EXPL-SUBSTITUICAO",themeId:"12-expl",subtopicId:"12-expl-equacoes",
    microcompetencyId:"mc-12-expl-equacoes",focus:"Equações exponenciais",difficulty:4,
    q:"Resolve, em ℝ, a equação 4^x−3·2^x−4=0. Usa a substituição y=2^x: indica a equação em y, o único valor admissível de 2^x e o conjunto-solução.",
    response:{type:"stepwise",steps:[
      step("quadratic","1. Equação em y","expression",5,{accepted:["y^2-3y-4=0","y²-3y-4=0","y*y-3y-4=0","y^2-3y=4","(y-4)(y+1)=0","(y+1)(y-4)=0","y^2=3y+4"],equationVariable:"y",expected:"y²−3y−4=0",placeholder:"Ex.: equação em y"}),
      step("admissible","2. Valor admissível de 2^x","numeric",4,{value:4,tolerance:0,prefixes:["2^x","y","t"],expected:"2^x=4",placeholder:"Ex.: 2^x=…"}),
      step("solution","3. Conjunto-solução","expression",6,{accepted:["S={2}","x=2"],expected:"S={2}",placeholder:"Ex.: S={…}"})
    ]},
    points:15,
    sol:"Como 4^x=(2^x)², com y=2^x vem y²−3y−4=0, cujas soluções são y=4 e y=−1. Como 2^x>0 para todo o x, só y=4 é admissível: 2^x=4=2², logo x=2 e S={2}.",
    hyp:"Pode aceitar 2^x=−1 como solução ou escrever 4^x=2·2^x em vez de (2^x)²."
  },
  {
    ...base,id:"MFE2-12FCD-MINIMO",themeId:"12-fcd",subtopicId:"12-fcd-log-trig-potencias",
    microcompetencyId:"mc-12-fcd-aplicacoes",focus:"Estudo de funções e extremos",difficulty:4,
    q:"Considera a função f, de domínio ℝ⁺, definida por f(x)=x−2ln(x). Determina f′(x), o zero de f′ e o valor mínimo de f, na forma exata.",
    response:{type:"stepwise",steps:[
      step("derivative","1. Expressão de f′(x)","expression",5,{accepted:withPrefixes(["1-2/x","(x-2)/x","1-2*(1/x)","1-(2/x)","-2/x+1","-(2/x)+1","1-2x^-1","1-2x^(-1)","(x-2)*1/x"],["f'(x)"]),expected:"f′(x)=1−2/x=(x−2)/x",placeholder:"Ex.: f'(x)=…"}),
      step("critical","2. Zero de f′","numeric",4,{value:2,tolerance:0,expected:"x=2",placeholder:"Ex.: x=…"}),
      step("minimum","3. Valor mínimo de f (forma exata)","expression",6,{accepted:withPrefixes(["2-2ln(2)","2-2ln2","2-2*ln(2)","2-ln(4)","2-ln4","-2ln(2)+2","-2ln2+2","-ln(4)+2","2(1-ln(2))","2(1-ln2)","2*(1-ln(2))"],["f(2)","mínimo","minimo","min","m"]),expected:"f(2)=2−2ln(2)",placeholder:"Ex.: f(…)=…"})
    ]},
    points:15,
    sol:"f′(x)=1−2/x=(x−2)/x. Em ℝ⁺, f′(x)=0 ⇔ x=2; f′ é negativa em ]0,2[ e positiva em ]2,+∞[, logo f tem mínimo em x=2, igual a f(2)=2−2ln(2).",
    hyp:"Pode derivar ln(x) como 1 (em vez de 1/x) ou trocar mínimo por máximo ao ler o sinal de f′."
  },
  {
    ...base,id:"MFE2-12FCONT-CONTINUIDADE",themeId:"12-fcont",subtopicId:"12-fcont-limites-continuidade",
    microcompetencyId:"mc-12-fcont-continuidade",focus:"Continuidade num ponto",difficulty:4,
    q:"Considera a função f, de domínio ℝ, definida por f(x)=(x²+x−6)/(x−2) se x<2 e por f(x)=2x+k se x≥2, com k real. Determina o limite de f(x) quando x tende para 2 por valores à esquerda, a expressão de f(2) em função de k e o valor de k para o qual f é contínua em x=2.",
    response:{type:"stepwise",steps:[
      step("leftLimit","1. Limite à esquerda de 2","numeric",5,{value:5,tolerance:0,prefixes:["lim","limf(x)","lim(x→2⁻)f(x)","lim(x->2-)f(x)","l"],expected:"lim(x→2⁻) f(x)=5",placeholder:"Ex.: lim=…"}),
      step("value","2. f(2) em função de k","expression",4,{accepted:withPrefixes(["4+k","k+4","2*2+k","k+2*2"],["f(2)"]),expected:"f(2)=4+k",placeholder:"Ex.: f(2)=…"}),
      step("k","3. Valor de k","numeric",6,{value:1,tolerance:0,prefixes:["k"],expected:"k=1",placeholder:"Ex.: k=…"})
    ]},
    points:15,
    sol:"Para x<2, x²+x−6=(x−2)(x+3), logo f(x)=x+3 e o limite à esquerda de 2 é 5. Para x≥2, f(x)=2x+k, pelo que f(2)=4+k, que é também o limite à direita. f é contínua em 2 se 4+k=5, ou seja, k=1.",
    hyp:"Pode substituir x=2 diretamente na fração (obtendo 0/0) ou igualar k ao limite, esquecendo a parcela 2x."
  },
  {
    ...base,id:"MFE2-12CPLX-EQUACAO",themeId:"12-cplx",subtopicId:"12-cplx-unidade-equacoes",
    microcompetencyId:"mc-12-cplx-potencias-e-raizes",focus:"Equações do 2.º grau em ℂ",difficulty:3,
    q:"Resolve, em ℂ, a equação z²−4z+13=0. Indica o valor do discriminante, as soluções na forma algébrica e o módulo de cada solução.",
    response:{type:"stepwise",steps:[
      step("discriminant","1. Discriminante","numeric",4,{value:-36,tolerance:0,prefixes:["Δ","delta","b^2-4ac","b²-4ac","d"],expected:"Δ=−36",placeholder:"Ex.: Δ=…"}),
      step("roots","2. Soluções na forma algébrica","expression",6,{accepted:["z=2+3i∨z=2-3i","z=2-3i∨z=2+3i","z=2+3iouz=2-3i","z=2-3iouz=2+3i","z=2±3i","2±3i","S={2+3i,2-3i}","S={2-3i,2+3i}","z=2+3i,z=2-3i","z=2+3iez=2-3i","z₁=2+3i∨z₂=2-3i","z1=2+3i∨z2=2-3i","z1=2+3i,z2=2-3i","S={2+3i;2-3i}","S={2-3i;2+3i}","{2+3i;2-3i}","{2-3i;2+3i}","{2+3i,2-3i}","{2-3i,2+3i}"],expected:"z=2+3i ∨ z=2−3i",placeholder:"Ex.: z=… ∨ z=…"}),
      step("modulus","3. Módulo de cada solução","expression",5,{accepted:["|z|=√13","|z|=sqrt(13)","|z|=raiz(13)","√13","sqrt(13)","|z|=√(4+9)=√13","|z|=√(2^2+3^2)=√13","|z₁|=|z₂|=√13","|z1|=|z2|=√13","|z1|=|z2|=sqrt(13)","|z₁|=|z₂|=sqrt(13)","|2+3i|=|2-3i|=√13","|z|=√(2^2+(-3)^2)=√13"],expected:"|z|=√13",placeholder:"Ex.: |z|=…"})
    ]},
    points:15,
    sol:"Δ=(−4)²−4×1×13=16−52=−36. Como √(−36)=6i, z=(4±6i)/2, ou seja, z=2+3i ∨ z=2−3i. As soluções são conjugadas e têm o mesmo módulo: |z|=√(2²+3²)=√13.",
    hyp:"Pode concluir que a equação não tem soluções (por Δ<0) ou dividir apenas a parte real por 2."
  },
  {
    ...base,id:"MFE2-11TRIG-RAZOES",themeId:"11-trig",subtopicId:"11-trig-relacoes",
    microcompetencyId:"mc-11-trig-razoes-trigonometricas",focus:"Relações trigonométricas",difficulty:4,
    q:"Sabe-se que sen(α)=3/5 e que α∈]π/2, π[. Determina cos(α), tan(α) e o valor exato de E=cos(π−α)−2sen(π/2+α). Apresenta os três valores na forma de fração.",
    response:{type:"stepwise",steps:[
      step("cosine","1. Valor de cos(α)","fraction",5,{numerator:-4,denominator:5,prefixes:["cos(α)","cosα","cos(a)","cosa","cos(x)","cosx"],expected:"cos(α)=−4/5",placeholder:"Ex.: cos(α)=…"}),
      step("tangent","2. Valor de tan(α)","fraction",4,{numerator:-3,denominator:4,prefixes:["tan(α)","tanα","tg(α)","tgα","tan(a)","tana","tg(a)","tga"],expected:"tan(α)=−3/4",placeholder:"Ex.: tan(α)=…"}),
      step("expression","3. Valor exato de E","fraction",6,{numerator:12,denominator:5,prefixes:["E","e"],expected:"E=12/5",placeholder:"Ex.: E=…"})
    ]},
    points:15,
    sol:"Como sen²(α)+cos²(α)=1, cos²(α)=1−9/25=16/25; no 2.º quadrante o cosseno é negativo, logo cos(α)=−4/5 e tan(α)=(3/5)/(−4/5)=−3/4. Como cos(π−α)=−cos(α) e sen(π/2+α)=cos(α), E=−cos(α)−2cos(α)=−3cos(α)=12/5.",
    hyp:"Pode escolher cos(α)=4/5 (ignorando o quadrante) ou trocar os sinais nas fórmulas de redução."
  },
  {
    ...base,id:"MFE2-11SUC-PA",themeId:"11-suc",subtopicId:"11-suc-pa",
    microcompetencyId:"mc-11-suc-progressoes",focus:"Progressões aritméticas",difficulty:3,
    q:"Numa progressão aritmética (uₙ), u₃=7 e u₁₀=28. Determina a razão r, o primeiro termo, o termo u₂₀ e a soma dos vinte primeiros termos.",
    response:{type:"stepwise",steps:[
      step("ratio","1. Razão","numeric",4,{value:3,tolerance:0,prefixes:["r"],expected:"r=3",placeholder:"Ex.: r=…"}),
      step("first","2. Primeiro termo","numeric",3,{value:1,tolerance:0,prefixes:["u₁","u_1","u1"],expected:"u₁=1",placeholder:"Ex.: u1=…"}),
      step("term","3. Termo u₂₀","numeric",3,{value:58,tolerance:0,prefixes:["u₂₀","u_20","u20"],expected:"u₂₀=58",placeholder:"Ex.: u20=…"}),
      step("sum","4. Soma dos vinte primeiros termos","numeric",5,{value:590,tolerance:0,prefixes:["S₂₀","S_20","S20","soma"],expected:"S₂₀=590",placeholder:"Ex.: S20=…"})
    ]},
    points:15,
    sol:"u₁₀=u₃+7r, logo 28=7+7r e r=3. Então u₁=u₃−2r=1 e u₂₀=u₁+19r=58. A soma dos vinte primeiros termos é S₂₀=(u₁+u₂₀)/2×20=59×10=590.",
    hyp:"Pode usar 10−3=7 passos como se fossem 8 ou somar com a fórmula da progressão geométrica."
  },
  {
    ...base,id:"MFE2-12INT-PRIMITIVA",themeId:"12-int",subtopicId:"12-int-tfc-barrow",
    microcompetencyId:"mc-12-int-integral-definido",focus:"Primitivas e integral definido",difficulty:4,
    q:"Considera a função f, de domínio ℝ, definida por f(x)=e^x+2x. Determina a expressão geral das primitivas de f, a primitiva F de f tal que F(0)=3 e o valor exato de ∫₀¹ f(x) dx.",
    response:{type:"stepwise",steps:[
      step("general","1. Primitivas de f","expression",4,{accepted:withPrefixes([...sums(["e^x","x^2","C"]),...sums(["e^x","x^2","k"])],["F(x)"]),expected:"F(x)=e^x+x²+C",placeholder:"Ex.: F(x)=…+C"}),
      step("particular","2. Primitiva com F(0)=3","expression",4,{accepted:withPrefixes(sums(["e^x","x^2","2"]),["F(x)"]),expected:"F(x)=e^x+x²+2",placeholder:"Ex.: F(x)=…"}),
      step("integral","3. Valor exato do integral","expression",7,{accepted:INTEGRAL_FORMS,expected:"∫₀¹ f(x) dx=e",placeholder:"Ex.: ∫=…"})
    ]},
    points:15,
    sol:"As primitivas de f são F(x)=e^x+x²+C, C∈ℝ. Como F(0)=e⁰+0+C=1+C=3, C=2 e F(x)=e^x+x²+2. Pela fórmula de Barrow, ∫₀¹ f(x) dx=[e^x+x²]₀¹=(e+1)−(1+0)=e.",
    hyp:"Pode esquecer que e⁰=1 (obtendo C=3) ou subtrair F(0) com o sinal errado."
  },
  {
    ...base,id:"MFE2-10GA-CIRCUNFERENCIA",themeId:"10-ga",subtopicId:"10-ga-lugares-geometricos",
    microcompetencyId:"mc-10-ga-coordenadas",focus:"Circunferência",difficulty:3,
    q:"Num referencial o.n. do plano, uma circunferência é definida pela equação x²+y²−4x+6y−12=0. Completando os quadrados, determina o centro e o raio da circunferência.",
    response:{type:"stepwise",steps:[
      step("reduced","1. Equação reduzida (completando os quadrados)","expression",4,{accepted:[...sums(["(x-2)^2","(y+3)^2"]).flatMap(left=>[left+"=25",left+"=5^2"]),"(x-2)^2+(y-(-3))^2=25","(x-2)^2+(y-(-3))^2=5^2"],expected:"(x−2)²+(y+3)²=25",placeholder:"Ex.: (x−a)²+(y−b)²=r²"}),
      step("centre","2. Centro","expression",3,{accepted:["C=(2,-3)","(2,-3)","C(2,-3)","centro=(2,-3)","C=(2;-3)","(2;-3)"],expected:"C=(2,−3)",placeholder:"Ex.: C=(…,…)"}),
      step("radius","3. Raio","numeric",3,{value:5,tolerance:0,prefixes:["r","raio"],expected:"r=5",placeholder:"Ex.: r=…"})
    ]},
    points:10,
    sol:"x²−4x+y²+6y=12 ⇔ (x−2)²−4+(y+3)²−9=12 ⇔ (x−2)²+(y+3)²=25 (equação reduzida). O centro é (2,−3) e o raio é √25=5.",
    hyp:"Pode trocar os sinais das coordenadas do centro ou indicar o raio 25 (esquecendo a raiz quadrada)."
  },
  {
    ...base,id:"MFE2-11FUN-INEQUACAO",themeId:"11-fun",subtopicId:"11-fun-racionais",
    microcompetencyId:"mc-11-fun-transformacoes",focus:"Inequações com frações racionais",difficulty:4,
    q:"Resolve, em ℝ, a inequação (2x−1)/(x+1)≥1. Indica a inequação equivalente com segundo membro 0 (numa só fração simplificada) e o conjunto-solução.",
    response:{type:"stepwise",steps:[
      step("reduced","1. Inequação equivalente numa só fração","expression",4,{accepted:["(x-2)/(x+1)>=0","(x-2)/(x+1)≥0","(x-2)/(x+1)⩾0","(-x+2)/(-x-1)≥0","(2-x)/(-x-1)≥0","(2-x)/(-1-x)≥0","(-x+2)/(-1-x)≥0","(-x+2)/(-x-1)>=0","(2-x)/(-x-1)>=0","(2-x)/(-1-x)>=0","(-x+2)/(-1-x)>=0"],incompleteAccepted:["(2x-1-x-1)/(x+1)≥0","(2x-1-x-1)/(x+1)>=0","(2x-1-(x+1))/(x+1)≥0","(2x-1-(x+1))/(x+1)>=0"].map(value=>({value,missingOnlyFinalPassage:true})),expected:"(x−2)/(x+1)≥0",placeholder:"Ex.: (…)/(…)≥0"}),
      step("solution","2. Conjunto-solução","expression",6,{accepted:["]-∞,-1[∪[2,+∞[","]-∞,-1[∪[2,∞[","]-∞,-1[u[2,+∞[","S=]-∞,-1[∪[2,+∞[","x<-1∨x≥2","x<-1oux≥2","x<-1∨x>=2","x<-1oux>=2","]-∞;-1[∪[2;+∞[","S=]-∞;-1[∪[2;+∞[","(-∞,-1)∪[2,+∞)","S=(-∞,-1)∪[2,+∞)","(-∞,-1)∪[2,∞)","(-∞;-1)∪[2;+∞)","S=(-∞;-1)∪[2;+∞)"],expected:"S=]−∞,−1[∪[2,+∞[",placeholder:"Ex.: S=…"})
    ]},
    points:10,
    sol:"(2x−1)/(x+1)−1≥0 ⇔ (2x−1−x−1)/(x+1)≥0 ⇔ (x−2)/(x+1)≥0. O numerador anula-se em 2 e o denominador em −1 (valor excluído). Pelo quadro de sinais, a fração é não negativa em ]−∞,−1[ e em [2,+∞[.",
    hyp:"Pode multiplicar os dois membros por x+1 sem atender ao sinal ou incluir x=−1 no conjunto-solução."
  },
  {
    ...base,id:"MFE2-12IE-INTERVALO",themeId:"12-ie",subtopicId:"12-ie-intervalos-confianca",
    microcompetencyId:"mc-12-ie-estimativas",focus:"Intervalos de confiança",difficulty:3,
    q:"Numa amostra aleatória de 64 embalagens, a massa média foi 75 g. Admite que a massa das embalagens segue uma distribuição normal com desvio-padrão 12 g. Usando z=1,96 para um nível de confiança de 95%, determina o erro padrão σ/√n, a margem de erro e os extremos do intervalo de confiança para o valor médio da massa.",
    response:{type:"stepwise",steps:[
      step("standardError","1. Erro padrão σ/√n","numeric",3,{value:1.5,tolerance:0,prefixes:["σ/√n","12/√64","12/8","EP","ep"],optionalUnits:["g"],expected:"σ/√n=1,5",placeholder:"Ex.: σ/√n=…"}),
      step("margin","2. Margem de erro","numeric",3,{value:2.94,tolerance:0.005,prefixes:["1,96×1,5","1.96*1.5","1,96*1,5","ME","me","margem"],optionalUnits:["g"],expected:"margem=2,94",placeholder:"Ex.: margem=…"}),
      step("lower","3. Extremo inferior do intervalo","numeric",2,{value:72.06,tolerance:0.005,prefixes:["75-2,94","75−2,94","75-2.94","a","x̄-margem","x̄-ME"],optionalUnits:["g"],expected:"75−2,94=72,06",placeholder:"Ex.: x̄−margem=…"}),
      step("upper","4. Extremo superior do intervalo","numeric",2,{value:77.94,tolerance:0.005,prefixes:["75+2,94","75+2.94","b","x̄+margem","x̄+ME"],optionalUnits:["g"],expected:"75+2,94=77,94",placeholder:"Ex.: x̄+margem=…"})
    ]},
    points:10,
    sol:"Como a massa segue uma distribuição normal e σ é conhecido, o erro padrão é σ/√n=12/√64=12/8=1,5 g e a margem de erro é 1,96×1,5=2,94 g. Os extremos do intervalo de confiança a 95% para o valor médio da massa são 75−2,94=72,06 g e 75+2,94=77,94 g, ou seja, o intervalo de confiança é [72,06; 77,94].",
    hyp:"Pode dividir por n em vez de √n ou usar o desvio-padrão sem o dividir."
  },
  {
    ...base,id:"MFE2-12MAT-ESCALA",themeId:"12-mat",subtopicId:"12-mat-transformacoes",optionalTheme:"matrizes",
    microcompetencyId:"mc-12-mat-aplicacoes",focus:"Escala e translação com matrizes",difficulty:4,
    q:"Num referencial o.n. xOy, considera o triângulo de vértices A(1, 2), B(3, 2) e C(1, 5). Cada ponto (x, y) é representado pela matriz coluna de elementos x e y. A matriz E, de 1.ª linha (2, 0) e 2.ª linha (0, 3), aplica uma mudança de escala; depois, soma-se a matriz coluna T, de elementos −1 e 4, que aplica uma translação. Cada vértice P é assim transformado em E×P+T, obtendo-se o triângulo A'B'C'. Determina as coordenadas de E×C, as coordenadas de C' e a área do triângulo A'B'C'.",
    response:{type:"stepwise",steps:[
      step("scale","1. Coordenadas de E×C","expression",5,{accepted:mathPointForms(2,15,["E×C","EC"]),expected:"E×C=(2, 15)",placeholder:"Ex.: (…, …)"}),
      step("image","2. Coordenadas de C'","expression",5,{accepted:mathPointForms(1,19,["C'","E×C+T","EC+T"]),expected:"C'=(1, 19)",placeholder:"Ex.: (…, …)"}),
      step("area","3. Área do triângulo A'B'C'","numeric",5,{value:18,tolerance:0,prefixes:["área","area","a"],optionalUnits:["u.a.","u.a"],expected:"Área=18",placeholder:"Ex.: Área=…"})
    ]},
    points:15,
    sol:"E×C: 2×1+0×5=2 e 0×1+3×5=15, logo E×C=(2, 15) e C'=(2−1, 15+4)=(1, 19). Do mesmo modo, A'=(2−1, 6+4)=(1, 10) e B'=(6−1, 6+4)=(5, 10). O triângulo A'B'C' é retângulo em A', com catetos A'B'=5−1=4 e A'C'=19−10=9, logo a área é 4×9/2=18. Confirmação: o triângulo ABC tem área 2×3/2=3; a escala multiplica as áreas por 2×3=6 (o determinante de E) e a translação não as altera: 3×6=18.",
    hyp:"Pode somar T antes de multiplicar por E, multiplicar linha por linha ou esquecer de dividir por 2 na área do triângulo."
  }
];

// [id, pontos]. Os itens de escolha múltipla vêm do banco (contexto «exam», nível 4)
// e são diferentes dos do Modelo 1. O 12.º item obrigatório é o grupo do tema
// opcional; os itens opcionais são todos de temas comuns.
const mandatory=[
  ["EX-VN10GS-BAR-038",10],["MFE2-11TRIG-RAZOES",15],["EX-VN11PE-DIST-048",10],["MFE2-11SUC-PA",15],
  ["MFE2-12PROB-DADO",15],["EX-VN12PROB-PT-037",10],["MFE2-12CPLX-EQUACAO",15],["MFE2-12EXPL-SUBSTITUICAO",15],
  ["EX-VN12EXPL-EXP-037",10],["MFE2-12FCONT-CONTINUIDADE",15],["MFE2-12FCD-MINIMO",15]
];
const optionalTheme=[["MFE2-12IE-INTERVALO","inferencia"],["MFE2-12INT-PRIMITIVA","integrais"],["MFE2-12MAT-ESCALA","matrizes"]];
const optional=[
  ["MFE2-10GA-CIRCUNFERENCIA",10],["EX-VN11CD-TM-045",10],["MFE2-11FUN-INEQUACAO",10],
  ["EX-VN12CPLX-AG-037",10],["EX-VN10EST-BIV-038",10],["EX-VN12FCD-AP-049",10]
];

export const MATH_FULL_EXAM_2_ID="mat-635-sim-2";
export const MATH_FULL_EXAM_2_BLUEPRINT=buildMathFullExamBlueprint({
  id:MATH_FULL_EXAM_2_ID,
  label:"Exame Completo · Modelo 2",
  constructed:MATH_FULL_EXAM_2_CONSTRUCTED,
  mandatory,
  optionalTheme,
  optional
});
