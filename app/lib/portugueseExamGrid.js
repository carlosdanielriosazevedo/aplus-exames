// A grelha com que o aluno corrige uma resposta aberta de Português, como na prova 639. Regras, fontes e
// limites em docs/PORTUGUESE_639_GRADING.md.
//
// A app não dá nota a estas respostas (decisões de 2026-12-06 e 2026-12-14). Estas funções dizem a que
// nível do exame corresponde o que o aluno escolheu e o que falta para o seguinte; os pontos só servem
// para mostrar a tabela do exame: não se somam, não se guardam e não contam para nada.
import {LANGUAGE_ERRORS,LANGUAGE_SCALES,LENGTH_RULES,PORTUGUESE_EXAM_GRIDS,TYPE_B_ALONE,TYPE_B_WEIGHT,WRITING_GENRES} from "../data/portugueseExamCriteria.js";

export const TOPIC_LEVELS=Object.freeze([
  {id:"met",label:"Explicado"},
  {id:"partial",label:"Com falhas"},
  {id:"not-yet",label:"Não está"}
]);
export const LINKING_LEVELS=Object.freeze([
  {id:"met",label:"Sim, lê-se bem"},
  {id:"not-yet",label:"Não, há falhas"}
]);

// Itens sem tópicos próprios: não há nenhum no banco (tests/unit/portugueseExamGrid.test.mjs), mas a
// grelha nunca pode ficar vazia.
const GENERIC_TOPICS=["Explica o primeiro aspeto pedido no enunciado.","Explica o segundo aspeto pedido no enunciado."];
// «Fundamenta a resposta em dois elementos do texto»: sem esse apoio, o tópico tem falhas.
const NEEDS_EVIDENCE=/\b(?:Fundamenta|Apoia|Relaciona)\b[^.]*\b(?:dois|duas)\b/u;

export function portugueseExamKind(item){
  if(item?.responseType==="extended-writing")return "texto";
  if(item?.responseType!=="restricted-response")return null;
  return (item.wordLimit?.min??0)>=80?"exposicao":"resposta";
}

// O género do texto do Grupo III, que o item diz em «textGenre».
export function portugueseWritingGenre(item){
  return portugueseExamKind(item)==="texto"?WRITING_GENRES.find(genre=>genre.id===item.textGenre)||WRITING_GENRES[0]:null;
}

const grids=new WeakMap();
export function portugueseExamGrid(item){
  const kind=portugueseExamKind(item);
  if(!kind)return null;
  if(!grids.has(item))grids.set(item,build(item,kind));
  return grids.get(item);
}

function build(item,kind){
  const {maxPoints,parameters}=PORTUGUESE_EXAM_GRIDS[kind],topics=item.answerTopics?.length===2?item.answerTopics:GENERIC_TOPICS;
  return {kind,maxPoints,needsEvidence:NEEDS_EVIDENCE.test(item.prompt||""),parameters:parameters.map(parameter=>{
    const genre=parameter.genres?.[portugueseWritingGenre(item)?.id],{genres,...rest}={...parameter,...genre};
    const checks=rest.kind==="topics"?[
      ...topics.map((label,index)=>({id:`topico-${index+1}`,kind:"topic",title:`Tópico ${index+1}`,label,focus:"Explicar bem cada aspeto pedido"})),
      ...(rest.linking?[{id:"ligacao",kind:"linking",title:"Ligação das ideias",label:"As ideias estão ligadas e seguem uma ordem?",focus:"Ligar as ideias e dar-lhes uma ordem"}]:[])
    ]:[{id:rest.id,kind:rest.kind==="errors"?"errors":"level",title:rest.label,label:rest.label,focus:rest.focus}];
    return {...rest,checks:checks.map(check=>({...check,parameterId:rest.id}))};
  })};
}

export function portugueseExamChecks(item){return portugueseExamGrid(item)?.parameters.flatMap(parameter=>parameter.checks)||[]}

// ---------- o que o aluno escolhe ----------
const whole=value=>Number.isInteger(value)&&value>=0;
const parameterOf=(item,check)=>portugueseExamGrid(item).parameters.find(parameter=>parameter.id===check.parameterId);
const statusFor=(points,max)=>points>=max?"met":points>0?"partial":"not-yet";

// Peso dos erros e pontos que restam na correção linguística.
export function languageOutcome(points,{a,b}){
  const weight=a+TYPE_B_WEIGHT*b;
  return {weight,points:a>0&&b>=(TYPE_B_ALONE[points]??Infinity)?0:LANGUAGE_SCALES[points].find(([limit])=>weight<=limit)?.[1]??0};
}
// Números que o aluno pode escolher: até ao primeiro que já vale zero («4 ou mais»).
export function errorChoices(points,type){
  const last=LANGUAGE_SCALES[points].at(-1)[0];
  return Array.from({length:Math.floor(last/(type==="b"?TYPE_B_WEIGHT:1))+2},(_,count)=>count);
}

// A entrada que se guarda quando o aluno escolhe: um estado (o mesmo das sessões antigas) e, nos níveis
// e nos erros, o que ele escolheu.
export function gridEntry(item,check,choice){
  const parameter=parameterOf(item,check);
  if(check.kind==="level"){
    const points=parameter.levels[parameter.levels.length-choice.level]?.points??0;
    return {status:statusFor(points,parameter.points),value:{level:choice.level}};
  }
  if(check.kind==="errors")return {status:statusFor(languageOutcome(parameter.points,choice).points,parameter.points),value:{a:choice.a,b:choice.b}};
  return {status:choice.status};
}

