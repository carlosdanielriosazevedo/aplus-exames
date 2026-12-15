// Gera mobile/www: o código do site empacotado dentro da app Android/iOS
// (Fase 2 do plano «app de topo», docs/operations/plano-app-de-topo.md).
//
// - Copia o código para uma pasta de trabalho (.mobile-build), sem as rotas do
//   servidor (app/api) nem as páginas que precisam dele (essas abrem no site).
// - Faz um build estático do Next.js (output:"export") em modo "packaged":
//   pedidos ao servidor por endereço absoluto (app/lib/appShell.js).
// - Copia o resultado para mobile/www.
//
// Uso: node scripts/build-mobile-web.mjs
//   APP_API_ORIGIN    servidor da API (por omissão https://aplus-exames.vercel.app).
//                     Tem de ser diferente de https://approvamais.pt, que é a origem
//                     da própria app no Android (ver mobile/scripts/packaged-config.mjs).
import fs from "node:fs";
import path from "node:path";
import {spawnSync} from "node:child_process";

const root=process.cwd();
const work=path.join(root,".mobile-build");
const out=path.join(root,"mobile","www");
const apiOrigin=String(process.env.APP_API_ORIGIN||"https://aplus-exames.vercel.app").replace(/\/+$/u,"");

if(!/^https:\/\/[a-z0-9.-]+$/u.test(apiOrigin))throw new Error(`APP_API_ORIGIN inválido: ${apiOrigin}`);
if(apiOrigin==="https://approvamais.pt")throw new Error("APP_API_ORIGIN não pode ser a origem da app (https://approvamais.pt).");

// Só o ecrã principal vai dentro da app. Estas partes ficam no site.
const EXCLUDED_APP_PATHS=new Set([
  "api",
  ".well-known",
  "internal",
  "definicoes",
  "eliminar-conta",
  "formula-a11y-check",
  "participar-validacao",
  "piloto",
  "privacidade",
  "termos",
  "portugues-mini-exame/page.js",
  "manifest.js",
  "opengraph-image.js",
  "robots.js",
  "sitemap.js"
]);
// O service worker e a página offline do site não fazem sentido dentro da app.
// Imagens antigas que o código já não usa também ficam de fora (só pesam).
const EXCLUDED_PUBLIC_PATHS=new Set([
  "sw.js",
  "offline.html",
  "brand/apronso-splash-approved.webp",
  "brand/approva-splash-user-exact-20261030.png",
  "brand/apronso-splash-final.webp",
  "brand/apronso-splash-locked-20261030.webp"
]);

function copyTree(from,to,excluded,prefix=""){
  fs.mkdirSync(to,{recursive:true});
  for(const entry of fs.readdirSync(from,{withFileTypes:true})){
    const rel=prefix?`${prefix}/${entry.name}`:entry.name;
    if(excluded.has(rel))continue;
    const source=path.join(from,entry.name);
    const target=path.join(to,entry.name);
    if(entry.isDirectory())copyTree(source,target,excluded,rel);
    else if(entry.isFile())fs.copyFileSync(source,target);
  }
}

fs.rmSync(work,{recursive:true,force:true});
fs.mkdirSync(work,{recursive:true});
copyTree(path.join(root,"app"),path.join(work,"app"),EXCLUDED_APP_PATHS);
copyTree(path.join(root,"content"),path.join(work,"content"),new Set());
copyTree(path.join(root,"public"),path.join(work,"public"),EXCLUDED_PUBLIC_PATHS);
fs.copyFileSync(path.join(root,"package.json"),path.join(work,"package.json"));
fs.symlinkSync(path.join(root,"node_modules"),path.join(work,"node_modules"),"dir");
fs.writeFileSync(path.join(work,"next.config.mjs"),`// Gerado por scripts/build-mobile-web.mjs.
export default {
  output:"export",
  images:{unoptimized:true},
  eslint:{ignoreDuringBuilds:true}
};
`);

function buildLabel(){
  const git=spawnSync("git",["rev-parse","--short","HEAD"],{cwd:root,encoding:"utf8"});
  const sha=(git.status===0?git.stdout.trim():"")||String(process.env.GITHUB_SHA||"").slice(0,7)||"local";
  return `${sha} · ${new Date().toISOString().slice(0,10)}`;
}

const env={
  ...process.env,
  NEXT_PUBLIC_APP_BUILD:buildLabel(),
  NEXT_TELEMETRY_DISABLED:"1",
  NEXT_PUBLIC_APP_SHELL:"packaged",
  NEXT_PUBLIC_APP_API_ORIGIN:apiOrigin,
  // Igual à produção (Vercel, 2026-12-15): conta obrigatória depois do 1.º diagnóstico.
  NEXT_PUBLIC_APPROVA_REQUIRE_ACCOUNT:process.env.NEXT_PUBLIC_APPROVA_REQUIRE_ACCOUNT??"1"
};
// Nada de opções internas nem de ferramentas de desenvolvimento dentro da app.
for(const key of ["APLUS_INTERNAL_TOOLS","FORMULA_A11Y_FIXTURE","NEXT_PUBLIC_APPROVA_RANKING","DATABASE_URL"])delete env[key];

const build=spawnSync(process.execPath,[path.join(root,"node_modules","next","dist","bin","next"),"build"],{cwd:work,env,stdio:"inherit"});
if(build.status!==0)throw new Error(`O build estático falhou (código ${build.status}).`);

const exported=path.join(work,"out");
if(!fs.existsSync(path.join(exported,"index.html")))throw new Error("O build estático não gerou index.html.");
fs.rmSync(out,{recursive:true,force:true});
copyTree(exported,out,new Set());
fs.writeFileSync(path.join(out,"approva-shell.json"),JSON.stringify({shell:"packaged",apiOrigin,build:env.NEXT_PUBLIC_APP_BUILD,builtAt:new Date().toISOString()},null,2)+"\n");

let files=0,bytes=0;
(function count(dir){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,entry.name);if(entry.isDirectory())count(p);else{files+=1;bytes+=fs.statSync(p).size}}})(out);
console.log(`mobile/www: ${files} ficheiros, ${(bytes/1024/1024).toFixed(1)} MB · API ${apiOrigin}`);
