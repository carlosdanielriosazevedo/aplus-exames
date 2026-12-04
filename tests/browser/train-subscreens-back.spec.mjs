import {test,expect} from "@playwright/test";
// «Exames» e «Rever matéria» abrem-se a partir de Treinar e têm de ter «Voltar»
// em computador e telemóvel (product owner, 2026-12-04).
function configuredState(subjectId){
 const now=Date.now();
 return {
  goal:17,xp:0,diagnosticDone:subjectId==="math-a",diagnosticAnswers:0,
  selectedSubjectIds:[subjectId],activeSubjectId:subjectId,
  firstUseTourCompleted:true,onboardingSharedProfileDone:true,onboardingSubjectIds:[],
  onboardingReturnSubjectId:null,subjectOnboardingMode:"initial",
  subjectSettings:{[subjectId]:{profileConfigured:true,recentGrade:"",examTiming:"thisYear",goal:17}},
  subjectProgress:subjectId==="math-a"?{}:{[subjectId]:{subjectId,version:4,diagnosticDone:true,diagnosticCompletedAt:now,sessions:[],missionHistory:[],competence:{},errorPatterns:{},errorMemoryVersion:1,lastPosition:null,lastActivityAt:now}},
  subjectProgressModelVersion:4,pedagogicalIdVersion:1,betaMode:"internal",
  profile:{schoolYear:"11.º",recentGrade:"",syllabus:"most",examTiming:"thisYear",optionalTopics:[],taughtSubtopicIds:[]},
  _stateVersion:31,_savedAt:now
 };
}
for(const subjectId of ["math-a","portuguese","physics-chemistry-a"]){
 for(const [width,height] of [[1366,768],[390,844]]){
  test(`${subjectId} · ${width}px · Exames e Rever matéria têm Voltar para Treinar`,async({page})=>{
   await page.setViewportSize({width,height});
   await page.addInitScript(state=>{if(!localStorage.getItem('a25'))localStorage.setItem('a25',JSON.stringify(state))},configuredState(subjectId));
   await page.goto('/');
   for(const target of [/^📝 Exames/u,/^📚 Rever matéria/u]){
    await page.getByRole('button',{name:'Treinar',exact:true}).last().click();
    await expect(page.getByRole('heading',{name:'O que queres fazer?'})).toBeVisible();
    await page.getByRole('button',{name:target}).click();
    const back=page.locator('.panel>.back').first();
    await expect(back).toBeVisible();
    await back.click();
    await expect(page.getByRole('heading',{name:'O que queres fazer?'})).toBeVisible();
   }
  });
 }
}
