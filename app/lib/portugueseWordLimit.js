import "./recurringErrorRuntime.js";
import {writtenWordCount} from "./writtenAnswerMinimum.js";
import {portugueseExamKind} from "./portugueseExamGrid.js";

// Como no exame: cada sequência entre espaços é uma palavra («dir-se-ia» e «2026» também).
export const portugueseWordCount=writtenWordCount;

// O que o exame faz com a extensão: só desconta no texto do Grupo III.
function examNote(item){
  const kind=portugueseExamKind(item);
  if(kind==="texto")return "No exame, cada palavra a mais ou a menos desconta 1 ponto, até 5. Com menos de 80 palavras, o texto vale zero.";
  return kind?"No exame, esta resposta não tem limite de palavras: aqui, o intervalo é um treino.":null;
}

export function portugueseWordLimitFeedback(item,response){
  return {...wordLimitStatus(item,response),exam:examNote(item)};
}

function wordLimitStatus(item,response){
  const count=portugueseWordCount(response);
  const min=item?.wordLimit?.min??0;
  const max=item?.wordLimit?.max??Number.POSITIVE_INFINITY;

  if(count===0){
    return {status:"empty",count,min,max,delta:min,label:`Escreve entre ${min} e ${max} palavras`};
  }
  if(count<min){
    const delta=min-count;
    return {status:"below",count,min,max,delta,label:`Faltam ${delta} ${delta===1?"palavra":"palavras"}`};
  }
  if(count>max){
    const delta=count-max;
    return {status:"above",count,min,max,delta,label:`Excedeste ${delta} ${delta===1?"palavra":"palavras"}`};
  }
  return {
    status:"within",count,min,max,delta:0,label:"Dentro do intervalo",
    caution:"A extensão está certa; o conteúdo continua a ser avaliado pela grelha."
  };
}
