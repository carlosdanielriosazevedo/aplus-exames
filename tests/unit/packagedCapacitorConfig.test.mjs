import {describe,expect,it} from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {PACKAGED_HOSTNAME,assertPackagedWebDir,packagedCapacitorConfig} from "../../mobile/scripts/packaged-config.mjs";

const repoConfig=JSON.parse(fs.readFileSync(new URL("../../mobile/capacitor.config.json",import.meta.url),"utf8"));

describe("configuração Capacitor da app empacotada (Fase 2)",()=>{
  it("o repositório continua com a app que abre o site até o product owner a confirmar no telemóvel",()=>{
    expect(repoConfig.server.url).toBe("https://approvamais.pt");
    expect(repoConfig.server.errorPath).toBe("offline.html");
  });
  it("tira server.url e errorPath, abre em https://approvamais.pt local e liga o CapacitorHttp",()=>{
    const config=packagedCapacitorConfig(repoConfig);
    expect(config.server).toEqual({cleartext:false,hostname:PACKAGED_HOSTNAME,androidScheme:"https"});
    expect(config.plugins.CapacitorHttp).toEqual({enabled:true});
    // O resto fica igual: identificador, marca no user agent, ecrã de abertura.
    expect(config.appId).toBe(repoConfig.appId);
    expect(config.appendUserAgent).toBe(repoConfig.appendUserAgent);
    expect(config.plugins.SplashScreen).toEqual(repoConfig.plugins.SplashScreen);
    // Mesma origem da app atual: o progresso guardado no telemóvel continua lá.
    expect(`https://${config.server.hostname}`).toBe(repoConfig.server.url);
    // Não altera o objeto original.
    expect(repoConfig.server.url).toBe("https://approvamais.pt");
  });
});

describe("assertPackagedWebDir",()=>{
  function webDir({shell,index="<!doctype html><html><body>app</body></html>"}){
    const dir=fs.mkdtempSync(path.join(os.tmpdir(),"approva-www-"));
    fs.writeFileSync(path.join(dir,"index.html"),index);
    if(shell)fs.writeFileSync(path.join(dir,"approva-shell.json"),JSON.stringify(shell));
    return dir;
  }
  it("aceita o build empacotado",()=>{
    expect(assertPackagedWebDir(webDir({shell:{shell:"packaged",apiOrigin:"https://aplus-exames.vercel.app"}})).apiOrigin).toBe("https://aplus-exames.vercel.app");
  });
  it("recusa a pasta da app que abre o site",()=>{
    const index=fs.readFileSync(new URL("../../mobile/www/index.html",import.meta.url),"utf8");
    const looksLikeRedirect=/window\.location\.replace\(["']https:\/\/approvamais\.pt/u.test(index);
    // No repositório, mobile/www/index.html é a página que redireciona para o site.
    if(looksLikeRedirect)expect(()=>assertPackagedWebDir(webDir({shell:{shell:"packaged",apiOrigin:"https://aplus-exames.vercel.app"},index}))).toThrow(/redireciona/u);
    expect(()=>assertPackagedWebDir(webDir({}))).toThrow(/build-mobile-web/u);
  });
  it("recusa a API na origem da própria app ou sem https",()=>{
    expect(()=>assertPackagedWebDir(webDir({shell:{shell:"packaged",apiOrigin:"https://approvamais.pt"}}))).toThrow(/origem da própria app/u);
    expect(()=>assertPackagedWebDir(webDir({shell:{shell:"packaged",apiOrigin:"http://x.pt"}}))).toThrow(/não descreve/u);
    expect(()=>assertPackagedWebDir(webDir({shell:{shell:"web",apiOrigin:"https://x.pt"}}))).toThrow(/não descreve/u);
  });
});
