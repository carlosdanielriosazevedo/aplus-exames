# Correção das respostas abertas de FQ A — medição e opções (2026-12-13)

Pedido do product owner (2026-12-13): «a melhor correção possível numa resposta aberta».
Este documento regista o que a app faz hoje, o que se mediu e as opções. **Nada foi
mudado na correção.** As opções B e C precisam de ordem explícita do product owner.

## O que a app faz hoje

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
