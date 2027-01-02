// Uma resposta escrita no telemóvel, com palavras e sinais que toda a gente percebe, passada para escrita
// matemática antes de ser corrigida: «1000 x 1,07⁵», «3.2²−2=10», «raiz de 25», «é menor que 2».
//
// Só entra aqui o que não muda o que lá está. Um nome, uma unidade ou uma frase leem-se à parte
// (answerNames.js, answerSentences.js).
import {sidesOf,splitStatements} from "./mathWriting.js";
import {evaluate,near} from "./stepValues.js";

const POWER="[²³⁴⁵⁶⁷⁸⁹^]";
const PAIR="\\(\\s*[-−]?\\d+(?:\\s*[,;]\\s*[-−]?\\d+){1,2}\\s*\\)";
const RULES=[
  // «1) 3x−12=0», «2. x=4», «• Δy=2»: o número da linha não faz parte da conta.
  [/^[ \t]*(?:\(?(?:\d{1,2}[.ºª°]?|[a-h])\)|\d{1,2}\.(?=[ \t]+\S)|\d{1,2}[.]?[ºª°][ \t]*(?:passo|etapa)?[ \t]*[:)-]|[•▪◦➔➤✓])[ \t]*(?=\S)/gmu,""],
  // «A.V.: x=3», «C.S.={2}»; «x+3 para x≠3»: a condição não faz parte da expressão
  [/(?<!\p{L})([ACD])\.[ \t]?([VHOSE])\.(?!\p{L})(?=([ \t]+\p{L}{2,}(?![ \t]*[=:]))?)/gu,(match,a,b,next)=>`${a}${b}${next?".":""}`],
  [/(?<=\p{L}[ \t]*[-−+][ \t]*\d+|\d\p{L})[ \t]*,?[ \t]+(?:para|com|se)[ \t]+(?:todo[ \t]+(?:o[ \t]+)?)?x[ \t]*(?:≠|!=)[ \t]*[-−]?\d+/gu,""],
  // «∫ de 0 a 2 de x dx», «o vetor AB tem coordenadas (3,4)»
  [/∫[ \t]+de[ \t]+([-−]?\d+)[ \t]+a[ \t]+([-−]?\d+)[ \t]+de[ \t]+/gu,"∫_$1^$2 "],
  [/(?<!\p{L})(?:(?:o|a)[ \t]+)?(?:vetor|ponto|v[ée]rtice|baricentro|centro)[ \t]+(\p{Lu}{1,2})[ \t]+(?:tem[ \t]+(?:de[ \t]+)?coordenadas|é[ \t]+(?:igual[ \t]+a[ \t]+)?|é[ \t]+dado[ \t]+por)[ \t]*:?[ \t]*(?=\()/giu,"$1="],
  // «Mínimo em x=2: 2−2ln 2», «75±1,96×12/8=75±2,94», «de 72,06 a 77,94»
  [/^[ \t]*(?:o[ \t]+)?(m[íi]nimo|m[áa]ximo)[ \t]+(?:em|para|quando)[ \t]+x[ \t]*=[ \t]*([-−]?\d+(?:[.,]\d+)?)[ \t]*[:,][ \t]*(?=[^\n]*(?:ln|log|√|e|\/))(?![-−]?\d+(?:[.,]\d+)?[ \t]*$)/gimu,"x=$2\nf($2)="],
  [/([-−]?\d+(?:[.,]\d+)?)[ \t]*±[ \t]*([^=\n;]+?)[ \t]*=[ \t]*\1[ \t]*±[ \t]*(\d+(?:[.,]\d+)?)/gu,"$2=$3"],
  // abreviaturas de quem escreve depressa
  [/(?<![\p{L}\d])pq(?![\p{L}\d])/giu,"porque"],[/(?<![\p{L}\d])qd(?![\p{L}\d])/giu,"quando"],[/(?<![\p{L}\d/])p\/(?=[ \t]*\p{L})/giu,"para "],[/(?<![\p{L}\d/])c\/(?=[ \t]*\p{L}{2})/giu,"com "],
  [/(?<!\p{L})m[íi]n\.?(?=[ \t]*(?::|=[^\n=;]*\s(?:em|para|quando)\s))/giu,"mínimo"],[/(?<!\p{L})m[áa]x\.?(?=[ \t]*(?::|=[^\n=;]*\s(?:em|para|quando)\s|f[ \t]*\())/giu,"máximo"],
  // «k=0: π/6 e 5π/6»
  [/^[ \t]*(?:para[ \t]+|com[ \t]+|se[ \t]+)?k[ \t]*=[ \t]*[-−]?\d+[ \t]*(?::|,|→|->|⇒|=>|(?=[ \t]+(?:[oa]s?|temos|d[áa]|fica|vem|obt[ée]m-se)[ \t]))[ \t]*/gimu,""],
  // «A/1=4800, A/2=2400, A/3=1600»: os quocientes de uma lista
  [/(?<![\p{L}\d])(\p{Lu})[ \t]*[/:÷][ \t]*1[ \t]*=[ \t]*\d(?:[\d.]*\d)?(?:[ \t]*[,;|]?\s*(?:e[ \t]+)?\1[ \t]*[/:÷][ \t]*\d[ \t]*=[ \t]*\d(?:[\d.]*\d)?)*/gu,(match,list)=>`${list}: ${[...match.matchAll(/=[ \t]*(\d[\d.]*\d|\d)/gu)].map(([,value])=>value).join(", ")}`],
  // «4800 | 2400 | 1600», «(2,−1).(3,4)=6−4»
  [/(?<=\d)[ \t]*\|[ \t]*(?=\d)/gu,"; "],
  [new RegExp(`(u[ \\t]*[·.][ \\t]*v[ \\t]*=[ \\t]*)?(${PAIR})[ \\t]*[.·•∙⋅*×][ \\t]*(${PAIR})(?=[ \\t]*=)`,"gu"),(match,name,first,second,offset,text)=>{
    const [u,v]=[first,second].map(pair=>pair.replace(/[()\s]/gu,"").split(/[,;]/u)),shown=(number,after)=>after&&/^[-−]/u.test(number)?`(${number})`:number;
    // «(2,−1)·(3,4)=10»: sem as contas à vista, e com o resultado errado, não se sabe o que foi multiplicado.
    const product=u.reduce((sum,number,index)=>sum+Number(number.replace("−","-"))*Number(v[index]?.replace("−","-")),0),[,result]=text.slice(offset+match.length).match(/^[ \t]*=[ \t]*([-−]?\d+(?:[.,]\d+)?)(?![ \t]*[-−+*/×·:^²³⁴(√\d])/u)||[];
    return u.length===v.length&&(result===undefined||Number(result.replace("−","-").replace(",","."))===product)?`u·v=${u.map((number,index)=>`${shown(number,index)}×${shown(v[index],true)}`).join("+")}`:`${name||""}u·v`;
  }],
  // «x=π/6 (1.º Q)», «1402,55…»
  [/[ \t]*\(\s*\d\s*\.?\s*[ºo°]?\s*(?:Q|quadrante)\s*\)/giu,""],
  [/(\d)[ \t]*(?:\.{3}|…)/gu,"$1"],
  [/(?<=[\d)])[ \t]+(?:que[ \t]+é[ \t]+)?(?:aproximadamente|aprox\.?|mais ou menos|cerca de)[ \t]+(?=\d)/giu," ≈ "],
  // contas por palavras
  [/(?<=[\d)%€])[ \t]+vezes[ \t]+(?=[\d(√])/giu," × "],
  [/(?<=[\d)%€])[ \t]+(?:a[ \t]+dividir|dividid[oa]s?)[ \t]+por[ \t]+(?=[\d(√])/giu," / "],
  [/(?<!\p{L})raiz(?:[ \t]+quadrada)?(?:[ \t]+de)?[ \t]*(?=[\d(])/giu,"√"],
  // «1,41²=1,9881 é menor que 2»: depois de uma conta. «√2 é maior que 1,41 e menor que 1,42» é uma frase.
  [/(?<==[^\n=]*[\d)²³])[ \t]*,?[ \t]+(?:que[ \t]+)?é[ \t]+menor[ \t]+(?:do[ \t]+)?que[ \t]+(?=[\d(√])/giu," < "],
  [/(?<==[^\n=]*[\d)²³])[ \t]*,?[ \t]+(?:que[ \t]+)?é[ \t]+maior[ \t]+(?:do[ \t]+)?que[ \t]+(?=[\d(√])/giu," > "],
  // «5% de 1000 € são 50 €» é uma igualdade; «2x=x² dá x=0» é uma equação resolvida.
  [/(\d[ \t]*%[ \t]*de[ \t]+\d[\d.,]*[ \t]*(?:€|euros?)?)[ \t]+(?:s[ãa]o|é|d[áa]|d[ãa]o)[ \t]+(?=\d)/giu,"$1 = "],
  [/(\d[ \t]*%)[ \t]*de[ \t]+(?=\d[\d.,]*[ \t]*(?:€|euros?)?[ \t]*=)/giu,"$1×"],
  [/(?<=[\d)²³]|\d\p{Ll})[ \t]+(?:d[áa]|dando|obt[ée]m-se|obtenho|vem)[ \t]+(?=\p{Ll}[ \t]*=)/gu," ⇔ "],
  // «Primitiva de 2x−x²: x²−x³/3»: o nome não faz parte da resposta.
  [/^[ \t]*(?:(?:uma|a)[ \t]+)?(?:primitivas?|derivadas?)[ \t]+d[eoa][ \t]+(?:(?![.,;][ \t]|[ \t]é[ \t])[^:\n=])*:[ \t]*/gimu,""],
  [/^[ \t]*(?:uma|a)[ \t]+primitiva[ \t]+(?:que|com|pedida)[^:\n=]*?[ \t]+é[ \t]+(?=[-−(]?(?:\d|\p{L}(?!\p{L})))/gimu,""],
  // «x=arcsen(1/2)=π/6», «1000(1,07)⁵», «2[cos θ+i sen θ]», «Total 48»
  // «a=arccos(4/9)=63,6°»: essa letra é o nome do ângulo.
  [/(?<!\p{L})[a-c](?=[ \t]*=[ \t]*(?:arc[ \t]*(?:sen|sin|cos|tg|tan)|(?:cos|sen|sin|tg|tan)[ \t]*(?:⁻¹|\^\(?[-−]1)))/gu,"α"],
  [/=[ \t]*arc(?:sen|sin|cos|tg|tan)[ \t]*\((?:[^()]|\([^()]*\))*\)[ \t]*(?=[=≈])/giu,""],
  [new RegExp(`(?<=\\d)[ \\t]*\\((\\d+[.,]\\d+)\\)(?=${POWER})`,"gu"),"×$1"],
  [/\[([ \t]*cos[^[\]\n]*)\]/giu,"($1)"],
  [/(^|[.;,][ \t]+)[ \t]*(?:o[ \t]+)?total[ \t]*(?:(?:=|:|é)[ \t]*)?(?=\d)/gimu,"$1"],
  // «O elemento 11 de RC é 0×1+(−1)×0=0 e o de CR é 1×0+2×1=2»
  [/(?:\bo[ \t]+)?elemento[ \t]+(?:da[ \t]+)?(?:\(?1[ \t]*[,;]?[ \t]*1\)?|a₁₁|a11|(?:1\.?ª?[ \t]*)?linha[ \t]*1?[ \t]*(?:,|e)?[ \t]*(?:1\.?ª?[ \t]*)?coluna[ \t]*1?)[ \t]+d[eoa][ \t]+(?:produto[ \t]+)?\(?(\p{Lu})[ \t]*[×x*·]?[ \t]*(\p{Lu})\)?[ \t]*(?:é|=|:|d[áa])[ \t]*([^\n]*)/giu,(match,a,b,rest)=>`(${a}${b})11=${rest.replace(/[ \t]*,?[ \t]+e[ \t]+o[ \t]+d[eoa][ \t]+\(?(\p{Lu})[ \t]*[×x*·]?[ \t]*(\p{Lu})\)?[ \t]*(?:é|=|:|d[áa])[ \t]*/iu,(found,c,d)=>`\n(${c}${d})11=`)}`],
  // «1000×(1,07)⁵»: o parêntese à volta de um número só não faz nada.
  [new RegExp(`(?<![\\p{L}\\d)²³][ \\t]*)\\((\\d+(?:[.,]\\d+)?)\\)(?=${POWER})`,"gu"),"$1"],
  // «eˣ», «cos⁻¹(4/9)»
  [/(?<!\p{L})e⁻ˣ/gu,"e^(-x)"],[/(?<!\p{L})eˣ/gu,"e^x"],
  [/(?<!\p{L})(cos|sen|sin|tg|tan)[ \t]*(?:⁻¹|\^\(?[-−]1\)?)/giu,(match,name)=>`arc${name}`],
  // «Em [0, 2π]: x=π/6 ou x=5π/6»
  [/^[ \t]*(?:em|no intervalo)[ \t]*[[\]][^\n:]*[[\]][ \t]*:[ \t]*/gimu,""],
  // «x²/2 entre 0 e 1», «50 € de juro», «resultado 3−2i», «min f(2)=−4»
  [/(\[[^[\]\n]*\p{L}[^[\]\n]*\])[ \t]+(?:entre|de)[ \t]+([-−]?\d+)[ \t]+(?:e|a)[ \t]+([-−]?\d+)(?=[ \t]*(?:=|$|[,;.][ \t]))/gmu,"$1_$2^$3"],
  [/^((?:(?!\p{L}{3})[^\n=:%±])*?\p{L}(?:(?!\p{L}{3})[^\n=:%±])*?)[ \t]+(?:entre|de)[ \t]+([-−]?\d+)[ \t]+(?:e|a)[ \t]+([-−]?\d+)(?=[ \t]*(?:=|$|[,;.][ \t]))/gmu,(match,inside,from,to)=>`[${inside.replace(/^\[(.*)\]$/u,"$1")}]_${from}^${to}`],
  [/(=[ \t]*\d[\d.,]*[ \t]*(?:€|euros?))[ \t]+(?:de|no|ao)[ \t]+\p{L}[^\n=\d]*$/gmiu,"$1"],
  [/^[ \t]*(?:o[ \t]+)?resultado[ \t]+(?:é[ \t]+)?(?=[-−\d(])/gmiu,""],
  [/(?<!\p{L})min\.?(?=[ \t]*f[ \t]*\()/giu,"mínimo"],
  // «x=8+1=9 ∈ D»: o valor e a condição.
  [/(=[ \t]*)([-−]?\d+(?:[.,]\d+)?)[ \t]*(∈[ \t]*(?:D\p{L}?|dom[íi]nio|\][^\n]*\[)|(?:que[ \t]+)?(?:pertence|est[áa])[ \t]+(?:ao|no)[ \t]+dom[íi]nio)(?=[ \t]*(?:$|[.,;]))/gmiu,"$1$2\n$2 $3"],
  // «1,5 . 10», «3(x²+1)² . 2x»: com um espaço de cada lado, o ponto é um sinal de vezes.
  [/(?<=[\d)²³⁴⁵])[ \t]+\.[ \t]+(?=[\d(√]|\p{Ll}(?!\p{L}))/gu,"×"],
  // «[1×2+2×1  1×0+2×2]=[4 4]»: uma linha de uma matriz, só com espaços.
  [/\[([^[\],;=\n]+)\](?![ \t]*[_₀-₉^⁰¹²])/gu,(match,inside)=>{const parts=inside.trim().split(/\s+/);return parts.length>1&&parts.every(part=>evaluate(part)!==null)?`[${parts.join(", ")}]`:match}],
  // «AB(4−1; 6−2)=(3; 4)»: o nome encostado às coordenadas.
  // «C(−1, 3)=(5, 3)»: com outras coordenadas, é a matriz C vezes essa coluna.
  [/(?<!\p{L})(\p{Lu}{1,2})[ \t]*(\((?:[^()\n]|\([^()\n]*\))*[;,](?:[^()\n]|\([^()\n]*\))*\))(?=[ \t]*=[ \t]*(\((?:[^()\n]|\([^()\n]*\))*[;,](?:[^()\n]|\([^()\n]*\))*\)))/gu,(match,name,first,second)=>{
    const [a,b]=[first,second].map(pair=>pair.slice(1,-1).split(pair.includes(";")?";":",").map(part=>evaluate(part)));
    return a.length===b.length&&a.length>1&&!a.includes(null)&&!b.includes(null)&&a.some((value,index)=>!near(value,b[index]))?`${name}×${first}`:`${name}=${first}`;
  }],
  // «4 e zero de f», «as solucoes sao»: sem acentos
  [/(?<=[\d)²³])[ \t]+e[ \t]+(?=(?:[oa][ \t]+)?(?:zero|raiz|solu[çc][ãa]o|m[íi]nimo|m[áa]ximo|declive|m[ée]dia|ass[íi]ntota|resultado|primitiva|derivada)(?!\p{L}|[ \t]*(?:é|=|:|vale|d[áa]|fica|tem|d[eoa]s?[ \t]+\p{L}+[ \t]*(?:é|=|:))))/giu," é "],
  [/(?<!\p{L})sao(?!\p{L})/gu,"são"],[/(?<!\p{L})nao(?!\p{L})/gu,"não"],[/(?<!\p{L})entao(?!\p{L})/gu,"então"],
  // «as soluções em [0,2π] são π/6 e 5π/6»
  [/(solu[çc][õo]es|zeros)[ \t]+(?:em|no[ \t]+intervalo|de|pertencentes[ \t]+a)[ \t]+[[\]][^\n[\]]*[[\]]/giu,"$1"],
  // «média 16×4=64»: falta só o sinal de igual
  [/(?<=^|[\n;,.][ \t]*)((?:[oa][ \t]+)?(?:m[ée]dia|soma|total|declive|dist[âa]ncia|raio|m[óo]dulo|[áa]rea|altura|juros?|montante|capital|probabilidade|velocidade|margem(?:[ \t]+de[ \t]+erro)?|erro[ \t]+padr[ãa]o|raz[ãa]o|norma|comprimento|pre[çc]o|custo))[ \t]+(?=\d[^\n=:;]*[×+−*/-][^\n=:;]*=)/gimu,"$1 = "],
  // «x−2=1 x=3»: duas igualdades, só com um espaço entre elas
  [/(=[ \t]*[-−]?\d+(?:[.,/]\d+)?)[ \t]+(?=\p{L}[ \t]*=)/gu,"$1 ⇔ "],
  // outra frase na mesma linha
  [/[ \t]+(?=(?:R|Resp|Resposta)[ \t]*:)/gu,"\n"],
  [/(?<=[\d€])[ \t]+\/[ \t]+(?=\p{Lu}[ \t]*=)/gu,"\n"],
  // «soma: 2+4+4+6=16 / observações: 4 / média: 16/4=4»
  [/(?<=[\d€)i])[ \t]+[/|][ \t]+(?=\p{L}{2,}[\p{L}\d .º]*[:=])/gu,"\n"]
];
// «3.2²−2=3.4−2=10»: em Portugal a vírgula é que é decimal, mas há quem escreva «1.41». Decide a conta: o
// ponto é um sinal de vezes quando só assim a igualdade é verdadeira.
function dotsAsTimes(line){
  if(!/\d\.\d/.test(line))return line;
  const product=text=>text.replace(/(?<=\d)\.(?=\d)/gu,"×"),holds=text=>splitStatements(text).flatMap(statement=>{const values=sidesOf(statement).map(side=>evaluate(side)).filter(value=>value!==null);return values.length>1?[values.every(value=>near(value,values[0]))]:[]});
  const [asIs,times]=[line,product(line)].map(holds);
  return times.length>0&&times.every(Boolean)&&!(asIs.length===times.length&&asIs.every(Boolean))?product(line):line;
}
// Entre dois números, a letra x é um sinal de vezes, a não ser que a pergunta tenha uma incógnita x: aí
// «3x2» pode ser 3x², e só conta com espaços («3 x 4»).
const TIMES=/(?<=[\d)!%€²³⁴⁵⁶⁷⁸⁹])([ \t]*)x([ \t]*)(?=[\d(√])/giu,SPACED=/(?<=[\d!])([ \t]+)x([ \t]+)(?=[\d(√])/giu;
// «3x=12     x=12/3»: um espaço grande separa duas contas, a não ser dentro de uma matriz.
function spacedOut(text){
  return /\S(?: {3,}|\t)\s*\S/u.test(text)?text.split("\n").map(line=>line.split(/( {3,}|\t+)/u).reduce((result,piece,index)=>{
    const open=result.slice(result.lastIndexOf("\n")+1),balanced=(open.match(/[([{]/gu)||[]).length===(open.match(/[)\]}]/gu)||[]).length;
    return result+(index%2&&balanced&&open.trim()?"\n":piece);
  },"")).join("\n"):text;
}
export function asMath(text,{variable=false}={}){
  return RULES.reduce((result,[pattern,replacement])=>result.replace(pattern,replacement),spacedOut(String(text)).replace(variable?SPACED:TIMES,"$1×$2")).split("\n").map(dotsAsTimes).join("\n");
}

// ---------- a mesma resolução, com uma igualdade por linha ----------
// «Δy=2. Δx=4. m=1/2», «x−1=8; x=9», «3x=12, logo x=4»: num telemóvel, a resolução vem muitas vezes toda
// seguida. Devolve outras maneiras de a dispor em linhas, da que parte menos para a que parte mais, para o
// corretor experimentar quando não percebe tudo como está.
const RELATION=/[=<>≤≥≈≠→]/u,LINK=/^\s*[,;.]?\s+(?:e\s+)?(?:logo|ent[ãa]o|portanto|donde|assim|por isso|da[íi]|ou seja|isto [ée]|temos(?: que)?|tem-se|fica(?:mos com)?|ficando|obtenho|obt[ée]m-se|resulta|vem|(?:que\s+)?d(?:á|a(?=\s+[-−]?\d))|que tem(?:\s+(?:como\s+)?(?:ra[íi]zes|zeros))?)(?!\p{L})\s*,?\s*(?:(?:é|são)\s+(?=[[(\d√∞−-]))?(?=\S)|^\s*,?\s+que\s+é\s+(?:igual\s+a\s+)?(?=[-−]?\d)|^\s*:\s+(?:s[ãa]o|h[áa]|d[áa]|temos|ao todo)\s+(?=\d)|^\s*:\s+(?=[(\u0004])|^\s*,?\s+(?:com|onde|sendo)\s+(?=(?:\p{L}|Δ){1,2}\s*=|soma(?!\p{L}))|^\s+(?:cuja|de)\s+(?=soma(?!\p{L}))|^\s+e\s+(?=[-−]?\d+\s*(?:∈|pertence))|^\s+(?:é|são)\s+(?=[[(\]{\u0004\u0005]|\p{L}['′]?\s*(?:\([^()]*\))?\s*[-−+]?\s*\d*\s*=)|^\s+e\s+(?=(?:\p{L}{1,3}[₀-₉\d]*['′]?\s*(?:\([^()\n]*\))?\s*[=:]|[-−\d(√][^\n=;,]*=|=|R:))|^\s+e\s+(?=(?:[oa]s?\s+)?(?:raio|centro|m[óo]dulo|argumento|norma|abcissa|ordenada|raz[ãa]o|margem|m[ée]dia|[áa]rea|declive|v[ée]rtice|altura|soma|produto|quociente|limite|extremo)(?!\p{L}))/iu,ARROW=/^\s*(?:<=+>|=+>|[⇔⇒])\s*/u;
// «Δx=4.», «a ordem não importa.», mas não «A.V.: x=3» nem «aprox. 3».
const SENTENCE=/(?:[\d)\]}²³⁴⁵⁶⁷⁸⁹€%°º!∞π]|\s(?:d[eo]|[aà]o?|em|por)\s\p{L}|(?:[\d)\]]|[-−+*/×·=^])\s*\p{L}|\p{L}['′]|(?<!\p{L}|\.)(?!(?:aprox|resp|prob|vert|func|fun[çc]|eq|obs|n[úu]m|coord|m[áa]x|m[íi]n|log|sen|cos|tan)\.)\p{L}{2,})\.$/iu;
// Uma igualdade, uma frase, um ponto «(3,4)» ou uma expressão («x²/2») pedem outra linha; «5π/6» continua a lista.
const opensLine=text=>RELATION.test(text)||/\p{L}{3}/u.test(text)||/^\s*[-−]?[[(\]{\u0004\u0005]|\d\s*[-−+*/×·:^]\s*\(?[-−]?\d|^\s*\p{L}{1,3}['′]?\s*[(:]|\d\s*\(\s*\p{L}|[\da-z]\s*[-−+*/^²³]\s*[a-z]|[a-z]\s*[-−+*/^²³]|\d[a-z]/iu.test(text);
const CONTINUES="se|para|quando|n[oa]s?|a[oà]?s?|por|pel[oa]s?|segundo|sendo|ap[óo]s|d[eoa]s?(?!\\s+[-−]?\\d)",OPENS_IDEA=new RegExp(`^\\s*(?:${CONTINUES}|com|em)\\s`,"iu"),FOLLOWS_IDEA=new RegExp(`^,\\s+(?:${CONTINUES}|em(?!\\s+(?:radianos|graus))|entre(?!\\s+[-−]?\\d)|porque|pois|e(?!\\s+[oa]s?\\s+\\p{L}{3})|ou|k)\\s`,"iu");
const HIDDEN=[[",","\u0002"],[";","\u0003"],["[","\u0004"],["]","\u0005"]];
// «…a altura é igual à base: 20 m», mas não «casos possíveis: 5».
const AMOUNT=/^:\s+(?=[-−]?\d+(?:[.,]\d+)?\s*(?:€|\p{L}{1,8}(?:\/s)?)?\s*[.;,]?\s*$)/u;
function brokenAt(line,{links=false,commas=false,arrows=false}){
  // «]47; 53[»: o que está dentro de um intervalo aberto não se parte.
  const text=line.replace(/[\][][^\][=<>\n]*[;,][^\][=<>\n]*[\][]/gu,part=>HIDDEN.reduce((result,[char,code])=>result.replaceAll(char,code),part)),rows=[];
  let depth=0,start=0;
  const segment=from=>{let level=0,end=from;for(;end<text.length;end++){const char=text[end];if("([{".includes(char))level++;else if(")]}".includes(char))level=Math.max(0,level-1);else if(!level&&(char===";"||(/[,.]/.test(char)&&/\s/.test(text[end+1]||" "))))break}return text.slice(from,end)};
  const cut=(end,next)=>{rows.push(text.slice(start,end));start=next};
  for(let index=0;index<text.length;index++){
    const char=text[index];
    if("([{".includes(char)){depth++;continue}
    if(")]}".includes(char)){depth=Math.max(0,depth-1);continue}
    // Só se parte num espaço, num sinal de pontuação ou numa seta.
    if(depth||!/[\s.,;:<=⇔⇒]/u.test(char))continue;
    const rest=text.slice(index),before=text.slice(start,index);
    if(!before.trim())continue;
    const found=(links&&!DOUBT.test(before)&&(rest.match(LINK)||(char===":"&&/\s(?:é|são)\s/u.test(before)?rest.match(AMOUNT):null)))||(arrows&&rest.match(ARROW));
    if(found){cut(index,index+found[0].length);index=start-1;continue}
    const spaced=/^.\s+\S/u.test(rest);
    if(char==="."&&spaced&&SENTENCE.test(`${before}.`))cut(index,index+1);
    else if(char===";"&&(commas||opensLine(segment(index+1))))cut(index,index+1);
    // «Com 95% de confiança, a média…», «se x<2, f decresce»: a vírgula não acaba a ideia.
    else if(commas&&char===","&&spaced&&/[\d₀-₉²³]|[=<>≤≥≈≠→]/u.test(before)&&!OPENS_IDEA.test(before)&&!FOLLOWS_IDEA.test(rest))cut(index,index+1);
  }
  return [...rows,text.slice(start)].map(row=>HIDDEN.reduce((result,[char,code])=>result.replaceAll(code,char),row).trim()).filter(Boolean);
}
// «Não sei a média, mas acho que é 4»: é um palpite, e não um passo.
const DOUBT=/(?<!\p{L})(?:n[ãa]o\s+sei|acho|talvez|se\s+calhar|palpite)(?!\p{L})/iu;
// Uma linha maior do que isto não é uma resolução que se leia.
const LONGEST=3000;
export const piecesOfLine=line=>line.length>LONGEST?[line]:brokenAt(line,{links:true,commas:true,arrows:true});
export function layoutsOf(text,{variable=false}={}){
  const source=String(text),found=[];
  for(const options of [{},{links:true},{commas:true},{links:true,arrows:true},{links:true,commas:true},{links:true,commas:true,arrows:true}]){
    const layout=asMath(source.split("\n").flatMap(line=>line.length>LONGEST?[line]:brokenAt(line,options)).join("\n"),{variable});
    if(layout!==source&&!found.includes(layout))found.push(layout);
  }
  return found;
}
