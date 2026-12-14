// Mínimo de texto nas respostas escritas (decisão do product owner, 2026-12-14).
// Uma resposta escrita só conta como respondida com pelo menos 8 palavras: uma letra solta
// não pode valer o mesmo XP que uma resposta a sério. Não é uma nota, só um limiar de esforço.
// Aplica-se às respostas restritas e aos textos (Português e FQ A). As respostas curtas de
// Português (um recurso expressivo, uma função sintática, uma data), a escolha múltipla, os
// problemas por etapas de FQ A e as respostas de Matemática A ficam de fora.
export const MIN_WRITTEN_ANSWER_WORDS=8;

const WRITTEN_RESPONSE_TYPES=new Set(["restricted-response","extended-writing"]);

export function requiresWrittenMinimum(item){
  return WRITTEN_RESPONSE_TYPES.has(item?.responseType);
}

// Conta só palavras com pelo menos uma letra ou um algarismo: travessões ou pontuação soltos não contam.
export function writtenWordCount(value){
  const text=String(value??"").trim();
  if(!text)return 0;
  return text.split(/\s+/u).filter(token=>/[\p{L}\p{N}]/u.test(token)).length;
}

export function writtenAnswerLongEnough(value){
  return writtenWordCount(value)>=MIN_WRITTEN_ANSWER_WORDS;
}

// Há texto, mas abaixo do mínimo.
export function writtenAnswerTooShort(value){
  const count=writtenWordCount(value);
  return count>0&&count<MIN_WRITTEN_ANSWER_WORDS;
}

// Uma resposta está dada se tiver texto; nas respostas escritas, só com o mínimo de palavras.
export function textAnswerGiven(item,value){
  if(requiresWrittenMinimum(item))return writtenAnswerLongEnough(value);
  return String(value??"").trim().length>0;
}

export function writtenAnswerMinimumHint(value){
  const missing=MIN_WRITTEN_ANSWER_WORDS-writtenWordCount(value);
  if(missing<=0)return null;
  if(missing===MIN_WRITTEN_ANSWER_WORDS)return `Escreve pelo menos ${MIN_WRITTEN_ANSWER_WORDS} palavras para a resposta contar.`;
  return `${missing===1?"Falta 1 palavra":`Faltam ${missing} palavras`} para a resposta contar (mínimo ${MIN_WRITTEN_ANSWER_WORDS}).`;
}
