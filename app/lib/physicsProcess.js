// Confirma por cálculo o processo que o aluno escreveu numa etapa de um problema de Física e Química A.
//
// Com o modelo do problema (app/data/physicsChemistryProblemModels.js):
// - uma relação é certa se for verdadeira para vários valores dos dados, e não só para os do enunciado;
// - uma conta é certa se for a da fórmula com os números que o aluno lá pôs: «5,4/27», «0,2×6,02×10²³»,
//   «(5−1)/2». Assim sabe-se também que dado copiou mal e que etapas anteriores já lá estão feitas.
// Não há listas de frases aceites. O que não se consegue ler nunca é tratado como erro.
import {readerOf} from "./mathReadings.js";
import {compareUnit,readUnit,withoutUnits} from "./physicsUnits.js";
import {figuresIn,grouped,asFraction,operationsIn,readResult,recalculator,roundsTo,same,scienceText,valuesIn} from "./physicsWriting.js";

// ---------- fórmulas do modelo ----------
const parsed=new Map();
function parseFormula(source){
  if(parsed.has(source))return parsed.get(source);
  const tokens=source.match(/\d+(?:\.\d+)?(?:e[-+]?\d+)?|[A-Za-z_]\w*|[-+*/^()]/g)||[];
  let i=0;const take=token=>tokens[i]===token&&(i++,true);
  const chain=(next,operators)=>{let a=next();for(;;){const op=operators.find(take);if(!op)return a;a={op,args:[a,next()]}}};
  const sum=()=>chain(product,["+","-"]),product=()=>chain(unary,["*","/"]);
  const unary=()=>take("-")?{op:"neg",args:[unary()]}:power();
  const power=()=>{const a=atom();return take("^")?{op:"^",args:[a,unary()]}:a};
  const inside=()=>{const a=sum();take(")");return a};
  const atom=()=>{
    if(take("("))return inside();
    const token=tokens[i++];
    if(token==="sqrt"){take("(");return {op:"sqrt",args:[inside()]}}
    return /^\d/.test(token)?{number:Number(token)}:{symbol:token};
  };
  const tree=sum();
  parsed.set(source,tree);
  return tree;
}
const OPERATIONS={"+":(a,b)=>a+b,"-":(a,b)=>a-b,"*":(a,b)=>a*b,"/":(a,b)=>a/b,"^":(a,b)=>a**b,neg:a=>-a,sqrt:Math.sqrt};
const valueOf=(node,env)=>node.number??(node.symbol!==undefined?env[node.symbol]:OPERATIONS[node.op](...node.args.map(arg=>valueOf(arg,env))));
const leaves={symbol:new WeakMap(),number:new WeakMap()};
function leavesOf(node,kind){
  if(!leaves[kind].has(node))leaves[kind].set(node,node[kind]!==undefined?[node[kind]]:(node.args||[]).flatMap(arg=>leavesOf(arg,kind)));
  return leaves[kind].get(node);
}
const symbolsIn=source=>leavesOf(parseFormula(source),"symbol");
export const evaluateFormula=(source,env)=>valueOf(parseFormula(source),env);
export const symbolOf=(model,stepId)=>model.steps[stepId].symbol||stepId;
const stepOf=(model,symbol)=>Object.keys(model.steps).find(id=>symbolOf(model,id)===symbol);
// As etapas de que esta precisa, pela fórmula da resolução.
export const needsOf=(model,stepId)=>[...new Set(symbolsIn(model.steps[stepId].formulas[0]))].map(symbol=>stepOf(model,symbol)).filter(id=>id&&id!==stepId);

const derive=(env,formulas)=>{for(const [name,formula] of Object.entries(formulas||{}))env[name]=evaluateFormula(formula,env);return env};
// O valor de todas as grandezas. `own`: o que o aluno obteve nas etapas; `scale`: troca os dados do
// enunciado por outros, para ver se uma relação é verdadeira em geral.
export function environmentOf(model,own={},scale=null){
  const env={...(model.constants||{})};
  Object.entries(model.given).forEach(([name,value],index)=>{env[name]=scale&&!model.fixed?.includes(name)?value*scale[index%scale.length]:value});
  derive(env,model.derived);
  for(const [id,step] of Object.entries(model.steps)){
    const symbol=symbolOf(model,id);
    if(Number.isFinite(own[id]))env[symbol]=own[id];
    else if(env[symbol]===undefined)env[symbol]=evaluateFormula(step.formulas[0],env);
  }
  return derive(env,model.balances);
}
const distinct=(list,keyOf)=>[...new Map(list.map(entry=>[keyOf(entry),entry]).reverse()).values()].reverse();
const SCALES=[[1.07,0.94,1.11,0.97],[0.91,1.13,0.96,1.05]];

