// Configuração Capacitor da app empacotada (Fase 2 do plano «app de topo»).
//
// Por omissão (mobile/capacitor.config.json) a app abre o site (server.url). Este
// script transforma essa configuração na da app empacotada, que abre o código
// que vai dentro dela (mobile/www, gerado por scripts/build-mobile-web.mjs):
//
// - sem server.url nem errorPath: nada de abrir o site;
// - Android em https://approvamais.pt (hostname + esquema https): é a mesma origem
//   da app que abria o site, por isso o progresso guardado no telemóvel dos
//   testadores (localStorage) continua lá;
// - CapacitorHttp ligado: os pedidos ao servidor (https://aplus-exames.vercel.app)
//   saem pelo canal nativo do telemóvel, com os cookies da sessão e sem CORS.
//
// Só corre no CI (android-build.yml) e localmente para testes; o ficheiro do
// repositório fica sempre na versão que abre o site até o product owner confirmar
// a app empacotada no telemóvel.
//
// Uso (a partir de mobile/): node scripts/packaged-config.mjs [entrada] [saída]
import fs from "node:fs";
import path from "node:path";

export const PACKAGED_HOSTNAME="approvamais.pt";

export function packagedCapacitorConfig(base){
  const config=structuredClone(base);
  const {url,errorPath,...server}=config.server||{};
  config.server={...server,hostname:PACKAGED_HOSTNAME,androidScheme:"https",cleartext:false};
  config.plugins={...(config.plugins||{}),CapacitorHttp:{enabled:true}};
  return config;
}

export function assertPackagedWebDir(webDir){
  const shellFile=path.join(webDir,"approva-shell.json");
  if(!fs.existsSync(shellFile))throw new Error(`${shellFile} não existe: corre primeiro node scripts/build-mobile-web.mjs na raiz do repositório.`);
  const shell=JSON.parse(fs.readFileSync(shellFile,"utf8"));
  if(shell.shell!=="packaged"||!/^https:\/\//u.test(shell.apiOrigin||""))throw new Error(`${shellFile} não descreve uma app empacotada.`);
  if(shell.apiOrigin===`https://${PACKAGED_HOSTNAME}`)throw new Error("A API não pode estar na origem da própria app.");
  const index=fs.readFileSync(path.join(webDir,"index.html"),"utf8");
  if(/window\.location\.replace\(["']https:\/\/approvamais\.pt/u.test(index))throw new Error("mobile/www ainda é a página que redireciona para o site.");
  return shell;
}

if(import.meta.url===`file://${process.argv[1]}`){
  const input=process.argv[2]||"capacitor.config.json";
  const output=process.argv[3]||input;
  const base=JSON.parse(fs.readFileSync(input,"utf8"));
  const shell=assertPackagedWebDir(path.resolve(path.dirname(input),base.webDir||"www"));
  const config=packagedCapacitorConfig(base);
  fs.writeFileSync(output,JSON.stringify(config,null,2)+"\n");
  console.log(`Capacitor empacotado: https://${config.server.hostname} (local) · API ${shell.apiOrigin}`);
}
