import {test,expect} from "@playwright/test";
import {mkdirSync} from "node:fs";
import {emptyScores,trainingQuestions} from "../../app/lib/engine.js";
import {emptyCompetition,weekKey} from "../../app/lib/competition.js";
import {localDayKey} from "../../app/lib/engagement.js";
mkdirSync("/tmp/audit-visual",{recursive:true});
function configuredState(subjectId){
 const now=Date.now();
 return {
  goal:17,xp:123456,diagnosticDone:subjectId==="math-a",diagnosticAnswers:0,
  selectedSubjectIds:[subjectId],activeSubjectId:subjectId,
  firstUseTourCompleted:true,onboardingSharedProfileDone:true,onboardingSubjectIds:[],
  onboardingReturnSubjectId:null,subjectOnboardingMode:"initial",
  subjectSettings:{[subjectId]:{profileConfigured:true,recentGrade:"",examTiming:"thisYear",goal:17}},
  subjectProgress:subjectId==="math-a"?{}:{[subjectId]:{subjectId,version:4,diagnosticDone:true,diagnosticCompletedAt:now,sessions:[],missionHistory:[],competence:{},errorPatterns:{},errorMemoryVersion:1,lastPosition:null,lastActivityAt:now}},
  subjectProgressModelVersion:4,pedagogicalIdVersion:1,betaMode:"internal",
  profile:{schoolYear:"11.º",recentGrade:"",syllabus:"most",examTiming:"thisYear",optionalTopics:[],taughtSubtopicIds:[]},
  // O 🏆 do cabeçalho mostra o XP competitivo desta semana na disciplina ativa
  // (uma competição por disciplina, 2026-12-13). Valor grande para medir o pior caso.
  competition:{...emptyCompetition(),weeks:{[weekKey(now)]:{activities:[{key:"header-width",kind:"training",subjectId,rankedXp:123456,at:now,day:localDayKey(now)}]}}},
  _stateVersion:31,_savedAt:now
 };
}
async function seed(page,state){
 await page.addInitScript(value=>localStorage.setItem("a25",JSON.stringify(value)),state);
}
function completedState(subjectId){return configuredState(subjectId);}

for(const subjectId of ["math-a","portuguese","physics-chemistry-a"]){
  for(const width of [320,360,390,430]){
  test(`${subjectId} · cabeçalho estável a ${width}px entre separadores`,async({page},testInfo)=>{
    await page.setViewportSize({width,height:844});
    await seed(page,completedState(subjectId));
    await page.goto("/");
    const positions=[];
    for(const tab of ["Aprender","Treinar","Ranking","Progresso"]){
      await page.getByRole("button",{name:tab,exact:true}).last().click();
      await expect(page.locator(".studentTop")).toBeVisible({timeout:30_000});
      await expect(page.getByRole("button",{name:tab,exact:true}).last()).toHaveAttribute("aria-current","page");
      await expect(page.getByRole("button",{name:/^123456 XP esta semana em /u})).toBeVisible();
      if(tab==="Ranking"){
        await expect(page.locator(".divisionBadge b")).toHaveCSS("white-space","nowrap");
        // Só uma disciplina escolhida: não há seletor de competição.
        await expect(page.getByLabel("Escolher disciplina",{exact:true})).toHaveCount(0);
      }
      await page.evaluate(()=>window.scrollTo(0,0));
      await page.screenshot({path:`/tmp/audit-visual/${subjectId}-${width}-${tab}.png`});
      await testInfo.attach(`${tab}-${width}`,{body:await page.screenshot(),contentType:"image/png"});
      const layout=await page.evaluate(()=>{
        const logo=document.querySelector(".studentTop .logo").getBoundingClientRect();
        const actions=document.querySelector(".studentTopActions").getBoundingClientRect();
        const xp=document.querySelector('.studentTopActions button[aria-label^="123456 XP esta semana"] b');
        const range=document.createRange();range.selectNodeContents(xp);
        return {logoRight:logo.right,actionsLeft:actions.left,xpLines:range.getClientRects().length,scrollWidth:document.documentElement.scrollWidth};
      });
      const counters=await page.evaluate(()=>{
        const button=document.querySelector('.studentTop button[aria-label*=" XP esta semana"]');
        const range=document.createRange();range.selectNodeContents(button.querySelector('b'));
        return {textRight:range.getBoundingClientRect().right,buttonRight:button.getBoundingClientRect().right,menuLeft:document.querySelector('.studentMenu>summary').getBoundingClientRect().left};
      });
      expect(counters.textRight,`${tab}: XP sai do próprio botão`).toBeLessThanOrEqual(counters.buttonRight);
      expect(counters.textRight,`${tab}: XP invade o menu`).toBeLessThan(counters.menuLeft);
      if(tab==='Aprender'){
        const mascot=await page.locator('.learnIntro').evaluate(el=>{
          const title=el.querySelector('.mobileMainTitle'),copy=el.querySelector(':scope>span'),h1=title.querySelector('h1');
          const pseudo=getComputedStyle(title,'::after');
          const box=title.getBoundingClientRect(),h1Box=h1.getBoundingClientRect();
          return {titleBottom:box.bottom,copyTop:copy.getBoundingClientRect().top,legacyContent:getComputedStyle(el,'::after').content,content:pseudo.content,background:pseudo.backgroundImage,
            feet:box.top+parseFloat(pseudo.top)+parseFloat(pseudo.height),firstLineBottom:h1Box.top+parseFloat(getComputedStyle(h1).lineHeight)};
        });
        expect(mascot.legacyContent).toBe('none');
        expect(mascot.content).toBe('""');
        expect(mascot.background).toContain('apronso-welcome.webp');
        // Pés alinhados com o fundo da 1.ª linha do título. O Apronso é preso pelo
        // topo (2026-11-21): se o título partir em duas linhas (depende do tipo de
        // letra do sistema: Roboto, SF, …), o Apronso não desce. Tolerância sub-píxel.
        expect(Math.abs(mascot.feet-mascot.firstLineBottom)).toBeLessThanOrEqual(0.5);
        expect(mascot.copyTop).toBeGreaterThan(mascot.titleBottom);
        await expect(page.locator('.learnIntro img.apronso')).toHaveCount(0);
      }
      expect(layout.logoRight,`${tab}: logótipo sobreposto aos indicadores`).toBeLessThanOrEqual(layout.actionsLeft+1);
      expect(layout.xpLines,`${tab}: XP quebrou de linha`).toBe(1);
      expect(layout.scrollWidth,`${tab}: scroll horizontal`).toBeLessThanOrEqual(width+1);
      const geometry=await page.evaluate(()=>{
        const selectors=[".studentTop .logo",".studentTop .subjectSwitcher",".studentTop .studentMenu>summary",'.studentTop button[aria-label*=" XP esta semana"]'];
        return selectors.map(selector=>{
          const el=document.querySelector(selector);
          if(!el){
            if(selector.includes("studentMenu"))return null; // nem todos os menus expõem o mesmo botão
            throw new Error("Elemento comum ausente: "+selector);
          }
          const rect=el.getBoundingClientRect();
          return {x:rect.x,y:rect.y,width:rect.width,height:rect.height};
        });
      });
      positions.push({tab,geometry});
    }
    for(const row of positions){
      for(const item of row.geometry.filter(Boolean)){
        expect(item.x,`${subjectId} ${width}px: ${row.tab} sai pela margem esquerda`).toBeGreaterThanOrEqual(0);
        expect(item.x+item.width,`${subjectId} ${width}px: ${row.tab} sai pela margem direita`).toBeLessThanOrEqual(width+1);
      }
    }
    const reference=positions[0].geometry;
    for(const row of positions.slice(1)){
      for(let index=0;index<reference.length;index++){
        if(!reference[index]||!row.geometry[index])continue;
        expect(Math.abs(row.geometry[index].x-reference[index].x),`${row.tab}: elemento ${index} deslocou-se na horizontal`).toBeLessThanOrEqual(2);
        expect(Math.abs(row.geometry[index].y-reference[index].y),`${row.tab}: elemento ${index} deslocou-se na vertical`).toBeLessThanOrEqual(2);
      }
    }
  });
  }
}