// ---------- uma conta é a da fórmula? ----------
// Fatores de conversão que aparecem nos enunciados: prefixos, minutos, horas, kWh e percentagens.
const CONVERSIONS=[1e3,1e-3,1e6,1e-6,1e9,1e-9,60,1/60,3600,1/3600,3.6e6,1/3.6e6,100,0.01];
const FACTORS=[1,...CONVERSIONS],OF_TIME=new Set([60,1/60,3600,1/3600,3.6e6,1/3.6e6]);
// Cada grandeza só se escreve noutras unidades dela: minutos e horas são para tempos, a razão para percentagens.
const TIMES=new Set(["dt","t"]),PERCENTAGES=new Set(["eta","yield"]),PREFIXES=[1,1e3,1e-3,1e6,1e-6,1e9,1e-9];
export const conversionsOf=(symbols,prefixes=PREFIXES)=>[...prefixes,...(symbols.some(symbol=>TIMES.has(symbol))?[60,1/60,3600,1/3600]:[]),...(symbols.some(symbol=>PERCENTAGES.has(symbol))?[100,0.01]:[])];
// Números que podem aparecer numa fórmula sem serem dados do problema.
const CONSTANTS=[0,1,2,3,4,10,14];
const close=(a,b,tolerance)=>Math.abs(a-b)<=tolerance*Math.max(Math.abs(a),Math.abs(b))||((a===0||b===0)&&Math.abs(a-b)<1e-12);
// O fator de conversão entre dois valores, ou null se a diferença for outra.
export const conversionBetween=(a,b)=>CONVERSIONS.find(factor=>close(a,b*factor,0.006))??null;
const merge=rows=>({uses:Object.assign({},...rows.map(row=>row.uses)),implied:[...new Set(rows.flatMap(row=>row.implied))],slips:rows.flatMap(row=>row.slips),at:rows.flatMap(row=>row.at)});

