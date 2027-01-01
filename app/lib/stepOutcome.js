// Marca e explicação de cada etapa no ecrã do aluno. Usado pelos dois módulos de apresentação
// (constructedResponse.js e constructedResponseView.js).

// Uma etapa com desconto («14/15») não está errada: tem marca e cor próprias.
export function stepOutcome(row){
  if(row.status==="needs_review")return {className:"unverified",mark:"?"};
  if(row.correct)return {className:"correct",mark:"✓"};
  return row.points>0?{className:"partial",mark:"◐"}:{className:"incorrect",mark:"×"};
}
const points=count=>`${count} ${count===1?"ponto":"pontos"}`;
// Um valor sozinho («x=5»), sem nenhuma conta à vista.
const isBareValue=answer=>/^[^=]*=?\s*[−-]?\d+(?:[.,/]\d+)?\s*[^\d=+*/×·^√(]{0,6}$/u.test(String(answer??"").trim());

// O que se provou por cálculo dentro da etapa, e quanto custa. null nas outras etapas.
function mistakeFeedback(row){
  if(row.runningEquality)return `O resultado está certo, mas juntaste contas diferentes na mesma igualdade: ${row.slips.join("; ")}. Escreve uma conta de cada vez. Perdes 1 ponto no total da pergunta, como no exame nacional.`;
  if(row.wrongRule)return `Há aqui uma regra mal aplicada: ${row.slips.join("; ")}. No exame nacional, um erro destes deixa a etapa em metade dos pontos, no máximo.`;
  if(row.unfinished)return row.missingOnlyFinalPassage
    ?`Está certo até aqui, mas falta a última conta: «${row.unfinished}». Perdes 1 ponto, como no exame nacional.`
    :`O caminho está certo, mas parou em «${row.unfinished}». Sem acabar as contas, a etapa vale metade dos pontos, no máximo, como no exame nacional.`;
  if(row.slips?.length){
    const lost=points(row.maxPoints-row.points),count=row.slips.length;
    if(row.carriedSlip)return `Há um engano numa conta: ${row.slips.join("; ")}. O resto está coerente, por isso perdes só 1 ponto, como no exame nacional.`;
    const where=row.finalSlip?"O caminho está certo, mas o último resultado não":`O resultado está certo, mas há ${count>1?`${count} enganos`:"um engano"} no caminho`;
    return `${where}: ${row.slips.join("; ")}. Perdes ${lost}, como no exame nacional.`;
  }
  return null;
}
export function slipFeedback(row){
  // Situação 6: o dado mal copiado custa 1 ponto no total, e a etapa conta com esse dado.
  const copied=row.swapped?`Copiaste mal um dado do enunciado: «${row.swapped.typed}» em vez de «${row.swapped.meant}». Perdes 1 ponto no total da pergunta, como no exame nacional, e o resto conta a partir daí.`:null;
  const mistake=mistakeFeedback(row);
  if(copied)return mistake?`${copied} ${mistake}`:copied;
  // Nota 2: a etapa vale pelo que o aluno fez a partir do seu próprio erro.
  if(row.followedOwnError){
    if(mistake)return `Partiste do teu resultado anterior, e isso não desconta. ${mistake}`;
    if(row.reason==="approximate_instead_of_exact")return "Partiste do teu resultado anterior, e isso não desconta. Falta o valor exato: uma aproximação tira 1 ponto, como no exame nacional.";
    const right=row.expected?` Com os valores certos: ${String(row.expected).replace(/\.$/u,"")}.`:"";
    return row.difficultyReduced
      ?`Continuaste bem a partir do teu resultado anterior, mas esse erro tornou a etapa mais fácil. No exame nacional, vale metade dos pontos, no máximo.${right}`
      :`Continuaste bem a partir do teu resultado anterior. Como no exame nacional, o mesmo erro não volta a descontar.${right}`;
  }
  if(mistake)return mistake;
  if(row.reason==="calculation_error"&&isBareValue(row.answer))return "Este valor não está certo e não se vê como lá chegaste. Mostra as contas: no exame nacional, um engano numa conta tira só 1 ponto.";
  if(row.unverifiedSteps)return "Tens aqui o que a etapa pede. O corretor não conseguiu ler todos os passos.";
  return null;
}
// O que se desconta ao total da pergunta, por palavras («Desvalorização global»).
const GLOBAL={
  copied_data_error:"Um dado do enunciado mal copiado tira 1 ponto ao total da pergunta, como no exame nacional.",
  formal_notation_error:"Uma igualdade mal escrita tira 1 ponto ao total da pergunta, como no exame nacional.",
  intermediate_rounding:"Um arredondamento errado a meio das contas tira 1 ponto ao total da pergunta, como no exame nacional.",
  excess_elements:"O que escreveste a mais prejudica a resposta e tira 2 pontos ao total da pergunta, como no exame nacional."
};
export const globalPenaltyText=(penalties=[])=>[...new Set(penalties.map(({reason})=>GLOBAL[reason]).filter(Boolean))].join(" ")||null;
