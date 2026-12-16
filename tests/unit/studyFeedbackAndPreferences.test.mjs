import {describe,expect,it,vi} from "vitest";
import {readFileSync} from "node:fs";
import {
  DEFAULT_REMINDER_TIME,defaultDevicePreferences,forgetDevicePreferences,loadDevicePreferences,
  normalizeDevicePreferences,saveDevicePreferences,updateReminderPreference
} from "../../app/lib/devicePreferences.js";
import {feedbackPlan,hapticsSupported,studyFeedback} from "../../app/lib/studyFeedback.js";
import {feedbackOutcome} from "../../app/lib/revealFeedback.js";

// Fase 3 (aprovada em 2026-12-15). D4: som desligado por defeito, vibração ligada.

function memoryStore(){
  const data=new Map();
  return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k),data};
}

describe("preferências do telemóvel",()=>{
  it("de origem: som desligado, vibração ligada, lembrete por decidir às 19:00",()=>{
    expect(defaultDevicePreferences()).toEqual({version:1,reminder:{status:"unset",time:"19:00",decidedAt:null},haptics:true,sound:false});
    expect(DEFAULT_REMINDER_TIME).toBe("19:00");
  });
  it("valores estragados voltam aos de origem",()=>{
    expect(normalizeDevicePreferences({reminder:{status:"talvez",time:"7h"},haptics:"sim",sound:1})).toEqual(defaultDevicePreferences());
  });
  it("guarda, lê e esquece (conta eliminada)",()=>{
    const store=memoryStore();
    saveDevicePreferences({...defaultDevicePreferences(),sound:true},store);
    updateReminderPreference({status:"on",time:"18:30"},store);
    expect(loadDevicePreferences(store)).toMatchObject({sound:true,haptics:true,reminder:{status:"on",time:"18:30"}});
    forgetDevicePreferences(store);
    expect(loadDevicePreferences(store)).toEqual(defaultDevicePreferences());
  });
  it("não fica dentro do estado de estudo nem sobe para a conta",()=>{
    const source=readFileSync(new URL("../../app/lib/devicePreferences.js",import.meta.url),"utf8");
    expect(source).toMatch(/DEVICE_PREFERENCES_KEY="approva-device-preferences"/u);
    const cloud=readFileSync(new URL("../../app/lib/cloudSnapshotValidation.js",import.meta.url),"utf8");
    expect(cloud).not.toMatch(/devicePreferences|approva-device-preferences/u);
  });
});

describe("vibração e som",()=>{
  it("acertar: vibração leve; som só se o aluno o ligou",()=>{
    expect(feedbackPlan("correct",defaultDevicePreferences())).toEqual({haptic:"light",sound:null});
    expect(feedbackPlan("correct",{haptics:true,sound:true})).toEqual({haptic:"light",sound:"correct"});
  });
  it("errar nunca vibra; com som, só um toque neutro",()=>{
    expect(feedbackPlan("incorrect",defaultDevicePreferences())).toEqual({haptic:null,sound:null});
    expect(feedbackPlan("incorrect",{haptics:true,sound:true})).toEqual({haptic:null,sound:"incorrect"});
  });
  it("concluir a Missão: vibração mais marcada",()=>{
    expect(feedbackPlan("mission-complete",defaultDevicePreferences())).toEqual({haptic:"success",sound:null});
  });
  it("vibração desligada: nada",()=>{
    expect(feedbackPlan("correct",{haptics:false,sound:false})).toEqual({haptic:null,sound:null});
  });
  it("no browser nada acontece",()=>{
    const win={navigator:{userAgent:"Mozilla/5.0 Chrome/143"}};
    expect(studyFeedback("correct",{w:win,prefs:defaultDevicePreferences()})).toEqual({haptic:null,sound:null});
  });
  it("na app chama o plugin de vibração",()=>{
    const Haptics={impact:vi.fn(async()=>{}),notification:vi.fn(async()=>{})};
    const win={navigator:{userAgent:"Mozilla/5.0 APProvaApp/1"},Capacitor:{isNativePlatform:()=>true,isPluginAvailable:n=>n==="Haptics",Plugins:{Haptics}}};
    expect(hapticsSupported(win)).toBe(true);
    studyFeedback("correct",{w:win,prefs:defaultDevicePreferences()});
    studyFeedback("incorrect",{w:win,prefs:defaultDevicePreferences()});
    studyFeedback("mission-complete",{w:win,prefs:defaultDevicePreferences()});
    expect(Haptics.impact).toHaveBeenCalledTimes(1);
    expect(Haptics.impact).toHaveBeenCalledWith({style:"LIGHT"});
    expect(Haptics.notification).toHaveBeenCalledWith({type:"SUCCESS"});
  });
});

