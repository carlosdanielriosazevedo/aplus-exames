import {describe,expect,it,vi} from "vitest";
import {
  REMINDER_ID_BASE,REMINDER_KIND,addReminderTapListener,applyReminderPlan,missingMissionSubjectIds,
  reminderMessage,reminderPlan,reminderPlanSignature,reminderSubjectIds,remindersSupported
} from "../../app/lib/dailyReminder.js";

// Lembrete diário (Fase 3, aprovada pelo product owner em 2026-12-15). Regras D3 e de
// 2026-12-13: um só lembrete por dia, com as disciplinas em falta; nenhum se estiverem
// todas feitas; hora escolhida pelo aluno.

const at=(y,m,d,h=0,min=0)=>new Date(y,m-1,d,h,min).getTime();
const NOW=at(2026,12,16,10,0);

function student({math=true,pt=true,fq=false,mathDoneAt=null,ptDoneAt=null}={}){
  return {
    selectedSubjectIds:["math-a","portuguese","physics-chemistry-a"],
    diagnosticDone:math,
    missionHistory:mathDoneAt?[{at:mathDoneAt}]:[],
    subjectProgress:{
      portuguese:{diagnosticDone:pt,missionHistory:ptDoneAt?[{completedAt:ptDoneAt}]:[]},
      "physics-chemistry-a":{diagnosticDone:fq,missionHistory:[]}
    }
  };
}
const ON={status:"on",time:"19:00"};

describe("disciplinas do lembrete",()=>{
  it("só as disciplinas escolhidas que já têm Missão (diagnóstico feito)",()=>{
    expect(reminderSubjectIds(student())).toEqual(["math-a","portuguese"]);
    expect(reminderSubjectIds(student({math:false,pt:false}))).toEqual([]);
    expect(reminderSubjectIds({...student({fq:true}),selectedSubjectIds:["physics-chemistry-a"]})).toEqual(["physics-chemistry-a"]);
  });
  it("tira as Missões já feitas hoje (e só as de hoje)",()=>{
    expect(missingMissionSubjectIds(student({mathDoneAt:at(2026,12,16,8)}),NOW)).toEqual(["portuguese"]);
    expect(missingMissionSubjectIds(student({mathDoneAt:at(2026,12,15,20)}),NOW)).toEqual(["math-a","portuguese"]);
  });
});

describe("texto do lembrete",()=>{
  it("uma disciplina",()=>{
    expect(reminderMessage(["math-a"])).toEqual({title:"Missão de hoje",body:"Matemática A: a tua Missão de hoje demora 3 a 5 minutos."});
  });
  it("várias disciplinas numa só notificação, sem culpa e sem falar da sequência",()=>{
    const message=reminderMessage(["math-a","portuguese","physics-chemistry-a"]);
    expect(message.title).toBe("Missões de hoje");
    expect(message.body).toBe("Ainda por fazer: Matemática A, Português e Física e Química A. Cada Missão demora 3 a 5 minutos.");
    expect(message.body).not.toMatch(/sequência|perder|streak/iu);
  });
});

describe("plano de lembretes",()=>{
  it("desligado, por decidir ou bloqueado: nada agendado",()=>{
    for(const status of ["off","unset","blocked"])expect(reminderPlan({state:student(),settings:{status,time:"19:00"},now:NOW})).toEqual([]);
  });
  it("sem Missões disponíveis: nada agendado",()=>{
    expect(reminderPlan({state:student({math:false,pt:false}),settings:ON,now:NOW})).toEqual([]);
  });
  it("um por dia, à hora escolhida, nos próximos 7 dias",()=>{
    const plan=reminderPlan({state:student(),settings:ON,now:NOW});
    expect(plan).toHaveLength(7);
    expect(plan.map(row=>row.id)).toEqual([0,1,2,3,4,5,6].map(i=>REMINDER_ID_BASE+i));
    expect(new Set(plan.map(row=>row.day)).size).toBe(7);
    for(const row of plan){expect(row.at.getHours()).toBe(19);expect(row.at.getMinutes()).toBe(0)}
    expect(plan[0].at.getTime()).toBe(at(2026,12,16,19,0));
  });
  it("hoje só com o que falta; os dias seguintes com todas as disciplinas",()=>{
    const plan=reminderPlan({state:student({mathDoneAt:at(2026,12,16,9)}),settings:ON,now:NOW});
    expect(plan[0].subjectIds).toEqual(["portuguese"]);
    expect(plan[0].body).toMatch(/^Português:/u);
    expect(plan[1].subjectIds).toEqual(["math-a","portuguese"]);
  });
  it("todas as Missões de hoje feitas: nenhum lembrete hoje",()=>{
    const plan=reminderPlan({state:student({mathDoneAt:at(2026,12,16,9),ptDoneAt:at(2026,12,16,9,30)}),settings:ON,now:NOW});
    expect(plan[0].day).toBe("2026-12-17");
    expect(plan).toHaveLength(6);
  });
  it("a hora de hoje já passou: começa amanhã",()=>{
    const plan=reminderPlan({state:student(),settings:ON,now:at(2026,12,16,19,30)});
    expect(plan[0].day).toBe("2026-12-17");
  });
  it("hora inválida volta às 19:00",()=>{
    const plan=reminderPlan({state:student(),settings:{status:"on",time:"25:99"},now:NOW});
    expect(plan[0].at.getHours()).toBe(19);
  });
  it("a assinatura muda quando muda o que falta, e não muda com a hora do relógio",()=>{
    const a=reminderPlanSignature(reminderPlan({state:student(),settings:ON,now:NOW}),ON);
    const b=reminderPlanSignature(reminderPlan({state:student(),settings:ON,now:NOW+60*60*1000}),ON);
    const c=reminderPlanSignature(reminderPlan({state:student({mathDoneAt:NOW}),settings:ON,now:NOW}),ON);
    expect(b).toBe(a);
    expect(c).not.toBe(a);
  });
});

