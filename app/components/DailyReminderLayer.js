"use client";
// Lembrete diário (Fase 3 do plano «app de topo», aprovada em 2026-12-15). Só na app.
//
// - Mantém os lembretes agendados no telemóvel iguais ao plano (reminderPlan): ao abrir,
//   ao voltar à app, ao concluir uma Missão (também noutra disciplina) e ao mudar a hora.
// - Pergunta pelo lembrete uma só vez, logo depois de uma Missão concluída (D3), nunca
//   ao abrir a app.
// - Tocar no lembrete abre a disciplina em falta, se o aluno não estiver a meio de algo.
import {useEffect,useRef,useState} from "react";
import {Apronso} from "./chrome";
import {
  addReminderTapListener,applyReminderPlan,clearDeliveredReminders,missingMissionSubjectIds,
  reminderPlan,reminderPlanSignature,remindersSupported,requestReminderPermission
} from "../lib/dailyReminder";
import {
  DEFAULT_REMINDER_TIME,DEVICE_PREFERENCES_EVENT,loadDevicePreferences,updateReminderPreference,validReminderTime
} from "../lib/devicePreferences";
import {MISSION_COMPLETED_EVENT} from "../lib/studyFeedback";
import {nativePlugin} from "../lib/nativeShell";
import {activateSubjectState} from "../lib/subjectWorkspace";

const SAFE_TAP_SCREENS=new Set(["welcome","home","train","ranking","progress","account","missionResult"]);
// O pedido aparece depois de o aluno ver o ecrã de Missão concluída.
const PROMPT_DELAY_MS=1400;

export default function DailyReminderLayer({s,setS,go,screen}){
  const [supported,setSupported]=useState(false);
  const [prefs,setPrefs]=useState(null);
  const [prompt,setPrompt]=useState(null);
  const [tick,setTick]=useState(0);
  const lastSignature=useRef(null);
  const screenRef=useRef(screen);
  screenRef.current=screen;

  useEffect(()=>{
    if(!remindersSupported())return undefined;
    setSupported(true);
    setPrefs(loadDevicePreferences());
    const onPrefs=()=>setPrefs(loadDevicePreferences());
    window.addEventListener(DEVICE_PREFERENCES_EVENT,onPrefs);
    // Ao voltar à app (pode já ser outro dia): reagendar.
    const App=nativePlugin("App");
    let resume=null;
    try{resume=App?.addListener?.("resume",()=>setTick(value=>value+1))}catch{}
    const removeTap=addReminderTapListener(({subjectId})=>{
      if(!SAFE_TAP_SCREENS.has(screenRef.current))return;
      if(subjectId)setS(prev=>(prev.selectedSubjectIds||[]).includes(subjectId)?activateSubjectState(prev,subjectId):prev);
      go("home");
    });
    return ()=>{
      window.removeEventListener(DEVICE_PREFERENCES_EVENT,onPrefs);
      Promise.resolve(resume).then(h=>h?.remove?.()).catch(()=>{});
      removeTap();
    };
  },[]);

  // Missão concluída: na primeira vez (lembrete ainda por decidir), perguntar.
  useEffect(()=>{
    if(!supported)return undefined;
    let timer=null;
    const onMission=()=>{
      if(loadDevicePreferences().reminder.status!=="unset")return;
      clearTimeout(timer);
      timer=setTimeout(()=>setPrompt({phase:"ask",time:DEFAULT_REMINDER_TIME}),PROMPT_DELAY_MS);
    };
    window.addEventListener(MISSION_COMPLETED_EVENT,onMission);
    return ()=>{window.removeEventListener(MISSION_COMPLETED_EVENT,onMission);clearTimeout(timer)};
  },[supported]);

  // Sincronizar o que está agendado com o plano. Só fala com o telemóvel quando o plano muda.
  const settings=prefs?.reminder;
  const now=Date.now();
  const plan=supported&&settings?reminderPlan({state:s,settings,now}):[];
  const signature=supported&&settings?reminderPlanSignature(plan,settings):null;
  const allDoneToday=supported&&settings?.status==="on"&&missingMissionSubjectIds(s,now).length===0;
  useEffect(()=>{
    if(!signature||signature===lastSignature.current)return;
    lastSignature.current=signature;
    applyReminderPlan(plan).then(result=>{
      if(result?.reason==="permission"&&settings?.status==="on"){
        // A autorização foi retirada nas definições do telemóvel.
        updateReminderPreference({status:"blocked"});
      }
    });
  },[signature,tick]);
  useEffect(()=>{if(allDoneToday)clearDeliveredReminders()},[allDoneToday,tick]);

  if(!supported||!prompt)return null;
  return <ReminderPrompt prompt={prompt} setPrompt={setPrompt}/>;
}

function ReminderPrompt({prompt,setPrompt}){
  const [busy,setBusy]=useState(false);
  const titleId="reminderPromptTitle";
  async function enable(){
    if(busy)return;
    const time=validReminderTime(prompt.time)?prompt.time:DEFAULT_REMINDER_TIME;
    setBusy(true);
    const permission=await requestReminderPermission();
    setBusy(false);
    if(permission==="granted"){
      updateReminderPreference({status:"on",time,decidedAt:Date.now()});
      setPrompt({phase:"done",time});
      return;
    }
    updateReminderPreference({status:"blocked",time,decidedAt:Date.now()});
    setPrompt({phase:"blocked",time});
  }
  function decline(){
    updateReminderPreference({status:"off",decidedAt:Date.now()});
    setPrompt(null);
  }
  const close=()=>setPrompt(null);
  return <div className="reminderSheetBackdrop" role="presentation">
    <section className="reminderSheet" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <Apronso pose="pointing" className="reminderSheetApronso" alt=""/>
      {prompt.phase==="ask"&&<>
        <p className="eyebrow">LEMBRETE DIÁRIO</p>
        <h2 id={titleId}>Queres que a app te lembre da Missão?</h2>
        <p>Uma notificação por dia, à hora que escolheres. Não aparece se já tiveres feito as Missões desse dia.</p>
        <label className="reminderTimeField"><span>Hora do lembrete</span>
          <input type="time" value={prompt.time} step={300} onChange={event=>setPrompt({...prompt,time:event.target.value||DEFAULT_REMINDER_TIME})}/>
        </label>
        <button className="primary" type="button" disabled={busy} onClick={enable}>{busy?"A ativar…":"Ativar lembrete"}</button>
        <button className="textButton" type="button" disabled={busy} onClick={decline}>Agora não</button>
        <small>Podes mudar a hora ou desligar em Conta.</small>
      </>}
      {prompt.phase==="done"&&<>
        <p className="eyebrow">LEMBRETE ATIVO</p>
        <h2 id={titleId}>Combinado: às {prompt.time}.</h2>
        <p>Só aparece nos dias em que faltar alguma Missão.</p>
        <button className="primary" type="button" onClick={close}>Continuar</button>
      </>}
      {prompt.phase==="blocked"&&<>
        <p className="eyebrow">NOTIFICAÇÕES DESLIGADAS</p>
        <h2 id={titleId}>O telemóvel não deixou ativar o lembrete.</h2>
        <p>Liga as notificações da APProva+ nas definições do telemóvel. Depois, ativa o lembrete em Conta.</p>
        <button className="primary" type="button" onClick={close}>Continuar</button>
      </>}
    </section>
  </div>;
}
