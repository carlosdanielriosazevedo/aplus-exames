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
| Confirmado na fonte oficial e corrigido | 37 e 40 (2026-12-06) |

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
| 37 | **Confirmado (2026-12-06).** As AE do 12.º ano (revistas em 31/08/2026) e o formulário anexo à Informação-Prova 635 de 2027 usam o intervalo fechado, [x̄ − z σ/√n, x̄ + z σ/√n]. A resolução mostra os extremos e o intervalo [72,06; 77,94]. A correção avalia os extremos isoladamente. |
| 38 | `optionalUnits:["g"]`: o corretor aceita os valores com a unidade em gramas. |
| 40 | **Confirmado e corrigido (2026-12-06).** A Informação-Prova 635 de 2027 diz: «a prova integra um conjunto de três itens, identificados com o mesmo número. Cada item avalia aprendizagens relativas a um dos temas: Introdução à inferência estatística; Primitivas imediatas e Integrais definidos e Matrizes. O aluno responde apenas a um destes três itens.» Os dois modelos tinham um item obrigatório de integrais e itens opcionais de Inferência e de Matrizes. Agora a questão 12 de cada modelo tem três versões, uma por tema (Modelo 1: `MFE1-12IE-PROPORCAO`, novo; `MFE1-12INT-AREA`; `MFE1-12MAT-TRANSFORMACOES`, novo. Modelo 2: `MFE2-12IE-INTERVALO`; `MFE2-12INT-PRIMITIVA`; `MFE2-12MAT-ESCALA`, novo). Vale 15 pontos e só conta a versão do tema escolhido. A escolha vem do perfil quando o aluno indicou um só tema opcional; caso contrário, escolhe no próprio item. Os 6 itens opcionais passaram a ser só de temas comuns: no Modelo 1, `EX-VN12PROB-PC-047` substitui `EX-VN12MAT-PRD-037`; no Modelo 2, `EX-VN10EST-BIV-038` e `EX-VN12FCD-AP-049` substituem `MFE2-12IE-INTERVALO` e `EX-VN12INT-PR-042`. Os itens novos têm oráculo independente em `mathFullExam.test.mjs` e `mathFullExamModel2.test.mjs`. |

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

O corretor mede a proximidade à linguagem da grelha e da orientação, e não a qualidade da resposta. Os pontos automáticos geram o feedback «O que fizeste bem / O que faltou» e alimentam a evidência de competência e a memória de erros recorrentes.

**Correção (2026-12-06):** este documento dizia que, no exame, a nota das respostas abertas vinha da autoavaliação do aluno. Não é bem assim. A grelha por critérios da revisão do exame é preenchida pelo corretor automático e fica bloqueada: o aluno não a pode alterar.

**Medição nas respostas curtas (2026-12-06):** o problema não se limita às respostas longas.

| Item | Resposta forte, escrita de raiz | Leitura errada | Texto de referência |
| --- | --- | --- | --- |
| G1-Q1 | 7,6/13 | 4,2/13 | 13/13 |
| G1-Q4 | 5,7/13 | 2,6/13 | 13/13 |
| G1-Q5 | 4,8/13 | 4,8/13 | 13/13 |

**Decisão do product owner (2026-12-06):** desligar a correção automática das respostas abertas e deixar a grelha com a autoavaliação. Âmbito: todas as respostas abertas de Português (restritas e extensas), nas missões, nos treinos e nos exames.

**Implementado (2026-12-06):**

- `PORTUGUESE_OPEN_RESPONSE_AUTOMATIC_GRADING=false` em `app/lib/portugueseEngine.js`. A app usa `gradePortugueseStudentResponse`, que só corrige escolha múltipla e resposta curta. As respostas abertas ficam à espera da autoavaliação: sem pontos, sem feedback automático.
- Missões e treino: o aluno assinala cada observação da grelha («Encontro claramente», «Encontro em parte», «Não encontro», «Não tenho a certeza»), com a ajuda «Conta como evidência / Não chega». Só depois vê a resposta de referência.
- Mini-exames e Exames Completos: na revisão, o aluno escolhe um nível por critério («Cumprido», «Parcial», «Não demonstrado»). A resposta continua fechada. Os níveis pré-preenchidos pela correção automática em rascunhos antigos são descartados.
- Evidência: os níveis do aluno continuam a orientar as próximas missões, como antes da correção automática. Não entram no Domínio, que só usa respostas objetivas. Não alimentam a memória de erros, porque essas mensagens afirmam perdas de pontos.
- O corretor automático continua no código para auditorias e calibração. Com consentimento do aluno, a sua correção continua a ser registada neste dispositivo, sem lhe ser mostrada.
- Limitação: cada resposta aberta de uma missão pede 6 a 9 verificações. É o fluxo que já existia antes da correção automática, mas pesa numa missão de 3 a 5 minutos. Se pesar demasiado, a alternativa é avaliar por critério (2 a 3 decisões), como nos exames.

## Verificação nas fontes oficiais (2026-12-06)

O acesso aos sites oficiais foi autorizado pelo product owner. O IAVE foi substituído pelo EduQA, I.P., que publicou as Informações-Prova de 2027 em novembro de 2026 (eduqa.pt). O site antigo do IAVE recusa a ligação.

| Fonte | O que confirma |
| --- | --- |
| Informação-Prova 635 (Matemática A) de 2027 | 150 min + 30 min de tolerância e 200 pontos. Há um conjunto de três itens alternativos com o mesmo número (Inferência, Primitivas e Integrais, Matrizes), e o aluno responde a um só (ponto 40). O formulário usa intervalos de confiança fechados (ponto 37). |
| Aprendizagens Essenciais de Matemática A do 12.º ano (DGE, revistas em 31/08/2026) | Os três temas opcionais são «em alternativa», e cada turma escolhe um. |
| Informação-Prova 715 (FQ A) de 2027 | 120 min + 30 min e 200 pontos. A tabela de constantes usa g = 9,80 m s⁻². O Modelo 2 usava g=10 m s⁻² no item de queda livre, e passou a usar 9,80. |
| Informação-Prova 639 (Português) de 2027 | 120 min + 30 min, 200 pontos, resposta extensa de 200 a 350 palavras. Coincide com o Modelo 2. |
| Informação-Prova Geral de 2027 | Mantém-se o regime de 2020–2026: itens obrigatórios mais itens em que contam os de melhor pontuação. O número desses itens é «a divulgar oportunamente». A cotação máxima de um item é, no máximo, o dobro da mínima, exceto a produção escrita de Português. |

**Por saber:** a Informação-Prova não diz se o item de tema opcional de Matemática A conta como obrigatório ou entra no grupo em que contam os melhores. Os critérios gerais de classificação só serão publicados antes da prova. **Hipótese adotada nos modelos (2026-12-06):** conta como obrigatório (15 pontos). Rever quando os critérios gerais forem publicados.
