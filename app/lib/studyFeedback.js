// Vibração e som ao responder e ao concluir a Missão (Fase 3 do plano «app de topo»,
// aprovada pelo product owner em 2026-12-15; regra D4: som desligado por defeito,
// vibração ligada).
//
// - Só dentro da app (Android/iOS). No browser nada muda.
// - Vibração: leve ao acertar; mais marcada ao concluir a Missão. Nunca ao errar
//   (errar faz parte de aprender e não deve parecer castigo).
// - Som: sons curtos originais, gerados aqui mesmo (Web Audio, sem ficheiros nem
//   licenças). Ao errar, só um toque neutro e baixo.
// - Respeita as definições do aluno (Conta → Esta app).
import {isNativeApp,nativePlugin} from "./nativeShell";
import {loadDevicePreferences} from "./devicePreferences";

export const MISSION_COMPLETED_EVENT="approva:mission-completed";

function win(){return typeof window==="undefined"?null:window}

export function studyFeedbackSupported(w=win()){
  return !!w&&isNativeApp(w);
}

export function hapticsSupported(w=win()){
  if(!studyFeedbackSupported(w))return false;
  try{if(w.Capacitor?.isPluginAvailable&&!w.Capacitor.isPluginAvailable("Haptics"))return false}catch{return false}
  return !!nativePlugin("Haptics",w);
}

// O que deve acontecer para cada momento, dadas as preferências (regra pura, testada).
export function feedbackPlan(moment,prefs){
  const haptic=prefs?.haptics!==false;
  const sound=prefs?.sound===true;
  if(moment==="correct")return {haptic:haptic?"light":null,sound:sound?"correct":null};
  if(moment==="incorrect")return {haptic:null,sound:sound?"incorrect":null};
  if(moment==="mission-complete")return {haptic:haptic?"success":null,sound:sound?"complete":null};
  return {haptic:null,sound:null};
}

function playHaptic(kind,w){
  const Haptics=nativePlugin("Haptics",w);
  if(!Haptics)return;
  const call=kind==="success"
    ?()=>Haptics.notification({type:"SUCCESS"})
    :()=>Haptics.impact({style:"LIGHT"});
  try{Promise.resolve(call()).catch(()=>{})}catch{}
}

// Sons: pequenas sequências de notas com envelope suave. Volume baixo.
const SOUNDS={
  // Duas notas a subir (quinta perfeita), curtas e claras.
  correct:[{f:659.25,t:0,d:.11},{f:987.77,t:.085,d:.18}],
  // Um toque neutro e grave, sem «buzina» de erro.
  incorrect:[{f:220,t:0,d:.16,type:"triangle",gain:.5}],
  // Arpejo maior a subir, para o fim da Missão.
  complete:[{f:523.25,t:0,d:.13},{f:659.25,t:.1,d:.13},{f:783.99,t:.2,d:.13},{f:1046.5,t:.3,d:.32}]
};
export const SOUND_NAMES=Object.keys(SOUNDS);

let audioContext=null;
function context(w){
  const Ctor=w?.AudioContext||w?.webkitAudioContext;
  if(!Ctor)return null;
  try{
    if(!audioContext||audioContext.state==="closed")audioContext=new Ctor();
    if(audioContext.state==="suspended")audioContext.resume?.().catch?.(()=>{});
    return audioContext;
  }catch{return null}
}

export function playStudySound(name,w=win()){
  const notes=SOUNDS[name];
  const ctx=notes&&context(w);
  if(!ctx)return false;
  try{
    const start=ctx.currentTime+.01;
    const master=ctx.createGain();
    master.gain.value=.18;
    master.connect(ctx.destination);
    for(const note of notes){
      const osc=ctx.createOscillator();
      const gain=ctx.createGain();
      osc.type=note.type||"sine";
      osc.frequency.value=note.f;
      const t0=start+note.t,t1=t0+note.d;
      const peak=note.gain??1;
      gain.gain.setValueAtTime(0,t0);
      gain.gain.linearRampToValueAtTime(peak,t0+.012);
      gain.gain.exponentialRampToValueAtTime(.0001,t1);
      osc.connect(gain);gain.connect(master);
      osc.start(t0);osc.stop(t1+.02);
    }
    return true;
  }catch{return false}
}

// Ponto único chamado pelos ecrãs de estudo. Nunca lança erro.
export function studyFeedback(moment,{w=win(),prefs=null}={}){
  if(!studyFeedbackSupported(w))return {haptic:null,sound:null};
  const plan=feedbackPlan(moment,prefs||loadDevicePreferences());
  if(plan.haptic&&hapticsSupported(w))playHaptic(plan.haptic,w);
  if(plan.sound)playStudySound(plan.sound,w);
  return plan;
}

// Cada Missão concluída (todas as disciplinas) avisa a app: vibração/som de fim e,
// na primeira vez, a pergunta sobre o lembrete diário (DailyReminderLayer).
export function announceMissionCompleted(subjectId,w=win()){
  if(!w)return;
  try{w.dispatchEvent(new CustomEvent(MISSION_COMPLETED_EVENT,{detail:{subjectId:subjectId||null,at:Date.now()}}))}catch{}
  studyFeedback("mission-complete",{w});
}
