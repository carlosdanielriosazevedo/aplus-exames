// Os dois formatos de seleção do Grupo I da prova 639 que não são escolha múltipla (itens 3 e 6):
// - «gap-selection»: completar um texto com dois espaços, cada um com três opções. Resposta: {a:1,b:0}.
// - «statement-selection»: escolher três afirmações em cinco. Resposta: [0,2,4].
// Os critérios não preveem pontuação por partes: a resposta vale a cotação toda ou zero.
const ROMAN=["I","II","III","IV","V"];

export const isPortugueseSelection=item=>["gap-selection","statement-selection"].includes(item?.responseType);
export const statementNumber=index=>ROMAN[index];

const chosen=(gap,value)=>{const index=value?.[gap.id];return Number.isInteger(index)&&index>=0&&index<gap.options.length?index:null};
const picks=(item,value)=>Array.isArray(value)?[...new Set(value)].filter(index=>Number.isInteger(index)&&index>=0&&index<item.statements.length).sort((a,b)=>a-b):[];

export function portugueseSelectionValue(item,value){
  return item.responseType==="gap-selection"?Object.fromEntries(item.gaps.map(gap=>[gap.id,chosen(gap,value)])):picks(item,value);
}

// Só conta como respondida com todos os espaços preenchidos, ou com o número certo de afirmações.
export function portugueseSelectionAnswered(item,value){
  return item.responseType==="gap-selection"?item.gaps.every(gap=>chosen(gap,value)!==null):picks(item,value).length===item.pick;
}

export function portugueseSelectionCorrect(item,value){
  if(!portugueseSelectionAnswered(item,value))return false;
  return item.responseType==="gap-selection"?item.gaps.every(gap=>chosen(gap,value)===gap.answerIndex):picks(item,value).every(index=>item.answerIndexes.includes(index));
}

// Escolher ou largar uma afirmação. Com o número certo já escolhido, mais uma não entra: é preciso largar outra.
export function toggleStatement(item,value,index){
  const current=picks(item,value);
  if(current.includes(index))return current.filter(row=>row!==index);
  return current.length<item.pick?[...current,index].sort((a,b)=>a-b):current;
}

// O texto com os espaços: pedaços de texto e, entre eles, o identificador de cada espaço.
export function gapPieces(item){
  return item.gapText.split(/(\{[a-z]\})/u).filter(Boolean).map(piece=>/^\{[a-z]\}$/u.test(piece)?{gap:item.gaps.find(gap=>gap.id===piece[1])}:{text:piece});
}

export function portugueseSelectionText(item,value){
  if(item.responseType==="gap-selection"){
    const rows=item.gaps.filter(gap=>chosen(gap,value)!==null).map(gap=>`${gap.id}) ${gap.options[chosen(gap,value)]}`);
    return rows.join(" · ")||null;
  }
  return picks(item,value).map(statementNumber).join(", ")||null;
}
export function portugueseSelectionKey(item){
  return item.responseType==="gap-selection"?Object.fromEntries(item.gaps.map(gap=>[gap.id,gap.answerIndex])):item.answerIndexes;
}