// O valor escrito tal como está, ou arredondado. Arredondar um resultado não desconta (situação 14);
// arredondar um dado do enunciado («6×10²³» por 6,02×10²³) é um erro de tipo 1. Um número igual a outro
// dado do enunciado não é um arredondamento deste.
// `at`: que número da conta (`figure`, a posição) está no lugar de que parte da fórmula (`node`).
function typedAs(value,given,{figures,data,results},factors,node){
  const found=[],at=(figure,factor)=>[{figure:figures.indexOf(figure),node,factor}];
  // «43−18=22,5»: daqui em diante, o aluno usa o valor a que chegou.
  for(const {value:right,typed} of given?[]:results)for(const factor of factors)for(const figure of figures)if(close(right,Math.abs(value)*factor,1e-7)&&same(figure.value,typed))found.push({value:Math.sign(value||1)*typed/factor,raw:Math.sign(value||1)*typed,shown:true,uses:{},implied:[],slips:[],at:at(figure,factor)});
  for(const factor of factors)for(const figure of figures){
    const wanted=Math.abs(value)*factor,exact=same(figure.value,wanted);
    if(!exact&&!(figure.value>0&&figure.place>0&&roundsTo(figure,wanted)&&close(figure.value,wanted,given?0.03:0.15)&&!data.some(datum=>same(figure.value,datum))))continue;
    found.push({value:Math.sign(value||1)*figure.value/factor,raw:Math.sign(value||1)*figure.value,shown:!figure.symbol,uses:{},implied:[],slips:!exact&&given&&!OF_TIME.has(factor)?[{kind:"rounded",typed:figure.text,meant:wanted}]:[],at:at(figure,factor)});
  }
  return found;
}
// Todas as maneiras de ver a fórmula nos números escritos, com o valor que ela tem com esses números.
// `deep`: também as que só servem quando o mesmo número faz dois papéis (m=2 em «√(2×36/3)»).
function bind(node,context,root=false,stack=[]){
  if(node.number!==undefined)return [{value:node.number,raw:node.number,uses:{},implied:[],slips:[],at:[]}];
  const {env,model,figures,known,deep,constants}=context,symbol=node.symbol,factors=conversionsOf(leavesOf(node,"symbol"));
  // Números que não são de lado nenhum: estão no lugar de outro.
  const strange=(value,kind,uses)=>figures.filter(figure=>!figure.symbol&&!figure.power&&figure.value>0&&!known(figure)&&!constants.includes(figure.value)&&!(figure.value>=60&&CONVERSIONS.includes(figure.value))&&!(kind==="mistaken"&&CONSTANTS.includes(figure.value))).flatMap(figure=>{
    const distance=factor=>Math.abs(Math.log(figure.value/(Math.abs(value)*factor)));
    return factors.filter(factor=>factor===1||distance(factor)<0.92).map(factor=>({value:figure.value/factor,raw:figure.value,uses:uses?{[uses]:{value:figure.value/factor,shown:true}}:{},implied:[],slips:[{kind,typed:figure.text,meant:Math.abs(value)*factor}],at:[{figure:figures.indexOf(figure),node,factor}]}));
  });
  if(symbol===undefined){
    const sides=node.args.map(arg=>bind(arg,context,false,stack)),combined=new Map();
    // Um só número trocado por conta: dois já não são um engano a copiar.
    for(const left of sides[0])for(const right of sides[1]||[null]){
      const parts=right?[left,right]:[left];
      if(parts.filter(part=>part.slips.some(slip=>slip.kind!=="rounded")).length>1)continue;
      const row={value:OPERATIONS[node.op](...parts.map(part=>part.value)),raw:OPERATIONS[node.op](...parts.map(part=>part.raw)),...merge(parts)},key=`${row.value}|${row.raw}|${row.implied}|${row.slips.map(slip=>slip.typed)}|${row.at.map(({figure})=>figure)}`;
      if(!combined.has(key)&&combined.size<600)combined.set(key,row);
    }
    // «−pH» continua a ser um dado, não o resultado de uma conta.
    const rows=[...combined.values()];
    return root||node.op==="neg"?rows:[...typedAs(valueOf(node,env),false,context,factors,node),...rows,...(deep?strange(valueOf(node,env),"mistaken"):[])];
  }
  const given=symbol in model.given,value=env[symbol];
  const typed=typedAs(value,given,context,factors,node).map(row=>({...row,uses:{[symbol]:{value:row.value,shown:row.shown}}}));
  const settled=typed.some(row=>!row.slips.length);
  if(settled&&!(deep&&(!given||constants.includes(value))))return typed;
  if(given)return [...typed,...strange(value,"miscopied",symbol)];
  const id=stepOf(model,symbol),formulas=id?model.steps[id].formulas:model.derived?.[symbol]?[model.derived[symbol]]:[];
  return [...typed,...(deep?strange(value,"mistaken",symbol):[]),...formulas.filter(source=>!symbolsIn(source).some(name=>[...stack,symbol,context.target].includes(name))).flatMap(source=>bind(parseFormula(source),context,false,[...stack,symbol]).map(row=>({...row,implied:id?[...row.implied,id]:row.implied})))];
}
const magnitudeOf=(step,value)=>step.magnitude?Math.abs(value):value;
// Contas intermédias de uma fórmula: em «(1−0,4)/2», a «1−0,4».
const partsOf=(model,source)=>{const walk=node=>node.symbol!==undefined?(model.derived?.[node.symbol]?[parseFormula(model.derived[node.symbol])]:[]):(node.args||[]).flatMap(arg=>arg.op?[arg,...walk(arg)]:walk(arg));return walk(parseFormula(source))};
// As operações também têm de ser as da fórmula: com outros dados, a conta continua a dar o mesmo que ela.
// «18/(6/4)» dá 12, como 18−6, mas só por coincidência.
function sameOperations(candidate,{at},formula,step,scale,others){
  if(!candidate.recalculate)return true;
  return others.every(env=>{
    const values=candidate.figures.map(figure=>figure.value);
    for(const {figure,node,factor} of at)if(figure>=0)values[figure]=Math.abs(valueOf(node,env))*factor;
    const goal=Math.abs(valueOf(formula,env))*scale;
    return candidate.recalculate(values).some(value=>close(Math.abs(value),goal,1e-6));
  });
}
// A melhor maneira de ler uma conta como a da etapa `stepId`, ou null.
function matchRow(candidate,{model,stepId,environments,known,typed,results,others,exactly=false},formulas=model.steps[stepId].formulas.map(parseFormula)){
  const step=model.steps[stepId],target=symbolOf(model,stepId),data=Object.values(model.given);
  for(const deep of exactly?[false]:[false,true]){
    let row=null,rank=Infinity;
    environments.forEach((env,order)=>{for(const formula of formulas)for(const bound of bind(formula,{env,model,figures:candidate.figures,known,data,results,deep,target,constants:leavesOf(formula,"number")},true))for(const value of candidate.values){
      if(!Number.isFinite(bound.value))continue;
      const expected=magnitudeOf(step,bound.value),loose=candidate.figures.filter((_,index)=>!bound.at.some(({figure})=>figure===index)).map(({value})=>value);
      // «0,08×250/100=0,2»: uma conversão errada só se reconhece se o aluno ficar com o valor dela.
      const power=10**Math.round(Math.log10(Math.abs(value/expected)));
      const scale=FACTORS.find(factor=>close(magnitudeOf(step,value),expected*factor,1e-7))??(typed&&loose.some(figure=>figure!==1&&Number.isInteger(Math.log10(figure)))&&close(Math.abs(value),Math.abs(expected)*power,1e-7)&&roundsTo(typed,expected*power)?power:undefined);
      if(scale===undefined)continue;
      // Com um número trocado, a conta tem de ser a da fórmula, número a número; uma conversão só conta se
      // estiver lá («×60», «/1000»).
      if(bound.slips.some(slip=>slip.kind!=="rounded")){
        const ratio=Math.abs(value/bound.raw);
        if(!close(ratio,1,1e-7)&&!candidate.figures.some(figure=>close(figure.value,ratio,1e-7)||close(figure.value,1/ratio,1e-7)))continue;
      }
      const agrees=!typed||FACTORS.some(factor=>roundsTo(typed,expected*factor));
      const score=(agrees?0:4)+bound.slips.reduce((sum,slip)=>sum+(slip.kind==="mistaken"?3.5:3),0)+(scale===1?0:1)+order*0.1;
      if(score<rank&&sameOperations(candidate,bound,formula,step,scale,others)){rank=score;row={converted:scale!==1&&loose.some(figure=>figure===10||CONVERSIONS.includes(figure)),expected,scale,uses:bound.uses,implied:bound.implied,slips:bound.slips,rank}}
    }});
    if(row)return row;
  }
  return null;
}

