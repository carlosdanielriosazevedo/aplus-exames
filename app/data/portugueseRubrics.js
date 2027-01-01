// Grelha interna do corretor automático, que está desligado (app/lib/portugueseEngine.js). Só a usam as
// auditorias e a calibração: o aluno corrige-se com a grelha do exame (portugueseExamGrid.js).
const CONTENT_OBSERVATIONS={
  "PT639-FND-005":["Identifica a personificação do relógio.","Relaciona a repetição dos segundos com a passagem inevitável do tempo."],
  "PT639-FND-006":["Explica que a fotografia preserva uma memória.","Relaciona a imagem passada com a identidade atual do sujeito."],
  "PT639-FND-010":["Apresenta uma função social relevante das bibliotecas.","Apresenta uma segunda função social distinta da primeira."],
  "PT639-FND-016":["Explica que a personalização facilita a escolha.","Explica que a personalização pode reduzir a diversidade e a descoberta."],
  "PT639-FND-019":["Relaciona as ações atribuídas à cidade com o desgaste ou o consumo do tempo.","Explica o efeito dessas ações no cansaço coletivo."],
  "PT639-FND-026":["Explica uma vantagem pertinente.","Explica uma segunda vantagem distinta da primeira."],
  "PT639-FND-031":["Explica como a informação breve facilita a visita inicial.","Explica como o aprofundamento posterior estimula uma nova observação."],
  "PT639-FND-035":["Identifica a preservação da aparência exterior.","Contrasta essa aparência com a degradação escondida no interior."],
  "PT639-FND-037":["Identifica a repetição de «Se digo».","Relaciona essa repetição com a associação progressiva entre linguagem, distância e perda."],
  "PT639-FND-038":["Explica uma vantagem adequada ao contexto.","Explica uma segunda vantagem distinta da primeira."],
  "PT639-FND-047":["Explica que a disponibilização de recipientes aumentou a reciclagem.","Distingue esse aumento da separação correta dos resíduos."],
  "PT639-FND-051":["Relaciona o crescimento da árvore com o tempo decorrido desde a partida.","Explica o valor da sombra que já alcança a janela."],
  "PT639-FND-053":["Relaciona a repetição de «Volto» com o regresso aos lugares.","Explica como a quebra final mostra a impossibilidade de recuperar a identidade passada."],
  "PT639-FND-058":["Explica uma vantagem da informação em tempo real.","Explica uma segunda vantagem distinta da primeira."],
  "PT639-FND-311":["Problema ou dificuldade inicial.","Alternativas ou soluções possíveis.","Condições necessárias para as soluções funcionarem.","Sequência das ideias torna o raciocínio claro."],
  "PT639-FND-313":["Consequências ou benefícios concretos da proposta.","Esses efeitos apoiam a posição defendida."],
  "PT639-FND-315":["Identifica a horta como referente de «Esta iniciativa».","Explica que a expressão retoma ou recupera esse referente e evita repetição.","Explica que «por isso» introduz uma consequência.","Relaciona «por isso» com a ligação lógica entre as frases."],
  "PT639-FND-317":["O pronome «o» representa ou retoma «o relatório».","Evita repetir ou voltar a escrever o nome e mantém o mesmo objeto ou referente entre as duas ações."],
  "PT639-FND-322":["Identifica a primeira oração como temporal.","Explica que a primeira oração indica o momento da ação principal.","Identifica a segunda oração como relativa restritiva.","Explica que a segunda oração limita ou identifica mais precisamente a atividade referida."]
};

const LOCAL_CRITERION_LABELS={
  "PT639-FND-317:conteudo":"O pronome «o» retoma «o relatório» e evita repetir o nome."
};

