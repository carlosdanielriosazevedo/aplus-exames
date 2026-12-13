// Decisão do product owner (2026-12-12, D2): em Português e FQ A, nenhum índice aparece
// com menos de 5 respostas que contam como evidência. Até lá, a área mostra «A recolher dados».
// As repetições já chegam aqui com peso menor (evidenceWeight em subjectProgress.js):
// repetir a mesma pergunta cinco vezes não chega ao limiar.
export const MIN_AREA_EVIDENCE=5;

// Os pesos das repetições são 1, 1/2, 1/4…: somas exatas em vírgula flutuante, mas a margem
// evita que um arredondamento esconda a quinta resposta.
const EPSILON=1e-9;

const amount=value=>Math.max(0,Number(value)||0);

export function hasEnoughEvidence(answers){
  return amount(answers)+EPSILON>=MIN_AREA_EVIDENCE;
}

// Respostas já recolhidas, de 0 a 5, arredondadas para baixo: «2 de 5 respostas».
export function evidenceCollected(answers){
  return Math.min(MIN_AREA_EVIDENCE,Math.floor(amount(answers)+EPSILON));
}

export function collectingEvidenceLabel(answers){
  return `${evidenceCollected(answers)} de ${MIN_AREA_EVIDENCE} respostas`;
}

function ratioPercent(positive,signals){
  return Math.round(Math.min(1,amount(positive)/signals)*100);
}

// Percentagem de uma área, ou null enquanto não houver respostas suficientes.
// `answers` conta respostas; `signals` é o denominador (em FQ A, uma resposta aberta
// pode dar vários sinais de critérios). Sem `answers`, cada sinal é uma resposta.
export function areaEvidencePercent({positive=0,signals=0,answers=signals}={}){
  const total=amount(signals);
  if(!hasEnoughEvidence(answers)||total<=0)return null;
  return ratioPercent(positive,total);
}

// Índice global: só entram as áreas que já passaram o limiar, para o resumo nunca
// usar evidência que o aluno não vê nas áreas.
export function overallEvidencePercent(areas=[]){
  const eligible=areas.filter(area=>area&&hasEnoughEvidence(area.answers??area.signals)&&amount(area.signals)>0);
  if(!eligible.length)return null;
  const signals=eligible.reduce((sum,area)=>sum+amount(area.signals),0);
  const positive=eligible.reduce((sum,area)=>sum+amount(area.positive),0);
  return ratioPercent(positive,signals);
}

// Evidência com repetições pesa menos de 1 por resposta: mostra-se a parte inteira.
export function wholeEvidence(answers){
  return Math.floor(amount(answers)+EPSILON);
}

export const COLLECTING_OVERALL_COPY=`A recolher dados: o índice aparece quando uma área tiver ${MIN_AREA_EVIDENCE} respostas.`;