// ---------- nomes das grandezas ----------
const LETTERS="абвгдежзийклмнопрстуфхцчшщъыьэюя",CODED=new RegExp(`[${LETTERS}]`,"gu"),WORDS=["log","ln","√"];
const SUBSCRIPTS="₀₁₂₃₄₅₆₇₈₉";
const escape=text=>text.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
// As grandezas escritas por extenso: «massa/massa molar», «η = m obtida / m teórica».
const WORDED=Object.entries({
  "quantidade de matéria|(?:número|n\\.?º|nr) de mol(?:es|s)?":"n","massa molar":"M","(?:massa|m) (?:obtida|real|experimental)":"mr","(?:massa|m) (?:teórica|prevista)":"mt","massa":"m",
  "(?:constante|número|n\\.?º) de avogadro":"NA","(?:número|n\\.?º|nr) de (?:átomos|moléculas|entidades)":"N","concentração":"c","volume":"V",
  "potência":"P","energia útil":"Eu","energia fornecida":"E","energia cinética":"Ec","energia potencial(?: gravítica)?":"Ep","energia mecânica":"Em","energia":"E","trabalho":"W","calor":"Q",
  "variação d[ae] temperatura":"ΔT","capacidade térmica mássica":"c","variação d[ae] velocidade":"Δv","velocidade final":"vf","velocidade inicial":"vi","velocidade da luz(?: no vazio| no vácuo)?":"c","velocidade":"v","aceleração (?:gravítica|da gravidade)":"g","aceleração":"a",
  "força resultante|resultante das forças":"FR","força de atrito|atrito":"Fa","força":"F","intervalo de tempo|tempo de queda|tempo":"t","distância(?: percorrida)?":"d","comprimento de onda":"λ","frequência":"f","período":"T","altura":"h","índice de refração":"n","rendimento":"η"
}).map(([words,symbol])=>[new RegExp(`(?<!\\p{L})(?:${words.replace(/[áâã]/g,"[aáâã]").replace(/[éê]/g,"[eéê]").replace(/í/g,"[ií]").replace(/[óô]/g,"[oóô]").replace(/ú/g,"[uú]").replace(/ç/g,"[cç]").replace(/ /g,"\\s+")})(?!\\p{L})`,"giu"),symbol]);
const named=text=>/\p{L}{4}|\p{L}\s+\p{L}{4}|n\.?º/u.test(text)?WORDED.reduce((all,[words,symbol])=>all.replace(words,symbol),text):text;
// «N₂» e «N2», «H₃O⁺» e «H3O+», «Ec,f» e «Ecf»: a mesma escrita.
export const flatNames=text=>named(text).replace(/(?<=\p{L}),(?=\p{L})/gu,"").replace(/[₀-₉]/gu,char=>SUBSCRIPTS.indexOf(char)).replace(/(H3O|H|OH|HO)\^\(?([-+])\)?/g,"$1$2").replace(/\](\^\(?\d\)?)(eq|e)(?!\p{L})/gu,"]$2$1").replace(/(?<=[\p{L}\d])⁺/gu,"+").replace(/(?<=[\p{L}\d])⁻/gu,"-").replace(/Ɵ/g,"θ");
const tokenizers=new WeakMap();
function tokenizerOf(model){
  if(tokenizers.has(model))return tokenizers.get(model);
  const symbols=[...new Set([...Object.keys({...model.constants,...model.given,...model.derived}),...Object.keys(model.steps).map(id=>symbolOf(model,id)),...Object.keys(model.balances||{})])];
  const meanings=new Map();
  for(const symbol of symbols)for(const name of model.names[symbol]||[])meanings.set(flatNames(name),[...new Set([...(meanings.get(flatNames(name))||[]),symbol])]);
  const result={symbols,meanings,pattern:new RegExp([...WORDS,...[...meanings.keys()].sort((a,b)=>b.length-a.length)].map(escape).join("|"),"gu"),letterOf:symbol=>LETTERS[symbols.indexOf(symbol)],readers:new Map()};
  tokenizers.set(model,result);
  return result;
}
// Os nomes que as grandezas do problema podem ter: nome → grandezas.
export const namesIn=model=>tokenizerOf(model).meanings;
// Todas as maneiras de ler os nomes de uma igualdade: em «c.V=c.V» cada letra pode ser de uma solução
// ou da outra. Cada grandeza passa a uma letra cirílica, que não se confunde com as unidades.
function readingsOf(statement,model){
  const {meanings,pattern,letterOf}=tokenizerOf(model),parts=[],used=[],text=flatNames(statement);let last=0;
  for(const match of text.matchAll(pattern)){
    parts.push(text.slice(last,match.index));last=match.index+match[0].length;
    if(WORDS.includes(match[0]))parts[parts.length-1]+=match[0];
    else{used.push(meanings.get(match[0]));parts.push(null)}
  }
  parts.push(text.slice(last));
  const combinations=used.reduce((product,options)=>product*options.length,1);
  if(!used.length||used.length>12||combinations>512)return [];
  return Array.from({length:combinations},(_,index)=>{
    let rest=index,next=0;const symbols=[];
    const source=parts.map(part=>{
      if(part!==null)return part.replace(/[xX]/g,"×");
      const options=used[next++],symbol=options[rest%options.length];
      rest=Math.floor(rest/options.length);symbols.push(symbol);
      return letterOf(symbol);
    }).join("");
    // «gt2»: a seguir a uma letra, 2 ou 3 é o expoente.
    return {source:source.replace(new RegExp(`([${LETTERS}])\\s*([23])(?![\\d.,])`,"gu"),"$1^$2"),symbols:[...new Set(symbols)]};
  });
}

