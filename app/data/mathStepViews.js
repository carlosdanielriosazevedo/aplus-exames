// Que etapas de Matemática A se veem dentro de outras: «m=(4−2)/(5−1)=2/4=1/2» mostra Δy, Δx e o
// declive; «[x²/2]₀¹» mostra a primitiva; «S={π/6; 5π/6}» mostra as duas soluções.
//
// Serve quando o aluno faz várias etapas numa linha, como no papel. No exame nacional, um passo que se
// vê sem dúvida nenhuma noutra parte da resolução conta por inteiro (situação 5 dos critérios gerais da
// prova 635). Cada etapa pode ter:
// - `reads`: onde se leem outras etapas nas contas desta. Conta o que lá está, certo ou errado;
// - `states`: etapas cujo valor está escrito na resposta desta, se ela estiver certa. Se o valor vem de
//   outra etapa, essa também tem de estar feita;
// - `reveals`: etapas que não se podem ter saltado, se esta estiver certa (e também as de `after`). Com
//   `revealsWhen`, só se isso estiver escrito;
// - `gathers`: o que esta etapa junta, na resolução numa só caixa. Se os valores já lá estão, não falta nada («x=π/6» e «x=5π/6» são as
//   soluções). Com `when`, é preciso que isso esteja escrito. O que o enunciado pede à parte («apresenta G como
//   um par ordenado») e ficou por escrever é a passagem final: −1 (situação 10), e `lacks` diz o que falta;
// - `also`: mais etapas que não se podem ter saltado, com outra condição ({steps, when});
// - `built`: uma etapa que se vê quando as outras que a compõem mostram as contas;
// - `instead`: outro processo, também certo, que dispensa essas etapas.
// O que o enunciado pede para escrever («Escreve a função custo», «Indica a condição de existência»)
// fica de fora: aí a etapa tem de lá estar. Ver app/lib/stepsInView.js.
import {brackets,calculation,chainRule,complexParts,endsOf,extremum,generalSolutions,lastNumber,limitMembers,pairOf,polar,powerOf,quotient,template,vectorIn} from "../lib/stepReaders.js";

