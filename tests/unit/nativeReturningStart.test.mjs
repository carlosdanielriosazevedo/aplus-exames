import {describe,expect,it} from "vitest";
import {readFileSync} from "node:fs";

// Emulador Android (2026-12-15): ao abrir a app a frio, antes de o React arrancar, aparecia a
// página de entrada pública por baixo do ecrã de abertura, mesmo a quem já tinha progresso.
// O script que corre antes da primeira pintura (layout.js) marca quem já tem progresso e, só
// na app, o ecrã de arranque fica no lugar da página de entrada.
const layout=readFileSync(new URL("../../app/layout.js",import.meta.url),"utf8");
const page=readFileSync(new URL("../../app/page.js",import.meta.url),"utf8");
const css=readFileSync(new URL("../../app/launch-splash.css",import.meta.url),"utf8");
const literal=layout.match(/const NATIVE_BOOT_SCRIPT=("(?:[^"\\]|\\.)*");/u)?.[1];
const BOOT_SCRIPT=JSON.parse(literal);

function runBoot({userAgent,storage={},search="",storageThrows=false}){
  const classes=new Set();
  const documentElement={classList:{add:name=>classes.add(name)}};
  const document={documentElement,createElement:()=>({setAttribute(){}}),head:{appendChild(){}},addEventListener(){}};
  const localStorage={getItem(key){if(storageThrows)throw new Error("bloqueado");return Object.hasOwn(storage,key)?storage[key]:null}};
  const window={localStorage};
  new Function("navigator","document","window","location","requestAnimationFrame",BOOT_SCRIPT)(
    {userAgent},document,window,{search},()=>{}
  );
  return classes;
}

const APP_UA="Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 Chrome/143 Mobile Safari/537.36 APProvaApp/1";
const BROWSER_UA="Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 Chrome/143 Mobile Safari/537.36";

describe("arranque da app para quem já tem progresso",()=>{
  it("no browser não marca nada, mesmo com progresso",()=>{
    expect([...runBoot({userAgent:BROWSER_UA,storage:{a25:"{}"}})]).toEqual([]);
  });
  it("na app com progresso marca o arranque de quem regressa",()=>{
    expect(runBoot({userAgent:APP_UA,storage:{a25:"{}"}})).toEqual(new Set(["nativeApp","returningStudent"]));
    expect(runBoot({userAgent:APP_UA,storage:{"a25-friends-beta":"{}"}}).has("returningStudent")).toBe(true);
  });
  it("na app sem progresso mostra a página de entrada",()=>{
    expect(runBoot({userAgent:APP_UA})).toEqual(new Set(["nativeApp"]));
  });
  it("«Voltar ao início» (recuperar=inicio) mostra sempre a página de entrada",()=>{
    expect(runBoot({userAgent:APP_UA,storage:{a25:"{}"},search:"?recuperar=inicio"}).has("returningStudent")).toBe(false);
  });
  it("armazenamento bloqueado não impede o arranque",()=>{
    expect(runBoot({userAgent:APP_UA,storageThrows:true})).toEqual(new Set(["nativeApp"]));
  });
  it("antes de hidratar há página de entrada e ecrã de arranque; o CSS escolhe um",()=>{
    expect(page).toContain("<Landing onStart={null} prehydration/><Loading prehydration/>");
    expect(css).toContain(".prehydrationStartup{display:none}");
    expect(css).toContain("html.returningStudent .prehydrationStartup{display:block}");
    expect(css).toContain("html.returningStudent .landingPrehydration{display:none}");
  });
});
