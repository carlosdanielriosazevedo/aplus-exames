# Rankings e Divisões — v4.6

## Princípio

O ranking existe para incentivar estudo, não comparação académica.

Nunca são públicos:
- Domínio;
- Certeza;
- Índice de Preparação;
- nota objetivo;
- resultados de Mini-exames/Exames;
- número de erros.

O único valor competitivo é **XP competitivo semanal**.

## Uma competição por disciplina (2026-12-13)

Decisão do product owner: **cada disciplina tem a sua competição de XP**, e o XP de
disciplinas diferentes **não se soma**.
- cada atividade guarda a disciplina (`subjectId`); o XP competitivo só conta na
  competição dessa disciplina;
- cada disciplina tem a sua liga semanal, o seu grupo e a sua divisão
  (`competition.divisions[subjectId]`); toda a gente começa em Bronze em cada uma;
- não existe XP competitivo total nem divisão global. Sem disciplina, o valor é 0;
- o 🏆 do cabeçalho mostra o XP competitivo desta semana na disciplina ativa;
- o ecrã Ranking tem um seletor de disciplina (só aparece com mais de uma), sem a
  opção «Todas»;
- o bónus do primeiro diagnóstico (+30) conta uma vez em cada disciplina;
- a divisão antiga única (`competition.division`) serve só de ponto de partida a
  todas as disciplinas, para não fazer descer ninguém na migração;
- os campos públicos do ranking (`publicRankingFields`) passam a ser por disciplina:
  `subjects:{[subjectId]:{division,weeklyXp}}`.

O XP acumulado também é por disciplina (`state.xpBySubject`, decisão de
2026-12-13): a Conta mostra o XP da disciplina ativa e nenhum ecrã mostra um total.
O campo antigo `state.xp` fica só como contador técnico (compatibilidade com cópias
antigas) e nunca é mostrado. O XP acumulado não entra em nenhuma competição.

**Antes de ligar o ranking real:** as tabelas `ranking_*` em `db/schema.sql` não têm
coluna de disciplina. Têm de ganhar `subject_id` (e as ligas e o histórico têm de ser
por disciplina) antes de `NEXT_PUBLIC_APPROVA_RANKING=1` em produção. Ainda não há
migração.

## XP acumulado vs XP competitivo

**XP acumulado (por disciplina)**
- acumula ao longo da vida da conta, separado por disciplina;
- serve como histórico/gamificação pessoal;
- nunca se soma entre disciplinas.

**XP competitivo**
- reinicia todas as segundas-feiras;
- determina rankings e divisões;
- tem regras anti-farming.

Isto permite que um aluno novo possa competir sem estar permanentemente atrás de
quem instalou a app meses antes.

## XP competitivo v1

- Missão diária: **+50 XP**
- Treino Livre: **até +40 XP por sessão**
- Mini-exame: **até +80 XP**
- Primeiro Diagnóstico: **+30 XP uma única vez em cada disciplina**

O XP competitivo recompensa a conclusão/atividade, não a nota.

### Anti-farming no Treino Livre

A primeira sessão de um foco no mesmo dia vale 100% do XP competitivo.

Repetições do mesmo foco nesse dia:
- 2.ª sessão: 70%
- 3.ª: 40%
- 4.ª: 20%
- restantes: 10%

Trocar para uma competência diferente volta a permitir valor completo.

Isto não impede um aluno de continuar a treinar. Apenas reduz a vantagem competitiva
de repetir infinitamente o caminho mais fácil.

## Uma Missão por disciplina por dia

A v4.6 tornou explícita a regra de uma Missão por dia. Desde 2026-12-13 (decisão do
product owner) a regra é **uma Missão principal por disciplina por dia**:
- cada disciplina tem a sua Missão principal do dia; a de uma não fecha a de outra;
- só a primeira Missão do dia de cada disciplina dá XP competitivo de Missão (os rankings são por disciplina);
- depois de concluída, a Home dessa disciplina mostra “Missão de hoje concluída”;
- uma segunda abertura direta da área de Missão fica bloqueada;
- o aluno pode continuar em Treino Livre ou Mini-exames;
- tudo o que fizer depois pode influenciar a Missão do dia seguinte.

## Rankings

Estão desenhados cinco contextos, todos dentro de uma disciplina:

1. **Divisão** — grupo pequeno de ~20 alunos, um por disciplina;
2. **Geral**;
3. **Ano escolar**;
4. **Distrito/Região**;
5. **Escola**.

Nesta versão os adversários são explicitamente simulados para testar UX. Não existe
ainda ranking real multiutilizador.

## Divisões

- Bronze
- Prata
- Ouro
- Platina
- Diamante

Modelo inicial (em cada disciplina, de forma independente):
- 20 alunos por liga;
- Top 5 sobem;
- últimos 3 descem;
- resto mantém-se;
- Bronze não desce;
- Diamante não sobe.

O motor puro para promoção/descida está implementado, mas a demo não altera a
divisão com base em adversários simulados. Em produção o resultado tem de vir do
backend real.

## Privacidade

Ranking público usa nickname.

Distrito/Região e Escola são opcionais e precisam de opt-in.

Limiar inicial proposto:
- ranking de escola: pelo menos 10 participantes elegíveis;
- ranking de distrito/região: pelo menos 20.

Estes limiares devem ser revistos juridicamente/operacionalmente antes da produção.

## Estado técnico

A v4.6 contém:
- motor local de XP competitivo;
- semana Monday-to-Monday;
- anti-farming;
- idempotência por sessionId;
- divisões;
- projeção de subida/manutenção/descida;
- rankings simulados determinísticos;
- UI de perfil/nickname/opt-in;
- migration PostgreSQL para arquitetura futura.

O ranking real ainda não está ligado.
