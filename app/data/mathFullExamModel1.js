// Exame Completo de Matemática A · Modelo 1 (conteúdo original APProva+).
// Estrutura inspirada na prova 635 (150 min + 30 min de tolerância, 200 pontos,
// itens obrigatórios e itens opcionais em que contam os melhores); nenhum item,
// figura ou critério oficial do IAVE é reproduzido ou adaptado.
// Desde 2026-12-06 segue a Informação-Prova 635 de 2027: um dos itens obrigatórios é
// um grupo de três itens com o mesmo número, um por tema opcional (Introdução à
// inferência estatística, Primitivas e integrais, Matrizes); o aluno responde só a um.
// Os itens de construção são corrigidos por etapas, de forma determinística
// (tests/unit/mathFullExam.test.mjs confirma cada resposta com cálculo independente).
import {questionById} from "../lib/engine.js";

export const mathFullExamStep=(id,label,type,points,expected)=>({id,label,type,points,...expected});
const step=mathFullExamStep;

// Temas opcionais da Informação-Prova 635 de 2027, pela ordem do documento. Os ids
// coincidem com profile.optionalTopics («Que tema opcional está a tua turma a estudar?»).
export const MATH_OPTIONAL_THEMES=Object.freeze([
  {id:"inferencia",label:"Introdução à inferência estatística",shortLabel:"Inferência estatística"},
  {id:"integrais",label:"Primitivas imediatas e integrais definidos",shortLabel:"Primitivas e integrais"},
  {id:"matrizes",label:"Matrizes",shortLabel:"Matrizes"}
]);
export const MATH_OPTIONAL_THEME_IDS=Object.freeze(MATH_OPTIONAL_THEMES.map(theme=>theme.id));

// Formas aceites para as coordenadas de um ponto: (x, y), (x; y) ou matriz coluna,
// com ou sem o nome do ponto.
export function mathPointForms(x,y,names=[]){
  const bare=[`(${x},${y})`,`(${x};${y})`,`[${x};${y}]`,`[${x},${y}]`];
  return [...bare,...names.flatMap(name=>bare.flatMap(form=>[`${name}=${form}`,`${name}${form}`]))];
}
const base={contexts:["full_exam"],reviewStatus:"prototype",origin:"math_full_exam_v1",cognitive:"Raciocínio"};

