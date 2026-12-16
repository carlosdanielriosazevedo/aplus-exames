// Preferências deste telemóvel (Fase 3 do plano «app de topo», aprovada pelo product
// owner em 2026-12-15): lembrete diário, vibração e som.
//
// Ficam só neste dispositivo, fora do estado de estudo (chave `a25`): não sobem para a
// conta e não entram em nenhuma contagem. Um lembrete agendado vive no telemóvel, por isso
// a hora escolhida também. Ao eliminar a conta ou terminar sessão num dispositivo limpo,
// voltam aos valores de origem (forgetDevicePreferences).
//
// Regras do product owner (D3, D4 — 2026-12-12):
// - lembrete pedido depois da primeira Missão concluída, nunca ao abrir; hora sugerida 19:00;
// - som desligado por defeito; vibração ligada.

export const DEVICE_PREFERENCES_KEY="approva-device-preferences";
export const DEVICE_PREFERENCES_EVENT="approva:device-preferences";
export const DEFAULT_REMINDER_TIME="19:00";

// status: "unset" (ainda não se perguntou), "on" (ativo), "off" (o aluno disse que não
// ou desligou). "blocked": o aluno quis, mas o sistema recusou a autorização.
export const REMINDER_STATUSES=["unset","on","off","blocked"];

export function defaultDevicePreferences(){
  return {version:1,reminder:{status:"unset",time:DEFAULT_REMINDER_TIME,decidedAt:null},haptics:true,sound:false};
}

export function validReminderTime(value){
  const match=/^(\d{2}):(\d{2})$/u.exec(String(value||""));
  if(!match)return false;
  const hour=Number(match[1]),minute=Number(match[2]);
  return hour>=0&&hour<=23&&minute>=0&&minute<=59;
}

export function normalizeDevicePreferences(raw){
  const base=defaultDevicePreferences();
  if(!raw||typeof raw!=="object")return base;
  const reminder=raw.reminder&&typeof raw.reminder==="object"?raw.reminder:{};
  return {
    version:1,
    reminder:{
      status:REMINDER_STATUSES.includes(reminder.status)?reminder.status:"unset",
      time:validReminderTime(reminder.time)?reminder.time:DEFAULT_REMINDER_TIME,
      decidedAt:Number.isFinite(reminder.decidedAt)?reminder.decidedAt:null
    },
    haptics:typeof raw.haptics==="boolean"?raw.haptics:base.haptics,
    sound:typeof raw.sound==="boolean"?raw.sound:base.sound
  };
}

function storage(){
  try{return globalThis.localStorage||null}catch{return null}
}

export function loadDevicePreferences(store=storage()){
  try{
    const raw=store?.getItem?.(DEVICE_PREFERENCES_KEY);
    return normalizeDevicePreferences(raw?JSON.parse(raw):null);
  }catch{
    return defaultDevicePreferences();
  }
}

function announce(prefs){
  try{globalThis.window?.dispatchEvent?.(new CustomEvent(DEVICE_PREFERENCES_EVENT,{detail:prefs}))}catch{}
}

export function saveDevicePreferences(prefs,store=storage()){
  const next=normalizeDevicePreferences(prefs);
  try{store?.setItem?.(DEVICE_PREFERENCES_KEY,JSON.stringify(next))}catch{}
  announce(next);
  return next;
}

export function updateDevicePreferences(change,store=storage()){
  const current=loadDevicePreferences(store);
  const next=typeof change==="function"?change(current):{...current,...change};
  return saveDevicePreferences(next,store);
}

export function updateReminderPreference(change,store=storage()){
  return updateDevicePreferences(prev=>({...prev,reminder:{...prev.reminder,...change}}),store);
}

// Conta eliminada ou dispositivo limpo: o próximo aluno neste telemóvel começa do zero
// (sem lembrete herdado). O lembrete agendado sai na sincronização seguinte.
export function forgetDevicePreferences(store=storage()){
  try{store?.removeItem?.(DEVICE_PREFERENCES_KEY)}catch{}
  announce(defaultDevicePreferences());
}
