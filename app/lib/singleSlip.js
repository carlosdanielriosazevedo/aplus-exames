// Um engano isolado numa resolução: um algarismo ou um sinal trocado.
//
// Critérios gerais da prova 635 (IAVE, 2026), por palavras nossas: um número mal copiado ou um engano
// ocasional numa conta tira 1 ponto à etapa onde acontece (situações 7 e 8), e o resto conta pelo que lá
// está. Numa resolução seguida, «G=((1+6+0)/3,(0+0+3)/3)=(2,1)» deixa de se ler em quatro etapas por causa
// de um «1». Aqui procura-se esse algarismo, troca-se pelo certo e corrige-se outra vez.
//
// Uma resposta errada não é um engano só por estar perto da certa. A troca só vale se for a própria
// resolução a prová-la:
// - havia uma conta que não dá o que lá está, e passa a dar («4+9×2=21»); ou
// - uma etapa a seguir está certa e não podia estar, se viesse do número errado («f′(x)=4x²−2», e depois
//   «f′(2)=12−2=10»); ou
// - é um só algarismo, o número certo está escrito noutro sítio, o errado não, e tudo o resto está certo
//   («x=π/6», e depois «S={π/7; 5π/6}»).
// Se o aluno continuou a partir do engano, não há nada a trocar: conta a Nota 2 (stepChains.js).
import {clausesIn,listedIn,sentencesIn,sidesOf,splitStatements} from "./mathWriting.js";
import {coefficients,fractionOf,near} from "./stepValues.js";
import {unknownsIn} from "./mathReadings.js";

// `LINES`, `READINGS`: para lá disto não se procura mais, para o ecrã nunca ficar preso num telemóvel lento.
const RAISED="⁰¹²³⁴⁵⁶⁷⁸⁹",ROUNDS=2,TRIES=8,LINES=30,READINGS=1000;
const hasText=value=>typeof value==="string"&&value.trim().length>0;
// Os pontos, já sem o que se desconta no fim à pergunta toda (situações 6, 11 e 18).
const OVERALL=["copied_data_error","intermediate_rounding","formal_notation_error"];
const total=rows=>rows.reduce((sum,row)=>sum+row.points,0)-OVERALL.filter(reason=>rows.some(row=>row.reason===reason)).length;
const isMinus=char=>/[-−–]/.test(char);
const raised=text=>[...text].map(char=>RAISED[char]??char).join("");

// ---------- números e sinais ----------
// Com o sítio onde estão. «u10» e «x₁» são nomes, não números. `key`: o número, sem o sinal; um expoente só
// se compara com outro expoente. `whole`: está sozinho («x=3», «(2,1)»), não é parte de uma conta.
function tokensIn(text){
  const found=[];
  for(const match of text.matchAll(/\d+(?:[.,]\d+)?|[⁰¹²³⁴⁵⁶⁷⁸⁹]+|[-−–+]/gu)){
    const [value]=match,start=match.index,end=start+value.length,before=text.slice(0,start).trimEnd(),last=before.at(-1)||"",next=text.slice(end).trimStart()[0]||"";
    if(/[-−–+]/.test(value)){
      if(/[\d(√π\p{L}]/u.test(next)&&text[end]!=="∞")found.push({start,end,value,sign:true,unary:!/[\p{L}\d)\]}²³⁴⁵π°!]/u.test(last)});
      continue;
    }
    const name=RAISED.includes(value[0])?null:text.slice(0,start).match(/(\p{L}+)_?$/u)?.[1];
    if(name?.length===1&&!(/c/iu.test(name)&&/[\d⁰¹²³⁴⁵⁶⁷⁸⁹]$/u.test(text.slice(0,start-1))))continue;
    const exponent=RAISED.includes(value[0])||last==="^",digits=RAISED.includes(value[0])?[...value].map(char=>RAISED.indexOf(char)).join(""):value.replace(".",",");
    const negative=isMinus(last),lead=negative?before.slice(0,-1).trimEnd().at(-1)||"":last,unary=!/[\p{L}\d)\]}²³⁴⁵π°!+*/×·^√]/u.test(lead)||/\p{L}{2,}\s*[-−–]?\s*$/u.test(text.slice(0,start));
    const whole=!exponent&&unary&&!/[-−–+*/×·^(√π²³⁴⁵⁶⁷⁸⁹°]/u.test(next)&&!/^\s*\p{L}(?!\p{L})(?!\s*(?:\/|$))/u.test(text.slice(end));
    const add=(from,to,number,extra={})=>found.push({start:from,end:to,value:text.slice(from,to),key:exponent?`^${number}`:number,exponent,negative:extra.second?false:negative,unary,whole});
    const [first,second]=digits.split(",");
    // «(2,1)» e «C(5,2)»: a vírgula também pode separar dois números.
    if(second===undefined||!/c\($/iu.test(text.slice(0,start)))add(start,end,digits);
    if(second!==undefined){add(start,start+first.length,first);add(end-second.length,end,second,{second:true})}
  }
  return found;
}
const numbersIn=text=>tokensIn(text).filter(({sign})=>!sign);
const swapped=(text,{start,end},piece)=>text.slice(0,start)+piece+text.slice(end);
// As trocas possíveis de um sinal: «−» por «+», ou um sinal a mais ou a menos no início.
function signSwaps(token){
  if(token.sign)return [{token,piece:token.unary?"":isMinus(token.value)?"+":"−",sign:true}];
  return token.unary&&!token.negative&&!token.exponent?[{token,piece:`−${token.value}`,sign:true}]:[];
}
const numberSwap=(token,number)=>({token,piece:RAISED.includes(token.value[0])?raised(number):number,number});
// «(3,1)» por «(2,1)»: trocou-se só o 3.
function smallestSwap(token,number,tokens,text){
  const [mine,theirs]=[token.key,number].map(text=>text.split(",")),pair=/[[({]\s*[-−]?$/u.test(text.slice(0,token.start))&&/^\s*[\])}]/u.test(text.slice(token.end));
  const part=pair&&mine.length===2&&theirs.length===2?[0,1].filter(index=>mine[index]!==theirs[index]):[];
  const inner=part.length===1?tokens.find(other=>other!==token&&other.start>=token.start&&other.end<=token.end&&(part[0]?other.end===token.end:other.start===token.start)):null;
  return inner?numberSwap(inner,theirs[part[0]]):numberSwap(token,number);
}
// «1060» por «1050», «21» por «12»: um algarismo trocado, a mais ou a menos, ou dois pela ordem errada.
function oneDigit(a,b){
  if(a===b)return false;
  let start=0,end=0;
  while(start<Math.min(a.length,b.length)&&a[start]===b[start])start++;
  while(end<Math.min(a.length,b.length)-start&&a.at(-1-end)===b.at(-1-end))end++;
  const [x,y]=[a.slice(start,a.length-end),b.slice(start,b.length-end)];
  return (x.length<2&&y.length<2)||(x.length===2&&y.length===2&&x[0]===y[1]&&x[1]===y[0]);
}

