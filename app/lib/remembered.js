// A mesma resposta é lida dezenas de vezes na mesma correção. Guarda as últimas leituras de uma função
// que só depende do texto que recebe. Quem usa o resultado não o pode alterar.
export function remembered(read,limit=3000){
  const known=new Map();
  return value=>{
    const text=String(value??"");
    let found=known.get(text);
    if(found===undefined){
      found=read(text);
      if(known.size>=limit)known.clear();
      known.set(text,found);
    }
    return found;
  };
}
// O mesmo, quando a leitura depende de um objeto (a etapa, ou a pergunta) e de um texto ou de outro objeto.
// Ao procurar um engano, a mesma linha é lida centenas de vezes para a mesma etapa.
const NONE={};
const isObject=value=>typeof value==="object"&&value!==null;
export function rememberedFor(read,limit=1500){
  const known=new WeakMap();
  return (owner,value,extra)=>{
    if(!isObject(owner)||!(typeof value==="string"||isObject(value))||(extra!==undefined&&!isObject(extra)))return read(owner,value,extra);
    let byExtra=known.get(owner);
    if(!byExtra)known.set(owner,byExtra=new WeakMap());
    let entry=byExtra.get(extra||NONE);
    if(!entry)byExtra.set(extra||NONE,entry={texts:new Map(),objects:new WeakMap()});
    const store=isObject(value)?entry.objects:entry.texts;
    let found=store.get(value);
    if(found===undefined){
      found=read(owner,value,extra);
      if(entry.texts.size>=limit)entry.texts.clear();
      store.set(value,found);
    }
    return found;
  };
}