export const MATH_FULL_EXAM_CONSTRUCTED=[
  {
    ...base,id:"MFE1-12PROB-COMISSAO",themeId:"12-prob",subtopicId:"12-prob-condicionada",
    microcompetencyId:"mc-12-prob-condicionada",focus:"Probabilidade e combinatória",difficulty:4,
    q:"Uma turma tem 12 rapazes e 8 raparigas. Escolhem-se ao acaso 3 alunos da turma para uma comissão. Determina a probabilidade de a comissão ter exatamente 2 raparigas. Apresenta o número de casos possíveis, o número de casos favoráveis e o resultado na forma de fração irredutível.",
    response:{type:"stepwise",steps:[
      step("possible","1. Número de casos possíveis","numeric",4,{value:1140,tolerance:0,prefixes:["C(20,3)","²⁰C₃","casos possíveis","casospossiveis","n"],expected:"20C3=1140",placeholder:"Ex.: …C…=…"}),
      step("favourable","2. Número de casos favoráveis","numeric",5,{value:336,tolerance:0,prefixes:["8C2*12C1","8C2×12","8C2*12","C(8,2)*C(12,1)","C(8,2)×C(12,1)","C(8,2)×12","casos favoráveis","casosfavoraveis"],expected:"8C2×12C1=336",placeholder:"Ex.: casos favoráveis=…"}),
      step("probability","3. Probabilidade (fração irredutível)","fraction",6,{numerator:28,denominator:95,prefixes:["P(A)","P(X=2)","P(E)","p"],expected:"P=28/95",placeholder:"Ex.: P=…",irreducible:true})
    ]},
    points:15,
    sol:"Casos possíveis: 20C3=1140. Casos favoráveis: escolher 2 das 8 raparigas e 1 dos 12 rapazes, 8C2×12C1=28×12=336. Pela regra de Laplace, P=336/1140=28/95.",
    hyp:"Pode contar sequências ordenadas em vez de grupos ou esquecer o rapaz que completa a comissão."
  },
  {
    ...base,id:"MFE1-12EXPL-LOGEQ",themeId:"12-expl",subtopicId:"12-expl-equacoes",
    microcompetencyId:"mc-12-expl-equacoes",focus:"Equações logarítmicas",difficulty:4,
    q:"Resolve, em ℝ, a equação ln(x+3)+ln(x−1)=ln(5). Indica a condição de existência, a equação polinomial obtida e o conjunto-solução.",
    response:{type:"stepwise",steps:[
      step("domain","1. Condição de existência","expression",4,{accepted:["x>1","x-1>0∧x+3>0","x+3>0∧x-1>0","CE:x>1","x∈]1,+∞[","x∈]1,∞[","D=]1,+∞["],expected:"x>1",placeholder:"Ex.: x>…"}),
      step("polynomial","2. Equação polinomial equivalente","expression",5,{accepted:["(x+3)(x-1)=5","x^2+2x-3=5","x^2+2x-8=0","x²+2x-8=0","x²+2x-3=5"],expected:"(x+3)(x−1)=5 ⇔ x²+2x−8=0",placeholder:"Ex.: x²+…=0"}),
      step("solution","3. Conjunto-solução","expression",6,{accepted:["S={2}","x=2","S={2}poisx>1"],expected:"S={2}",placeholder:"Ex.: S={…}"})
    ]},
    points:15,
    sol:"A condição de existência é x+3>0 ∧ x−1>0, ou seja, x>1. Como ln a+ln b=ln(ab), vem (x+3)(x−1)=5, isto é, x²+2x−8=0, cujas soluções são 2 e −4. Apenas 2 verifica x>1, logo S={2}.",
    hyp:"Pode esquecer a condição de existência e aceitar x=−4."
  },
  {
    ...base,id:"MFE1-12FCD-MAXIMO",themeId:"12-fcd",subtopicId:"12-fcd-aplicacoes",
    microcompetencyId:"mc-12-fcd-aplicacoes",focus:"Estudo de funções e extremos",difficulty:4,
    q:"Considera a função f, de domínio ℝ, definida por f(x)=x·e^(−x). Determina f′(x), o zero de f′ e o valor máximo de f.",
    response:{type:"stepwise",steps:[
      step("derivative","1. Expressão de f′(x)","expression",6,{accepted:["f'(x)=(1-x)e^(-x)","f'(x)=e^(-x)(1-x)","f'(x)=e^(-x)-xe^(-x)","f'(x)=e^-x-xe^-x","f'(x)=(1-x)e^-x","f'(x)=e^-x(1-x)","(1-x)e^(-x)","e^(-x)-xe^(-x)","e^(-x)(1-x)"],expected:"f′(x)=(1−x)e^(−x)",placeholder:"Ex.: f'(x)=…"}),
      step("critical","2. Zero de f′","numeric",4,{value:1,tolerance:0,expected:"x=1",placeholder:"Ex.: x=…"}),
      step("maximum","3. Valor máximo de f","expression",5,{accepted:["f(1)=1/e","f(1)=e^(-1)","f(1)=e^-1","máximo=1/e","1/e","e^(-1)"],expected:"f(1)=1/e",placeholder:"Ex.: f(…)=…"})
    ]},
    points:15,
    sol:"f′(x)=e^(−x)−x·e^(−x)=(1−x)e^(−x). Como e^(−x)>0, f′(x)=0 ⇔ x=1; f′ é positiva antes de 1 e negativa depois, logo f tem máximo em x=1, igual a f(1)=1·e^(−1)=1/e.",
    hyp:"Pode derivar e^(−x) como e^(−x) (esquecendo o sinal) ou não aplicar a regra do produto."
  },
  {
    ...base,id:"MFE1-12FCONT-ASSINTOTAS",themeId:"12-fcont",subtopicId:"12-fcont-estudo-global",
    microcompetencyId:"mc-12-fcont-assintotas",focus:"Assíntotas",difficulty:4,
    q:"Considera a função g, de domínio ℝ\\{1}, definida por g(x)=(2x²+1)/(x−1). Determina a assíntota vertical do gráfico de g e, calculando m=lim g(x)/x e b=lim (g(x)−mx) quando x→+∞, a equação da assíntota oblíqua.",
    response:{type:"stepwise",steps:[
      step("vertical","1. Assíntota vertical","expression",4,{accepted:["x=1"],expected:"x=1",placeholder:"Ex.: x=…"}),
      step("slope","2. Declive m","numeric",4,{value:2,tolerance:0,expected:"m=2",placeholder:"Ex.: m=…"}),
      step("intercept","3. Ordenada na origem b","numeric",3,{value:2,tolerance:0,expected:"b=2",placeholder:"Ex.: b=…"}),
      step("oblique","4. Equação da assíntota oblíqua","expression",4,{accepted:["y=2x+2","y=2(x+1)"],expected:"y=2x+2",placeholder:"Ex.: y=…"})
    ]},
    points:15,
    sol:"Como lim g(x) quando x→1 é infinito (o numerador tende para 3 e o denominador para 0), x=1 é assíntota vertical. m=lim (2x²+1)/(x²−x)=2 e b=lim (g(x)−2x)=lim (2x+1)/(x−1)=2. A assíntota oblíqua é y=2x+2.",
    hyp:"Pode confundir a assíntota oblíqua com uma horizontal ou errar a subtração g(x)−2x."
  },
  {
    ...base,id:"MFE1-12CPLX-QUOCIENTE",themeId:"12-cplx",subtopicId:"12-cplx-operacoes-algebricas",
    microcompetencyId:"mc-12-cplx-forma-algebrica",focus:"Operações na forma algébrica",difficulty:3,
    q:"Considera o número complexo z=(1+3i)/(1−i). Escreve z na forma algébrica e determina o seu módulo. Apresenta o produto no numerador depois de multiplicares pelo conjugado do denominador.",
    response:{type:"stepwise",steps:[
      step("numerator","1. Numerador após multiplicar pelo conjugado","expression",4,{accepted:["(1+3i)(1+i)=-2+4i","-2+4i","1+i+3i+3i^2","1+4i-3","1+4i+3i^2"],expected:"(1+3i)(1+i)=−2+4i",placeholder:"Ex.: (…)(…)=…"}),
      step("algebraic","2. Forma algébrica de z","expression",6,{accepted:["z=-1+2i","-1+2i","z=(-2+4i)/2=-1+2i"],expected:"z=−1+2i",placeholder:"Ex.: z=…"}),
      step("modulus","3. Módulo de z","expression",5,{accepted:["|z|=√5","|z|=sqrt(5)","|z|=raiz(5)","√5","sqrt(5)","|z|=√(1+4)=√5","|z|=√((-1)^2+2^2)=√5"],expected:"|z|=√5",placeholder:"Ex.: |z|=…"})
    ]},
    points:15,
    sol:"z=(1+3i)(1+i)/((1−i)(1+i))=(1+i+3i+3i²)/2=(−2+4i)/2=−1+2i. Logo |z|=√((−1)²+2²)=√5.",
    hyp:"Pode esquecer que i²=−1 ou dividir apenas a parte real por 2."
  },
  {
    ...base,id:"MFE1-11PE-ANGULO",themeId:"11-pe",subtopicId:"11-pe-angulo-norma",
    microcompetencyId:"mc-11-pe-produto-escalar",focus:"Produto escalar, norma e ângulo",difficulty:3,
    q:"Num referencial o.n. do espaço, considera os vetores u=(1, 2, 2) e v=(2, −1, 2). Determina u·v, as normas de u e de v e a amplitude do ângulo dos dois vetores, em graus, arredondada às décimas.",
    response:{type:"stepwise",steps:[
      step("dot","1. Produto escalar u·v","numeric",4,{value:4,tolerance:0,prefixes:["u.v","u*v","u·v"],expected:"u·v=4",placeholder:"Ex.: u·v=…"}),
      step("norms","2. Norma de u (igual à de v)","numeric",3,{value:3,tolerance:0,prefixes:["||u||","|u|","‖u‖","||v||","|v|","‖v‖"],expected:"‖u‖=3",placeholder:"Ex.: ‖u‖=…"}),
      step("cosine","3. Cosseno do ângulo","fraction",4,{numerator:4,denominator:9,prefixes:["cosθ","cos(θ)","cos(u,v)","cosα","cos(α)"],expected:"cosθ=4/9",placeholder:"Ex.: cosθ=…"}),
      step("angle","4. Amplitude do ângulo (graus, às décimas)","numeric",4,{value:63.6,tolerance:0.05,prefixes:["α","θ","ângulo"],expected:"θ=63,6",placeholder:"Ex.: θ=…"})
    ]},
    points:15,
    sol:"u·v=1×2+2×(−1)+2×2=4; ‖u‖=√(1+4+4)=3 e ‖v‖=√(4+1+4)=3. Assim, cosθ=4/(3×3)=4/9 e θ=arccos(4/9)≈63,6°.",
    hyp:"Pode esquecer o sinal negativo da segunda coordenada de v ou usar a calculadora em radianos."
  },
  {
    ...base,id:"MFE1-11SUC-PG",themeId:"11-suc",subtopicId:"11-suc-somas",
    microcompetencyId:"mc-11-suc-progressoes",focus:"Progressões geométricas",difficulty:3,
    q:"Numa progressão geométrica (uₙ), de termos positivos, u₂=6 e u₅=162. Determina a razão r, o primeiro termo e a soma dos seis primeiros termos.",
    response:{type:"stepwise",steps:[
      step("ratioCube","1. Equação que relaciona u₅ e u₂","expression",4,{accepted:["r^3=27","r^3=162/6","6r^3=162","u5=u2*r^3","162=6r^3","r³=27"],expected:"r³=162/6=27",placeholder:"Ex.: …=…"}),
      step("ratio","2. Razão","numeric",3,{value:3,tolerance:0,expected:"r=3",placeholder:"Ex.: r=…"}),
      step("first","3. Primeiro termo","numeric",3,{value:2,tolerance:0,prefixes:["u₁","u_1"],expected:"u1=2",placeholder:"Ex.: u1=…"}),
      step("sum","4. Soma dos seis primeiros termos","numeric",5,{value:728,tolerance:0,prefixes:["S₆","S_6","soma"],expected:"S6=728",placeholder:"Ex.: S6=…"})
    ]},
    points:15,
    sol:"u₅=u₂·r³, logo 6r³=162 e r³=27, pelo que r=3. Então u₁=u₂/r=2 e S₆=u₁(1−r⁶)/(1−r)=2(1−729)/(1−3)=728.",
    hyp:"Pode usar r² em vez de r³ (há três passos de u₂ a u₅) ou trocar a fórmula da soma."
  },
  {
    ...base,id:"MFE1-12INT-AREA",themeId:"12-int",subtopicId:"12-int-tfc-barrow",
    microcompetencyId:"mc-12-int-tfc-barrow",focus:"Áreas com integrais",difficulty:4,
    q:"Determina a área da região do plano limitada pelos gráficos de y=x² e y=2x. Indica as abcissas dos pontos de interseção, uma primitiva de 2x−x² e o valor exato da área.",
    response:{type:"stepwise",steps:[
      step("intersections","1. Abcissas dos pontos de interseção","expression",4,{accepted:["x=0∨x=2","x=0oux=2","x=0,x=2","x=0ex=2","x(x-2)=0","x^2-2x=0","x=2∨x=0","S={0,2}"],expected:"x²=2x ⇔ x=0 ∨ x=2",placeholder:"Ex.: x=… ∨ x=…"}),
      step("primitive","2. Primitiva de 2x−x²","expression",5,{accepted:["F(x)=x^2-x^3/3","x^2-x^3/3","F(x)=x^2-(x^3)/3","F(x)=x^2-(1/3)x^3","[x^2-x^3/3]_0^2"],expected:"F(x)=x²−x³/3",placeholder:"Ex.: F(x)=…"}),
      step("area","3. Valor exato da área","fraction",6,{numerator:4,denominator:3,prefixes:["A","Área","area"],expected:"A=4/3",placeholder:"Ex.: A=…"})
    ]},
    points:15,
    sol:"x²=2x ⇔ x(x−2)=0 ⇔ x=0 ∨ x=2. Entre 0 e 2, 2x≥x², logo A=∫₀²(2x−x²)dx=[x²−x³/3]₀²=4−8/3=4/3.",
    hyp:"Pode integrar x²−2x (obtendo um valor negativo) ou errar os limites de integração."
  },
  {
    ...base,id:"MFE1-11TRIG-EQUACAO",themeId:"11-trig",subtopicId:"11-trig-equacoes",
    microcompetencyId:"mc-11-trig-equacoes-trigonometricas",focus:"Equações trigonométricas",difficulty:3,
    q:"Resolve a equação 2sen(x)+1=0 no intervalo [0, 2π]. Indica o valor de sen(x) e as soluções no intervalo.",
    response:{type:"stepwise",steps:[
      step("sine","1. Valor de sen(x)","fraction",4,{numerator:-1,denominator:2,prefixes:["sen(x)","senx","sin(x)","sinx"],expected:"sen(x)=−1/2",placeholder:"Ex.: sen(x)=…"}),
      step("solutions","2. Soluções em [0, 2π]","expression",6,{accepted:["x=7π/6∨x=11π/6","x=7π/6oux=11π/6","S={7π/6,11π/6}","x=7pi/6∨x=11pi/6","x=7pi/6oux=11pi/6","S={7pi/6,11pi/6}","x=7π/6,x=11π/6","x=7π/6ex=11π/6"],expected:"x=7π/6 ∨ x=11π/6",placeholder:"Ex.: x=… ∨ x=…"})
    ]},
    points:10,
    sol:"2sen(x)+1=0 ⇔ sen(x)=−1/2. O seno é negativo no 3.º e 4.º quadrantes: x=π+π/6=7π/6 e x=2π−π/6=11π/6.",
    hyp:"Pode procurar soluções nos quadrantes onde o seno é positivo."
  },
  {
    ...base,id:"MFE1-10EST-MEDIA",themeId:"10-est",subtopicId:"10-est-localizacao",
    microcompetencyId:"mc-10-est-medidas-estatisticas",focus:"Medidas de localização",difficulty:3,
    q:"A média de cinco valores é 8. Quatro desses valores são 6, 7, 9 e 10. Determina a soma dos cinco valores e o quinto valor.",
    response:{type:"stepwise",steps:[
      step("total","1. Soma dos cinco valores","numeric",4,{value:40,tolerance:0,prefixes:["soma","S","5×8","5*8"],expected:"5×8=40",placeholder:"Ex.: soma=…"}),
      step("missing","2. Quinto valor","numeric",6,{value:8,tolerance:0,prefixes:["x","a","quintovalor"],expected:"x=40−32=8",placeholder:"Ex.: x=…"})
    ]},
    points:10,
    sol:"Se a média dos cinco valores é 8, a soma é 5×8=40. Os quatro valores conhecidos somam 32, logo o quinto é 40−32=8.",
    hyp:"Pode dividir por 4 em vez de 5 ou esquecer um dos valores conhecidos."
  },
  {
    ...base,id:"MFE1-12FCD-TANGENTE",themeId:"12-fcd",subtopicId:"12-fcd-log-trig-potencias",
    microcompetencyId:"mc-12-fcd-aplicacoes",focus:"Reta tangente",difficulty:3,
    q:"Considera a função h, de domínio ℝ⁺, definida por h(x)=ln(x)+x. Determina h′(1) e a equação reduzida da reta tangente ao gráfico de h no ponto de abcissa 1.",
    response:{type:"stepwise",steps:[
      step("slope","1. Declive h′(1)","numeric",4,{value:2,tolerance:0,prefixes:["m"],expected:"h′(1)=2",placeholder:"Ex.: h'(1)=…"}),
      step("tangent","2. Equação reduzida da reta tangente","expression",6,{accepted:["y=2x-1"],expected:"y=2x−1",placeholder:"Ex.: y=…"})
    ]},
    points:10,
    sol:"h′(x)=1/x+1, logo h′(1)=2. Como h(1)=ln 1+1=1, a reta passa em (1,1): y−1=2(x−1), ou seja, y=2x−1.",
    hyp:"Pode usar h(1)=0 (esquecendo a parcela x) ou derivar ln(x) incorretamente."
  },
  {
    ...base,id:"MFE1-12IE-PROPORCAO",themeId:"12-ie",subtopicId:"12-ie-intervalos-confianca",optionalTheme:"inferencia",
    microcompetencyId:"mc-12-ie-estimativas",focus:"Intervalo de confiança para uma proporção",difficulty:3,
    q:"Numa sondagem a 600 estudantes do secundário, escolhidos aleatoriamente, 150 disseram ir para a escola de transportes públicos. Pretende-se um intervalo de 95% de confiança para a proporção p de estudantes que vão de transportes públicos. Usando z=1,96, determina a proporção amostral p̂, o valor de √(p̂(1−p̂)/n), a margem de erro e os extremos do intervalo. Nos cálculos intermédios conserva quatro casas decimais; apresenta os extremos arredondados às milésimas.",
    response:{type:"stepwise",steps:[
      step("proportion","1. Proporção amostral p̂","numeric",3,{value:0.25,tolerance:0,prefixes:["p","150/600"],expected:"p̂=0,25",placeholder:"Ex.: p̂=…"}),
      step("standardError","2. Valor de √(p̂(1−p̂)/n)","numeric",3,{value:0.0177,tolerance:0.0005,prefixes:["√(p̂(1−p̂)/n)","√(p̂(1-p̂)/n)","√(0,25×0,75/600)","√(0,25*0,75/600)","√(0.25*0.75/600)","ep"],expected:"EP=0,0177",placeholder:"Ex.: EP=…"}),
      step("margin","3. Margem de erro","numeric",3,{value:0.0347,tolerance:0.001,prefixes:["1,96×0,0177","1,96*0,0177","1.96*0.0177","me","margem"],expected:"ME=0,0347",placeholder:"Ex.: ME=…"}),
      step("lower","4. Extremo inferior do intervalo","numeric",3,{value:0.215,tolerance:0.001,prefixes:["a","p̂-ME","p̂−ME","0,25-0,0347","0,25−0,0347","0.25-0.0347"],expected:"a=0,215",placeholder:"Ex.: a=…"}),
      step("upper","5. Extremo superior do intervalo","numeric",3,{value:0.285,tolerance:0.001,prefixes:["b","p̂+ME","0,25+0,0347","0.25+0.0347"],expected:"b=0,285",placeholder:"Ex.: b=…"})
    ]},
    points:15,
    sol:"p̂=150/600=0,25. √(p̂(1−p̂)/n)=√(0,25×0,75/600)=√0,0003125≈0,0177. A margem de erro é 1,96×0,0177≈0,0347. Os extremos são 0,25−0,0347=0,2153≈0,215 e 0,25+0,0347=0,2847≈0,285, ou seja, o intervalo de 95% de confiança para p é [0,215; 0,285].",
    hyp:"Pode dividir por n sem tirar a raiz quadrada, usar 150 em vez de p̂ ou somar a margem de erro só de um dos lados."
  },
  {
    ...base,id:"MFE1-12MAT-TRANSFORMACOES",themeId:"12-mat",subtopicId:"12-mat-transformacoes",optionalTheme:"matrizes",
    microcompetencyId:"mc-12-mat-aplicacoes",focus:"Transformações geométricas com matrizes",difficulty:4,
    q:"Num programa de animação, cada ponto (x, y) é representado pela matriz coluna de elementos x e y. A matriz R, de 1.ª linha (0, −1) e 2.ª linha (1, 0), roda os pontos 90° em torno da origem, no sentido positivo. A matriz C, de 1.ª linha (1, 2) e 2.ª linha (0, 1), aplica um cisalhamento. Considera o ponto P(3, 1). Determina as coordenadas da imagem de P pela rotação (R×P), as coordenadas da imagem de P pela rotação seguida do cisalhamento (C×(R×P)) e o elemento da linha 1, coluna 1 de cada um dos produtos R×C e C×R.",
    response:{type:"stepwise",steps:[
      step("rotation","1. Imagem de P pela rotação","expression",4,{accepted:mathPointForms(-1,3,["P'","R×P","RP"]),expected:"R×P=(−1, 3)",placeholder:"Ex.: (…, …)"}),
      step("composition","2. Imagem de P pela rotação seguida do cisalhamento","expression",5,{accepted:mathPointForms(5,3,["P''","C×(R×P)","CRP"]),expected:"C×(R×P)=(5, 3)",placeholder:"Ex.: (…, …)"}),
      step("productRC","3. Elemento da linha 1, coluna 1 de R×C","numeric",3,{value:0,tolerance:0,prefixes:["(R×C)11","(RC)11","a11"],expected:"(R×C)₁₁=0",placeholder:"Ex.: (R×C)₁₁=…"}),
      step("productCR","4. Elemento da linha 1, coluna 1 de C×R","numeric",3,{value:2,tolerance:0,prefixes:["(C×R)11","(CR)11","b11"],expected:"(C×R)₁₁=2",placeholder:"Ex.: (C×R)₁₁=…"})
    ]},
    points:15,
    sol:"R×P: 0×3+(−1)×1=−1 e 1×3+0×1=3, logo a imagem é (−1, 3). C×(−1, 3): 1×(−1)+2×3=5 e 0×(−1)+1×3=3, logo a imagem final é (5, 3). O elemento da linha 1, coluna 1 de R×C é 0×1+(−1)×0=0 e o de C×R é 1×0+2×1=2. Como 0≠2, R×C≠C×R: a multiplicação de matrizes não é comutativa, e a ordem das transformações muda o resultado.",
    hyp:"Pode multiplicar linha por linha em vez de linha por coluna, ou aplicar o cisalhamento antes da rotação."
  }
];

