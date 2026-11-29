import Link from "next/link";
import styles from "../piloto/pilot.module.css";
import {pilotPublicFields} from "../lib/pilotCopy";

export const metadata={title:"Privacidade · APProva+",alternates:{canonical:"/privacidade"}};

// Informação do art. 13.º do RGPD. Descreve apenas o que o código recolhe; mudar
// este texto implica mudar PRIVACY_VERSION (app/lib/legalVersions.js).
const UPDATED_AT="29 de novembro de 2026";

function PublicContact(){
  const {responsible,email}=pilotPublicFields();
  const configured=!responsible.startsWith("[")&&!email.startsWith("[");
  return <div className={styles.section}>
    <h2>Responsável e contacto</h2>
    {configured
      ?<p className={styles.copy}>Responsável pelo tratamento dos dados: <b>{responsible}</b>. Para questões de privacidade, pedidos de acesso ou qualquer outro direito sobre os teus dados: <b>{email}</b>.</p>
      :<p className={styles.copy}><b>Informação formal ainda por configurar.</b> A identificação pública do responsável pelo serviço e o contacto de privacidade têm de estar configurados antes da abertura pública. Esta versão não inventa esses dados.</p>}
  </div>;
}

// Cada tratamento: que dados, para quê, com que fundamento (art. 6.º do RGPD) e
// durante quanto tempo.
function Treatment({title,data,purpose,basis,retention,children}){
  return <div className={styles.section}>
    <h3>{title}</h3>
    <ul className={styles.copy}>
      <li><b>Dados:</b> {data}</li>
      <li><b>Para quê:</b> {purpose}</li>
      <li><b>Fundamento:</b> {basis}</li>
      <li><b>Quanto tempo:</b> {retention}</li>
    </ul>
    {children}
  </div>;
}

