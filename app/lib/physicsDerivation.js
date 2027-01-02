// Segue a resolução inteira de um problema de Física e Química A, seja qual for o caminho.
//
// app/lib/physicsProcess.js confirma cada etapa pelas fórmulas do modelo. Um método diferente («massa de um
// átomo», «fator de diluição», trabalho e energia) não está lá. Aqui, cada número da conta é identificado:
// um dado do enunciado, um resultado a que o aluno já chegou ou um número sem unidades (2, 60, 100). Com
// isso refaz-se a conta com OUTROS dados: se continuar a dar a grandeza pedida, o método é certo em geral, e
// não só por coincidência com os números do enunciado. Um número que não se identifica não prova nada.
import {readersOf} from "./mathReadings.js";
import {conversionsOf,environmentOf,flatNames,namesIn,needsOf,sidesIn,statementsOf,symbolOf} from "./physicsProcess.js";
import {withoutUnits} from "./physicsUnits.js";
import {figuresIn,readResult,roundsTo,same,scienceText} from "./physicsWriting.js";

const SCALES=[[1.07,0.93,1.13,0.89,1.19,0.97,1.031],[0.91,1.17,0.953,1.09,0.87,1.05,1.21]];
// Números que aparecem nas contas sem serem dados: expoentes, metades, minutos, percentagens, prefixos.
const PURE=new Set([0,1,2,3,4,10,14,60,100,1000,3600,3.6e6,0.5,1.5,0.1,0.01,0.001]);
// Contas que se fazem de cabeça: «25» por 5,0², «0,004» por 1/250, «0,4» por 0,80/2.
const INVERSE=value=>1/value,MENTAL=[INVERSE,value=>value*value,value=>2*value,value=>value/2];
const PREFIXES=[1,1e3,1e-3,1e6,1e-6,1e9,1e-9];
// Letras para pôr no lugar de cada número e de cada nome: não se confundem com unidades nem funções.
const SLOTS="აბგდევზთიკლმნოპჟრსტუფქღყშჩცძწჭხჯჰաբգդեզըթժիլխծկհձղճմյնշոչպջռսվտրցւփք";
// Até `EVERY` combinações, guarda-se tudo o que a conta pode querer dizer; daí até `SEARCH`, só se procura
// uma das grandezas pedidas.
const EVERY=300,SEARCH=8000,MAX_VECTORS=48,MAX_QUANTITIES=60;
const close=(a,b,tolerance=1e-7)=>Math.abs(a-b)<=tolerance*Math.max(Math.abs(a),Math.abs(b));
const alike=(a,b)=>a.every((value,index)=>close(value,b[index]));
const distinct=(list,keyOf)=>[...new Map(list.map(entry=>[keyOf(entry),entry]).reverse()).values()].reverse();
const escape=text=>text.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
const NUMBER=/(?:\d+(?:[.,]\d+)?)\s*×\s*10\s*\^\s*(?:\(\s*[-+]?\d+\s*\)|[-+]?\d+(?![.,]?\d))|\d+(?:[.,]\d+)?/u.source;
// «3,01/6,02=0,5»: as potências de dez podem ir à parte.
const scale=value=>Math.abs(value)>=1e5||Math.abs(value)<1e-4?10**-Math.floor(Math.log10(Math.abs(value))):null;
const FUNCTION=/^(?:log|ln|√)$/,OPERATION=/[-+×/^√]|\)\s*\(|log|ln/;
// Um resultado: um número e, no máximo, palavras a seguir («6,25 vezes mais concentrada»).
const RESULT=new RegExp(`^[-+]?\\s*(?:${NUMBER})(?:\\s*%)?(?:\\s+\\p{L}[^\\d=×+/^]*)?$`,"u");
// Um nome curto que o aluno dá a uma grandeza sua: «f», «d», «Pútil», «n(H)».
const SHORT_NAME=/^\p{L}[\p{L}\d']{0,7}(?:\([^()]{1,12}\))?$/u;
const UNKNOWN=/^(?:\?|\p{L}{1,2}(?!\p{L}))/u;

// `boxes`: o que o aluno escreveu em cada etapa, [{id,work,result}]. Devolve:
// - `proofs`: por etapa, a conta que a demonstra: o valor que dá (`expected`), se é só uma relação por letras
//   (`literal`), os erros de cálculo no caminho (`slips`), a caixa onde está e as etapas que dispensa (`implied`);
// - `numbers`: os valores a que o aluno chegou por contas certas.
export function derive(model,boxes){
  const environments=[environmentOf(model),...SCALES.map(scale=>environmentOf(model,{},scale))],[base]=environments;
  const ids=Object.keys(model.steps),vectorOf=symbol=>environments.map(env=>env[symbol]);
  const data=Object.keys(model.given),known=[...data,...Object.keys(model.constants||{}),...Object.keys(model.derived||{})];
  const targets=ids.filter(id=>Number.isFinite(base[symbolOf(model,id)])).map(id=>{
    const symbol=symbolOf(model,id),spec=model.steps[id],factors=conversionsOf([symbol]);
    return {id,symbol,spec,factors,vector:vectorOf(symbol),every:spec.factor?[...factors,spec.factor,1/spec.factor]:factors};
  });
  // Resultados a que o aluno chegou por contas a partir dos dados. `from`: as frases de onde vêm, para uma
  // conta nunca se explicar a si própria.
  const quantities=[],own=new Map(),proofs={};
  let changed=false,current=null,assumed=null;
  const usable=({from})=>!from.has(current),fromAll=list=>new Set([current,...list.flatMap(({from})=>[...from||[]])]);
  const slipsOf=list=>[...new Set(list.flatMap(({slips})=>slips))];
  // Um número escreve-se sem sinal: a grandeza fica positiva com os dados do enunciado.
  const times=(vector,factor)=>vector.map(value=>value*factor),magnitude=vector=>times(vector,Math.sign(vector[0])||1);

  // ---------- o que os números e os nomes podem ser ----------
  // Primeiro, o que é exatamente igual; só na falta disso, um resultado arredondado com dois algarismos ou mais.
  function meaningsOfNumber(figure){
    const found=[],add=(vector,quantity,pure=false)=>{if(found.length<MAX_VECTORS&&!found.some(other=>alike(other.vector,vector)))found.push({vector,typed:figure.value,pure,slips:quantity?.slips||[],from:quantity?.from})};
    const sources=[...known.map(symbol=>({values:[Math.abs(base[symbol])],vectors:[magnitude(vectorOf(symbol))],factors:[...conversionsOf([symbol]),...(scale(base[symbol])?[scale(base[symbol])]:[])],given:data.includes(symbol)})),
      ...quantities.filter(usable).map(quantity=>({values:[quantity.value,quantity.exact].map(Math.abs),vectors:quantity.vectors.map(magnitude),factors:PREFIXES,quantity}))].filter(({values})=>values[0]);
    // Uma conta de cabeça não pode ser a de uma etapa: essa tem de se ver.
    const byHeart=(vector,quantity)=>{if(!targets.some(target=>target.factors.some(factor=>alike(vector,times(magnitude(target.vector),factor)))))add(vector,quantity)};
    const plainly=fits=>{for(const {values,vectors,factors,given,quantity} of sources)for(const factor of factors)if(values.some(value=>fits(value*factor,given)))for(const vector of vectors)add(times(vector,factor),quantity)};
    const byHeartFrom=(fits,sources,operations=MENTAL)=>{for(const {values,vectors,quantity} of sources)for(const operation of operations)if(fits(operation(values[0])))for(const vector of vectors)byHeart(vector.map(operation),quantity)};
    const exactly=value=>same(figure.value,value),rounded=(value,given)=>!given&&figure.place>0&&roundsTo(figure,value)&&close(figure.value,value,0.04);
    plainly(exactly);
    const datum=found.length>0;
    if(PURE.has(figure.value))add(environments.map(()=>figure.value),null,true);
    // Um número que já é um dado só se lê de outra maneira se vier de uma conta do aluno, ou se for 1: em «25−1»,
    // o 1 é 1,0². Uma constante também pode ser um inverso: «4×18», com 0,250 mol.
    byHeartFrom(exactly,sources.filter(({quantity})=>quantity||!found.length||figure.value===1));
    if(!datum)byHeartFrom(exactly,sources,[INVERSE]);
    // «20 vezes menor»: a razão entre dois dados.
    if(!found.length)for(const above of sources)for(const below of sources)if(above.given&&below.given&&above!==below&&exactly(above.values[0]/below.values[0]))byHeart(above.vectors[0].map((value,k)=>value/below.vectors[0][k]));
    if(!found.length&&figure.text.replace(/×.*|\D/gu,"").replace(/^0+/,"").length>1){plainly(rounded);byHeartFrom(rounded,sources)}
    return found;
  }
  function meaningsOfName(name){
    if(assumed?.name===name)return [{vector:assumed.vector,typed:assumed.vector[0],slips:[]}];
    const found=[];
    for(const quantity of (own.get(name)||[]).filter(usable))for(const vector of quantity.vectors)found.push({vector,typed:quantity.value,slips:quantity.slips,from:quantity.from});
    for(const symbol of namesIn(model).get(name)||[]){
      if(known.includes(symbol)){found.push({vector:vectorOf(symbol),typed:base[symbol],slips:[]});continue}
      // O valor de uma etapa só serve depois de o aluno a demonstrar.
      const reached=proofs[ids.find(id=>symbolOf(model,id)===symbol)];
      if(reached&&usable(reached))found.push({vector:vectorOf(symbol),typed:reached.expected,slips:reached.slips,from:reached.from});
    }
    return found.slice(0,MAX_VECTORS);
  }
  const tokensOf=(text,others="")=>{
    const names=[...new Set([...namesIn(model).keys(),...own.keys(),...(assumed?[assumed.name]:[])])].sort((a,b)=>b.length-a.length);
    return text.matchAll(new RegExp(`${NUMBER}|log|ln|√|${names.map(escape).join("|")}${others}`,"gu"));
  };

  // ---------- ler uma conta ----------
  // Troca cada número e cada nome por uma letra, com tudo o que pode querer dizer.
  function slotsIn(text){
    const slots=[],isNumber=[];let source="",last=0,named=0,previous=null,split=false;
    for(const match of tokensOf(text)){
      const [token]=match,between=text.slice(last,match.index);last=match.index+token.length;
      if(/[\p{L}\d]/u.test(between))return null;
      source+=between.replace(/:/g,"/");
      if(FUNCTION.test(token)){source+=token;previous=null;continue}
      const number=/^\d/.test(token);
      // «v2»: um 2 ou um 3 encostado a um nome é o expoente.
      if(number&&!between&&previous==="name"&&/^[23]$/.test(token)){source+=`^${token}`;continue}
      let meanings=number?meaningsOfNumber(figuresIn(token)[0]):meaningsOfName(token);
      // «0,5×10⁻¹»: um resultado vezes uma potência de dez.
      const power=number&&!meanings.length&&token.match(/^(.+?)\s*×\s*(10.*)$/u);
      if(power){const [{value:factor}]=figuresIn(power[2]).slice(-1);meanings=meaningsOfNumber(figuresIn(power[1])[0]).filter(({pure})=>!pure).map(meaning=>({...meaning,vector:times(meaning.vector,factor),typed:meaning.typed*factor}));split=true}
      // «2/15 h»: uma fração que é um só valor.
      if(!meanings.length&&number&&between.trim()==="/"&&typeof previous==="number"){
        meanings=meaningsOfNumber({value:previous/figuresIn(token)[0].value,place:0,text:""});
        if(!meanings.length)return null;
        slots[slots.length-1]=meanings;source=source.slice(0,-between.length);previous=null;
        continue;
      }
      if(!meanings.length||slots.length>=SLOTS.length)return null;
      if(!between&&previous!==null)source+="×";
      source+=SLOTS[slots.length];slots.push(meanings);isNumber.push(number);
      previous=number?figuresIn(token)[0].value:"name";
      if(!number&&token!==assumed?.name)named++;
      if(/^\s*\(/.test(text.slice(last)))source+="×";
    }
    if(/[\p{L}\d]/u.test(text.slice(last)))return null;
    return slots.length?{source:source+text.slice(last),slots,isNumber,named,split}:null;
  }
  // Os valores que uma conta pode ter, com os números do aluno (`typed`) e com os outros dados (`vector`).
  function evaluate(side){
    const found=[];
    for(const text of new Set([side,withoutUnits(side)])){
      const read=slotsIn(flatNames(text).trim());
      if(!read||!(read.split||OPERATION.test(read.source.replace(/^\s*[-+]/,""))))continue;
      const total=read.slots.reduce((product,slot)=>product*slot.length,1);
      if(total>SEARCH)continue;
      const env=Object.fromEntries(read.slots.map((_,slot)=>[SLOTS[slot],[0,0]])),chosen=read.slots.map(slot=>slot[0]);
      const at=(reader,pick)=>{chosen.forEach((meaning,slot)=>{env[SLOTS[slot]][0]=pick(meaning)});const value=reader(env);return value&&Math.abs(value[1])<1e-9?value[0]:NaN};
      // Leituras que dão sempre o mesmo são a mesma.
      const readers=distinct(readersOf(read.source,{letters:Object.keys(env)}),reader=>[1,2].map(k=>at(reader,meaning=>meaning.vector[k]).toPrecision(9)).join());
      for(const reader of readers)for(let index=0;index<total&&found.length<EVERY;index++){
        let rest=index;read.slots.forEach((slot,position)=>{chosen[position]=slot[rest%slot.length];rest=Math.floor(rest/slot.length)});
        const second=at(reader,meaning=>meaning.vector[1]);
        if(!Number.isFinite(second)||(total>EVERY&&!targets.some(({vector,every})=>every.some(factor=>close(Math.abs(second),Math.abs(vector[1])*factor)))))continue;
        const typed=at(reader,meaning=>meaning.typed),vector=environments.map((_,k)=>k===1?second:at(reader,meaning=>meaning.vector[k]));
        if([typed,...vector].every(Number.isFinite)&&!found.some(other=>close(other.typed,typed)&&alike(other.vector,vector)))found.push({typed,vector,literal:read.named>0,general:chosen.every((meaning,slot)=>meaning.pure||!read.isNumber[slot]),slips:slipsOf(chosen),from:fromAll(chosen)});
      }
    }
    return found;
  }

  // ---------- guardar o que se demonstrou ----------
  function register(rows,shown,names,box){
    if(!rows.length)return;
    const factors=/%/.test(shown?.unit||"")?[...PREFIXES,100,0.01]:PREFIXES;
    const factorTo=value=>shown?factors.find(factor=>roundsTo(shown,value*factor)&&close(shown.value,Math.abs(value)*factor,0.15)):1;
    const agreeing=rows.filter(row=>factorTo(row.typed)!==undefined);
    // O valor escrito não é o da conta, em nenhuma leitura: um erro de cálculo.
    const slip=agreeing.length?null:{shown:shown.side,typed:shown.text,value:rows[0].typed};
    prove(slip?rows:agreeing,slip,box,shown);
    for(const row of agreeing){
      const factor=factorTo(row.typed);
      remember({value:shown?Math.abs(shown.value)*Math.sign(row.typed||1):row.typed,exact:row.typed*factor,vectors:[times(row.vector,factor)],slips:row.slips,from:row.from},names);
    }
    if(slip)remember({value:shown.value,exact:shown.value,vectors:rows.slice(0,MAX_VECTORS).map(row=>row.vector),slips:[slip,...rows[0].slips],from:fromAll(rows)},names);
  }
  function remember(quantity,names){
    const match=quantities.find(other=>close(other.value,quantity.value,1e-9)&&close(other.exact,quantity.exact,1e-9)),kept=match||quantity;
    if(!match){if(quantities.length<MAX_QUANTITIES){quantities.push(quantity);changed=true}}
    else for(const vector of quantity.vectors)if(match.vectors.length<MAX_VECTORS&&!match.vectors.some(other=>alike(other,vector))){match.vectors.push(vector);changed=true}
    for(const name of names){const list=own.get(name)||[];if(!list.includes(kept)){own.set(name,[...list,kept]);changed=true}}
  }
  // Quantas vezes a conta é a grandeza pedida, com estes dados e com outros; undefined se não for. Uma
  // relação só por letras não traz conversões de unidades.
  const factorFor=(row,{vector,spec,factors})=>(row.general?[1,...(spec.factor?[spec.factor,1/spec.factor]:[])]:factors).find(factor=>row.vector.every((value,k)=>spec.magnitude?close(Math.abs(value),Math.abs(vector[k])*factor):close(value,vector[k]*factor)));
  function prove(rows,slip,box,shown){
    // «c=n/V» serve para várias grandezas: vale para a da caixa onde está.
    const here=targets.filter(({id})=>id===box),taken=rows.some(row=>row.general&&here.some(target=>factorFor(row,target)!==undefined));
    for(const row of rows)for(const target of row.general&&taken?here:targets){
      const factor=factorFor(row,target),kept=proofs[target.id];
      if(factor===undefined)continue;
      const proof={expected:(target.spec.magnitude?Math.abs(row.typed):row.typed)/factor,literal:row.literal,slips:[...(slip?[slip]:[]),...row.slips],box,from:row.from,shown:shown&&{value:shown.value,place:shown.place,unit:shown.unit,text:shown.text}};
      const rank=({slips,literal})=>slips.length*2+(literal?1:0);
      if(!kept||rank(proof)<rank(kept)){proofs[target.id]=proof;changed=true}
    }
  }

  // ---------- frases, equações e regras de três ----------
  function readStatement(statement,box){
    const sides=sidesIn(statement),isResult=sides.map(side=>RESULT.test(withoutUnits(side).trim()));
    const names=sides.map(side=>flatNames(side).replace(/\s+/g,"")).filter(name=>SHORT_NAME.test(name));
    const last=isResult.lastIndexOf(true),shown=last>=0?{...readResult(sides[last]),side:sides[Math.max(0,last-1)]}:null;
    const rows=sides.flatMap((side,index)=>isResult[index]&&!(sides.length>1&&!index&&/×\s*10/.test(side))?[]:evaluate(side));
    if(rows.length)register(rows,shown,names,box);
    // «x=0,4», «pOH=10,6», «T=0,004 s»: um valor que se tira de cabeça do que já lá está.
    else if(shown&&names.length){
      const meanings=meaningsOfNumber({...shown,value:Math.abs(shown.value)}).filter(({pure})=>!pure);
      if(meanings.length)remember({value:shown.value,exact:shown.value,vectors:meanings.map(({vector})=>times(vector,Math.sign(shown.value)||1)),slips:meanings[0].slips,from:fromAll(meanings)},names);
    }
    if(sides.length>1)readEquation(sides,isResult,box);
  }
  // «36=½×2×v²», «18/0,25=y/0,6»: só é verdade, com quaisquer dados, se a letra for uma das grandezas pedidas.
  function readEquation(sides,isResult,box){
    const texts=sides.map(side=>{const open=text=>[...new Set([...tokensOf(text,"|\\p{L}[\\p{L}\\d]*")].map(([token])=>token).filter(token=>!/^\d/.test(token)&&!FUNCTION.test(token)&&!meaningsOfName(token).length))];const raw=open(flatNames(side));return raw.length?[raw,open(flatNames(withoutUnits(side)))].sort((a,b)=>a.length-b.length)[0]:raw});
    const names=new Set(texts.flat()),[name]=names,at=texts.findIndex(list=>list.length);
    if(names.size!==1||texts.filter(list=>list.length).length!==1||isResult[at])return;
    const symbols=namesIn(model).get(name),single=/^(?:[\p{L}?])$/u.test(name);
    for(const target of targets)for(const factor of symbols?[1]:target.factors){
      if(proofs[target.id]||(symbols?!symbols.includes(target.symbol):!single))continue;
      const suppose=scale=>{assumed={name,vector:times(target.vector,factor*scale)};const rows=evaluate(sides[at]);assumed=null;return rows};
      const rows=suppose(1);
      if(!rows.length)return;
      const others=sides.flatMap((side,index)=>index===at?[]:isResult[index]?meaningsOfNumber({...readResult(side),value:Math.abs(readResult(side).value)}).map(meaning=>({...meaning,vector:times(meaning.vector,Math.sign(readResult(side).value)||1),literal:false,general:meaning.pure})):SHORT_NAME.test(flatNames(side).trim())?meaningsOfName(flatNames(side).trim()).map(meaning=>({...meaning,literal:true,general:true})):evaluate(side));
      const pair=rows.flatMap(row=>others.filter(other=>alike(other.vector,row.vector)).map(other=>[row,other]))[0];
      if(!pair||suppose(1.3).some(row=>alike(row.vector,pair[0].vector)))continue;
      // «E=n×Em», só com letras, é a relação da etapa da caixa onde está, e não de outra.
      if(pair.every(({general})=>general)&&target.id!==box)continue;
      prove([{typed:target.vector[0]*factor,vector:times(target.vector,factor),literal:pair.some(({literal})=>literal),general:pair.every(({general})=>general),slips:slipsOf(pair),from:fromAll(pair)}],null,box,null);
      return;
    }
  }
  // «27,0 g — 1 mol ; 5,40 g — x», com qualquer par de linhas seguidas.
  function readProportions(work,box){
    const lines=scienceText(work).split(/;|\n|,\s+/).map(row=>row.split(/\s*(?:—+|-{2,}|→|->|_{2,}|\.{3,}|…|correspondem?\s+a|est[áa]\s+para)\s*|\s+-\s+/u).map(part=>part.trim())).filter(parts=>parts.length===2&&parts.every(Boolean));
    for(let row=0;row+1<lines.length;row++){
      const cells=[...lines[row],...lines[row+1]].map(part=>{
        const plain=withoutUnits(part).trim(),figures=figuresIn(plain.replace(/\p{L}[\p{L}\d₀-₉]*/gu," "));
        return figures.length===1?{options:meaningsOfNumber(figures[0])}:!figures.length&&UNKNOWN.test(plain)?{name:plain.match(/^[\p{L}?]+/u)[0]}:null;
      });
      if(cells.some(cell=>!cell)||cells.filter(cell=>cell.name).length!==1)continue;
      const at=cells.findIndex(cell=>cell.name),[a,b,c,d]=cells.map(cell=>cell.options),[x,y,z]=[[b,c,d],[a,d,c],[d,a,b],[c,b,a]][at],rows=[];
      for(const first of x)for(const second of y)for(const third of z)if(rows.length<EVERY)rows.push({typed:first.typed*second.typed/third.typed,vector:environments.map((_,k)=>first.vector[k]*second.vector[k]/third.vector[k]),literal:false,slips:slipsOf([first,second,third]),from:fromAll([first,second,third])});
      register(rows.filter(row=>row.vector.every(Number.isFinite)),null,[cells[at].name],box);
    }
  }

  const readings=boxes.map(({id,work,result})=>({id,work,statements:work?statementsOf(work):[],typed:readResult(result)}));
  for(let pass=0;pass<4&&(pass===0||changed);pass++){
    changed=false;
    for(const {id,work,statements} of readings){
      if(!work)continue;
      current=`${id}:regra`;readProportions(work,id);
      statements.forEach((statement,index)=>{current=`${id}:${index}`;readStatement(statement,id)});
    }
    // O resultado que o aluno pôs na caixa de uma etapa demonstrada é o valor que usa a seguir.
    for(const {id,typed} of readings)if(typed&&proofs[id]){
      const {vector,factors}=targets.find(target=>target.id===id),factor=factors.find(factor=>roundsTo(typed,vector[0]*factor)&&close(typed.value,vector[0]*factor,0.15));
      if(factor!==undefined)remember({value:typed.value,exact:typed.value,vectors:[times(vector,factor)],slips:[],from:proofs[id].from},[]);
    }
  }
  // As etapas que o caminho do aluno dispensou: as de que a etapa demonstrada precisava, pelo modelo.
  const through=id=>needsOf(model,id).flatMap(need=>[need,...through(need)]);
  for(const [id,proof] of Object.entries(proofs))proof.implied=[...new Set(through(id))];
  return {proofs,numbers:quantities.flatMap(({value,exact})=>[value,exact].map(Math.abs))};
}