// Monta um modelo: [id, pontos] de itens próprios (por etapas) ou do banco
// (escolha múltipla, contexto «exam», nível 4). A estrutura é a mesma em todos os modelos.
// optionalTheme: [id, tema] dos três itens alternativos do tema opcional, que valem
// optionalThemePoints e entram como o último item obrigatório.
export function buildMathFullExamBlueprint({id,label,constructed,mandatory,optional,optionalTheme,optionalThemePoints=15}){
  const constructedById=Object.fromEntries(constructed.map(item=>[item.id,item]));
  const examItem=itemId=>{
    const item=constructedById[itemId]||questionById(itemId);
    if(!item)throw new Error("Math full exam references missing item: "+itemId);
    return item;
  };
  const rows=(source,section)=>source.map(([itemId,examPoints],index)=>({...examItem(itemId),examPoints,examSection:section,examOrder:index+1}));
  const themes=optionalTheme.map(([,theme])=>theme);
  if(JSON.stringify(themes)!==JSON.stringify(MATH_OPTIONAL_THEME_IDS))throw new Error("Math full exam needs one optional-theme item per theme: "+id);
  return {
    id,
    label,
    status:"editorial-prototype",
    officialStructureReference:"Prova 635 · Informação-Prova de 2027",
    durationMinutes:150,
    toleranceMinutes:30,
    totalPoints:200,
    mandatoryItems:rows(mandatory,"mandatory"),
    optionalThemeItems:optionalTheme.map(([itemId,theme])=>({...examItem(itemId),examPoints:optionalThemePoints,examSection:"mandatory",examOrder:mandatory.length+1,optionalThemeGroup:true,optionalTheme:theme})),
    optionalItems:rows(optional,"optional"),
    optionalCounted:4,
    scoringNote:"Contam os 12 itens obrigatórios e, dos 6 itens opcionais, os 4 com melhor pontuação. No item do tema opcional respondes só a um de três: o do tema que estudaste.",
    originality:"Conteúdo original APProva+; estrutura geral inspirada na prova 635, sem reprodução de itens oficiais."
  };
}

