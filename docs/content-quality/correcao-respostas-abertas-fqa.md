# Correção das respostas abertas de FQ A — medição e opções (2026-12-13)

Pedido do product owner (2026-12-13): «a melhor correção possível numa resposta aberta».
Este documento regista o que a app fazia, o que se mediu e as opções.

> **Decisões do product owner (2026-12-14): «sem nota» e, na segunda decisão do dia, com
> autoavaliação fora de toda a evidência.** Ver as secções «Decisão» no fim. A secção «O que
> a app fazia até 2026-12-14» descreve o estado anterior.

## O que a app fazia até 2026-12-14

- As respostas abertas de FQ A (resposta restrita) são corrigidas por um corretor
  automático de palavras-chave (`automaticPhysicsChemistryRubricResult`,
  `app/lib/physicsChemistryRubric.js`, sobre `assessEvidence` de
  `app/lib/automaticEvidenceGrader.js`).
- O aluno vê pontos («X / 10 pontos · estimativa provisória») e feedback («O que fizeste
  bem / O que falta melhorar») em Missões, Treino, Mini-exames e Exames Completos.
- Nos Mini-exames e Exames Completos, esses pontos entram na nota da prova, marcados como
  provisórios (`examPointsFor` em `app/components/PhysicsChemistryExam.js`).
- Não há autoavaliação em FQ A: o componente `PhysicsChemistryRubricReview` existe mas não
  é usado. Os critérios «encontrados» nos cartões de competências vêm do corretor.
- Desde 2026-12-13 esses critérios já não entram nas percentagens dos cartões de
  competências (só contagens à parte), e «Comunicação científica» não mostra percentagem.

## Medição

Script: `node scripts/fqa-open-response-grading-measurement.mjs`.

Seis perguntas abertas do banco. Em cada uma, quatro respostas escritas de propósito:
uma forte escrita de raiz (com palavras próprias), uma que copia as observações da grelha,
uma errada que usa o vocabulário certo e uma vaga.

| Pergunta | Máx. | Forte (escrita de raiz) | Copia a grelha | Errada com vocabulário certo | Vaga |
| --- | --- | --- | --- | --- | --- |
| FQA-R-EQ-01 | 10 | 3.4 | 10 | 2.6 | 2.8 |
| FQA-W3-R-MAT-01 | 12 | 9.1 | 12 | 8 | 0 |
| FQA-W3-R-WAV-01 | 12 | 3.8 | 12 | 3.6 | 0 |
| FQA-R-ELEM-01 | 10 | 10 | 10 | 10 | 0.7 |
| FQA-W3-R-ENE-01 | 12 | 12 | 12 | 6.6 | 1.1 |
| FQA-R-MEC-01 | 10 | 10 | 10 | 5 | 0.9 |
| **Total** | **66** | **48.3** | **66** | **35.8** | **5.5** |

Leitura:
- Copiar a grelha dá sempre a nota máxima.
- Uma resposta errada com o vocabulário certo recebe 74% do que recebe uma resposta forte
  (35,8 contra 48,3). Em FQA-R-ELEM-01, a errada tem 10/10.
- Uma resposta forte escrita com outras palavras pode ter 3,4/10 (FQA-R-EQ-01) ou 3,8/12
  (FQA-W3-R-WAV-01).
- O corretor só separa bem as respostas vagas.

É o mesmo defeito medido em Português em 2026-12-06
(`segunda-revisao-ia-triagem-modelo2.md`), que levou a desligar a correção automática das
respostas abertas de Português.

Limites da medição: seis perguntas e 24 respostas escritas para o teste, não respostas
reais de alunos. Chega para mostrar o padrão, não para dar uma taxa de erro.

## Opções

**A. Manter como está.** O aluno continua a ver pontos e feedback que, nesta medição,
premeiam a cópia da grelha e respostas erradas, e esses pontos entram na nota dos exames.

**B. Desligar já os pontos e o feedback automáticos das respostas abertas de FQ A**, como
em Português (decisão de 2026-12-06). O aluno compara a resposta com a grelha e assinala
cada critério (autoavaliação guiada; o componente já existe). A nota dos exames passa a
contar só o que a app corrige sozinha, com as respostas abertas à parte. Custo: zero.
Muda o que o aluno vê e a política pedagógica: precisa de ordem do product owner.

**C. Correção por um modelo de IA no servidor, com a grelha** (a «melhor correção
possível»). Precisa de ordem explícita, porque:
- tem custo por resposta (serviço pago, a ativar e a pagar pelo product owner);
- envia respostas escritas por alunos, muitos menores, a um fornecedor externo: política
  de privacidade, secção de segurança de dados da Google Play e consentimento têm de ser
  atualizados; as condições de retenção e treino do fornecedor têm de ser confirmadas nos
  termos comerciais antes de ligar;
- depende de rede (sem rede, volta à autoavaliação);
- precisa de proteção contra instruções escondidas na resposta do aluno;
- precisa de uma chave de API configurada no Vercel (passo manual, nunca no repositório);
- tem de ser medida antes de ir para alunos, num conjunto de respostas com a nota certa
  atribuída por uma pessoa.
Mesmo com C, segundo o princípio «IA cria variedade; a matemática determina se está
certo», a nota da IA fica fora do Domínio e das percentagens de competências.

