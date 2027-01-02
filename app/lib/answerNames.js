// Como cada aluno chama à grandeza pedida: «raio=5» por «r=5», «v(2)=7 m/s» por «s′(2)=7»,
// «Montante: 1050 €» por «C=1050», «10 comissões» por «10».
//
// O exame nacional pontua o que está certo, seja qual for o nome. Por isso, aqui:
// - um nome que não é de outra grandeza da pergunta serve;
// - o nome de outra grandeza («Δx=2», se Δx é 4) faz da resposta uma afirmação falsa: não serve. Se
//   as contas estão à vista e dão o que se pede, é só um erro de escrita (situação 18 dos critérios
//   gerais da prova 635: menos 1 ponto no total);
// - na resolução numa só caixa, só servem os nomes desta lista: cada linha pode ser de outra etapa.
//
// Não corrige nada: volta a escrever a resposta com o nome que a etapa espera, e a correção é a de
// sempre. As exceções de cada pergunta estão em app/data/mathAnswerForms.js.
import {functionOf} from "./stepChains.js";
import {MATH_ANSWER_FORMS} from "../data/mathAnswerForms.js";
import {isFinal,isPlainFraction,isPlainNumber,nameKey,sentencesIn,sidesOf,splitStatements} from "./mathWriting.js";
import {tidyWriting} from "./answerWriting.js";
import {remembered} from "./remembered.js";
import {complexOf,evaluate,near} from "./stepValues.js";

