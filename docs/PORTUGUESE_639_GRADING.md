# Português: grelha de correção das respostas abertas

Ordem do product owner (2026-12-31): os critérios de correção da app devem ser o mais parecidos possível com os do exame nacional. Este documento diz com que grelha o aluno corrige as respostas abertas, de onde vem e o que fica de fora.

A app continua a não dar nota a estas respostas (decisões de 2026-12-06 e 2026-12-14). Muda a grelha: o aluno passa a corrigir-se como quem corrige o exame.

Fontes: critérios da prova 639 de 2026, [1.ª fase](https://eduqa.pt/wp-content/uploads/2026/07/portugues_prova_639_cc.pdf), [2.ª fase](https://eduqa.pt/wp-content/uploads/2026/07/EX-Port639-F2-2026-CC-VD_net.pdf) e [época especial](https://eduqa.pt/wp-content/uploads/2026/09/portugues_prova_639_ee_2026_v1_v2_vadp_cc.pdf), e [regras gerais de classificação](https://iave.pt/wp-content/uploads/2026/04/IR-TC-CC-EX-Port639-2026.pdf). As regras estão aqui por palavras nossas; os textos e as tabelas oficiais não se copiam.

## Três grelhas, conforme o tipo de resposta

| Grelha | No exame | Na app | Parâmetros (pontos) |
|---|---|---|---|
| `resposta` | Grupo I, itens 1, 2, 4 e 5 | 58 respostas restritas | Conteúdo e estruturação do discurso (10), correção linguística (3) |
| `exposicao` | Grupo I, item 7 | 2 exposições dos Exames Completos e 11 textos curtos de Escrita (80 a 150 palavras) | Conteúdo (8), estruturação do discurso (3), correção linguística (2) |
| `texto` | Grupo III | 15 textos longos | Género e formato (10), tema e pertinência (10), organização e coesão (10), correção linguística (14) |

## Conteúdo

Cada resposta restrita tem dois tópicos (`app/data/portugueseAnswerTopics.js`). O aluno diz, em cada um, se está explicado, com falhas ou em falta. Na grelha `resposta`, diz também se as ideias estão bem ligadas.

| Tópicos | `resposta`, bem ligados | `resposta`, mal ligados | `exposicao` |
|---|---|---|---|
| Os dois explicados | 10 | 8 | 8 |
| Um explicado, outro com falhas | 8 | 6 | 6 |
| Os dois com falhas | 6 | 4 | 4 |
| Só um, explicado | 6 | 4 | 4 |
| Só um, com falhas | 2 | 2 | 2 |

Outras formas válidas de dizer o mesmo contam. Em dúvida entre dois níveis, vale o mais alto. A app diz as duas coisas ao aluno.

## Correção linguística

- **Tipo A:** pontuação claramente errada, ortografia, maiúsculas, translineação, morfologia, citações e títulos mal assinalados.
- **Tipo B:** sintaxe e palavras usadas com um sentido que não têm.
- O mesmo erro na mesma palavra conta uma vez.

O aluno conta os erros. A tabela do exame cruza os dois tipos; a app usa uma conta que dá o mesmo resultado (erros A + 2 × erros B), com duas exceções.

| Cotação | Pontos que restam, conforme essa soma |
|---|---|
| 3 | até 1 → 3; 2 → 2; 3 → 1; mais → 0 |
| 2 | até 1 → 2; 2 ou 3 → 1; mais → 0. **Exceção:** 1 erro B com algum erro A → 0 |
| 14 | até 2 → 14; até 5 → 11; até 8 → 8; até 11 → 5; até 14 → 2; mais → 0. **Exceção:** 6 erros B com algum erro A → 0 |

## Texto longo

- Género e formato, tema e pertinência, e organização e coesão têm quatro níveis: 10, 8, 5 e 3 pontos.
- **Três géneros** (`textGenre` no item, `WRITING_GENRES` em `app/data/portugueseExamCriteria.js`). O exame tem pedido um dos dois primeiros: apreciação crítica na 1.ª fase de 2026, texto de opinião na 2.ª fase e na época especial. [O conselho científico](https://eduqa.pt/wp-content/uploads/2026/06/Parecer-do-CC_Prova-639.pdf) confirma que têm sido estes dois.

| Género | O que o texto tem de ter | Nível mais alto em «Género e formato» |
|---|---|---|
| Texto de opinião | Ponto de vista, dois argumentos com um exemplo cada um, juízos de valor, conclusão | Tudo isso |
| Apreciação crítica | Descrição da imagem, comentário com três aspetos, juízos de valor, conclusão | Tudo isso |
| Texto expositivo | Apresentação do tema, dois aspetos com informação concreta, tom neutro, conclusão | Tudo isso |

- O aluno vê essa lista junto do enunciado, como no exame.
- **200 a 350 palavras** em todas as propostas, o limite do exame.
- **Extensão:** cada palavra a mais ou a menos do que o pedido desconta 1 ponto, até 5. Com menos de 80 palavras, o texto vale zero. A app conta as palavras; uma palavra é o que está entre dois espaços.
- As respostas do Grupo I não têm limite de palavras no exame. Os limites da app nesses itens são um objetivo de treino, e a app di-lo.

## Formatos de seleção do Grupo I

Os itens 3 e 6 do Grupo I dos Exames Completos têm os formatos da prova (`app/lib/portugueseSelection.js`). São corrigidos pela app.

| Item | Formato | Vale |
|---|---|---|
| 3 | Completar um texto: dois espaços, três opções em cada um | 13 com os dois certos; se não, zero |
| 6 | Escolher três afirmações em cinco | 13 com as três certas; se não, zero |

Os critérios não preveem pontos por partes nestes itens. Os dois são opcionais: contam os três melhores dos cinco opcionais.

## Quando vale zero

- `resposta`: sem nenhum tópico, a correção linguística também vale zero.
- `texto`: zero no género ou no tema dá zero ao texto todo.
- `exposicao`: os critérios do item 7 não dizem o mesmo, por isso a app não aplica a regra.

## O que a app faz com as escolhas do aluno

- Diz a que nível do exame correspondem («No exame: nível 4 de 5») e o que falta: nos tópicos, o que acrescentar; nos níveis, o que o mais alto pede.
- «Quanto vale no exame» mostra a tabela e marca a linha das escolhas.
- Não soma pontos, não os guarda e não mostra uma nota. A autoavaliação não conta para o Domínio, as percentagens, o XP, o ranking nem a nota dos exames.
- Guarda o estado de cada parâmetro, para escolher o treino seguinte e para a memória de escrita. O foco de uma missão usa nomes gerais («Explicar bem cada aspeto pedido»): o texto do tópico diria a resposta de uma pergunta que ainda vai aparecer.
- Uma autoavaliação feita com uma grelha anterior não serve nesta: a resposta fica e os critérios voltam a ficar por avaliar.

## Decisões onde os critérios deixam margem

- **Apoio no texto.** Se o enunciado manda apoiar a resposta em elementos do texto, um tópico sem esse apoio tem falhas.
- **Textos curtos de Escrita.** Não há este formato no exame. Usam a grelha do item 7, a mais próxima.
- **Exposição no Grupo III.** Em 2026 saíram a apreciação crítica (1.ª fase) e o texto de opinião (2.ª fase e época especial). Quatro textos longos do banco pedem uma exposição: os níveis do género seguem a mesma lógica, com aspetos em vez de argumentos. A app diz ao aluno que esse género não tem saído no Grupo III.
- **Acertar uma parte dos itens 3 e 6.** Os critérios só dão a chave e a cotação. Pela regra geral dos itens de seleção, sem níveis previstos só a resposta certa pontua.
- **As duas exceções da correção linguística.** Vistas na página, e não só no texto extraído do PDF: nas tabelas da época especial de 2026 (páginas 12 e 15), essas células estão fora da tabela, e fora da tabela o parâmetro vale zero.

## Limites

- Quem avalia é o aluno: a app não confirma se o tópico está mesmo explicado nem encontra os erros de português.
- Os tópicos resumem as respostas de referência. Foram escritos e revistos pela mesma IA: falta a segunda revisão por outra IA.
- Os textos de referência, as quatro imagens e os itens 3 e 6 do Grupo I, de 2027-01-02, também esperam a segunda revisão por outra IA.
- Há uma só apreciação crítica por ano de escolaridade, mais uma no Modelo 2.

## Treinar o Grupo III

- **Entrada:** Treino Livre → Escrita → «Texto longo · Grupo III do exame» → género. Uma sessão é um só texto. Primeiro aparecem as propostas que o aluno ainda não fez.
- **Referência:** cada parágrafo do texto de referência diz o que faz («1.º argumento, com exemplo»), para o aluno reconhecer a estrutura que a grelha pede (`referenceParts`).
- **Imagens:** quatro cartoons originais, em `public/portugues/`, com uma descrição para quem não as vê.
- **Exames Completos:** o Modelo 1 pede um texto de opinião e o Modelo 2, uma apreciação crítica.
- **Provas já começadas:** quem tinha um Exame Completo a meio a 2027-01-02 continua com as perguntas antigas (`previousVersion` nos ficheiros dos modelos).

## Onde está

- `app/data/portugueseExamCriteria.js`: as regras e os níveis.
- `app/data/portugueseAnswerTopics.js`: os dois tópicos de cada resposta. Mudar um tópico exige nova revisão no registo `content/reviews/ai/portuguese.json`.
- `app/lib/portugueseExamGrid.js`: o que as escolhas valem.
- `app/components/PortugueseExamGrid.js`: o ecrã, igual nas missões e nos exames.
- `app/components/PortugueseTaskParts.js`: a imagem, a lista do que o texto tem de ter, o texto de referência por partes e os dois formatos de seleção.

As grelhas antigas (`rubric`, `app/data/portugueseRubrics.js`) só servem as auditorias do corretor automático, que está desligado. O aluno já não as vê.

## Provas

- `tests/unit/portugueseExamGrid.test.mjs`: as combinações de tópicos, as três escalas de erros, as regras do zero e da extensão, e os dois tópicos de todas as respostas.
- `tests/unit/portugueseExamFormats.test.mjs`: os dois formatos de seleção, as provas já começadas e as imagens.
- `tests/browser/portuguese-self-assessment.spec.mjs`: missão com pausa a meio, resposta do Grupo I e texto do Grupo III.
- `tests/browser/portuguese-grupo-iii.spec.mjs`: treinar um texto longo, responder aos dois formatos e continuar uma prova antiga.
