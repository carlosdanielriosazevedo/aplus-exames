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
| Só erros de tipo 1 (cálculo numérico, dado mal copiado ou arredondado, conversão de unidades feita mas errada), quantos forem | −1 ponto |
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
| Outro método certo | vale o mesmo; as etapas que ele dispensa contam como feitas |

Só descontam os erros das etapas que não valem zero.

## Como a app confirma o processo

- `app/data/physicsChemistryProblemModels.js`: um modelo por problema, com os dados do enunciado, as fórmulas de cada etapa, os nomes das grandezas e os resultados que o enunciado pede. É a política de correção e entra na impressão digital do item.
- `app/lib/physicsProcess.js`: uma relação por letras é certa se for verdadeira para vários valores dos dados. Uma conta é certa se for a da fórmula com os números que o aluno lá pôs, e se as operações também forem as da fórmula: «18/(6/4)» dá 12, como 18−6, mas só por acaso. Não há listas de frases aceites.
- `app/lib/physicsDerivation.js`: segue a resolução inteira, por qualquer caminho. Identifica cada número (um dado, um resultado a que o aluno já chegou ou uma constante) e refaz a conta com outros dados. Se continuar a dar a grandeza pedida, o método é certo em geral, mesmo que não esteja no modelo: massa de um átomo, fator de diluição, trabalho e energia, regra de três, equações. Um número que não se identifica não prova nada.
- `app/lib/physicsWriting.js` e `app/lib/physicsUnits.js`: números, potências de dez e unidades como se escrevem num telemóvel.
- `app/lib/physicsChemistryStepwiseGrader.js`: aplica as regras de cima e escreve as mensagens.

O processo de uma etapa pode estar escrito noutra caixa: a resolução é uma só.

Numa linha escrita no telemóvel esquecem-se os parênteses. «5−1/2=2» lê-se (5−1)/2, mas só porque o aluno chega a esse valor.

Só se desconta o que se prova por cálculo. O que a app não lê fica «por rever»: a etapa não tem pontos, as outras ficam confirmadas (`confirmedPoints`) e, no Exame Completo, contam esses. Um problema com uma etapa por rever não entra como evidência no Progresso.

## Decisões onde os critérios deixam margem

- Um número que não é de lado nenhum, no lugar de um dado, conta como dado mal copiado (tipo 1). Um dado no lugar de outro conta como expressão errada ou, com a relação certa escrita, como erro de tipo 2.
- Dois valores diferentes para a mesma grandeza (`n=…=0,02` e, no resultado, 0,2) contam como um erro de tipo 1.
- Contagens (`átomos`, `moléculas`) não precisam de unidade. Num rendimento com o valor certo em percentagem, não escrever `%` não desconta.

## Limites

- Uma explicação só por palavras («conservação do soluto por proporção») fica por rever. O mesmo para uma proporção em frase («0,08 mol em 1 L, em 0,25 L há 0,02 mol»).
- Um caminho diferente com um erro de método fica por rever: a app não sabe quanto vale a parte certa. Um erro de cálculo nesse caminho já desconta como no exame.
- «v=√36» conta como certo: pode ser 2×36/2,0 feito de cabeça, e não só √W.
- Nenhum dos 18 enunciados exige um método. Se algum passar a exigir, falta verificar se o aluno o cumpriu: no exame, a resposta ou a etapa que não respeite a instrução vale zero (situação 3).

## Medidas

Cada leva foi escrita antes de ser experimentada; a percentagem é a das resoluções certas com a cotação toda. Depois de medida, serviu para corrigir o leitor.

| Leva | Resoluções certas | Versão de 2026-12-31 | À primeira, em 2027-01-02 | Depois das correções |
|---|---|---|---|---|
| 1, outros métodos | 57 | 63 % | (serviu para construir) | 98 % |
| 2, equações, frases, regras de três | 72 | 78 % | 83 % | 100 % |
| 3, escrita de calculadora, operações por extenso | 57 | 79 % | 89 % | 100 % |
| 4, igualdades sem separação, parênteses esquecidos | 54 | 65 % | 74 % | 96 % |

Na leva 1, a que falta perde 2 pontos como no exame (o enunciado pede joule e a resposta vem em kJ). Na leva 4, as duas que faltam ficam por rever.

Com erro: 99 resoluções cotadas à mão pelos critérios antes de correr. 88 têm a mesma cotação, 11 ficam por rever, nenhuma recebe a mais nem a menos. À primeira, 5 recebiam a mais. Duas cotações minhas estavam erradas, e a app também: uma conversão de unidades feita, mas errada, é um erro de tipo 1, e não de tipo 2. Corrigidas pelo texto oficial.

Contas erradas que dão o valor certo por acaso, geradas ao acaso com os números de cada enunciado: a versão de 2026-12-31 aceitava 104 de 965; agora só as variantes de «√36».

## Provas

- `tests/fixtures/physicsSolutions.mjs`: 284 resoluções certas escritas à mão (237 por outros métodos ou com outras escritas), 200 com erro cotadas à mão pelos critérios e mais de 200 textos que não são o processo.
- `tests/fixtures/fqaAcceptedRelations.json`: as 315 relações que a app aceitava até 2026-12-31.
- `tests/unit/physicsDerivation.test.mjs`: os outros métodos, e centenas de contas erradas que dão o valor certo por acaso.
- `tests/unit/physicsProcess.test.mjs` e `tests/unit/physicsStepMarks.test.mjs`: os modelos dão as respostas dos itens; 1500 resoluções certas em notações ao acaso valem a cotação toda.
