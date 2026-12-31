// Marca e explicação de cada etapa no ecrã do aluno. Usado pelos dois módulos de apresentação
// (constructedResponse.js e constructedResponseView.js).

// Uma etapa com desconto («14/15») não está errada: tem marca e cor próprias.
export function stepOutcome(row){
  if(row.status==="needs_review")return {className:"unverified",mark:"?"};
  if(row.correct)return {className:"correct",mark:"✓"};
  return row.points>0?{className:"partial",mark:"◐"}:{className:"incorrect",mark:"×"};
}
// Enganos provados por cálculo dentro da etapa: onde estão e quanto custam. null nas outras etapas.
export function slipFeedback(row){
  if(row.runningEquality)return `O resultado está certo, mas juntaste contas diferentes na mesma igualdade: ${row.slips.join("; ")}. Escreve uma conta de cada vez. Perdes 1 ponto no total da pergunta, como no exame nacional.`;
  if(row.slips?.length){
    const lost=row.maxPoints-row.points,count=row.slips.length;
    const where=row.finalSlip?"O caminho está certo, mas o último resultado não":`O resultado está certo, mas há ${count>1?`${count} enganos`:"um engano"} no caminho`;
    return `${where}: ${row.slips.join("; ")}. Perdes ${lost} ${lost===1?"ponto":"pontos"}, como no exame nacional.`;
  }
  if(row.unverifiedSteps)return "Tens aqui o que a etapa pede. O corretor não conseguiu ler todos os passos.";
  return null;
}
