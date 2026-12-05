# Triagem da segunda revisão do Modelo 2

Este documento responde a `segunda-revisao-ia-resultado-modelo2.md` (PR #548, Codex, 2026-12-05). A revisão abrangeu 30 perguntas e reportou 40 problemas, 5 deles graves. Cada caso foi reproduzido com a resposta exata do revisor, antes e depois da correção:

- FQ A: `tests/unit/physicsChemistrySecondReviewModel2.test.mjs` e `tests/unit/physicsChemistryStepwiseBankReview.test.mjs`.
- Matemática A: `tests/unit/mathSecondReviewModel2.test.mjs`.
- Português: `tests/unit/portugueseFullExamModel2.test.mjs`.

Com o código anterior, os testes de FQ A falham em 13 de 14 casos e os de Matemática A falham nos 18.

## Resultado

| Estado | Pontos |
| --- | --- |
| Confirmado e corrigido | 1–36, 38, 39 |
| Corrigido sem verificar a fonte oficial | 37, que deixou de depender da notação |
| Por verificar | 40, porque os sites do IAVE, da eduqa.pt e da DGE estão bloqueados no ambiente de trabalho |

**Critério de aceitação:** FQ A teve 4 problemas graves confirmados (12, 14, 15 e 16). O limite em `segunda-revisao-ia.md` é 3, por isso repetiu-se a revisão do tema afetado. A causa estava no corretor partilhado, e não só nos 4 itens. Por isso, reviram-se as políticas de correção dos 18 itens por etapas de FQ A, 14 do banco e 4 do Modelo 2. O teste `physicsChemistryStepwiseBankReview.test.mjs` aplica as sondas do revisor a todos esses itens.

## FQ A (pontos 9–20)

| N.º | Correção |
| --- | --- |
| 9 | O enunciado diz «quantidade de matéria de água». |
| 10 | A contagem de entidades aceita o campo de unidade vazio ou «átomos (de H)», porque a unidade SI é 1. Uma unidade errada continua a ser erro de tipo 2. A etapa passa a chamar-se «Número de átomos de hidrogénio (H)». A mesma regra aplica-se a FQA-C-ELEM-01. |
| 11 | O corretor normaliza `N_A`, `NA`, `n×N_A` e `n·NA` para a mesma forma. |
| 12 | O enunciado pede o rendimento «em percentagem». Um rendimento escrito como razão (0,836) é um erro de apresentação de tipo 2 (−2), e não um erro de cálculo. Com «%», 0,836 continua a ser erro de cálculo. |
| 13 | Os dados passam a ser 5,00×10² W e 1,00×10² s. |
| 14 | `validRange:[0,100]` no rendimento: um resultado sem significado físico não recebe crédito de propagação e a etapa vale 0. A mesma regra aplica-se a FQA-W3-C-EQ-01. |
| 15 | Sai «Ec=Ep» das relações aceites e entram Ec,f=Epg,i=mgh, ΔEc=−ΔEpg e ΔEm=0. Uma cadeia de igualdades que termina num valor diferente do resultado fica «por rever», como contradição. |
| 16 | Causa sistémica: as relações eram reconhecidas por «contém / está contido». Passam a ser comparadas membro a membro, separados por «=», depois de dividir a resolução em orações. Um fator a mais deixa de coincidir. A multiplicação explícita (×) e a implícita são equivalentes. |
| 17 | `requires` passa a funcionar. Kc só tem crédito se as concentrações foram determinadas antes ou se foram substituídas na própria etapa. Só a expressão literal com o valor dá 0. |
| 18 | O corretor converte kJ, mol m⁻³ e outras unidades compatíveis antes de comparar. Uma unidade incompatível numa grandeza pedida, como W numa energia, é erro de tipo 2. |
| 19 | A propagação passa a recalcular cada etapa com os valores que o aluno obteve antes, em várias etapas («expression» com várias fontes): η a partir de Q e E, Ec a partir de v, [N₂] e [H₂] a partir de [NH₃], e Kc a partir das três concentrações. |
| 20 | Um símbolo isolado já não coincide com uma relação aceite e fica «por rever». |

**Revisão do banco de FQ A:**
- FQA-C-ENE-01: sai «Ec=36», que era só o resultado.
- FQA-W3-C-MAT-01: saem «proporcionalidade» e «regra de três», que nomeiam o método sem o mostrar.
- FQA-W3-C-EQ-01: o rendimento fica limitado a 0–100 %.
- As etapas de texto (expressão de Kc) usam a mesma comparação por membros.
- As grandezas pedidas passam a ter unidades aceites.

**Registo de revisão:** a política de correção passa a fazer parte da impressão digital da revisão, tanto a que está embutida no item (`stepwisePolicy`, Modelo 2) como a que está em `physicsChemistryStepwisePolicy.js` (banco). Antes não fazia. Por isso a primeira passagem registou «Sem correções», apesar de os erros estarem na correção e não no texto. Os 18 itens por etapas ficam registados com a política revista.

## Matemática A (pontos 21–40)

| N.º | Correção |
| --- | --- |
| 21, 25, 39 | Os textos indicativos deixam de conter valores do exercício: «P(…)=…», «f(…)=…» e «x̄−margem=…». No Modelo 1 corrigiram-se 6 textos indicativos com o mesmo problema, entre eles «20C3=…», «8C2×12C1=…», «f(1)=…» e «5×8=…». |
| 22 | `irreducible:true`: uma fração redutível quando se pede a forma irredutível perde 1 ponto (Situação 12). A mesma regra aplica-se ao item de probabilidade do Modelo 1 (28/95). |
| 23 | `prefixPatterns`: o corretor aceita P(…) com o acontecimento descrito por palavras. |
| 24 | `equationVariable:"y"`: as equações em y passam a ser comparadas por equivalência exata, a menos de um fator não nulo, sem amostragem numérica. A forma em x deixa de ser aceite nesta etapa. |
| 26, 27, 28, 30 | Passam a ser aceites mais escritas equivalentes: −2/x+1, 2(1−ln(2)), 2·2+k, ponto e vírgula no conjunto-solução, \|z₁\|=\|z₂\|=√13, parcelas por qualquer ordem e «C∈ℝ», que vale para todos os itens. |
| 29 | O enunciado pede a «expressão geral das primitivas de f». |
| 31 | `∫f(x) dx=e` (sem limites) deixa de valer. O corretor aceita a cadeia de Barrow com o integral identificado pelos limites. |
| 32 | A equação reduzida (x−2)²+(y+3)²=25 passa a ser uma etapa (4 pontos). O centro e o raio valem 3 pontos cada. |
| 33 | Cadeias de cálculo como `r=√25=5` passam a ser aceites em todos os itens. Um membro intermédio numérico diferente do valor final é uma contradição. Um membro que é outra grandeza, como `1,41²=r=1,9881`, continua a não ser lido. |
| 34 | A fração ainda por simplificar é uma etapa incompleta (3 de 4 pontos). A orientação de sinais trocada é aceite. |
| 35 | O corretor aceita parênteses nos extremos abertos. |
| 36 | O enunciado admite que a massa segue uma distribuição normal. |
| 37 | **Por verificar.** O revisor diz que as AE e o formulário de 2027 usam o intervalo fechado, mas não foi possível consultar as fontes. A resolução passa a indicar só os extremos, sem notação de intervalo, e a correção já avaliava os extremos isoladamente. |
| 38 | `optionalUnits:["g"]`: o corretor aceita os valores com a unidade em gramas. |
| 40 | **Por verificar e por decidir.** Segundo o revisor, em 2027 Primitivas, Inferência e Matrizes são alternativas num único item. Se se confirmar, a estrutura dos dois modelos de Matemática A (e não só do Modelo 2) tem de mudar. É uma decisão de produto e não foi alterada. |

**Limitação conhecida (anterior a esta revisão):** os itens de resposta construída dos Exames Completos de Matemática A (Modelos 1 e 2) não estão no registo `content/reviews/ai/matematica-a.json`, que só cobre o banco. Os valores esperados são validados por testes determinísticos (`mathFullExam.test.mjs`, `mathFullExamModel2.test.mjs`), mas uma alteração a estes itens não invalida nenhuma revisão registada.

## Português (pontos 1–8)

| N.º | Correção |
| --- | --- |
| 1 | A grelha do G1-Q5 avalia como a fala final esclarece a atitude anterior de Tomás. A «aparente desaprovação» passa a ser só um exemplo de leitura. |
| 2, 3 | Só se indicam obras de leitura obrigatória da Educação Literária do 10.º ao 12.º ano. Sai *Felizmente Há Luar!* e entra *Frei Luís de Sousa*. O sermão passa a chamar-se *Sermão de Santo António aos Peixes*. |
| 4, 8 | O G1-Q7 tem um exemplo completo de 159 palavras, sobre o sermão de Vieira. O G3 tem um texto de opinião completo de 254 palavras. Os exemplos ficam num campo próprio (`exampleAnswer`), que aparece na revisão do exame como «uma resposta possível entre muitas». A orientação usada pelo corretor automático (`referenceAnswer`) continua genérica: um exemplo sobre uma obra concreta prejudicaria respostas igualmente válidas sobre outra. |
| 5, 6 | Os distratores do G2-Q2 e do G2-Q7 deixam de ter «sempre», «garante», «só», «reservada» ou «obrigatória». A chave continua a não ser a opção mais longa, e as posições das chaves no exame continuam a ser [2,3,2,2]. |
| 7 | O enunciado do G3 pede «dois argumentos, ilustrando cada um deles com, pelo menos, um exemplo significativo». A grelha prevê o nível intermédio quando só um dos argumentos está exemplificado. |

## Achado novo, fora da revisão: corretor automático de Português

Ao verificar os textos-modelo, o corretor automático das respostas abertas de Português deu estas notas:

| Resposta | Exposição (G1-Q7) | Texto de opinião (G3) |
| --- | --- | --- |
| Exemplo completo, de boa qualidade | 1,6/13 | 16,7/44 |
| Orientação genérica, que repete a linguagem da grelha | 13/13 | 37/44 |

O corretor mede a proximidade à linguagem da grelha e da orientação, e não a qualidade da resposta. No exame, a nota das respostas abertas vem da autoavaliação do aluno, e não destes pontos. Mas os pontos automáticos geram o feedback «O que fizeste bem / O que faltou» e alimentam a evidência de competência e a memória de erros recorrentes. **Não foi corrigido nesta tarefa:** a correção exige redesenhar o corretor ou usar um serviço externo, o que é uma decisão do product owner.
