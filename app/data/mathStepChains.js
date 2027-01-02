// De que etapas anteriores depende cada etapa das perguntas de Matemática A, e como se refaz com
// os valores do próprio aluno. Serve para pontuar como no exame nacional quando há um erro antes:
// as etapas seguintes contam pelo que o aluno fez a partir do seu erro (Nota 2 dos critérios
// gerais da prova 635). Não altera o conteúdo das perguntas, por isso fica fora dos itens.
//
// Cada etapa pode ter:
// - `data`: a conta ou a igualdade feita só com dados do enunciado. Se o aluno a escrever com um
//   número ou um sinal trocado, é um dado mal copiado (situação 6);
// - `from`: as etapas anteriores que usa;
// - `value(o)`: o número que passa a ser certo, a partir dos valores do aluno (`o`);
// - `forms(o)`: as expressões que passam a ser certas (a primeira é a que se mostra);
// - `numbers(o)`: os números da resposta que mudam ({4: valor}), em texto ou expressões;
// - `needs`: só se segue um valor errado do aluno se estas etapas tiverem pontos;
// - `work(o)`: as contas por onde a etapa começa («√(4+9)»), para ver se só um dos números está mal calculado;
// - `copy`: a etapa só transcreve ou conclui, por isso um valor mais simples não a facilita;
// - `oneRight`: se todas as etapas de `from` valem zero, esta também (probabilidade com as duas
//   contagens erradas);
// - `derives`, `integrates`: a função que se deriva ou se primitiva (derivativeStep.js).
// `null` (ou um valor que não é um número) quer dizer que não se sabe refazer: a etapa fica como está.
// tests/unit/stepChains.test.mjs confirma que, com os valores certos, tudo dá a resposta do item.
import {betweenLimits,coefficients,complexForms,complexOf,complexText,componentsOf,evaluate,exact,inside,linearText,near,numbersIn,onlyZero,signed,solution,solutions,substitute} from "../lib/stepValues.js";
import {compact,sidesOf} from "../lib/mathWriting.js";

const {PI,sqrt,round}=Math;
const squareRoot=value=>value>=0?sqrt(value):null;
const list=(...values)=>values.some(value=>value===null||value===undefined)?null:values;
const written=(build,...values)=>{const texts=values.map(exact);return texts.includes(null)?null:build(...texts)};
const pair=(name,x,y)=>written((a,b)=>[`${name}=(${a}; ${b})`,`(${a}; ${b})`,`(${a},${b})`,`${name}=(${a},${b})`,`${name}(${a};${b})`],x,y);
const superscript=number=>[...String(number)].map(char=>char==="-"?"⁻":"⁰¹²³⁴⁵⁶⁷⁸⁹"[char]).join("");
const factorial=n=>Number.isInteger(n)&&n>=0&&n<=12?Array.from({length:n},(_,k)=>k+1).reduce((product,k)=>product*k,1):null;
// O expoente de «2⁴» em «8=2⁴» ou «2ˣ=2⁴».
const exponentOfTwo=text=>{const found=compact(text).split("=").map(side=>side.match(/^2\^\(?(-?\d+)\)?$/)).find(Boolean);return found?Number(found[1]):null};
const vertex=form=>{const [c,b,a]=coefficients(form)||[];return a?{p:-b/(2*a),q:c-b*b/(4*a)}:null};
const trigonometric=(name,modulus,argument)=>written((r,angle)=>[`${name}=${r}(cos(${angle})+i sin(${angle}))`,`${r}(cos(${angle})+i sin(${angle}))`],modulus,argument);
const solutionSet=(name,variable,roots)=>{
  const texts=roots.map(exact);
  if(texts.includes(null))return null;
  if(!texts.length)return [`${name}=∅`,`${name}={}`];
  return [`${name}={${texts.join("; ")}}`,texts.map(text=>`${variable}=${text}`).join(" ∨ "),texts.map(text=>`${variable}=${text}`).join(" ou ")];
};
const permutations=rows=>rows.length<2?[rows]:rows.flatMap((row,index)=>permutations([...rows.slice(0,index),...rows.slice(index+1)]).map(rest=>[row,...rest]));
const factors=roots=>{
  const texts=roots.map(root=>linearText(1,-root)).map(text=>text.includes("null")?null:text);
  return texts.includes(null)?null:permutations(texts).flatMap(order=>[order.join("; "),`P(x)=${order.map(text=>`(${text})`).join("")}`]);
};
// c·e^(−c): «2/e²», «−e».
const productWithExponential=c=>written(text=>c===0?["0"]:c>0
  ?[`${text}/e${c===1?"":`^${text}`}`,`${c===1?"":text}e^(−${text})`,`${text}×e^(−${text})`]
  :[`${text==="−1"?"−":text}e${c===-1?"":`^${text.slice(1)}`}`,`${text}×e^${text.slice(1)}`],c);
