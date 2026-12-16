import Link from "next/link";
import styles from "../piloto/pilot.module.css";
import {pilotPublicFields} from "../lib/pilotCopy";

export const metadata={title:"Privacidade · APProva+",alternates:{canonical:"/privacidade"}};

// Atualizado na auditoria de lançamento (2026-12-01) para cobrir o que o art. 13.º
// do RGPD exige: finalidades e base legal de cada tratamento, prazos de
// conservação, subcontratantes e transferências para fora da UE, direitos e
// direito de queixa à CNPD. Tudo o que aqui está descreve o que o código recolhe
// (ver app/lib/cloud.js, app/lib/server/*, app/api/*). Mudar este texto implica
// mudar PRIVACY_VERSION em app/lib/legalVersions.js.

function PublicContact(){
  const {responsible,email}=pilotPublicFields();
  const configured=!responsible.startsWith("[")&&!email.startsWith("[");
  return <div className={styles.section}>
    <h2>Responsável e contacto</h2>
    {configured
      ?<p className={styles.copy}>Responsável pelo tratamento dos dados: <b>{responsible}</b>. Para questões de privacidade, para exercer os teus direitos ou para qualquer pedido relacionado com dados pessoais: <b>{email}</b>. Não foi designado um encarregado de proteção de dados; usa este contacto para qualquer pedido.</p>
      :<p className={styles.copy}><b>Informação formal ainda por configurar.</b> A identificação pública do responsável pelo serviço e o contacto de privacidade têm de estar configurados antes da abertura pública. Esta versão não inventa esses dados.</p>}
  </div>;
}

function Purpose({title,data,why,basis,period}){
  return <li className={styles.copy}>
    <b>{title}</b><br/>
    <span>Dados: {data}</span><br/>
    <span>Para quê: {why}</span><br/>
    <span>Base legal: {basis}</span><br/>
    <span>Durante quanto tempo: {period}</span>
  </li>;
}

