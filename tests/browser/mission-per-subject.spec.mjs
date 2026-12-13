import {test,expect} from "@playwright/test";
import {DIAGNOSTIC_BLUEPRINT} from "../../app/data/content.js";
import {diagnosticAnchor,emptyScores,applyEvidence,dailyMissionPlan} from "../../app/lib/engine.js";
import {localDayKey} from "../../app/lib/engagement.js";

// Uma Missão principal por disciplina por dia (decisão do product owner, 2026-12-13).
// Antes, a Missão de Português fechava também a de Matemática A (e vice-versa).
const DAY=24*60*60*1000;

function state(activeSubjectId){
  const now=Date.now();
  const profile={schoolYear:"Já terminei o secundário",recentGrade:14,syllabus:"most",examTiming:"thisYear",optionalTopics:[],taughtSubtopicIds:[]};
  const ptMission={sessionId:"pt-today",kind:"mission",label:"Missão recomendada",domain:"leitura",itemIds:[],results:[],completedAt:now-60_000,academicEvidence:true};
  const value={goal:16,xp:60,streak:0,diagnosticDone:true,diagnosticAnswers:DIAGNOSTIC_BLUEPRINT.length,scores:emptyScores(),profile,
    selectedSubjectIds:["math-a","portuguese"],activeSubjectId,firstUseTourCompleted:true,onboardingSharedProfileDone:true,
    onboardingSubjectIds:[],onboardingReturnSubjectId:null,subjectOnboardingMode:null,
    subjectSettings:{
      "math-a":{profileConfigured:true,curriculumConfigured:true,recentGrade:14,examTiming:"thisYear",goal:16},
      portuguese:{profileConfigured:true,curriculumConfigured:true,recentGrade:14,examTiming:"thisYear",goal:16}
    },
    // Português: diagnóstico feito e Missão de hoje já concluída.
    subjectProgress:{portuguese:{subjectId:"portuguese",version:4,diagnosticDone:true,diagnosticCompletedAt:now-3*DAY,
      sessions:[ptMission],missionHistory:[ptMission],completedSessionIds:["pt-today"],competence:{},errorPatterns:{},errorMemoryVersion:1,lastPosition:null,lastActivityAt:now-60_000}},
    // Como a conclusão real a regista: com a regra antiga, este registo fechava também a Missão de Matemática A.
    engagement:{version:1,dailyGoalXp:60,streak:1,longestStreak:1,lastActiveDay:localDayKey(now),activeDays:1,goalDays:1,
      days:{[localDayKey(now)]:{xp:175,activities:{mission:1},activityIds:["pt-today"],firstAt:now-60_000,lastAt:now-60_000,goalComplete:true}}},
    engagementModelVersion:1,
    subjectProgressModelVersion:4,pedagogicalIdVersion:1,betaMode:"internal",_stateVersion:31,_savedAt:now};
  DIAGNOSTIC_BLUEPRINT.forEach((ref,index)=>{
    const item=diagnosticAnchor(ref,2,value);
    if(item)value.scores[item.themeId]=applyEvidence(value.scores[item.themeId],item,index%3!==0,"diagnostic");
  });
  if(dailyMissionPlan(value).type==="blocked")throw new Error("O estado sintético não tem Missão de Matemática A disponível.");
  return value;
}

async function open(page,activeSubjectId){
  await page.addInitScript(value=>{if(!localStorage.getItem("a25"))localStorage.setItem("a25",JSON.stringify(value))},state(activeSubjectId));
  await page.goto("/");
  await expect(page.locator(".adaptivePath")).toBeVisible({timeout:30_000});
}

test("a Missão de Português feita hoje não fecha a de Matemática A",async({page})=>{
  await open(page,"math-a");
  // O convite diário da Missão de Matemática A continua a aparecer.
  await expect(page.getByText(/A TUA MISSÃO DE HOJE/u)).toBeVisible({timeout:15_000});
  await expect(page.getByText("Existe uma Missão principal por dia em cada disciplina.",{exact:false})).toBeVisible();
  await page.getByRole("button",{name:"Agora não · ver a Home"}).click();
  const path=page.locator(".adaptivePath");
  await expect(path.getByText("MISSÃO DE HOJE",{exact:true})).toBeVisible();
  await expect(path.getByText("MISSÃO CONCLUÍDA",{exact:true})).toHaveCount(0);
  await expect(path.getByRole("button",{name:"Começar Missão",exact:true})).toBeVisible();
});

test("a Missão de Português feita hoje aparece concluída em Português",async({page})=>{
  await open(page,"portuguese");
  const path=page.locator(".adaptivePath");
  await expect(path.getByText("MISSÃO CONCLUÍDA",{exact:true})).toBeVisible();
  await expect(path.getByRole("button",{name:"Continuar a estudar",exact:true})).toBeVisible();
});
