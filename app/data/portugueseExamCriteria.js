// Regras de classificação das respostas abertas da prova 639 (2026), por palavras nossas. Fontes, regras e
// limites em docs/PORTUGUESE_639_GRADING.md. Os textos e as tabelas oficiais não se copiam.
//
// Servem para o aluno corrigir a sua resposta como quem corrige o exame. A app não lhe dá nota.

// Correção linguística: cada erro do tipo B pesa como dois do tipo A. [peso máximo, pontos que restam].
// Acima do último peso, zero.
export const TYPE_B_WEIGHT=2;
export const LANGUAGE_SCALES=Object.freeze({
  3:[[1,3],[2,2],[3,1]],
  2:[[1,2],[3,1]],
  14:[[2,14],[5,11],[8,8],[11,5],[14,2]]
});
// Duas exceções a essa conta (vistas nas tabelas da prova, na época especial de 2026): a partir de 1 erro do
// tipo B, na cotação de 2 pontos, e de 6, na de 14, um só erro do tipo A dá zero.
export const TYPE_B_ALONE=Object.freeze({2:1,14:6});

export const LANGUAGE_ERRORS=Object.freeze([
  {id:"a",label:"Erros do tipo A",text:"Pontuação claramente errada, ortografia e acentos, maiúsculas, palavras mal divididas no fim da linha, formas mal flexionadas, citações e títulos mal assinalados.",example:"«O Rui, saiu» (vírgula entre o sujeito e o verbo); «à muito tempo», em vez de «há»."},
  {id:"b",label:"Erros do tipo B",text:"Frases mal construídas e palavras usadas com um sentido que não têm.",example:"«as pessoas que gosta de ler» (falta de concordância); «um perigo eminente», em vez de «iminente»."}
]);

const language=points=>({id:"correcao-linguistica",kind:"errors",label:"Correção linguística",points,focus:"Rever a pontuação, a ortografia e a construção das frases"});
const levels=(...rows)=>rows.map(([points,text])=>({points,text}));

