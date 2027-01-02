// Como o aluno escreve: separar afirmações, reconhecer respostas finais e nomes de grandezas.
// Usado por stepDevelopment.js.
import {lettersIn,sameValue} from "./mathReadings.js";
import {remembered} from "./remembered.js";

// O teclado do telemóvel escreve «. » quando se carrega duas vezes no espaço. Um ponto seguido
// de espaço só pode ser decimal entre dois algarismos («2. 5»), e esse não se toca.
// Encostado a uma letra ou a um parêntese, o ponto é o sinal de vezes: «(x−3).(x+3)», «6x.(x²+1)²».
export const cleanMathPunctuation=remembered(text=>text
    .replace(/(^|\S)(\s*)\.[ \t\u00a0]+(?=(\S?))/gu,(match,before,space,after)=>/\d/.test(before)&&!space&&/\d/.test(after)?match:`${before} `)
    .replace(/[ \t]*[.,;]+[ \t]*(?=\r?\n|$)/gu,"")
    .replace(/([\p{L}\d)²³′'])[ \t]*\.(?=[\p{L}(√])|([\p{L})²³′'])\.(?=\d)/gu,(match,left,before)=>`${left??before}·`)
    .trim());

const SUPERSCRIPTS="⁰¹²³⁴⁵⁶⁷⁸⁹",SUBSCRIPTS="₀₁₂₃₄₅₆₇₈₉";
export const compact=remembered(text=>text.toLowerCase().replace(/\s+/g,"").replace(/[−–]/g,"-").replace(/[′’]/g,"'")
  .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/gu,power=>`^${[...power].map(digit=>SUPERSCRIPTS.indexOf(digit)).join("")}`)
  .replace(/[×·]/g,"*").replace(/:/g,"/"));
export const sidesOf=statement=>String(statement).split("=").map(side=>side.trim());

