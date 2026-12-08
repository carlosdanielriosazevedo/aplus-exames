# Google Play — respostas para «Conteúdo da app» (rascunho)

Estado: **rascunho** (2026-12-08) para o product owner colar na Play Console
(Política → Conteúdo da app). Nada aqui foi submetido. As respostas descrevem o que o
código recolhe hoje (`app/privacidade/page.js`, `app/lib/cloud.js`, `app/api/*`) na
primeira versão **sem compras**. Quando o Premium entrar, rever os pontos marcados com ⟳.

## Política de privacidade
`https://approvamais.pt/privacidade`

## Acesso à app
Escolher: **«Toda ou parte da funcionalidade está restrita»** (depois do primeiro
diagnóstico é preciso conta).

Credenciais: uma conta de revisão criada pelo product owner, só para isto (por exemplo
`approvamais+revisao@gmail.com`, que chega à mesma caixa do Gmail). Fazer antes o
diagnóstico e uma Missão com essa conta, para o revisor ver a app com progresso. Nunca
usar dados de alunos.

Texto das instruções (colar):

```
Ao abrir a app, toque em «Já tens conta? Entrar» e use as credenciais acima.
A conta já tem um diagnóstico feito, por isso abre no ecrã «Hoje» com a Missão diária do dia.
Para ver o resto: separador de disciplinas (Matemática A, Português, Física e Química A),
Rever matéria, Mini-exames e Conta (onde está «Eliminar conta»).
A app não tem compras nesta versão.
```

## Anúncios
**Não, a app não contém anúncios.**

## Classificação de conteúdo (questionário IARC)
- Email de contacto: o email de programador.
- Categoria: **Referência, notícias ou educativo**.
- Violência, medo, sexualidade, linguagem imprópria, substâncias controladas, jogos de
  azar (incluindo simulados): **Não** a tudo.
- Os utilizadores podem interagir ou trocar conteúdo entre si? **Não** (não há chat, o
  ranking não é partilhado com outros alunos).
- Partilha a localização do utilizador com outros? **Não**.
- Permite comprar bens digitais? **Não** nesta versão. ⟳ **Sim** quando o Premium entrar
  (refazer o questionário nessa atualização).
- Navegador web ou motor de pesquisa? **Não** (os links externos abrem numa janela de
  navegador apenas para Privacidade e Termos).
- Resultado esperado: PEGI 3 / Todos.

## Público-alvo e conteúdo
- Faixas etárias: **13–15, 16–17 e 18 ou mais**. Não marcar nenhuma faixa abaixo de 13:
  isso põe a app no programa Famílias.
- A app pode atrair crianças sem querer? **Não** (preparação para exames do secundário,
  conta só para maiores de 13).

## Apps de notícias
**Não.**

## Apps de rastreio de contactos e certificados COVID-19
**Nenhuma das opções.**

## Segurança dos dados

Perguntas gerais:
- A app recolhe ou partilha algum dos tipos de dados exigidos? **Sim**.
- Todos os dados recolhidos são encriptados em trânsito? **Sim** (só HTTPS).
- Forma de pedir a eliminação dos dados: **Sim**. Na app (Conta → Eliminar conta) e
  `https://approvamais.pt/eliminar-conta`.
- A criação de conta é possível? **Sim, com nome de utilizador/email e palavra-passe**.
  Também a eliminação de conta: URL `https://approvamais.pt/eliminar-conta`.
- Partilha com terceiros: **Não**. Vercel, Neon e Resend são prestadores de serviços que
  tratam os dados por nossa conta; segundo as regras da Google isso não conta como
  partilha.

Tipos de dados recolhidos (todos: **recolhidos, não partilhados, não processados apenas
de forma efémera**):

| Categoria → tipo | Obrigatório ou opcional | Finalidades |
|---|---|---|
| Informações pessoais → **Nome** | Obrigatório (conta) | Funcionalidade da app; Gestão de contas |
| Informações pessoais → **Endereço de email** | Obrigatório (conta) | Funcionalidade da app; Gestão de contas |
| Informações pessoais → **IDs de utilizador** (ID da conta) | Obrigatório | Funcionalidade da app; Gestão de contas |
| Informações pessoais → **Outras informações** (ano escolar, nota recente e objetivo indicados pelo aluno, confirmação de idade 13+) | Obrigatório | Funcionalidade da app; Personalização |
| Atividade na app → **Interações com a app** (perguntas respondidas e se acertou, diagnósticos, Missões, exames, XP, sequência; contagens anónimas diárias; telemetria do piloto se consentida) | Obrigatório | Funcionalidade da app; Personalização; Estatísticas |
| Atividade na app → **Outro conteúdo gerado pelo utilizador** (feedback escrito no piloto) | **Opcional** | Estatísticas |
| Info e desempenho da app → **Registos de falhas** | Obrigatório | Estatísticas (correção de erros) |
| Info e desempenho da app → **Diagnóstico** | Obrigatório | Estatísticas (correção de erros) |
| IDs do dispositivo ou outros → **IDs do dispositivo ou outros** (identificador aleatório gerado pela app, para saber de que dispositivo veio cada gravação) | Obrigatório | Funcionalidade da app |

Não declarar (não é recolhido): localização, contactos, fotos, ficheiros, áudio,
calendário, informação financeira, saúde, mensagens, histórico de navegação, ID de
publicidade. O texto das respostas do aluno fica só no dispositivo.

⟳ Premium: acrescentar **Informações financeiras → Histórico de compras** (via RevenueCat)
e rever os prestadores de serviços.

## ID de publicidade
**Não**, a app não usa o ID de publicidade. O manifesto só pede `INTERNET`.

## Apps governamentais / Funcionalidades financeiras / Saúde
**Não** / **Nenhuma** / **Nenhuma**.

## Estatuto de comerciante (por app)
- Herda «Comerciante» da conta.
- URL dos Termos de utilização: `https://approvamais.pt/termos`.

## Ficha da loja
Textos em `docs/operations/fichas-das-lojas.md`. Categoria: **Educação**.