const unaccented=remembered(text=>text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,""));
const LETTERS={"ᵥ":"v","ₐ":"a","ₑ":"e","ₓ":"x","ₜ":"t","ₘ":"m","ₙ":"n","ₚ":"p","ₖ":"k"};
// «AB⃗», «|AB→|» e «AB» são o mesmo nome; «u·v», «u.v» e «u x v» também.
const keyOf=remembered(name=>nameKey(name.replace(/[\u20d6\u20d7→]/gu,"").replace(/ǀ/gu,"|").replace(/º/g,"°").replace(/[´`‘]/g,"'").replace(/[ᵥₐₑₓₜₘₙₚₖ]/gu,letter=>LETTERS[letter]).replace(/^\s*(\p{L})\s*(?:\s[x×]\s|[.*·⋅•∙×])\s*(\p{L})\s*$/u,"$1*$2")));
// «u(10)» e «u₁₀», «u(n)» e «uₙ»; «uv» e «u·v».
const digitsKey=key=>key.replace(/\((\d+|n)\)$/u,"$1").replace(/^(\p{L})\*(\p{L})$/u,"$1$2");

// ---------- os nomes de cada tipo de grandeza ----------
// [o que diz a etapa, nomes habituais, palavras que também servem, nomes que são sempre de outra]
const KINDS=[
  [/declive/,/^(?:m|k|a|m\p{L}{1,2})$/u,"declive",/^b$/],
  [/distancia|comprimento|norma|\braio/,/^(?:d|r|l|dist|\|\p{L}\|)$/u,"distancia comprimento norma raio hipotenusa"],
  [/modulo/,/^(?:r|ρ|m[oó]d\(?\p{L}?\)?|\|w\|)$/u,"modulo"],
  [/\barea\b|integral/,/^(?:a|i|s|∫|∫[₀-₉\d_^([].*|\[.*\][₀-₉\d_^]*)$/u,"area integral",/^∫.*d\p{L}$/u],
  [/\bmedia\b/,/^(?:x[\u0304\u0305]|m|μ|µ|me|e\(x\))$/u,"media"],
  [/\bsoma\b/,/^(?:s\d*|s[nt]|[σ∑][\p{L}\d]*)$/u,"soma"],
  [/observacoes/,/^(?:n|(?:n\.?°|n[úu]mero|total|quantidade)de(?:valores|dados|notas|observa[çc][õo]es))$/u,"observacoes valores dados"],
  [/abcissa|para x\b|zero|solucao|ponto onde/,/^x[a-z\d]?$/,"abcissa zero solucao"],
  [/abcissa do vertice/,/^[hp]$/,"abcissa"],
  [/(?<!co)ordenada/,/^y[a-z\d]?$/,"ordenada"],
  [/minimo/,/^(?:y[a-z\d]?|k|q|m|m[ií]n|f\([^()]+\))$/u,"minimo ordenada"],
  [/maximo/,/^(?:y[a-z\d]?|k|q|m|m[aá]x|f\([^()]+\))$/u,"maximo ordenada"],
  [/(?:variacao|diferenca) das? (?:abcissas?|primeira)/,/^(?:d|δ|∆|△|delta)?_?x$|^x\p{L}?-x\p{L}?$|^x\d-x\d$/u,"abcissa"],
  [/(?:variacao|diferenca) das? (?:ordenadas?|segunda)/,/^(?:d|δ|∆|△|delta)?_?y$|^y\p{L}?-y\p{L}?$|^y\d-y\d$/u,"ordenada"],
  [/partes? rea/,/^(?:a|x|re|re\(.*\)|ℜ)$/u,"real parte"],
  [/coeficientes de i/,/^(?:b|y|im|im\(.*\)|ℑ)$/u,"imaginaria parte"],
  [/favorave/,/^(?:n?cf|nf|#[a-z]|n\([a-z]\))$/,"favoraveis"],
  [/possive/,/^(?:n?cp|np|#[ωse]|n\([ωse]\))$/u,"possiveis"],
  [/preco|custo/,/^[pcyv]$/,"preco custo"],
  [/\bjuros?\b/,/^(?:j\d?|i)$/,"juro"],
  [/capital/,/^[cm][f1]?$/,"capital montante"],
  [/margem/,/^(?:e|me|m|ε)$/u,"margem erro"],
  [/erro padrao|valor de √/u,/^(?:ep|se|σ_?x[\u0304\u0305]?)$/u,"erro padrao"],
  [/proporcao/,/^(?:p|p\^|p\u0302|f|fr)$/u,"proporcao percentagem"],
  [/(?:limite|extremo) inferior/,/^(?:li|l_?inf|a|min)$/,"inferior"],
  [/(?:limite|extremo) superior/,/^(?:ls|l_?sup|b|max)$/,"superior"],
  [/limite a esquerda/,/^(?:l|lim.*)$/u,"limite"],
  [/discriminante/,/^(?:δ|∆|△|d|delta)$/u,"discriminante"],
  [/\brazao\b/,/^[rqd]$/,"razao"],
  [/primeiro termo/,/^[uat]1$/,"primeiro"],
  [/(?<!cosseno do )angulo|argumento|amplitude/,/^(?:[αβθφ]|x\d?|arg|arg\(.*\)|arc.*|(?:cos|sen|sin|tg|tan)[⁻^(-]*1.*)$/u,"angulo argumento amplitude"],
  [/centro/,/^[co]$/,"centro"],
  [/valor trigonometrico/,/^(?:sen|sin|cos|tan|tg).*$/,"tangente seno cosseno"],
  [/altura/,/^[hxay]$/,"altura"],
  [/posicao|m\/s/,/^(?:v|v\([t\d]\)|v\d|vi)$/,"velocidade"],
  [/probabilidade|fracao obtida/,/^(?:p|prob)$/,"probabilidade"]
].map(([label,names,words,never])=>({label,names,never,words:words.split(" ")}));
// Palavras que não distinguem nada, e as que dizem o contrário umas das outras.
const EMPTY=new Set("valor valores numero total resultado dos das por com para que uma num numa nos nas igual final dois duas sen sin cos tan log lim abs arc arcsen arccos arctg".split(" "));
// As palavras que nomeiam um tipo de grandeza: «média=4» não é o zero de uma função.
const QUANTITIES=[...new Set(KINDS.flatMap(kind=>kind.words))];
const OPPOSITE=["minimo maximo","inferior superior","abcissa ordenada","real imaginaria","favoraveis possiveis","raio diametro","media mediana","media moda","area perimetro"].map(pair=>pair.split(" "));
const singular=word=>word.replace(/s$/,"");
// «A.V.» e «AH» são as assíntotas.
const wordsOf=text=>unaccented(text).replace(/absc/g,"abc").replace(/(?<![a-z])a\.?\s?([vh])(?![a-z])/g,(match,way)=>way==="v"?"assintota vertical":"assintota horizontal").split(/[^a-zà-ÿ]+/u).filter(word=>word.length>2&&!EMPTY.has(word)).map(singular);
const sameWord=(a,b)=>a===b||(Math.min(a.length,b.length)>4&&a.slice(0,6)===b.slice(0,6));
const has=(list,word)=>list.some(other=>sameWord(singular(other),word));

// ---------- o que a pergunta já usa ----------
// Os símbolos do enunciado: funções e variáveis, pontos, vetores, números complexos, sucessões.
const USED=[/(?<!\p{L})(\p{L})\s*[′']*\s*\(\s*\p{Ll}\s*\)/gu,/\p{L}\s*[′']*\s*\(\s*(\p{Ll})\s*\)/gu,/(?<![\p{L}\d₀-₉])(\p{L})\s*=/gu,/(?<!\p{L})(\p{Lu})\s*\(\s*[-−]?\d/gu,/(?<!\p{L})(\p{L})[₀-₉ₙ]/gu,/(?<!\p{L})([xyztn])(?!\p{L})/gu];
const symbols=new Map();
function symbolsOf(question){
  const text=String(question?.q??"");
  if(!symbols.has(text)){
    if(symbols.size>200)symbols.clear();
    const found=new Set(USED.flatMap(pattern=>[...text.matchAll(pattern)].map(match=>match[1].toLowerCase())));
    // «f(x)=…»: y é o valor da função.
    if(/\p{L}\s*\(\s*x\s*\)/u.test(text))found.add("y");
    symbols.set(text,found);
  }
  return symbols.get(text);
}
export const usesLetter=(question,letter)=>symbolsOf(question).has(String(letter).toLowerCase());
const nameIn=spec=>{const sides=sidesOf(splitStatements(spec.expected).at(-1)||"");return sides.length>1?sides[0]:null};
const formsFor=(question,spec)=>MATH_ANSWER_FORMS[`${question?.id}/${spec.id}`]||{};
const targetOf=spec=>spec.type==="numeric"?Number(spec.value):spec.type==="fraction"?spec.numerator/spec.denominator:evaluate(sidesOf(splitStatements(spec.expected).at(-1)||"").at(-1));
// O perfil de cada etapa (nomes, tipo, valor), feito uma só vez por etapa.
const profiles=new WeakMap();
function profileOf(question,spec){
  if(!profiles.has(spec))profiles.set(spec,readProfile(question,spec));
  return profiles.get(spec);
}
function readProfile(question,spec){
  const label=unaccented(spec.label).replace(/absc/g,"abc"),kinds=KINDS.filter(kind=>kind.label.test(label)),name=nameIn(spec);
  const names=[name,...(spec.prefixes||[]),...(formsFor(question,spec).names||[]),...(spec.type==="expression"&&name?(spec.accepted||[]).filter(form=>/=/.test(form)).map(form=>sidesOf(form)[0]):[])].filter(Boolean),keys=names.map(keyOf);
  return {names,keys:new Set([...keys,...keys.map(digitsKey)]),kinds,target:targetOf(spec),constant:targetOf(spec)!==null||/∫|\p{Lu}\(\d/u.test(spec.expected),calculated:sidesOf(String(spec.expected)).some(side=>/\d.*[-−+*/×^²³!]|√|\(\d/u.test(side)),type:spec.type,position:(question?.response?.steps||[]).findIndex(other=>other.id===spec.id),words:[...new Set([...(functionOf(question,spec)?.derives?["derivada"]:[]),...wordsOf(spec.label),...names.flatMap(wordsOf),...kinds.flatMap(kind=>kind.words)])]};
}
const ofKind=(profile,key)=>profile.kinds.some(kind=>kind.names.test(key));
// «AB», «|AB|», «d(A,B)» e «dAB»: as letras do segmento. Só com maiúsculas («Δx» e «xv» não são).
function segmentOf(name){
  const text=String(name).replace(/[\u20d6\u20d7→\s|‖ǀ_[\]]/gu,""),found=text.match(/^(\p{Lu}{2})$/u)||text.match(/^[dD]\(?(\p{Lu})[,;]?(\p{Lu})\)?$/u);
  return found&&!/[Δ∆Σ]/u.test(found[0])?found.slice(1).join(""):null;
}
const SIMPLE=/^(\p{L}[\u0302-\u0305]?)('*)(\([^()]*\)|[\p{L}\d]{1,2})?$/u;
// «C» por «C(10)», «mt» por «m», «S» por «S₂₀», «y′» por «f′(2)», «|z₁|» por «|z|».
function variantOf(key,own){
  if(/^\|\p{L}\d\|$/u.test(key)&&key.replace(/\d/,"")===own)return true;
  const [a,b]=[key,own].map(text=>text.match(SIMPLE));
  if(!a||!b||a[2]!==b[2])return false;
  if(a[1]===b[1])return !a[3]||a[3]===b[3]||digitsKey(key)===digitsKey(own)||(!b[3]&&!a[3].startsWith("("));
  return a[1]==="y"&&/^\(/.test(b[3]||"")&&(!a[3]||a[3]===b[3]);
}
// «S₂₁» por «S₂₀», «a₂₀» por «u₁₀», «IC a 96%» por «IC a 95%»: o número do nome é outro.
const figuresIn=key=>(key.match(/\d+(?:,\d+)?/g)||[]).join(";");
const INDEXED=/^\p{L}'*\(?\d+\)?$/u;
function clashes(key,own){
  const typed=figuresIn(key),near=[...own.keys].filter(other=>figuresIn(other)&&(other.replace(/\d+/g,"#")===key.replace(/\d+/g,"#")||(INDEXED.test(other)&&INDEXED.test(key))));
  return !!typed&&near.length>0&&near.every(other=>figuresIn(other)!==typed);
}
const factorial=n=>n>1?n*factorial(n-1):1;
// Quanto vale um nome que é uma conta: «C(5,2)», «tg45», «5% de 1000», «P₄», «⁴A₄», «i−3i».
function valueOfCalculation(key){
  const order=key.match(/^p(\d)$/),arranged=key.match(/^(\d+)a(\d+)$/);
  if(order)return factorial(Number(order[1]));
  if(arranged)return Number(arranged[2])<=Number(arranged[1])?factorial(Number(arranged[1]))/factorial(arranged[1]-arranged[2]):null;
  if(/\d/.test(key)&&/i/.test(key)&&!/[^\di()+*/,^-]/.test(key)){const found=complexOf(key);return found&&near(found[0],0)?found[1]:null}
  return evaluate(key.replace(/(\d%?)de(\d)/g,"$1*$2").replace(/(sen|sin|cos|tan|tg)\(?(\d{2,3})\)?(?![\d°,])/g,"$1($2°)"));
}
// Os integrais que a pergunta já tem («∫₀²(3x²+1)dx»), só com letras, números e sinais.
const integralKey=text=>text.replace(/[^\p{L}\d+*/-]/gu,"");
const integralsIn=question=>[String(question?.q??""),...(question?.response?.steps||[]).map(step=>String(step.expected??""))].flatMap(text=>text.match(/∫[^=∫]*?d\p{L}(?!\p{L})/gu)||[]).map(text=>integralKey(nameKey(text)));
// O valor de «|z|²», «−3cos(α)» ou «1−P(Ā)», com os valores das outras etapas. Uma letra sozinha é um
// nome, não uma conta, e «|x−2|» é uma equação na própria incógnita.
function valueFrom(key,own,profiles){
  if([...own.keys].some(name=>key!==name&&!/[|(]/.test(name)&&new RegExp(`(?<!\\p{L})${name.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")}(?![\\p{L}(])`,"u").test(key)))return null;
  if(!/[-+*/^√(|%]|^(?:p\d|\d+[ac]\d+|(?:sen|sin|cos|tan|tg)\d+°?)$/u.test(key)||/^∫/u.test(key))return null;
  let text=key;
  for(const [name,value] of profiles.flatMap(profile=>profile.target===null||!Number.isFinite(profile.target)?[]:[...profile.keys].map(other=>[other,profile.target])).sort((a,b)=>b[0].length-a[0].length)){
    if(/\p{L}/u.test(name))text=text.replace(new RegExp(`(?<![\\p{L}])${name.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")}(?![\\p{L}\\d(])`,"gu"),`(${value})`);
  }
  return text===key?valueOfCalculation(key):evaluate(text);
}

// ---------- probabilidades ----------
// «P(M/D)» é P(M|D), mas «P(D|M)» não. «P(6)» não é a probabilidade de não sair 6.
const NEGATIVE=/(?<!\p{L})(?:n[ãa]o|nenhum\p{L}*|nunca|sem)(?!\p{L})|[¬~\u0304\u0305]/iu;
function probabilityVerdict(name,spec,own){
  const found=String(name).match(/^\s*p(?:rob(?:abilidade)?)?\s*(?:\((.*)\)|(?:de|do|da)\s+(.+))?\s*$/iu);
  if(!found)return null;
  const given=(found[1]??found[2]??"").trim();
  if(!given)return "same";
  const condition=own.names.map(text=>String(text).match(/^\s*P\s*\(([^|]+)\|([^|]+)\)\s*$/u)).find(Boolean);
  if(condition){
    const [a,b]=condition.slice(1).map(part=>unaccented(part).trim()),parts=given.split(/[|/\\]|\s(?:sabendo|dado|se)\s(?:que\s)?/iu).map(part=>unaccented(part).trim());
    if(parts.length===2)return parts[0].startsWith(a)&&parts[1].startsWith(b)?"same":parts.every(part=>part.length===1)?"other":"unknown";
    return /^[\p{L}\s∩]{1,3}$/u.test(given)?"other":"unknown";
  }
  const described=/\p{L}{2}|\d/u.test(given),negated=NEGATIVE.test(given.normalize("NFD").replace(/[\u0300-\u0303]/g,"")),expected=/n[ãa]o\s|nenhum/iu.test(spec.label||"");
  return described?(negated===expected?"same":"other"):negated&&!expected?"other":"same";
}

// «u₁₀=3+2×9», na etapa da substituição: o nome é o do resultado, que vem numa etapa a seguir.
// «C(5,2)=10»: o nome vem de uma expressão que dá o mesmo valor. «x=2» não é outro nome de f′(x), nem
// «y=2», a assíntota, é o quociente que vale 2.
const sharesQuantity=(own,rival,typed)=>own.type==="expression"&&own.constant&&rival.type!=="expression"&&rival.position>own.position
  ||([own.type,rival.type].includes("expression")&&rival.target!==null&&(own.type==="expression"||rival.calculated)&&[own.target,own.type==="expression"&&own.constant?typed:null].some(value=>value!==null&&near(value,rival.target)));

// ---------- de que fala um nome ----------
// "same": da grandeza pedida; "miscopied": dela, com outro número («S₂₁» por «S₂₀»); "other": da de
// outra etapa; "taken": de outra coisa do enunciado; "unknown": um nome que a pergunta não usa.
function verdictOf(name,spec,question,typed=null){
  const own=profileOf(question,spec),{not}=formsFor(question,spec),key=keyOf(name),plain=unaccented(name);
  if(own.keys.has(key)||own.keys.has(digitsKey(key)))return otherCase(name,own,question)?"taken":"same";
  if(not?.test(plain)||not?.test(key)||/^(?:km|cm|mm|kg)$/.test(key)||(!ofKind(own,key)&&own.kinds.some(kind=>kind.never?.test(key))))return "other";
  const segment=segmentOf(name),mine=own.names.map(segmentOf).filter(Boolean);
  if(segment&&(mine.includes(segment)||own.kinds.some(kind=>kind.names.test("dist"))))return "same";
  // «r²=5» não diz que r=5.
  if([...own.keys].some(other=>key===`${other}^2`)&&own.target!==null&&!near(own.target,own.target**2))return "other";
  const others=(question?.response?.steps||[]).filter(other=>other.id!==spec.id&&["numeric","fraction","expression"].includes(other.type)),rivals=others.map(other=>profileOf(question,other));
  const probability=own.kinds.some(kind=>kind.names.test("prob"))?probabilityVerdict(name,spec,own):null;
  const value=valueFrom(key,own,rivals),agrees=value!==null&&own.target!==null?near(value,own.target):null;
  if(agrees)return "same";
  // «∫f(x)dx=e^x+x²+C», na etapa da primitiva, é a própria primitiva.
  if(/^∫(?![₀-₉_^]).*d\p{L}$/u.test(key)&&/primitiva/i.test(spec.label||""))return "same";
  // «∫x dx=x²/2», na etapa da primitiva, não é o integral definido do enunciado.
  const integrals=/^∫.*d\p{L}$/u.test(key)&&!/primitiva/i.test(spec.label||"")?integralsIn(question):[];
  if(integrals.length)return integrals.includes(integralKey(key))?"same":"miscopied";
  if(clashes(key,own))return "miscopied";
  const rival=rivals.find(profile=>profile.keys.has(key)||profile.keys.has(digitsKey(key)));
  if(rival){
    // «C(5,2)=10» e «u₁₀=3+2×9»: o nome está noutra etapa, mas a grandeza é a mesma.
    if(sharesQuantity(own,rival,typed)||(ofKind(own,key)&&!ofKind(rival,key)))return "same";
    // «n=48»: o «n» da resposta-modelo não está no enunciado, e o aluno não o conhece.
    if(!/^\p{Ll}$/u.test(key)||ofKind(rival,key)||symbolsOf(question).has(key)||wordsIn(question,key))return "other";
  }
  if(probability)return probability;
  if(agrees===false)return "other";
  if(ofKind(own,key))return "same";
  const similar=rivals.filter(profile=>ofKind(profile,key));
  if((!similar.length||own.names.some(other=>keyOf(other)[0]===key[0]&&/\d/.test(other)))&&own.names.some(other=>!segmentOf(other)&&variantOf(key,keyOf(other))))return "same";
  if(similar.length)return similar.some(profile=>sharesQuantity(own,profile,typed))?"same":"other";
  const words=wordsOf(name);
  if(words.length){
    if(OPPOSITE.some(([a,b])=>[[a,b],[b,a]].some(([mine,theirs])=>has(own.words,mine)&&!has(own.words,theirs)&&words.some(word=>sameWord(word,theirs)))))return "other";
    // «soma=25», se a soma é a expressão da etapa anterior: a grandeza é a mesma.
    if(rivals.some(profile=>profile.type==="expression"&&sharesQuantity(own,profile,typed)&&words.some(word=>has(profile.words,word))))return "same";
    // «limite superior», na etapa do limite inferior: decide a palavra que só uma das etapas usa.
    const numeric=rivals.filter(profile=>profile.type!=="expression").flatMap(profile=>profile.words);
    const decisive=words.find(word=>has(own.words,word)!==has(numeric,word));
    if(decisive)return has(own.words,decisive)?"same":"other";
    if(words.some(word=>has(own.words,word)))return "same";
    return words.some(word=>has(QUANTITIES,word))&&!words.some(word=>has(wordsOf(question?.q),word))?"other":"unknown";
  }
  // «cos²α=16/25» não diz quanto é cos α.
  if(/^(?:sen|sin|cos|tan|tg)\^/.test(key)&&![...own.keys].some(other=>/^(?:sen|sin|cos|tan|tg)\^/.test(other)))return "other";
  const functions=[key,...own.keys].map(text=>text.match(/^(?:sen|sin|cos|tan|tg)/)?.[0].replace("sin","sen").replace("tan","tg"));
  if(functions[0]&&functions.slice(1).some(Boolean))return functions.slice(1).includes(functions[0])?"same":"other";
  // «B−A» e «(1,f(1))» são contas que não se leem, não o nome de outra coisa.
  if(/[-+*/^,]/.test(key.replace(/(?<=\p{L}'*)\([^()]*\)|^\||\|$/gu,""))||!/\p{L}/u.test(key.replace(/\([^()]*\)/gu,"")))return "unknown";
  const [symbol]=key.match(/\p{L}/u)||[],used=symbolsOf(question);
  if(symbol&&used.has(symbol))return "taken";
  // «|z|», «Δx» ou «f′(2)» são nomes de coisas concretas: só servem se a etapa pede uma dessas.
  // Numa etapa de expressão, é a expressão que mostra do que se fala («g(x)=x²+1»).
  if(own.type==="expression")return "unknown";
  const inside=text=>text.match(/\(([^()]*)\)$/)?.[1];
  if(/[|'δ∆△]/u.test(key)||inside(key)!==undefined)return !own.names.length||[...own.keys].some(other=>inside(other)===inside(key)&&inside(key)!==undefined&&/'/.test(other)===/'/.test(key))?"unknown":"other";
  // «n=4» por «x=4», se a incógnita do enunciado é x.
  return key.length===1&&[...own.keys].some(other=>other.length===1&&used.has(other))?"other":"unknown";
}
// «f(x)» por «F(x)», se o enunciado usa as duas.
function otherCase(name,own,question){
  const [letter]=String(name).trim(),text=String(question?.q??""),uses=head=>new RegExp(`(?<!\\p{L})${head}\\s*\\(`,"u").test(text);
  return /\p{L}/u.test(letter)&&own.names.every(other=>String(other).trim()[0]!==letter)&&uses(letter)&&own.names.some(other=>String(other).trim()[0].toLowerCase()===letter.toLowerCase()&&uses(String(other).trim()[0]));
}
const wordsIn=(question,letter)=>new RegExp(`(?<!\\p{L})${letter}(?!\\p{L})`,"iu").test((question?.response?.steps||[]).map(step=>step.label).join(" ").replace(/(?<!\p{L})[aeo](?!\p{L})/giu," "));

// O nome que se põe no lugar do do aluno: não serve uma conta («(5/6)⁴=625/1296», «4!=24»).
const ownName=spec=>[nameIn(spec),...(spec.prefixes||[])].find(name=>name&&evaluate(name)===null&&complexOf(name)===null)||null;
const NAMELIKE=/^[|‖]{0,2}\p{L}[\p{L}\p{M}\d₀-₉_'′²³]*(?:\([^()]*\))?[|‖]{0,2}$/u,NEGATION=/(?<!\p{L})(?:n[ãa]o|nunca|nem|sem)(?!\p{L})/iu;

// ---------- voltar a escrever ----------
const WORD="\\p{L}[\\p{L}\\p{M}.'’]*[ºª°]?";
// «Juro: 50 €», «A.V.: x=3», «t: y=2x−1», «P(V): 3/5». Sem contas antes dos dois pontos, para não os
// confundir com uma divisão («16:4», «x²:2»).
const LABELLED=/^([^:=+*/×·√∫<>^[\]{}²³⁰-⁹]*\p{L}[^:=+*/×·√∫<>^[\]{}²³⁰-⁹]*?)\s*:\s*(?=\S)(.+)$/su;
// «a média é 4», «raio 5», «AV x=3», «reta y=2».
const INTRODUCED=new RegExp(`^((?:${WORD}\\s+)*?${WORD})\\s+(?:(?:é|são|vale|d[áa]|fica|será)\\s+(?:igual\\s+a\\s+|de\\s+)?)?(?=[-−+]?[\\d√(|]|\\p{L}\\s*=|\\p{L}['′’]*\\([^()]*\\)\\s*=|[xtne](?:[²³^*/·×]|\\s*[-−+]))(.+)$`,"su");
const FUNCTIONS=/^(?:sen|sin|cos|tg|tan|log|ln|lim|arc\p{L}*|sqrt|raiz|cis|e|ou|se|x|y|z|u|v|de|do|da|em|dos|das)$/iu;
// «x=3 é a assíntota vertical», «4 é o zero de f»: o nome vem depois.
const NAMED_AFTER=new RegExp(`^([^=]*=?[^=]*[\\d)²³}\\]])\\s+(?:é|são)\\s+(?:(?:a|o|as|os|uma?)\\s+)?((?:${WORD}\\s+)*${WORD})$`,"su");
const TOLD=/^((?:[^\d=<>≤≥+*/^√:]*\s)?[^\d=<>≤≥+*/^√:]*\p{L}{3}[^\d=<>≤≥+*/^√:]*)\s(\p{L}\s*=\s*[-−]?\d+(?:[.,/]\d+)?)$/u;
// «Resposta: 1403», na última etapa.
const ANSWER=/^(?:r|resp|resposta|resultado|resultado final|conclus[ãa]o)\.?$/iu;
const APPROXIMATE=/^(?:≈|(?:aproximadamente|cerca de|aprox\.?)(?=\s))\s*(?=[-−+]?\d)/iu;
// Depois do número: «10 comissões», «2 u.a.», «5 bolas». Uma unidade de medida não é um nome.
const COUNTED=new RegExp(`^(.*[\\d)])\\s*((?:${WORD}|u²)(?:\\s+${WORD})*)$`,"su");
const MEASURES=/^(?:€|euros?|eur|cêntimos?|[cmdkh]?m[²³]?|metros?|\p{L}+[íi]metros?|quil[óo]metros?|s|seg|segundos?|min|minutos?|h|horas?|anos?|dias?|m[eê]s(?:es)?|[mk]?g|gramas?|quilos?|quilogramas?|[mcd]?l|litros?|graus?|rad|radianos?|n|j|v|w|pa|k|e|i|π|x|y|z|t|c)$/iu;
const UNIT=/\s*(?:€|°|%|m\/s|km\/h|[\p{L}]+[²³]?)$/u;
const AREA=/^(?:u\.?\s*a\.?|u²|unidades? (?:de [áa]rea|quadradas?))$/iu,LENGTH=/^(?:u\.?\s*c\.?|unidades?(?: de comprimento)?)$/iu;
const decimalText=value=>String(Math.round(value*1e9)/1e9).replace("-","−").replace(".",",");

function withoutNoun(text,spec,question){
  const found=text.match(COUNTED);
  if(!found||spec.type==="expression")return text;
  const noun=found[2].trim(),label=unaccented(spec.label);
  if(AREA.test(noun))return /area|integral/.test(label)?found[1]:text;
  if(LENGTH.test(noun))return /distancia|comprimento|raio|norma|altura/.test(label)?found[1]:text;
  // «−2i», na soma dos coeficientes de i.
  if(noun==="i"&&/coeficientes de i/.test(label))return isPlainNumber(sidesOf(found[1]).at(-1))?found[1]:text;
  const words=noun.split(/\s+/);
  if(MEASURES.test(words[0])||(words[0].length<3&&words[0]!=="u")||words.some(word=>/^(?:sen|sin|cos|tg|tan|log|ln|ou|se)$/iu.test(word)))return text;
  return ["other","taken"].includes(verdictOf(noun,spec,question))?text:found[1];
}
// «20 cm», quando a altura vem em metros: o número está certo e a unidade não.
const PHYSICAL=/^(.*\d)\s*(€|euros?|[cmdkh]?m[²³]?|metros|cent[íi]metros|quil[óo]metros|m\/s|km\/h|s|segundos|min|minutos|h|horas|anos|meses|dias|[mk]?g|gramas|litros?)$/su;
// «60%» por 3/5 e «1/4» por 0,25: o mesmo número, se a etapa não pedir outra forma.
function sameQuantity(text,spec){
  const last=sidesOf(text).at(-1),value=evaluate(last);
  if(value===null||spec.type==="expression"||/%/.test(String(spec.expected)))return text;
  const percent=/%\s*$/.test(last),fraction=spec.type==="numeric"&&isPlainFraction(last)&&!Number.isInteger(value)&&!spec.rounding;
  return percent||fraction?text.slice(0,text.lastIndexOf(last))+decimalText(value):text;
}
const hasWorking=(rest,numeric)=>numeric?rest.length>1||!(isPlainNumber(rest[0].replace(UNIT,""))||isPlainFraction(rest[0])):!isFinal(rest.at(-1))&&!isPlainNumber(rest.at(-1));
// «O mínimo de f é −3 e é atingido em x=2»: uma frase, não um nome.
const SENTENCE=/(?<!\p{L})(?:é|são|tem|está|fica|vale|em|se|quando|porque)(?!\p{L})/iu;
// «x=0 ou x=2»: duas respostas.
const CHOICES=/=[^=]*(?:∨|\s(?:ou|v)\s|(?<=[\d)])(?:ou|e)(?=\p{L}\s*=))/iu;
// Uma afirmação com o nome que a etapa espera. Devolve {text} e, se o nome é de outra coisa, também
// `misnamed`; null se fala de outra etapa.
function rename(statement,spec,question,{boxed,nameOptional}){
  const numeric=spec.type!=="expression",wanted=ownName(spec);
  const usable=verdict=>verdict==="same"||(boxed&&verdict==="unknown");
  let text=statement.trim().replace(APPROXIMATE,"").replace(NAMED_AFTER,"$2: $1"),misnamed=null;
  if(profileOf(question,spec).position===(question.response?.steps||[]).length-1||boxed)text=text.replace(/^([^:]+?)\s*:\s*(?=\S)/u,(match,label)=>ANSWER.test(label.trim())?"":match);
  const labelled=text.match(LABELLED);
  if(labelled&&!/^[xy]$/i.test(labelled[1].trim())&&(labelled[1].trim().length>1||labelled[2].includes("="))){
    const [,label,rest]=labelled,verdict=verdictOf(label,spec,question);
    if(verdict==="other"||(NEGATION.test(label)&&verdict!=="same")||(!boxed&&verdict!=="same"&&!rest.includes("=")))return null;
    text=rest.includes("=")||!numeric?rest:`${label}=${rest}`;
  }
  // «O denominador anula-se em x=3», «o que dá x=4»: uma frase que acaba na resposta.
  const told=text.match(TOLD);
  if(told&&!NEGATION.test(told[1])&&!/^(?:sen|sin|cos|tg|tan|log|ln|lim|arc\p{L}*)$/iu.test(told[1].trim().split(/\s+/).at(-1))&&profileOf(question,spec).keys.has(keyOf(sidesOf(told[2])[0]))&&verdictOf(told[1],spec,question)!=="other")text=told[2];
  const introduced=text.match(INTRODUCED);
  // «A escala multiplica a área por 2×3=6»: 6 é o fator, e não a área.
  if(introduced&&/(?<!\p{L})(?:multiplic|divid|aument|diminu|reduz)\p{L}*(?:\s[^=]*)?\spor$/iu.test(introduced[1]))return numeric?null:{text};
  if(introduced&&(!introduced[2].includes("=")||NAMELIKE.test(sidesOf(introduced[2])[0])||evaluate(sidesOf(introduced[2])[0])!==null)&&(!introduced[1].split(/\s+/).some(word=>FUNCTIONS.test(word))||/^(?:uma?\s+|a\s+)?(?:primitiva|derivada)\s+de\s/iu.test(introduced[1]))&&!(text.includes("=")&&!profileOf(question,spec).keys.has(keyOf(sidesOf(introduced[2])[0]))&&verdictOf(sidesOf(text)[0],spec,question)==="same")){
    const verdict=verdictOf(introduced[1],spec,question);
    if(verdict==="other"||NEGATION.test(introduced[0].slice(0,-introduced[2].length))||(!boxed&&verdict!=="same"))return null;
    text=introduced[2];
  }
  const physical=numeric&&boxed?text.match(PHYSICAL):null,unit=physical&&!(spec.optionalUnits||[]).includes(physical[2])?{typed:physical[2],meant:(spec.optionalUnits||[])[0]||""}:null;
  if(unit){
    const found=rename(physical[1],spec,question,{boxed,nameOptional});
    return found?{...found,unit}:null;
  }
  const kept=sameQuantity(withoutNoun(text.replace(APPROXIMATE,""),spec,question),spec);
  // «P(5)≈1403» diz quanto vale P(5); «2×1,5≈3» é uma conta.
  text=kept.replace(/^([^=≈<>]*\p{L}[^=≈<>]*)≈/u,"$1=");
  const [spoken,...rest]=sidesOf(text),first=spoken.match(/^[^-−+*/×·^]*\p{L}{3}[^-−+*/×·^]*\s(\p{L}['′’]*\s*\(\s*[\p{Ll}\d]+\s*\)\s*)$/u)?.[1]||spoken;
  // «x=0, x=2» são duas igualdades: não há um só nome.
  if(!rest.length||!/\p{L}|[#∫∆△|‖]/u.test(first)||splitStatements(text).length>1||CHOICES.test(text)||SENTENCE.test(first))return {text};
  // «S={4}» diz que x=4; noutra etapa, um conjunto não é um número.
  const only=rest.at(-1).match(/^\{([^{};]+)\}$/u);
  if(numeric&&only){
    if(!profileOf(question,spec).kinds.some(kind=>kind.names.test("x")))return {text};
    return rename(`${wanted||"x"}=${only[1]}`,spec,question,{boxed,nameOptional});
  }
  // «|u|=|v|=3»: um nome a mais, da mesma grandeza.
  while(rest.length>1&&NAMELIKE.test(rest[0])&&evaluate(rest[0])===null&&verdictOf(rest[0],spec,question)==="same")rest.shift();
  const answer=rest.join("=");
  if(numeric&&evaluate(rest.at(-1).replace(UNIT,""))===null)return {text};
  // Os nomes de um conjunto-solução («C.S.={2}») leem-se em answerShapes.js.
  if(!numeric&&(!nameOptional||/\{[^{}]*\}$/u.test(spec.expected)||(wanted&&keyOf(wanted)===keyOf(first))))return {text};
  // Em várias linhas, «P(5)» pode ser o valor antes e depois de arredondar: fica como está. Numa caixa,
  // não se mexe num nome que a etapa já conhece.
  // «A e B trocam: 2», «falta: 8»: por palavras, só pode ser desta etapa.
  if(!boxed&&wanted&&/\p{L}{3}/u.test(first)&&(formsFor(question,spec).names||[]).some(name=>keyOf(name)===keyOf(first)))return {text:`${wanted}=${answer}`};
  if(!boxed&&profileOf(question,spec).keys.has(keyOf(first)))return {text:kept};
  if([nameIn(spec),...(spec.prefixes||[])].some(name=>name&&nameKey(name)===nameKey(first)))return {text:`${first}=${answer}`};
  const verdict=verdictOf(first,spec,question,evaluate(rest.at(-1)));
  // «r²=25» e «3x=12» são equações na grandeza, não outro nome dela.
  const outside=first.trim().replace(/\([^()]*\)/g,"");
  if(verdict!=="same"&&(/[-−+*/^×·√²³⁴-⁹]|^\d/u.test(outside)||!/\p{L}|[#∫|‖]/u.test(outside.replace(/^(?:sqrt|raiz|abs|sen|sin|cos|tan|tg|ln|log)$/iu,""))))return {text};
  if(verdict==="other"||verdict==="taken"){
    // Só com trabalho à vista: «f(2)=3×4−2=10» é f′(2) mal escrito; «f(2)=10» é falso e mais nada.
    if(!boxed||!hasWorking(rest,numeric))return null;
    misnamed={typed:first,meant:wanted||""};
  }else if(!usable(verdict))return null;
  return {text:wanted?`${wanted}=${answer}`:answer,...(misnamed?{misnamed}:{}),letter:/^\p{L}$/u.test(first.trim())?first.trim():null};
}
// «x=3 é assíntota vertical» fala dessa etapa, e não do zero do denominador, que também é x=3.
export function speaksOf(text,spec,other){
  const [words,mine,theirs]=[wordsOf(text),wordsOf(spec.label),wordsOf(other.label)];
  return words.some(word=>has(theirs,word)&&!has(mine,word))&&!words.some(word=>has(mine,word)&&!has(theirs,word))?other.id:spec.id;
}
// O aluno diz que é a derivada pedida, mesmo sem a plica («f(x)=3x²+2» por f′(x))?
export function namesDerivative(spec,name){
  const own=nameIn(spec),bare=text=>String(text).replace(/['′’´\s]/g,"");
  return /['′’´]\s*(?:\(\s*\p{L}\s*\)|$)|^\s*d\p{L}?\s*\/\s*d\p{L}/u.test(name)||(!!own&&bare(own)===bare(name))||ofKind(profileOf(spec.asked,spec),keyOf(name));
}
// A resposta com os nomes que a etapa espera: {text, misnamed, unit}. null quando não há outra leitura.
export function renamedAnswer(spec,value,{boxed=true,nameOptional=false}={}){
  const question=spec.asked;
  if(!question||!["numeric","fraction","expression"].includes(spec.type)||String(value??"").length>600)return null;
  const pieces=tidyWriting(value).split(/(\s*(?:\r?\n|⇔|⇒|<=>|=>)\s*)/u);
  let misnamed=null,letter=null,unit=null;
  for(let index=0;index<pieces.length;index+=2){
    if(!pieces[index].trim())continue;
    const found=rename(pieces[index],spec,question,{boxed,nameOptional});
    if(!found)return null;
    misnamed||=found.misnamed;
    unit||=found.unit;
    letter||=found.letter;
    pieces[index]=found.text;
  }
  // «1=x/20 ⇔ x=20», se a altura se chama h: a letra é a mesma em toda a resolução.
  const wanted=ownName(spec);
  if(letter&&wanted&&/^\p{L}$/u.test(wanted)&&letter!==wanted)for(let index=0;index<pieces.length;index+=2)pieces[index]=pieces[index].replace(new RegExp(`(?<![\\p{L}'])${letter}(?![\\p{L}(])`,"gu"),wanted);
  const text=pieces.join("");
  return text.trim()&&text!==String(value)?{text,...(misnamed?{misnamed}:{}),...(unit?{unit}:{})}:null;
}
// Uma resposta que a lista de app/data/mathAnswerForms.js já prevê: {same}, {lacks, onlyLast}, {rule} ou null.
// «C(5,2)=12»: a expressão está certa; o valor é da etapa seguinte.
// `write`: as escritas equivalentes de um texto.
function factorsIn(text){
  const list=String(text).replace(/^[^=]*=/u,"").replace(/^\s*\p{L}{3,}[^:]*:/u,"").replace(/[()\s;,×·*]|(?<!\p{L})e(?!\p{L})/gu," ").replace(/\s*([-−–+])\s*/gu,"$1").trim().split(/\s+/u);
  return list.length>1&&list.every(part=>/^x[-−–+]\d+$/u.test(part))?list.map(part=>part.replace(/[−–]/gu,"-")).sort().join(" "):null;
}
export function otherForm(spec,value,write){
  const {also=[],almost=[],half=[],rule=[]}=formsFor(spec.question,spec);
  if(!also.length&&!almost.length&&!half.length&&!rule.length)return null;
  const text=tidyWriting(value),written=write(text),matches=form=>write(form).some(other=>written.includes(other));
  // «5C2=10»: um dos membros é a resposta e os outros valem o mesmo.
  const sides=sidesOf(text),values=sides.map(side=>evaluate(side));
  const chained=sides.length>1&&!values.includes(null)&&values.every(other=>near(other,values[0]))&&sides.some(side=>also.some(form=>write(form).some(other=>write(side).includes(other))));
  const opens=spec.type==="expression"&&sides.length>1&&!isPlainNumber(sides[0])&&values.slice(1).every(other=>other!==null)&&also.some(form=>!form.includes("=")&&write(form).some(other=>write(sides[0]).includes(other)));
  if(chained||opens||also.some(matches))return {same:true};
  // «r²=(5−2)²+(3+1)²=25» é «r²=25», com as contas pelo meio.
  const ends=sides.length>2&&values[0]===null&&values.slice(1).every(other=>other!==null&&near(other,values.at(-1)))?write(`${sides[0]}=${sides.at(-1)}`):[],ending=form=>write(form).some(other=>ends.includes(other));
  const found=almost.find(([form])=>matches(form)||ending(form))||half.find(([form])=>matches(form)||ending(form));
  // «(x−2)(x−3)(x−1)» e «x−1, x−2 e x−3»: os mesmos fatores, por qualquer ordem.
  const factors=factorsIn(text),broken=found?null:rule.find(([form])=>matches(form)||(factors&&factors===factorsIn(form)));
  return found?{lacks:found[1],onlyLast:almost.includes(found)}:broken?{rule:broken[1]}:null;
}
// O nome da resposta é o de outra grandeza? {typed, meant, working} ou null. Serve para não aceitar
// «P(6)=5/6» por «não sair 6», nem «f(x)=e^x+x²+C» por F(x).
export function misnaming(spec,value,nameOptional){
  // «O juro é … = 50 €. O montante é … = 1050 €.»: o nome é o da última frase.
  const question=spec.asked,statements=splitStatements(sentencesIn(value).at(-1)||""),[named,...rest]=sidesOf(statements.at(-1)||""),first=named.replace(/^[^:]*\p{L}[^:]*:\s*(?=\p{L}|[|‖∫√])/u,"");
  if(!question||statements.length!==1||!rest.length||!/\p{L}|[#∫|‖]/u.test(first)||/[<>≤≥∈;∨]/u.test(statements[0]))return null;
  const numeric=spec.type!=="expression",wanted=nameIn(spec);
  if(!numeric&&!nameOptional)return null;
  const verdict=verdictOf(first,spec,question,evaluate(rest.at(-1)));
  if(verdict==="miscopied")return {typed:first,meant:wanted||"",copied:true};
  if(verdict!=="other"&&!(verdict==="taken"&&(numeric||wanted)))return null;
  // «C(6,2)=10»: o nome é uma conta, e não dá isto.
  const key=keyOf(first),worth=/[-+*/^√(%]|^(?:p\d|\d+[ac]\d+)/u.test(key)?valueOfCalculation(key):null;
  const rival=(question.response?.steps||[]).some(other=>other.id!==spec.id&&nameIn(other)&&keyOf(nameIn(other))===key);
  return {typed:first,meant:wanted||"",working:hasWorking(rest,numeric),...(worth!==null&&!rival?{value:worth,answer:rest.at(-1)}:{})};
}
