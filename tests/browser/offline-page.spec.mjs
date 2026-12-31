import {test,expect} from "@playwright/test";
import {readFileSync} from "node:fs";

// Páginas «Sem ligação». Na primeira abertura, a app da loja mostra a que leva dentro
// (mobile/www/offline.html, server.errorPath do Capacitor); depois, é o service worker do site que
// mostra a sua (public/offline.html). Aqui simulam-se os dois: quando o site não abre, volta-se à
// página. No emulador (2026-12-31), a app ficava parada nela já com rede.
const SITE="https://approvamais.pt/";
const read=path=>readFileSync(new URL(`../../${path}`,import.meta.url),"utf8");
const PAGES=[
  {name:"app da loja",url:"https://localhost/offline.html",html:read("mobile/www/offline.html")},
  {name:"site",url:SITE,html:read("public/offline.html")}
];
const html=body=>({status:200,contentType:"text/html; charset=utf-8",body});

// `network`: "down" (nada responde), "server-error" (há rede, mas o site não abre) ou "up".
async function simulate(page,{url,html:offline}){
  const world={network:"down",attempts:0};
  await page.route("https://localhost/**",route=>route.fulfill(html(offline)));
  await page.route(`${SITE}**`,route=>{
    if(!route.request().isNavigationRequest())return world.network==="down"?route.abort():route.fulfill({status:200,body:""});
    world.attempts++;
    if(world.network==="up")return route.fulfill(html("<h1>A app abriu</h1>"));
    return route.fulfill(html(url===SITE?offline:`<script>location.replace("${url}")</script>`));
  });
  await page.goto(url);
  await expect(page.locator("#retry")).toBeVisible();
  world.attempts=0;
  return world;
}

for(const target of PAGES){
  test(`${target.name} · abre sozinha quando o site volta a responder, mesmo sem o evento «online»`,async({page})=>{
    const world=await simulate(page,target);
    const hint=page.getByText("Ainda sem ligação. Confirma a rede e volta a tentar.",{exact:true});
    await expect(hint,"ninguém tentou ainda").toBeHidden();
    await page.getByRole("button",{name:"Tentar outra vez",exact:true}).click();
    await expect.poll(()=>world.attempts).toBe(1);
    await expect(hint,"o aluno tentou e falhou").toBeVisible();
    await expect(page.getByRole("button",{name:"Tentar outra vez",exact:true})).toBeEnabled();
    world.network="up";
    await expect(page.getByRole("heading",{name:"A app abriu"})).toBeVisible({timeout:8_000});
  });

  test(`${target.name} · com o servidor em baixo, tenta cada vez mais devagar`,async({page})=>{
    await page.clock.install({time:new Date("2026-12-31T19:00:00Z")});
    const world=await simulate(page,target);
    world.network="server-error";
    // O intervalo duplica a cada tentativa falhada: 2, 4 e 8 segundos.
    for(const [index,seconds] of [2,4,8].entries()){
      await page.clock.runFor(seconds*1000-100);
      expect(world.attempts,`antes dos ${seconds} s`).toBe(index);
      await page.clock.runFor(200);
      await expect.poll(()=>world.attempts,`aos ${seconds} s`).toBe(index+1);
      await expect(page.locator("#retry")).toBeVisible();
    }
    await expect(page.locator("#hint"),"o aluno não tentou nada").toBeHidden();
  });
}
