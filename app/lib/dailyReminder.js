// Lembrete diário local (Fase 3 do plano «app de topo», aprovada em 2026-12-15).
//
// Regras do product owner (D3, 2026-12-12; regra de 2026-12-13):
// - o lembrete avisa das Missões por fazer nesse dia, nas disciplinas que o aluno
//   escolheu, numa só notificação com as disciplinas em falta;
// - não aparece se estiverem todas feitas; no máximo 1 por dia;
// - hora escolhida pelo aluno (sugestão 19:00);
// - só lembretes locais (D8): o telemóvel agenda-os; não há servidor de notificações;
// - abrir a app ou tocar no lembrete nunca conta para a sequência.
//
// Limites técnicos (documentados em docs/operations/plano-app-de-topo.md):
// - o lembrete é agendado no telemóvel; uma Missão feita noutro dispositivo só o tira
//   quando a app voltar a abrir e sincronizar;
// - ficam agendados os próximos REMINDER_DAYS_AHEAD dias. Quem não abre a app durante
//   esse tempo deixa de receber lembretes até voltar (nada de insistir sem fim).
//
// Este módulo é a regra (pura, testada) e a ligação ao plugin nativo
// @capacitor/local-notifications, usado através da ponte window.Capacitor.
import {localDayKey,subjectMissionCompletedToday} from "./engagement";
import {subjectProgressFor} from "./subjectProgress";
import {AVAILABLE_SUBJECT_IDS,SECONDARY_EXAM_SUBJECTS} from "../data/subjects";
import {DEFAULT_REMINDER_TIME,validReminderTime} from "./devicePreferences";
import {isNativeApp,nativePlatform,nativePlugin} from "./nativeShell";

export const REMINDER_DAYS_AHEAD=7;
// Identificadores das notificações: um por dia agendado (0 = hoje, 1 = amanhã, ...).
// A faixa reservada é maior do que a usada, para limpar sempre tudo o que é nosso.
export const REMINDER_ID_BASE=4100;
export const REMINDER_ID_RANGE=14;
export const REMINDER_CHANNEL_ID="lembrete-diario";
export const REMINDER_KIND="daily-mission-reminder";
// Uma notificação marcada para daqui a menos de um minuto já não se agenda.
const MIN_LEAD_MS=60*1000;

export function parseReminderTime(value){
  const text=validReminderTime(value)?value:DEFAULT_REMINDER_TIME;
  const [hour,minute]=text.split(":").map(Number);
  return {hour,minute};
}

export function subjectDisplayName(subjectId){
  const subject=SECONDARY_EXAM_SUBJECTS.find(row=>row.id===subjectId);
  return subject?.shortName||subject?.name||subjectId;
}

// A Missão de uma disciplina só existe depois do diagnóstico dessa disciplina.
export function subjectMissionAvailable(state,subjectId){
  if(subjectId==="math-a")return !!state?.diagnosticDone;
  return !!subjectProgressFor(state,subjectId)?.diagnosticDone;
}

// Disciplinas que o aluno escolheu e onde já há Missão diária, pela ordem dele.
export function reminderSubjectIds(state){
  const chosen=Array.isArray(state?.selectedSubjectIds)?state.selectedSubjectIds:[];
  return [...new Set(chosen)].filter(id=>AVAILABLE_SUBJECT_IDS.includes(id)&&subjectMissionAvailable(state,id));
}

export function missingMissionSubjectIds(state,now=Date.now()){
  return reminderSubjectIds(state).filter(id=>!subjectMissionCompletedToday(state,id,now));
}

function joinNames(names){
  if(names.length<=1)return names[0]||"";
  return `${names.slice(0,-1).join(", ")} e ${names[names.length-1]}`;
}

// Texto útil e sem culpa: diz o que falta e quanto tempo leva. Nunca fala da sequência.
export function reminderMessage(subjectIds){
  const names=subjectIds.map(subjectDisplayName);
  if(names.length<=1)return {
    title:"Missão de hoje",
    body:`${names[0]}: a tua Missão de hoje demora 3 a 5 minutos.`
  };
  return {
    title:"Missões de hoje",
    body:`Ainda por fazer: ${joinNames(names)}. Cada Missão demora 3 a 5 minutos.`
  };
}

// Data local do lembrete `offset` dias depois de `now`, à hora escolhida. Usa a hora
// local (respeita a mudança de hora de verão/inverno).
export function reminderDate(now,offset,time){
  const at=new Date(now);
  at.setHours(0,0,0,0);
  at.setDate(at.getDate()+offset);
  at.setHours(time.hour,time.minute,0,0);
  return at;
}

// Plano completo: as notificações que devem estar agendadas agora. Vazio se o lembrete
// está desligado, se não há Missões disponíveis ou se hoje já está tudo feito e os dias
// seguintes ficam fora do horizonte (não acontece com REMINDER_DAYS_AHEAD>1).
export function reminderPlan({state,settings,now=Date.now(),daysAhead=REMINDER_DAYS_AHEAD}){
  if(settings?.status!=="on")return [];
  const subjects=reminderSubjectIds(state);
  if(!subjects.length)return [];
  const time=parseReminderTime(settings.time);
  const plan=[];
  for(let offset=0;offset<daysAhead;offset++){
    const at=reminderDate(now,offset,time);
    if(at.getTime()-now<MIN_LEAD_MS)continue;
    // Hoje: só o que ainda falta. Dias seguintes: tudo (a app reagenda ao abrir).
    const missing=offset===0?subjects.filter(id=>!subjectMissionCompletedToday(state,id,now)):subjects;
    if(!missing.length)continue;
    const {title,body}=reminderMessage(missing);
    plan.push({
      id:REMINDER_ID_BASE+offset,
      title,
      body,
      at,
      day:localDayKey(at.getTime()),
      subjectIds:missing
    });
  }
  return plan;
}