// ---------- o que a resolução mostra ----------
// O termo à volta de um número: «5π/6», «1402,55», «3/5».
function termAt(text,start,end){
  let from=start,to=end;
  while(from>0&&/[\dπ√/,.]/u.test(text[from-1]))from--;
  while(to<text.length&&/[\dπ√/,.]/u.test(text[to]))to++;
  return text.slice(from,to).replace(/^[/,.]+|[/,.]+$/gu,"");
}
// O número certo está escrito noutro sítio, e o errado não? «6/30», por «6/18», é outra probabilidade, e
// não um engano: 30 é um número do problema.
function writtenElsewhere(texts,given,{line,token,piece,number,sign,text}){
  const others=texts.flatMap((other,index)=>numbersIn(other).filter(({start,end})=>index!==line||end<=token.start||start>=token.end));
  if(sign){
    // «3+2i», depois de «1−3=−2»: o número com o sinal certo está sozinho noutro sítio.
    const moved=token.sign?numbersIn(texts[line]).find(({start})=>start>=token.end):token;
    if(!moved)return false;
    const same=others.filter(found=>found.start!==moved.start&&found.whole&&found.key===moved.key),negative=!token.sign||!isMinus(token.value);
    return same.some(found=>found.negative===negative)&&!same.some(found=>found.negative!==negative);
  }
  const term=termAt(text,token.start,token.end+piece.length-(token.end-token.start)),key=token.exponent?`^${number}`:number;
  if(/[π√/]/u.test(term)&&/[^\d]/u.test(term)&&texts.some((other,index)=>(index===line?[other.slice(0,token.start),other.slice(token.end)]:[other]).some(rest=>rest.split(/[^\dπ√/,.]+/u).includes(term))))return true;
  if(!oneDigit(token.key,key))return false;
  const isWritten=found=>found.key===key||(number!=="2"&&found.key===`^${number}`);
  if(token.whole&&others.some(found=>found.whole&&found.key===key&&found.negative===token.negative)&&!others.some(found=>found.whole&&found.key===token.key&&found.negative===token.negative))return true;
  // «96%», quando o enunciado diz 95%: um dado mal copiado. Um algarismo só («4/5») pode ser outra contagem.
  return (others.some(isWritten)||(number.length>1&&given.some(isWritten)))&&![...given,...others].some(found=>found.key===token.key);
}

