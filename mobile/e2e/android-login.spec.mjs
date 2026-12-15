// Login real na app empacotada (Fase 2), no emulador, contra o servidor de produção.
//
// É o travão do plano: «se o login não funcionar de forma segura, parar». Cria uma conta
// FICTÍCIA (email em example.com, domínio reservado que não recebe correio), verifica a sessão,
// a gravação do progresso na conta e a sessão depois de fechar e reabrir a app, e no fim apaga a
// conta pela própria app (Conta → Eliminar conta). Se algo falhar a meio, o fim do teste apaga a
// conta pelo servidor.
//
// Só corre à mão (Actions → Android build → Run workflow, com «login_e2e»), para não criar contas
// em cada build: cada execução conta uma conta criada nas contagens anónimas do dia.
import {test,expect} from "@playwright/test";
import crypto from "node:crypto";
import {API,GATE_HEADING,PKG,adb,adbTry,connectDevice,dismissIntro,finishDevice,launch,mathState,note,setOnline,shot,sleep,stopApp} from "./androidHarness.mjs";

const PACKAGED_APK=process.env.APPROVA_PACKAGED_APK;
const RUN_ID=`${Date.now().toString(36)}${crypto.randomBytes(3).toString("hex")}`;
const EMAIL=`approva-e2e-${RUN_ID}@example.com`;
const PASSWORD=`E2e-${crypto.randomBytes(12).toString("base64url")}`;

let page=null;
let created=false;
let deleted=false;

// Pedido ao servidor feito de dentro da app: passa pelo canal nativo, com os cookies da app e a
// marca X-APProva-App (app/lib/appShell.js).
async function apiFetch(path,init={}){
  return page.evaluate(async({url,init})=>{
    const response=await fetch(url,{credentials:"include",cache:"no-store",...init});
    let body=null;
    try{body=await response.json()}catch{}
    return {status:response.status,body};
  },{url:`${API}${path}`,init});
}

test.beforeAll(async()=>{
  if(!PACKAGED_APK)throw new Error("falta APPROVA_PACKAGED_APK");
  await connectDevice();
});

test.afterAll(async()=>{
  if(created&&!deleted&&page){
    const cleanup=await apiFetch("/api/account/delete",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({password:PASSWORD,confirmation:"ELIMINAR"})}).catch(error=>({error:String(error)}));
    note("login · limpeza da conta fictícia pelo servidor",{status:cleanup.status,ok:cleanup.body?.ok??null,code:cleanup.body?.code??cleanup.error??null});
  }
  await finishDevice("login-");
});

test("login real: criar conta, sessão depois de reabrir, progresso na conta e eliminar conta",async()=>{
  await stopApp().catch(()=>{});
  adbTry("uninstall",PKG);
  await setOnline(true);
  adb("install",PACKAGED_APK);

  // Aluno que fez o primeiro diagnóstico sem conta: a app pede para criar conta.
  ({page}=await launch("login"));
  await expect(page.getByRole("button",{name:/Descobrir o meu nível/u})).toBeVisible({timeout:60_000});
  await page.evaluate(state=>localStorage.setItem("a25",JSON.stringify(state)),mathState());
  await page.reload();
  await expect(page.getByRole("heading",{name:GATE_HEADING})).toBeVisible({timeout:60_000});
  shot("20-login-pede-conta");

  const signup=page.locator(".realAuthForm");
  await signup.getByLabel("Nome",{exact:true}).fill("Teste automático");
  await signup.getByLabel("Email",{exact:true}).fill(EMAIL);
  await signup.getByLabel("Palavra-passe",{exact:true}).fill(PASSWORD);
  await page.locator(".signupConsent input[type=checkbox]").check();
  await signup.getByRole("button",{name:"Criar conta",exact:true}).click();
  created=true;

  // Sessão iniciada: a app abre e o servidor reconhece o aluno.
  await expect(page.getByRole("heading",{name:GATE_HEADING})).toHaveCount(0,{timeout:60_000});
  await expect(page.locator(".adaptivePath")).toBeVisible({timeout:60_000});
  await dismissIntro(page);
  const session=await apiFetch("/api/auth/session");
  expect(session.status,"sessão no servidor depois de criar conta").toBe(200);
  expect(session.body?.user?.email).toBe(EMAIL);
  shot("21-login-conta-criada");

  // O progresso sobe para a conta.
  let cloud=null;
  for(let i=0;i<30;i++){
    cloud=await apiFetch("/api/cloud/state");
    if(cloud.status===200&&JSON.stringify(cloud.body?.data||{}).includes('"diagnosticDone":true'))break;
    await sleep(2000);
  }
  note("login · progresso na conta",{status:cloud?.status,gravado:JSON.stringify(cloud?.body?.data||{}).includes('"diagnosticDone":true')});
  expect(JSON.stringify(cloud?.body?.data||{}),"progresso gravado na conta").toContain('"diagnosticDone":true');

  // Fechar e reabrir: continua com sessão iniciada (os cookies nativos ficam no telemóvel).
  await stopApp();
  ({page}=await launch("login-reabrir"));
  await expect(page.locator(".adaptivePath")).toBeVisible({timeout:60_000});
  await expect(page.getByRole("heading",{name:GATE_HEADING})).toHaveCount(0);
  const again=await apiFetch("/api/auth/session");
  expect(again.status,"sessão depois de fechar e reabrir a app").toBe(200);
  await dismissIntro(page);
  shot("22-login-sessao-depois-de-reabrir");

  // Eliminar a conta pela app.
  await page.locator("details.studentMenu > summary").first().click();
  await page.locator("details.studentMenu").getByRole("button",{name:"Conta e progresso",exact:true}).first().click();
  await page.locator("details.deleteAccount > summary").click();
  const form=page.locator(".deleteAccountForm");
  await form.getByLabel("Palavra-passe").fill(PASSWORD);
  await form.getByLabel("Escreve ELIMINAR para confirmar").fill("ELIMINAR");
  shot("23-login-eliminar-conta");
  await form.getByRole("button",{name:"Eliminar conta definitivamente"}).click();
  await expect(page.getByText("A tua conta foi eliminada.",{exact:false})).toBeVisible({timeout:60_000});
  deleted=true;
  shot("24-login-conta-eliminada");
  const gone=await apiFetch("/api/auth/session");
  expect(gone.status,"sem sessão depois de eliminar a conta").toBe(401);
  const local=await page.evaluate(()=>localStorage.getItem("a25"));
  note("login · dados de estudo no telemóvel depois de eliminar",local?"ainda existem":"apagados");
});