// ---------- a resolução ----------
// «e» entre espaços liga duas frases; «E» é uma energia e «[N₂]e» está em equilíbrio.
const STATEMENTS=/<=+>|<-+>|[=-]+>|[⇔⟺↔⇒→;\n]|,\s+|(?<=[\p{L}\d)%])\.\s+(?=[\p{L}\d(])|(?<=\p{L}{3}):\s+|(?<=[\p{L}\d)])\s+(?:correspondem?\s+a|equivalem?\s+a|t[eê]m|é|s[ãa]o|d[áã]o?)\s+(?=[\d(√])|(?<!\p{L})(?:[Ll]ogo|[Ee]nt[aã]o|[Pp]ortanto|[Dd]onde|[Cc]om|[Oo]nde|[Pp]ois|[Pp]orque|[Aa]ssim|[Ss]endo|[Oo]u\s+seja|(?<=\s)e)(?=\s)/u;
// Um comentário entre parênteses, no fim de uma conta: «18×4 (1 mol é 4 vezes 0,25 mol)».
const COMMENT=/\s\((?=[^()]*\p{L}{4})[^()=×/+^√]*\)(?=\s*(?:[;,\n]|$))/gu;
// «cada molécula tem 2 átomos de H: 2×3,01×10²³»: o que vem antes dos dois pontos é uma legenda.
const LABEL=/^(?=[^=:]*\p{L}{4})[^=:]*\s[^=:]*[^=:\s]:\s+(?=\S)/u;
// «n=c×V n=0,08×0,25 n=0,02»: uma igualdade nova a seguir a um espaço. «1,36 m = 340» não é: o m é a unidade.
function equalitiesIn(text){
  const parts=[],names=new Set();let from=0;
  for(const match of text.matchAll(/(?<=[\p{L}\d)\]%])\s+(?=(\p{L}[^\s=×/+^-]{0,9}|\d+(?:[.,]\d+)?)\s*=)/gu)){
    const before=text.slice(from,match.index),[,name]=match,result=before.split("=").at(-1).trim();
    if(!before.includes("="))continue;
    names.add(before.split("=")[0].trim());
    if(names.has(name)||/^\d/.test(name)||(/^[-+]?\d[\d.,]*(?:×10\^\(?-?\d+\)?)?(?:\s*\p{L}\S*)?$/u.test(result)&&!readUnit(name))){parts.push(before);from=match.index+match[0].length}
  }
  return [...parts,text.slice(from)];
}
export const statementsOf=work=>scienceText(String(work??"").replace(COMMENT,"")).split(STATEMENTS).flatMap(part=>part?equalitiesIn(part.trim().replace(LABEL,"")):[]).filter(Boolean);
export const sidesIn=statement=>statement.split(/=|≈|≃/).map(side=>side.trim()).filter(Boolean);
const hasWords=text=>/\p{L}{3,}|(?<!\p{L})(?:em|h[áa]|é|d[áã]o?)(?!\p{L})/u.test(withoutUnits(text).replace(/sqrt|log|sen|cos/g,""));

// «1 kWh = 3,6×10⁶ J».
function convertsUnits(statement,factor){
  const [left,right,...more]=sidesIn(statement).map(readResult);
  if(!left?.unit||!right?.unit||more.length)return false;
  const unit=compareUnit(left.unit,right.unit);
  return unit.status==="ok"&&close(unit.factor,factor,0.006)&&close(left.value*unit.factor,right.value,0.006);
}
// Regra de três: «27,0 g — 1 mol ; 5,40 g — x».
function proportionIn(text){
  const pairs=text.split(/;|\n|,\s+/).map(row=>row.split(/\s*(?:—+|-{2,}|→|->|_{2,}|\.{3,}|…|correspondem?\s+a|est[áa]\s+para)\s*|\s+-\s+/u).map(part=>part.trim())).filter(parts=>parts.length===2);
  if(pairs.length!==2)return null;
  const cells=pairs.flat().map(part=>{const plain=withoutUnits(part).trim(),figures=figuresIn(plain);return /^[xX?y](?:\s|$)/u.test(plain)?"x":figures.length===1?figures[0]:null});
  const known=cells.filter(cell=>cell&&cell!=="x"),at=cells.indexOf("x");
  if(known.length!==3||at<0)return null;
  const [a,b,c,d]=cells.map(cell=>cell.value),value=[b*c/d,a*d/c,a*d/b,b*c/a][at];
  const calculate=known=>{const [a,b,c,d]=cells.map(cell=>cell==="x"?NaN:known[cells.filter(other=>other!=="x").indexOf(cell)]);return [[b*c/d,a*d/c,a*d/b,b*c/a][at]]};
  return Number.isFinite(value)?{values:[value],figures:[...known,{value:1,place:0,text:"1"}],recalculate:calculate}:null;
}