// ---------- trocas que vale a pena experimentar ----------
const formsOf=spec=>[...new Set([spec.expected,...(spec.accepted||[])].map(String))];
// Os números que só estão num dos lados: {from, to} se for um em cada.
function oneDifferent(mine,theirs){
  const left=[...theirs],extra=mine.filter(number=>{const index=left.indexOf(number);if(index<0)return true;left.splice(index,1);return false});
  return extra.length===1&&left.length===1?{from:extra[0],to:left[0]}:extra.length||left.length?null:{};
}
// «3n+1» por «2n+1»: o coeficiente certo, quando só um é diferente.
function rightCoefficient(piece,expected){
  const [mine,theirs]=[piece,expected].map(text=>sidesOf(splitStatements(text).at(-1)||"").at(-1).replace(/^[^:]*\p{L}{3}[^:]*:/u,"")),[letter,...others]=unknownsIn(theirs);
  const [p,q]=letter&&!others.length?[mine,theirs].map(text=>coefficients(text,letter)):[];
  if(!p||!q||p.length!==q.length)return [];
  const wrong=p.flatMap((value,index)=>near(value,q[index])?[]:[index]);
  return wrong.length===1?[String(Math.abs(q[wrong[0]])).replace(".",",")]:[];
}
const outermost=tokens=>tokens.filter(token=>!tokens.some(other=>other!==token&&other.start<=token.start&&other.end>=token.end));
function swapsTowards(spec,piece){
  const mine=outermost(numbersIn(piece)),signs=tokensIn(piece).flatMap(signSwaps);
  // «P(6)=1000×1,07⁵»: só o nome é que tem um número trocado.
  const [head,wantedHead]=[piece,String(spec.expected)].map(text=>/=/.test(text)?outermost(numbersIn(sidesOf(text)[0])).map(({key})=>key):[]),renamed=oneDifferent(head,wantedHead);
  if(renamed?.to!==undefined)return mine.filter(({key})=>key===renamed.from).slice(0,1).map(token=>numberSwap(token,renamed.to));
  if(spec.type==="numeric"){
    const result=formsOf(spec).map(form=>numbersIn(form).at(-1)?.key).find(Boolean),last=mine.at(-1);
    return last&&result?[...(last.key===result?[]:[numberSwap(last,result)]),...signs.filter(({token})=>token===last||token.end<=last.start).slice(-1)]:[];
  }
  const coefficient=spec.type==="expression"?rightCoefficient(piece,String(spec.expected)):[];
  return mine.flatMap(token=>coefficient.filter(number=>number!==token.key&&!token.exponent).map(number=>numberSwap(token,number))).concat(coefficient.length?signs:[],formsOf(spec).flatMap(form=>{
    const different=oneDifferent(mine.map(({key})=>key),outermost(numbersIn(form)).map(({key})=>key));
    if(!different)return [];
    return different.to===undefined?signs:mine.filter(({key})=>key===different.from).map(token=>smallestSwap(token,different.to.replace("^",""),numbersIn(piece),piece));
  }));
}
// «2(cos(2π/3)+i sen(π/3))»: o ângulo tem de ser o mesmo nos dois.
function angleSwaps(piece){
  const [all,before,first,between,second]=piece.match(/^(.*?cos\s*\(?\s*)([-−]?[\dπ/]+)(\s*\)?\s*\+\s*(?:i\s*[×·*]?\s*)?sen\s*\(?\s*)([-−]?[\dπ/]+)/u)||[];
  if(!all||first===second)return [];
  const swap=(start,value,other)=>({token:{start,end:start+value.length,value,key:value,unary:true,whole:true},piece:other,number:other});
  return [swap(before.length,first,second),swap(before.length+first.length+between.length,second,first)];
}
// Escrita de outra maneira («3cis(2π/3)»), não se pode comparar número a número: experimenta-se cada um.
function everySwap(spec,piece){
  const angles=angleSwaps(piece),tokens=tokensIn(piece),numbers=[...new Set(formsOf(spec).slice(0,3).flatMap(form=>numbersIn(form).map(({key})=>key.replace("^",""))))].slice(0,5);
  return tokens.length>10?angles:[...angles,...tokens.flatMap(token=>token.sign?signSwaps(token):numbers.filter(number=>number!==token.key.replace("^","")&&!/,/.test(token.key+number)).map(number=>numberSwap(token,number)))];
}
// Onde pode estar a resposta de uma etapa: na linha toda, numa igualdade, no último membro dela
// («=(x−3)²−3») ou só no nome («P(6)=…»).
function piecesIn(text){
  const pieces=splitStatements(text).flatMap(statement=>{const sides=sidesOf(statement);return sides.length>2?[statement,sides.at(-1)]:sides.length>1?[statement,sides.at(-1)]:[statement]});
  return [...new Set([text,...pieces,...pieces.map(piece=>piece.replace(/\s+\(\p{L}{3}.*$|[,;.]\s.*$/u,"")),...sentencesIn(text),...sentencesIn(text).flatMap(clausesIn),...sentencesIn(text).flatMap(clausesIn).flatMap(listedIn)])].map(piece=>({piece,offset:text.lastIndexOf(piece)})).filter(({piece,offset})=>piece&&offset>=0);
}
// Que número tinha de lá estar para a conta dar certo? Experimenta-se mudar esse número e vê-se quanto falta;
// numa divisão é preciso repetir. Sem se saber quanto falta, servem os outros números da linha.
function rightNumbers(source,token,{gap,value}){
  if(token.exponent)return Array.from({length:10},(_,digit)=>String(digit));
  const decimals=(token.key.split(",")[1]||"").length,show=found=>String(Number(found.toFixed(decimals))).replace(".",","),missing=number=>gap?.(swapped(source,token,String(number).replace(".",",")))||[];
  const start=Number(token.key.replace(",",".")),before=missing(start),solved=before.flatMap((difference,index)=>{
    let [x,y,at,to]=[start,start+1,difference,missing(start+1)[index]];
    for(let round=0;round<12&&Number.isFinite(at)&&Number.isFinite(to)&&Math.abs(to)>1e-9&&Math.abs(to-at)>1e-12;round++){const next=y-to*(y-x)/(to-at);[x,at]=[y,to];y=Number(next.toFixed(10));to=missing(y)[index]}
    return Math.abs(to)<=1e-6?[y]:[];
  });
  // «2π−π/6=11π/12»: num denominador, a procura pode não lá chegar.
  const below=/\/\s*$/u.test(source.slice(0,token.start))?Array.from({length:12},(_,index)=>index+1).filter(number=>missing(number).every(difference=>Math.abs(difference)<=1e-6)&&missing(number).length):[];
  const known=[...below,...solved,...(Number.isFinite(value)?[Math.abs(value)]:[])].filter(found=>Number.isFinite(found)&&found>=0&&found<1e7).map(show);
  return known.length?known:numbersIn(source).map(({key})=>key).filter(key=>!/[\^,]/.test(key));
}
// Onde começa uma afirmação: em «1+C=3 ⇔ C=3», «C=3» é a segunda.
function startOf(text,statement){
  for(let at=text.indexOf(statement);at>=0;at=text.indexOf(statement,at+1))if(!/[-−–+*/×·=(^√\p{L}\d]\s*$/u.test(text.slice(0,at))||/(?:<=+>|=+>|->)\s*$/u.test(text.slice(0,at)))return at;
  return text.indexOf(statement);
}
function repairs(question,texts,rows,{slips,isRight,valueOf}){
  const found=[],given=numbersIn(question.q||""),losing=question.response.steps.map((spec,index)=>({spec,index})).filter(({index})=>rows[index].points<rows[index].maxPoints);
  const add=(line,{token,...swap},offset,extra)=>{
    // «7/(x−3)→0»: o que tende para zero não é um número mal copiado.
    if(token.key==="0"&&/→\s*$/u.test(texts[line].slice(0,token.start+offset)))return;
    const moved={...token,start:token.start+offset,end:token.end+offset},text=swapped(texts[line],moved,swap.piece),known=found.find(other=>other.line===line&&other.text===text);
    if(known)Object.assign(known,extra);else found.push({line,token:moved,...swap,text,...extra});
  };
  // 1. Contas que não dão o que lá está: cada número e cada sinal da conta.
  for(const {line,statement,chain,...slip} of slips.flatMap(slip=>slip.other?[slip,slip.other]:[slip])){
    const source=texts[line].includes(statement)?statement:texts[line],offset=startOf(texts[line],source);
    for(const token of tokensIn(source)){
      const numbers=token.sign?[]:chain&&!slip.gap?losing.flatMap(({spec})=>numbersIn(spec.expected)).map(({key})=>key.replace("^","")):rightNumbers(source,token,slip);
      for(const swap of [...[...new Set(numbers)].filter(number=>number!==token.key.replace("^","")).map(number=>numberSwap(token,number)),...signSwaps(token)]){
        // «3+9×2=3+16=19»: com 18 no lugar de 16, o resultado também muda.
        const text=swapped(source,swap.token,swap.piece),later=swap.sign?[]:carried([source],{line:0,...swap,text},valueOf);
        if(slip.fixed(text)||(later.length&&slip.fixed(applied([source],[{line:0,start:token.start,end:token.end,piece:swap.piece},...later])[0])))add(line,swap,offset,{[chain?"chain":"calculation"]:true,...(slip.kind==="concept"?{concept:true}:{})});
      }
    }
  }
  // 2. Respostas erradas que passam a certas com uma só troca. Uma linha que já é a resposta certa de outra
  // etapa, e mais nada, não tem o que trocar.
  const settled=text=>!/[<>≤≥]/u.test(text)&&splitStatements(text).length===1&&sidesOf(text).length<3&&sentencesIn(text).flatMap(clausesIn).length<2&&rows.some(row=>row.correct&&!row.followedOwnError&&row.answer===text);
  let readings=0;
  for(const {spec,index} of losing)texts.forEach((text,line)=>{
    if(settled(text))return;
    for(const {piece,offset} of piecesIn(text)){
      const right=swaps=>swaps.filter(swap=>readings++<READINGS&&isRight(spec,swapped(piece,swap.token,swap.piece))),near=right(swapsTowards(spec,piece));
      for(const swap of near.length||spec.type==="numeric"?near:right(everySwap(spec,piece)))add(line,swap,offset,{index});
    }
  });
  return found.map(repair=>({...repair,elsewhere:writtenElsewhere(texts,given,repair),close:!repair.sign&&oneDigit(repair.token.key.replace("^",""),repair.number)})).sort((a,b)=>Number(!!b.calculation)-Number(!!a.calculation)||Number(b.elsewhere)-Number(a.elsewhere)).slice(0,TRIES);
}

// ---------- a resolução corrigida ----------
// O mesmo valor errado a seguir («x=8+1=10», e depois «S={10}») é o mesmo engano: troca-se também. `value`:
// quanto vale a conta onde está o engano, antes e depois da troca.
function carried(texts,repair,valueOf){
  const {line,token,piece,text}=repair,before=texts[line],shift=piece.length-(token.end-token.start),[wrong,right]=[termAt(before,token.start,token.end),termAt(text,token.start,token.end+shift)];
  const [mine,theirs]=[[before,token.end],[text,token.end+shift]].map(([source,end])=>valueOf(memberAt(source,end))),moved=new Map();
  // «(3,1)» tanto pode ser um número com vírgula como dois: nos pares, comparam-se também um a um.
  const later=(source,from)=>{const numbers=numbersIn(source),outer=outermost(numbers),pairs=outer.filter(token=>/,/.test(token.key)&&/[[({]\s*[-−]?$/u.test(source.slice(0,token.start))&&/^\s*[\])}]/u.test(source.slice(token.end)));return [...outer,...numbers.filter(token=>pairs.some(pair=>pair!==token&&pair.start<=token.start&&pair.end>=token.end)).map(token=>({...token,inPair:true}))].filter(({start,exponent})=>start>=from&&!exponent)};
  // «x=3 ou x=−2», e depois «(x−3)(x+2)»: no fator, a solução aparece com o sinal contrário.
  const ofFactor=/\(\s*\p{Ll}\s*[-−+]\s*$/u.test(before.slice(0,token.start));
  const unknown=before.slice(0,token.start).match(/(?<!\p{L})(\p{Ll})\s*=\s*[-−]?\s*$/u)?.[1],inFactor=(source,{start})=>!!unknown&&new RegExp(`(?<!\\p{L})${unknown}\\s*[-−+]\\s*$`,"u").test(source.slice(0,start));
  const found=texts.flatMap((source,index)=>index<line?[]:later(source,index===line?token.end:0).flatMap(other=>{
    if(inFactor(source,other)){const at=other.start;return other.negative!==token.negative&&other.value===wrong&&right?[{line:index,start:at,end:other.end,piece:right,whole:true}]:[]}
    // «(x−3)/(x+1)≥0», e depois «[3,+∞[»: aqui é ao contrário.
    if(ofFactor&&index>line&&other.whole&&other.value===wrong&&right)return other.negative!==token.negative?[{line:index,start:other.start,end:other.end,piece:right,whole:true}]:[];
    const term=other.inPair?other.value:termAt(source,other.start,other.end),at=source.lastIndexOf(term,other.start),binary=other.negative&&!other.unary,size=Number(other.key.replace(",",".")),value=binary&&mine>0?size:size*(other.negative?-1:1);
    // «6/3», a fração onde está o número trocado, não é outra.
    if(index===line&&term===wrong&&at<token.end)return [];
    // Em «40−33», o sinal é da conta, e não do 33.
    if(term===wrong&&right&&(other.negative===token.negative||(binary&&!token.negative)||/[π√/]/u.test(term)))return [{line:index,start:at,end:at+term.length,piece:right,whole:other.whole||term!==other.value}];
    const decimals=(other.key.split(",")[1]||"").length,near=(a,b)=>Math.abs(a-b)<=0.5*10**-decimals+1e-9;
    if(!Number.isFinite(mine)||!Number.isFinite(theirs)||near(mine,theirs)||!near(value,mine)||(mine<0)!==(theirs<0)||(decimals===0&&!Number.isInteger(Number(mine.toFixed(9)))&&!/≈|arredond/iu.test(texts.join(" "))))return [];
    // «4−6/3=2» passa a «4−8/3=4/3».
    const whole=value=>Math.abs(value-Math.round(value))<1e-9,fraction=decimals===0&&whole(mine)&&!whole(theirs)?fractionOf(Math.abs(theirs),60):null;
    return [{line:index,start:other.start,end:other.end,piece:fraction?`${fraction[0]}/${fraction[1]}`:String(Math.abs(Number(theirs.toFixed(decimals)))).replace(".",","),whole:other.whole}];
  }));
  for(const edit of found)moved.set(`${edit.line}/${edit.start}`,edit);
  return [...moved.values()];
}
// «x=3 ou x=1», em vez de −1, e depois «x−1»; «b=1», em vez de −1, e depois «y=2x+1»: o sinal também passa.
function carriedSign(texts,{line,token}){
  const before=texts[line].slice(0,token.start),number=token.sign?texts[line].slice(token.end).match(/^\s*(\d+(?:[.,]\d+)?)/u)?.[1]:token.value,letter=before.match(/(?<!\p{L})(\p{Ll})\s*=(?:[^=\p{L}\n]+=)*\s*[-−]?\s*$/u)?.[1];
  if(!number||!letter)return [];
  const pattern=new RegExp(`(?<=${letter==="x"?"(?<!\\p{L})x\\s*":"(?<!\\p{L})[yF][^\\n]*"})([-−+])(?=\\s*${number.replace(/[.,]/u,"[.,]")}(?![\\d.,]*\\d|\\s*\\p{L}))`,"gu");
  const negative=token.sign?isMinus(token.value):token.negative,key=number.replace(".",","),after=texts.flatMap((text,index)=>index<line?[]:[...text.matchAll(pattern)].filter(({index:at})=>index>line||at>token.end).map(({0:sign,index:at})=>({line:index,start:at,end:at+1,piece:isMinus(sign)?"+":"−",whole:true})));
  // «x=3 ou x=−1», em vez de 1, e depois «zeros: −1 e 3»: a solução aparece outra vez, sozinha.
  return [...after,...texts.flatMap((text,index)=>index<line?[]:numbersIn(text).filter(other=>other.whole&&other.key===key&&other.negative===negative&&(index>line||other.start>token.end+number.length)).map(other=>{
    if(!negative)return {line:index,start:other.start,end:other.end,piece:`−${other.value}`,whole:true};
    const at=text.slice(0,other.start).search(/[-−–]\s*$/u);
    return {line:index,start:at,end:other.end,piece:other.value,whole:true};
  })).filter(({line:index,start})=>!after.some(other=>other.line===index&&other.start===start))];
}
// O membro da igualdade onde está o número: «(6+2)−0», em «F(2)−F(0)=(6+2)−0=8». «18. 18/4» são duas frases.
function memberAt(text,end){
  const from=Math.max(...["=","≈","⇔","⇒","\n",". ","; "].map(sign=>text.lastIndexOf(sign,end-1)))+1,to=Math.min(...["=","≈","⇔","⇒","\n",". ","; "].map(sign=>{const at=text.indexOf(sign,end);return at<0?text.length:at}));
  return text.slice(from,to);
}
const applied=(texts,edits)=>texts.map((text,line)=>edits.filter(edit=>edit.line===line).sort((a,b)=>b.start-a.start).reduce((result,edit)=>result.slice(0,edit.start)+edit.piece+result.slice(edit.end),text));
// Onde está um texto, sem ligar aos espaços nem à maneira de escrever: «1+2*10» está em «u10 = 1+2×10».
const LOOSE={"*":"[*×·x]","/":"[/:÷]","-":"[-−–]","'":"['′’´`]"},escape=text=>text.replace(/[.*+?^${}()|[\]\\/-]/g,"\\$&");
function rangeOf(shown,text){
  const pattern=[...shown.trim().matchAll(/\^\(?(\d+)\)?|[⁰¹²³⁴⁵⁶⁷⁸⁹]+|\S/gu)].map(([piece,power])=>power||RAISED.includes(piece[0])?`(?:${power?raised(power):piece}|\\^\\(?${power||[...piece].map(char=>RAISED.indexOf(char)).join("")}\\)?)`:LOOSE[isMinus(piece)?"-":piece]||escape(piece)).join("\\s*");
  const found=pattern?text.match(new RegExp(pattern,"iu")):null;
  return found?{start:found.index,end:found.index+found[0].length}:null;
}
const locate=(row,text)=>[row.answer,row.inView].filter(hasText).map(shown=>rangeOf(shown,text)).filter(Boolean);
const covers=({start,end},repair)=>start<=repair.token.start&&end>=repair.token.start+repair.piece.length;
// As posições da linha trocada, na linha original.
function places({fixed,edits},line){
  const own=edits.filter(edit=>edit.line===line).sort((a,b)=>a.start-b.start);let shift=0;
  const changed=own.map(edit=>{const start=edit.start+shift,end=start+edit.piece.length;shift+=edit.piece.length-(edit.end-edit.start);return {start,end,edit}});
  const back=(position,isEnd)=>{const inside=changed.find(({start,end})=>position>start&&position<end);if(inside)return isEnd?inside.edit.end:inside.edit.start;return position-changed.filter(({end})=>end<=position).reduce((sum,{edit})=>sum+edit.piece.length-(edit.end-edit.start),0)};
  return {touches:({start,end})=>changed.some(part=>part.start<end&&part.end>start),back,text:fixed[line]};
}
// O texto como o aluno o escreveu.
function original(shown,repair){
  const line=hasText(shown)?repair.fixed.findIndex(text=>text.includes(shown)):-1;
  // «xG=(0+6+0)/3=2; yG=…»: a fórmula, lida em duas linhas.
  if(line<0)return hasText(shown)&&shown.includes("; ")?shown.split("; ").map(part=>original(part,repair)).join("; "):shown;
  const {back,text}=places(repair,line),at=text.indexOf(shown);
  return repair.texts[line].slice(back(at,false),back(at+shown.length,true));
}
// Do início da igualdade, da frase ou da coordenada até ao fim: «C.S.={π/7; 5π/6}» dá «{π/7; 5π/6}». Um
// número sozinho leva o nome: «x=4», em «x=4 ou x=1».
function around(text,start,end){
  let from=start,to=end;
  // «São 5 observações», e não a frase de antes nem a de depois.
  while(from>0&&!/[=≈⇔⇒\n]/u.test(text[from-1])&&!/\s(?:ou|v|∨)\s$|[\p{L}\d)][.;]\s$/iu.test(text.slice(0,from)))from--;
  while(to<text.length&&!/[=≈⇔⇒\n]/u.test(text[to])&&!/^\s\(\p{L}{3}|^[;.]\s|^,\s\p{L}{3}|^\s(?:ou|v|∨)\s/iu.test(text.slice(to)))to++;
  const found=text.slice(from,to).replace(/<$/,"").trim().replace(/^>/,"").replace(/[.,;\s]+$/u,"").trim(),name=text[from-1]==="="&&/^[-−]?[\d.,/π√]+$/u.test(found)?text.slice(0,from).match(/[\p{L}][\p{L}\d₀-₉′'()]{0,6}\s*=$/u)?.[0]:"";
  return `${name||""}${found}`;
}
// A igualdade onde está o engano, como o aluno a escreveu.
const wrongStatement=repair=>splitStatements(repair.before).find(piece=>{const range=rangeOf(piece,repair.before);return !!range&&range.start<=repair.token.start&&range.end>=repair.token.end})||"";
// A etapa está certa sem precisar de nada do que se trocou: está noutra linha, ou noutra igualdade.
function isFree(row,spec,repair,isRight){
  const shown=[row.answer,row.inView].find(hasText),found=repair.fixed.map((text,line)=>({line,range:shown?rangeOf(shown,text):null})).filter(({range})=>range);
  if(found.some(({line,range})=>!places(repair,line).touches(range)))return true;
  return found.some(({line})=>splitStatements(repair.fixed[line]).some(piece=>{const range=rangeOf(piece,repair.fixed[line]);return !!range&&!places(repair,line).touches(range)&&isRight(spec,piece)}));
}
// A etapa onde está o engano: a que o contém e deixou de perder pontos.
function ownerOf(graded,rows,repair){
  const holding=graded.map((row,index)=>({index,row,ranges:locate(row,repair.text).filter(range=>covers(range,repair))})).filter(({row,ranges})=>row.points>0&&ranges.length);
  const size=({ranges})=>Math.min(...ranges.map(({start,end})=>end-start)),gained=holding.filter(({index})=>graded[index].points>rows[index].points);
  const [owner]=(gained.length?gained:holding).sort((a,b)=>size(a)-size(b)||Number(b.index===repair.index)-Number(a.index===repair.index)||b.index-a.index);
  return owner?.index??(repair.index!==undefined&&graded[repair.index].points>0?repair.index:graded.findLastIndex((row,index)=>row.points>rows[index].points));
}

// «100×0,05=5» e, a seguir, «100+5=105», quando o capital é 1000 €: o dado mal copiado (situação 6) está em todas as
// contas. Troca-se em todo o lado, e as contas refazem-se.
function withDatum(texts,rows){
  const index=rows.findIndex(({reason,swapped})=>reason==="copied_data_error"&&/^\d+(?:,\d+)?$/u.test(swapped?.typed||"")&&/^\d+(?:,\d+)?$/u.test(swapped?.meant||""));
  if(index<0)return [];
  const {typed,meant}=rows[index].swapped,edits=texts.flatMap((text,line)=>outermost(numbersIn(text)).filter(({key,exponent})=>!exponent&&key===typed).map(token=>({line,start:token.start,end:token.end,piece:meant,token})));
  if(edits.length<2)return [];
  const fixed=applied(texts,edits),[{line,token}]=edits;
  return [{index,datum:true,calculation:true,line,token,piece:meant,number:meant,edits,texts,fixed,text:fixed[line]}];
}
// «6+7+9+10=33» passa a 32, e por isso «40−33=7» passa a «40−32=8»: as contas que vinham do engano refazem-se, uma a
// uma. Cada uma é mais uma troca, mas não mais um desconto.
function recalculated(repair,{slipsIn,valueOf,known}){
  const layers=[repair];
  for(let round=0;round<6;round++){
    const texts=layers.at(-1).fixed,slip=slipsIn(texts).find(({note,value,wrong,line})=>!known.has(note)&&Number.isFinite(value)&&hasText(wrong)&&line>=repair.line);
    if(!slip)return layers;
    const source=texts[slip.line],from=startOf(source,slip.statement),inside=slip.statement.lastIndexOf(slip.wrong),[token,...others]=outermost(numbersIn(slip.wrong));
    if(from<0||inside<0||!token||others.length||!/^\s*[-−]?\s*\d+(?:[.,]\d+)?\s*(?:€|°|\p{L}{1,10})?\s*$/u.test(slip.wrong))return null;
    const decimals=(token.key.split(",")[1]||"").length,size=Math.abs(slip.value),fraction=!decimals&&!near(size,Math.round(size))?fractionOf(size,60):null;
    const shown=fraction?fraction.join("/"):String(Number(size.toFixed(decimals||(near(size,Math.round(size))?0:4)))).replace(".",","),minus=slip.wrong.search(/[-−]/u),negative=slip.value<0;
    // O sinal também pode mudar.
    const moved=from+inside,start=moved+(minus>=0&&!negative?minus:token.start),piece=`${negative&&minus<0?"−":""}${shown}`,main={line:slip.line,start,end:moved+token.end,piece},text=swapped(source,main,piece);
    if(text===source)return null;
    const later=carried(texts,{line:slip.line,token:{...token,start:moved+token.start,end:moved+token.end},piece,text},valueOf),edits=[main,...later.filter(edit=>edit.line!==slip.line||edit.start>=main.end)];
    layers.push({consequence:true,line:slip.line,token:{...token,start,end:moved+token.end},piece,edits,texts,fixed:applied(texts,edits),text});
  }
  return null;
}

// `linesOf(resposta)`: as linhas. `regrade(resposta)`: corrige outra vez e devolve as etapas.
// `slipsIn(linhas, etapas)`: as contas que não dão o que lá está (lineChecks.js). `isRight(etapa, texto)`:
// esse texto responde à etapa? `usesRight(etapas, posição, {before, free})`: há uma etapa certa que não podia
// vir de `before`? `charge`: tira 1 ponto. `finish`: desconta os enganos que não mudaram nada.
// `onlyCopies(etapas, posição)`: a etapa só repete valores que já estavam certos? `valueOf(conta)`: quanto dá?
// `rounds`: quantos enganos se procuram.
export function withSingleSlips(question,answer,first,{linesOf,regrade,slipsIn,isRight,usesRight,onlyCopies,valueOf,charge,chargeConcept,finish,rounds=ROUNDS}){
  const maximum=first.reduce((sum,row)=>sum+row.maxPoints,0),accepted=[];
  let current=answer,rows=first;
  for(let round=0;round<rounds&&maximum-total(rows)>1;round++){
    const texts=linesOf(current);
    if(texts.length>LINES)break;
    const falseIn=(lines,line)=>slipsIn([lines[line]],rows).filter(({kind})=>kind==="calculation").length,breaks=(before,after,line)=>falseIn(after,line)>falseIn(before,line);
    let best=null;
    const tries=(texts.length?repairs(question,texts,rows,{slips:slipsIn(texts,rows),isRight,valueOf}):[]).flatMap(repair=>{
      // O mesmo valor nas linhas seguintes pode ser outro número («(0+0+3)/3», depois de «xG=3»).
      const main={line:repair.line,start:repair.token.start,end:repair.token.end,piece:repair.piece},later=repair.sign?carriedSign(texts,repair):carried(texts,repair,valueOf),alone=later.filter(({whole})=>whole);
      return [[main],...(alone.length&&alone.length<later.length?[[main,...alone]]:[]),...(later.length?[[main,...later]]:[])].map(edits=>({...repair,edits,texts,fixed:applied(texts,edits),text:applied(texts,edits)[repair.line]}));
    });
    if(!round)tries.push(...withDatum(texts,rows));
    const known=new Set(tries.length?slipsIn(texts,rows,{all:true}).map(({note})=>note):[]),written=fixed=>{const working=fixed.join("\n");return typeof current==="string"?working:{...current,working}};
    for(const first of tries){
      let layers=[first],next=written(first.fixed),graded=regrade(next),points=total(graded);
      const again=first.calculation&&points<maximum?recalculated(first,{slipsIn:lines=>slipsIn(lines,rows,{all:true}),valueOf,known}):null;
      if(again?.length>1){const other=written(again.at(-1).fixed),others=regrade(other);if(total(others)>points)[layers,next,graded,points]=[again,other,others,total(others)]}
      const repair={...first,layers,text:layers.at(-1).fixed[first.line],fixed:layers.at(-1).fixed};
      if(points-total(rows)<2||(best&&points<best.points))continue;
      const index=repair.datum?repair.index:ownerOf(graded,rows,repair),before=texts[repair.line];
      // «16×4=64» está certo: um número trocado que estraga uma igualdade certa não é um engano que se corrigiu.
      if(layers.length<2&&breaks(texts,repair.fixed,repair.line))continue;
      if(index<0||!(repair.calculation||((repair.elsewhere||repair.chain)&&points===maximum)||(repair.index===index&&repair.close&&onlyCopies(rows,index))||usesRight(graded,index,{before:wrongStatement({...repair,before}),free:(row,later)=>isFree(row,later,repair,isRight)})))continue;
      // Com os mesmos pontos, a que não deixa mais nenhuma linha por explicar.
      const left=points-total(finish(next,graded));
      if(best&&points===best.points&&left>=best.left)continue;
      best={...repair,before,index,points,left,rows:graded,answer:next};
      if(points===maximum&&!left)break;
    }
    if(!best)break;
    accepted.push({...best,text:best.layers[0].text,fixed:best.layers[0].fixed},...best.layers.slice(1));
    ({rows,answer:current}=best);
  }
  // Cada engano tira 1 ponto à etapa onde está; no ecrã fica o que o aluno escreveu. «r=√26», depois de
  // «12+4+9=26»: a etapa que já estava certa a partir do engano continua certa (Nota 2).
  // Uma regra mal aplicada («√(3²+4²)=3+4») não mostra as etapas que o processo certo teria.
  const implied=(row,index)=>accepted.some(repair=>repair.concept&&repair.index!==index)&&hasText(row.inView)&&!first[index].points;
  const followed=list=>list.map((row,index)=>implied(row,index)?first[index]:accepted.length&&first[index].points>row.points&&!accepted.some(repair=>repair.index===index)?first[index]:row);
  return followed(accepted.reduceRight((list,repair)=>list.map((row,index)=>{
    const shown={...row,...Object.fromEntries(["answer","inView","attempt","unfinished"].filter(key=>hasText(row[key])).map(key=>[key,original(row[key],repair)]))},{start,end}=repair.token;
    if(repair.consequence||index!==repair.index)return shown;
    // O dado mal copiado desconta 1 ponto ao total da pergunta, e não à etapa.
    if(repair.datum)return first[index];
    const note=repair.calculation?slipsIn([repair.before],first)[0]?.note:null;
    // «2³=6»: não é um engano, é não saber a regra (situação 9).
    return (repair.concept?chargeConcept:charge)(shown,note||`escreveste «${around(repair.before,start,end)}» em vez de «${around(repair.text,start,start+repair.piece.length)}»`,!!repair.calculation);
  }),finish(current,rows)));
}