const SPECIAL_OBSERVATIONS={
  "PT639-FND-042:funcao":["Identifica «na sala» como predicativo do sujeito."],
  "PT639-FND-042:justificacao":["Reconhece «permanecer» como verbo copulativo.","Explica que «na sala» atribui ao sujeito uma localização ou estado locativo."],
  "PT639-FND-054:funcao":["Identifica «representante da turma» como predicativo do complemento direto."],
  "PT639-FND-054:justificacao":["Identifica «a Beatriz» como complemento direto.","Explica que a expressão lhe atribui uma propriedade ou função."],
  "PT639-FND-012:genero-tema":["Respeita o género de texto solicitado.","Desenvolve o tema sem desvios relevantes."],
  "PT639-FND-012:coerencia":["Organiza as ideias com progressão.","Usa mecanismos de coesão entre frases e parágrafos.","Constrói parágrafos com funções reconhecíveis."],
  "PT639-FND-012:argumentacao":["Apresenta uma posição clara.","Desenvolve argumentos pertinentes.","Inclui pelo menos um exemplo que apoia a posição."],
  "PT639-FND-012:correcao-linguistica":["Usa vocabulário adequado e preciso.","Constrói frases sintaticamente claras.","Respeita a ortografia.","Usa a pontuação de forma funcional."],
  "PT639-FND-309:correcao-linguistica":["Usa vocabulário adequado e preciso.","Constrói frases sintaticamente corretas.","Respeita a ortografia e a pontuação de forma funcional."],
  "PT639-FND-310:correcao-linguistica":["Usa vocabulário adequado e preciso.","Constrói frases sintaticamente corretas.","Respeita a ortografia.","Usa a pontuação de forma funcional."]
};

function genericObservations(item,criterion){
  if(criterion.id==="conteudo"){const specific=CONTENT_OBSERVATIONS[item.id];if(specific)return specific;if(/[;,]|\be\b/i.test(criterion.label))return [criterion.label,"Explica a relação entre os elementos identificados e o efeito, função ou consequência pedido no enunciado."];return [criterion.label];}
  if(criterion.id==="lingua")return ["Usa vocabulário adequado.","Constrói frases claras.","Evita erros que comprometam o sentido."];
  if(criterion.id==="estrutura")return ["Ordena as ideias com progressão.","Liga as frases com conectores ou outros mecanismos de coesão.","Fecha a resposta de forma coerente com o desenvolvimento."];
  if(criterion.id==="fundamentacao")return ["Apresenta uma razão, exemplo ou elemento concreto pertinente.","Liga esse elemento à interpretação ou posição defendida."];
  if(criterion.id==="argumentacao"){
    const observations=["Formula uma posição clara.","Desenvolve razões pertinentes que sustentam a posição."];
    if(/dois argumentos/i.test(criterion.label))observations.push("Apresenta dois argumentos distintos.");
    if(/objeção/i.test(criterion.label))observations.push("Considera uma objeção relevante.");
    return observations;
  }
  if(criterion.id==="posicao")return ["Formula uma posição clara.","Mantém o desenvolvimento centrado no tema e nos valores em discussão."];
  if(criterion.id==="genero-tema")return ["Responde diretamente ao tema definido no enunciado.","Respeita as características essenciais do género textual solicitado."];
  if(criterion.id==="desenvolvimento")return ["Desenvolve ideias ou razões pertinentes em vez de apenas as enunciar.","Integra exemplos, consequências ou explicações que tornam o desenvolvimento substantivo."];
  if(criterion.id==="coerencia")return ["Organiza as ideias numa sequência reconhecível e sem contradições internas.","Liga frases e parágrafos de modo a tornar explícita a progressão do texto."];
  if(criterion.id==="correcao-linguistica")return ["Usa vocabulário adequado e suficientemente preciso.","Constrói frases sintaticamente claras.","Respeita ortografia e pontuação de forma funcional."];
  if(criterion.id==="discurso")return ["Apresenta uma explicação coerente.","Apoia diretamente a explicação em elementos do excerto."];
  if(criterion.id==="forma")return ["Identifica o recurso formal pedido.","Explica o efeito desse recurso na construção do sentido."];
  return [criterion.label];
}

export function applyPortugueseRubricObservations(items){
  return items.map(item=>item.rubric?{...item,rubric:{...item.rubric,criteria:item.rubric.criteria.map(criterion=>{
    const labels=SPECIAL_OBSERVATIONS[`${item.id}:${criterion.id}`]||genericObservations(item,criterion);
    const localLabel=LOCAL_CRITERION_LABELS[`${item.id}:${criterion.id}`]||criterion.label;
    return {...criterion,label:localLabel,observations:labels.map((label,index)=>({id:`${criterion.id}-${index+1}`,label}))};
  })}}:item);
}
