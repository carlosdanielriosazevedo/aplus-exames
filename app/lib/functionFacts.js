// As funções que o enunciado e o aluno definem («f(x)=x³−2x», «u=x²+1», «uₙ=3+2(n−1)»), para conferir o que
// ele diz delas mais à frente: «f(3)=−4», «u′=3x», «F(1)−F(0)=1/3». Só se conclui o que se prova: duas
// funções são diferentes quando há um ponto em que não coincidem.
import {lettersIn,readerOf,unknownsIn} from "./mathReadings.js";
import {remembered} from "./remembered.js";
import {sidesOf,splitStatements} from "./mathWriting.js";

const POINTS=[0.7,1.3,2.1,3.4,5.2,-0.6],STEP=1e-5,VARIABLES="xtnyzqrsw";
// Os valores possíveis da expressão num ponto (uma escrita ambígua tem mais do que um).
export function asFunction(text,letter){
  const read=readerOf(text,{letters:[letter,"e"],combinations:true});
  return x=>read({[letter]:[x,0]}).filter(([,imaginary])=>Math.abs(imaginary)<1e-9).map(([value])=>value);
}
export const derivativeOf=f=>x=>{
  const [after,before]=[f(x+STEP),f(x-STEP)];
  return after.length===before.length?after.map((value,index)=>(value-before[index])/(2*STEP)):[];
};
// true quando se prova que são diferentes; null quando não se conseguem comparar.
export function differ(f,g,margin=1e-9){
  let compared=0;
  for(const x of POINTS){
    const [a,b]=[f(x),g(x)];
    if(!a.length||!b.length)continue;
    compared++;
    if(!a.some(p=>b.some(q=>Math.abs(p-q)<=margin*Math.max(1,Math.abs(p),Math.abs(q)))))return true;
  }
  return compared>2?false:null;
}
const primesIn=text=>text.replace(/[’‘´`′]/gu,"'");
// «f′(x)» dá {name:"f", primes:"'", letter:"x"}; «uₙ» e «u_n» são funções de n; «u» só diz o nome.
export function headOf(side){
  const found=primesIn(String(side)).trim().match(/^(?:(?:\p{L}{3}[^=()]*|[rst]):\s*)?(\p{L})('*)\s*(?:\(\s*(\p{Ll})\s*\)|_?\{?(n)\}?|(ₙ))?$/u);
  return found?{name:found[1],primes:found[2],letter:found[3]||(found[4]||found[5]?"n":null)}:null;
}
const readable=(text,letter)=>unknownsIn(text).every(other=>other===letter)&&lettersIn(text).includes(letter)&&asFunction(text,letter)(1.3).length>0;
// Os membros que dizem quanto vale a função: «f(x)=x²−4x+1=(x−2)²−3» tem dois.
export function definitionIn(statement){
  const [first,...members]=sidesOf(statement),head=headOf(first);
  if(!head||!members.length)return null;
  const letter=head.letter||unknownsIn(members[0]).find(other=>VARIABLES.includes(other)&&other!==head.name);
  const read=letter?members.filter(member=>readable(member,letter)):[];
  return read.length?{...head,letter,members:read}:null;
}
// As funções do enunciado. Uma definida por ramos, ou duas vezes, não se usa.
export const givenFunctions=remembered(text=>{
  const source=primesIn(text),found={};
  for(const match of source.matchAll(/(?<![\p{L}\d])(\p{L}'*)\s*\(\s*(\p{Ll})\s*\)\s*=\s*/gu)){
    const [,name,letter]=match,body=source.slice(match.index+match[0].length).split(/[;{]|[.,](?=\s|$)|\s(?:e|é|com|em|para|no|na|nos|nas|onde|definida|se|quando|desde|sendo|calcula|determina|indica)(?=\s)/iu)[0].trim();
    // «… na forma f(x)=(x−p)²+q», «começa por f(x)=»: diz como se escreve, e não que função é.
    if(!body||unknownsIn(body).some(other=>other!==letter))continue;
    found[name]=found[name]||!readable(body,letter)?null:{letter,f:asFunction(body,letter),text:body};
  }
  return Object.fromEntries(Object.entries(found).filter(([,value])=>value));
},200);

// Com ponto: «(0+0,8)» podia ser um par.
const shownValue=value=>`(0${value<0?"-":"+"}${Math.abs(value).toFixed(13).replace(/\.?0+$/u,"")})`;
// Tudo o que se sabe das funções, com o que o aluno escreveu até agora.
export function functionFacts(statement){
  const given=givenFunctions(statement),own={},sequences=new Set();
  const known=name=>own[name]?.length?own[name]:given[name]?[given[name].f]:name.endsWith("'")?known(name.slice(0,-1)).map(derivativeOf):[];
  return {
    given:name=>given[name]||null,
    // A derivada da função com este nome, se a função estiver definida («f», no enunciado; «u», pelo aluno).
    source:name=>name.endsWith("'")?known(name.slice(0,-1)).map(derivativeOf):[],
    note:(name,f,letter)=>{(own[name]||=[]).push(f);if(letter==="n")sequences.add(name)},
    // Troca «f(3)» e «F(1)» pelo valor, quando só há um.
    withValues:text=>primesIn(String(text)).replace(/(?<![\p{L}\d])(\p{L}'*)\s*\(\s*([-−]?\d+(?:[.,]\d+)?)\s*\)/gu,(call,name,number)=>{
      const x=Number(number.replace("−","-").replace(",",".")),values=known(name).flatMap(f=>f(x)).filter((value,index,all)=>all.findIndex(other=>Math.abs(other-value)<1e-7)===index);
      // «(0,5)» podia ser um ponto; «(0+0,5)» não.
      return values.length===1&&Number.isFinite(values[0])?shownValue(values[0]):call;
    // «u₁₀», depois de «uₙ=3+2(n−1)».
    }).replace(/(?<![\p{L}\d])(\p{Ll})_?\{?([₀-₉]+|\d+)\}?(?![\p{L}\d(]|[.,]\d)/gu,(call,name,order)=>{
      const values=sequences.has(name)&&own[name].length===1?own[name][0](Number(order.normalize("NFKC"))):[];
      return values.length===1&&Number.isFinite(values[0])?shownValue(values[0]):call;
    })
  };
}