export default function PrivacyPage(){
  return <main className={styles.page}><section className={styles.wrap}>
    <p><b>APProva+ · Privacidade</b></p>
    <h1>Os teus dados, explicados sem complicar</h1>
    <p className={styles.copy}>A APProva+ foi desenhada para permitir estudar com o mínimo de dados necessário. Algumas informações ficam apenas no teu dispositivo; outras só são guardadas online quando usas funcionalidades que o exigem, como uma conta; e a telemetria do piloto continua separada e depende de consentimento.</p>
    <p className={styles.small}>Última atualização: 1 de dezembro de 2026.</p>

    <PublicContact/>

    <div className={styles.section}>
      <h2>Utilizadores menores e encarregados de educação</h2>
      <p className={styles.copy}>A APProva+ destina-se a alunos do ensino secundário e foi desenhada para minimizar os dados pedidos. Para criar conta é preciso confirmar que tens 13 anos ou mais. Funcionalidades opcionais que usem dados adicionais, como a participação num piloto, identificam a escolha correspondente. Se fores menor, envolve o teu encarregado de educação sempre que uma funcionalidade peça uma decisão adicional sobre utilização de dados. Os encarregados de educação podem consultar a informação própria e contactar-nos através do endereço de privacidade indicado acima.</p>
    </div>

    <div className={styles.section}>
      <h2>Progresso guardado no dispositivo</h2>
      <p className={styles.copy}>A app usa armazenamento do browser para manter configurações, progresso académico e sessões em pausa. Este armazenamento permite fechar e voltar à app sem recomeçar do zero. Se o browser bloquear esse armazenamento, a APProva+ pode usar temporariamente a memória do separador para não impedir o estudo; nesse caso mostramos um aviso porque fechar ou atualizar o separador pode eliminar o que ainda não ficou guardado de forma durável. O texto das respostas que escreves fica apenas no teu dispositivo. Estes dados ficam no dispositivo até os apagares (por exemplo, limpando os dados do browser, eliminando a conta ou terminando sessão, que limpa o estudo deste dispositivo depois de o guardar na conta).</p>
    </div>

    <div className={styles.section}>
      <h2>Conta e progresso online</h2>
      <p className={styles.copy}>Se criares ou iniciares sessão numa conta, são tratados os dados necessários à autenticação: o nome e o email que forneceres, a palavra-passe (guardada pelo serviço de autenticação apenas em forma protegida, nunca em texto) e as sessões abertas, que podem incluir o endereço IP e o browser usados para entrar. Os emails com códigos de confirmação ou de recuperação da palavra-passe são enviados através de um serviço de envio de email, que recebe apenas o teu endereço e o conteúdo da mensagem. Se escolheres entrar com Google ou Microsoft, esse serviço confirma a tua identidade e partilha connosco o teu nome e email (e, se o fornecedor o enviar, a ligação para a fotografia de perfil, que a app não usa); a APProva+ não recebe a palavra-passe dessa conta.</p>
      <p className={styles.copy}>Com conta, é guardado online o teu progresso para continuares noutro dispositivo: disciplinas escolhidas; ano escolar; por disciplina, a nota recente que indicaste, o objetivo, quando pretendes fazer o exame e a matéria dada; resultados de estudo (que perguntas respondeste, se acertaste, datas, diagnósticos, Missões e exames feitos, estimativas de domínio); XP, sequência e dias de estudo; e um identificador aleatório do dispositivo, para saber de que dispositivo veio cada gravação. Cada vez que o progresso é atualizado, a versão anterior fica guardada num histórico, para ser possível recuperar o progresso se algo correr mal entre dispositivos. O estado enviado usa uma lista explícita de campos permitidos e remove o texto das respostas do aluno antes da gravação; os rascunhos de Mini-exames e Exames a meio também não são enviados.</p>
      <p className={styles.copy}>Para continuar a usar a app depois do primeiro diagnóstico é preciso criar conta, e sem email não é possível criar conta. Tudo o resto descrito nesta página é opcional ou acontece sem dados que te identifiquem.</p>
    </div>

    <div className={styles.section}>
      <h2>Para que usamos os dados, com que fundamento e durante quanto tempo</h2>
      <p className={styles.copy}>As bases legais referem-se ao artigo 6.º, n.º 1, do Regulamento Geral sobre a Proteção de Dados (RGPD).</p>
      <ul>
        <Purpose title="Conta e início de sessão" data="nome, email, palavra-passe protegida, sessões (incluindo IP e browser)." why="criar a tua conta, confirmar que és tu e manter a sessão aberta." basis="execução do contrato, ou seja, prestar-te o serviço descrito nos termos de utilização (alínea b))." period="enquanto a conta existir. As sessões terminam quando expiram ou quando terminas sessão. Tudo é apagado de imediato quando eliminas a conta."/>
        <Purpose title="Progresso online e histórico de versões" data="o progresso e a configuração de estudo descritos acima, sem o texto das respostas." why="guardar o progresso, continuar noutro dispositivo e recuperar versões anteriores." basis="execução do contrato (alínea b))." period="enquanto a conta existir; apagado de imediato, incluindo o histórico, quando eliminas a conta."/>
        <Purpose title="Registo da aceitação dos termos" data="identificador da conta, versões dos termos e da política de privacidade aceites e data. No registo, o browser envia um resumo irreversível (hash) do email só para confirmar que a aceitação pertence à conta criada; esse resumo não é guardado." why="poder demonstrar que aceitaste os termos e confirmaste ter 13 anos ou mais." basis="interesse legítimo em comprovar a aceitação e a idade mínima (alínea f))." period="enquanto a conta existir; apagado quando eliminas a conta."/>
        <Purpose title="Emails com códigos" data="endereço de email e conteúdo da mensagem (o código)." why="confirmar o email e recuperar a palavra-passe." basis="execução do contrato (alínea b))." period="o serviço de envio de email mantém o registo de envio durante o período de retenção que aplica aos seus registos."/>
        <Purpose title="Telemetria opcional do piloto" data="frequência e duração de utilização, disciplina, resultado por pergunta, tempo gasto, data e o feedback que escreveres (nunca o texto das respostas)." why="perceber onde a app confunde ou é difícil e melhorá-la." basis="o teu consentimento (alínea a)), que podes retirar a qualquer momento sem afetar o que foi feito antes." period="até à data de fim do piloto indicada no pedido de consentimento (depois são apagados ou tornados anónimos), ou até pedires a eliminação, o que acontecer primeiro."/>
        <Purpose title="Diagnóstico técnico de erros e registos do alojamento" data="tipo de erro, ecrã e página onde aconteceu, versão da app e informação do browser; nos registos do alojamento, o endereço IP e a página pedida." why="garantir que a app funciona, corrigir falhas e proteger o serviço contra abusos." basis="interesse legítimo em manter o serviço fiável e seguro (alínea f))." period="ficam apenas nos registos técnicos do alojamento, que os apaga automaticamente (no máximo ao fim de 30 dias); não são copiados para outros serviços."/>
        <Purpose title="Proteção contra abusos" data="o endereço IP de quem envia contagens anónimas ou relatórios de erro." why="limitar pedidos repetidos em excesso." basis="interesse legítimo em proteger o serviço (alínea f))." period="usado só na memória do servidor durante cerca de um minuto; não é guardado."/>
      </ul>
      <p className={styles.copy}>As contagens anónimas de utilização e os reportes de problemas em perguntas não guardam conta, nome, email, IP nem identificador do dispositivo, por isso não identificam ninguém.</p>
    </div>

    <div className={styles.section}>
      <h2>Quem trata os dados por nós e transferências para fora da UE</h2>
      <p className={styles.copy}>Usamos estes prestadores de serviços (subcontratantes), que só tratam os dados para nos prestar o serviço:</p>
      <ul>
        <li className={styles.copy}><b>Vercel Inc.</b>: alojamento da app e execução do servidor. As funções do servidor correm em Frankfurt (Alemanha); as páginas são entregues através da rede global da Vercel.</li>
        <li className={styles.copy}><b>Neon</b>: base de dados e serviço de autenticação, com os dados guardados em Frankfurt (Alemanha).</li>
        <li className={styles.copy}><b>Resend</b>: envio dos emails com códigos de confirmação e de recuperação.</li>
      </ul>
      <p className={styles.copy}>Estas empresas têm sede nos Estados Unidos. Mesmo com os dados guardados na União Europeia, pode haver acesso ou transferência para fora da UE (por exemplo, para suporte técnico ou envio de emails). Nesses casos, a transferência apoia-se na decisão de adequação da Comissão Europeia para os EUA (EU-U.S. Data Privacy Framework), quando a empresa está certificada, ou nas cláusulas contratuais-tipo aprovadas pela Comissão Europeia, previstas nos acordos de tratamento de dados destes prestadores. Se entrares com Google ou Microsoft, essas empresas tratam os dados da tua conta delas como responsáveis próprios, segundo as suas políticas de privacidade.</p>
    </div>

    <div className={styles.section}>
      <h2>Ranking</h2>
      <p className={styles.copy}>Nesta versão, o ranking não é partilhado com outros alunos e não pedimos escola, distrito nem região. O XP semanal e a divisão fazem parte do teu progresso e, com conta, são guardados online como o resto do progresso. O ranking mede esforço e nunca usa Domínio, notas ou resultados de exames. Se no futuro existir um ranking entre alunos ou por escola, será pedida uma escolha explícita antes de usar qualquer dado adicional.</p>
    </div>

    <div className={styles.section}>
      <h2>Telemetria opcional do piloto</h2>
      <p className={styles.copy}>A telemetria pedagógica do piloto é opcional e só é enviada quando existe consentimento ativo. Pode incluir frequência e duração de utilização, disciplina, resultado por pergunta, tempo gasto, data e feedback que decidas escrever. Esta telemetria não guarda o texto das respostas dadas às perguntas. Sem consentimento ativo, a utilização principal da APProva+ continua disponível.</p>
    </div>

    <div className={styles.section}>
      <h2>Contagens anónimas de utilização</h2>
      <p className={styles.copy}>Para sabermos se a app está a ajudar, contamos de forma anónima quantas vezes, por dia, alguém dá certos passos (por exemplo, abrir a app, terminar um diagnóstico ou voltar no dia seguinte). Cada dispositivo conta cada passo no máximo uma vez e guardamos apenas o total diário, separado pela origem do primeiro acesso numa lista fechada de categorias (por exemplo, Instagram, TikTok, escola ou acesso direto): não guardamos conta, nome, email, endereço IP, identificador do dispositivo, endereço de origem nem respostas.</p>
    </div>

    <div className={styles.section}>
      <h2>Diagnóstico técnico de erros</h2>
      <p className={styles.copy}>Quando ocorre uma falha inesperada no browser, a app pode enviar um relatório técnico mínimo para conseguirmos perceber e corrigir o problema. Esse relatório contém o tipo de erro, o ecrã lógico onde aconteceu, o caminho da página, referências técnicas da falha, versão da aplicação e informação do browser. Não inclui o texto das respostas, palavra-passe ou email do aluno. Estes registos são usados apenas para fiabilidade, segurança e investigação de erros e ficam só nos registos técnicos do alojamento, que os apaga automaticamente (no máximo ao fim de 30 dias).</p>
    </div>

    <div className={styles.section}>
      <h2>Recomendações automáticas</h2>
      <p className={styles.copy}>A app usa as tuas respostas para estimar o que já dominas e recomendar o que estudar a seguir, e corrige automaticamente algumas respostas. Estas estimativas servem só para orientar o estudo: não são notas oficiais e não produzem efeitos jurídicos nem outros efeitos igualmente significativos sobre ti.</p>
    </div>

    <div className={styles.section}>
      <h2>Os teus direitos</h2>
      <p className={styles.copy}>Podes pedir-nos acesso aos teus dados e uma cópia deles, a correção do que estiver errado, o apagamento, a limitação do tratamento e a portabilidade dos dados que nos deste. Podes opor-te aos tratamentos baseados em interesse legítimo e retirar a qualquer momento um consentimento que tenhas dado. Para isso, escreve para o contacto de privacidade indicado acima; respondemos no prazo máximo de um mês. Muitas destas ações também estão disponíveis na própria app (por exemplo, alterar o perfil ou eliminar a conta).</p>
      <p className={styles.copy}>Tens também o direito de apresentar queixa à autoridade de controlo, a Comissão Nacional de Proteção de Dados (CNPD), em <a href="https://www.cnpd.pt" target="_blank" rel="noopener noreferrer">www.cnpd.pt</a>.</p>
    </div>

    <div className={styles.section}>
      <h2>Eliminar a conta</h2>
      <p className={styles.copy}>Podes eliminar a tua conta a qualquer momento na própria app (Conta → Eliminar conta). A eliminação apaga a conta, as sessões, o progresso guardado online e o seu histórico de versões, e o registo de aceitação dos termos, de forma imediata, assim como os dados de estudo do dispositivo onde a eliminas. Ficam apenas as contagens diárias anónimas e os reportes de perguntas, que não identificam ninguém. <Link href="/eliminar-conta">Saber como eliminar a conta</Link>.</p>
    </div>

    <div className={styles.section}>
      <h2>O que não fazemos</h2>
      <p className={styles.copy}>A APProva+ não vende dados pessoais, não usa dados académicos para publicidade e não envia o texto das respostas para a telemetria do piloto ou para os relatórios técnicos de erro. A informação académica apresentada pela app serve para apoiar o estudo e não é uma classificação oficial.</p>
    </div>

    <div className={styles.section}>
      <h2>Quem trata os dados e com que fundamento</h2>
      <p className={styles.copy}>O responsável pelo tratamento é a pessoa identificada no final desta página. Tratamos os dados da conta (nome, email e palavra-passe, esta última guardada apenas pelo serviço de autenticação e de forma cifrada) e o progresso de estudo para prestar o serviço que pedes ao criar conta, isto é, para executar o acordo de utilização da APProva+ (artigo 6.º, n.º 1, alínea b), do RGPD). Usamos registos técnicos e medidas contra abuso por interesse legítimo em manter o serviço seguro e a funcionar (alínea f). A telemetria do piloto depende do teu consentimento (alínea a), que podes retirar a qualquer momento.</p>
    </div>

    <div className={styles.section}>
      <h2>Idade mínima</h2>
      <p className={styles.copy}>Para criar conta tens de ter pelo menos 13 anos, idade a partir da qual a lei portuguesa permite que consintas sozinho na utilização de serviços da sociedade da informação (Lei n.º 58/2019, artigo 16.º). Se tiveres menos de 13 anos, não cries conta. Se um encarregado de educação souber que uma criança com menos de 13 anos criou conta, pode pedir a sua eliminação através do contacto de privacidade.</p>
    </div>

    <div className={styles.section}>
      <h2>Onde ficam os dados e quem nos ajuda</h2>
      <p className={styles.copy}>A aplicação é alojada pela Vercel Inc. (o processamento no servidor, incluindo a conta e o progresso, ocorre na União Europeia, região de Frankfurt; os ficheiros públicos da aplicação, sem dados pessoais, são distribuídos por uma rede global) e a conta e o progresso online são guardados pela Neon Inc. (base de dados na União Europeia, região de Frankfurt). Estas empresas atuam como subcontratantes, tratam os dados apenas para prestar estes serviços e estão sujeitas a acordos de proteção de dados. Por serem empresas sediadas nos Estados Unidos, pode haver acesso a partir de fora da União Europeia em situações de suporte ou segurança; nesses casos aplicam-se as garantias previstas no RGPD, como o Quadro de Privacidade de Dados UE-EUA ou cláusulas contratuais-tipo. Não partilhamos dados com outras entidades nem os usamos para publicidade.</p>
    </div>

    <div className={styles.section}>
      <h2>Reportes de problemas em perguntas</h2>
      <p className={styles.copy}>Quando usas «Reportar problema nesta pergunta», guardamos apenas a identificação da pergunta, a disciplina, o tipo de problema e a data. O reporte não guarda o teu nome, email, identificador de conta nem texto escrito por ti, e serve apenas para corrigir conteúdo.</p>
    </div>

    <div className={styles.section}>
      <h2>Durante quanto tempo guardamos</h2>
      <p className={styles.copy}>A conta e o progresso online são guardados enquanto a conta estiver ativa. Uma conta sem utilização durante 24 meses é eliminada, juntamente com o progresso online. Os reportes de perguntas são guardados durante 12 meses. Os dados da telemetria do piloto são guardados até à data indicada no consentimento do piloto. O progresso guardado no teu dispositivo fica no browser até o apagares ou terminares sessão; ao terminar sessão, o progresso da conta deixa de estar visível neste dispositivo.</p>
    </div>

    <div className={styles.section}>
      <h2>Os teus direitos</h2>
      <p className={styles.copy}>Podes pedir acesso aos teus dados, a sua correção, eliminação, limitação do tratamento ou portabilidade, e opor-te ao tratamento baseado em interesse legítimo, através do contacto de privacidade indicado abaixo. Respondemos no prazo de um mês. Os encarregados de educação de alunos menores podem pedir a eliminação da conta do seu educando pelo mesmo contacto. Tens também o direito de apresentar reclamação à Comissão Nacional de Proteção de Dados (CNPD, www.cnpd.pt).</p>
    </div>

    <div className={styles.section}>
      <h2>Controlos do piloto</h2>
      <p className={styles.copy}>Se tiveres aderido à telemetria do piloto, podes retirar o consentimento a qualquer momento ou pedir a eliminação desses dados nas Definições. Retirar o consentimento bloqueia imediatamente novos envios; apagar os dados é uma ação separada.</p>
    </div>

    <div className={styles.section}>
      <h2>Alterações a esta política</h2>
      <p className={styles.copy}>Se mudarmos a forma como tratamos os teus dados, atualizamos esta página e a data no topo. Mudanças que exijam uma nova escolha tua serão pedidas na app.</p>
    </div>

    <div className={styles.links}><Link href="/termos">Termos de utilização</Link><Link href="/definicoes">Definições de privacidade</Link><Link href="/piloto/encarregado">Informação para encarregado de educação</Link></div>
  </section></main>;
}