// a+b·e com a e b inteiros ou meios: «e+1».
const withE=value=>{
  for(let b=-8;b<=8;b++){
    const a=round((value-b/2*Math.E)*2)/2;
    if(near(a+b/2*Math.E,value))return b?[`${near(Math.abs(b),2)?(b<0?"−":""):exact(b/2)}e${signed(a)}`,`${exact(a)}${b<0?"−":"+"}${near(Math.abs(b),2)?"":exact(Math.abs(b)/2)}e`]:[exact(a)];
  }
  return null;
};

// 27^(1/3) dá 3, e não 2,9999999999999996.
const tidyRoot=(root,power)=>near(round(root*100)/100,root)||near((round(root*100)/100)**power,root**power)?round(root*100)/100:root;

// «C(10)=4+2,5×10=29 €»: quanto vale, no fim.
const amountOf=text=>evaluate(text)??(typeof text==="string"?evaluate(sidesOf(text).at(-1).replace(/\s*(?:€|euros?|m\/s|u\.?\s*a\.?)\s*$/iu,"")):null);
// «√(4+9)», para 2±3i.
const squaresOf=z=>z&&z.every(part=>Number.isInteger(part))?{form:`√(${z[0]**2}+${z[1]**2})`,roots:z.map(Math.abs)}:null;
// «4800, 2400, 1500, 1200», «4800/2=2400; 4800/3=1500»: o que cada divisão deu.
const quotientsIn=text=>String(text).replace(/^[^\d]*/u,"").split(/[;\n}]|,\s*(?=\d{3})|\s+(?:e\s+)?(?=\d{3})/u).map(part=>evaluate(sidesOf(part).at(-1)||"")).filter(value=>value!==null).slice(0,4);