// Grupo III. O exame tem pedido um destes dois géneros: apreciação crítica (1.ª fase de 2026) ou texto de
// opinião (2.ª fase e época especial). A exposição não tem saído neste grupo: adapta-se com a mesma
// lógica (dois aspetos, cada um concretizado).
// «requirements» é o que o enunciado do exame diz que o texto tem de ter, por palavras nossas. A ordem é
// a do Treino.
export const WRITING_GENRES=Object.freeze([
  {id:"opiniao",label:"Texto de opinião",requirements:[
    "o teu ponto de vista sobre o tema, dito com clareza;",
    "dois argumentos diferentes, cada um com um exemplo que o mostre;",
    "juízos de valor: o que achas justo, útil, perigoso…;",
    "uma conclusão que feche o que defendeste."
  ]},
  {id:"apreciacao",label:"Apreciação crítica",requirements:[
    "uma descrição da imagem, com os elementos que mais contam;",
    "um comentário crítico apoiado em, pelo menos, três aspetos da imagem;",
    "juízos de valor: o que resulta, o que emociona, o que não convence…;",
    "uma conclusão que feche o que comentaste."
  ]},
  {id:"exposicao",label:"Texto expositivo",note:"No exame, o Grupo III tem pedido texto de opinião ou apreciação crítica. A exposição sai no Grupo I, mais curta.",requirements:[
    "uma apresentação do tema;",
    "pelo menos dois aspetos, cada um explicado com informação concreta;",
    "um tom neutro, sem a tua opinião;",
    "uma conclusão que feche o que explicaste."
  ]}
]);
const GENRES={
  apreciacao:{
    levels:levels(
      [10,"Descreve a imagem com os elementos que mais contam, comenta três ou mais aspetos diferentes, com juízos de valor, e fecha com uma conclusão a condizer."],
      [8,"Comenta só dois aspetos, com tudo o resto feito; ou comenta três, com uma ou duas falhas no resto (descrição, juízos de valor, conclusão)."],
      [5,"Comenta só um aspeto, com tudo o resto feito; ou comenta dois, com uma ou duas falhas no resto."],
      [3,"Falha em quase todos estes pontos, ou mistura a apreciação com outro género."]
    ),
    none:"Não é uma apreciação crítica."
  },
  opiniao:{
    levels:levels(
      [10,"Defende um ponto de vista claro com dois ou mais argumentos, cada um com um exemplo, aprecia o tema e fecha com uma conclusão a condizer."],
      [8,"Tem dois argumentos, mas só um com exemplo; ou os dois com exemplo e uma ou duas falhas no resto (ponto de vista, apreciação, conclusão)."],
      [5,"Tem só um argumento, com exemplo; ou dois, só um com exemplo, e uma ou duas falhas no resto."],
      [3,"Falha em quase todos estes pontos, ou mistura a opinião com outro género."]
    ),
    none:"Não é um texto de opinião."
  },
  exposicao:{
    levels:levels(
      [10,"Apresenta o tema, explica dois ou mais aspetos, cada um com informação concreta, em tom neutro, e fecha com uma conclusão a condizer."],
      [8,"Explica dois aspetos, mas só um com informação concreta; ou os dois com informação concreta e uma ou duas falhas no resto (apresentação, tom, conclusão)."],
      [5,"Explica só um aspeto, com informação concreta; ou dois, só um com informação concreta, e uma ou duas falhas no resto."],
      [3,"Falha em quase todos estes pontos, ou mistura a exposição com outro género."]
    ),
    none:"Não é um texto expositivo."
  }
};
export const PORTUGUESE_EXAM_GRIDS=Object.freeze({
  // Grupo I, itens 1, 2, 4 e 5.
  resposta:{maxPoints:13,parameters:[
    {id:"conteudo-discurso",kind:"topics",label:"Conteúdo e estruturação do discurso",points:10,linking:true,levels:levels(
      [10,"Os dois tópicos explicados e as ideias bem ligadas."],
      [8,"Os dois tópicos explicados, mas mal ligados; ou um explicado e outro com falhas, bem ligados."],
      [6,"Um explicado e outro com falhas, mal ligados; ou os dois com falhas, bem ligados; ou só um, explicado e bem construído."],
      [4,"Os dois com falhas e mal ligados; ou só um, explicado mas mal construído."],
      [2,"Só um tópico, e com falhas."]
    )},
    language(3)
  ]},
  // Grupo I, item 7.
  exposicao:{maxPoints:13,parameters:[
    {id:"conteudo",kind:"topics",label:"Conteúdo",points:8,levels:levels(
      [8,"Os dois tópicos explicados."],
      [6,"Um explicado e outro com falhas."],
      [4,"Os dois com falhas; ou só um, explicado."],
      [2,"Só um tópico, e com falhas."]
    )},
    {id:"estruturacao",kind:"levels",label:"Estruturação do discurso",points:3,focus:"Dar ao texto introdução, desenvolvimento e conclusão em proporção",levels:levels(
      [3,"Tem introdução, desenvolvimento e conclusão em proporção, com as ideias bem ligadas."],
      [2,"Tem estrutura, mas com partes desequilibradas ou falhas de ligação que não atrapalham a leitura."],
      [1,"Faltam partes, ou as falhas de ligação atrapalham a leitura."]
    ),none:"Não se reconhece nenhuma estrutura."},
    language(2)
  ]},
  // Grupo III.
  texto:{maxPoints:44,parameters:[
    {id:"genero-formato",kind:"levels",label:"Género e formato",points:10,focus:"Respeitar o género pedido",genres:GENRES},
    {id:"tema-pertinencia",kind:"levels",label:"Tema e pertinência",points:10,focus:"Tratar sempre o tema, com ideias pertinentes",levels:levels(
      [10,"Trata sempre o tema, com ideias variadas e pertinentes que avançam com lógica, e usa vocabulário adequado."],
      [8,"Trata o tema, com uma ou outra ideia que convence menos; ou desvia-se um pouco, mas as ideias convencem."],
      [5,"Desvia-se um pouco e há ideias que não convencem; ou trata o tema, mas quase sempre sem convencer."],
      [3,"Desvia-se muito do tema e diz pouco que interesse para ele."]
    ),none:"Não trata o tema."},
    {id:"organizacao-coesao",kind:"levels",label:"Organização e coesão",points:10,focus:"Organizar o texto e ligar as ideias",levels:levels(
      [10,"Tem introdução, desenvolvimento e conclusão em proporção, parágrafos bem marcados, ideias ligadas e referências sempre claras."],
      [8,"Tem uma ou outra falha num ou dois desses aspetos."],
      [5,"Tem uma ou outra falha em três ou mais desses aspetos; ou falhas sérias num ou dois."],
      [3,"Está mal organizado, com poucas ligações ou com ligações erradas."]
    ),none:"Não se reconhece nenhuma organização."},
    language(14)
  ]}
});

// Extensão do texto do Grupo III. As respostas do Grupo I não têm limite de palavras no exame.
export const LENGTH_RULES=Object.freeze({pointsPerWord:1,maxDeduction:5,zeroBelow:80});
