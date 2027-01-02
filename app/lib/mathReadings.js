// Valor numérico das contas que o aluno escreve.
//
// Serve para PROVAR que duas escritas são diferentes: basta um valor em que não coincidem. Uma
// escrita ambígua («√9/4», «1/2x», «e^2x», «cos(60)») tem mais do que uma leitura; só há diferença
// quando nenhuma delas coincide. Para dar pontos usa-se `strict`, que é só a leitura normal, e só
// entre números: com letras, coincidir em alguns valores não prova que duas expressões são iguais.
// Lê números, frações, potências, raízes, módulos, fatoriais, combinações, logaritmos, funções
// trigonométricas, π e as letras indicadas («e» e «i» são as constantes). Tudo o resto: null.

import {remembered} from "./remembered.js";

const SUPERSCRIPT={"⁰":"0","¹":"1","²":"2","³":"3","⁴":"4","⁵":"5","⁶":"6","⁷":"7","⁸":"8","⁹":"9","⁻":"-","⁺":"+","ˣ":"x","ⁿ":"n","⁽":"(","⁾":")"};
const SUBSCRIPTS="₀₁₂₃₄₅₆₇₈₉";
const FUNCTIONS=["sqrt","raiz","sen","sin","cos","tan","tg","ln","log","exp"];
const TRIG={sen:Math.sin,sin:Math.sin,cos:Math.cos,tan:Math.tan,tg:Math.tan};

const plain=value=>String(value??"").toLowerCase().replace(/\s+/g,"").replace(/[−–]/g,"-").replace(/[×·∙⋅]/g,"*").replace(/[:÷]/g,"/").replace(/pi/g,"π").replace(/º/g,"°");
const spelled=text=>text.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺ˣⁿ⁽⁾]+/gu,run=>`^(${[...run].map(char=>SUPERSCRIPT[char]).join("")})`);
// Letras que representam grandezas, sem os nomes das funções, o «C» de «20C3» nem π.
const lettersOf=remembered(value=>[...new Set(spelled(plain(value)).replace(/([\d)])c(?=[\d₀-₉])/g,"$1 ").replace(new RegExp(FUNCTIONS.join("|"),"g")," ").match(/\p{L}/gu)||[])].filter(letter=>letter!=="π"));
export const lettersIn=value=>[...lettersOf(value)];

