// Unidades escritas pelo aluno: «m/s», «m s⁻¹», «N/kg», «mol/L», «kW h». Duas unidades são da mesma
// grandeza quando têm as mesmas dimensões; `factor` diz quanto vale uma na outra.
// [fator para SI, massa, comprimento, tempo, quantidade de matéria, temperatura]
const UNITS={
  kg:[1,1],g:[1e-3,1],mg:[1e-6,1],t:[1e3,1],
  km:[1e3,0,1],m:[1,0,1],dm:[0.1,0,1],cm:[1e-2,0,1],mm:[1e-3,0,1],"µm":[1e-6,0,1],"μm":[1e-6,0,1],nm:[1e-9,0,1],pm:[1e-12,0,1],
  l:[1e-3,0,3],L:[1e-3,0,3],dl:[1e-4,0,3],dL:[1e-4,0,3],cl:[1e-5,0,3],cL:[1e-5,0,3],ml:[1e-6,0,3],mL:[1e-6,0,3],
  s:[1,0,0,1],ms:[1e-3,0,0,1],min:[60,0,0,1],h:[3600,0,0,1],Hz:[1,0,0,-1],kHz:[1e3,0,0,-1],MHz:[1e6,0,0,-1],
  N:[1,1,1,-2],kN:[1e3,1,1,-2],Wh:[3600,1,2,-2],kWh:[3.6e6,1,2,-2],J:[1,1,2,-2],kJ:[1e3,1,2,-2],MJ:[1e6,1,2,-2],W:[1,1,2,-3],kW:[1e3,1,2,-3],MW:[1e6,1,2,-3],Pa:[1,1,-1,-2],
  mol:[1,0,0,0,1],mmol:[1e-3,0,0,0,1],M:[1e3,0,-3,0,1],
  K:[1,0,0,0,0,1],"°C":[1,0,0,0,0,1],"ºC":[1,0,0,0,0,1],"ºc":[1,0,0,0,0,1],"%":[0.01]
};
const COUNTS=/^(?:de\s+)?(?:[áa]t(?:omos?)?\.?|mol[ée]c(?:ulas?)?\.?|i[õo]es|part[íi]culas?|unidades?)(?:\s+(?:de\s+)?[\p{L}\d₀-₉()]+)?$/iu;
const SUPERSCRIPT={"⁰":"0","¹":"1","²":"2","³":"3","⁴":"4","⁵":"5","⁶":"6","⁷":"7","⁸":"8","⁹":"9","⁻":"-","⁺":"+"};
const names=Object.keys(UNITS).sort((a,b)=>b.length-a.length);
const ATOM=new RegExp(`^(${names.join("|")})(?:\\^?\\(?([-+]?\\d)\\)?)?(?![\\p{L}])`,"u");

// {factor, dimensions} ou null. «átomos» e «moléculas» identificam o que se conta: {count:true}.
export function readUnit(value){
  let text=String(value??"").trim().replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+/gu,run=>[...run].map(char=>SUPERSCRIPT[char]).join("")).replace(/[−–]/g,"-").replace(/[.]$/,"");
  if(!text)return null;
  if(COUNTS.test(text))return {count:true,factor:1,dimensions:"0"};
  const total=[0,0,0,0,0];let factor=1,inverse=false,read=0;
  while(text){
    text=text.replace(/^[\s·.*×]+/,"");
    if(!text)break;
    if(text[0]==="/"){if(inverse)return null;inverse=true;text=text.slice(1);continue}
    if(text[0]==="("&&inverse&&text.endsWith(")")){text=text.slice(1,-1);continue}
    const match=text.match(ATOM);
    if(!match)return null;
    const [size,...dimensions]=UNITS[match[1]],power=(match[2]===undefined?1:Number(match[2]))*(inverse?-1:1);
    factor*=size**power;
    dimensions.forEach((dimension,index)=>{total[index]+=dimension*power});
    text=text.slice(match[0].length);read++;
  }
  return read?{factor,dimensions:total.map(number=>number||0).join(","),count:false}:null;
}
// Quanto vale a unidade escrita na unidade pedida: {status:"ok", factor}, {status:"missing"} ou
// {status:"wrong"} (de outra grandeza, ou que não se lê).
export function compareUnit(typed,wanted){
  const text=String(typed??"").trim(),asked=readUnit(wanted);
  if(!text)return {status:"missing",factor:1};
  if(!asked)return {status:"ok",factor:1};
  // «ms⁻¹» sem espaço é «m s⁻¹», não milissegundos; «Kg», «kwh» e «n» são a mesma unidade com uma
  // maiúscula ou uma minúscula do teclado. Só contam se a grandeza for a pedida.
  const lower=text.toLowerCase();
  for(const reading of [text,text.replace(/^ms(?=[-⁻^(])/u,"m s"),lower,lower.replace(/^k[wj]h?/u,unit=>`k${unit[1].toUpperCase()}${unit.slice(2)}`),lower.replace(/^[jnwk](?![\p{L}])/u,unit=>unit.toUpperCase()),lower.replace(/^kw(?=[\s.·]*h)/u,"kW")]){
    const mine=readUnit(reading);
    if(!mine)continue;
    if(asked.count||mine.count){if(asked.count&&mine.count)return {status:"ok",factor:1};continue}
    if(mine.dimensions===asked.dimensions)return {status:"ok",factor:mine.factor/asked.factor};
  }
  return {status:"wrong",factor:1};
}
// As unidades que aparecem a seguir aos números numa conta («5,40 g / 27,0 g mol⁻¹»).
const UNIT=`(?:${names.join("|")}|[áa]tomos?|mol[ée]culas?)(?:\\^?\\(?[-−⁻]?[\\d⁰¹²³⁴⁵⁶⁷⁸⁹]+\\)?)?(?![\\p{L}])`;
const SEQUENCE=new RegExp(`((?:\\d|\\)|[⁰¹²³⁴⁵⁶⁷⁸⁹]))\\s*(?:${UNIT})(?:\\s*[/·.]?\\s*(?:${UNIT}))*`,"gu");
// «250 ondas por segundo × 1,36 m cada»: as palavras a seguir a um número dizem o que ele conta.
const WORDS=/(\d\)?)\s+\p{L}{3,}(?:\s+(?:\p{L}{3,}|d[eoa]s?|por))*(?=\s*(?:[-+×/=)]|$))/gu;
export const withoutUnits=text=>String(text).replace(SEQUENCE,"$1 ").replace(WORDS,"$1 ");