// Uma escolha guardada por uma versão anterior da grelha não serve: o critério fica por avaliar.
function validEntry(item,check,entry){
  if(!entry||entry.source==="automatic")return null;
  const {status,value}=entry;
  if(check.kind==="topic")return TOPIC_LEVELS.some(level=>level.id===status)?entry:null;
  if(check.kind==="linking")return LINKING_LEVELS.some(level=>level.id===status)?entry:null;
  if(check.kind==="level")return whole(value?.level)&&value.level<=parameterOf(item,check).levels.length?entry:null;
  return whole(value?.a)&&whole(value?.b)?entry:null;
}
export function currentGridAssessment(item,assessment){
  return Object.fromEntries(portugueseExamChecks(item).map(check=>[check.id,validEntry(item,check,assessment?.[check.id])]).filter(([,entry])=>entry));
}

// ---------- o que isso vale no exame ----------
function topicPoints({linking},statuses,linked){
  const full=statuses.filter(status=>status==="met").length,part=statuses.filter(status=>status==="partial").length;
  if(!linking)return full===2?8:full===1&&part===1?6:full===1||part===2?4:part===1?2:0;
  const points=full===2?10:full===1&&part===1?8:full===1||part===2?6:part===1?2:0;
  return points>2&&!linked?points-2:points;
}

function parameterOutcome(parameter,assessment){
  const entries=parameter.checks.map(check=>assessment[check.id]);
  if(entries.some(entry=>!entry))return {id:parameter.id,label:parameter.label,done:false,status:null};
  const next=[];
  let points,weight=null;
  if(parameter.kind==="topics"){
    const topics=parameter.checks.filter(check=>check.kind==="topic").map(check=>assessment[check.id].status),linked=assessment.ligacao?.status!=="not-yet";
    points=topicPoints(parameter,topics,linked);
    topics.forEach((status,index)=>{if(status!=="met")next.push(status==="partial"?`Explica melhor o tópico ${index+1}.`:`Acrescenta o tópico ${index+1}.`)});
    if(!linked)next.push("Liga as ideias com conectores e dá-lhes uma ordem.");
  }else if(parameter.kind==="levels"){
    const {level}=assessment[parameter.id].value,index=parameter.levels.length-level;
    points=parameter.levels[index]?.points??0;
    // O que falta diz-se com o nível mais alto: os do meio só descrevem falhas («tem uma ou outra falha»).
    const [top]=parameter.levels;
    if(index>0)next.push(`Para o nível ${parameter.levels.length}: ${top.text.charAt(0).toLowerCase()}${top.text.slice(1)}`);
  }else{
    const {a,b}=assessment[parameter.id].value;
    ({points,weight}=languageOutcome(parameter.points,{a,b}));
    if(points<parameter.points){
      if(a)next.push("Antes de entregares, relê o texto só para a pontuação, os acentos e as maiúsculas.");
      if(b)next.push("Lê cada frase por si: está completa e as palavras querem dizer o que pensas?");
    }
  }
  const levels=parameter.levels?.length||0,row=parameter.levels?.findIndex(level=>level.points===points)??-1;
  return {id:parameter.id,label:parameter.label,done:true,status:statusFor(points,parameter.points),points,weight,level:levels?(row<0?0:levels-row):null,levels,next};
}

export function gridOutcome(item,stored){
  const grid=portugueseExamGrid(item),assessment=currentGridAssessment(item,stored),checks=portugueseExamChecks(item);
  const parameters=grid.parameters.map(parameter=>parameterOutcome(parameter,assessment)),byId=Object.fromEntries(parameters.map(row=>[row.id,row]));
  // Sem conteúdo, a correção linguística também vale zero; fora do género ou do tema, vale zero o texto todo.
  const zero=grid.kind==="resposta"&&byId["conteudo-discurso"].points===0?"Sem nenhum dos tópicos, no exame a resposta vale zero, mesmo bem escrita."
    :grid.kind==="texto"&&[byId["genero-formato"],byId["tema-pertinencia"]].some(row=>row.points===0)?"Fora do género ou do tema, no exame o texto vale zero, mesmo bem escrito.":null;
  return {assessment,parameters,zero,total:checks.length,assessed:checks.filter(check=>assessment[check.id]).length,complete:checks.every(check=>assessment[check.id])};
}

// Estado de cada parâmetro, para a memória de escrita: «Ligação das ideias» ou «Tópico 2» não dizem nada
// de uma resposta para outra.
export function parameterStatuses(item,stored){
  return Object.fromEntries(gridOutcome(item,stored).parameters.filter(row=>row.done).map(row=>[row.id,{status:row.status}]));
}

// ---------- extensão ----------
export function examLengthRule(item,words){
  if(portugueseExamKind(item)!=="texto")return {applies:false,off:0,deduction:0,zero:false};
  const {min=0,max=Infinity}=item.wordLimit||{},off=words<min?min-words:words>max?words-max:0,zero=words<LENGTH_RULES.zeroBelow;
  return {applies:true,off,zero,deduction:zero?0:Math.min(LENGTH_RULES.maxDeduction,off*LENGTH_RULES.pointsPerWord)};
}

export {LANGUAGE_ERRORS,LANGUAGE_SCALES,LENGTH_RULES,TYPE_B_ALONE,TYPE_B_WEIGHT,WRITING_GENRES};
