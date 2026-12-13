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

// Estimativa prudente (decisão do product owner, 2026-12-13, «Opção A»): cada área parte
// de 2 certas em 4 respostas imaginárias, (certas+2)/(respostas+4). Com poucas respostas o
// valor fica perto de 50 e nunca chega a 100 nem a 0; com muitas respostas aproxima-se da
// proporção real. Assim 5 certas em 5 mostra 78, não 100: uma mão-cheia de respostas não
// prova domínio.
export const PRUDENT_PRIOR_POSITIVE=2;
export const PRUDENT_PRIOR_SIGNALS=4;

function prudentRatio(positive,signals){
  const total=amount(signals);
  const hits=Math.min(amount(positive),total);
  return (hits+PRUDENT_PRIOR_POSITIVE)/(total+PRUDENT_PRIOR_SIGNALS);
}

function eligibleArea(area){
  return !!area&&hasEnoughEvidence(area.answers??area.signals)&&amount(area.signals)>0;
}

// Percentagem de uma área, ou null enquanto não houver respostas suficientes.
// `answers` conta respostas; `signals` é o denominador (num problema por etapas, a
// pontuação obtida conta como fração de um sinal). Sem `answers`, cada sinal é uma resposta.
export function areaEvidencePercent({positive=0,signals=0,answers=signals}={}){
  if(!eligibleArea({positive,signals,answers}))return null;
  return Math.round(prudentRatio(positive,signals)*100);
}

// Índice global: só entram as áreas que já passaram o limiar, para o resumo nunca
// usar evidência que o aluno não vê nas áreas. É a média das estimativas prudentes das
// áreas, pesada pelo número de respostas de cada uma: fica sempre entre o valor mais
// baixo e o mais alto das áreas que o aluno vê.
export function overallEvidencePercent(areas=[]){
  const eligible=areas.filter(eligibleArea);
  if(!eligible.length)return null;
  const weight=eligible.reduce((sum,area)=>sum+amount(area.signals),0);
  const weighted=eligible.reduce((sum,area)=>sum+amount(area.signals)*prudentRatio(area.positive,area.signals),0);
  return Math.round(weighted/weight*100);
}

// Evidência com repetições pesa menos de 1 por resposta: mostra-se a parte inteira.
export function wholeEvidence(answers){
  return Math.floor(amount(answers)+EPSILON);
}

export const COLLECTING_OVERALL_COPY=`A recolher dados: o índice aparece quando uma área tiver ${MIN_AREA_EVIDENCE} respostas.`;

// Linha por baixo do índice quando já há valor.
export const PARTIAL_OVERALL_COPY="Índice parcial · fica mais exato com mais respostas";

// Explicação para «Como interpretar o teu progresso».
export const PRUDENT_ESTIMATE_COPY="Com poucas respostas, a app não mostra 100 nem 0: parte de um valor prudente, perto do meio. Cada resposta nova aproxima o valor do teu nível real.";
