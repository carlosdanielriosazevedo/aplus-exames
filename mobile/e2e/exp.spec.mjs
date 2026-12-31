import {test,expect} from "@playwright/test";
import {ACTIVITY,PKG,adb,adbTry,connectDevice,dismissIntro,finishDevice,foregroundPackage,launch,mathAndPortugueseState,note,setOnline,shot,sleep,stopApp,uiSummary,webviewBounds} from "./androidHarness.mjs";
const WEB_APK=process.env.APPROVA_WEB_APK,PACKAGED_APK=process.env.APPROVA_PACKAGED_APK;
const read=page=>page.evaluate(()=>({url:location.href,texto:document.body.innerText.replace(/\s+/g," ").slice(0,260),sw:!!navigator.serviceWorker?.controller})).catch(e=>String(e.message).split("\n")[0]);
const dns=on=>adb("shell","su","0","iptables",on?"-D":"-I","OUTPUT","-p","udp","--dport","53","-j","REJECT");
const start=page=>page.getByRole("button",{name:/Descobrir o meu nível/u});
test.beforeAll(async()=>{await connectDevice()});
test.afterAll(async()=>{await finishDevice()});

test("site: primeira abertura com o DNS em baixo",async()=>{
  adbTry("uninstall",PKG);await setOnline(true);adb("install",WEB_APK);
  dns(false);
  const {page}=await launch("site");
  await sleep(20_000);
  note("sem DNS há 20 s",await read(page));shot("e1-sem-dns");
  // O aluno tenta à mão e falha.
  const retry=page.getByRole("button",{name:"Tentar outra vez",exact:true});
  if(await retry.isVisible().catch(()=>false)){await retry.click();await sleep(8000);note("depois de tentar à mão, ainda sem DNS",await read(page));shot("e2-tentou")}
  dns(true);const t=Date.now();
  let opened=false;
  for(let i=0;i<180&&!opened;i++){opened=await start(page).isVisible().catch(()=>false);if(!opened)await sleep(500)}
  note("abriu sozinha",opened?`sim, ${Math.round((Date.now()-t)/1000)} s depois de o DNS voltar`:`não, em ${Math.round((Date.now()-t)/1000)} s: ${JSON.stringify(await read(page))}`);shot("e3-fim");
});

test("segunda abertura sem rede: quem mostra a página",async()=>{
  await stopApp();adbTry("uninstall",PKG);await setOnline(true);adb("install",WEB_APK);
  let {page}=await launch("com-rede");
  for(let i=0;i<3&&!await start(page).isVisible().catch(()=>false);i++){await sleep(15_000);if(!await start(page).isVisible().catch(()=>false))await page.reload().catch(()=>{})}
  await expect(start(page)).toBeVisible({timeout:60_000});
  await page.evaluate(()=>Promise.race([navigator.serviceWorker.ready.then(()=>1),new Promise(r=>setTimeout(r,20_000))]));
  await sleep(3000);
  await stopApp();await setOnline(false);
  ({page}=await launch("sem-rede"));await sleep(8000);
  note("2.ª abertura em modo avião",await read(page));shot("e4-segunda-sem-rede");
  await setOnline(true);const t=Date.now();let opened=false;
  for(let i=0;i<60&&!opened;i++){opened=await start(page).isVisible().catch(()=>false);if(!opened)await sleep(500)}
  note("2.ª abertura: abriu sozinha com a rede de volta",opened?`sim, ${Math.round((Date.now()-t)/1000)} s`:`não, em 30 s: ${JSON.stringify(await read(page))}`);
});

test("menu: três pontos, fora e «voltar» do Android",async()=>{
  await stopApp();adbTry("uninstall",PKG);await setOnline(true);adb("install",PACKAGED_APK);await setOnline(false);
  const {page}=await launch("menu");
  await page.evaluate(state=>localStorage.setItem("a25",JSON.stringify({...state,activeSubjectId:"portuguese"})),mathAndPortugueseState());
  await page.reload();await expect(page.locator(".adaptivePath")).toBeVisible({timeout:60_000});await dismissIntro(page);
  const dpr=await page.evaluate(()=>devicePixelRatio),view=webviewBounds();
  const tap=async box=>{adb("shell","input","tap",String(Math.round(view.left+(box.x+box.width/2)*dpr)),String(Math.round(view.top+(box.y+box.height/2)*dpr)));await sleep(1200)};
  const open=()=>page.evaluate(()=>document.querySelector(".studentMenu").open),dots=page.locator(".studentMenu>summary"),panel=page.locator(".studentMenu>div");
  const button=await dots.boundingBox();
  await tap(button);const box=await panel.boundingBox();shot("e5-menu-aberto");
  note("menu",{aberto:await open(),botao:button,painel:box,insetTopo:await page.evaluate(()=>getComputedStyle(document.body).paddingTop),webview:adbTry("shell","dumpsys","package","com.google.android.webview").match(/versionName=(\S+)/)?.[1]});
  await tap(button);note("menu · segundo toque nos três pontos: aberto",await open());
  await tap(button);await tap({x:20,y:560,width:4,height:4});note("menu · toque fora: aberto",await open());
  await tap(button);note("menu · antes do voltar: aberto",await open());
  adb("shell","input","keyevent","KEYCODE_BACK");await sleep(1500);
  note("menu · voltar do Android",{aberto:await open(),primeiroPlano:foregroundPackage()});
  adb("shell","input","keyevent","KEYCODE_BACK");await sleep(1500);note("menu · segundo voltar",{primeiroPlano:foregroundPackage()});
});