// Lê o processo de uma etapa. `own` e `exact`: valores do aluno nas etapas anteriores, como os escreveu e
// antes de os arredondar; `typed`: o resultado que apresentou; `reached`: outros valores a que chegou por
// contas. Devolve:
// - `row`: a conta certa: o valor que dá (`expected`), as grandezas que usa (`uses`), as etapas anteriores
//   já feitas lá dentro (`implied`), os dados mal copiados (`slips`) e se tem uma conversão de unidades que não
//   é a certa (`converted`);
// - `relation`: a fórmula certa, sem números;
// - `partial`: só uma parte da conta («ΔT=43−18»), com o valor dela, ou uma relação de apoio
//   («1 kWh = 3,6×10⁶ J»);
// - `slip`: uma conta cujo valor escrito não é o dela («5,4/27=0,3»);
// - `closing`: o valor em que a resolução acaba; `named`, se for dado à grandeza pedida («n=…=0,2»);
//   `other`, se tiver outro nome («massa de um átomo=…»);
// - `wrong`: valores de contas e fórmulas que se provou não serem as da grandeza pedida; `miscalculated`,
//   a última dessas contas; `swapped`, o dado que lá está no lugar de outro;
// - `claimed`: o que lá está é apresentado como a grandeza pedida («n=5,4×27»), mas não se confirma;
// - `open`: há contas que a app não sabe avaliar; `bare`: não há processo nenhum para esta grandeza.
export function readProcess(work,{model,stepId,own={},exact={},typed=null,reached=[]}){
  const text=scienceText(work),target=symbolOf(model,stepId),step=model.steps[stepId],tokenizer=tokenizerOf(model),letter=tokenizer.letterOf(target);
  const ids=Object.keys(model.steps),needed=step.formulas.flatMap(symbolsIn);
  const later=ids.slice(ids.indexOf(stepId)+1).map(id=>symbolOf(model,id)).filter(symbol=>symbol!==target&&!needed.includes(symbol));
  const right=environmentOf(model),environments=distinct([environmentOf(model,own),environmentOf(model,{...own,...exact}),right],env=>Object.values(env).join());
  const data=Object.values(model.given),inputs=[...Object.keys(model.given),...ids.slice(0,ids.indexOf(stepId)).map(id=>symbolOf(model,id))];
  const near=(figure,value,factors,tolerance)=>figure.place>0&&factors.some(factor=>roundsTo(figure,value*factor)&&close(figure.value,Math.abs(value)*factor,tolerance));
  const ofSymbol=(names,prefixes)=>names.flatMap(symbol=>[...new Set(environments.map(env=>env[symbol]))].filter(value=>Number.isFinite(value)&&value).map(value=>({value,factors:conversionsOf([symbol],prefixes)})));
  // Um número que já é outro dado do enunciado, ou o resultado de uma etapa anterior, não está mal copiado.
  const sources=ofSymbol(inputs,[1,1e3,1e-3]),known=figure=>reached.some(value=>same(figure.value,value))||sources.some(({value,factors})=>factors.some(factor=>same(figure.value,Math.abs(value)*factor))||(!data.includes(value)&&near(figure,value,factors,0.03)));
  const all=ofSymbol(Object.keys(right)),usual=figure=>figure.symbol||figure.power||[...CONSTANTS,...CONVERSIONS].some(value=>same(figure.value,value))||all.some(({value,factors})=>factors.some(factor=>same(figure.value,Math.abs(value)*factor))||near(figure,value,factors,0.5));
  const rows=[],wrong=[],ends=[],results=[];let claimed=false,miscalculated=null,relation=null,slip=null,partial=null,words=false,open=false;

  const nameOf=side=>tokenizer.meanings.get(flatNames(side).replace(/\s+/g,"")),isTarget=side=>nameOf(side)?.every(symbol=>symbol===target);
  // Em «√(2h/g)», o h e o g são grandezas do problema, não horas e gramas: a expressão dá uma das etapas.
  const formula=side=>withoutUnits(side)!==side&&readingsOf(side,model).some(({source})=>sideValues(source,right).some(value=>ids.some(id=>close(Math.abs(value),Math.abs(right[symbolOf(model,id)]),1e-6))));
  // Em «20=4,9t²», o t é a grandeza pedida, não toneladas.
  const asked=new RegExp(`\\d\\s*(?:${(model.names[target]||[]).map(flatNames).map(escape).join("|")})(?![\\p{L}(])`,"u");
  const proportion=proportionIn(text);
  if(proportion)rows.push(proportion);
  for(const statement of statementsOf(work)){
    claimed||=sidesIn(statement).some(side=>nameOf(side)?.includes(target));
    if(step.factor&&convertsUnits(statement,step.factor)){partial={values:[]};continue}
    const sides=sidesIn(statement),plain=sides.map(withoutUnits),letters=plain.map((side,index)=>/\p{L}/u.test(side.replace(/π/g,""))||asked.test(flatNames(sides[index]))||formula(sides[index]));
    sides.forEach((side,index)=>{
      let text=plain[index],values=letters[index]||!operationsIn(text)?[]:valuesIn(text);
      if(!values.length){if(!letters[index]&&operationsIn(text))open=true;return}
      const next=index+1<sides.length&&!letters[index+1]&&!operationsIn(plain[index+1])?readResult(sides[index+1]):null;
      const gives=(result,values)=>values.some(value=>roundsTo(result,value)||conversionBetween(result.value,value)!==null);
      const fraction=(next||typed)&&!gives(next||typed,values)?asFraction(text):null;
      if(fraction&&gives(next||typed,valuesIn(fraction))){text=fraction;values=valuesIn(fraction)}
      const figures=figuresIn(text);
      rows.push({values,figures,recalculate:recalculator(text,figures),target:sides.some(other=>isTarget(other)),shown:{shown:side,value:values[0]}});
      if(next&&!gives(next,values)){
        slip={shown:side,typed:sides[index+1],value:values[0]};
        results.push(...values.map(value=>({value:Math.abs(value),typed:Math.abs(next.value)})));
      }
    });
    if(letters.some(Boolean))readLetters(statement);
    const end=sides.length&&!letters.at(-1)&&!operationsIn(plain.at(-1))?readResult(sides.at(-1)):null;
    // «f=ci/cf=6,25»: o valor é de outra grandeza, a que o aluno deu nome.
    const other=letters[0]&&!operationsIn(plain[0])&&!nameOf(sides[0])&&!/^[xX?yY]$/.test(sides[0]);
    if(end&&(sides.length>1||rows.length))ends.push({...end,other,symbol:/^\P{L}*\p{L}{1,3}(?!\p{L})/u.test(sides[0]),names:sides.map(nameOf).filter(Boolean)});
  }

  const context={model,stepId,environments,known,typed,results,others:SCALES.map(scale=>environmentOf(model,{},scale))},candidates=distinct(rows,row=>`${row.values}|${row.figures.map(figure=>figure.value+(figure.symbol||""))}|${row.literal||""}|${row.target||""}`),matched=candidates.map(candidate=>candidate.literal?null:matchRow(candidate,context));
  let row=matched.reduce((best,next)=>next&&(!best||next.rank<best.rank)?next:best,null);
  const wanted=(value,more=[])=>[...environments.map(env=>env[target]),...more].some(goal=>[1,...CONVERSIONS].some(factor=>roundsTo(value,goal*factor)));
  // O que é uma conta que não é a da etapa: só uma parte dela, a de outra etapa, uma que não se sabe avaliar
  // ou uma que se prova estar errada.
  const verdict=candidate=>{
    const fits=(id,formulas)=>!candidate.literal&&matchRow(candidate,{...context,stepId:id,typed:null,known:()=>true,exactly:true},formulas)?.slips.length===0;
    if(!candidate.target&&fits(stepId,step.formulas.flatMap(source=>partsOf(model,source))))return "part";
    if(ids.some(id=>id!==stepId&&fits(id)))return "other";
    // «250/1000=0,25»: preparar um dado também não é um erro.
    if(candidate.values.some(value=>!(typed&&roundsTo(typed,value))&&sources.some(source=>source.factors.some(factor=>same(value,source.value*factor)))))return "other";
    // Uma conta que dá o valor certo por outro caminho também não.
    if(!candidate.figures.every(usual)||candidate.values.some(value=>wanted({value,place:Math.abs(value)*0.01})))return "open";
    return candidate.certain!==false?"wrong":"other";
  };
  // «36=2×v² → v²=18»: o 18 não é um dado mal copiado, vem de uma conta errada.
  if(row?.slips.some(({kind})=>kind!=="rounded")&&candidates.slice(0,matched.indexOf(row)).some((candidate,index)=>!matched[index]&&verdict(candidate)==="wrong"))row=null;
  if(!row)for(const candidate of candidates){
    const result=verdict(candidate);
    if(result==="part")partial={values:candidate.values};
    else if(result==="open")open=true;
    else if(result==="wrong"){wrong.push(...candidate.values);if(candidate.shown)miscalculated=candidate.shown}
  }
  // Com a relação certa, um dado no lugar de outro: «a=F/m=12/6», com m=4,0 kg.
  const swapped=relation&&!row&&wrong.length?candidates.filter(candidate=>!candidate.literal).map(candidate=>matchRow(candidate,{...context,known:()=>false})).find(Boolean)?.slips.find(slip=>slip.kind==="miscopied")||null:null;
  const isNamed=end=>end.names.some(options=>options.includes(target)),end=ends.filter(end=>(!end.names.length&&!(end.other&&end.symbol))||isNamed(end)||wanted(end,row?[row.expected]:[])).at(-1);
  const closing=end?{value:end.value,place:end.place,unit:end.unit,text:end.text,named:isNamed(end),other:end.other}:null;
  return {row,relation,partial,slip,miscalculated,swapped,closing,wrong,claimed:claimed&&!row&&!relation,open:open||words,bare:!row&&!relation&&!partial&&!wrong.length&&!open&&!words,words};

  function readLetters(statement){
    const plain=withoutUnits(statement),certain=plain===statement;
    const readings=[...readingsOf(statement,model).map(reading=>({...reading,sure:true})),...(certain||sidesIn(statement).some(formula)?[]:readingsOf(plain,model))];
    const at=(side,env)=>sideValues(side,env),single=side=>side.length===1,mentions=(side,symbol)=>side.includes(tokenizer.letterOf(symbol));
    let read=false,possible=false;const found=[];
    for(const {source,symbols,sure} of readings){
      const all=sidesIn(source),parts=all.filter(side=>!later.some(symbol=>mentions(side,symbol))),literal=parts.filter(side=>side.match(CODED));
      if(!literal.length||literal.some(side=>!at(side,right).length)){if(all.every(side=>at(side,right).length))read=true;continue}
      read=true;
      const uses=symbols.filter(symbol=>symbol!==target&&literal.some(side=>mentions(side,symbol)));
      if(holdsInGeneral(parts,literal)){
        const implied=ids.slice(0,ids.indexOf(stepId)).filter(id=>!uses.includes(symbolOf(model,id))&&needed.includes(symbolOf(model,id))&&model.steps[id].formulas.some(formula=>symbolsIn(formula).every(symbol=>uses.includes(symbol))));
        if(!relation||uses.length<Object.keys(relation.uses).length)relation={uses:Object.fromEntries(uses.map(symbol=>[symbol,{shown:false}])),implied};
        continue;
      }
      if(parts.length>1&&equal(parts,right)){
        possible=true;
        // «n(HCl)=n(NaOH)»: a proporção da reação, antes de «c=n/V».
        if(literal.length>1&&literal.every(single)&&uses.length===1&&needed.includes(uses[0])&&new Set(sidesIn(flatNames(plain).replace(/\s+/g,""))).size>1)partial={values:[]};
        // Verdadeira com estes dados, mas não em geral: a app não sabe se é coincidência.
        if(literal.length>1&&literal.some(side=>mentions(side,target)&&!single(side)))open=true;
      }
      // Uma conta com números e letras («680/v») ou uma equação («36=½×2v²», «12=4a»).
      for(const env of environments){
        const figures=text=>[...figuresIn(text),...uses.filter(symbol=>mentions(text,symbol)).map(symbol=>({value:Math.abs(env[symbol]),place:0,text:symbol,symbol}))];
        // Com todas as grandezas da fórmula escritas por letras, os números são constantes («2Ec/m»): é uma
        // relação literal, e essa só é certa se for verdadeira em geral.
        const literalOnly=!/\d/.test(source.replace(/\^\s*\(?\d\)?/g,""))||step.formulas.some(formula=>symbolsIn(formula).every(symbol=>uses.includes(symbol)));
        const add=(values,text,about)=>{if(values.length)found.push({values,figures:figures(text),literal:literalOnly,certain:certain||sure,target:about})};
        for(const side of literal)if(!mentions(side,target)&&!single(side))add(at(side,env),side,parts.includes(letter));
        const solved=parts.length>1&&literal.some(side=>mentions(side,target))&&!(literal.length===1&&single(literal[0]))?solve(parts,env):null;
        if(solved!==null)add([solved],parts.join("="),true);
      }
    }
    if(!read){if(hasWords(statement))words=true;else if(operationsIn(statement))open=true;return}
    // Se em alguma leitura a igualdade é verdadeira, não se pode dizer que está errada.
    rows.push(...found.filter(row=>!row.literal||!(possible||relation)));
  }
  function sideValues(side,env){
    const {readers,symbols,letterOf}=tokenizer;
    if(!readers.has(side)){if(readers.size>4000)readers.clear();readers.set(side,readerOf(grouped(side),{letters:[...LETTERS]}))}
    const letters=side.match(CODED)||[],values=Object.fromEntries(symbols.filter(symbol=>letters.includes(letterOf(symbol))).map(symbol=>[letterOf(symbol),[env[symbol]??NaN,0]]));
    return readers.get(side)(values).filter(([re,im])=>Number.isFinite(re)&&Math.abs(im)<1e-9).map(([re])=>re);
  }
  function equal(sides,env,factors=sides.map(()=>1)){
    const [first,...others]=sides.map(side=>sideValues(side,env));
    return first.some(a=>others.every((side,index)=>side.some(b=>close(a,b*factors[index],1e-6)||(step.magnitude&&close(-a,b*factors[index],1e-6)))));
  }
  function moved(env,value){return derive({...env,[target]:value},model.balances)}
  // Verdadeira para vários valores dos dados (a menos do fator da etapa: 100 num rendimento, 3,6×10⁶ de J
  // para kWh) e diz alguma coisa da grandeza pedida.
  function holdsInGeneral(parts,literal){
    const general=[right,...SCALES.map(scale=>environmentOf(model,{},scale))],changed=moved(right,right[target]*1.3+(right[target]?0:1));
    const allowed=step.factor?[1,step.factor,1/step.factor]:[1];
    const isTargetValue=side=>side.length>1&&!side.includes(letter)&&allowed.some(factor=>general.every(env=>sideValues(side,env).some(value=>close(magnitudeOf(step,value),env[target]*factor,1e-6))));
    if(literal.length>1){
      const factors=literal.slice(1).map((_,index)=>allowed.find(factor=>general.every(env=>equal([literal[0],literal[index+1]],env,[factor]))));
      // «mgh=½mv²» não tem o nome da grandeza, mas os dois membros são o valor dela.
      return factors.every(Boolean)&&(!equal(literal,changed,factors)||literal.some(isTargetValue));
    }
    const [side]=literal,about=side.includes(letter)||Object.keys(model.balances||{}).some(symbol=>side.includes(tokenizer.letterOf(symbol)));
    // «W−ΔEc=0», «ΔEm=0».
    if(about)return parts.length===2&&parts.some(part=>/^0$/.test(part))&&general.every(env=>equal(parts,env))&&!equal(parts,changed);
    return isTargetValue(side);
  }
  // O valor da grandeza pedida que torna verdadeira uma igualdade com números.
  function solve(parts,env){
    const sizes=value=>parts.map(side=>sideValues(side,moved(env,value)));
    const gap=value=>{const [left,...others]=sizes(value);let best=null;for(const a of left)for(const b of others.flat())if(best===null||Math.abs(a-b)<Math.abs(best))best=a-b;return best};
    for(const start of new Set([env[target],right[target]])){
      let x0=start,x1=start*1.05,y0=gap(x0),y1=gap(x1);
      const size=Math.max(...[x1,start*2].flatMap(value=>sizes(value).flat()).map(Math.abs));
      for(let i=0;i<30&&y0!==null&&y1!==null&&Number.isFinite(x1);i++){
        if(Math.abs(y1)<=1e-11*size)return x1;
        if(y1===y0)break;
        [x0,y0,x1]=[x1,y1,x1-y1*(x1-x0)/(y1-y0)];y1=gap(x1);
      }
    }
    return null;
  }
}