// [id, pontos]. Os itens de escolha múltipla vêm do banco (contexto «exam», nível 4).
// O 12.º item obrigatório é o grupo do tema opcional (15 pontos): só conta o item do
// tema escolhido. Os itens opcionais são todos de temas comuns.
const mandatory=[
  ["VN10FUN-DIZ-037",10],["MFE1-11PE-ANGULO",15],["EX-VN11TRIG-AR-040",10],["MFE1-11SUC-PG",15],
  ["MFE1-12PROB-COMISSAO",15],["EX-VN12FCONT-LC-047",10],["MFE1-12CPLX-QUOCIENTE",15],["MFE1-12EXPL-LOGEQ",15],
  ["EX-VN12FCONT-EG-039",10],["MFE1-12FCONT-ASSINTOTAS",15],["MFE1-12FCD-MAXIMO",15]
];
const optionalTheme=[["MFE1-12IE-PROPORCAO","inferencia"],["MFE1-12INT-AREA","integrais"],["MFE1-12MAT-TRANSFORMACOES","matrizes"]];
const optional=[
  ["VN10GA-VET-038",10],["MFE1-10EST-MEDIA",10],["EX-VN11CD-DP-042",10],
  ["MFE1-11TRIG-EQUACAO",10],["EX-VN12PROB-PC-047",10],["MFE1-12FCD-TANGENTE",10]
];

