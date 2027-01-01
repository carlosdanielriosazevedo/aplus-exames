// Os dois tópicos que uma resposta completa tem de explicar, como nos critérios da prova 639: ali, a
// pontuação do conteúdo depende de quantos tópicos estão explicados e com que rigor.
// Cada par resume a resposta de referência do item. Mudar um tópico exige nova revisão do item
// (app/lib/aiContentReview.js).
const TOPICS={
  // ---------- Leitura, Educação Literária e Gramática: resposta restrita ----------
  "PT639-FND-005":["Explica que a personificação torna o relógio uma presença insistente na casa em silêncio.","Relaciona a repetição dos segundos com a passagem inevitável do tempo."],
  "PT639-FND-006":["Explica que a fotografia preserva uma memória e, com ela, quem o sujeito era.","Explica a distância entre quem o sujeito foi e quem é agora."],
  "PT639-FND-016":["Explica que a plataforma só sugere livros parecidos com os já lidos e, assim, reduz a descoberta.","Explica que isso contraria a promessa de aproximar leitores e livros, mesmo que a escolha seja mais rápida."],
  "PT639-FND-019":["Explica que a cidade surge como um ser que consome o tempo dos habitantes.","Explica que o resultado dessa ação é um cansaço coletivo."],
  "PT639-FND-031":["Explica que a informação breve torna a primeira visita mais rápida.","Explica que o aprofundamento posterior desperta a vontade de voltar a observar as obras."],
  "PT639-FND-035":["Explica o contraste: por fora, a casa parece cuidada; por dentro, a madeira apodrece.","Interpreta esse contraste: a preocupação com as aparências não resolve o problema real."],
  "PT639-FND-037":["Explica que a repetição de «Se digo» associa as palavras à distância e à ausência.","Explica que a mudança para «Se fico em silêncio» quebra a repetição e torna a perda mais presente."],
  "PT639-FND-042":["Identifica «na sala» como predicativo do sujeito.","Justifica com o verbo copulativo «permanecer», que liga o sujeito ao lugar onde se manteve."],
  "PT639-FND-047":["Explica que a infraestrutura mudou depressa: com os recipientes, a recolha de embalagens aumentou.","Explica que os hábitos não acompanharam essa mudança: muitos resíduos continuavam mal separados."],
  "PT639-FND-051":["Explica que o crescimento da árvore mede o tempo decorrido desde a partida do filho.","Explica o valor da sombra que já alcança a janela: a ausência tornou-se visível na casa."],
  "PT639-FND-053":["Relaciona a repetição de «Volto» com o regresso aos lugares do passado.","Explica que a negação final mostra que não se pode recuperar quem o sujeito era."],
  "PT639-FND-054":["Identifica «representante da turma» como predicativo do complemento direto.","Explica que a expressão atribui uma função a «a Beatriz», que é o complemento direto."],
  "PT639-FND-301":["Reconhece que houve duas alterações próximas no tempo: a campanha e o horário alargado.","Conclui que, como ambas podem ter contribuído, não se pode atribuir o aumento só à campanha."],
  "PT639-FND-302":["Explica que a objeção introduz uma dificuldade ou uma perspetiva contrária à posição inicial.","Explica que responder à objeção leva a uma posição final mais limitada, mas mais sólida."],
  "PT639-FND-303":["Explica que a imagem do «manto» mostra a noite a envolver a aldeia.","Explica que «uma a uma» torna gradual o desaparecimento das vozes e faz crescer o silêncio."],
  "PT639-FND-304":["Explica que a chave simboliza uma ligação ao passado, apesar de já não ter utilidade.","Explica que desfazer-se da chave assinala a decisão de encerrar essa etapa."],
  "PT639-FND-305":["Explica que, sem acesso aos pensamentos, o leitor tem de comparar o que a personagem diz com o que faz.","Explica que a contradição leva o leitor a inferir motivações, dúvidas ou conflitos."],
  "PT639-FND-306":["Explica a função estrutural: a repetição liga o início ao fim e dá unidade ao poema.","Explica a função semântica: a experiência de perda muda o sentido da palavra."],
  "PT639-FND-307":["Propõe reduzir a repetição de «importante».","Propõe trocar a avaliação genérica por informação concreta."],
  "PT639-FND-308":["Explica o valor causal da oração introduzida por «porque».","Explica o valor concessivo da oração introduzida por «embora»."],
  "PT639-FND-311":["Identifica a sequência: primeiro o problema, depois as alternativas e, no fim, as condições.","Explica que essa progressão ajuda o leitor a perceber a relação entre as partes."],
  "PT639-FND-312":["Explica que a versão A se limita a uma avaliação vaga.","Explica que a versão B dá informação concreta, como pede um texto que informa."],
  "PT639-FND-313":["Explica que as razões mostram benefícios concretos da proposta.","Explica que esses benefícios sustentam a posição e dão ao leitor motivos para concordar."],
  "PT639-FND-314":["Propõe substituir a repetição por argumentos diferentes.","Propõe desenvolver cada argumento com exemplos ou consequências."],
  "PT639-FND-315":["Explica que «Esta iniciativa» retoma a criação da horta e evita repeti-la.","Explica que «por isso» introduz uma consequência e liga as ideias."],
  "PT639-FND-317":["Identifica «o relatório» como referente do pronome «o».","Explica que o pronome evita a repetição e mantém a ligação entre as duas ações."],
  "PT639-FND-319":["Identifica «útil para a comunidade» como predicativo do complemento direto.","Explica que a expressão atribui uma propriedade a «a proposta», que é o complemento direto."],
  "PT639-FND-320":["Identifica «os alunos» como complemento direto e justifica.","Identifica «da alteração do horário» como complemento oblíquo e justifica."],
  "PT639-FND-321":["Identifica «aos participantes» como complemento indireto e justifica.","Identifica «um guia detalhado» como sujeito da construção passiva e justifica."],
  "PT639-FND-322":["Classifica «Quando a chuva terminou» como oração temporal e explica o seu valor.","Classifica «que tinha sido interrompida» como oração relativa restritiva e explica o seu valor."],
  "PT639-FND-323":["Explica o valor concessivo da oração introduzida por «Embora».","Explica o valor temporal da oração introduzida por «antes que»."],
  "PT639-FND-324":["Propõe evitar a repetição de «o projeto», com pronomes ou elipse.","Propõe ligar as frases com conectores que mostrem a relação entre as ideias."],
  "PT639-FND-325":["Propõe ordenar os argumentos segundo uma lógica que se reconheça.","Propõe explicitar a relação entre eles, com conectores ou frases de transição."],
  "PT639-FND-326":["Explica que a sequência constrói o tema por etapas, do problema às medidas.","Explica que essa ordem evita saltos e ajuda o leitor a relacionar a informação."],
  "PT639-FND-327":["Explica que «Apesar disso» contrasta as críticas com a manutenção dos princípios.","Explica que «que» retoma «dois princípios» e lhes acrescenta informação."],
  "PT639-FND-328":["Explica que «Esse documento» retoma «um plano» sem o repetir.","Explica que «contudo» introduz uma oposição ou uma limitação."],

  // ---------- Escrita: textos curtos, com a grelha da exposição (item 7) ----------
  "PT639-FND-010":["Desenvolve uma função social das bibliotecas.","Desenvolve uma segunda função social, diferente da primeira."],
  "PT639-FND-026":["Desenvolve uma vantagem da comunidade de partilha.","Desenvolve uma segunda vantagem, diferente da primeira."],
  "PT639-FND-038":["Desenvolve uma vantagem do orçamento pessoal para um jovem.","Desenvolve uma segunda vantagem, diferente da primeira."],
  "PT639-FND-058":["Desenvolve uma forma de a informação em tempo real melhorar a viagem.","Desenvolve uma segunda forma, diferente da primeira."],
  "PT639-FND-011":["Toma uma posição clara e desenvolve uma razão que a sustente.","Desenvolve uma segunda razão, diferente da primeira."],
  "PT639-FND-027":["Toma uma posição clara e desenvolve um argumento que a sustente.","Desenvolve um segundo argumento, diferente do primeiro."],
  "PT639-FND-059":["Toma uma posição clara e desenvolve um argumento que a sustente.","Desenvolve um segundo argumento, diferente do primeiro."],
  "PT639-FND-039":["Toma uma posição clara e desenvolve um argumento que a sustente.","Considera um contra-argumento e responde-lhe."],
  "PT639-FND-029":["Toma uma posição clara que tem em conta a eficiência e a proteção de dados.","Fundamenta a posição com razões ou exemplos pertinentes."],
  "PT639-FND-040":["Toma uma posição clara e desenvolve uma razão que a sustente.","Apresenta um exemplo pertinente e liga-o à posição."],
  "PT639-FND-060":["Toma uma posição clara e pondera vantagens ou riscos das avaliações públicas.","Apresenta um exemplo pertinente e liga-o à posição."],

  // ---------- Mini-exames ----------
  "PT639-PASSAGE-10-LEITURA-001-Q3":["Explica que cada mapa seleciona uma realidade, como transportes, ruído ou árvores, conforme o seu objetivo.","Explica que aquilo que o mapa mostra ou omite muda a forma como vemos o território."],
  "PT639-PASSAGE-10-LIT-001-Q3":["Explica que, enquanto o vaso está à janela, Rui mal pensa em quem cuida dele.","Explica que, quando o vaso desaparece, a ausência o faz dar conta de quem ali vivia."],
  "PT639-PASSAGE-10-LEITURA-002-Q3":["Explica o que permaneceu: o banco é o mesmo, não foi substituído.","Explica o que mudou: o novo lugar e a nova orientação deram-lhe outros usos."],
  "PT639-PASSAGE-10-LIT-002-Q3":["Explica que a sucessão dos dias mostra Helena a adiar a abertura da carta.","Explica que a espera torna mais tenso o momento em que abre o envelope."],
  "PT639-PASSAGE-11-LEITURA-001-Q3":["Explica a responsabilidade de quem discorda: indicar o problema e fundamentá-lo.","Explica a responsabilidade de quem propõe: aceitar perguntas difíceis sem as ver como ataques."],
  "PT639-PASSAGE-11-LIT-001-Q3":["Explica que, no início, Tomás aceita a imagem de um bisavô severo que nunca falhava.","Explica que, depois da carta, passa a vê-lo como alguém que também podia falhar."],
  "PT639-PASSAGE-11-LEITURA-002-Q3":["Explica que os exemplos podiam levar a pensar que medir é prejudicial.","Explica que a frase corrige essa ideia: o problema é confundir a medida com o objetivo."],
  "PT639-PASSAGE-11-LIT-002-Q3":["Explica que, pelo olhar de Miguel, a porta fechada tornou a sala um lugar misterioso.","Explica que, ao entrar, Miguel vê uma sala comum, diferente da que imaginara."],
  "PT639-PASSAGE-LEITURA-001-Q3":["Explica o ponto de partida: a praça era um lugar de passagem, sem condições para ficar.","Explica como a intervenção e os seus efeitos conduzem à ideia final: permitir ficar também melhora a cidade."],
  "PT639-PASSAGE-LIT-001-Q2":["Explica que a casa guarda as memórias da família e parte da identidade de Inês.","Explica que Inês decidiu vendê-la por razões práticas, mas lhe custa separar-se dela."],
  "PT639-PASSAGE-LEITURA-002-Q3":["Explica que, no início, consumir é substituir depressa o que avaria.","Explica que, no fim, consumir passa a incluir cuidado, conhecimento e escolha."],
  "PT639-PASSAGE-LIT-002-Q3":["Explica que acompanhamos as memórias de Marta, que dão valor afetivo à luz do corredor.","Explica que, na última frase, Marta percebe que adiava aceitar a ausência da avó."],
  "PT639-PASSAGE-LEITURA-003-Q3":["Explica o ponto de partida: responder depressa era visto como sinal de eficiência.","Explica como a experiência das equipas que limitam as notificações conduz à pergunta final."],
  "PT639-PASSAGE-LIT-003-Q3":["Explica o gesto final: Leonor continua o caderno sem apagar nem corrigir o passado.","Relaciona o gesto com duas etapas anteriores, como a estranheza ao ler e a decisão de não corrigir."],

  // ---------- Exames Completos ----------
  "PT639-FULL-G1-Q1":["Explica que, pela perceção de Leonor, sabemos o que ela dissera ao irmão: a mudança seria boa.","Explica que o que sente depois contradiz essas palavras, como mostram a demora no cais ou o bilhete guardado."],
  "PT639-FULL-G1-Q2":["Explica que, depois da partida, Leonor deixa de se reconhecer nas palavras que dissera ao irmão.","Relaciona essa mudança com dois sinais, como demorar-se no cais ou não deitar fora o bilhete."],
  "PT639-FULL-G1-Q4":["Explica a afirmação: recordar não é o mesmo que querer regressar.","Relaciona-a com Rui, que para diante da escola sem desejar voltar à infância."],
  "PT639-FULL-G1-Q5":["Explica o valor simbólico da janela iluminada: um sinal que acolhe a memória.","Explica como a janela liga o presente de Rui à infância, sem o fazer desejar o regresso."],
  "PT639-FULL-G1-Q7":["Identifica a obra e desenvolve um momento ou aspeto que mostre a mudança, a perda ou o conflito.","Desenvolve um segundo momento ou aspeto, diferente do primeiro, e liga-o ao tema."],
  "PT639-FULL2-G1-Q1":["Explica o passado: a infância vivida com espontaneidade, sem perguntas.","Explica o presente: o saber e as perguntas impedem o sujeito de agir."],
  "PT639-FULL2-G1-Q2":["Explica a metáfora: pensar deixa ver a realidade, mas impede o contacto com ela.","Relaciona-a com o desejo de voltar a ser o menino que vivia sem pensar."],
  "PT639-FULL2-G1-Q4":["Explica o que uma didascália revela de Tomás e que as falas dele escondem.","Explica o que uma segunda didascália revela, diferente da primeira."],
  "PT639-FULL2-G1-Q5":["Explica a fala: Tomás está contente e, ao mesmo tempo, sofre com a partida da filha.","Explica que a fala esclarece a ironia ou a reticência anteriores de Tomás."],
  "PT639-FULL2-G1-Q7":["Identifica a obra e desenvolve um aspeto que mostre a crítica social.","Desenvolve um segundo aspeto, diferente do primeiro, e liga-o à crítica."]
};

export const PORTUGUESE_ANSWER_TOPICS=Object.freeze(TOPICS);

export function withPortugueseAnswerTopics(items){
  return items.map(item=>TOPICS[item.id]?{...item,answerTopics:TOPICS[item.id]}:item);
}