describe("certo ou errado a partir da correção",()=>{
  const el=(...names)=>({classList:{contains:name=>names.includes(name)}});
  it("Matemática A e FQ A (good/bad) e Português (correct/incorrect)",()=>{
    expect(feedbackOutcome(el("feedback","answerFeedback","good"))).toBe("correct");
    expect(feedbackOutcome(el("feedback","answerFeedback","bad"))).toBe("incorrect");
    expect(feedbackOutcome(el("portugueseFeedback","correct"))).toBe("correct");
    expect(feedbackOutcome(el("portugueseFeedback","incorrect"))).toBe("incorrect");
  });
  it("respostas abertas sem nota (autoavaliação): nem vibração nem som",()=>{
    expect(feedbackOutcome(el("portugueseFeedback","provisional"))).toBe(null);
    expect(feedbackOutcome(el("notice"))).toBe(null);
    expect(feedbackOutcome(null)).toBe(null);
  });
});

describe("pontos de ligação",()=>{
  const read=path=>readFileSync(new URL(path,import.meta.url),"utf8");
  it("as três disciplinas avisam quando uma Missão termina",()=>{
    expect(read("../../app/clientApp.js")).toMatch(/announceMissionCompleted\("math-a"\)/u);
    expect(read("../../app/components/PortugueseSubject.js")).toMatch(/if\(session\.kind==="mission"\)announceMissionCompleted\("portuguese"\)/u);
    expect(read("../../app/components/PhysicsChemistrySubject.js")).toMatch(/if\(session\.kind==="mission"\)announceMissionCompleted\(SUBJECT_ID\)/u);
  });
  it("o pedido do lembrete só aparece depois de uma Missão, nunca ao abrir",()=>{
    const layer=read("../../app/components/DailyReminderLayer.js");
    expect(layer).toMatch(/window\.addEventListener\(MISSION_COMPLETED_EVENT,onMission\)/u);
    expect((layer.match(/setPrompt\(\{phase:"ask"/gu)||[]).length).toBe(1);
    expect(layer).toMatch(/const onMission=\(\)=>\{\s*if\(loadDevicePreferences\(\)\.reminder\.status!=="unset"\)return;/u);
  });
  it("eliminar a conta ou limpar o dispositivo esquece o lembrete",()=>{
    const account=read("../../app/components/AccountCloud.js");
    expect((account.match(/forgetDevicePreferences\(\)/gu)||[]).length).toBe(2);
  });
  it("Android: sem a autorização de alarmes exatos e com ícone próprio na notificação",()=>{
    const manifest=read("../../mobile/android/app/src/main/AndroidManifest.xml");
    expect(manifest).toMatch(/android\.permission\.SCHEDULE_EXACT_ALARM" tools:node="remove"/u);
    expect(read("../../mobile/android/app/src/main/res/drawable/ic_stat_approva.xml")).toMatch(/<vector/u);
    const config=JSON.parse(read("../../mobile/capacitor.config.json"));
    expect(config.plugins.LocalNotifications.smallIcon).toBe("ic_stat_approva");
    const pkg=JSON.parse(read("../../mobile/package.json"));
    expect(pkg.dependencies["@capacitor/local-notifications"]).toBeTruthy();
    expect(pkg.dependencies["@capacitor/haptics"]).toBeTruthy();
  });
});