const hypotenuse=template("√({dx}^2+{dy}^2)","√({dx^2}+{dy^2})");
// «d²=4²+3²=25»: também sem a raiz.
const squares=template("{dx}^2+{dy}^2");
// «F(2)=10» e «F(0)=0», cada um por si: é a fórmula de Barrow.
const bothEnds=(end,value)=>new RegExp(`F\\s*\\(\\s*${end}\\s*\\)\\s*=\\s*(?:[^\\n;]*=\\s*)?${value}(?![\\d.,]*\\d)[^]*F\\s*\\(\\s*0\\s*\\)\\s*=\\s*(?:[^\\n;]*=\\s*)?0(?![\\d.,]*\\d)`,"u");
// «3, 5, 7, …, 21», ou «u₂=5, u₃=7, …, u₁₀=21»: os termos todos, um a um.
const TEN_TERMS={test:text=>/5\D{1,4}7\D{1,4}9\D{1,4}11\D{1,4}13\D{1,4}15\D{1,4}17\D{1,4}19\D{1,4}21(?!\d)/u.test(text.replace(/u\s*[_(]*(?:\d+|[₀-₉]+)\)?\s*=\s*/gu,""))};
// A derivada pela definição: «lim (s(2+h)−s(2))/h».
const BY_DEFINITION=/lim[^]*(?:\/\s*h(?!\p{L})|\(\s*2\s*\+\s*h\s*\)|\/\s*\(?\s*[xt]\s*[-−]\s*2)|\/\s*h(?!\p{L})[^]*(?<!\p{L})h\s*(?:→|->|(?:a\s+)?tend|(?:se\s+)?aproxima)|\/\s*\(?\s*([xt])\s*[-−]\s*2\s*\)?[^]*(?<!\p{L})\1\s*(?:→|->|(?:a\s+)?tend|(?:se\s+)?aproxima)/u;
// «3x=12», «x=12/3» e «3×4−12=0» vêm todas de 3x−12=0.
const ZERO_OF_F=/(?:3\s*[×*·]?\s*\(\s*x\s*[-−]\s*4\s*\)|^\s*x\s*[-−]\s*4)\s*=\s*0|3\s*x\s*=\s*12|12\s*[/:÷]\s*3|3\s*[×*·.]\s*4\s*(?:=\s*12|[-−]\s*12\s*=\s*0)|f\s*\(\s*4\s*\)\s*=\s*(?:[^=\n]*=\s*)*0(?![\d.,]*\d)/u;

export const MATH_STEP_VIEWS={
  // ---------- Banco: missões, treino e mini-exames ----------
  "CRV2-10FUN-STEPS-1":{value:{reveals:["equation"],revealsWhen:ZERO_OF_F},conclusion:{states:["value"],reveals:["equation"],revealsWhen:ZERO_OF_F,gathers:{from:["value"]}}},
  "CRV2-10GA-STEPS-1":{slope:{reads:[quotient("deltaY","deltaX")]}},
  "CRV2-11CD-STEPS-1":{value:{reads:[calculation("substitution")],reveals:["substitution"],after:["derivative"],instead:{when:BY_DEFINITION,steps:["derivative","substitution"],anywhere:true}},substitution:{reveals:["derivative"]}},
  // Escrever as dez comissões também é um processo válido.
  "CRV2-11CONT-STEPS-1":{value:{reads:[calculation("expression")],instead:{when:/(?<!\p{L})(?:\p{Lu}\s*[-e+]?\s*\p{Lu}\s*[,;]?\s*(?:e\s+)?){10}(?!\p{L})/u,steps:["model","expression"],anywhere:true}}},
  "CRV2-12FCONT-STEPS-1":{conclusion:{reads:[limitMembers("factorization","simplification")]},simplification:{reads:[limitMembers("factorization","simplification")],reveals:["factorization"],revealsWhen:/x\s*(?:²|\^2)\s*[-−]\s*9\s*\)?\s*\/\s*\(?\s*x\s*[-−]\s*3/u}},
  "CRV2-12INT-STEPS-1":{barrow:{reads:[brackets("primitive")]},value:{reveals:["barrow"],after:["primitive"],revealsWhen:bothEnds(1,"(?:1\\s*\\/\\s*2|0[.,]5)"),reads:[calculation("barrow"),brackets("primitive",{limits:"01",barrow:"[x²/2]₀¹"})]}},
  "CRV2-10FIN-STEPS-1":{capital:{reads:[template("1000+{interest}","{interest}+1000")]},conclusion:{states:["capital"],gathers:{from:["capital"],when:/\d\s*(?:€|eur)/iu,lacks:"escrever a unidade (€) no montante"}}},
  "CRV2-10EST-STEPS-1":{mean:{reads:[quotient("sum","count")]}},
  "CRV2-11TRIG-STEPS-1":{set:{reads:[generalSolutions("reference","second")],states:["reference","second"],gathers:{from:["reference","second"]}}},
  "CRV2-11PE-STEPS-1":{value:{reads:[calculation("expression")]}},
  // Escrever os dez termos também é um processo válido.
  "CRV2-11SUC-STEPS-1":{value:{reads:[calculation("substitution")],reveals:["substitution"],after:["formula"],instead:{when:TEN_TERMS,steps:["formula","substitution"],anywhere:true}},substitution:{reveals:["formula"]}},
  "CRV2-12CPLX-STEPS-1":{result:{reads:[complexParts("real","imaginary")],states:["real","imaginary"],gathers:{from:["real","imaginary"],lacks:"escrever o número complexo na forma a+bi"}}},
  // 3 em 5 bolas: a própria fração diz quantos são os casos.
  "CRV2-12PROB-STEPS-1":{probability:{reads:[quotient("favourable","possible",{final:true})]}},
  "CRV2-12EXPL-STEPS-1":{equation:{reads:[powerOf("rewrite",2,8)]},value:{reveals:["equation"],after:["rewrite"],instead:{when:/log/,steps:["rewrite","equation"]}}},
  "CRV2-10FUN-EXT-STEPS-1":{conclusion:{reads:[extremum("minimum","abscissa")],states:["abscissa","minimum"],gathers:{from:["abscissa","minimum"],when:/m[íi]n/iu}}},
  "CRV2-10GA-VET-STEPS-1":{vector:{reads:[pairOf("dx","dy")],states:["dx","dy"],gathers:{from:["dx","dy"],lacks:"escrever o vetor, com as duas coordenadas"}},length:{reads:[hypotenuse,squares]}},
  // Também se estuda pela forma de vértice: «f(x)=(x−2)²−4».
  "CRV2-11CD-MON-STEPS-1":{variation:{states:["critical"]},extreme:{states:["critical"],instead:{when:/\(\s*x\s*[-−]\s*2\s*\)\s*(?:²|\^2)\s*[-−]\s*4(?!\d)|(?:v[ée]rtice|V)[^\n\d]*\(\s*2\s*[,;]\s*[-−]\s*4\s*\)/iu,steps:["derivative","critical"],anywhere:true}}},
  "CRV2-12FCD-CHAIN-STEPS-1":{result:{reads:[chainRule("inner","outer","innerDerivative")],reveals:["outer"],revealsWhen:/3\s*[×*·.]?\s*u\s*(?:²|\^2)/u}},
  "CRV2-12RAE-STEPS-1":{
    comparison:{states:["lower","upper"],gathers:{from:["lower","upper"],when:/<\s*2(?![\d,.])[^]*>\s*2(?![\d,.])|>\s*2(?![\d,.])[^]*<\s*2(?![\d,.])|(?<![\d,.√])2\s+(?:est[áa]|fica)\s+(?:entre|no\s+meio)/u}},
    conclusion:{reveals:["comparison"],after:["lower","upper"],revealsWhen:/^(?![^]*<\s*\d(?:[.,]\d+)?\s*<\s*\d)[^]*(?:√\s*\(?2\)?\s*\)?\s*(?:²|\^2)\s*=\s*2(?![\d.,]*\d)|crescente)/iu,gathers:{from:["comparison"],lacks:"concluir que 1,41<√2<1,42"}}
  },
  "CRV2-12INT-AREA-STEPS-1":{barrow:{reads:[brackets("primitive",{limits:"02",integral:"∫₀² x dx"})]},area:{reveals:["barrow"],after:["primitive"],revealsWhen:bothEnds(2,2),reads:[calculation("barrow"),brackets("primitive",{limits:"02",integral:"∫₀² x dx"})]}},
  "CRV2-12CPLX-MOD-STEPS-1":{sum:{reads:[calculation("squares")]},root:{reads:[template("√{sum}")]},modulus:{reads:[template("√{sum}")],reveals:["root"]}},
  "CRV2-10GS-BAR-STEPS-1":{point:{reads:[pairOf("xg","yg")],states:["xg","yg"],gathers:{from:["xg","yg"],lacks:"apresentar G como um par ordenado"},built:{formula:["xg","yg"]}}},
  "CRV2-12IE-IC-STEPS-1":{interval:{reads:[pairOf("lower","upper")],states:["lower","upper"],gathers:{from:["lower","upper"],lacks:"escrever o intervalo"}},interpretation:{states:["lower","upper"]}},
  "CRV2-12MAT-PROD-STEPS-1":{product:{states:["row1","row2"]}},
  "CRV2-10FUN-AFIM-STEPS-1":{value:{reads:[calculation("substitution")],reveals:["substitution"],after:["model"]}},
  "CRV2-10GA-DIST-STEPS-1":{formula:{reads:[hypotenuse,squares]},distance:{reads:[calculation("formula"),hypotenuse,squares],reveals:["formula"],revealsWhen:/(?:4\s*(?:²|\^2)\s*\+\s*3\s*(?:²|\^2)|16\s*\+\s*9)\s*(?:=|$)/mu}},
  "CRV2-11CD-TV-STEPS-1":{velocity:{reads:[calculation("substitution")],reveals:["substitution"],after:["derivative"],instead:{when:BY_DEFINITION,steps:["derivative","substitution"],anywhere:true}},substitution:{reveals:["derivative"]}},
  "CRV2-12EXPL-MOD-STEPS-1":{rounded:{reads:[lastNumber("raw"),calculation("substitution")],reveals:["raw"],after:["substitution"],also:[{steps:["substitution"],when:/1[.,]07\s*(?:⁵|\^\(?5\)?)\s*[=≈]\s*1[.,]40\d*[^]*(?:1000\s*[×x*·.]|[×x*·.]\s*1000)/u}]},raw:{reads:[calculation("substitution")]}},
  "CRV2-10FUN-MOD-STEPS-1":{branches:{reveals:["equation"]},zeros:{reveals:["branches"],after:["equation"]}},
  "CRV2-11CD-TAN-STEPS-1":{slope:{reveals:["derivative"],revealsWhen:/2\s*[×x*·.]\s*\(?1\)?(?![\d.,]*\d)/u},line:{states:["slope"],instead:{when:/f\s*['′]\s*\(\s*1\s*\)\s*[×*·]?\s*\(\s*x\s*[-−]\s*1\s*\)[^=\n]*=\s*2\s*[×*·]?\s*\(/u,steps:["slope"],anywhere:true},reveals:["point"],revealsWhen:/y\s*[-−]\s*1\s*=\s*(?:[^\n]*\(\s*x\s*[-−]\s*1\s*\)|2\s*x\s*[-−]\s*2(?!\d))|=\s*2\s*[×*·]?\s*\(\s*x\s*[-−]\s*1\s*\)\s*\+\s*1/u}},
  // «(2x+1)/(x−3)=2+7/(x−3)»: a divisão mostra o quociente.
  "CRV2-12FCONT-ASS-STEPS-1":{horizontal:{reveals:["ratio"],revealsWhen:/2\s*\+\s*7\s*\/\s*\(?\s*x\s*[-−]\s*3/u},vertical:{reveals:["excluded"],revealsWhen:/denominador|lim[^\n]*=\s*[-−+±]?\s*∞|x\s*[-−]\s*3\s*=\s*0|≠\s*3|\{\s*3\s*\}|x\s*(?:→|->)\s*3/iu}},
  "CRV2-12EXPL-LOG-STEPS-1":{check:{gathers:{from:["domain","solution"],when:/\{\s*9\s*\}/u,lacks:"dizer que 9 verifica a condição de existência e escrever o conjunto-solução"}}},
  "CRV2-12CPLX-TRIG-STEPS-1":{trig:{reads:[polar("modulus","argument")],states:["modulus","argument"]},argument:{reveals:["quadrant"]}},
  "CRV2-10GA-LG-STEPS-1":{radius:{reads:[vectorIn("dx","dy"),hypotenuse,template("{dx}^2+{dy}^2")]},equation:{reveals:["radius"],after:["dx","dy"]}},
  // Ou contam-se as quatro posições do par e arrumam-se os outros três livros: 4×2×3!.
  "CRV2-11CONT-PERM-STEPS-1":{total:{reads:[template("{orders}*{internal}","{internal}*{orders}")],reveals:["block"],also:[{steps:["internal"],when:/AB\s*(?:ou|e|,|\/)\s*BA|2\s*!|[×x*]\s*2(?![\d.,]*\d)|2\s*[×x*]\s*(?:4\s*!|24)/u}],instead:{when:/(?<!\d)4\s*[×x*]\s*2\s*[×x*]\s*(?:6|3\s*!)|(?<!\d)4\s*[×x*]\s*(?:6|3\s*!)\s*[×x*]\s*2(?!\d)|(?<!\d)2\s*[×x*]\s*4\s*[×x*]\s*(?:6|3\s*!)/u,steps:["block","objects","orders","internal"],anywhere:true}},orders:{reads:[template("{objects}!")],reveals:["objects"],revealsWhen:/(?<!\d)4\s*!/u}},
  "CRV2-11TRIG-MOD-STEPS-1":{model:{reveals:["ratio"]},height:{reads:[template("20*{value}","{value}*20")],reveals:["value"],after:["model"],instead:{when:/is[óo]sceles/iu,steps:["ratio","model","value"],anywhere:true}}},
  "CRV2-12CPLX-POW-STEPS-1":{algebraic:{reveals:["trig"],revealsWhen:/cis|cos[^\n]*s[ei]n/iu},trig:{reads:[polar("modulus","argument")],states:["modulus","argument"]}},
  "CRV2-12PROB-COND-STEPS-1":{fraction:{reveals:["events","formula"]},result:{reads:[calculation("fraction")]}},
  "CRV2-12INT-BARROW-STEPS-1":{barrow:{reads:[brackets("primitive")]},values:{reveals:["barrow"],also:[{steps:["primitive"],when:/\+\s*C(?!\p{L})/u}]},result:{reads:[calculation("values"),brackets("primitive")],reveals:["barrow","values"],after:["primitive"],revealsWhen:/F\s*\(\s*2\s*\)\s*=\s*10(?!\d)/u}},

  // O resto zero na divisão por x−2 também verifica a raiz.
  "CRV2-11FUN-RUFFINI-STEPS-1":{factorization:{reveals:["verification"],after:["quotient"],revealsWhen:/resto[^.\n\d]*(?:0(?![\d.,]*\d)|zero|nulo)|1[\s;,|]+[-−]\s?2[\s;,|]+[-−]\s?3[\s;,|]+0(?![\d.,]*\d)/iu,reads:[template("(x-2){quotient}","(x-2)*{quotient}","{quotient}(x-2)","{quotient}*(x-2)")]}},

  // ---------- Exame Completo · Modelo 1 ----------
  "MFE1-11PE-ANGULO":{cosine:{reads:[template("{dot}/({norms}*{norms})","{dot}/{norms}^2","{dot}/({norms})^2")]}},
  "MFE1-11SUC-PG":{first:{reads:[template("6/{ratio}")]},sum:{reads:[template("{first}*(1-{ratio}^6)/(1-{ratio})","{first}*({ratio}^6-1)/({ratio}-1)")]}},
  "MFE1-12PROB-COMISSAO":{probability:{reads:[quotient("favourable","possible")]}},
  "MFE1-12CPLX-QUOCIENTE":{algebraic:{reads:[template("{numerator}/2")]}},
  "MFE1-12FCD-MAXIMO":{maximum:{states:["critical"]}},
  "MFE1-12IE-PROPORCAO":{
    standardError:{reads:[template("√({proportion}*0,75/600)","√(({proportion}*0,75)/600)","√({proportion}*(1-{proportion})/600)")]},
    margin:{reads:[template("1,96*{standardError}","{standardError}*1,96")]},
    lower:{reads:[template("{proportion}-{margin}")]},upper:{reads:[template("{proportion}+{margin}","{margin}+{proportion}"),endsOf("lower","upper")]}
  },
  "MFE1-12INT-AREA":{area:{reads:[brackets("primitive")]}},
  "MFE1-10EST-MEDIA":{missing:{reads:[template("{total}-32","{total}-(6+7+9+10)","{total}-6-7-9-10")]}},

  // ---------- Exame Completo · Modelo 2 ----------
  "MFE2-11TRIG-RAZOES":{tangent:{reads:[template("(3/5)/{cosine}","3/5/{cosine}","0,6/{cosine}")]}},
  "MFE2-11SUC-PA":{
    first:{reads:[template("7-2*{ratio}")]},term:{reads:[template("{first}+19*{ratio}","{first}+{ratio}*19")]},
    sum:{reads:[template("({first}+{term})/2*20","20*({first}+{term})/2","10*({first}+{term})","({first}+{term})*10")]}
  },
  "MFE2-12PROB-DADO":{none:{reads:[template("{single}^4")]},atLeastOne:{reads:[template("1-{none}")],reveals:["single","none"],revealsWhen:/5\s*\/\s*6\s*\)?\s*(?:\^\s*4|⁴)/u}},
  "MFE2-12CPLX-EQUACAO":{roots:{reads:[template("(4±√{discriminant})/2")]}},
  "MFE2-12EXPL-SUBSTITUICAO":{solution:{reveals:["admissible"],after:["quadratic"]}},
  "MFE2-12FCONT-CONTINUIDADE":{k:{reads:[template("{leftLimit}-4")]}},
  "MFE2-12FCD-MINIMO":{minimum:{states:["critical"]}},
  "MFE2-12IE-INTERVALO":{
    margin:{reveals:["standardError"],revealsWhen:/12\s*\/\s*(?:8(?![\d.,]*\d)|√\s*\(?\s*64)/u,reads:[template("1,96*{standardError}","{standardError}*1,96")]},
    lower:{reads:[template("75-{margin}")]},upper:{reads:[template("75+{margin}","{margin}+75"),endsOf("lower","upper")]}
  },
  "MFE2-12MAT-ESCALA":{image:{reads:[template("{scale}+(-1,4)","{scale}+(-1;4)")]}}
};

// As etapas que dizem o resultado pedido, quando não é só a última: «x=4» e «O zero é 4» são o mesmo, e em
// «m=1/2» a última etapa é a justificação. Só isso, sem mais nada à vista, vale zero (situação 3).
export const MATH_FINAL_RESULTS={
  "CRV2-10FUN-STEPS-1":["value","conclusion"],
  "CRV2-10GA-STEPS-1":["slope"],
  "CRV2-10FIN-STEPS-1":["capital","conclusion"],
  "CRV2-11PE-STEPS-1":["value","conclusion"],
  "CRV2-12FCONT-ASS-STEPS-1":["vertical","horizontal"],
  "CRV2-12PROB-STEPS-1":["probability"],
  "CRV2-10FUN-EXT-STEPS-1":["abscissa","minimum","conclusion"],
  "CRV2-12IE-IC-STEPS-1":["interval"],
  "CRV2-12MAT-PROD-STEPS-1":["product"],
  "CRV2-12EXPL-LOG-STEPS-1":["solution","check"]
};

// O processo que o enunciado manda usar. Situação 2: uma resolução que não o respeita vale zero nas etapas onde
// isso acontece e nas que dependem delas. `unless`: se isto lá estiver, o aluno também usou o processo pedido.
// `asks`: o que se pede, para dizer ao aluno.
export const MATH_REQUIRED_PROCESS={
  "CRV2-12INT-STEPS-1":{asks:"a primitiva e a fórmula de Barrow",when:/tri[âa]ngulo/iu,unless:/x\s*(?:²|\^2)\s*\/\s*2|primitiva/iu},
  "CRV2-12INT-AREA-STEPS-1":{asks:"a primitiva do integrando",when:/tri[âa]ngulo/iu,unless:/x\s*(?:²|\^2)\s*\/\s*2|primitiva/iu},
  "CRV2-12FCD-CHAIN-STEPS-1":{asks:"a regra da cadeia",when:/x\s*(?:⁶|\^\(?6)/u,unless:/3\s*\(\s*x\s*(?:²|\^2)\s*\+\s*1\s*\)\s*(?:²|\^2)|3\s*u|u\s*=/u}
};
