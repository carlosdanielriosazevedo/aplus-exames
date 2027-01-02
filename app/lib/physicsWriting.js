// Escrita de contas de Física e Química num telemóvel: «0,2x6,02x10^23», «[B]2/[A]», «3.10^8»,
// «½mv²», «1,2e23». Passa tudo para uma só notação e lê os números com os algarismos que o aluno
// escreveu, para se saber até onde foi arredondado.
import {readersOf,valuesOf} from "./mathReadings.js";

// As operações por extenso, entre números: «12 a dividir por 4», «18 menos 6», «10 elevado a −3,4».
const SPELLED=[[/\s+(?:a\s+dividir\s+por|a\s+dividir|dividid[oa]\s+por|sobre)\s+/gu,"/"],[/\s+(?:multiplicad[oa]\s+por|vezes)\s+/gu,"×"],[/\s+menos\s+/gu,"-"],[/\s+mais\s+/gu,"+"]]
  .map(([words,sign])=>[new RegExp(`(?<=\\d|\\)|\\d\\s*\\p{L}{1,3})${words.source}(?=[-+]?[\\d(√])`,"gu"),sign]);
const spelled=text=>SPELLED.reduce((all,[words,sign])=>all.replace(words,sign),text).replace(/\s+elevad[oa]\s+a[o]?\s+(?=[-+(\d])\(?\s*([-+]?\d+(?:[.,]\d+)?)\)?/gu,"^($1)").replace(/\s+ao\s+quadrado/gu,"^2").replace(/\s+ao\s+cubo/gu,"^3")
  // «15% de 12»; «concentração de B ao quadrado a dividir pela concentração de A».
  .replace(/%\s+d[eoa]s?\s+(?=\d)/gu,"%×").replace(/concentra[cç][aã]o\s+d[eoa]s?\s+([A-Z][\p{L}\d₀-₉]*)/gu,"[$1]").replace(/\s+(?:a\s+dividir|dividid[oa]|sobre)\s+(?:pel[oa]|[oa])\s+(?=\[)/gu,"/");
const SUPERSCRIPT={"⁰":"0","¹":"1","²":"2","³":"3","⁴":"4","⁵":"5","⁶":"6","⁷":"7","⁸":"8","⁹":"9","⁻":"-","⁺":"+"};
export function scienceText(value){
  let text=spelled(String(value??"").replace(/[−–]/g,"-").replace(/\u00a0/g," ")).replace(/½/g,"(1/2)").replace(/¼/g,"(1/4)")
    .replace(/×|·|∙|⋅|\*/g,"×").replace(/÷/g,"/")
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]*[⁰¹²³⁴⁵⁶⁷⁸⁹][⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]*/gu,run=>`^(${[...run].map(char=>SUPERSCRIPT[char]).join("")})`)
    .replace(/(\d) (?=\d{3}(?:\D|$))/g,"$1")
    .replace(/(\d)[eE]([-+]?\d+)/g,"$1×10^($2)")
    .replace(/sqrt|raiz(?:\s+quadrada)?(?:\s+de)?/giu,"√")
    // «antilog(−3,4)» é 10^(−3,4); «metade de 6,02×10²³» é uma conta.
    .replace(/antilog(?:ar[ií]tmo)?(?:\s+de)?\s*\(?\s*([-+]?\s*\d+(?:[.,]\d+)?)\s*\)?/giu,"10^($1)")
    .replace(/(?:a\s+)?metade\s+d[eoa]s?\s+(?=[\d(])/giu,"0,5×").replace(/(?:o\s+)?dobro\s+d[eoa]s?\s+(?=[\d(])/giu,"2×").replace(/(?:o\s+)?triplo\s+d[eoa]s?\s+(?=[\d(])/giu,"3×")
    // «3.10^8» é notação científica, não 3,10 elevado a 8; «0.2 . 6.02» é um produto.
    .replace(/(\d)\s*\.\s*(?=10\s*\^)/g,"$1×").replace(/(\d)\s+\.\s+(?=\d)/g,"$1×");
  // Com vírgulas decimais, o ponto entre algarismos é o sinal de vezes: «0,8.2».
  if(/\d,\d/.test(text))text=text.replace(/(\d)\.(?=\d)/g,"$1×");
  return text
    .replace(/([\d)%\]])\s*[xX]\s*(?=[\d(√[])/gu,"$1×")
    .replace(/(\d)\s*[xX]\s*(?=\p{L})/gu,"$1×")
    .replace(/([\p{L}\d)\]₀-₉])\s+[xX]\s+(?=[\p{L}\d(√[])/gu,"$1×")
    // «n.NA» e «n . NA» são produtos; em «0,2 mol. N=…», o ponto acaba a frase.
    .replace(/([\p{L}\d)\]₀-₉%])(\s*)\.(\s*)(?!º)(?=[\p{L}(√[])/gu,(_,before,left,right,index,all)=>right&&!left&&/\d[^=×+<>;]*$|\p{L}{3,}$/u.test(all.slice(0,index+1))?`${before}. `:`${before}×`)
    // «2,04×10-3» e «[B]2», «(0,4)2»: o expoente sem a tecla de expoente.
    .replace(/×\s*10\s*(-\d+)(?![\d.,])/g,"×10^($1)")
    .replace(/([\])])\s*([23])(?![\d.,])/g,"$1^$2");
}

// «3,6×10^6» e «3,6×10^(6)»: o parêntese do expoente é dele; o de «(3,6×10^6)» não.
const EXPONENT=/\^\s*(?:\(\s*([-+]?\d+(?:[.,]\d+)?)\s*\)|([-+]?\d+(?:[.,]\d+)?))/.source;
const POWER=new RegExp(`(\\d+(?:[.,]\\d+)?)\\s*×\\s*10\\s*${EXPONENT}`,"g");
const toNumber=text=>Number(text.replace(",","."));
// Valor do último algarismo escrito: 0,01 em «5,40», 10²¹ em «1,20×10²³». Os zeros no fim de um número
// inteiro podem não ser significativos («340»), mas contam-se sempre pelo menos dois algarismos.
function placeOf(text){
  const decimals=text.split(/[.,]/)[1];
  if(decimals!==undefined)return 10**-decimals.length;
  const digits=text.replace(/^0+/,""),zeros=digits.match(/0*$/)[0].length;
  return 10**Math.max(0,Math.min(zeros,digits.length-2));
}
// Um número escrito pode ser este valor, bem arredondado ou só cortado?
export function roundsTo(figure,value){
  const typed=Math.abs(figure.value),real=Math.abs(value);
  return Math.abs(typed-real)<=figure.place*0.5*(1+1e-9)||(typed>0&&typed<=real&&real<typed+figure.place*(1-1e-9));
}
export const same=(a,b)=>a===b||Math.abs(a-b)<=1e-9*Math.max(Math.abs(a),Math.abs(b));

// Os números de uma conta, com a notação científica junta: «4,18×10^(3)» é um só. `span`: onde está no texto.
export function figuresIn(text){
  const found=[];
  for(const match of text.matchAll(new RegExp(`(?:(\\d+(?:[.,]\\d+)?)\\s*×\\s*)?10\\s*${EXPONENT}|(\\d+(?:[.,]\\d+)?)`,"g"))){
    const [shown,mantissa,inside,bare,plain]=match,exponent=inside??bare,from=match.index,span=[from,from+shown.length];
    if(plain!==undefined)found.push({value:toNumber(plain),place:placeOf(plain),text:plain,span});
    else if(mantissa!==undefined)found.push({value:toNumber(mantissa)*10**toNumber(exponent),place:placeOf(mantissa)*10**toNumber(exponent),text:shown,span});
    else{
      const digits=exponent.replace(/^[-+]/,""),start=from+shown.lastIndexOf(digits);
      found.push({value:Math.abs(toNumber(exponent)),place:placeOf(digits),text:digits,span:[start,start+digits.length]},{value:10**toNumber(exponent),place:0,text:shown,power:true});
    }
  }
  return found;
}
// A mesma conta com outros números: recebe um valor para cada um dos `figures` e devolve os que ela pode dar.
const SLOTS="აბგდევზთიკლმნოპჟრსტუფქღყშჩცძწჭხჯჰ";
export function recalculator(text,figures){
  const spans=figures.map((figure,index)=>({index,span:figure.span})).filter(({span})=>span);
  if(spans.length>SLOTS.length)return null;
  let source="",last=0;
  for(const [slot,{span:[from,to]}] of spans.entries()){source+=`${text.slice(last,from)}${SLOTS[slot]}${/^\s*\(/.test(text.slice(to))?"×":""}`;last=to}
  const readers=readersOf(source+text.slice(last),{letters:[...SLOTS.slice(0,spans.length)]});
  return values=>{const env=Object.fromEntries(spans.map(({index},slot)=>[SLOTS[slot],[values[index],0]]));return readers.map(reader=>reader(env)).filter(value=>value&&Math.abs(value[1])<1e-9).map(([re])=>re)};
}
const joined=text=>text.replace(POWER,"1").replace(new RegExp(EXPONENT,"g"),"^2");
export const operationsIn=text=>(joined(text).replace(/^\s*[-+]/,"").match(/[-+×/:^√]|\)\s*\(/g)||[]).length;
// Numa linha escrita no telemóvel esquecem-se os parênteses: «5−1/2» por (5−1)/2, «a/b×c» por a/(b×c). Só
// serve quando o aluno chega ao valor desta leitura.
export const asFraction=text=>/[()]/.test(text.replace(new RegExp(EXPONENT,"g"),""))||text.split("/").length!==2?null:text.replace(/^(.*)\/(.*)$/su,"($1)/($2)");
// «(−3,40)» é um número, não um par de coordenadas.
export const pointed=text=>text.replace(/(\d),(?=\d)/g,"$1.");
// Cada número em notação científica vai entre parênteses: «2×10³/5×10²» divide por 5×10².
export const grouped=text=>pointed(text).replace(POWER,(_,mantissa,inside,bare)=>`(${mantissa}×10^(${inside??bare}))`);
// Todos os valores que a conta pode ter: «√2×36/2» pode ser √(2×36/2).
export const valuesIn=text=>valuesOf(grouped(text)).filter(([re,im])=>Number.isFinite(re)&&Math.abs(im)<1e-12*Math.max(1,Math.abs(re))).map(([re])=>re);

// O expoente pode vir sem «^» («5,8×105» é 5,8×10⁵); «0,2×100» é uma conta.
const RESULT=new RegExp(`^\\s*([-+]?)\\s*(\\d+(?:[.,]\\d+)?)(?:\\s*×\\s*10(?:\\s*${EXPONENT}|\\s*([-+]?[1-9]\\d?)(?!\\d)))?\\s*(.*)$`,"su");
// Um resultado: número e, se lá estiver, a unidade («v = 6,0 m/s»). Também aceita uma conta («1/5»).
export function readResult(value){
  const text=scienceText(value).split(/=|≈|≃/).at(-1).replace(/(\d)\s*[eE]\s*([-+]?\d+)\s*$/u,"$1×10^($2)").trim();
  const match=text.match(RESULT);
  if(match&&!/^\s*[-+×/:^(√\d]/.test(match[6])){
    const [,sign,digits,inside,bare,loose,unit]=match,power=10**toNumber(inside??bare??loose??"0");
    return {value:(sign==="-"?-1:1)*toNumber(digits)*power,place:placeOf(digits)*power,unit:unit.trim(),text};
  }
  const [computed]=valuesIn(text);
  return computed===undefined?null:{value:computed,place:Math.abs(computed)*1e-3,unit:"",text};
}
