// Um número como se escreve numa resolução: 0,200; 41 800; 1,20×10²³.
const SUPERSCRIPTS="⁰¹²³⁴⁵⁶⁷⁸⁹";
const superscript=value=>String(value).replace(/\d/g,digit=>SUPERSCRIPTS[digit]).replace("-","⁻");
// «6×10^(23)» e «x^2», como foram escritos, mas com o expoente em cima.
export const withSuperscripts=text=>String(text).replace(/\^\s*(?:\(\s*([-+]?\d+)\s*\)|([-+]?\d+)(?![.,]\d))/g,(_,inside,bare)=>superscript(inside??bare));
export function scientificNumber(value,significant=3){
  if(!Number.isFinite(value))return "";
  if(value===0)return "0";
  const exponent=Math.floor(Math.log10(Math.abs(Number(value.toPrecision(significant)))));
  const comma=text=>text.replace(".",",").replace("-","−");
  if(exponent>=6||exponent<-3){
    const mantissa=(value/10**exponent).toFixed(significant-1);
    return `${comma(mantissa)}×10${superscript(exponent)}`;
  }
  const exact=Number(value.toPrecision(Math.max(significant,exponent+1)));
  const text=comma(Number.isInteger(exact)&&Math.abs(exact)>=10**(significant-1)?String(exact):exact.toFixed(Math.max(0,significant-1-exponent)));
  return text.replace(/\d(?=(?:\d{3})+$)/,match=>text.includes(",")?match:`${match}\u00a0`);
}
