// Uma resolução contada por palavras, como quem explica a um colega: «Somei os valores: 16. Como são quatro
// valores, dividi 16 por 4 e deu uma média de 4.» Aqui, as contas ditas passam a contas escritas, e cada ideia
// fica na sua linha, para o corretor as ler como lê as outras (constructedResponse.js).
//
// Não corrige nem acrescenta nada: só muda a escrita do que lá está. Uma conta dita que não dá o que o aluno diz
// continua a não dar («dividi 16 por 4 e deu 5» passa a «16/4=5»). O que o aluno nega ou põe como hipótese («não
// dá 4», «se fosse 4») fica como está.
import {evaluate,near} from "./stepValues.js";

const NUMBER="[-−]?\\d+(?:[.,]\\d+)?(?:\\/\\d+)?",VALUE=`(?:${NUMBER}|√\\d+)`;
const DIGITS={dois:2,duas:2,"três":3,tres:3,quatro:4,cinco:5,seis:6,sete:7,oito:8,nove:9,dez:10,onze:11,doze:12,vinte:20},WRITTEN=Object.keys(DIGITS).join("|");
const THINGS="valores|observa[çc][õo]es|dados|n[úu]meros|notas|objetos|livros|blocos|elementos|bolas|casos|comiss[õo]es|pessoas|alunos|mandatos|termos|lan[çc]amentos|partes|ordens|formas|maneiras|posi[çc][õo]es|quocientes|parcelas|unidades|anos|fatores|testes";
const PARTS={meio:2,"terço":3,terco:3,quarto:4,quinto:5,sexto:6,"sétimo":7,setimo:7,oitavo:8,nono:9,"décimo":10,decimo:10};
const POWERS={quadrado:"²",cubo:"³",quarta:"⁴",quinta:"⁵",sexta:"⁶"};
const number=text=>Number(String(text).replace("−","-").replace(",","."));
// «Não dá 4», «se fosse 4», «em vez de 4»: o aluno não está a dizer que é 4.
const DENIED=/(?<!\p{L})(?:n[ãa]o|nunca|nem|em\s+vez\s+de|se)\s+(?:\p{L}+[\s-]+){0,2}$/iu;
const GIVES="(?:d[áa]|deu|d[ãa]o|dando|fica|ficou|ficamos\\s+com|obtenho|obtive|obt[ée]m-se|obteve-se|obtemos|resulta|resultou|vem|faz)";
// Uma conta, seguida do que dá: «16/4 e deu 4», «16/4, que é 4», «5×8, ou seja, 40».
const WORKED=`(?<=\\d[\\d\\s.,/×+−*²³⁴⁵)(√-]*)\\s*,?\\s+(?:e\\s+|que\\s+|o\\s+que\\s+|e\\s+isso\\s+|isso\\s+)?(?:me\\s+)?(?:${GIVES}|que\\s+[ée]|[ée]\\s+igual\\s+a)\\s+(?:igual\\s+a\\s+|o\\s+valor\\s+(?:de\\s+)?)?`;