for(const subjectId of ["math-a","portuguese","physics-chemistry-a"]){
 for(const width of [320,360,390,430]){
  test(`${subjectId} · cartão de sessão em pausa a ${width}px`,async({page},testInfo)=>{
   await page.setViewportSize({width,height:844});
   const state=configuredState(subjectId);
   let draft=null;
   if(subjectId==="math-a"){
    state.scores=emptyScores();state.profile.schoolYear="Já terminei o secundário";
    const cfg={themeId:"10-fun",focus:"Domínio e zeros",level:"auto"};
    const questions=trainingQuestions(state,cfg);
    draft={kind:"training",sessionId:"visual-paused-math",cfg,questions,i:2,sel:null,savedAt:Date.now()};
   }else{
    state.subjectProgress[subjectId].lastPosition={sessionId:"visual-paused-"+subjectId,kind:"mission",label:"Missão em pausa",current:2,results:[],startedAt:Date.now()-60000,itemIds:subjectId==="portuguese"?["PT639-FND-001","PT639-FND-002","PT639-FND-004","PT639-FND-018"]:["FQA-ELEM-01","FQA-MAT-01","FQA-ENE-01","FQA-ELEM-02"]};
   }
   await page.addInitScript(({state,draft})=>{localStorage.setItem("a25",JSON.stringify(state));if(draft)localStorage.setItem("a25-active-session-v1",JSON.stringify(draft))},{state,draft});
   await page.goto("/");
   // Abrir a app com uma sessão a meio: menu com o cartão em pausa nas três
   // disciplinas (decisão do product owner, 2026-11-20).
   await expect(page.locator(".sessionTop")).toHaveCount(0);
   const home=page.locator(".learnHome");
   await expect(home).toBeVisible({timeout:30_000});
   await expect(home.locator(".pausedSession")).toHaveCount(0);
   const card=home.locator(".pathNode.current article");
   await expect(card).toBeVisible({timeout:30_000});
   const label=card.locator(".pausedActivityEyebrow");
   await expect(label).toBeVisible();
   const activity=subjectId==="math-a"?"TREINO LIVRE":"MISSÃO DE HOJE";
   await expect(label).toContainText(activity);
   await expect(label.locator(".pausedActivityStatus")).toHaveText("SESSÃO EM PAUSA");
   await expect(label.locator(".pausedActivityStatus")).toHaveCSS("color","rgb(255, 179, 173)");
   await expect(card.getByRole("button",{name:"Continuar sessão",exact:true})).toHaveCount(1);
   const rect=await card.boundingBox();
   expect(rect.x).toBeGreaterThanOrEqual(0);
   expect(rect.x+rect.width).toBeLessThanOrEqual(width+1);
   expect(rect.height).toBeLessThanOrEqual(320);
   const layout=await page.evaluate(()=>({scrollWidth:document.documentElement.scrollWidth,innerWidth:window.innerWidth}));
   expect(layout.scrollWidth,"A caixa de pausa não deve criar scroll horizontal").toBeLessThanOrEqual(width+1);
   await page.screenshot({path:`/tmp/audit-visual/${subjectId}-${width}-Pausa.png`});
   await testInfo.attach(`Sessão em pausa-${width}`,{body:await page.screenshot(),contentType:"image/png"});
  });
 }
}
