// Exact, bounded polynomial comparison. No eval, sampling or variable division.
const gcd=(a,b)=>{a=a<0n?-a:a;b=b<0n?-b:b;while(b){[a,b]=[b,a%b]}return a||1n;};
const rational=(n,d=1n)=>{if(!d)throw Error("division by zero");const g=gcd(n,d);return d<0n?[-n/g,-d/g]:[n/g,d/g];};
const add=(a,b)=>rational(a[0]*b[1]+b[0]*a[1],a[1]*b[1]);
const mul=(a,b)=>rational(a[0]*b[0],a[1]*b[1]);
const zero=()=>[0n,1n];
const trim=p=>{while(p.length>1&&p.at(-1)[0]===0n)p.pop();return p;};
// Cada expressão lida leva o polinómio (p) e o número de fatores não constantes com que está
// escrita (n): «(x−3)(x+3)» tem 2; «x²−9», que é uma soma, tem 1.
const constant=value=>({p:[value],n:0});
const times=(a,b)=>({p:product(a.p,b.p),n:a.n+b.n});
function sum(a,b,sign=1n){return trim(Array.from({length:Math.max(a.length,b.length)},(_,i)=>add(a[i]||zero(),mul(b[i]||zero(),[sign,1n]))));}
function product(a,b){
  if(a.length+b.length>14)throw Error("degree limit");
  const p=Array.from({length:a.length+b.length-1},zero);
  a.forEach((x,i)=>b.forEach((y,j)=>{p[i+j]=add(p[i+j],mul(x,y));}));return trim(p);
}
function parseExpression(source){
  try{
    const input=String(source).replace(/\s/g,"").replace(/−/g,"-").replace(/²/g,"^2").replace(/³/g,"^3").replace(/[×·]/g,"*").replace(/,/g,".");
    if(!input||input.length>200||/[^0-9x.+*/^()-]/.test(input))return null;
    const tokens=input.match(/\d+(?:\.\d+)?|\.\d+|[x.+*/^()-]/g)||[];
    if(tokens.join("")!==input||tokens.length>100)return null;
    let i=0;
    function atom(){
      const t=tokens[i++];
      if(t==="x")return {p:[zero(),[1n,1n]],n:1};
      if(t==="("){const p=expression();if(tokens[i++]!==")")throw Error("parenthesis");return p;}
      if(!/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(t||""))throw Error("number");
      const decimals=t.includes(".")?t.length-t.indexOf(".")-1:0;
      if(t.length>16)throw Error("number limit");return constant(rational(BigInt(t.replace(".","")),10n**BigInt(decimals)));
    }
    function power(){let p=atom();if(tokens[i]==="^"){i++;const n=tokens[i++];if(!/^[0-6]$/.test(n||""))throw Error("power");const a=p;p=constant([1n,1n]);for(let k=0;k<Number(n);k++)p=times(p,a);}return p;}
    function unary(){if(tokens[i]==="+"){i++;return unary();}if(tokens[i]==="-"){i++;return times(constant([-1n,1n]),unary());}return power();}
    function term(){
      let p=unary();
      while(i<tokens.length){
        const op=tokens[i];const implicit=op==="x"||op==="(";
        if(op!=="*"&&op!=="/"&&!implicit)break;
        if(!implicit)i++;const q=unary();
        if(op==="/"){if(q.p.length!==1||!q.p[0][0])throw Error("variable divisor");p=times(p,constant(rational(q.p[0][1],q.p[0][0])));}
        else p=times(p,q);
      }return p;
    }
    function expression(){let p=term();while(tokens[i]==="+"||tokens[i]==="-"){const op=tokens[i++];const total=sum(p.p,term().p,op==="+"?1n:-1n);p={p:total,n:total.length>1?1:0};}return p;}
    const p=expression();if(i!==tokens.length)return null;
    return p;
  }catch{return null;}
}
const parsePolynomial=source=>parseExpression(source)?.p||null;
export function polynomialFactorCount(source){return parseExpression(source)?.n??null;}
export function canonicalPolynomial(source){
  const p=parsePolynomial(source);
  return p?p.map(([n,d])=>`${n}/${d}`).join(","):null;
}
// Equações polinomiais equivalentes («(y−4)(y+1)=0», «y²=3y+4» e «y²−3y−4=0»):
// os polinómios L−R de cada uma são proporcionais (fator racional não nulo).
// Comparação exata, sem amostragem. A variável é indicada pelo item.
export function equivalentPolynomialEquation(a,b,variable="x"){
  const sides=equation=>{
    const text=String(equation??"").replace(/\s/g,"").replace(/−/g,"-");
    if(variable!=="x"&&/x/i.test(text))return null;
    const parts=text.split("=");
    if(parts.length!==2||!parts[0]||!parts[1])return null;
    const rename=side=>side.split(variable).join("x");
    const left=parsePolynomial(rename(parts[0])),right=parsePolynomial(rename(parts[1]));
    return left&&right?sum(left,right,-1n):null;
  };
  const p=sides(a),q=sides(b);
  if(!p||!q||p.length!==q.length||p.length<2)return false;
  const pivot=p.findIndex(([n])=>n!==0n);
  if(pivot<0||q[pivot][0]===0n)return false;
  // p = λq, com λ = p[pivot]/q[pivot].
  const lambda=rational(p[pivot][0]*q[pivot][1],p[pivot][1]*q[pivot][0]);
  return p.every((coefficient,index)=>{
    const scaled=mul(q[index],lambda);
    return scaled[0]===coefficient[0]&&scaled[1]===coefficient[1];
  });
}
export function equivalentPolynomial(a,b){const x=canonicalPolynomial(a),y=canonicalPolynomial(b);return x!==null&&y!==null&&x===y;}
