// Várias etapas numa linha só, como no papel: «m=(4−2)/(5−1)=2/4=1/2» mostra Δy, Δx e o declive.
//
// Critérios gerais da prova 635 (IAVE, 2026), por palavras nossas: a resolução vale pelo que lá está. Um
// passo que se vê sem dúvida nenhuma noutra parte conta por inteiro; se não se vê, vale zero (situação 5).
// Um engano que esteja nessa parte da conta («(4−3)/(5−1)») conta na etapa a que pertence, e o resto segue
// a partir dele (Nota 2).
//
// Só mexe em etapas que o aluno não escreveu à parte. Onde se lê cada uma: app/data/mathStepViews.js.
import {MATH_STEP_VIEWS} from "../data/mathStepViews.js";
import {dependenciesOf,onlyCopies} from "./stepChains.js";
import {clausesIn,compact,isFinal,isPlainNumber,sidesOf,splitStatements,structure} from "./mathWriting.js";
import {complexOf,evaluate,near} from "./stepValues.js";

const hasText=value=>typeof value==="string"&&value.trim().length>0;
// Os membros de cada igualdade, sem os nomes; o último de todos é o resultado.
function membersOf(text){
  // «r=5 porque √(3²+4²)=5»: a justificação também tem contas.
  const sides=clausesIn(text).flatMap(part=>splitStatements(part)).flatMap(statement=>sidesOf(statement).flatMap(side=>side.split("≈"))).map(side=>compact(side.replace(/^.*\p{L}[^:]*:\s*(?=[\d(√[\]∫])/u,"").replace(/(?<=[\d)²³!])[\s,;]+\p{L}{2,}[^\d=+*/^]*$/u,"").replace(/^(?:\p{L}{3,}\s+)+(?=lim(?!\p{L}))/u,"").replace(/^[^\d(√[=]*\p{L}{3}[^\d(√[=]*\s(?:é|=|dá|fica|vale)\s+(?=[\d(√]|\p{L}\s*[-−+²³^]\s*\d?)/iu,"").replace(/^(?:\p{L}{2,}\s+)+(?=\d)/u,"").replace(/(?<!\p{L})(?:raiz(?:\s+quadrada)?(?:\s+de)?|sqrt)\s*/giu,"√").replace(/(?<!\p{L})pi(?!\p{L})/giu,"π"))).filter(Boolean);
  return sides.map((member,index)=>({member,final:index===sides.length-1&&(isFinal(member)||isPlainNumber(member)||/^-?\d+\/\d+$/.test(member))}));
}
// Os elementos de «{π/6; 5π/6}»; null se não houver nenhum conjunto que se saiba ler.
function elementsIn(text){
  const inside=text.match(/\{([^{}]*\d[^{}]*)\}/u)?.[1],values=inside?inside.split(/;|,\s+|(?<=\D),|,(?=\D)/u).map(part=>evaluate(part)):[null];
  return values.includes(null)?null:values;
}
const settled=row=>row.correct||row.reason==="copied_data_error";
// O que se lê numa conta, escrito como o aluno o escreveria: «3²+(−4)²».
const RAISED="⁰¹²³⁴⁵⁶⁷⁸⁹",shownAs=text=>text.replace(/\^(\d+)/g,(match,digits)=>[...digits].map(digit=>RAISED[digit]).join("")).replace(/-/g,"−").replace(/\*/g,"×").replace(/^\(([^()]*(?:\([^()]*\)[^()]*)*)\)$/,"$1");
// «√(3²+(−4)²)=√(9+18)»: a mesma parte, na passagem seguinte, com outro valor: «3²+(−4)²=9+18». Se a conta
// toda continua a valer o mesmo («6/18=3/9»), é só uma simplificação. null quando nada muda.
function changedPart(reader,members,position,id,part){
  // «(3,5)» é um par, e não 3,5; «−2+3i» vale pelas duas partes.
  const amount=source=>{const value=evaluate(source),complex=value===null&&/i/u.test(source)?complexOf(source):null;return complex?complex[0]+complex[1]*1e-3*Math.PI:value};
  const worth=member=>structure(member)?null:amount(member);
  let text=part,last=amount(part),whole=worth(members[position].member);
  for(const {member} of members.slice(position+1)){
    const next=[].concat(reader.read(member)||[]).map(parts=>parts[id]).find(hasText),value=next?amount(next):null,total=worth(member);
    if(last===null||value===null)break;
    if(near(value,last))continue;
    if(text!==part||(whole===null)!==(total===null)||(whole!==null&&near(whole,total)))break;
    text=`${shownAs(part)}=${shownAs(next)}`;last=value;whole=total;
  }
  return text===part?null:text;
}
// As contas desta etapa que se veem nas outras, para corrigir com os valores do aluno (Nota 2).
export function partsInView(question,id,lines){
  const readers=Object.values(MATH_STEP_VIEWS[question.id]||{}).flatMap(({reads=[]})=>reads).filter(reader=>reader.ids.includes(id)&&!reader.sentence);
  return readers.flatMap(reader=>lines.flatMap(line=>membersOf(line).filter(({final})=>!final||reader.partial).flatMap(({member})=>[].concat(reader.read(member)||[]).map(parts=>({text:parts[id],source:line.trim(),plain:reader.plain}))))).filter(({text,plain})=>hasText(text)&&(plain||!isPlainNumber(text)));
}

// `texts`: o que o aluno escreveu em cada etapa, pela ordem delas ("" se não se encontrou). `loose`: as
// linhas que não são de nenhuma. `grade(spec, texto)`: corrige esse texto como se fosse a etapa.
export function withStepsInView(question,results,{texts,lines=[],loose=[],grade}){
  const views=MATH_STEP_VIEWS[question.id],steps=question.response.steps;
  if(!views)return results;
  const rows=[...results],own=[...texts],at=id=>steps.findIndex(step=>step.id===id);
  for(let index=steps.length-1;index>0;index--){
    const view=views[steps[index].id],shown=own[index]||results[index].attempt;
    if(!view?.reads)continue;
    for(const reader of view.reads){
      // «f′(x)=3(x²+1)²×(x²+1)′», e só depois «f′(x)=6x(x²+1)²»: a linha que não é de nenhuma etapa também mostra
      // as anteriores, se estiver toda certa.
      const unused=hasText(shown)&&!reader.sentence?loose.filter(line=>!line.includes(shown)&&!shown.includes(line)):[];
      for(const source of hasText(shown)?[shown,...unused]:reader.sentence?lines:loose)for(const [place,{member,final},members] of (reader.sentence?[{member:source,final:false}]:membersOf(source)).map((part,index,all)=>[index,part,all]))for(const parts of [].concat(reader.read(member)||[])){
        // Uma etapa lida errada numa conta pode estar certa noutra: «(4−1,6−2)=(3,5)» e, a seguir, «√(9+25)».
        const missing=reader.ids.filter(id=>!hasText(own[at(id)])||(rows[at(id)].inView&&!rows[at(id)].points));
        if(!missing.length||(final&&!reader.final))continue;
        const graded=missing.filter(id=>parts[id]).map(id=>({id,row:grade(steps[at(id)],parts[id])})).filter(({row})=>row);
        // As partes que já estavam escritas têm de bater certo com o que está aqui.
        const known=reader.ids.filter(id=>!missing.includes(id)&&parts[id]),agree=known.every(id=>{const row=grade(steps[at(id)],parts[id]);return row&&(settled(row)===settled(rows[at(id)]))});
        const right=graded.filter(({row})=>settled(row)).length;
        // Sem nenhuma parte certa, pode não ser esta conta: «(5−1)/(4−2)» não é Δy/Δx.
        if(!graded.length||!agree||(unused.includes(source)&&right<graded.length)||!(right||(known.length&&agree)||(reader.anchored&&reader.ids.length===1))||(reader.final&&final&&!reader.partial&&right<graded.length))continue;
        for(const {id,row:read} of graded){
          const position=at(id);
          if(hasText(own[position])&&!settled(read))continue;
          const changed=read.correct?changedPart(reader,members,place,id,parts[id]):null,row=(changed?grade(steps[position],changed,{changed:true}):null)||read;
          rows[position]={...row,stepId:id,label:steps[position].label,maxPoints:steps[position].points,expected:steps[position].expected,inView:source.trim()};
          own[position]=parts[id];
        }
      }
    }
  }
  return rows;
}

// Depois de tudo corrigido: as etapas que uma resposta certa diz ou não deixa dúvidas de que foram feitas.
export function withImpliedSteps(question,results,{blank,textOf,slipped,almost,grade,lines=[]}){
  const views=MATH_STEP_VIEWS[question.id],steps=question.response.steps;
  if(!views)return results;
  const rows=[...results],at=id=>steps.findIndex(step=>step.id===id);
  // Só o resultado final, sem mais nada à vista, não mostra como lá se chegou (situação 3).
  // «3x=12, logo x=4»: a equação também está à vista. «y=2x−1» ou «A=3» são só respostas.
  const statesEquation=source=>clausesIn(source).flatMap(part=>splitStatements(part)).slice(0,-1).some(statement=>/[=<>≤≥]/u.test(statement)&&/\d\s*\p{L}|\p{L}\s*[-−+*/^²³]/u.test(statement)&&!/^\s*\p{L}+['′₀-₉\d]*(?:\([^()]*\))?\s*$/u.test(sidesOf(statement)[0]));
  const worked=(index,source)=>/⇔|⇒|<=+>|=+>/u.test(source)||statesEquation(source)||results.some((row,position)=>position!==index&&row.points>0)||lines.some(line=>/[=<>≤≥]/u.test(line)&&!source.includes(line))||membersOf(source).some(({member,final})=>!final&&/\d/.test(member)&&/[-+*/^√!]|\dc\d|log|ln|sen|sin|cos|tg|tan/.test(member));
  const credit=(id,source)=>{
    const position=at(id),row=rows[position];
    // «r²=25» e, a seguir, a equação certa: já não falta nada.
    // Em «1000×1,07⁵≈1403», o valor antes de arredondar não ficou por calcular nem está errado.
    const rounded=row.points<row.maxPoints&&/≈/u.test(source)&&hasText(row.answer)&&row.answer===source;
    if((row.points||row.correct||!blank(steps[position],row))&&!["incomplete_step","not_verified"].includes(row.reason)&&!rounded)return;
    // «AB=(3,4)» diz Δy=4; «√(9+18)», a seguir, é um engano na conta.
    if(row.inView&&!row.points&&hasText(row.answer)){rows[position]=slipped({...row,answer:"",inView:source},`«${row.inView}» não bate certo com «${String(steps[position].expected)}»`);return}
    rows[position]={...row,status:"correct",correct:true,points:steps[position].points,reason:null,lacks:undefined,missingOnlyFinalPassage:undefined,answer:"",inView:source};
  };
  const everything=(lines.length?lines:steps.map((step,index)=>textOf(step,rows[index])||"")).join("\n");
  for(let index=steps.length-1;index>=0;index--){
    const view=views[steps[index].id],row=rows[index];
    // «xG=(0+6+0)/3=2» e «yG=(0+0+3)/3=1»: as duas contas são a fórmula.
    for(const [id,parts] of Object.entries(view?.built||{}))if(parts.every(part=>{const made=rows[at(part)];return made.correct&&!made.followedOwnError&&membersOf(textOf(steps[at(part)],made)||"").some(({member,final})=>!final&&/\//.test(member))}))credit(id,parts.map(part=>textOf(steps[at(part)],rows[at(part)])).join("; "));
    // Uma resposta que só está certa a partir de um erro não prova as etapas anteriores.
    // «x=π/6 ou x=π−π/6» diz as duas; a conta por acabar já descontou nesta etapa.
    const open=!row.correct&&!!row.unfinished&&!!row.missingOnlyFinalPassage;
    if(!view||!(row.correct||open)||row.followedOwnError||row.byValue)continue;
    const source=(row.inView||textOf(steps[index],row)||"").trim(),done=ids=>ids.every(other=>rows[at(other)].points>0);
    if(row.correct&&view.instead?.anywhere&&view.instead.when.test(everything))for(const id of view.instead.steps)credit(id,source);
    if(!worked(index,source))continue;
    if(!open&&(!view.revealsWhen||view.revealsWhen.test(everything)))for(const id of view.reveals||[])if(done(view.after||[]))credit(id,source);
    for(const {steps:ids,when} of open?[]:view.also||[])if(when.test(everything))for(const id of ids)credit(id,source);
    for(const id of view.states||[])if(done(dependenciesOf(question,steps[at(id)])))credit(id,source);
    if(open)continue;
    if(view.instead?.when.test(source))for(const id of view.instead.steps)credit(id,source);
  }
  // «z=2cis(π/3)», depois de «|z|=2» e «arg(z)=2π/3»: a etapa só junta o que já estava certo, e um dos valores foi
  // mal copiado (situação 7).
  for(const [index,step] of steps.entries()){
    const row=rows[index],from=dependenciesOf(question,step);
    if(!grade||row.points||row.correct||!onlyCopies(question,step)||from.length<2||!from.every(id=>rows[at(id)].correct&&!rows[at(id)].followedOwnError))continue;
    for(const source of [textOf(step,row),row.attempt,...lines].filter(hasText))for(const {member} of membersOf(source))for(const reader of views[step.id]?.reads||[]){
      if(rows[index].points||!from.every(id=>reader.ids.includes(id))||reader.sentence)continue;
      const parts=[].concat(reader.read(member)||[]).find(found=>from.every(id=>hasText(found[id])));
      const wrong=parts?from.filter(id=>!grade(steps[at(id)],parts[id])?.correct):[];
      if(wrong.length===1)rows[index]=slipped({...row,answer:source},`copiaste «${parts[wrong[0]]}», mas antes tinhas «${rows[at(wrong[0])].answer||rows[at(wrong[0])].inView}»`);
    }
  }
  // O que só junta valores que já lá estão, na resolução numa só caixa. Com uma caixa para cada etapa, a app
  // pede a conclusão à parte, e uma caixa em branco é uma etapa por responder.
  if(!lines.length)return rows;
  // Uma frase que não se percebeu pode ser essa conclusão, mal tirada.
  // «Zero: f(x)=0» é só o que se vai fazer.
  const unread=lines.map(line=>line.replace(/\p{L}\s*\(\s*x\s*\)\s*=\s*0(?![\d,.])/gu,"")).some(line=>/\d/.test(line)&&!/verific|serve|satisfaz|pertence|(?<!√\s?)2 est[áa] entre/iu.test(line)&&/\p{L}{3}/u.test(line.replace(/(?<!\p{L})(?:sen|sin|cos|tan|log|lim|logo|ent[ãa]o|portanto|porque|pois)(?!\p{L})/giu,""))&&!rows.some(row=>[row.answer,row.inView].some(text=>hasText(text)&&(text.includes(line)||line.includes(text)))));
  for(const [index,step] of steps.entries()){
    const {from,when,lacks}=views[step.id]?.gathers||{},row=rows[index];
    // «Conjunto solução {π/6, 5π/7}»: a conclusão está escrita, e não é esta.
    const wanted=elementsIn(String(step.expected));
    if(wanted&&lines.map(elementsIn).some(found=>found&&(found.length!==wanted.length||!wanted.every(value=>found.some(other=>near(value,other))))))continue;
    if(!from||unread||row.points===row.maxPoints||!(blank(step,row)||row.reason==="incomplete_step")||!from.every(id=>rows[at(id)].points>0))continue;
    const source=from.map(id=>rows[at(id)].inView||textOf(steps[at(id)],rows[at(id)])||"").filter(hasText),shown=[...new Set(source)].join("; ");
    if(!from.some(id=>worked(at(id),textOf(steps[at(id)],rows[at(id)])||"")))continue;
    if(when?when.test(everything):!lacks)rows[index]={...row,status:"correct",correct:true,points:step.points,reason:null,lacks:undefined,missingOnlyFinalPassage:undefined,answer:"",inView:shown};
    else if(lacks)rows[index]={...almost(step,row,lacks),answer:"",gathered:true};
  }
  return rows;
}
