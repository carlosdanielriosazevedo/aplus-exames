import {test,expect} from "@playwright/test";
import {mkdirSync} from "node:fs";
import {emptyCompetition,weekKey} from "../../app/lib/competition.js";
import {localDayKey} from "../../app/lib/engagement.js";
mkdirSync("/tmp/audit-ranking",{recursive:true});
const SUBJECTS=["math-a","portuguese","physics-chemistry-a"];
// XP competitivo diferente em cada disciplina: uma competição por disciplina, sem somas
// (decisão do product owner, 2026-12-13). A soma (5934) nunca pode aparecer.
const WEEK_XP={"math-a":1234,"portuguese":4321,"physics-chemistry-a":379};
const SUBJECT_LABEL={"math-a":"Matemática A","portuguese":"Português","physics-chemistry-a":"Física e Química A"};
function configuredState(subjectId){
 const now=Date.now();
 const progress=id=>({subjectId:id,version:4,diagnosticDone:true,diagnosticCompletedAt:now,sessions:[],missionHistory:[],competence:{},errorPatterns:{},errorMemoryVersion:1,lastPosition:null,lastActivityAt:now});
 return {
  goal:17,xp:123456,diagnosticDone:true,diagnosticAnswers:0,
  selectedSubjectIds:SUBJECTS,activeSubjectId:subjectId,
  firstUseTourCompleted:true,onboardingSharedProfileDone:true,onboardingSubjectIds:[],
  onboardingReturnSubjectId:null,subjectOnboardingMode:"initial",
  subjectSettings:Object.fromEntries(SUBJECTS.map(id=>[id,{profileConfigured:true,curriculumConfigured:true,recentGrade:"",examTiming:"thisYear",goal:17}])),
  subjectProgress:{portuguese:progress("portuguese"),"physics-chemistry-a":progress("physics-chemistry-a")},
  subjectProgressModelVersion:4,pedagogicalIdVersion:1,betaMode:"internal",
  profile:{schoolYear:"11.º",recentGrade:"",syllabus:"most",examTiming:"thisYear",optionalTopics:[],taughtSubtopicIds:[]},
  competition:{...emptyCompetition(),weeks:{[weekKey(now)]:{activities:SUBJECTS.map(id=>({key:`seed-${id}`,kind:"training",subjectId:id,rankedXp:WEEK_XP[id],at:now,day:localDayKey(now)}))}}},
  _stateVersion:31,_savedAt:now
 };
}


for(const subjectId of ['math-a','portuguese','physics-chemistry-a'])for(const width of [320,360,390,430,1366,1920]){
 test(`${subjectId} · compact Ranking header ${width}px`,async({page},testInfo)=>{
  await page.setViewportSize({width,height:1080});await page.emulateMedia({reducedMotion:'reduce'});
  await page.addInitScript(s=>localStorage.setItem('a25',JSON.stringify(s)),configuredState(subjectId));
  await page.goto('/');await page.getByRole('button',{name:'Ranking',exact:true}).last().click();
  const hero=page.locator('.rankingHero'),owl=hero.locator('img.rankingHeadingApronso'),badge=hero.locator('.divisionBadge');
  await expect(owl).toBeVisible();await expect(hero.locator('img')).toHaveCount(1);
  await owl.evaluate(async img=>{await img.decode();if(!img.naturalWidth)throw Error('Mascot not loaded')});
  await expect(badge).toHaveCSS('background-color','rgb(255, 248, 237)');
  await expect(page.getByText('ⓘ Modo de demonstração · participantes simulados',{exact:true})).toBeVisible();
  const layout=await hero.evaluate(el=>{
   const title=el.querySelector('h1'),owl=el.querySelector('img'),copy=el.querySelector('.muted'),badge=el.querySelector('.divisionBadge');
   const r=document.createRange();r.selectNodeContents(title);
   const bounds=e=>{const x=e.getBoundingClientRect();return {left:x.left,right:x.right,top:x.top,bottom:x.bottom,width:x.width,height:x.height}};
   return {owl:bounds(owl),copy:bounds(copy),badge:bounds(badge),title:bounds(title),titleText:[...r.getClientRects()].map(x=>({left:x.left,right:x.right,top:x.top,bottom:x.bottom})),titleLineHeight:parseFloat(getComputedStyle(title).lineHeight),overflow:document.documentElement.scrollWidth>innerWidth};
  });
  expect(layout.overflow).toBe(false);
  expect(layout.badge.left).toBe(layout.copy.left);expect(layout.badge.top).toBeGreaterThanOrEqual(layout.copy.bottom);
  expect(layout.badge.height).toBeLessThan(60);
  if(width>760){expect(layout.owl.width).toBe(126);expect(layout.owl.height).toBe(142)}
  // Pés alinhados com a 1.ª linha do título: se o título partir em duas linhas, o
  // Apronso não desce (sem movimento entre separadores, 2026-11-21).
  else {expect(Math.abs(layout.owl.bottom-(layout.title.top+layout.titleLineHeight))).toBeLessThanOrEqual(1)}
  for(const line of layout.titleText)expect(line.right).toBeLessThanOrEqual(layout.owl.left);
  const filter=page.getByLabel('Escolher disciplina',{exact:true});
  await expect(filter).toHaveValue(subjectId);
  await expect(filter.locator('option')).toHaveText(['Matemática A','Português','Física e Química A']);
  await expect(page.locator('#rankingSubjectFilter option[value="all"]')).toHaveCount(0);
  // O cabeçalho mostra o XP da disciplina ativa, nunca a soma.
  await expect(page.getByRole('button',{name:`${WEEK_XP[subjectId]} XP esta semana em ${SUBJECT_LABEL[subjectId]}`,exact:true})).toBeVisible();
  for(const id of SUBJECTS){
   await filter.selectOption(id);
   await expect(badge).toContainText(`${WEEK_XP[id]} XP`);
   await expect(badge).toContainText(SUBJECT_LABEL[id]);
   await expect(badge).not.toContainText('5934');
   expect(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)).toBe(false);
  }
  await filter.selectOption(subjectId);await page.evaluate(()=>document.fonts.ready);
  const path=`/tmp/audit-ranking/${subjectId}-${width}.png`;await page.screenshot({path,animations:'disabled'});
  await testInfo.attach('Ranking',{path,contentType:'image/png'});console.log(JSON.stringify({subjectId,width,layout}));
 });
}
