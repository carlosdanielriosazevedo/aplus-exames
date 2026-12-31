import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import {describe,expect,it} from "vitest";

const read=path=>readFileSync(new URL(`../../${path}`,import.meta.url),"utf8");
const app=read("mobile/www/offline.html"),site=read("public/offline.html"),worker=read("public/sw.js");
// Do primeiro `var retry=` até ao fim do script.
const recovery=page=>page.slice(page.indexOf("      var retry="),page.lastIndexOf("    })();"));

describe("páginas «Sem ligação»",()=>{
  it("a da app e a do site recuperam da mesma maneira",()=>{
    expect(recovery(app)).toContain("function probe()");
    expect(recovery(site)).toBe(recovery(app));
  });
  it("«Ainda sem ligação» só aparece depois de uma tentativa falhada",()=>{
    // Sem esta regra, o `display:block` da frase anulava o atributo `hidden`.
    for(const page of [app,site]){
      expect(page).toMatch(/<small id="hint" role="status" hidden>/);
      expect(page).toContain("[hidden]{display:none!important}");
    }
  });
  it("mudar a página do site obriga a mudar a versão da cache",()=>{
    // Quem já tem a página antiga guardada só recebe a nova quando sw.js muda. Se este teste
    // falhar: sobe a versão em public/sw.js e atualiza aqui os dois valores.
    expect({
      cache:worker.match(/const CACHE="([^"]+)"/)[1],
      page:createHash("sha256").update(site).digest("hex").slice(0,16)
    }).toEqual({cache:"approva-offline-v2",page:"4b4c57a99f292759"});
  });
});