function fakeWindow({ua="Mozilla/5.0 (Linux; Android 15) APProvaApp/1",platform="android",permission="granted",plugin=true}={}){
  const calls=[];
  const listeners={};
  const LocalNotifications={
    checkPermissions:vi.fn(async()=>({display:permission})),
    requestPermissions:vi.fn(async()=>({display:permission==="prompt"?"granted":permission})),
    cancel:vi.fn(async options=>{calls.push(["cancel",options])}),
    schedule:vi.fn(async options=>{calls.push(["schedule",options]);return {notifications:options.notifications.map(n=>({id:n.id}))}}),
    createChannel:vi.fn(async options=>{calls.push(["channel",options])}),
    addListener:vi.fn((name,callback)=>{listeners[name]=callback;return {remove(){}}})
  };
  const win={
    navigator:{userAgent:ua},
    Capacitor:{isNativePlatform:()=>true,getPlatform:()=>platform,isPluginAvailable:name=>plugin&&name==="LocalNotifications",Plugins:plugin?{LocalNotifications}:{}}
  };
  return {win,calls,LocalNotifications,listeners};
}

describe("ligação ao telemóvel",()=>{
  it("no browser não há lembretes",()=>{
    expect(remindersSupported({navigator:{userAgent:"Mozilla/5.0 Chrome/143"}})).toBe(false);
  });
  it("a app antiga da loja (sem o plugin) não mostra lembretes",()=>{
    expect(remindersSupported(fakeWindow({plugin:false}).win)).toBe(false);
  });
  it("agenda sem alarme exato, no canal do lembrete e com o ícone da app; limpa antes",async()=>{
    const {win,calls}=fakeWindow();
    const plan=reminderPlan({state:student(),settings:ON,now:NOW});
    const result=await applyReminderPlan(plan,{win});
    expect(result).toEqual({ok:true,scheduled:7});
    expect(calls[0][0]).toBe("cancel");
    expect(calls.find(c=>c[0]==="channel")[1]).toMatchObject({id:"lembrete-diario",name:"Lembrete diário"});
    const scheduled=calls.find(c=>c[0]==="schedule")[1].notifications;
    expect(scheduled).toHaveLength(7);
    for(const n of scheduled){
      expect(n.isExactNotification).toBe(false);
      expect(n.schedule.allowWhileIdle).toBe(true);
      expect(n.channelId).toBe("lembrete-diario");
      expect(n.smallIcon).toBe("ic_stat_approva");
      expect(n.extra.kind).toBe(REMINDER_KIND);
    }
  });
  it("plano vazio: só cancela",async()=>{
    const {win,calls}=fakeWindow();
    expect(await applyReminderPlan([],{win})).toEqual({ok:true,scheduled:0});
    expect(calls.map(c=>c[0])).toEqual(["cancel"]);
  });
  it("sem autorização: não agenda e diz porquê",async()=>{
    const {win,calls}=fakeWindow({permission:"denied"});
    const result=await applyReminderPlan(reminderPlan({state:student(),settings:ON,now:NOW}),{win});
    expect(result).toEqual({ok:false,reason:"permission"});
    expect(calls.some(c=>c[0]==="schedule")).toBe(false);
  });
  it("tocar no lembrete abre a disciplina em falta; outras notificações são ignoradas",()=>{
    const {win,listeners}=fakeWindow();
    const seen=[];
    addReminderTapListener(event=>seen.push(event),win);
    listeners.localNotificationActionPerformed({notification:{extra:{kind:"outra"}}});
    listeners.localNotificationActionPerformed({notification:{extra:{kind:REMINDER_KIND,subjectId:"portuguese"}}});
    expect(seen).toEqual([{subjectId:"portuguese"}]);
  });
});