// Assinatura do plano: só se volta a falar com o telemóvel quando muda.
export function reminderPlanSignature(plan,settings){
  return JSON.stringify([settings?.status||"unset",settings?.time||"",plan.map(row=>[row.id,row.at.getTime(),row.subjectIds.join("+")])]);
}

// ---- Ligação ao plugin nativo -------------------------------------------------------

function pluginAvailable(name,win){
  try{
    if(win?.Capacitor?.isPluginAvailable&&!win.Capacitor.isPluginAvailable(name))return false;
  }catch{return false}
  return !!nativePlugin(name,win);
}

// Só na app (Android/iOS) com o plugin na build. A app da loja antiga (sem plugin) e o
// browser não mostram nada sobre lembretes.
export function remindersSupported(win=typeof window==="undefined"?null:window){
  return !!win&&isNativeApp(win)&&pluginAvailable("LocalNotifications",win);
}

function localNotifications(win=typeof window==="undefined"?null:window){
  return remindersSupported(win)?nativePlugin("LocalNotifications",win):null;
}

// "granted", "denied" ou "prompt" (ainda não se perguntou).
export async function reminderPermission(win){
  const plugin=localNotifications(win);
  if(!plugin?.checkPermissions)return "unsupported";
  try{
    const result=await plugin.checkPermissions();
    return result?.display||"prompt";
  }catch{return "prompt"}
}

export async function requestReminderPermission(win){
  const plugin=localNotifications(win);
  if(!plugin)return "unsupported";
  const current=await reminderPermission(win);
  if(current==="granted"||current==="denied")return current;
  try{
    const result=await plugin.requestPermissions();
    return result?.display==="granted"?"granted":"denied";
  }catch{return "denied"}
}

let channelReady=false;
async function ensureChannel(plugin,win){
  if(channelReady||nativePlatform(win)!=="android"||!plugin.createChannel)return;
  try{
    await plugin.createChannel({
      id:REMINDER_CHANNEL_ID,
      name:"Lembrete diário",
      description:"Uma vez por dia, à hora que escolheste, se faltar alguma Missão.",
      importance:3,
      visibility:1
    });
    channelReady=true;
  }catch{}
}

function reservedIds(){
  return Array.from({length:REMINDER_ID_RANGE},(_,index)=>({id:REMINDER_ID_BASE+index}));
}

// Põe no telemóvel exatamente o plano dado: tira os lembretes antigos e agenda os novos.
// Nunca lança erro (um lembrete que falha não pode estragar o estudo).
export async function applyReminderPlan(plan,{win=typeof window==="undefined"?null:window}={}){
  const plugin=localNotifications(win);
  if(!plugin)return {ok:false,reason:"unsupported"};
  try{
    try{await plugin.cancel({notifications:reservedIds()})}catch{}
    if(!plan.length)return {ok:true,scheduled:0};
    const permission=await reminderPermission(win);
    if(permission!=="granted")return {ok:false,reason:"permission"};
    await ensureChannel(plugin,win);
    await plugin.schedule({notifications:plan.map(row=>({
      id:row.id,
      title:row.title,
      body:row.body,
      largeBody:row.body,
      // Sem alarme exato: um lembrete pode chegar uns minutos depois, e assim o Android
      // não pede a autorização especial de «Alarmes e lembretes».
      schedule:{at:row.at,allowWhileIdle:true},
      isExactNotification:false,
      channelId:REMINDER_CHANNEL_ID,
      smallIcon:"ic_stat_approva",
      iconColor:"#F59E0B",
      autoCancel:true,
      extra:{kind:REMINDER_KIND,subjectId:row.subjectIds[0]||null,day:row.day}
    }))});
    return {ok:true,scheduled:plan.length};
  }catch(error){
    return {ok:false,reason:"error",message:String(error?.message||error)};
  }
}

// Hoje está tudo feito: tira da gaveta um lembrete de hoje que já tenha aparecido.
export async function clearDeliveredReminders(win=typeof window==="undefined"?null:window){
  const plugin=localNotifications(win);
  if(!plugin?.getDeliveredNotifications)return;
  try{
    const delivered=await plugin.getDeliveredNotifications();
    const ours=(delivered?.notifications||[]).filter(row=>Number(row?.id)>=REMINDER_ID_BASE&&Number(row?.id)<REMINDER_ID_BASE+REMINDER_ID_RANGE);
    if(ours.length)await plugin.removeDeliveredNotifications({notifications:ours});
  }catch{}
}

export function addReminderTapListener(callback,win=typeof window==="undefined"?null:window){
  const plugin=localNotifications(win);
  if(!plugin?.addListener)return ()=>{};
  let handle=null;
  try{
    handle=plugin.addListener("localNotificationActionPerformed",event=>{
      const extra=event?.notification?.extra||{};
      if(extra.kind!==REMINDER_KIND)return;
      callback({subjectId:typeof extra.subjectId==="string"?extra.subjectId:null});
    });
  }catch{}
  return ()=>{Promise.resolve(handle).then(h=>h?.remove?.()).catch(()=>{})};
}
