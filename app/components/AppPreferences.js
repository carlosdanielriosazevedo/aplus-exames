"use client";
// Conta → «Nesta app»: lembrete diário, vibração e som (Fase 3, aprovada em 2026-12-15).
// Só aparece dentro da app. Cada opção só aparece se o telemóvel a suporta.
import {useEffect,useState} from "react";
import {applyReminderPlan,remindersSupported,requestReminderPermission} from "../lib/dailyReminder";
import {
  DEFAULT_REMINDER_TIME,DEVICE_PREFERENCES_EVENT,loadDevicePreferences,updateDevicePreferences,
  updateReminderPreference,validReminderTime
} from "../lib/devicePreferences";
import {hapticsSupported,playStudySound,studyFeedbackSupported} from "../lib/studyFeedback";

function Switch({checked,onChange,label,disabled=false}){
  return <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled}
    className={`settingSwitch ${checked?"on":""}`} onClick={()=>onChange(!checked)}><span aria-hidden="true"/></button>;
}

export default function AppPreferences(){
  const [ready,setReady]=useState(false);
  const [prefs,setPrefs]=useState(null);
  const [support,setSupport]=useState({reminders:false,haptics:false,sound:false});
  const [busy,setBusy]=useState(false);

  useEffect(()=>{
    if(!studyFeedbackSupported())return undefined;
    setSupport({reminders:remindersSupported(),haptics:hapticsSupported(),sound:true});
    setPrefs(loadDevicePreferences());
    setReady(true);
    const onPrefs=()=>setPrefs(loadDevicePreferences());
    window.addEventListener(DEVICE_PREFERENCES_EVENT,onPrefs);
    return ()=>window.removeEventListener(DEVICE_PREFERENCES_EVENT,onPrefs);
  },[]);

  if(!ready||!prefs)return null;
  const reminder=prefs.reminder;
  const reminderOn=reminder.status==="on";

  async function toggleReminder(next){
    if(busy)return;
    if(!next){updateReminderPreference({status:"off",decidedAt:Date.now()});applyReminderPlan([]);return}
    setBusy(true);
    const permission=await requestReminderPermission();
    setBusy(false);
    updateReminderPreference({status:permission==="granted"?"on":"blocked",decidedAt:Date.now()});
  }
  function changeTime(value){
    if(!validReminderTime(value))return;
    updateReminderPreference({time:value});
  }
  function toggleSound(next){
    updateDevicePreferences({sound:next});
    // Ao ligar, ouve-se logo o som de acerto (e o aluno percebe o volume).
    if(next)playStudySound("correct");
  }

  return <section className="appPreferences" aria-labelledby="appPreferencesTitle">
    <h2 id="appPreferencesTitle">Nesta app</h2>
    {support.reminders&&<div className="settingRow">
      <div><b>Lembrete diário</b><span>{reminderOn?"Só nos dias em que falta alguma Missão.":reminder.status==="blocked"?"As notificações estão desligadas nas definições do telemóvel.":"Uma notificação por dia, se faltar alguma Missão."}</span></div>
      <Switch checked={reminderOn} disabled={busy} label="Lembrete diário" onChange={toggleReminder}/>
    </div>}
    {support.reminders&&reminderOn&&<label className="settingRow settingTime"><div><b>Hora</b><span>Sugestão: {DEFAULT_REMINDER_TIME}</span></div>
      <input type="time" step={300} value={reminder.time} onChange={event=>changeTime(event.target.value)}/>
    </label>}
    {support.haptics&&<div className="settingRow">
      <div><b>Vibração</b><span>Leve ao acertar; mais marcada ao concluir a Missão.</span></div>
      <Switch checked={prefs.haptics} label="Vibração" onChange={next=>updateDevicePreferences({haptics:next})}/>
    </div>}
    {support.sound&&<div className="settingRow">
      <div><b>Sons</b><span>Sons curtos ao responder e ao concluir a Missão.</span></div>
      <Switch checked={prefs.sound} label="Sons" onChange={toggleSound}/>
    </div>}
  </section>;
}
