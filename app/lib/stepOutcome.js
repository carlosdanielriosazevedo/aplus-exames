// Marca e explicação de cada etapa no ecrã do aluno. Usado pelos dois módulos de apresentação
// (constructedResponse.js e constructedResponseView.js), para o texto ser sempre o mesmo.
// Cada frase diz o que aconteceu e quanto custa; só fala em «exame nacional» quando a regra é dele.

// Uma etapa com desconto («14/15») não está errada: tem marca e cor próprias.
export function stepOutcome(row){
  if(row.status==="needs_review")return {className:"unverified",mark:"?"};
  if(row.correct)return {className:"correct",mark:"✓"};
  return row.points>0?{className:"partial",mark:"◐"}:{className:"incorrect",mark:"×"};
}
const points=count=>`${count} ${count===1?"ponto":"pontos"}`;
// Um valor sozinho («x=5»), sem nenhuma conta à vista.
const isBareValue=answer=>/^[^=]*=?\s*[−-]?\d+(?:[.,/]\d+)?\s*[^\d=+*/×·^√(]{0,6}$/u.test(String(answer??"").trim());

// Uma derivada (ou primitiva) com uma parcela errada, ou errada mas com trabalho à vista.
function attemptFeedback({share,term,lacks,primitive}){
  if(term==="+C")return "Falta a constante: «+C». Sem ela, é só uma das primitivas. Uma etapa incompleta vale metade dos pontos, no máximo, como no exame nacional.";
  if(share==="half")return `${lacks?`Falta uma parcela: «${term}»`:`Só uma parcela está errada: «${term}»`}. No exame nacional, um erro numa regra de ${primitive?"primitivação":"derivação"} deixa a etapa em metade dos pontos, no máximo.`;
  return "A derivada não está certa, mas vê-se que derivaste. No exame nacional, isso vale pelo menos 1 dos 3 pontos da etapa.";
}
// O que se provou por cálculo dentro da etapa, e quanto custa. null nas outras etapas.
function mistakeFeedback(row){
  // Os arredondamentos pedidos no enunciado (rounding.js).
  if(row.rounding)return `${row.rounding} ${row.reason==="intermediate_rounding"?OVERALL:row.reason==="approximate_used_instead_of_exact"?HALF:ONE}`;
  if(row.attempted)return attemptFeedback(row.attempted);
  if(row.runningEquality)return `O resultado está certo, mas juntaste contas diferentes na mesma igualdade: ${row.slips.join("; ")}. Escreve uma conta de cada vez. Perdes 1 ponto no total da pergunta, como no exame nacional.`;
  if(row.wrongRule)return `Há aqui uma regra mal aplicada: ${row.slips.join("; ")}. No exame nacional, um erro destes deixa a etapa em metade dos pontos, no máximo.`;
  if(row.contradicts)return row.contradicts;
  if(row.quantity)return `${row.quantity.right?"O valor está certo, mas ":""}«${row.quantity.typed}» é outra coisa${row.quantity.meant?`: aqui pede-se «${row.quantity.meant}»`:""}.`;
  if(row.otherLetter)return `Está certo, mas a variável é ${row.otherLetter.meant}, não ${row.otherLetter.typed}. Perdes 1 ponto no total da pergunta, como no exame nacional.`;
  if(row.wrongUnit)return `O número está certo, mas a unidade não: «${row.wrongUnit.typed}»${row.wrongUnit.meant?` em vez de «${row.wrongUnit.meant}»`:""}. Perdes 1 ponto no total da pergunta.`;
  if(row.misnamed)return `O resultado está certo, mas «${row.misnamed.typed}» é outra coisa${row.misnamed.meant?`: aqui pede-se «${row.misnamed.meant}»`:""}. Perdes 1 ponto no total da pergunta, como no exame nacional.`;
  if(row.sameName)return `O resultado está certo, mas deste o mesmo nome, «${row.sameName}», a valores diferentes. Perdes 1 ponto no total da pergunta, como no exame nacional.`;
  if(row.gathered)return `Os valores já lá estão, mas falta ${row.lacks}. Perdes 1 ponto, como no exame nacional.`;
  if(row.lacks)return row.missingOnlyFinalPassage
    ?`Está certo, mas falta ${row.lacks}. Perdes 1 ponto, como no exame nacional.`
    :`Está certo, mas falta ${row.lacks}. Uma etapa incompleta vale metade dos pontos, no máximo, como no exame nacional.`;
  if(row.unfinished)return row.missingOnlyFinalPassage
    ?`Está certo até aqui, mas falta a última conta: «${row.unfinished}». Perdes 1 ponto, como no exame nacional.`
    :`O caminho está certo, mas parou em «${row.unfinished}». Sem acabar as contas, a etapa vale metade dos pontos, no máximo, como no exame nacional.`;
  if(row.slips?.length){
    const lost=points(row.maxPoints-row.points),count=row.slips.length;
    if(row.also)return `${stepFeedback(row.also)} Além disso, ${count>1?`há ${count} enganos`:"há um engano"}: ${row.slips.join("; ")}. Perdes mais ${points(count)}.`;
    if(row.inLine&&!row.carriedSlip&&!row.finalSlip)return `${count>1?`Há ${count} enganos`:`Há um engano ${row.reason==="occasional_calculation_error"?"numa conta":"a escrever"}`}: ${row.slips.join("; ")}. Perdes só ${lost}, como no exame nacional, e o resto conta.`;
    if(row.carriedSlip)return count>1
      ?`Há ${count} enganos nas contas: ${row.slips.join("; ")}. O resto está coerente, por isso perdes só ${lost}, como no exame nacional.`
      :`Há um engano numa conta: ${row.slips.join("; ")}. O resto está coerente, por isso perdes só 1 ponto, como no exame nacional.`;
    const where=row.finalSlip?"O caminho está certo, mas o último resultado não":`O resultado está certo, mas há ${count>1?`${count} enganos`:"um engano"} no caminho`;
    return `${where}: ${row.slips.join("; ")}. Perdes ${lost}, como no exame nacional.`;
  }
  return null;
}
function slipFeedback(row){
  // Situação 6: o dado mal copiado custa 1 ponto no total, e a etapa conta com esse dado.
  const copied=row.swapped?`Copiaste mal um dado do enunciado: «${row.swapped.typed}» em vez de «${row.swapped.meant}». Perdes 1 ponto no total da pergunta, como no exame nacional, e o resto conta a partir daí.`:null;
  const mistake=mistakeFeedback(row);
  if(copied)return mistake?`${copied} ${mistake}`:copied;
  // Nota 2: a etapa vale pelo que o aluno fez a partir do seu próprio erro.
  if(row.followedOwnError||row.reason==="upstream_error_effect"){
    if(mistake)return `Partiste do teu resultado anterior, e isso não desconta. ${mistake}`;
    if(row.reason==="approximate_instead_of_exact")return "Partiste do teu resultado anterior, e isso não desconta. Falta o valor exato: uma aproximação tira 1 ponto, como no exame nacional.";
    const right=row.expected?` Com os valores certos: ${String(row.expected).replace(/\.$/u,"")}.`:"";
    return row.difficultyReduced
      ?`Continuaste bem a partir do teu resultado anterior, mas esse erro tornou a etapa mais fácil. No exame nacional, vale metade dos pontos, no máximo.${right}`
      :`Continuaste bem a partir do teu resultado anterior. Como no exame nacional, o mesmo erro não volta a descontar.${right}`;
  }
  if(mistake)return mistake;
  if(row.inView&&row.correct)return row.inView.length>70||row.inView.includes("\n")?"Esta etapa vê-se noutra parte da resolução. Conta por inteiro, como no exame nacional.":`Esta etapa vê-se em «${row.inView}». Conta por inteiro, como no exame nacional.`;
  if(row.noneRight)return "As duas contagens estão erradas. No exame nacional, com as duas a zero, a probabilidade também vale zero.";
  if(row.reason==="calculation_error"&&isBareValue(row.answer))return "Este valor não está certo e não se vê como lá chegaste. Mostra as contas: no exame nacional, um engano numa conta tira só 1 ponto.";
  if(row.unverifiedSteps)return "Tens aqui o que a etapa pede. O corretor não conseguiu ler todos os passos.";
  return null;
}
const HALF="No exame nacional, deixa a etapa em metade dos pontos, no máximo.",ONE="Perdes 1 ponto, como no exame nacional.",OVERALL="Perdes 1 ponto no total da pergunta, como no exame nacional.";
const REASONS={
  final_result_only:()=>"Só escreveste o resultado. Nestas perguntas, um resultado sem cálculos vale zero, como no exame nacional. Mostra os passos.",
  instruction_violation:row=>`${row.required?`A pergunta manda usar ${row.required}, e usaste outro processo.`:"Usaste um processo que o enunciado não deixa usar."} Esta etapa e as que dependem dela valem zero, como no exame nacional.`,
  missing_required_work:()=>"Faltam os cálculos ou a justificação que a pergunta pede. Sem isso, a etapa vale zero, como no exame nacional.",
  implicit_non_calculation_step:row=>row.implicitTraversal?"Não escreveste esta etapa à parte, mas o resto da resolução mostra que a fizeste. Conta por inteiro.":"Não escreveste esta etapa, e o resto da resolução não mostra que a fizeste. Vale zero, tal como as que dependem dela.",
  dependent_zero_due_to_iave:()=>"Esta etapa depende de outra que vale zero, por isso também vale zero, como no exame nacional.",
  copied_data_error:()=>`Copiaste mal um dado do enunciado. ${OVERALL} O resto conta a partir daí.`,
  copied_number_or_sign_error:()=>`Trocaste um algarismo ou um sinal ao copiar o valor certo. ${ONE}`,
  occasional_calculation_error:()=>`O caminho está certo, mas há um engano na conta. ${ONE}`,
  conceptual_error:()=>`Há aqui um erro numa regra ou num conceito. ${HALF}`,
  incomplete_step:row=>row.missingOnlyFinalPassage?`Está certo até aqui, mas falta a passagem final. ${ONE}`:"Está certo, mas incompleto. Uma etapa incompleta vale metade dos pontos, no máximo, como no exame nacional.",
  intermediate_rounding:()=>`Houve um arredondamento errado a meio das contas. ${OVERALL}`,
  wrong_final_form:()=>`Está certo, mas não está na forma pedida. ${ONE}`,
  approximate_instead_of_exact:()=>`Pedia-se o valor exato, e deste um valor aproximado. ${ONE}`,
  approximate_used_instead_of_exact:()=>`Usaste um valor aproximado onde era preciso o valor exato. ${HALF}`,
  wrong_final_rounding:()=>`O valor está certo, mas o arredondamento final não. ${ONE}`,
  excess_elements:row=>row.affectsPerformance?"O que escreveste a mais prejudica a resposta. Perdes 2 pontos no total da pergunta, como no exame nacional.":"Escreveste mais do que era pedido. Não desconta.",
  formal_notation_error:row=>row.onlyZeroPointSteps?"Há um símbolo mal usado, mas numa parte que não dá pontos. Não desconta.":`Há um símbolo mal usado. ${OVERALL}`,
  calculation_error:()=>"O valor não está certo, e não se consegue ver em que conta está o engano. Confirma-as uma a uma.",
  repeated_step:()=>"Isto já é a resposta da etapa anterior. Aqui falta fazer a conta e dizer o resultado.",
  conflicting_results:()=>"Encontrámos resultados incompatíveis para a mesma grandeza, por isso a etapa não conta. Deixa só um.",
  not_factored:row=>`«${row.answer}» é equivalente, mas ainda não está fatorizado: escreve-o como um produto de fatores.`,
  no_recognizable_work:()=>"Não identificámos contas nem uma explicação que dê para avaliar esta etapa."
};
export function stepFeedback(row){
  const text=slipFeedback(row)||REASONS[row.reason]?.(row);
  if(text)return text;
  if(row.status==="needs_review")return "Não conseguimos confirmar esta etapa. Pode estar incompleta ou escrita de uma forma que o corretor ainda não reconhece.";
  const answer=String(row.answer??"").trim();
  if(row.correct)return `Identificado na tua resolução: ${answer||"Não identificado"}`;
  return !answer?"Esta etapa ficou por responder.":answer.length>60||answer.includes("\n")?"O que escreveste nesta etapa não está certo.":`«${answer}» não está certo.`;
}
// O que se desconta ao total da pergunta, por palavras («Desvalorização global»).
const GLOBAL={
  copied_data_error:"Um dado do enunciado mal copiado tira 1 ponto ao total da pergunta, como no exame nacional.",
  formal_notation_error:"Uma igualdade mal escrita tira 1 ponto ao total da pergunta, como no exame nacional.",
  intermediate_rounding:"Um arredondamento errado a meio das contas tira 1 ponto ao total da pergunta, como no exame nacional.",
  excess_elements:"O que escreveste a mais prejudica a resposta e tira 2 pontos ao total da pergunta, como no exame nacional."
};
export const globalPenaltyText=(penalties=[])=>[...new Set(penalties.map(({reason})=>GLOBAL[reason]).filter(Boolean))].join(" ")||null;