export const MATH_STEP_CHAINS={
  // ---------- Banco: missões, treino e mini-exames ----------
  "CRV2-10FUN-STEPS-1":{
    equation:{data:["3x−12=0"]},
    value:{from:["equation"],value:o=>solution(o.equation)},
    conclusion:{from:["value"],numbers:o=>({4:o.value}),copy:true}
  },
  "CRV2-10GA-STEPS-1":{
    deltaY:{data:["4−2"]},deltaX:{data:["5−1"]},
    slope:{from:["deltaY","deltaX"],value:o=>o.deltaY/o.deltaX}
  },
  "CRV2-11CD-STEPS-1":{
    derivative:{derives:"x³−2x"},
    substitution:{from:["derivative"],forms:o=>list(substitute(o.derivative,2))},
    value:{from:["substitution"],value:o=>amountOf(o.substitution)}
  },
  "CRV2-11CONT-STEPS-1":{
    expression:{data:["C(5,2)"]},
    value:{from:["expression"],value:o=>amountOf(o.expression)}
  },
  "CRV2-12FCONT-STEPS-1":{
    simplification:{from:["factorization"],forms(o){
      const [c,b,a]=coefficients(o.factorization)||[];
      return a&&near(9*a+3*b+c,0)?[linearText(a,b+3*a)]:null;
    }},
    conclusion:{from:["simplification"],numbers:o=>({6:evaluate(o.simplification,{x:3})}),copy:true}
  },
  "CRV2-12INT-STEPS-1":{
    primitive:{integrates:"x"},
    barrow:{from:["primitive"],forms:o=>list(betweenLimits(o.primitive,0,1))},
    value:{from:["barrow"],value:o=>amountOf(o.barrow)}
  },
  "CRV2-10FIN-STEPS-1":{
    interest:{data:["1000×0,05","1000×5/100","1000×5%"]},
    capital:{from:["interest"],value:o=>1000+o.interest},
    conclusion:{from:["capital"],numbers:o=>({1050:o.capital}),copy:true}
  },
  "CRV2-10EST-STEPS-1":{
    sum:{data:["2+4+4+6"]},
    mean:{from:["sum","count"],value:o=>o.sum/o.count}
  },
  "CRV2-11TRIG-STEPS-1":{
    second:{from:["reference"],forms:o=>written(text=>[text],PI-amountOf(o.reference))},
    set:{from:["reference","second"],forms:o=>solutionSet("S","x",[amountOf(o.reference),amountOf(o.second)]),copy:true}
  },
  "CRV2-11PE-STEPS-1":{
    expression:{data:["2×3+(−1)×4"]},
    value:{from:["expression"],value:o=>amountOf(o.expression)},
    conclusion:{from:["value"],copy:true,say:o=>near(o.value,0)?{expected:"Os vetores são perpendiculares porque o produto escalar é zero.",accepted:["Como u·v é zero, os vetores são perpendiculares.","São perpendiculares, porque u·v=0.","Sim, porque u·v=0."],conceptGroups:[["perpendiculares","ortogonais"],["0","nulo","anula"]]}:null}
  },
  "CRV2-11SUC-STEPS-1":{
    formula:{data:["3+2(n−1)"]},
    substitution:{from:["formula"],forms:o=>list(substitute(o.formula,10,"n"))},
    value:{from:["substitution"],value:o=>amountOf(o.substitution)}
  },
  "CRV2-12CPLX-STEPS-1":{
    real:{data:["2+1"]},imaginary:{data:["1−3","1+(−3)"]},
    result:{from:["real","imaginary"],forms:o=>list(complexText(o.real,o.imaginary)),copy:true}
  },
  "CRV2-12PROB-STEPS-1":{
    probability:{oneRight:true,from:["favourable","possible"],value:o=>o.favourable>0&&o.favourable<=o.possible?o.favourable/o.possible:null},
    conclusion:{from:["favourable","possible"],copy:true,say:o=>o.favourable>0&&o.favourable<=o.possible?{counts:{favourable:o.favourable,possible:o.possible}}:null}
  },
  "CRV2-12EXPL-STEPS-1":{
    equation:{from:["rewrite"],forms(o){const k=exponentOfTwo(o.rewrite);return k===null?null:[`2ˣ=2${superscript(k)}`,`2^x=2^${k}`]}},
    value:{from:["equation"],value:o=>exponentOfTwo(o.equation)}
  },
  "CRV2-10FUN-EXT-STEPS-1":{
    abscissa:{from:["form"],value:o=>vertex(o.form)?.p},
    minimum:{from:["form"],value:o=>vertex(o.form)?.q},
    conclusion:{from:["abscissa","minimum"],numbers:o=>({"-3":o.minimum,2:o.abscissa}),copy:true}
  },
  "CRV2-10GA-VET-STEPS-1":{
    dx:{data:["4−1"]},dy:{data:["6−2"]},
    vector:{from:["dx","dy"],forms:o=>pair("AB",o.dx,o.dy),copy:true},
    length:{from:["dx","dy"],value:o=>sqrt(o.dx**2+o.dy**2)}
  },
  "CRV2-11CD-MON-STEPS-1":{
    derivative:{derives:"x²−4x"},
    critical:{from:["derivative"],value:o=>solution(`${o.derivative}=0`)},
    variation:{from:["derivative","critical"],numbers:o=>coefficients(o.derivative)?.[1]>0?{2:o.critical}:null,copy:true},
    extreme:{from:["derivative","critical"],numbers:o=>coefficients(o.derivative)?.[1]>0?{"-4":o.critical**2-4*o.critical,2:o.critical}:null}
  },
  "CRV2-12FCD-CHAIN-STEPS-1":{
    outer:{derives:"u³"},innerDerivative:{derives:"x²+1"},
    result:{derives:"(x²+1)³",from:["inner","outer","innerDerivative"],forms:o=>/u/.test(o.outer)?[`f′(x)=${o.outer.replace(/u/gu,`(${o.inner})`)}×(${o.innerDerivative})`]:null}
  },
  "CRV2-12FCONT-ASS-STEPS-1":{
    vertical:{from:["excluded"],numbers:o=>({3:o.excluded}),copy:true},
    horizontal:{from:["ratio"],numbers:o=>({2:o.ratio}),copy:true}
  },
  "CRV2-12RAE-STEPS-1":{
    comparison:{from:["lower","upper"],numbers:o=>o.lower<2&&o.upper>2?{1.9881:o.lower,2.0164:o.upper}:null,copy:true}
  },
  "CRV2-12INT-AREA-STEPS-1":{
    primitive:{integrates:"x"},
    integral:{data:["∫₀² x dx"]},
    barrow:{from:["primitive"],forms:o=>list(betweenLimits(o.primitive,0,2))},
    area:{from:["barrow"],value:o=>amountOf(o.barrow)}
  },
  "CRV2-12CPLX-MOD-STEPS-1":{
    squares:{data:["3²+(−4)²"]},
    sum:{from:["squares"],value:o=>amountOf(o.squares)},
    root:{from:["sum"],forms:o=>o.sum>=0?written((sum,root)=>/√/.test(root)?[`√${sum}`,`√${sum}=${root}`,root]:[`√${sum}=${root}`],o.sum,sqrt(o.sum)):null},
    modulus:{from:["sum"],value:o=>squareRoot(o.sum)}
  },
  "CRV2-10ELE-DHONDT-STEPS-1":{
    ranking:{from:["quotientsA"],forms(o){
      const rows=[...quotientsIn(o.quotientsA).map(votes=>[votes,"A"]),...[1,2,3,4].flatMap(k=>[[2800/k,"B"],[1200/k,"C"]])].sort((x,y)=>y[0]-x[0]);
      return rows.length<9||rows[3][0]===rows[4][0]?null:[rows.slice(0,4).map(([votes,party])=>`${exact(votes)}(${party})`).join(">")];
    }},
    allocation:{from:["ranking"],forms(o){
      const parties=compact(o.ranking).match(/[abc]/g)||[];
      if(parties.length!==4)return null;
      const seats=party=>parties.filter(other=>other===party).length;
      return [`A=${seats("a")}; B=${seats("b")}; C=${seats("c")}`,`A:${seats("a")};B:${seats("b")};C:${seats("c")}`];
    }}
  },
  "CRV2-10GS-BAR-STEPS-1":{
    xg:{from:["formula"],value:o=>componentsOf(o.formula)?.[0]},
    yg:{from:["formula"],value:o=>componentsOf(o.formula)?.[1]},
    point:{from:["xg","yg"],forms:o=>pair("G",o.xg,o.yg),copy:true}
  },
  "CRV2-11FUN-RUFFINI-STEPS-1":{
    factorization:{from:["quotient"],forms(o){
      const roots=coefficients(o.quotient)?.[2]===1?solutions(`${o.quotient}=0`):null;
      return roots?.length===2?factors([2,...roots]):null;
    }}
  },
  "CRV2-12IE-IC-STEPS-1":{
    lower:{data:["50−3"]},upper:{data:["50+3"]},
    interval:{from:["lower","upper"],numbers:o=>o.lower<o.upper?{47:o.lower,53:o.upper}:null,copy:true},
    interpretation:{from:["lower","upper"],numbers:o=>o.lower<o.upper?{47:o.lower,53:o.upper}:null,copy:true}
  },
  "CRV2-12MAT-PROD-STEPS-1":{
    product:{from:["row1","row2"],copy:true,forms(o){
      const [first,second]=[o.row1,o.row2].map(componentsOf);
      return first?.length===2&&second?.length===2?written((a,b,c,d)=>[`AB=[[${a},${b}],[${c},${d}]]`,`[[${a},${b}],[${c},${d}]]`],...first,...second):null;
    }}
  },
  "CRV2-10FUN-AFIM-STEPS-1":{
    model:{data:["4+1,5x"]},
    substitution:{from:["model"],forms(o){const text=substitute(o.model,10);return text&&[`C(10)=${text}`,text]}},
    value:{from:["substitution"],value:o=>amountOf(o.substitution)}
  },
  "CRV2-10GA-DIST-STEPS-1":{
    dx:{data:["3−(−1)"]},dy:{data:["5−2"]},
    formula:{from:["dx","dy"],forms(o){const [x,y]=[o.dx,o.dy].map(inside);return list(x,y)&&[`AB=√(${x}²+${y}²)`,`√(${x}²+${y}²)`]}},
    distance:{from:["formula"],value:o=>amountOf(o.formula)}
  },
  "CRV2-11CD-TV-STEPS-1":{
    derivative:{derives:"t²+3t"},
    substitution:{from:["derivative"],forms(o){const text=substitute(o.derivative,2,"t");return text&&[`s′(2)=${text}`,text]}},
    velocity:{from:["substitution"],value:o=>amountOf(o.substitution)}
  },
  "CRV2-12EXPL-MOD-STEPS-1":{
    substitution:{data:["1000×1,07⁵"]},
    raw:{from:["substitution"],value:o=>amountOf(o.substitution)},
    rounded:{from:["raw"],value:o=>round(o.raw),source:o=>o.raw,copy:true}
  },
  "CRV2-10FUN-MOD-STEPS-1":{
    branches:{from:["equation"],forms(o){
      const [,inner,side]=compact(o.equation).match(/^\|(.+)\|=(.+)$/)||[],k=side&&evaluate(side),shown=inner?.replace(/-/g,"−");
      return k>0?written((text)=>[`${shown}=${text} ou ${shown}=−${text}`,`${shown}=−${text} ou ${shown}=${text}`,`${shown}=±${text}`],k):null;
    }},
    zeros:{from:["branches"],forms(o){
      const text=compact(o.branches),both=text.includes("±")?[text.replace("±",""),text.replace("±","-")]:text.split(/ou|∨/u);
      const roots=both.map(equation=>solution(equation));
      return roots.length===2&&!roots.includes(null)?solutionSet("Z","x",roots.sort((a,b)=>a-b)):null;
    }}
  },
  "CRV2-11CD-TAN-STEPS-1":{
    derivative:{derives:"x²"},
    slope:{from:["derivative"],value:o=>evaluate(o.derivative,{x:1})},
    line:{from:["point","slope"],forms(o){
      const [x,y]=componentsOf(o.point)||[],m=o.slope;
      return x===undefined?null:[`y=${linearText(m,y-m*x)}`,`y${signed(-y)}=${inside(m)}(${linearText(1,-x)})`];
    }}
  },
  "CRV2-12CPLX-TRIG-STEPS-1":{
    trig:{from:["modulus","argument"],forms:o=>trigonometric("z",amountOf(o.modulus),amountOf(o.argument)),copy:true}
  },
  "CRV2-12EXPL-LOG-STEPS-1":{
    solution:{from:["exponential"],forms(o){const root=solution(o.exponential);return written((left,text)=>[`x−1=${left} ⇔ x=${text}`,`x=${text}`],root===null?NaN:root-1,root??NaN)}},
    check:{from:["solution"],copy:true,numbers(o){const root=evaluate(compact(o.solution).split("=").at(-1));return root>1?{9:root}:null}}
  },
  "CRV2-10GA-LG-STEPS-1":{
    dx:{data:["5−2"]},dy:{data:["3−(−1)"]},
    radius:{from:["dx","dy"],value:o=>sqrt(o.dx**2+o.dy**2)},
    equation:{from:["radius"],forms:o=>o.radius>0?written(square=>[`(x−2)²+(y+1)²=${square}`],o.radius**2):null}
  },
  "CRV2-11CONT-PERM-STEPS-1":{
    // «5!=120», sem tratar A e B como um bloco: falta a ideia toda da pergunta, e não só uma conta.
    orders:{from:["objects"],needs:["block"],forms:o=>factorial(o.objects)===null?null:[`${o.objects}!=${factorial(o.objects)}`,`${o.objects}!`,`${factorial(o.objects)}`]},
    total:{from:["orders","internal"],value:o=>amountOf(o.orders)*o.internal}
  },
  "CRV2-11TRIG-MOD-STEPS-1":{
    model:{data:["tg(45°)=h/20"]},
    height:{from:["value"],value:o=>20*o.value}
  },
  "CRV2-12CPLX-POW-STEPS-1":{
    trig:{from:["modulus","argument"],forms:o=>trigonometric("z³",o.modulus,amountOf(o.argument)),copy:true},
    algebraic:{from:["modulus","argument"],forms(o){
      const angle=amountOf(o.argument),text=complexText(o.modulus*Math.cos(angle),o.modulus*Math.sin(angle));
      return text&&[`z³=${text}`,text];
    }}
  },
  "CRV2-12PROB-COND-STEPS-1":{
    result:{from:["fraction"],value:o=>o.fraction}
  },
  "CRV2-12INT-BARROW-STEPS-1":{
    primitive:{integrates:"3x²+1"},
    barrow:{from:["primitive"],copy:true,forms:o=>[`[${o.primitive}]₀²=F(2)−F(0)`,`[${o.primitive}]₀²`,`[${o.primitive}]_0^2`,"F(2)−F(0)",betweenLimits(o.primitive,0,2)]},
    values:{from:["primitive"],forms(o){
      const [top,bottom]=[2,0].map(x=>evaluate(o.primitive,{x}));
      return list(top,bottom)&&written((a,b)=>[`F(2)−F(0)=${a}−${b}`,`${a}−${b}`,`F(2)=${a} e F(0)=${b}`],top,bottom);
    }},
    result:{from:["values"],value:o=>amountOf(o.values)}
  },

  // ---------- Exame Completo · Modelo 1 ----------
  "MFE1-11PE-ANGULO":{
    dot:{data:["1×2+2×(−1)+2×2"]},
    cosine:{from:["dot","norms"],value:o=>o.dot/o.norms**2},
    angle:{from:["cosine"],value:o=>Math.abs(o.cosine)<=1?round(Math.acos(o.cosine)*1800/PI)/10:null}
  },
  "MFE1-11SUC-PG":{
    ratioCube:{data:["r³=162/6"]},
    // «r³=162/6=27», «6r³=162», ou outro expoente que o aluno tenha usado.
    ratio:{from:["ratioCube"],value(o){
      const sides=compact(o.ratioCube).split("="),[,factor,power]=sides[0].match(/^(\d*)\*?r\^(\d)$/)||[],side=evaluate(sides.at(-1));
      return power&&side>0?tidyRoot((side/(factor||1))**(1/power),power):null;
    }},
    first:{from:["ratio"],value:o=>6/o.ratio},
    sum:{from:["ratio","first"],value:o=>near(o.ratio,1)?6*o.first:o.first*(1-o.ratio**6)/(1-o.ratio)}
  },
  "MFE1-12PROB-COMISSAO":{
    possible:{data:["20C3"]},favourable:{data:["8C2×12","8C2×12C1"]},
    probability:{oneRight:true,from:["possible","favourable"],value:o=>o.favourable>0&&o.favourable<=o.possible?o.favourable/o.possible:null}
  },
  "MFE1-12CPLX-QUOCIENTE":{
    algebraic:{from:["numerator"],forms(o){const z=complexOf(o.numerator),forms=z&&complexForms(z[0]/2,z[1]/2);return forms&&forms.flatMap(text=>[`z=${text}`,text])}},
    modulus:{from:["algebraic"],value(o){const z=complexOf(o.algebraic);return z&&Math.hypot(...z)},work:o=>squaresOf(complexOf(o.algebraic))}
  },
  "MFE1-12EXPL-LOGEQ":{
    polynomial:{data:["(x+3)(x−1)=5"]},
    solution:{from:["domain","polynomial"],forms(o){
      const roots=solutions(o.polynomial),bound=compact(o.domain).match(/^x>(-?[\d.,]+)$/)?.[1];
      return roots&&bound!==undefined?solutionSet("S","x",roots.filter(root=>root>evaluate(bound))):null;
    }}
  },
  "MFE1-12FCONT-ASSINTOTAS":{
    oblique:{from:["slope","intercept"],forms:o=>[`y=${linearText(o.slope,o.intercept)}`],copy:true}
  },
  "MFE1-12FCD-MAXIMO":{
    derivative:{derives:"x×e^(−x)"},
    critical:{from:["derivative"],value:o=>onlyZero(o.derivative)},
    maximum:{from:["critical"],forms:o=>productWithExponential(o.critical)?.map((text,index)=>index?text:`f(${exact(o.critical)})=${text}`)}
  },
  "MFE1-12IE-PROPORCAO":{
    proportion:{data:["150/600"]},
    standardError:{from:["proportion"],value:o=>squareRoot(o.proportion*(1-o.proportion)/600)},
    margin:{from:["standardError"],value:o=>1.96*o.standardError},
    lower:{from:["proportion","margin"],value:o=>o.proportion-o.margin},
    upper:{from:["proportion","margin"],value:o=>o.proportion+o.margin}
  },
  "MFE1-12INT-AREA":{
    primitive:{integrates:"2x−x²"},
    area:{from:["intersections","primitive"],value(o){
      const [a,b]=[...compact(o.intersections).matchAll(/x=(-?[\d.,/]+)/g)].map(match=>evaluate(match[1])).sort((x,y)=>x-y);
      const [top,bottom]=[b,a].map(x=>x===undefined?null:evaluate(o.primitive,{x}));
      return list(top,bottom)&&top>bottom?top-bottom:null;
    }}
  },
  "MFE1-12MAT-TRANSFORMACOES":{
    composition:{from:["rotation"],forms(o){const [x,y]=componentsOf(o.rotation)||[];return y===undefined?null:pair("C×(R×P)",x+2*y,y)}}
  },
  "MFE1-10EST-MEDIA":{
    total:{data:["5×8"]},
    missing:{from:["total"],value:o=>o.total-32}
  },
  "MFE1-11TRIG-EQUACAO":{
    solutions:{from:["sine"],forms(o){
      if(Math.abs(o.sine)>1)return null;
      const angle=Math.asin(o.sine),roots=near(o.sine,0)?[0,PI,2*PI]:o.sine>0?[angle,PI-angle]:[PI-angle,2*PI+angle];
      return solutionSet("S","x",near(Math.abs(o.sine),1)?[roots[0]]:roots);
    }}
  },
  "MFE1-12FCD-TANGENTE":{
    tangent:{from:["slope"],forms:o=>[`y=${linearText(o.slope,1-o.slope)}`]}
  },

  // ---------- Exame Completo · Modelo 2 ----------
  "MFE2-11TRIG-RAZOES":{
    tangent:{from:["cosine"],value:o=>0.6/o.cosine},
    expression:{from:["cosine"],value:o=>-3*o.cosine}
  },
  "MFE2-11SUC-PA":{
    ratio:{data:["(28−7)/7"]},
    first:{from:["ratio"],value:o=>7-2*o.ratio},
    term:{from:["ratio","first"],value:o=>o.first+19*o.ratio},
    sum:{from:["first","term"],value:o=>10*(o.first+o.term)}
  },
  "MFE2-12PROB-DADO":{
    none:{from:["single"],value:o=>o.single>0&&o.single<1?o.single**4:null},
    atLeastOne:{from:["none"],value:o=>o.none>0&&o.none<1?1-o.none:null}
  },
  "MFE2-12CPLX-EQUACAO":{
    discriminant:{data:["(−4)²−4×1×13","(−4)²−4×13","16−52"]},
    roots:{from:["discriminant"],forms(o){
      const half=sqrt(Math.abs(o.discriminant))/2;
      if(o.discriminant>=0)return solutionSet("S","z",half?[2-half,2+half]:[2]);
      return written(size=>{
        const shown=size==="1"?["i"]:/[√/]/u.test(size)?[`(${size})i`,`${size}i`,`i${size}`,...(size.includes("/")?[`${size.split("/")[0]}i/${size.split("/")[1]}`]:[])]:[`${size}i`];
        return shown.flatMap(part=>[`z=2+${part} ∨ z=2−${part}`,`z=2−${part} ∨ z=2+${part}`,`z=2±${part}`,`2±${part}`,`S={2+${part}; 2−${part}}`]);
      },half);
    }},
    modulus:{from:["roots"],value(o){
      // «z=(4±6i)/2=2±2i»: o último valor é que segue.
      const first=compact(o.roots).split(/∨|ou|;|,(?=\d)|\}/u)[0].replace(/^.*=/u,"").replace(/^\{/u,"").replace("±","+"),z=complexOf(first);
      return z&&Math.hypot(...z);
    },work:()=>squaresOf([2,3])}
  },
  "MFE2-12EXPL-SUBSTITUICAO":{
    quadratic:{data:["y²−3y−4=0"]},
    admissible:{from:["quadratic"],value(o){const positive=solutions(o.quadratic,"y")?.filter(root=>root>0);return positive?.length===1?positive[0]:null}},
    solution:{from:["admissible"],forms:o=>o.admissible>0&&near(round(Math.log2(o.admissible)),Math.log2(o.admissible))?solutionSet("S","x",[round(Math.log2(o.admissible))]):null}
  },
  "MFE2-12FCONT-CONTINUIDADE":{
    k:{from:["leftLimit","value"],value:o=>solution(`${o.value}=${exact(o.leftLimit)}`,"k")}
  },
  "MFE2-12FCD-MINIMO":{
    derivative:{derives:"x−2ln(x)"},
    critical:{from:["derivative"],value(o){const zero=onlyZero(o.derivative);return zero>0?zero:null}},
    minimum:{from:["critical"],forms:o=>o.critical>0?written(c=>c==="1"?["f(1)=1","1"]:[`f(${c})=${c}−2ln(${c})`,`${c}−2ln(${c})`,`${c}−2ln${c}`],o.critical):null}
  },
  "MFE2-12IE-INTERVALO":{
    standardError:{data:["12/√64","12/8"]},
    margin:{from:["standardError"],value:o=>1.96*o.standardError},
    lower:{from:["margin"],value:o=>75-o.margin},
    upper:{from:["margin"],value:o=>75+o.margin}
  },
  "MFE2-12INT-PRIMITIVA":{
    general:{integrates:"e^x+2x"},
    particular:{from:["general"],forms(o){
      const base=o.general.replace(/\s*[+]\s*[CKck]\s*$|^\s*[CKck]\s*[+]\s*/u,""),start=evaluate(base,{x:0});
      return base===o.general||start===null?null:[`F(x)=${base}${signed(3-start)}`,`${base}${signed(3-start)}`,...(near(start,3)?[]:[`${exact(3-start)}+${base}`])];
    }},
    integral:{from:["particular"],forms(o){
      const [top,bottom]=[1,0].map(x=>evaluate(o.particular,{x}));
      return list(top,bottom)&&withE(top-bottom)?.flatMap(text=>[`∫₀¹ f(x) dx=${text}`,text]);
    }}
  },
  "MFE2-12MAT-ESCALA":{
    image:{from:["scale"],forms(o){const [x,y]=componentsOf(o.scale)||[];return y===undefined?null:pair("C'",x-1,y+4)}}
  },
  "MFE2-10GA-CIRCUNFERENCIA":{
    centre:{from:["reduced"],copy:true,forms(o){const circle=circleOf(o.reduced);return circle&&pair("C",circle.x,circle.y)}},
    radius:{from:["reduced"],value:o=>squareRoot(circleOf(o.reduced)?.square??-1)}
  },
  "MFE2-11FUN-INEQUACAO":{
    solution:{from:["reduced"],forms(o){
      const [,top,bottom,sign]=compact(o.reduced).match(/^\(?([^()]+)\)?\/\(([^()]+)\)([≥≤<>])0$/u)||[];
      const [p,q]=[top,bottom].map(text=>text&&coefficients(text));
      if(p?.length!==2||q?.length!==2)return null;
      const zero=-p[0]/p[1],pole=-q[0]/q[1],closed="≥≤".includes(sign),outside=(p[1]*q[1]>0)===("≥>".includes(sign));
      if(near(zero,pole))return null;
      return written((z,w)=>{
        const [open,close]=closed?["[","]"]:["]","["];
        const text=outside?(zero<pole?`]−∞,${z}${close}∪]${w},+∞[`:`]−∞,${w}[∪${open}${z},+∞[`):(zero<pole?`${open}${z},${w}[`:`]${w},${z}${close}`);
        return [`S=${text}`,text];
      },zero,pole);
    }}
  }
};

// «(x−2)²+(y+3)²=25»: centro e quadrado do raio.
function circleOf(text){
  const [,x,y,side]=compact(text).match(/^\(x([+-][\d.,]+)\)\^2\+\(y([+-][\d.,]+)\)\^2=(.+)$/)||[];
  const square=side&&evaluate(side);
  return square>0?{x:-evaluate(x),y:-evaluate(y),square}:null;
}