// Afirmações do aluno: separadas por mudança de linha, ⇔, ⇒ (e variantes) ou «logo», «então»…
// A seta de um limite («lim(x→2)») não separa nada. `accepts`: uma resposta que já se aceita
// inteira («A=3; B=1; C=0») não se parte nas vírgulas.
export const splitStatements=(value,accepts=null)=>accepts?statementsIn(value,accepts):plainStatements(value);
const plainStatements=remembered(text=>statementsIn(text,()=>false));
function statementsIn(value,accepts){
  const parts=String(value??"").replace(/\([^()]*(?:→|->)[^()]*\)|lim\s*_?\{?\s*\p{L}\s*(?:→|->)/giu,part=>part.replace(/→|->/gu,"\u0001"))
    .split(/\r?\n|<=+>|<-+>|[=-]+>|[⇔⟺↔⇒⟹→]|(?<![\p{L}])(?:logo|ent[ãa]o|donde|portanto)(?![\p{L}])/iu);
  if(parts.length>60)return parts; // não é uma resolução que se leia
  return parts.map(row=>row.replace(/\u0001/gu,"→").replace(/>=/g,"≥").replace(/<=/g,"≤")).flatMap(row=>accepts(row)?[row]:splitListed(row))
    .map(row=>cleanMathPunctuation(row).replace(/^[,;:\s]+/u,"")).filter(Boolean)
    // «x=2 porque x>1»: a justificação não faz parte da igualdade.
    .map(row=>accepts(row)?row:row.replace(/\s*,?\s(?:porque|pois|já que|visto que|uma vez que)\s.*$/iu,""));
}
// «3x−12=0, x=4», «2+4=6; 6+4=10», «S=6 e n=4»: outra igualdade a seguir a uma vírgula, a um ponto
// e vírgula ou a «e», fora de parênteses. «1,5x» não tem espaço nem letra a seguir à vírgula.
function splitListed(source){
  // «]47, 53[»: a vírgula de um intervalo aberto não separa nada.
  const text=source.replace(/[\][][^\][=<>]*[;,][^\][=<>]*[\][]/gu,part=>part.replace(/,/g,"\u0002").replace(/;/g,"\u0003"));
  return rowsOf(text).map(row=>row.replace(/\u0002/g,",").replace(/\u0003/g,";"));
}
// Outra igualdade, ou outra frase («…, o limite é 6»), a seguir a uma vírgula, a um ponto e vírgula ou a «e».
const NEXT={
  ",":/^(?:\s+|(?=\p{L}))(?:[^,;=]|(?<=\d),(?=\d))*[=≈]|^\s+[oa]s?\s+\p{L}{3,}\s+(?:\p{L}+\s+){0,3}(?:é|são)\s/iu,
  ";":/^(?:[^,;=]|(?<=\d),(?=\d))*[=≈]|^\s+(?:[oa]s?\s+)?\p{L}{3}/iu,
  e:/^\s+(?![-−+*×·/^=)])(?:[^,;=]|(?<=\d),(?=\d))*[=≈]/u
};
// «e+1−1=e»: aqui «e» é a constante, e não liga duas igualdades.
const joinsRows=before=>!/[-−+*×·/^=(]\s*$/u.test(before)&&(/[=≈]/u.test(before)||/\p{Lu}\s*\([^()]*[,;][^()]*\)\s*$/u.test(before));
function rowsOf(text){
  const rows=[];let depth=0,start=0;
  for(let index=0;index<text.length;index++){
    const char=text[index];
    if("([{".includes(char))depth++;
    else if(")]}".includes(char))depth=Math.max(0,depth-1);
    else if(!depth&&(char===","||char===";"||(char==="e"&&/\s/.test(text[index-1]||"")&&/\s/.test(text[index+1]||"")))){
      if(!NEXT[char].test(text.slice(index+1))||(char==="e"&&!joinsRows(text.slice(start,index))))continue;
      rows.push(text.slice(start,index));start=index+1;
    }
  }
  return [...rows,text.slice(start)];
}

// As frases de uma linha: «C(5,2)=10 comissões, porque a ordem não importa», «P=3/5, pela regra de Laplace».
const LINKS="logo|ent[ãa]o|portanto|donde|assim|por isso|porque|pois|j[áa] que|visto que|uma vez que|pel[ao]|segundo a|onde|em que|nos dois casos|em ambos os casos";
// «…=2≠0 → não são perpendiculares»: a seta também acaba a frase; em «x → infinito», não.
const SENTENCE_END=/(?<=[\d)[\]}€%²³°π]|\)['′]|\p{L}{3}|\d\p{Ll}|\s(?:d[eo]|[aà]o?|em|por)\s\p{L}|(?<!\p{L})(?:A[VHO]|CE|u\.?a))\.\s+(?=[^\s=])|(?<=[\d)[\]}€%²³°!])\s*(?:-+>|→|⇒|=+>)\s*(?=(?!lim|sen|sin|cos|tan|log)\p{L}{3})/u,LINKED=new RegExp(`\\s*[,;:]?\\s+(?=(?:${LINKS})(?!\\p{L}))|\\s*[,;]\\s+(?=(?:[ao]s?\\s+)?\\p{L}{3,}(?:\\s|$)(?![^,;]*=))|(?<=\\p{L}{3})\\s+e\\s+(?=\\p{L}\\s*=)|(?<=[\\d)])\\s+quando\\s+(?=\\p{L}\\s*=)`,"iu");
// «Como», «São 4 observações», «Há 3 vermelhas»: palavras que só ligam.
const OPENING=new RegExp(`^(?:(?:${LINKS}|como|e|tem de ser|t[êe]m de ser|tem que ser|temos de ter|deve ser|[ée] preciso(?: que)?|s[óo] (?:existe|est[áa] definid[oa]) (?:se|quando))\\s*,?\\s+(?=\\S)|(?:s[ãa]o|h[áa]|temos|tenho|existem|ficam?|fic(?:o|a|am|amos) com)\\s+(?=\\d))`,"iu");
// «Pela regra de Ruffini: x²−2x−3»: o que se usou não faz parte da resposta.
const METHOD=/^(?:(?:pel[ao]|por|usando|aplicando|com)\s+)?(?:[ao]\s+)?(?:regra|m[ée]todo|f[óo]rmula|algoritmo|esquema|teorema)(?!\p{L})[^:=\d]*:\s*(?=\S)/iu;
// «pela lei de Laplace P=3/5».
const LAW=/^pel[ao]\s+(?:regra|lei|f[óo]rmula|teorema|defini[çc][ãa]o)(?:\s+d[eoa]s?\s+\p{L}+)?\s*,?\s+(?=\p{L}[^\s=]{0,8}\s*=)/iu;
const opened=text=>text.replace(METHOD,"").replace(LAW,"").replace(OPENING,"").trim();
export const sentencesIn=line=>String(line).split(SENTENCE_END).map(opened).filter(Boolean);
// «P=3/5 (regra de Laplace)»: a observação entre parênteses é outra frase.
export const clausesIn=line=>String(line).replace(/\s+\((\p{L}{3}[^()]*\p{L}{3}[^()]*|[-−]?\d[^()]*\s\p{L}{3}[^()]*\s\p{L}{3}[^()]*|\p{L}{1,2}\s[^()\d=]*\p{L}{4}[^()\d=]*|[^()]*=[^()]*\s\p{L}{4}[^()]*)\)\s*$/u,", por isso $1").split(LINKED).map(opened).filter(Boolean);
// «casos possíveis: 3+2=5, favoráveis: 3», «2+4+4+6=16, 4 valores», «C(10)=4+15=19, 19 €»: outra ideia. Primeiro vê-se
// o que vem a seguir à vírgula, e só depois o que está para trás: ao contrário, um texto comprido prendia o ecrã.
function apartIn(line){
  const text=String(line),parts=[];
  let from=0;
  for(const {0:gap,index} of text.matchAll(/,\s+/gu)){
    const after=text.slice(index+gap.length,index+gap.length+80),labelled=/^(?:\p{L}|(?:os\s+)?\d\s+\p{L}{3})[^,;:=\d]{0,40}:\s*[-−\d(√]/u.test(after),counted=/^\d+(?:[.,]\d+)?\s*(?:€|\p{L}{2})/u.test(after);
    if(!labelled&&!counted)continue;
    const before=text.slice(0,index),colon=before.lastIndexOf(":"),equal=before.lastIndexOf("=");
    if(!(labelled&&colon>=0&&/\d/u.test(before.slice(colon)))&&!(counted&&equal>before.lastIndexOf(",")&&/\d$/u.test(before)))continue;
    parts.push(text.slice(from,index));
    from=index+gap.length;
  }
  return [...parts,text.slice(from)];
}
// As igualdades que a linha enumera («soma=16, média=4»), também sem a comparação final («u·v=2≠0»).
export const listedIn=line=>apartIn(line).flatMap(part=>part.split(/:(?<==[^:]*:)\s+(?=[^:=]+=)/u)).flatMap(splitListed).flatMap(text=>text.split(/,\s+(?=(?:[^,;=]|(?<=\d),(?=\d))*[<>≤≥])/u)).map(text=>text.trim()).filter(Boolean).flatMap(text=>{
  const plain=text.replace(/(?:≠|!=|<|>|≤|≥)(?<==[^=≠<>≤≥]*[\d)²³€]\s*(?:≠|!=|<|>|≤|≥))[^=≠<>≤≥]*$/u,"").trim();
  return plain===text?[text]:[plain,text];
});

// «{2;3}», «(3,4)», «]1,+∞[»: tipo de parênteses e componentes; null se não for uma resposta destas.
export function structure(value){
  const text=compact(value),open=text[0],close=text.at(-1);
  if(text.length<3||!"([{]".includes(open)||!")]}[".includes(close))return null;
  const parts=[];let depth=0,start=1;
  for(let i=1;i<text.length-1;i++){
    if("([{".includes(text[i]))depth++;
    else if(")]}".includes(text[i])){if(--depth<0)return null}
    else if(depth===0&&(text[i]===";"||(text[i]===","&&!text.includes(";")))){parts.push(text.slice(start,i));start=i+1}
  }
  parts.push(text.slice(start,-1));
  if(depth!==0||parts.some(part=>!part)||(parts.length<2&&open!=="{"))return null;
  return {open,close,parts};
}
// Parcelas («3», «+2(10−1)») ou fatores de uma conta, fora de parênteses.
export function piecesOf(text,separator){
  const pieces=[];let depth=0,start=0;
  [...text].forEach((char,index)=>{
    if("([{".includes(char))depth++;
    else if(")]}".includes(char))depth--;
    else if(!depth&&index>start&&separator.test(char)&&!/[-+*/^(]/.test(text[index-1])){pieces.push(text.slice(start,index));start=index}
  });
  return [...pieces,text.slice(start)];
}
export const isPlainNumber=value=>/^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)%?$/.test(compact(value));
export const isPlainFraction=value=>/^[+-]?\d+\/\d+$/.test(compact(value));
// Uma resposta final («5», «5π/6», «√13», «−1+2i», «(3,4)»), por oposição a uma conta por fazer
// («50−32», «√25·2», «12/3», «(4−1,6−2)»).
const NUMBER="\\d+(?:[.,]\\d+)?",TERM=`(?:(?:${NUMBER})?\\*?(?:π|e|∞|√${NUMBER})|${NUMBER})`;
const FINAL=new RegExp(`^[+-]?${TERM}(?:/(?:${NUMBER}|e))?$`,"u"),COMPLEX=new RegExp(`^(?:[+-]?${TERM}(?:/${NUMBER})?(?=[+-]))?[+-]?(?:${TERM}(?:/${NUMBER})?\\*?)?i$`,"u");
export function isFinal(value){
  const inner=structure(value);
  if(inner)return inner.parts.every(part=>isFinal(part)||isPlainFraction(part));
  const text=compact(value);
  return !isPlainFraction(text)&&(FINAL.test(text)||COMPLEX.test(text)||/^\p{L}$/u.test(text));
}
// A mesma forma com outros números ou sinais: «3x²+2» e «3x²−2», «(x−3)(x+2)» e «(x−3)(x+3)».
export const shape=value=>compact(value).replace(/(\d)\*(?=[\p{L}(])/gu,"$1").replace(/\d+(?:[.,]\d+)?/g,"#").replace(/[+-]/g,"±");

// «S=6 e n=4»: há palavras pelo meio, por isso não é uma só cadeia de igualdades.
export const hasWords=text=>/[;∧∨]|,\s|(?<!\p{L})(?:e|ou|mas|com|se|pois|porque)(?=\s)|\p{L}{3,}\s+\p{L}{2,}/iu.test(String(text));

// ---------- nomes das grandezas ----------
// «x», «f′(2)», «u₁₀», «S₆», «|z|», «média», «P(A|B)».
const NAME=/^(?:\|{1,2}|‖)?\p{L}[\p{L}\p{M}\d₀-₉ₙ_']*(?:\|{1,2}|‖)?(?:\([^()]*\))?[₀-₉]*$/u;
const looksLikeName=value=>NAME.test(compact(value));
export const nameKey=remembered(text=>compact(text).replace(/‖|\|\|/gu,"|").replace(/[₀-₉]/gu,char=>SUBSCRIPTS.indexOf(char)).replace(/ₙ/g,"n").replace(/[_{}]/g,"").replace(/(\d)\.(?=\d)/g,"$1,").replace(/(\d)\*(?=[\p{L}(])/gu,"$1"));
// Outras maneiras habituais de escrever o mesmo nome: «u10» por «u₁₀», «AB» ou «d(A,B)» por
// «|AB|», «x̄» por «média», «IC» por «IC a 95%», «u(x)» por «u», «y» por «C(x)», «f(2)» por
// «mínimo», «Re(z)» por «a».
function sameName(typed,name,names=[]){
  const [a,b]=[typed,name].map(nameKey);
  if(a===b)return true;
  const segment=key=>key.match(/^\|?(\p{L}{2})\|?$/u)?.[1]||key.match(/^d\((\p{L})[,;](\p{L})\)$/u)?.slice(1).join("");
  const bare=key=>key.replace(/\(\p{L}\)$/u,""),primes=key=>key.match(/^\p{L}('*)\(\p{L}\)$/u)?.[1];
  const words=String(name).trim().split(/\s+/);
  return (!!segment(a)&&segment(a)===segment(b))||bare(a)===bare(b)
    ||(words.length>1&&nameKey(words[0])===a)
    ||(/^y'*$/.test(a)&&primes(b)===a.slice(1))
    ||(/^m[ée]dia$/u.test(b)&&/^x[\u0304\u0305]$/u.test(a))
    ||(/^m[íi]nimo$|^m[áa]ximo$/u.test(b)&&/^\p{L}\([^()]+\)$/u.test(a)&&!names.some(other=>/^\p{L}\([^()]+\)$/u.test(nameKey(other))))
    ||(b==="a"&&/^re\(\p{L}\)$/u.test(a))||(b==="b"&&/^im\(\p{L}\)$/u.test(a));
}
// «f′(3)» por «f′(2)», «z⁴» por «z³»: só um número ou um sinal trocado no nome.
export function miscopiedName(typed,name){
  const [a,b]=[typed,name].map(value=>nameKey(value).match(/\^\(?-?\d+\)?|\d+(?:,\d+)?|./gu)||[]);
  let start=0,end=0;const shortest=Math.min(a.length,b.length);
  while(start<shortest&&a[start]===b[start])start++;
  while(end<shortest-start&&a.at(-1-end)===b.at(-1-end))end++;
  const [x,y]=[a.slice(start,a.length-end),b.slice(start,b.length-end)];
  if(x.length>1||y.length>1||!(x.length+y.length))return false;
  // «x₁» não é um «x» mal copiado, nem «r²» um «r».
  if((looksLikeName(typed)||looksLikeName(name))&&!(x.length&&y.length))return false;
  return [...x,...y].every(token=>/^(?:\^\(?-?\d+\)?|\d+(?:,\d+)?|[-+*/])$/.test(token));
}
const LIMITS=/^∫\(?-?\d+(?:[.,]\d+)?[\^,;]/u;
// De que fala o primeiro membro? "own": da grandeza pedida; "miscopied": dela, com um número ou
// um sinal trocado; "value": é uma conta; "formula": uma expressão que não se lê («Δy/Δx»,
// «(x³−2x)′»); "other": de outra grandeza.
// Quando a etapa não pede nenhum nome (`free`), qualquer um serve: «u₁₀=3+2(10−1)». Só o de outra
// etapa com outro valor é que não («|z|=25», se |z|=5). E «P(5)≈1403» é a grandeza pedida se
// P(5)=1000×1,07⁵ for a expressão escrita numa etapa anterior. `sameAs(valor)`: igual ao pedido?
export function kindOf(first,{isName,names,others,free,reads,sameAs}){
  // «|z|³» e «|z³|» são a mesma grandeza.
  if(isName(first)||names.some(name=>sameName(first,name,names)||sameValue(first,name,{letters:lettersIn(name),strict:true})===true))return "own";
  const key=nameKey(first),nameLike=looksLikeName(first),rival=others.find(other=>other.key===key);
  if(!lettersIn(first).length&&sameAs(first)===true)return "value";
  if(rival){
    const same=sameAs(rival.value);
    if(rival.formula&&same===true)return "own";
    if(!free||same===false)return "other";
  }
  if(reads(first)&&!(nameLike&&lettersIn(first).length))return "value";
  if(free)return nameLike?"own":"formula";
  if(names.some(name=>miscopiedName(first,name)))return "miscopied";
  // Uma primitiva («∫f(x)dx») não é o integral definido que se pede.
  if(nameLike||(/^∫/.test(key)&&!LIMITS.test(key)&&names.some(name=>LIMITS.test(nameKey(name)))))return "other";
  return "formula";
}