const any=(...forms)=>`(?:${forms.join("|")})`;
const DIVIDE=any("divid(?:o|i|indo|ir|imos|e-se|iu-se)","a\\s+divis[ãa]o\\s+de"),TIMES=any("multipli(?:co|quei|cando|car|camos|ca-se|cou-se)","o\\s+produto\\s+de"),PLUS=any("som(?:o|ei|ando|ar|amos|a-se|ou-se)","a\\s+soma\\s+de"),MINUS=any("subtra(?:io|[íi]|indo|ir|[íi]mos|i-se)","tir(?:o|ei|ando|ar|amos|a-se)");
const RULES=[
  // «três quintos», «um meio»
  [new RegExp(`(?<!\\p{L})(um|${WRITTEN})\\s+(${Object.keys(PARTS).join("|")})s?(?!\\p{L}|\\s+(?:quadrante|valor|termo|membro))`,"giu"),(match,top,bottom)=>`${/^um$/iu.test(top)?1:DIGITS[top.toLowerCase()]}/${PARTS[bottom.toLowerCase()]}`],
  // «quatro valores», «por quatro»
  [new RegExp(`(?<!\\p{L})(${WRITTEN})(?=\\s+(?:${THINGS})(?!\\p{L}))|(?<=(?<!\\p{L})(?:por|vezes)\\s+)(${WRITTEN})(?!\\p{L})`,"giu"),match=>String(DIGITS[match.toLowerCase()])],
  // «o quadrado de 1,41», «1,41 ao quadrado», «1,07 elevado a 5», «o dobro de 24»
  [new RegExp(`(?<!\\p{L})(?:o\\s+)?(quadrado|cubo)\\s+d[eo]\\s+(${VALUE}|\\([^()\\n]+\\)|\\p{L}(?!\\p{L}))`,"giu"),(match,power,base)=>`${/^[-−]/.test(base)?`(${base})`:base}${POWERS[power.toLowerCase()]}`],
  [/(?<=[\d)\p{L}])\s+(?:elevad[oa]\s+)?(?:ao|[àa])\s+(quadrado|cubo|quarta|quinta|sexta)(?!\p{L})/giu,(match,power)=>POWERS[power.toLowerCase()]],
  [/(?<=[\d)])\s+elevad[oa]\s+a\s+(\d+)(?!\d)/giu,"^$1"],
  [new RegExp(`(?<!\\p{L})(?:o\\s+)?(dobro|triplo)\\s+de\\s+(${VALUE})`,"giu"),(match,times,value)=>`${/dobro/iu.test(times)?2:3}×${value}`],
  [new RegExp(`(?<!\\p{L})(?:a\\s+)?metade\\s+de\\s+(${VALUE})`,"giu"),"$1/2"],
  // «dividi 16 por 4», «multiplico 24 por 2», «somo 15 com 4», «subtraio 32 a 40»
  [new RegExp(`(?<!\\p{L})${DIVIDE}\\s+(${VALUE})\\s+por\\s+(${VALUE})`,"giu"),"$1/$2"],
  [new RegExp(`(?<!\\p{L})${TIMES}\\s+(${VALUE})\\s+por\\s+(${VALUE})`,"giu"),"$1×$2"],
  [new RegExp(`(?<!\\p{L})${PLUS}\\s+(${VALUE})\\s+(?:com|a|e|mais)\\s+(${VALUE})(?!\\s*(?:,|e)\\s*\\d)`,"giu"),"$1+$2"],
  [new RegExp(`(?<!\\p{L})${MINUS}\\s+(${VALUE})\\s+(?:a|de|ao)\\s+(${VALUE})`,"giu"),"$2−$1"],
  [new RegExp(`(?<!\\p{L})a\\s+diferen[çc]a\\s+(?:de|entre)\\s+(${VALUE})\\s+e\\s+(${VALUE})`,"giu"),"$1−$2"],
  [new RegExp(`(?<!\\p{L})o\\s+quociente\\s+(?:de|entre)\\s+(${VALUE})\\s+(?:e|por)\\s+(${VALUE})`,"giu"),"$1/$2"],
  [/(?<=[\d)²³]|(?<!\p{L})\p{Ll})\s+sobre\s+(?=[\d(√])/gu,"/"],
  // «2/4, que simplificado dá 1/2»
  [/(?<=\d)\s*,?\s+(?:(?:que|e)\s+)?(?:simplificad[oa]|simplificando|na\s+forma\s+irredut[íi]vel)\s*,?\s+(?:(?:d[áa]|[ée]|fica|obt[ée]m-se)\s+)?(?=[-−\d(√])/giu,"="],
  // «a raiz de 3²+4²»: a raiz é da soma toda.
  [/√(\(?[-−]?\d+(?:[.,]\d+)?\)?²\s*\+\s*\(?[-−]?\d+(?:[.,]\d+)?\)?²)(?=\s*(?:=|$|[.,;]))/gmu,"√($1)"],
  // «raiz quadrada de 4²+3²=25, que é 5»
  [new RegExp(`√\\(?([^\\s=()√][^\\s=]*?)\\)?=(\\d+)\\s*,?\\s+(?:que\\s+(?:[ée]|d[áa])|ou\\s+seja,?|logo|e\\s+d[áa])\\s+(${NUMBER})`,"giu"),(match,inside,sum,root)=>sameWorth(inside,sum)&&sameWorth(`√${sum}`,root)?`√(${inside})=√${sum}=${root}`:match],
  [/(?<=[\d)²³])\s+(mais|menos)\s+(?=[\d(√])/giu,(match,sign)=>/mais/iu.test(sign)?"+":"−"],
  // «…, e deu uma média de 4»: o resultado da conta e o nome dele.
  [new RegExp(`${WORKED}(?:uma?|[oa])\\s+(\\p{L}{4,}(?:\\s+\\p{L}{4,})?)\\s+(?:de|igual\\s+a)\\s+(${NUMBER})`,"giu"),"=$2\n$1 = $2"],
  [new RegExp(`(?<=\\d\\s*[-−+×/*^]\\s*[\\d(√][\\d\\s.,/×+−*²³⁴⁵)(√-]*|[²³⁴⁵!][\\s)]*)${WORKED}(?=${VALUE})`,"giu"),"="],
  [new RegExp(`(?<![\\p{L}\\d])(?:e\\s+)?${GIVES}\\s+(?:uma?|[oa])\\s+(\\p{L}{4,}(?:\\s+\\p{L}{4,})?)\\s+(?:de|igual\\s+a)\\s+(?=${NUMBER})`,"giu"),"\n$1 = "],
  // «somei os valores: 16», «os 4 valores somam 32», «falta 8»
  [new RegExp(`(?<!\\p{L})(?:som(?:ei|o|ando|a-se|ou-se|amos)|a\\s+soma\\s+d)\\s*(?:todos\\s+)?[oa]s\\s+(?:(\\d+)\\s+)?(?:valores|dados|notas|n[úu]meros|observa[çc][õo]es)(?:\\s+todos)?\\s*(?::|,?\\s*(?:e\\s+)?(?:${GIVES}|[ée]|s[ãa]o))\\s*(?=${NUMBER})`,"giu"),(match,count)=>`\nsoma${count?` dos ${count}`:""} = `],
  [new RegExp(`(?<!\\p{L})[oa]s\\s+(?:outr[oa]s\\s+)?(?:(\\d+)\\s+)?(?:valores|dados|notas|n[úu]meros)(?:\\s+(?:conhecid[oa]s|dad[oa]s))?\\s+(?:somam|totalizam|d[ãa]o)\\s+(?=${NUMBER})`,"giu"),(match,count)=>`\nsoma${count?` dos ${count}`:""} = `],
  [new RegExp(`(?<!\\p{L})falta(?:m|va|vam)?(?:-me)?\\s+(?=${NUMBER}\\s*(?:$|[.;,\\n]))`,"giu"),"\no valor que falta é "],
  // «a soma tem de ser 40», «4+k tem de ser 5»
  [new RegExp(`\\s+(?:tem|t[êe]m|deve|precisa)\\s+(?:de\\s+|que\\s+)?(?:ser|dar|valer)\\s+(?:igual\\s+a\\s+)?(?=${NUMBER})`,"giu")," = "],
  // «passa a ter 1050 €», «no fim tem 1050 €»
  [new RegExp(`(?:(?<!\\p{L})e\\s+)?(?<!\\p{L})(?:passa\\s+a\\s+ter|passo\\s+a\\s+ter|fica\\s+com|fico\\s+com|ter[áa])\\s+(?=${NUMBER}\\s*(?:€|euros?)(?!\\p{L}))`,"giu"),(match,{before,after})=>{const amount=after.match(new RegExp(`^${NUMBER}`))[0];return new RegExp(`(?<![\\d.,])${amount}(?![\\d.,]*\\d)`).test(before)?match:"\nmontante = "}],
  // «150 em 600 é 0,25»
  [new RegExp(`(?<![\\d.,/])(\\d+)\\s+em\\s+(\\d+)\\s*,?\\s+(?:que\\s+)?(?:[ée]|s[ãa]o|d[áa])\\s+(?=\\d)`,"giu"),"$1/$2="],
  // «a probabilidade é o número de casos favoráveis sobre o de possíveis: 3/5», «abcissa do vértice 2»
  [new RegExp(`(?<!\\p{L})a\\s+probabilidade\\s+[ée]\\s+([^\\n.;:=\\d]{5,120}):\\s*(?=${NUMBER}\\s*(?:$|[.;,\\n]))`,"gimu"),"a probabilidade é $1\nprobabilidade = "],
  [new RegExp(`(?<=^|[\\n;]\\s*|\\.\\s+)((?:[ao]\\s+)?\\p{L}{4,}\\s+d[eoa]s?\\s+\\p{L}{3,})\\s+(?=${NUMBER}\\s*(?:$|[;,\\n]|\\.\\s))`,"gimu"),"$1: "],
  [/(?<!\p{L})n\.?\s*[º°o]\.?\s*(?:de\s+)?(valores|dados|observa[çc][õo]es|elementos)(?!\p{L})\s*(?::|=|é)?\s*(?=\d)/giu,"número de $1 = "],
  // «a probabilidade de não sair 6 é 5/6»
  [new RegExp(`(?<!\\p{L})(?:a\\s+)?probabilidade\\s+de\\s+([^\\n.;:=]{3,50}?)\\s+(?:[ée]|=|vale|ser[áa])\\s+(?:igual\\s+a\\s+|de\\s+)?(?=${NUMBER})`,"giu"),"\nP($1)="],
  // «x menor que 2», «1,9881, que é menor do que 2»
  [/(?<=(?<!\p{L})\p{Ll}|\d)\s*,?\s+(?:que\s+)?(?:[ée]\s+|for\s+|seja\s+)?(menor|maior|inferior|superior)\s+(ou\s+igual\s+)?(?:do\s+que|que|a)\s+(?=[-−\d√(])/giu,(match,way,equal)=>/menor|inferior/iu.test(way)?(equal?"≤":"<"):equal?"≥":">"],
  [/(?<=[²³]|\d\/\d+)\s+(?:[ée]|s[ãa]o)\s+(?=[-−\d√])/gu,"="],
  // «a derivada é negativa e f desce»: o sinal e o sentido têm de dizer o mesmo.
  [/(?<!\p{L})(?:(?:a\s+(?:fun[çc][ãa]o\s+)?derivada|f\s*['′’](?:\s*\(x\))?)\s+)?(?:[ée]\s+)?(negativa|positiva)\s*(?:,|,?\s+(?:e|logo|por\s+isso|portanto|ent[ãa]o))\s+(?:(?:a\s+fun[çc][ãa]o|f)\s+)?(desce|decresce|diminui|[ée]\s+decrescente|sobe|cresce|aumenta|[ée]\s+crescente)(?!\p{L})/giu,(match,sign,way)=>/negativa/iu.test(sign)===/des?c(?:e|resc)|dimin/iu.test(way)?/negativa/iu.test(sign)?"f decresce":"f cresce":match],
  // «o integral de x entre 0 e 2»
  [/(?<!\p{L})(?:o\s+)?integral\s+(?:definido\s+)?d[eao]\s+(?:fun[çc][ãa]o\s+)?([^\s=][^=\n.;:]{0,30}?)\s+(?:entre|de|desde)\s+(?:x\s*=\s*)?([-−]?\d+)\s+(?:e|a|at[ée])\s+(?:x\s*=\s*)?([-−]?\d+)/giu,"\n∫_$2^$3 $1 dx\n"],
  // «integral de 0 a 2 de x dx»
  [/(?<!\p{L})(?:o\s+)?integral\s+(?:definido\s+)?(?:de|entre|desde)\s+([-−]?\d+)\s+(?:a|e|at[ée])\s+([-−]?\d+)\s+d[eao]\s+(?:fun[çc][ãa]o\s+)?([^\s=.;:][^=\n.;:]{0,30}?)(?:\s*d\p{L})?(?=\s*(?:$|[.;:,=\n]))/gimu,"∫_$1^$2 $3 dx"],
  // «o vetor é (3,4) e mede 5», «a torre mede 20 m»
  [/(?:,?\s+(?:e\s+)?(?:que\s+)?)?(?<!\p{L})mede(?:m)?\s+(?=\d)/giu,(match,{before})=>/(?<!\p{L})(?:vetor|segmento|dist[âa]ncia|AB)(?!\p{L})/iu.test(before.slice(-60))?"\ncomprimento = ":match],
  // «x²/2 é a primitiva que se anula em 0»
  [/(?<=^|[\n.;,]\s*|(?<!\p{L})(?:logo|portanto|ent[ãa]o|assim|por\s+isso|donde)\s+)((?:\p{L}\(x\)\s*=\s*)?[^\s=\p{L}]*x[^\s=,;]*(?:\s*[-−+]\s*[^\s=,;]*x[^\s=,;]*)*)\s+[ée]\s+(?:a|uma)\s+primitiva(?:\s+(?:de|que|com|da)\s[^\n.;,]*)?/gimu,"\nprimitiva: $1\n"],
  // «P(x)=x²/2 (P(0)=0)»: a observação não faz parte da igualdade.
  [/(?<=[\d)²³x])\s+\((\p{Lu}\([^()\n]*\)\s*=[^()\n]*)\)(?=\s*(?:$|[.;,\n]))/gmu,"\n$1"],
  // «o menor valor é −3», «o valor mais alto»
  [/(?<!\p{L})o\s+(?:menor\s+valor|valor\s+mais\s+baixo)(?:\s+(?:de\s+f|da\s+fun[çc][ãa]o))?(?=\s+(?:[ée]|=|:))/giu,"o mínimo"],
  [/(?<!\p{L})o\s+(?:maior\s+valor|valor\s+mais\s+alto)(?:\s+(?:de\s+f|da\s+fun[çc][ãa]o))?(?=\s+(?:[ée]|=|:))/giu,"o máximo"],
  // «f(1)=1×e^(−1)=1/e é o máximo»
  [/^(.*=\s*)([^\s=]+)\s+[ée]\s+o\s+(?:valor\s+)?(m[áa]ximo|m[íi]nimo)(?:\s+(?:de\s+f|da\s+fun[çc][ãa]o))?(?=\s*(?:$|[.;,\n]))/gimu,"$1$2\n$3: $2"],
  // «P(não sair 6)=5/6, em 4 lançamentos (5/6)⁴»
  [/,\s+(?=(?:em|nos|nas|ao\s+fim\s+de)\s+(?:\d+|dois|duas|tr[êe]s|quatro|cinco|seis)\s+(?:lan[çc]amentos|vezes|tentativas|anos)\s+(?:[ée]|d[áa]|=|:|s[ãa]o|fica)?\s*[\d(])/giu,"\n"],
  // «o seno é 1/2 em π/6 e também em 5π/6»
  [/(?<!\p{L})(?:o\s+)?sen(?:o)?(?:\s*(?:de\s+)?\(?x\)?)?\s*(?:[ée]|=|vale|d[áa])\s*1\/2\s+(?:em|para|no\s+[âa]ngulo(?:\s+de)?|quando)\s+(?:x\s*=\s*)?(?=[\dπ])/giu,"sen x=1/2\nx="],
  [/\s+e\s+tamb[ée]m\s+(?:em|para|no\s+[âa]ngulo(?:\s+de)?|quando)\s+(?:x\s*=\s*)?(?=[\dπ])/giu,"\nx="],
  // «cruzam-se em x=0 e em x=2»
  [new RegExp(`(?<!\\p{L})(?:cruzam|cortam|encontram|tocam|inters[ec]{1,3}tam)-se\\s+(?:em|quando|para|nos\\s+pontos\\s+(?:de\\s+abcissas?|com))\\s+(?:x\\s*=\\s*)?(${NUMBER})\\s+e\\s+(?:em\\s+)?(?:x\\s*=\\s*)?(${NUMBER})`,"giu"),"\nx=$1 ou x=$2"],
  // «limites: 0,215 e 0,285»
  [new RegExp(`(?<!\\p{L})(?:os\\s+)?(?:limites|extremos)(?:\\s+(?:do\\s+intervalo|de\\s+confian[çc]a|do\\s+IC))*\\s*(?::|=|s[ãa]o)?\\s*(${NUMBER})\\s*(?:e|;|,\\s)\\s*(${NUMBER})`,"giu"),(match,low,high)=>number(low)<number(high)?`\nlimite inferior = ${low}\nlimite superior = ${high}`:match],
  [new RegExp(`(?<!\\p{L})(?:o\\s+)?intervalo\\s+(?:de\\s+confian[çc]a\\s+)?(?:vai|varia|est[áa]|fica|[ée])\\s+(?:de|desde|entre)\\s+(${NUMBER})\\s+(?:a|at[ée]|e)\\s+(${NUMBER})`,"giu"),"\nentre $1 e $2"],
  // «fica no meio de 1,41 e 1,42»
  [/(?<!\p{L})(?:fica|est[áa])\s+no\s+meio\s+(?:de|d[oa]s)\s+(?=\d)/giu,"está entre "],
  // «o x aumenta 4», «a ordenada diminui 2»
  [new RegExp(`(?<!\\p{L})(?:[oa]\\s+)?(x|y|abcissa|ordenada)\\s+(?:(?:passa|vai)\\s+de\\s+${NUMBER}\\s+(?:para|a)\\s+${NUMBER}\\s*(?:,|e)?\\s*(?:ou\\s+seja\\s*,?\\s*)?)?(aumenta|sobe|varia|avan[çc]a|diminui|desce|recua)\\s+(\\d+(?:[.,]\\d+)?)(?:\\s+unidades?)?(?!\\s*[-+−=×*/(])`,"giu"),(match,axis,way,amount)=>`\nΔ${/^(?:x|abc)/iu.test(axis)?"x":"y"}=${/^(?:dim|des|rec)/iu.test(way)?"−":""}${amount}`],
  // «…=x+3, que tende para 5»
  [new RegExp(`(?<=[\\d)x])\\s*,?\\s+(?:que\\s+|e\\s+(?:isto\\s+|isso\\s+)?)?(?:tende|tendem|vai|aproxima-se)\\s+(?:para|de)\\s+(?=${NUMBER})`,"giu"),"\nlim = "],
  // «AB tem linhas (4,4) e (10,8)»
  [/(?<!\p{L})(\p{Lu}{1,2})\s+(?:tem|fica\s+com|é\s+a\s+matriz\s+(?:de|com))\s+(?:as\s+)?linhas\s+\(([^()\n]+)\)\s*(?:e|;|,)\s*\(([^()\n]+)\)/gu,"$1=[[$2],[$3]]"],
  // «4800 de A, 2800 de B», «a lista A elege 3», «B fica com 1», «C não elege ninguém», «A 3 mandatos»
  [/(?<![\d.,])(\d{2,})\s+(?:de|da\s+lista|da)\s+([A-Z])(?![\p{L}])/gu,"$1($2)"],
  [/(?<!\p{L})(?:(?:[Dd]ivido|[Dd]ividi|[Dd]ividindo|[Dd]ividem-se|[Oo]s\s+quocientes)\s+(?:os\s+votos\s+)?(?:de|da)\s+(?:lista\s+)?|(?:os\s+)?quocientes\s+d[ea]\s+|[Oo]s\s+d[ea]\s+(?:lista\s+)?)([A-Z])(?!\p{L})(?:\s+por\s+[\d\s,e]+?)?\s*:\s*(?=\d)/gu,"\n$1: "],
  [/(?<!\p{L})(?:(?:e\s+)?[Aa]\s+(?=(?:lista\s+)?[A-Z](?!\p{L})))?(?:lista\s+)?([A-Z])\s+(?:n[ãa]o\s+(?:elege|fica\s+com|tem|recebe|obt[ée]m|leva|consegue|ganha)\s+(?:ningu[ée]m|nenhum\p{L}*|nada|mandatos?|qualquer)(?:\s+mandatos?)?|(?:(?:elege|fica\s+com|tem|recebe|obt[ée]m|leva|consegue|ganha)\s+)?(\d)(?:\s+(?:mandatos?|deputados?|lugar(?:es)?))?(?=\s*(?:$|[.;,\n]|\s+e\s)))/gmu,(match,list,count)=>count||/n[ãa]o/iu.test(match)?`${/^e\s/u.test(match)?"; ":""}${list}=${count||0}`:match]
];
// ---------- contas dentro das frases ----------
// Os pedaços de uma frase que são matemática: «A área é dada por ∫₀² x dx» tem «∫₀² x dx». {start, end, text}
const FUNCTION=/(?<!\p{L})(?:arc)?(?:sen|sin|cos|tg|tan|ln|log|lim|cis|raiz|pi|dx|dt)(?!\p{L})/giu;
function isMath(token){
  const bare=token.replace(/^["'«]+|[.,;:!?"'»]+$/gu,"");
  if(!bare)return false;
  if(/^P\([^()]*\)/u.test(bare))return true;
  if(/\p{L}{3}/u.test(bare.replace(FUNCTION,"")))return false;
  return /[\d=<>≤≥+*/×·^√∫²³⁴⁵⁶π∞∈≈±≠Δ∩|[\]{}]|^[-−:]$/u.test(bare)||/^\p{L}['′’]*\([^()]*\)?$/u.test(bare)||/^[b-df-np-z]$/iu.test(bare)||/^\p{L}[·.*]\p{L}$/u.test(bare)||FUNCTION.test(bare)&&!(FUNCTION.lastIndex=0);
}
// Quantos parênteses ficam por fechar; «]47; 53[» é um intervalo, e não conta.
const unclosed=text=>[...text.replace(/[\][][^\][=<>\n]*[;,][^\][=<>\n]*[\][]/gu,"")].reduce((depth,char)=>depth+("([{".includes(char)?1:")]}".includes(char)?-1:0),0);
function segmentsIn(line){
  const found=[];let open=null;
  const close=()=>{if(open){const text=line.slice(open.start,open.end).replace(/^(?:[-+*/=:<>]\s+)+|[\s.,;:]+$|\s+[-−+*/=:<>]$/gu,"").trim();if(/[\d\p{L}]/u.test(text)&&!unclosed(text)){const start=line.indexOf(text,open.start);found.push({start,end:start+text.length,text})}}open=null};
  for(const match of line.matchAll(/\S+/gu)){
    FUNCTION.lastIndex=0;
    // «x=1 ou x=3» é uma resposta só.
    if(open&&/^(?:ou|v|∨)$/iu.test(match[0])&&/=\s*\S+$/u.test(line.slice(open.start,open.end))&&/^\s*\p{L}\s*=/u.test(line.slice(match.index+match[0].length)))continue;
    if(!isMath(match[0])){close();continue}
    open||={start:match.index};
    open.end=match.index+match[0].length;
    if(/[.,;]$|\d:$/u.test(match[0])&&unclosed(line.slice(open.start,open.end))<=0)close();
  }
  close();
  return found;
}
const last=text=>text.split("=").at(-1).trim(),isCalculation=text=>/\d\s*[-−+*/×·^:]\s*[\d(√]|√|\d[²³⁴⁵!]|\)\s*[/²³]|\d\s*C\s*\d|C\(\d/u.test(text);
const isValue=text=>/^[-−]?(?:\d+(?:[.,]\d+)?(?:\/\d+)?|√\d+|\d*π(?:\/\d+)?)$/u.test(text);
const sameWorth=(a,b)=>{const [x,y]=[a,b].map(text=>evaluate(text));return x!==null&&y!==null&&near(x,y)};
// «16/4, ou seja 4», «raiz de 25 é 5», «dá 16 (2+4+4+6)»: a conta e o valor dela, com palavras pelo meio. Só se
// juntam quando a conta dá mesmo esse valor.
function withValues(line){
  // «50 € de juros (5/100×1000)»: a conta do número, com palavras antes dela.
  const told=line.replace(new RegExp(`(?<![\\d)²³√/^.,])(${NUMBER})(\\s*(?:€|euros?)?(?:\\s+de\\s+\\p{L}{3,})?)\\s+\\(([^()=\\n]*)\\)(?!\\s*[²³^*/×=])`,"gu"),(match,value,noun,inside)=>noun.trim()&&isCalculation(inside)&&sameWorth(inside,value)?`${inside}=${value}${noun}`:match);
  const turned=told.replace(new RegExp(`(?<![\\d)²³√/^.,])(${NUMBER})\\s+\\(([^()=\\n]*(?:\\([^()\\n]*\\)[^()=\\n]*)*)\\)(?!\\s*[²³^*/×=])`,"gu"),(match,value,inside)=>isCalculation(inside)&&sameWorth(inside,value)?`${inside}=${value}`:match);
  let result="",from=0,before=null;
  for(const part of segmentsIn(turned)){
    const between=before?turned.slice(before.end,part.start):"";
    if(before&&isValue(part.text)&&isCalculation(last(before.text))&&!/[.;\n]/u.test(between.trim().replace(/^[.,]/u,""))&&between.trim().split(/\s+/).length<=6&&!DENIED.test(between)&&!/(?<!\p{L})(?:n[ãa]o|se|menor|maior|vezes|mais|menos|por|sobre|entre|at[ée])(?!\p{L})/iu.test(between)&&sameWorth(last(before.text),part.text)){
      result+=`${turned.slice(from,before.end)}=${part.text}`;
      from=part.end;
    }else if(before&&before.start>=from&&isValue(before.text)&&isCalculation(part.text)&&!part.text.includes("=")&&/^\s*,?\s*(?:que\s+(?:[ée]|vem\s+de)|ou\s+seja,?|isto\s+[ée],?|porque\s+[ée])\s*$/iu.test(between)&&sameWorth(part.text,before.text)){
      // «o terceiro é 10, que é 5C2»
      result+=`${turned.slice(from,before.start)}${part.text}=${before.text}`;
      from=part.end;
    }
    before=part;
  }
  return result+turned.slice(from);
}
// «…=24. Por isso multiplico por 2: 48»: a conta continua a partir do valor anterior. Só se bater certo.
const ONWARDS=new RegExp(`(?<!\\p{L})(${DIVIDE}|${TIMES}|${PLUS}|${MINUS})\\s+(?:isso\\s+|isto\\s+|esse\\s+valor\\s+|este\\s+valor\\s+|o\\s+resultado\\s+|tudo\\s+|a\\s+soma\\s+|o\\s+total\\s+)?(?:por|com|mais)?\\s*(${VALUE})\\s*(?::|,?\\s*(?:e\\s+|o\\s+que\\s+|que\\s+)?${GIVES})\\s*(${NUMBER})`,"giu");
// «vezes 1000 = 1402,55», por baixo de «1,07⁵=1,40255»
const NEXT_LINE=new RegExp(`(=\\s*)(${NUMBER})(\\s*[\\n,;.]\\s*)(?:e\\s+|depois\\s+)?(vezes|a\\s+dividir\\s+por|dividido\\s+por|mais|menos)\\s+(${VALUE})(?=\\s*=)`,"giu"),SIGN={v:"×",a:"/",d:"/"};
function carriedOn(source){
  const text=source.replace(NEXT_LINE,(match,equal,value,gap,verb,by)=>`${equal}${value}\n${value}${SIGN[verb[0].toLowerCase()]||(/mais/iu.test(verb)?"+":"−")}${by}`);
  return text.replace(ONWARDS,(match,verb,by,result,at)=>{
    const before=text.slice(0,at).match(new RegExp(`(?<![\\d.,/])${NUMBER}(?=[^\\d]*$)`,"u"))?.[0];
    if(!before||DENIED.test(text.slice(0,at)))return match;
    const sign=/^div/iu.test(verb)?"/":/^(?:multi|o\s+prod)/iu.test(verb)?"×":/^(?:som|a\s+soma)/iu.test(verb)?"+":"−",calculation=`${before}${sign}${by}`;
    // Com outro valor, só se vem logo a seguir ao resultado de uma conta: aí o engano está à vista.
    return sameWorth(calculation,result)||/\d\s*[-−+*/×!²³⁴⁵)]?\s*=\s*[-−]?\d+(?:[.,]\d+)?[^\d=]*$/u.test(text.slice(0,at))?`\n${calculation}=${result}`:match;
  });
}

// ---------- cada ideia na sua linha ----------
const JOINTS=[
  // «m=f′(1)=2 (f′(x)=2x)», «x=3 (lim=∞)»: a observação entre parênteses é outra ideia.
  [/(?<=\S)\s+\(([^()\n]*(?:\([^()\n]*\)[^()\n]*)*[=<>≤≥≠][^()\n]*(?:\([^()\n]*\)[^()\n]*)*)\)(?!\s*[²³^*/×·=])/gu,"\n$1\n"],
  // «as imaginárias 1−3=−2: 3−2i»
  [/(?<==\s*[-−]?\d+(?:[.,]\d+)?):\s+(?=\S)/gu,"\n"],
  // «4 livros para ordenar: 4×3×2×1=24»
  [/(?<=(?<![\d.,])\d+\s+\p{L}{3,}(?:\s+\p{L}+){0,3}):\s+(?=\d+\s*[×+−*/!-])/gu,"\n"],
  // «a derivada é 2x−4 e anula-se em x=2», «o x aumenta 4 e o y aumenta 2»
  [/\s*,?\s+e\s+(?=(?:(?:que\s+)?(?:se\s+)?anula(?:m)?(?:-se)?|(?:fic(?:o|a|am|amos)\s+com|tenho|temos|passo\s+a\s+ter)\s+\d+|[ée]\s+(?:de)?crescente)\s)/giu,"\n"],
  [/(?<=[\d)²³⁴π][^\n.;,]{0,12}),?\s+e\s+(?=(?:[oa]s?|n[oa]s?|depois|em)\s+\p{L})/giu,"\n"],
  [/(?<=[<>≤≥=]\s*[-−]?\d+(?:[.,]\d+)?)\s*,?\s+e\s+(?=[-−]?\d+(?:[.,]\d+)?[²³]\s*=)/gu,"\n"]
];

// O mesmo texto, com as contas escritas; null se não há nada para mudar.
export function spoken(text){
  const source=String(text??"");
  if(source.length>3000||!/\p{L}{2}|\s\(/u.test(source))return null;
  // «4 "livros"»: as aspas não mudam nada.
  let result=source.replace(/["“”«»]/gu,"");
  for(const [pattern,replacement] of RULES)result=result.replace(pattern,(match,...rest)=>{
    const named=typeof rest.at(-1)==="object"?rest.pop():null,whole=rest.pop(),at=rest.pop(),before=whole.slice(whole.lastIndexOf("\n",at-1)+1,at).split(/[.;,]\s/u).at(-1);
    if(DENIED.test(before))return match;
    return typeof replacement==="function"?replacement(match,...rest,{...named,before:whole.slice(0,at),after:whole.slice(at+match.length)}):replacement.replace(/\$(\d)/g,(_,index)=>rest[index-1]??"");
  });
  result=carriedOn(result).split("\n").map(withValues).join("\n");
  for(const [pattern,replacement] of JOINTS)result=result.replace(pattern,replacement);
  result=result.split("\n").map(line=>line.replace(/^[\s,;:.]+|[\s,;:]+$/gu,"")).filter(Boolean).join("\n");
  return result===source?null:result;
}
// Cada linha e, por baixo, a matemática que ela tem pelo meio: «A área é dada por ∫₀² x dx» e «∫₀² x dx». Um número
// sozinho fica de fora, porque é o nome que diz do que ele é. `skip(texto)`: o que não se repete.
const NAMED=/(?<!\p{L})(?:m[ée]dia|soma|total|n[úu]mero|probabilidade|declive|dist[âa]ncia|raio|[áa]rea|altura|juro|montante|margem|erro|raz[ãa]o|limite|m[íi]nimo|m[áa]ximo|valor|pre[çc]o|custo|m[óo]dulo|norma|abcissa|ordenada)/iu;
export function withBareMath(lines,skip=()=>false){
  const all=lines.flatMap(line=>{
    if(/(?<!\p{L})(?:n[ãa]o|nunca|nem|em\s+vez|se\s+fosse)(?!\p{L})/iu.test(line))return [line];
    const found=segmentsIn(line).map(({text})=>text).filter(text=>text!==line.trim()&&!isValue(text)&&/[=<>≤≥∫²³⁴^(]|[\d\p{L}]\s*[-−+*/×·]\s*[\d\p{L}(√]/u.test(text)&&text.length>2&&!skip(text)
      // «A média é 16/4=4»: sem o nome, este 4 também podia ser o número de observações.
      &&!(NAMED.test(line)&&/^[\d\s.,()+\-−*/×·=²³⁴⁵]+$/u.test(text)));
    return [line,...found];
  });
  return all.length===lines.length?null:all.join("\n");
}
