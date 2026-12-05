# Modelo gratuito / premium — decisões do product owner

Estado: **decidido, não implementado.** Nenhum limite nem pagamento está ativo na app.
Pagamentos, preço e dados dos pais são categorias protegidas (AGENTS.md): implementar só com ordem explícita do product owner.

## Decidido (product owner, 2026-12-04)

| | Gratuito | Premium |
|---|---|---|
| Disciplinas | **Todas grátis no ciclo base** (diagnóstico, Missão diária, Rever matéria) | Todas |
| Diagnóstico | ✓ | ✓ |
| Missão diária | **1 por disciplina por dia** | 1 por disciplina por dia (a regra pedagógica não muda) |
| Rever matéria | **Livre** | Livre |
| Treino Livre | **1 por disciplina por dia**; o aluno troca de disciplina quantas vezes quiser | Ilimitado |
| Mini-exames | **1 por semana, por disciplina** | Ilimitados |
| Exames Completos | — (só premium) | ✓ (com tempo real e revisão) |
| Pais | Resumo de **esforço**: dias de estudo, missões feitas, streak, tempo | **Aprendizagem**: evolução por tema, pontos fracos, ritmo face à data do exame, alertas de paragem |

### Preços (aceites pelo product owner)

| Plano | Preço |
|---|---|
| Mensal | 7,99 €/mês |
| Ano letivo (até aos exames) | 49,99 € — de preferência compra única com acesso até 31 de julho, não renovação automática |
| Fundador (primeiros alunos, só no 1.º ano) | 34,99 € no ano letivo |
| Teste gratuito | 7 dias, associado ao primeiro mini-exame |

Líquido estimado por aluno/ano no plano de ano letivo (IVA 23% e comissão da Google Play de 15%): ≈ 34,50 €.

## Estado do conteúdo premium (2026-12-04)

- Exame Completo · Modelo 1: Português (12.º), FQ A (11.º) e Matemática A (12.º).
- Exame Completo · Modelo 2: Matemática A (2026-12-05, 18 itens novos ou do banco, nenhum repetido do Modelo 1), FQ A (2026-12-05, 23 itens: 4 cálculos novos de 3–4 etapas só para o exame e 19 do banco, nenhum repetido do Modelo 1 nem dos Mini-exames) e Português (2026-12-05, 15 itens originais: poema e cena dramática no Grupo I, texto de opinião no Grupo II, escrita no Grupo III). As três disciplinas têm agora dois modelos. A segunda revisão por outra IA foi feita a 2026-12-05 e as correções estão em `docs/content-quality/segunda-revisao-ia-triagem-modelo2.md`. Fica por confirmar se, em 2027, Primitivas, Inferência e Matrizes são alternativas num só item de Matemática A.
- Matemática A: os Exames Completos estão disponíveis no 12.º ano e para quem já terminou o secundário (como em Português).

## Ainda por decidir / fazer

- Quando ativar os limites: só quando for possível comprar o premium. Limitar sem forma de pagar só reduz a retenção.
- Pais: o aluno indica o email e pode deixar de partilhar; o pai confirma o convite. É recolha de dados pessoais novos e exige um plano de envio de email com capacidade suficiente: precisa de aprovação explícita antes de implementar.
- Plano até ao exame (distribuição da matéria em falta até à data do exame): proposto como premium.
- Forma de pagamento (Google Play Billing na app; pagamento web no site).

## Regras que o premium não pode quebrar

- A Missão diária nunca é bloqueada nem paga.
- Nunca limitar por erros (sem «corações»/energia) nem mostrar anúncios.
- A explicação do erro é sempre gratuita.
- Um limite atingido propõe sempre uma alternativa livre (Rever matéria), nunca um beco sem saída.
- O premium não altera Domínio, Certeza nem Índice de Preparação; XP e streak continuam a medir esforço.