export default function PrivacyPage(){
  return <main className={styles.page}><section className={styles.wrap}>
    <p><b>APProva+ · Privacidade</b></p>
    <h1>Os teus dados, explicados sem complicar</h1>
    <p className={styles.copy}>A APProva+ foi desenhada para permitir estudar com o mínimo de dados necessário. Algumas informações ficam apenas no teu dispositivo; outras só são guardadas online quando usas funcionalidades que o exigem, como uma conta; e a telemetria do piloto continua separada e depende de consentimento.</p>
    <p className={`${styles.copy} ${styles.small}`}>Última atualização: {UPDATED_AT}.</p>

    <PublicContact/>

    <div className={styles.section}>
      <h2>Utilizadores menores e encarregados de educação</h2>
      <p className={styles.copy}>A APProva+ destina-se a alunos do ensino secundário e foi desenhada para minimizar os dados pedidos. Para criar conta é preciso ter 13 anos ou mais. Funcionalidades opcionais que usem dados adicionais, como participação num piloto ou ranking escolar, identificam a escolha correspondente. Se fores menor, envolve o teu encarregado de educação sempre que uma funcionalidade peça uma decisão adicional sobre utilização de dados. Os encarregados de educação podem consultar a informação própria e contactar-nos através do endereço de privacidade indicado acima.</p>
    </div>

    <div className={styles.section}>
      <h2>Que dados tratamos, para quê e durante quanto tempo</h2>
      <p className={styles.copy}>Os fundamentos indicados são os do artigo 6.º, n.º 1, do Regulamento Geral sobre a Proteção de Dados (RGPD): <b>contrato</b> (alínea b), o necessário para prestar o serviço que pedes, nos termos de utilização), <b>interesse legítimo</b> (alínea f)) e <b>consentimento</b> (alínea a)).</p>
    </div>

    <Treatment title="Estudo guardado no teu dispositivo"
      data="disciplinas escolhidas, ano e percurso escolar, nota recente, objetivo, matéria dada, progresso académico e sessões em pausa (incluindo respostas de uma prova que ainda não terminaste)."
      purpose="fechares a app e voltares sem recomeçar do zero."
      basis="contrato. O armazenamento no browser é estritamente necessário para este serviço."
      retention="fica no dispositivo até limpares os dados do browser ou eliminares a conta. Estes dados não nos são enviados, exceto a cópia na conta descrita abaixo.">
      <p className={styles.copy}>Se o browser bloquear esse armazenamento, a APProva+ pode usar temporariamente a memória do separador para não impedir o estudo; nesse caso mostramos um aviso porque fechar ou atualizar o separador pode eliminar o que ainda não ficou guardado de forma durável.</p>
    </Treatment>

    <Treatment title="Conta"
      data="email; nome (opcional; sem nome, a conta fica como «Aluno»); palavra-passe, guardada apenas pelo serviço de autenticação (a APProva+ não a vê nem a guarda nos dados de progresso); e dados técnicos das sessões iniciadas (datas, endereço IP e browser)."
      purpose="criar a conta, entrar, recuperar a palavra-passe e proteger a conta."
      basis="contrato."
      retention="enquanto a conta existir. Cada sessão termina quando sais ou quando expira. Ao eliminar a conta, estes dados são apagados de imediato.">
      <p className={styles.copy}>Depois do primeiro diagnóstico, é preciso conta para continuar a usar a app. Sem email e palavra-passe (ou sem entrar com Google ou Microsoft) não é possível criá-la.</p>
    </Treatment>

    <Treatment title="Progresso guardado na conta"
      data="uma cópia limitada do estudo, feita a partir de uma lista fechada de campos: disciplinas, ano e percurso escolar, nota recente, data prevista do exame, objetivo e matéria dada de cada disciplina, resultados e estimativas de domínio, histórico de missões e exames, XP e sequência. Antes de gravar, a app retira o texto das tuas respostas. Guardamos também versões anteriores desta cópia, para recuperar o progresso se algo correr mal."
      purpose="não perderes o estudo e continuares noutro dispositivo."
      basis="contrato."
      retention="enquanto a conta existir. A cópia e as versões anteriores são apagadas quando eliminas a conta."/>

    <Treatment title="Registo da aceitação dos termos"
      data="a confirmação de que tens 13 anos ou mais e aceitaste os termos e esta política, as versões desses textos e a data."
      purpose="conseguirmos demonstrar essa aceitação."
      basis="interesse legítimo em provar a aceitação."
      retention="enquanto a conta existir; é apagado com a conta."/>

    <Treatment title="Emails com códigos"
      data="o teu email e o conteúdo da mensagem (o código de confirmação ou de recuperação da palavra-passe)."
      purpose="confirmar o email e recuperar o acesso à conta."
      basis="contrato."
      retention="a APProva+ não guarda estes emails. O serviço de envio de email mantém registos dos envios durante o prazo definido nas suas regras."/>

    <Treatment title="Entrar com Google ou Microsoft"
      data="o nome e o email que essa conta partilha connosco. Não recebemos a palavra-passe dessa conta."
      purpose="entrares sem criar uma palavra-passe nova."
      basis="contrato (és tu que escolhes esta forma de entrar)."
      retention="como os dados da conta (acima).">
      <p className={styles.copy}>A Google e a Microsoft tratam os dados da tua conta delas como responsáveis próprios, segundo as suas políticas de privacidade.</p>
    </Treatment>

    <Treatment title="Ranking"
      data="quando aderires a um ranking escolar: o ano escolar, a escola indicada e os dados competitivos necessários para calcular a posição."
      purpose="mostrar a tua posição no ranking escolhido."
      basis="consentimento: a participação depende de uma escolha explícita e podes retirá-la a qualquer momento, sem afetar o resto da app."
      retention="até retirares a adesão ou eliminares a conta.">
      <p className={styles.copy}>A participação em rankings escolares depende de uma escolha explícita. Não precisas de indicar escola para usar as restantes áreas da aplicação.</p>
    </Treatment>

    <Treatment title="Telemetria opcional do piloto"
      data="frequência e duração de utilização, disciplina, resultado por pergunta, tempo gasto, data e feedback que decidas escrever. Esta telemetria não guarda o texto das respostas dadas às perguntas."
      purpose="perceber onde a app confunde ou é difícil, e melhorá-la. Só existe no piloto fechado."
      basis="consentimento."
      retention="até à data de fim do piloto indicada no consentimento; depois os dados são apagados ou tornados anónimos.">
      <p className={styles.copy}>A telemetria pedagógica do piloto é opcional e só é enviada quando existe consentimento ativo. Sem consentimento ativo, a utilização principal da APProva+ continua disponível.</p>
    </Treatment>

    <Treatment title="Reportes de problemas nas perguntas"
      data="a pergunta, a disciplina, o tipo de problema e a versão da app. Não guardamos conta, nome, email nem as tuas respostas. Para evitar abusos, um código derivado da conta é usado apenas em memória, durante uma hora, e nunca é gravado."
      purpose="corrigir perguntas erradas ou pouco claras."
      basis="interesse legítimo em garantir a qualidade do conteúdo."
      retention="como não identificam ninguém, são guardados enquanto forem úteis para melhorar o conteúdo."/>

    <Treatment title="Contagens anónimas de utilização"
      data="totais diários de certos passos (por exemplo, abrir a app, terminar um diagnóstico ou voltar no dia seguinte), separados pela origem do primeiro acesso numa lista fechada de categorias (por exemplo, Instagram, TikTok, escola ou acesso direto)."
      purpose="sabermos se a app está a ajudar."
      basis="interesse legítimo. Os totais guardados não são dados pessoais."
      retention="os totais diários anónimos são guardados enquanto forem úteis para acompanhar a app.">
      <p className={styles.copy}>Cada dispositivo conta cada passo no máximo uma vez e guardamos apenas o total diário: não guardamos conta, nome, email, endereço IP, identificador do dispositivo, endereço de origem nem respostas.</p>
    </Treatment>

    <Treatment title="Diagnóstico técnico de erros"
      data="o tipo de erro, o ecrã lógico onde aconteceu, o caminho da página, referências técnicas da falha, versão da aplicação e informação do browser. Não inclui o texto das respostas, palavra-passe ou email do aluno."
      purpose="perceber e corrigir falhas, e manter a app segura."
      basis="interesse legítimo em manter a app segura e a funcionar."
      retention="nos registos técnicos do serviço de alojamento, que os apaga automaticamente ao fim do prazo de retenção desses registos.">
      <p className={styles.copy}>Quando ocorre uma falha inesperada no browser, a app pode enviar um relatório técnico mínimo para conseguirmos perceber e corrigir o problema. Estes registos são usados apenas para fiabilidade, segurança e investigação de erros.</p>
    </Treatment>

    <Treatment title="Registos técnicos do alojamento"
      data="como em qualquer site, o serviço de alojamento regista os pedidos feitos à app: endereço IP, página pedida, data e hora e browser."
      purpose="segurança, prevenção de abusos e funcionamento do serviço."
      basis="interesse legítimo."
      retention="prazo curto, definido pelo serviço de alojamento, após o qual são apagados automaticamente."/>

    <div className={styles.section}>
      <h2>Quem trata os dados por nossa conta</h2>
      <p className={styles.copy}>Usamos três prestadores de serviços (subcontratantes), que só podem tratar os dados segundo as nossas instruções, ao abrigo de um acordo de tratamento de dados (artigo 28.º do RGPD):</p>
      <ul className={styles.copy}>
        <li><b>Vercel Inc.</b> (EUA): alojamento da app e do servidor, que corre em Frankfurt (Alemanha); registos técnicos e tarefas agendadas.</li>
        <li><b>Neon</b> (Neon, LLC, EUA, do grupo Databricks): base de dados (progresso guardado na conta, registos de aceitação, reportes e contagens) e serviço de autenticação (contas e sessões).</li>
        <li><b>Resend, Inc.</b> (EUA): envio dos emails com códigos.</li>
      </ul>
      <p className={styles.copy}>Não partilhamos dados com outras entidades para fins próprios delas.</p>
    </div>

    <div className={styles.section}>
      <h2>Transferências para fora da União Europeia</h2>
      <p className={styles.copy}>Estes três prestadores têm sede nos Estados Unidos. Mesmo quando os dados estão alojados na União Europeia, podem ser acedidos a partir dos Estados Unidos, por exemplo para suporte técnico ou segurança. Estas transferências baseiam-se na decisão de adequação da Comissão Europeia relativa ao Quadro de Privacidade de Dados UE-EUA (Decisão de Execução (UE) 2023/1795), para as empresas certificadas nesse quadro, e nas cláusulas contratuais-tipo aprovadas pela Comissão Europeia (Decisão de Execução (UE) 2021/914), incluídas nos acordos de tratamento de dados destes prestadores. Podes pedir-nos mais informação sobre estas garantias através do contacto de privacidade.</p>
    </div>

    <div className={styles.section}>
      <h2>Os teus direitos</h2>
      <p className={styles.copy}>Podes pedir acesso aos teus dados, a sua correção, o apagamento, a limitação do tratamento e a portabilidade (receber os dados que nos deste num formato de uso comum), e podes opor-te aos tratamentos baseados em interesse legítimo. Quando o fundamento é o consentimento, podes retirá-lo a qualquer momento, sem afetar o tratamento feito antes. Algumas destas ações fazem-se na própria app (alterar o perfil escolar, eliminar a conta); para as restantes, usa o contacto de privacidade. Respondemos no prazo de um mês.</p>
    </div>

    <div className={styles.section}>
      <h2>Direito de apresentar queixa</h2>
      <p className={styles.copy}>Se considerares que os teus dados não estão a ser bem tratados, podes apresentar queixa à <b>Comissão Nacional de Proteção de Dados (CNPD)</b>, a autoridade de controlo em Portugal: <a href="https://www.cnpd.pt" target="_blank" rel="noopener noreferrer">www.cnpd.pt</a>. Podes também falar connosco primeiro, através do contacto de privacidade.</p>
    </div>

    <div className={styles.section}>
      <h2>Recomendações e correção automáticas</h2>
      <p className={styles.copy}>A app escolhe perguntas, corrige respostas e sugere o que estudar de forma automática, para te ajudar a estudar. Estas estimativas não são uma classificação oficial e não produzem efeitos jurídicos nem outros efeitos significativos sobre ti; não são, por isso, decisões individuais automatizadas no sentido do artigo 22.º do RGPD.</p>
    </div>

    <div className={styles.section}>
      <h2>Eliminar a conta</h2>
      <p className={styles.copy}>Podes eliminar a tua conta a qualquer momento na própria app (Conta → Eliminar conta). A eliminação apaga a conta, as sessões, o progresso guardado online e as suas versões anteriores, o registo de aceitação dos termos e os dados de estudo do dispositivo, de forma imediata. Ficam apenas as contagens diárias anónimas e os reportes de perguntas, que não identificam ninguém. <Link href="/eliminar-conta">Saber como eliminar a conta</Link>.</p>
    </div>

    <div className={styles.section}>
      <h2>O que não fazemos</h2>
      <p className={styles.copy}>A APProva+ não vende dados pessoais, não usa dados académicos para publicidade e não envia o texto das respostas para a telemetria do piloto ou para os relatórios técnicos de erro. A informação académica apresentada pela app serve para apoiar o estudo e não é uma classificação oficial.</p>
    </div>

    <div className={styles.section}>
      <h2>Controlos do piloto</h2>
      <p className={styles.copy}>Se tiveres aderido à telemetria do piloto, podes retirar o consentimento a qualquer momento ou pedir a eliminação desses dados nas Definições. Retirar o consentimento bloqueia imediatamente novos envios; apagar os dados é uma ação separada.</p>
    </div>

    <div className={styles.links}><Link href="/termos">Termos de utilização</Link><Link href="/definicoes">Definições de privacidade</Link><Link href="/piloto/encarregado">Informação para encarregado de educação</Link></div>
  </section></main>;
}
