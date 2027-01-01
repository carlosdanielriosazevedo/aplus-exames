# Física e Química A: correção dos problemas de cálculo

Ordem do product owner (2026-12-31): os critérios de correção da app devem ser o mais parecidos possível com os do exame nacional. Este documento diz que regras a app aplica aos problemas por etapas, de onde vêm e o que fica de fora.

Fonte: critérios gerais e específicos da prova 715 de 2026, [1.ª fase](https://iave.pt/wp-content/uploads/2026/06/EX-FQA715-F1-2026-CC-VT_net.pdf) e [2.ª fase](https://eduqa.pt/wp-content/uploads/2026/08/EX-FQA715-F2-2026-CC-VD_net.pdf). As regras estão aqui por palavras nossas; os textos oficiais não se copiam.

## Cotações

| Item | Pontos |
|---|---|
| Problema de cálculo | 12 |
| Explicação escrita | 10 (sem nota na app) |
| Item de seleção | 10 |
| Obrigatórios do Exame Completo | 160 = 5 problemas × 12 + 10 itens × 10 |
| Opcionais | 40 = os 4 melhores de 8, a 10 pontos |

## Regras

Cada etapa vale a cotação toda ou zero. Os erros descontam uma só vez, no fim, ao total.

| Situação | O que acontece |
|---|---|
| Só erros de tipo 1 (cálculo numérico, dado mal copiado ou arredondado), quantos forem | −1 ponto |
| Um erro de tipo 2 (relação mal transformada, unidade em falta ou errada num resultado pedido, conversão em falta) | −2 pontos |
| Mais do que um erro de tipo 2 | −4 pontos |
| Várias conversões em falta | contam como um só erro |
| Só o resultado final | 0 |
| Etapa sem cálculos | 0, exceto se tiver a relação por letras **e** o resultado certo |
| Expressão que não é a da grandeza | 0 na etapa; as seguintes contam com o valor obtido |
| Etapa em falta | 0 nela e nas que dela dependem; se o valor certo aparecer na etapa seguinte, essa conta |
| Valor sem significado físico (rendimento acima de 100 %, velocidade maior do que a da luz) | 0 na etapa em que é obtido e nas que o usam |
| Valor intermédio por escrever | não desconta se a resolução continuar; se ficar por aí, é um erro de tipo 2 |
| Unidade em falta ou errada num resultado intermédio | não desconta |
| Outra unidade certa no resultado | não desconta, exceto se o enunciado disser qual quer |
| Arredondamento e algarismos significativos do resultado | não descontam |
| Outro método certo | aceite; se a app não o conseguir ler, fica por rever |

Só descontam os erros das etapas que não valem zero.

## Como a app confirma o processo

- `app/data/physicsChemistryProblemModels.js`: um modelo por problema, com os dados do enunciado, as fórmulas de cada etapa, os nomes das grandezas e os resultados que o enunciado pede. É a política de correção e entra na impressão digital do item.
- `app/lib/physicsProcess.js`: uma relação por letras é certa se for verdadeira para vários valores dos dados. Uma conta é certa se for a da fórmula com os números que o aluno lá pôs. Não há listas de frases aceites.
- `app/lib/physicsWriting.js` e `app/lib/physicsUnits.js`: números, potências de dez e unidades como se escrevem num telemóvel.
- `app/lib/physicsChemistryStepwiseGrader.js`: aplica as regras de cima e escreve as mensagens.

O processo de uma etapa pode estar escrito noutra caixa: a resolução é uma só.

Só se desconta o que se prova por cálculo. O que a app não lê fica «por rever»: a etapa não tem pontos, as outras ficam confirmadas (`confirmedPoints`) e, no Exame Completo, contam esses. Um problema com uma etapa por rever não entra como evidência no Progresso.

## Decisões onde os critérios deixam margem

- Um número que não é de lado nenhum, no lugar de um dado, conta como dado mal copiado (tipo 1). Um dado no lugar de outro conta como expressão errada ou, com a relação certa escrita, como erro de tipo 2.
- Dois valores diferentes para a mesma grandeza (`n=…=0,02` e, no resultado, 0,2) contam como um erro de tipo 1.
- Contagens (`átomos`, `moléculas`) não precisam de unidade. Num rendimento com o valor certo em percentagem, não escrever `%` não desconta.

## Limites

- Uma explicação só por palavras («conservação do soluto por proporção») fica por rever.
- Um método certo que não esteja no modelo fica por rever, mesmo com o resultado certo.
- Não se verifica se o aluno cumpriu uma instrução sobre o método («usando o teorema da energia cinética»).

## Provas

- `tests/fixtures/physicsSolutions.mjs`: 47 resoluções certas escritas à mão, 98 com erro cotadas à mão pelos critérios e mais de 200 textos que não são o processo.
- `tests/fixtures/fqaAcceptedRelations.json`: as 315 relações que a app aceitava até 2026-12-31.
- `tests/unit/physicsProcess.test.mjs` e `tests/unit/physicsStepMarks.test.mjs`: os modelos dão as respostas dos itens; 1500 resoluções certas em notações ao acaso valem a cotação toda.