function tokensOf(source,letters,combinations){
  let text=plain(source).replace(/(^|[-+*/=(])([⁰¹²³⁴⁵⁶⁷⁸⁹]+)c([₀-₉]+)/gu,(match,before,n,k)=>`${before}${[...n].map(char=>SUPERSCRIPT[char]).join("")}c${[...k].map(char=>SUBSCRIPTS.indexOf(char)).join("")}`);
  text=spelled(text);
  // «(1,2)» pode ser um par de coordenadas; «F(2)» ou «f(x)» é o valor de uma função, não uma
  // multiplicação.
  if(!text||text.length>160||/(?<!c)\([-+]?\d+,[-+]?\d+\)/.test(text)||[...letters].some(letter=>new RegExp(`(?<!\\p{L})${letter}\\((?:-?\\d+(?:[.,]\\d+)?|\\p{L})\\)`,"u").test(text)))return null;
  const tokens=[];
  while(text){
    let match;
    if(combinations&&(match=text.match(/^c\((\d+)[,;.](\d+)\)/)))tokens.push({choose:[+match[1],+match[2]]});
    else if((match=text.match(/^(\d+)c(\d+)/)))tokens.push({choose:[+match[1],+match[2]]});
    else if((match=text.match(/^(?:\d+(?:[.,]\d+)?|[.,]\d+)/)))tokens.push({number:Number(match[0].replace(",","."))});
    else if((match=text.match(/^log(?:_\{?(\d+)\}?|([₀-₉]+)|(\d+)(?=\())/)))tokens.push({name:"log",base:Number(match[1]||match[3]||[...match[2]].map(char=>SUBSCRIPTS.indexOf(char)).join(""))});
    else if((match=text.match(new RegExp(`^(?:${FUNCTIONS.join("|")}|√)`))))tokens.push({name:["√","raiz"].includes(match[0])?"sqrt":match[0]});
    else if((match=text.match(/^[πei]/))&&(match[0]==="π"||letters.has(match[0])||(match[0]==="e"&&text[1]==="^")))tokens.push({letter:match[0]});
    else if((match=text.match(/^\p{L}/u))&&letters.has(match[0])&&match[0]!=="e"&&match[0]!=="i")tokens.push({letter:match[0]});
    else if((match=text.match(/^[-+*/^()[\]{}|!°%]/)))tokens.push(match[0]);
    else return null;
    text=text.slice(match[0].length);
  }
  return tokens.length>120?null:tokens;
}

// Números complexos [parte real, parte imaginária].
const undefinedValue=()=>{throw Error("undefined")};
const plus=(a,b)=>[a[0]+b[0],a[1]+b[1]],minus=a=>[-a[0],-a[1]];
const times=(a,b)=>[a[0]*b[0]-a[1]*b[1],a[0]*b[1]+a[1]*b[0]];
const over=(a,b)=>{const n=b[0]**2+b[1]**2;return n?[(a[0]*b[0]+a[1]*b[1])/n,(a[1]*b[0]-a[0]*b[1])/n]:undefinedValue()};
const real=a=>a[1]?undefinedValue():a[0];
function raise(a,b){
  const n=real(b);
  if(Number.isInteger(n)&&Math.abs(n)<=60){let result=[1,0];for(let k=0;k<Math.abs(n);k++)result=times(result,a);return n<0?over([1,0],result):result}
  const base=real(a);
  return base<0||(base===0&&n<=0)?undefinedValue():[base**n,0];
}
function factorial(a){
  const n=real(a);
  if(!Number.isInteger(n)||n<0||n>100)undefinedValue();
  let result=1;for(let k=2;k<=n;k++)result*=k;return [result,0];
}
function choose(n,k){
  if(k>n||n>400)undefinedValue();
  let result=1;for(let j=1;j<=k;j++)result=result*(n-k+j)/j;return [Math.round(result),0];
}
function apply({name,base},a,degrees){
  if(name==="sqrt"){const value=real(a);return value<0?[0,Math.sqrt(-value)]:[Math.sqrt(value),0]}
  const value=real(a);
  if(name==="exp")return [Math.exp(value),0];
  if(name==="ln"||name==="log")return value>0?[Math.log(value)/(name==="ln"?1:Math.log(base??10)),0]:undefinedValue();
  return [TRIG[name](degrees?value*Math.PI/180:value),0];
}

// Transforma o texto numa função dos valores das letras, segundo uma leitura.
const CLOSE={"(":")","[":"]","{":"}"};
function compile(tokens,{wideRoot,tightProduct,widePower,degrees}){
  let i=0;
  const take=token=>tokens[i]===token&&(i++,true);
  // Um número encostado a uma letra ou a um parêntese («x2», «(x+1)3») não se sabe ler;
  // a seguir a um fatorial («2!3!») é uma multiplicação.
  const implicit=()=>{
    const next=tokens[i];
    if(next===undefined||(typeof next==="string"&&!CLOSE[next]))return false;
    if((next.number!==undefined||next.choose)&&tokens[i-1]!=="!")throw Error("ambiguous");
    return true;
  };
  const both=(operation,a,b)=>env=>operation(a(env),b(env));
  function expression(){
    let a=term();
    for(;;){
      if(take("+"))a=both(plus,a,term());
      else if(take("-")){const b=term();a=both((x,y)=>plus(x,minus(y)),a,b)}
      else return a;
    }
  }
  function term(){
    let a=product();
    for(;;){
      if(take("*"))a=both(times,a,product());
      else if(take("/"))a=both(over,a,product());
      else if(implicit())a=both(times,a,unary());
      else return a;
    }
  }
  function product(){
    let a=unary();
    if(tightProduct)while(implicit())a=both(times,a,powered());
    return a;
  }
  function unary(){
    if(take("-")){const a=unary();return env=>minus(a(env))}
    return take("+")?unary():powered();
  }
  function powered(){
    const a=postfix(atom());
    return take("^")?postfix(both(raise,a,exponent())):a;
  }
  function exponent(){
    if(take("-")){const a=exponent();return env=>minus(a(env))}
    if(take("+"))return exponent();
    if(!widePower||CLOSE[tokens[i]])return postfix(atom());
    let a=postfix(atom());
    for(;;){
      if(implicit())a=both(times,a,postfix(atom()));
      else if(take("/"))a=both(over,a,postfix(atom()));
      else return a;
    }
  }
  function postfix(a){
    for(;;){
      const inner=a;
      if(take("!"))a=env=>factorial(inner(env));
      else if(take("°"))a=env=>times(inner(env),[Math.PI/180,0]);
      else if(take("%"))a=env=>times(inner(env),[0.01,0]);
      else return a;
    }
  }
  function atom(){
    const token=tokens[i++];
    if(token===undefined)throw Error("end");
    if(token.number!==undefined)return ()=>[token.number,0];
    if(token.choose)return ()=>choose(...token.choose);
    if(token.letter)return env=>env[token.letter];
    if(token.name){
      // «cos²(x)»; «cos⁻¹(x)» é a função inversa e não se lê.
      let power=null;
      if(token.name!=="sqrt"&&take("^")){power=postfix(atom());if(real(power({}))<=0)throw Error("inverse")}
      const a=CLOSE[tokens[i]]?atom():wideRoot?term():powered();
      const value=env=>apply(token,a(env),degrees);
      return power?both(raise,value,power):value;
    }
    if(CLOSE[token]){const a=expression();if(!take(CLOSE[token]))throw Error("parenthesis");return a}
    if(token==="|"){const a=expression();if(!take("|"))throw Error("modulus");return env=>[Math.hypot(...a(env)),0]}
    throw Error("operator");
  }
  const result=expression();
  if(i!==tokens.length)throw Error("tokens");
  return result;
}

// Letras escritas que não são constantes nem fazem parte de «e^…».
export const unknownsIn=value=>lettersIn(String(value??"").replace(/e(?=\s*\^|[⁰¹²³⁴⁵⁶⁷⁸⁹⁻ˣ])/gu," "));

// Todas as leituras possíveis do texto, como funções dos valores das letras.
const readingsOf=(source,letters,combinations,strict)=>readingsFor([[...letters].join(""),combinations?"1":"",strict?"1":"",source].join("\u0000"));
const readingsFor=remembered(key=>{
  const [names,choose,exact,...rest]=key.split("\u0000"),source=rest.join("\u0000"),letters=new Set(names),combinations=!!choose,strict=!!exact;
  const tokens=tokensOf(source,letters,combinations);
  if(!tokens)return [];
  if(strict){try{return [compile(tokens,{})]}catch{return []}}
  const has=check=>tokens.some(check),trig=has(token=>!!TRIG[token.name]);
  const options=[["wideRoot",has(token=>!!token.name)],["tightProduct",tokens.includes("/")],["widePower",tokens.includes("^")],["degrees",trig&&!has(token=>token==="°"||token.letter==="π")]];
  let modes=[{}];
  for(const [name,relevant] of options)if(relevant)modes=modes.flatMap(mode=>[mode,{...mode,[name]:true}]);
  return modes.flatMap(mode=>{try{return [compile(tokens,mode)]}catch{return []}});
});
const valueAt=(reading,env)=>{try{const value=reading(env);return value.every(Number.isFinite)?value:null}catch{return null}};
const near=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<=1e-9*Math.max(1,Math.hypot(...a),Math.hypot(...b));

const CONSTANTS={"π":[Math.PI,0],e:[Math.E,0],i:[0,1]};
const SAMPLES=[0.7,2,1.3,3,2.9,5,4.1,-0.6,7.3,-1.7,-3.2,11.7];
const environment=(letters,point)=>({...Object.fromEntries([...letters].map((letter,index)=>[letter,[SAMPLES[(point+5*index)%SAMPLES.length],0]])),...CONSTANTS});

export const canRead=(source,{letters=[],combinations=false,strict=false}={})=>readingsOf(source,new Set(letters),combinations,strict).length>0;
export const nearValue=near;
// Função que dá os valores possíveis do texto quando as letras valem `values` ({x:[4,0]}).
export function readerOf(source,{letters=[],combinations=false,strict=false}={}){
  const readings=readingsOf(source,new Set(letters),combinations,strict);
  return (values={})=>{
    const env={...values,...CONSTANTS},found=[];
    for(const reading of readings){
      const value=valueAt(reading,env);
      if(value&&!found.some(other=>near(other,value)))found.push(value);
    }
    return found;
  };
}
// Uma função por leitura, para se seguir a mesma leitura com outros valores das letras; null se não der valor.
export const readersOf=(source,{letters=[]}={})=>readingsOf(source,new Set(letters),false,false).map(reading=>env=>valueAt(reading,Object.assign(env,CONSTANTS)));
// Valores possíveis de uma conta; [] quando não se lê.
export function valuesOf(source,{values={},letters=[],combinations=false,strict=false}={}){
  return readerOf(source,{letters:[...Object.keys(values),...letters.filter(letter=>CONSTANTS[letter])],combinations,strict})(values);
}
// Quanto pode variar uma conta por causa do arredondamento dos decimais escritos: «1000×1,4026»
// pode vir de qualquer valor entre 1,40255 e 1,40265, ou seja, varia até 0,05.
export function roundingSpread(source,options){
  const [base]=valuesOf(source,options);
  if(!base)return 0;
  const text=String(source);let spread=0;
  for(const match of text.matchAll(/\d+[.,]\d+/g)){
    const [value]=valuesOf(`${text.slice(0,match.index)}${match[0]}5${text.slice(match.index+match[0].length)}`,options);
    if(value)spread+=Math.hypot(value[0]-base[0],value[1]-base[1]);
  }
  return spread;
}
// As duas escritas representam o mesmo? true, false (provado) ou null (não se consegue ler).
// `letters`: letras que se podem ler; as outras são grandezas de valor desconhecido.
export function sameValue(a,b,{letters=[],combinations=false,strict=false}={}){
  const allowed=new Set(letters),free=[...allowed].filter(letter=>!CONSTANTS[letter]);
  const left=readingsOf(a,allowed,combinations,strict),right=readingsOf(b,allowed,combinations,strict);
  let compared=false;
  for(const x of left)for(const y of right){
    let equal=0,different=false;
    for(let point=0;point<(free.length?SAMPLES.length:1)&&!different;point++){
      const env=environment(free,point),[p,q]=[valueAt(x,env),valueAt(y,env)];
      if(p&&q){if(near(p,q))equal++;else different=true}
    }
    if(equal||different)compared=true;
    if(equal&&!different)return true;
  }
  return compared?false:null;
}
