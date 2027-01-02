// As etapas de Matemática A que se respondem com uma frase («f tem mínimo −4 em x=2.»).
//
// Cada etapa tem uma regra que diz que ideias a frase tem de trazer e o que a contradiz. Só dá
// pontos ao que reconhece; uma frase que não reconhece fica por classificar, como antes. Os números
// leem-se da resposta esperada, por isso a regra também serve quando a etapa foi refeita com os
// valores do próprio aluno (stepChains.js).
//
// Uma etapa de texto nova precisa da sua regra em RULES. Sem ela, só se aceitam as frases do item.
import {evaluate,near} from "./stepValues.js";

const NUMBER="-?\\d+(?:[.,]\\d+)?",number=text=>Number(text.replace(",","."));
// Minúsculas, sem acentos e com os sinais habituais. «≠» protege-se: sem acento ficava «=».
const plain=text=>String(text??"").toLowerCase().replace(/≠/g,"!=").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[−–—]/g,"-").replace(/[×·]/g,"*").replace(/[ºª°]/g,"o")
  .replace(/>=/g,"≥").replace(/<=/g,"≤").replace(/\u00a0/g," ").replace(/\s+/g," ").trim();
const numbersOf=text=>(text.match(new RegExp(`(?<![\\d.,])${NUMBER}`,"g"))||[]).map(number);
const all=(values,wanted)=>values.every(value=>near(value,wanted));
const has=(values,wanted)=>values.some(value=>near(value,wanted));
const DENIES=/\b(?:nao|nunca|jamais|nem)\b/,DOUBTS=/\bnao\s+(?:sei|consigo|percebo|tenho a certeza)\b|\btalvez\b/;
const shown=value=>String(value).replace("-","−").replace(".",",");
const FULL={share:1},half=missing=>({share:.5,missing});
// «f(2)=2²−4×2=4−8=−4» passa a «f(2)= −4»: as contas certas pelo meio não são outros números.
const chained=text=>text.replace(/(?<![\p{L}\d(])[-+]?[\d(][\d\s.,²³^*+/()-]*(?:=\s*[-+]?[\d(][\d\s.,²³^*+/()-]*){2,}/gu,match=>{
  const [tail]=match.match(/[\s.,;-]*$/u),parts=match.slice(0,match.length-tail.length).split("=").map(part=>part.trim()),values=parts.map(part=>evaluate(part));
  return !values.includes(null)&&values.every(value=>near(value,values[0]))&&/^-?\d+(?:[.,]\d+)?$/u.test(parts.at(-1))?` ${parts.at(-1)}${tail}`:match;
});
const settled=text=>chained(text).replace(/(?<![\p{L}\d(])([-+]?[\d(][\d\s.,²³^*+/()-]*[\d²³)])\s*=\s*(-?\d+(?:[.,]\d+)?)(?![\d.,]*\d)/gu,(match,left,right)=>{
  const value=/[*+/^²³]|\d\s*-/.test(left)?evaluate(left):null;
  return value!==null&&near(value,number(right))?` ${right}`:match;
});
// Tira do texto o que corresponde ao padrão e guarda os números encontrados.
function takeOut(text,pattern,found){return text.replace(new RegExp(pattern,"g"),(match,...groups)=>{found.push(number(groups[0]));return " "})}

// ---------- as regras ----------
// «Ao fim de um ano, o montante é 1050 €.» Sem a unidade não perde nada (situação 16 dos critérios
// gerais da prova 635).
function amount(text,[wanted],{capital}){
  const source=text.replace(/(?<![\d.,])(\d{1,3})[. ](?=\d{3}(?!\d))/g,"$1"),unit="\\s*(?:€|eur\\b|euros?\\b)";
  if(DENIES.test(source))return null;
  const claims=[...source.matchAll(new RegExp(`(?:capital|montante|valor|total|acumulad\\w*|fica|tera|tem)\\b[^\\d€]*(?:\\d[^=€]*=\\s*)?(${NUMBER})`,"g"))].map(found=>number(found[1]));
  const money=[...source.matchAll(new RegExp(`(${NUMBER})${unit}`,"g"))].map(found=>number(found[1])),stated=claims.at(-1)??money.at(-1)??(numbersOf(source).length===1?numbersOf(source)[0]:null);
  const known=[wanted,capital,wanted-capital];
  if(stated===null||!near(stated,wanted)||/\bdolar|\blibra|\$|£/.test(source)||money.some(value=>!has(known,value))||(/\bjuro/.test(source)&&!/\b(?:capital|montante|total)\b/.test(source)))return null;
  return /\d\s*(?:%|[cmk]?m\b|k?g\b|anos?\b)/.test(source.replace(/\b(?:um|1)\s+anos?\b/g,""))&&!has(money,wanted)?null:FULL;
}
// «f tem mínimo −4 em x=2», «f(2)=−4 é o mínimo»: o tipo, o valor e onde.
function minimum(source,[value,at]){
  const text=settled(source);
  if(!/\bminimo|\bminima\b/.test(text)||/\bmaxim/.test(text)||DENIES.test(text))return null;
  const places=[],values=[];
  let rest=text.replace(new RegExp(`\\(\\s*(${NUMBER})\\s*[;,]\\s*(${NUMBER})\\s*\\)`,"g"),(match,x,y)=>{places.push(number(x));values.push(number(y));return " "});
  rest=takeOut(rest,`\\bf\\s*\\(\\s*(${NUMBER})\\s*\\)`,places);
  rest=takeOut(rest,`\\b(?:x|minimizante|abciss\\w*(?: [a-z]+){0,3}?)\\s*(?:=|e|vale|igual a|:|de)?\\s*(${NUMBER})`,places);
  rest=takeOut(rest,`(?<![\\d.,])(${NUMBER})\\s+e\\s+(?:o\\s+)?minimizante`,places);
  rest=takeOut(rest,`\\b(?:em|para|quando)\\s+(${NUMBER})`,places);
  values.push(...numbersOf(rest));
  if(!all(places,at)||!all(values,value)||!(places.length+values.length))return null;
  if(places.length&&values.length)return FULL;
  return half(values.length?`onde é atingido: em x=${shown(at)}`:`o valor: ${shown(value)}`);
}
// «A ordem não interessa», «a comissão Ana e Rui é igual à comissão Rui e Ana».
const SWAPPED=/(?<![a-z])([a-z]+)\s*(?:e|,|-|\+)\s*(?:[oa]\s+)?([a-z]+)(?![a-z])[^.;]*?(?<![a-z])(?:mesm[oa]|igual|iguais|=)(?![a-z])[^.;]*?(?<![a-z])\2\s*(?:e|,|-|\+)\s*(?:[oa]\s+)?\1(?![a-z])/;
function orderless(source){
  if(SWAPPED.test(source)&&!DENIES.test(source))return FULL;
  const text=source.replace(/\bn\b(?!\s*[(=])/g,"nao"),matters="(?:interess\\w*|import\\w*|cont(?:a|am)|tida em conta|levada em conta|considerada|relevante|influencia|tem importancia|faz diferenca)";
  return new RegExp(`\\bordem\\b[^.;]*\\bnao\\s+(?:e\\s+|tem\\s+|faz\\s+)?${matters}|\\bnao\\s+(?:e\\s+|tem\\s+|faz\\s+)?(?:${matters}|ha|existe|se considera)\\s+(?:a\\s+|nenhuma\\s+)?ordem|\\bordem\\b(?:(?!\\bnao\\b)[^.;])*\\b(?:irrelevante|indiferente|tanto faz)|\\b(?:tanto faz|e indiferente|e irrelevante)\\b[^.;]*\\bordem\\b|\\b(?:sem|independentemente d[ae])\\s+(?:(?:interessar|importar|contar(?:\\s+com)?|ter\\s+em\\s+conta|olhar|ligar)\\s+)?(?:a\\s+|[àa]\\s+|qualquer\\s+)?ordem|\\ba e b\\b[^.;]*\\bmesm[oa]\\b[^.;]*\\bb e a\\b|\\bab\\s*(?:=|e igual a)\\s*ba\\b|\\{?\\ba\\s*,\\s*b\\}?[^.;]*\\b(?:igual|mesm[oa])\\b[^.;]*\\bb\\s*,\\s*a\\b|\\bnao\\s+${matters}\\s+(?:quem|qual)\\b[^.;]*\\bprimeiro\\b`).test(text)?FULL:null;
}
// «lim(x+3)=3+3=6», «x+3 é contínua, logo o limite é 6»: o valor e a razão.
function limitValue(text,numbers){
  const wanted=numbers.at(-1);
  if(DENIES.test(text)||!new RegExp(`(?:=|\\be\\b|\\bda\\b|\\bvale\\b|\\bigual a|→|->|obtem-se|obtenho|fica|resultado|para)\\s*${shown(wanted).replace("−","-")}(?![\\d.,]*\\d|[a-z])`).test(text))return null;
  const sums=[...text.matchAll(new RegExp(`(${NUMBER})\\s*\\+\\s*(${NUMBER})\\s*(?:=|da|e igual a)\\s*(${NUMBER})`,"g"))];
  if(sums.some(([,a,b,c])=>!near(number(a)+number(b),number(c))))return null;
  const claimed=text.match(new RegExp(`\\blimite\\b[^\\d]*?(?:e(?: igual a)?|=|vale|da)\\s*(?:${NUMBER}\\s*\\+\\s*${NUMBER}\\s*=\\s*)?(${NUMBER})`));
  if(claimed&&!near(number(claimed[1]),wanted))return null;
  return /\bcontin|\bsubstitu|\bsubstituindo|\bquando\s+x\s*(?:→|->|tende para)\s*3\b|lim[^=]*\(?\s*x\s*\+\s*3|x\s*\+\s*3\s*\)?\s*(?:→|->|tende)/.test(text)||sums.length?FULL:/\blim/.test(text)?half("a justificação: x+3 é contínua, por isso substitui-se x por 3"):null;
}
// «Não são perpendiculares, porque u·v≠0.»
function perpendicular(text,numbers,{expected}){
  const wanted=!/\bnao\b/.test(plain(expected)),zero="(?:produto escalar|produto interno|u\\s*[.*]\\s*v)\\s*(?:e|=|vale|da|igual a)\\s*(?:igual a\\s*)?(?:0(?![\\d.,])|zero|nulo)";
  // «Não, porque 2≠0.»
  if(!wanted&&/^nao\b/.test(text)&&!/\b(?:perpendicular|ortogona|paralel)/.test(text))return /!=\s*0(?![\d.,])|\b(?:nao e|diferente de)\s+(?:0(?![\d.,])|zero|nulo)/.test(text.replace(/^nao\b/,""))?FULL:null;
  if(!/\b(?:perpendicular|ortogona)/.test(text))return null;
  if(!wanted&&/(?:!=|diferente de)\s*-?(?:[1-9]|0[.,]\d)/.test(text))return {share:0,wrong:"Dois vetores são perpendiculares quando o produto escalar é zero: o que interessa é ser diferente de 0."};
  // «Só seriam perpendiculares se desse 0, logo não são.»
  // «Só seriam perpendiculares se o produto escalar fosse nulo; como é 2, não são.»
  const denied=/\bnao\b[^.;,]*\b(?:perpendicular|ortogona)/.test(text)||/\b(?:so|apenas)\s+(?:seriam|sao|eram)\s+(?:perpendicular|ortogona)\w*\s+(?:se|quando)\b.*\bnao\s+(?:o\s+)?sao\b/.test(text)||/\b(?:perpendicular|ortogona).*\b(?:logo|portanto|por isso|entao|assim)\b[^.;]*\bnao\s+(?:o\s+)?(?:sao|e)\b/.test(text),says=new RegExp(zero).test(text),other=/(?:produto escalar|produto interno|u\s*[.*]\s*v)[^.;,]*(?:!=|diferente de|nao (?:e|da|vale)[^.;,]*)\s*(?:0|zero|nulo)/.test(text);
  return denied===!wanted&&!(says&&!other&&!wanted)&&!(other&&wanted)?FULL:null;
}
// «Casos favoráveis a dividir pelos possíveis», «3 das 5 bolas são vermelhas, logo P=3/5».
function laplace(text,numbers,{favourable,possible}){
  const fraction=[...text.matchAll(/(\d+)\s*\/\s*(\d+)/g)];
  // «P=CF/CP=3/5»: é a regra, por letras.
  if(/(?<![a-z])(?:n\.?o?\s*(?:de\s+)?)?c\.?\s*f\.?\s*\/\s*(?:n\.?o?\s*(?:de\s+)?)?c\.?\s*p(?![a-z])|#\s*[a-z]\s*\/\s*#\s*[a-zωΩ]/u.test(text)&&!DENIES.test(text)&&fraction.every(([,a,b])=>near(a/b,favourable/possible)))return FULL;
  if(DENIES.test(text)||fraction.some(([,a,b])=>!near(a/b,favourable/possible)))return null;
  const [first,second]=[text.search(/\bfavorave/),text.search(/\bpossive/)],counted=word=>text.match(new RegExp(`(\\d+)\\s+(?:casos?\\s+)?${word}`))?.[1];
  if([["favorave",favourable],["possive",possible]].some(([word,value])=>counted(word)&&Number(counted(word))!==value))return null;
  if(first>=0&&second>=0)return first<second||fraction.length?FULL:null;
  if(/\bvermelhas?\b[^.;]*(?:\bpel[oa]\b|\bpor\b|\bsobre\b|\/|\bdividi)[^.;]*\b(?:total|todas)\b/.test(text))return FULL;
  const counts=has(numbersOf(text.replace(/\b(?:cinco)\b/g,"5").replace(/\b(?:tres)\b/g,"3")),favourable)&&has(numbersOf(text.replace(/\b(?:cinco)\b/g,"5")),possible);
  // «3 vermelhas em 5 bolas» compara as duas contagens; «3 vermelhas» e «5 bolas», em linhas separadas, não.
  return (fraction.length||(counts&&/\b(?:em|n[ao]s?|d[eao]s?|entre|sobre|para|total)\b[^.;]*\b(?:5|cinco)\b|\blaplace/.test(text)&&!/\d\s*[*+x-]\s*\d/.test(text)))&&/\blaplace|\bequiprovave|\bvermelh/.test(text)?FULL:null;
}
// «√2 está entre 1,41 e 1,42.»
function between(text,numbers){
  const [a,b]=[numbers[0],numbers.at(-1)].map(value=>shown(value).replace(",","[.,]")),root="(?:√\\s*\\(?2\\)?|sqrt\\(?2\\)?|raiz(?: quadrada)? de (?:2|dois))(?![\\d.,]*\\d)";
  if(DENIES.test(text)||!new RegExp(root).test(text))return null;
  const strict="\\s*(?:<|≤)\\s*",back="\\s*(?:>|≥)\\s*";
  // «√2 está no intervalo»: só há um intervalo, o do enunciado.
  if(new RegExp(`${root}\\s+(?:esta|fica|pertence|cai)\\s+(?:mesmo\\s+)?(?:n|a|dentro d)[eo]?(?:sse|ste)?\\s*(?:dado\\s+)?intervalo(?:\\s+(?:dado|pedido|indicado))?$`).test(text))return FULL;
  return new RegExp(`${a}${strict}${root}${strict}${b}|${b}${back}${root}${back}${a}|${root}[^.;]*\\bentre\\s+(?:os (?:numeros|valores)\\s+)?${a}\\s+e\\s+${b}|${root}[^.;]*(?:∈|\\bpertence|\\bao intervalo|\\bno intervalo)[^\\d]*[\\[\\]]\\s*${a}\\s*[;,]\\s*${b}\\s*[\\[\\]]|\\bentre\\s+${a}\\s+e\\s+${b}[^.;]*${root}|${root}\\s+e\\s+maior\\s+(?:do\\s+)?que\\s+${a}\\s+e\\s+(?:e\\s+)?menor\\s+(?:do\\s+)?que\\s+${b}`).test(text)?FULL:null;
}
// «Com 95% de confiança, a média populacional está entre 47 e 53.» Não é uma probabilidade, nem
// fala da média da amostra.
function confidence(source,[level,low,high]){
  const text=source.replace(/([[\](])\s*(\d+)\s*,\s*(\d+)\s*([[\])])/g,"$1$2;$3$4"),numbers=numbersOf(text);
  if(!DENIES.test(text)&&new RegExp(`\\b${level}\\s*%\\s*dos intervalos\\b[^.;]*\\b(?:conter|contem|contera|conterao|conteriam|contenham|continham|apanham|apanhavam|incluem|incluir|incluiriam|incluiam)\\b[^.;]*\\bmedia\\b`).test(text))return FULL;
  if(!DENIES.test(text)&&new RegExp(`\\b${level}\\s*%\\s*das amostras[^.;]*\\bintervalos?\\b[^.;]*\\b(?:contem|inclui|conteria|contera)[^.;]*\\bmedia\\b`).test(text))return FULL;
  if(DENIES.test(text)||/\bamostra|\bprobabilidade|\bprovave/.test(text)||!new RegExp(`\\b${level}\\s*%`).test(text))return null;
  // «Há 95% de confiança de que este intervalo contém a média»: o intervalo é o que acabou de escrever.
  if(/\bconfian(?:ca|tes?)\b/.test(text)&&/\b(?:este|esse|neste|nesse|deste|a este|a esse)\s+intervalo\b/.test(text)&&/\bmedia\b/.test(text)&&/\b(?:cont(?:em|enha|ém)|inclu[ai]|pertenc[ea]|esta|esteja|tenha|apanh[ae])\b/.test(text)&&numbers.every(value=>[level,low,high].some(known=>near(known,value))))return FULL;
  return /\bconfian(?:ca|tes?)\b/.test(text)&&/\bmedia\b|µ|μ|\bvalor medio\b/.test(text)&&has(numbers,low)&&has(numbers,high)&&numbers.every(value=>[level,low,high].some(known=>near(known,value)))?FULL:null;
}
// «O produto de matrizes não é comutativo», «AB≠BA».
function notCommutative(source){
  const text=source.replace(/\b([ab])\s*\*\s*([ab])\b/g,"$1$2");
  if(/\bab e ba\b[^.;]*\bdiferentes\b|\b(?:troc|mud|alter|invert)\w*[^.;]*\bordem\b(?:(?!\bnao\b)[^.;])*\b(?:diferente|outr[oa])\b/.test(text)&&!DENIES.test(text))return FULL;
  return /\bnao\b[^.;]*\bcomutativ|\bab\s*(?:!=|e diferente de|nao e (?:igual a|o mesmo que)|diferente de)\s*ba\b|\bba\s*(?:!=|e diferente de|nao e (?:igual a|o mesmo que)|diferente de)\s*ab\b|\b(?:produto|resultado)\b(?:(?!\bnao\b)[^.;])*\b(?:muda|altera|diferente)\b[^.;]*\b(?:ordem|troc)|\bba\b(?:(?!\bnao\b)[^.;])*\b(?:outra|outro|diferente)\b|\b(?:trocar|mudar|alterar|inverter)\b[^.;]*\b(?:ordem|matrizes|fatores)\b[^.;]*\b(?:muda|altera|da outr[oa]|da um[a]? \w+ diferente|resultado diferente)\b|\bordem\b[^.;]*\b(?:importa|interessa|altera|muda)\b/.test(text)&&!/\bordem\b[^.;]*\bnao (?:importa|interessa|altera|muda)\b/.test(text)?FULL:null;
}
// «O declive é Δy a dividir por Δx», e não ao contrário.
function slope(text){
  // «o que sobe a dividir pelo que avança»
  const source=text.replace(/[δ∆]\s*(?=[xy])/gu,"variacao de ").replace(/\b(?:o que|quanto|aquilo que)\s+(?:a reta\s+|se\s+)?(?:sobe|desce)\b/g,"variacao de y").replace(/\b(?:o|a)?\s*(?:que|quanto)\s+(?:a reta\s+|se\s+)?(?:avanca|anda)\b/g," variacao de x"),[y,x]=[["(?:ordenad|vertica)","y"],["(?:abciss|horizonta)","x"]].map(([word,letter])=>`(?:\\b${word}\\w*|\\b(?:de|do|dos|em|varia|aumenta|sobe)\\s+(?:o\\s+)?${letter}+\\b|\\b${letter}[\\w₀-₉]?\\s*-\\s*${letter})`);
  // «Sobe 2 enquanto avança 4», «por cada unidade em x, sobe 1/2 em y»: a ordem das palavras não interessa.
  if(!DENIES.test(source)&&(/\bpor cada\b[^.;]*\bx\b[^.;]*\b(?:sobe|aumenta|cresce|varia)\b/.test(text)||/\b(?:sobe|aumenta|desce)\b[^.;]*\b(?:enquanto|quando|por cada|cada vez que|ao)\b[^.;]*\b(?:avanc|anda)/.test(text)))return FULL;
  // «Dividi x por y»: o que se divide, e por quê.
  const [up,across]=["(?:y|ordenad\\w*|vertica\\w*)","(?:x|abciss\\w*|horizonta\\w*)"],split=(top,bottom)=>new RegExp(`\\bdivi[ds]\\w*\\s+(?:[oa]s?\\s+)?(?:(?:variacao|diferenca)\\s+(?:de|d[oa]s?|em)\\s+)?${top}\\s+(?:por|pel[oa]s?)\\s+(?:[oa]s?\\s+)?(?:(?:variacao|diferenca)\\s+(?:de|d[oa]s?|em)\\s+)?${bottom}`);
  if(split(across,up).test(source))return {share:0,wrong:"É ao contrário: o declive é a variação das ordenadas a dividir pela variação das abcissas."};
  if(!DENIES.test(source)&&split(up,across).test(source))return FULL;
  // «Δy=2, Δx=4, e dividi a variação das ordenadas pela das abcissas»: conta a frase que fala da divisão.
  const clause=source.split(/[.;,\n⇒⇔→]|<?=+>|->/u).find(part=>/\bdivi[ds]|\bquociente\b|\bsobre\b/.test(part)&&new RegExp(y).test(part)&&new RegExp(x).test(part))||source;
  const [rise,run]=[clause.search(new RegExp(y)),clause.search(new RegExp(x))];
  if(rise<0||run<0||DENIES.test(source))return null;
  // Sem dizer que se divide uma pela outra, não chega: «m=2/4» é a conta, não a razão dela.
  if(!/variacao de y[^=\d]*\/[^=\d]*variacao de x|y[\w₀-₉]*\s*-\s*y[\w₀-₉]*\s*\)?\s*\/|(?:ordenad|vertica)[^=\d]*\/|\bsobre\b|\bdivi[ds]|\bquociente\b|\brazao\b|\bpor cada\b|\by\s*:\s*variacao de x\b/.test(source))return {share:0};
  return rise<run?FULL:{share:0,wrong:"É ao contrário: o declive é a variação das ordenadas a dividir pela variação das abcissas."};
}
// «O zero de f é 4», «f(4)=0», «o gráfico corta o eixo Ox em x=4».
function zeroOf(text,[wanted]){
  const value=shown(wanted).replace("−","-").replace(",","[.,]");
  if(new RegExp(`\\bf\\s*\\(\\s*0\\s*\\)\\s*=\\s*${value}(?![\\d.,]*\\d)`).test(text))return {share:0,wrong:`O zero é o valor de x em que f(x)=0: f(${shown(wanted)})=0, e não f(0)=${shown(wanted)}.`};
  const source=settled(text.replace(/\bquatro\b/g,"4"));
  if(DENIES.test(source)||!numbersOf(source).every(found=>near(found,wanted)||found===0)||!has(numbersOf(source),wanted))return null;
  return /\banula|\bzeros?\b|\braiz(?:es)?\b/.test(source)||/\b(?:interset|intercet|intersect|cort|cruz)\w*[^.;]*\beixo\s+(?:o|dos\s+|das\s+)?(?:x|abcissas)/.test(source)||new RegExp(`\\bf\\s*\\(\\s*${value}\\s*\\)\\s*=\\s*0(?![\\d.,]*\\d)`).test(source)?FULL:null;
}
// «2.º quadrante», «segundo quadrante», «II Q».
function quadrant(text,numbers,{expected}){
  const names=[["1","primeiro","i"],["2","segundo","ii"],["3","terceiro","iii"],["4","quarto","iv"]],find=source=>names.flatMap(([digit,word,roman],index)=>new RegExp(`(?<![\\w.,])(?:${digit}\\s*\\.?\\s*o?|${word}|${roman})\\s*q(?:uadrante)?\\b|\\bquadrante\\s*(?:${digit}|${roman})\\b`).test(source)?[index]:[]);
  const [wanted]=find(plain(expected)),found=find(text),others=names.filter((_,index)=>index!==wanted).some(([digit,word])=>new RegExp(`\\b(?:${digit}\\s*\\.?\\s*o|${word})\\b`).test(text));
  const only=new RegExp(`^(?:no |o |e o )?(?:${names[wanted][0]}\\s*\\.?\\s*o?|${names[wanted][1]}|${names[wanted][2]})$`).test(text);
  return only||(!DENIES.test(text)&&!others&&found.length===1&&found[0]===wanted)?FULL:null;
}
// «Como 9>1, a solução é S={9}»: a condição confirmada e a solução.
function checkedSolution(text,numbers){
  const wanted=numbers.at(-1),bound=numbers[1],[w,b]=[wanted,bound].map(value=>shown(value).replace("−","-").replace(",","[.,]"));
  if(DENIES.test(text)||!numbersOf(text).every(value=>near(value,wanted)||near(value,bound)))return null;
  // Outra solução além da certa, ou uma comparação falsa.
  if(new RegExp(`\\bx\\s*=\\s*${b}(?![\\d.,]*\\d)|\\{[^}]*(?<![\\d.,])${b}(?![\\d.,]*\\d)[^}]*\\}|(?<![\\d.,])${w}\\s*<\\s*${b}(?![\\d.,]*\\d)|(?<![\\d.,])${b}\\s*>\\s*${w}(?![\\d.,]*\\d)`).test(text))return null;
  const solution=new RegExp(`\\{\\s*${w}\\s*\\}|\\bx\\s*=\\s*${w}(?![\\d.,]*\\d)|\\bsoluc\\w*[^\\d]*${w}(?![\\d.,]*\\d)|(?<![\\d.,])${w}\\s+(?:e|pertence)[^.;]*\\bsoluc`).test(text);
  const checked=new RegExp(`(?<![\\d.,])${w}\\s*>\\s*${b}(?![\\d.,]*\\d)|(?<![\\d.,])${b}\\s*<\\s*${w}(?![\\d.,]*\\d)|${w}\\s+e\\s+maior\\s+(?:do\\s+)?que\\s+${b}|${w}\\s*(?:∈|pertence)|\\b(?:satisfaz|verifica|respeita|cumpre|pertence|esta)\\b[^.;]*\\b(?:condicao|dominio|x\\s*>)`).test(text);
  return solution?(checked?FULL:half(`confirmar a condição: ${shown(wanted)}>${shown(bound)}`)):null;
}
// «A e B contam como um só livro.»
function oneBlock(text){
  // «Colo o A ao B», «junto A e B»: o aluno faz dos dois um só.
  if(!DENIES.test(text)&&/^(?:(?:entao|logo|primeiro|se)\s+)?(?:col(?:o|ar|ando|amos)|at(?:o|ar|ando|amos)|prend(?:o|er|endo)|un(?:o|ir|indo)|junt(?:o|ar|ando|amos))\s+(?:os\s+livros\s+|o\s+livro\s+)?(?:o\s+)?a\s+(?:e|ao|com)\s+(?:o\s+)?b\b/.test(text))return FULL;
  const both=/\ba\s*(?:e|,|\+)\s*(?:o\s+|livro\s+)?b\b|\bab\b|\b(?:os|esses|estes|aqueles)\s+(?:dois|2)\b|\bjunt/;
  return !DENIES.test(text)&&both.test(text)&&(/\bagrup/.test(text)||/\b(?:um|unico|1|num|mesmo)\b[^.;]*\b(?:bloco|grupo|elemento|objeto|livro|conjunto|unidade|par|so)\b|\b(?:bloco|grupo)\b[^.;]*\b(?:a\s*e\s*b|ab)\b|\bab\b[^.;]*\b(?:bloco|grupo)\b|\b(?:como|contam?|valem?)\b[^.;]*\b(?:um so|unico|uma so|um)\b/.test(text))?FULL:null;
}
// «Tangente, porque tenho o cateto oposto e o adjacente.»
function tangentRatio(text){
  const [opposite,adjacent]=[text.search(/\boposto|\bco\b/),text.search(/\badjacente|\bca\b/)],ratio=/\/|\bsobre\b|\bdividi|\bquociente\b/.test(text);
  return /\b(?:tangente|tg|tan)(?![a-z])/.test(text)&&!/\b(?:seno|sen|sin|cosseno|cos)(?![a-z])/.test(text)&&!DENIES.test(text)&&!(ratio&&opposite>=0&&adjacent>=0&&opposite>adjacent)?FULL:null;
}
// «18 praticam desporto e 6 fazem as duas atividades»: cada número com o que ele conta.
function groupCounts(text,numbers,{given,both}){
  if(new RegExp(`\\b${both}\\s+(?:d[oa]s|desses|destes)\\s+${given}\\b[^.;]*\\bdesport[^.;]*\\b(?:musica|ambas|duas)\\b`).test(text)&&!DENIES.test(text))return FULL;
  const marks=[...text.matchAll(/(?<![\d.,])\d+(?![\d.,]*\d)/g)].filter(found=>[given,both].includes(Number(found[0])));
  if(DENIES.test(text)||marks.length!==2||marks[0][0]===marks[1][0])return null;
  const IN_BOTH=/\b(?:ambas|duas|dois|tambem|as 2)\b|\bintersec|∩|\bmusica\b|\bfavorave/,GIVEN=/\bdesport|\bcondicion|\buniverso|\bpossive|#\s*d\b|\(\s*d\s*\)|(?:^|[\s,;])d\s*[:=]/;
  // O que cada número conta vem depois («18 praticam desporto») ou antes («desporto: 18»).
  const sides=index=>[text.slice(marks[index].index,marks[index+1]?.index),text.slice(index?marks[index-1].index+marks[index-1][0].length:0,marks[index].index)];
  return marks.every((mark,index)=>sides(index).some(side=>Number(mark[0])===given?GIVEN.test(side)&&!IN_BOTH.test(side):IN_BOTH.test(side)))?FULL:null;
}

const RULES={
  "CRV2-10FUN-STEPS-1/conclusion":[zeroOf],
  "CRV2-10GA-STEPS-1/conclusion":[slope],
  "CRV2-10FIN-STEPS-1/conclusion":[amount,{capital:1000}],
  "CRV2-10FUN-EXT-STEPS-1/conclusion":[minimum],
  "CRV2-11CD-MON-STEPS-1/extreme":[minimum],
  "CRV2-11CONT-STEPS-1/model":[orderless],
  "CRV2-12FCONT-STEPS-1/conclusion":[limitValue],
  "CRV2-11PE-STEPS-1/conclusion":[perpendicular],
  "CRV2-12PROB-STEPS-1/conclusion":[laplace,{favourable:3,possible:5}],
  "CRV2-12RAE-STEPS-1/conclusion":[between],
  "CRV2-12IE-IC-STEPS-1/interpretation":[confidence],
  "CRV2-12MAT-PROD-STEPS-1/order":[notCommutative],
  "CRV2-12CPLX-TRIG-STEPS-1/quadrant":[quadrant],
  "CRV2-12EXPL-LOG-STEPS-1/check":[checkedSolution],
  "CRV2-11CONT-PERM-STEPS-1/block":[oneBlock],
  "CRV2-11TRIG-MOD-STEPS-1/ratio":[tangentRatio],
  "CRV2-12PROB-COND-STEPS-1/events":[groupCounts,{given:18,both:6}]
};
export const SENTENCE_STEPS=Object.freeze(Object.keys(RULES));
export const hasSentenceRule=key=>key in RULES;

// O que a frase vale: {share:1}, {share:.5, missing} (falta uma parte), {share:0, wrong} (diz o
// contrário) ou null (não se reconhece).
export function sentenceOutcome(key,spec,value){
  const [rule,options]=RULES[key]||[],text=plain(value).replace(/[.!;,]+$/,"");
  if(!rule||!text||text.length>400||DOUBTS.test(text))return null;
  // `counts`: as contagens do próprio aluno, quando se segue um engano dele (stepChains.js).
  return rule(text,numbersOf(plain(spec.expected)),{expected:spec.expected,...options,...spec.counts});
}
