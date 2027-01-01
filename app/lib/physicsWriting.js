// Escrita de contas de Física e Química num telemóvel: «0,2x6,02x10^23», «[B]2/[A]», «3.10^8»,
// «½mv²», «1,2e23». Passa tudo para uma só notação e lê os números com os algarismos que o aluno
// escreveu, para se saber até onde foi arredondado.
import {valuesOf} from "./mathReadings.js";

const SUPERSCRIPT={"⁰":"0","¹":"1","²":"2","³":"3","⁴":"4","⁵":"5","⁶":"6","⁷":"7","⁸":"8","⁹":"9","⁻":"-","⁺":"+"};
export function scienceText(value){
  let text=String(value??"").replace(/[−–]/g,"-").replace(/\u00a0/g," ").replace(/½/g,"(1/2)").replace(/¼/g,"(1/4)")
    .replace(/×|·|∙|⋅|\*/g,"×").replace(/÷/g,"/")
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]*[⁰¹²³⁴⁵⁶⁷⁸⁹][⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]*/gu,run=>`^(${[...run].map(char=>SUPERSCRIPT[char]).join("")})`)
    .replace(/(\d) (?=\d{3}(?:\D|$))/g,"$1")
    .replace(/(\d)[eE]([-+]?\d+)/g,"$1×10^($2)")
    .replace(/sqrt|raiz(?:\s+quadrada)?(?:\s+de)?/giu,"√")
    // «3.10^8» é notação científica, não 3,10 elevado a 8.
    .replace(/(\d)\s*\.\s*(?=10\s*\^)/g,"$1×");
  // Com vírgulas decimais, o ponto entre algarismos é o sinal de vezes: «0,8.2».
  if(/\d,\d/.test(text))text=text.replace(/(\d)\.(?=\d)/g,"$1×");
  return text
    .replace(/([\d)%\]])\s*[xX]\s*(?=[\d(√[])/gu,"$1×")
    .replace(/(\d)\s*[xX]\s*(?=\p{L})/gu,"$1×")
    .replace(/([\p{L}\d)\]₀-₉])\s+[xX]\s+(?=[\p{L}\d(√[])/gu,"$1×")
    .replace(/([\p{L}\d)\]₀-₉])\s*\.\s*(?=[\p{L}(√[])/gu,"$1×")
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

// Os números de uma conta, com a notação científica junta: «4,18×10^(3)» é um só.
export function figuresIn(text){
  const found=[];
  for(const [shown,mantissa,inside,bare,plain] of text.matchAll(new RegExp(`(?:(\\d+(?:[.,]\\d+)?)\\s*×\\s*)?10\\s*${EXPONENT}|(\\d+(?:[.,]\\d+)?)`,"g"))){
    const exponent=inside??bare;
    if(plain!==undefined)found.push({value:toNumber(plain),place:placeOf(plain),text:plain});
    else if(mantissa!==undefined)found.push({value:toNumber(mantissa)*10**toNumber(exponent),place:placeOf(mantissa)*10**toNumber(exponent),text:shown});
    else found.push({value:Math.abs(toNumber(exponent)),place:placeOf(exponent.replace(/^[-+]/,"")),text:exponent.replace(/^[-+]/,"")},{value:10**toNumber(exponent),place:0,text:shown,power:true});
  }
  return found;
}
const joined=text=>text.replace(POWER,"1").replace(new RegExp(EXPONENT,"g"),"^2");
export const operationsIn=text=>(joined(text).replace(/^\s*[-+]/,"").match(/[-+×/:^√]/g)||[]).length;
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