Recomendação: B já, e C só depois de medida num conjunto rotulado e com as condições acima
resolvidas.

## Decisão (2026-12-14)

O product owner perguntou se era mais fácil acabar com as respostas abertas em todas as
disciplinas. Decidiu-se não as eliminar, porque o problema era a nota falsa e não a
pergunta aberta:

- **Matemática A não muda.** As respostas construídas são verificadas de forma
  determinística.
- **Explicações escritas de FQ A «sem nota».** A app não dá pontos, não marca critérios,
  não mostra feedback nem diagnóstico automático e não usa estas respostas como evidência
  (Domínio, cartões de competências) nem na nota dos exames. O aluno vê a grelha («O que
  uma resposta completa tem de dizer») ao lado da sua resposta. Nesta primeira decisão não
  havia autoavaliação, por risco de o aluno a adulterar (ver a decisão seguinte).
  - Interruptor: `PHYSICS_CHEMISTRY_WRITTEN_AUTOMATIC_GRADING=false`
    (`app/lib/physicsChemistryRubric.js`). Não voltar a ligar sem ordem explícita.
  - O aluno recebe `gradePhysicsChemistryStudentResponse`
    (`app/lib/physicsChemistryEngine.js`). `gradePhysicsChemistryResponse` continua a ser
    o corretor que as auditorias medem. Com consentimento, a sua correção continua a ser
    registada no dispositivo, sem a mostrar, como em Português.
  - Exames Completos: a nota é só sobre os pontos que a app corrige. No Modelo 1 são 162
    (ficam de fora 38 pontos obrigatórios escritos); no Modelo 2 são 170 (ficam de fora
    30). Desde 2026-12-31, com as cotações da prova 715, são 180 no Modelo 1 (ficam de fora
    20); ver `docs/FQA_STEPWISE_GRADING.md`. Nos opcionais contam os 4 melhores entre os que a app corrige. O ecrã diz que
    este resultado não é uma nota em 200 pontos.
  - O Progresso mostra só a contagem de respostas escritas («sem nota»). Os critérios que a
    antiga correção por palavras-chave assinalou deixaram de ser mostrados.
  - Os problemas por etapas não mudam (verificação numérica).
- **Português não muda.** Já não tinha nota nas respostas abertas desde 2026-12-06.
- **Mínimo de 8 palavras** nas respostas escritas (respostas restritas e textos) de
  Português e FQ A: com menos, a resposta não conta como dada e não dá XP. As respostas
  curtas de Português, a escolha múltipla, os problemas por etapas e Matemática A ficam de
  fora. Regra em `app/lib/writtenAnswerMinimum.js`.
- **A correção por IA (opção C) continua adiada.** Quando vier, entra no lugar do «sem
  nota», sem mudar a estrutura.

Limitação conhecida: os itens de FQ A não têm resposta-modelo em texto corrido, só a grelha
com critérios e observações. Escrever respostas-modelo é conteúdo científico novo: segundo a
decisão de 2026-12-06 (ponto 3), precisa de uma segunda revisão por outra IA antes de ir
para os alunos.

## Segunda decisão (2026-12-14): autoavaliação em todas as respostas abertas

O product owner pediu autoavaliação em todas as questões abertas da app, nas disciplinas
que as têm.

- **Português** já a tinha desde 2026-12-06 (observações nas Missões, níveis por critério
  nos exames). Não muda.
- **Matemática A** não tem respostas abertas de texto livre: as perguntas de construção são
  corrigidas por etapas, de forma determinística. Não muda.
- **FQ A:** depois de responder a uma explicação escrita, o aluno escolhe em cada critério
  da grelha «Cumpri», «Parcial» ou «Ainda não», com as observações da grelha à vista
  (`PhysicsChemistryWrittenReview`, `physicsChemistrySelfAssessmentResult`).
  - Missões e Treino: só avança depois de avaliar todos os critérios, como em Português.
    Cada escolha fica guardada na sessão em pausa e volta na retoma. Uma resposta gravada
    como «sem nota» retoma com a autoavaliação por fazer.
  - Mini-exames e Exames Completos: avalia na revisão; a escolha fica no rascunho da prova.
  - O risco de adulteração fica neutralizado porque a autoavaliação continua sem nota: não
    dá pontos e não entra no Domínio, nas percentagens dos cartões, no XP, no ranking, na
    memória de erros nem na nota dos exames (que continua a ser 162 ou 170 pontos). A área
    dos pais não a mostra. Marcar tudo «Cumpri» não dá nada ao aluno.
  - O Progresso continua a mostrar só a contagem de respostas escritas.

Limitação: os alunos tendem a sobrestimar-se quando se autoavaliam, sobretudo sem uma
resposta de exemplo. Por isso a autoavaliação serve para o aluno ver o que faltou, e não
para medir o que sabe.

## Decisão final (2026-12-14): sem custos extras de IA

O product owner não quer custos extras de IA: o aluno apenas se autoavalia. A correção por
IA (opção C) deixa de estar adiada e não se faz. Também não se escrevem respostas de
referência nem guias «conta / não chega» para as explicações escritas de FQ A, porque
precisariam de uma segunda revisão por outra IA (decisão de 2026-12-06, ponto 3).