export const MATH_FULL_EXAM_ID="mat-635-sim-1";
export const MATH_FULL_EXAM_BLUEPRINT=buildMathFullExamBlueprint({
  id:MATH_FULL_EXAM_ID,
  label:"Exame Completo · Modelo 1",
  constructed:MATH_FULL_EXAM_CONSTRUCTED,
  mandatory,
  optionalTheme,
  optional
});

// Pontos de um item na escala do exame: escolha múltipla tudo ou nada;
// construção proporcional aos pontos confirmados por etapas.
export function mathFullExamItemPoints(item,grade){
  if(!grade||grade.status==="unanswered")return 0;
  const max=Number(grade.maxPoints)||Number(item.points)||1;
  return Math.round((Number(grade.points)||0)/max*item.examPoints*10)/10;
}

export function mathFullExamScore(rowsWithPoints,optionalCounted=4){
  const mandatoryRows=rowsWithPoints.filter(row=>row.item.examSection==="mandatory");
  const optionalRows=rowsWithPoints.filter(row=>row.item.examSection==="optional");
  const mandatoryScore=mandatoryRows.reduce((sum,row)=>sum+row.points,0);
  const counted=[...optionalRows].sort((a,b)=>b.points-a.points).slice(0,optionalCounted);
  const optionalScore=counted.reduce((sum,row)=>sum+row.points,0);
  const total=Math.round(Math.min(200,mandatoryScore+optionalScore)*10)/10;
  return {mandatoryScore:Math.round(mandatoryScore*10)/10,optionalScore:Math.round(optionalScore*10)/10,total,countedOptionalIds:counted.map(row=>row.item.id)};
}
