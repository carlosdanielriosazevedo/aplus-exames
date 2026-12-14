import {describe,expect,it} from "vitest";
import {readFileSync} from "node:fs";
import {MIN_AREA_EVIDENCE,PRUDENT_PRIOR_POSITIVE,PRUDENT_PRIOR_SIGNALS,areaEvidencePercent,collectingEvidenceLabel,evidenceCollected,hasEnoughEvidence,overallEvidencePercent,wholeEvidence} from "../../app/lib/progressEvidence.js";
import {beginSubjectSession,evidenceWeight,rebuildDomainEvidence,recordSubjectSession,subjectDomainEvidence,subjectProgressFor,migrateSubjectProgress} from "../../app/lib/subjectProgress.js";
import {safeCloudMerge} from "../../app/lib/cloudStateMerge.js";
import {validateCloudSnapshot} from "../../app/lib/cloudSnapshotValidation.js";

// Decisão do product owner (2026-12-12, D2): em Português e FQ A, «A recolher dados»
// até haver pelo menos 5 respostas por área. Uma resposta certa nunca prova domínio.
describe("regra dos 5 respostas por área",()=>{
  it("o limiar aprovado é 5",()=>{
    expect(MIN_AREA_EVIDENCE).toBe(5);
  });

  it("2 respostas certas já não dão 100: a área fica a recolher dados",()=>{
    expect(areaEvidencePercent({positive:2,signals:2})).toBeNull();
    expect(areaEvidencePercent({positive:4,signals:4})).toBeNull();
    // Estimativa prudente (Opção A, 2026-12-13): (certas+2)/(respostas+4).
    expect(areaEvidencePercent({positive:5,signals:5})).toBe(78);
    expect(areaEvidencePercent({positive:3,signals:5})).toBe(56);
  });

  it("repetir a mesma pergunta não chega ao limiar (pesos 1, 1/2, 1/4…)",()=>{
    const fiveRepeats=[0,1,2,3,4].reduce((sum,n)=>sum+evidenceWeight(n),0);
    expect(fiveRepeats).toBeLessThan(2);
    expect(hasEnoughEvidence(fiveRepeats)).toBe(false);
    expect(hasEnoughEvidence(4.5)).toBe(false);
    expect(hasEnoughEvidence(5)).toBe(true);
  });

  it("o limiar conta respostas; a pontuação pode ser fracionária (problemas por etapas)",()=>{
    // 4 respostas com 3,5 pontos: ainda a recolher dados.
    expect(areaEvidencePercent({positive:3.5,signals:4,answers:4})).toBeNull();
    expect(areaEvidencePercent({positive:3.5,signals:5,answers:5})).toBe(61);
  });

  it("o índice global só usa as áreas que já passaram o limiar",()=>{
    expect(overallEvidencePercent([{positive:2,signals:2},{positive:3,signals:3}])).toBeNull();
    // Leitura: 5/5; Gramática: 0/2 (ainda a recolher dados) não entra.
    expect(overallEvidencePercent([{positive:5,signals:5},{positive:0,signals:2}])).toBe(78);
    expect(overallEvidencePercent([{positive:5,signals:5},{positive:1,signals:5}])).toBe(56);
    expect(overallEvidencePercent([])).toBeNull();
  });
});

// Decisão do product owner (2026-12-13, «Opção A»): estimativa prudente.
describe("estimativa prudente",()=>{
  it("parte de 2 certas em 4 respostas imaginárias",()=>{
    expect(PRUDENT_PRIOR_POSITIVE).toBe(2);
    expect(PRUDENT_PRIOR_SIGNALS).toBe(4);
  });

  it("com poucas respostas nunca mostra 100 nem 0",()=>{
    expect(areaEvidencePercent({positive:5,signals:5})).toBeLessThan(100);
    expect(areaEvidencePercent({positive:0,signals:5})).toBe(22);
    expect(areaEvidencePercent({positive:0,signals:5})).toBeGreaterThan(0);
  });

  it("com mais respostas aproxima-se da proporção real",()=>{
    const all=[5,10,20,50].map(n=>areaEvidencePercent({positive:n,signals:n}));
    expect(all).toEqual([78,86,92,96]);
    expect(areaEvidencePercent({positive:35,signals:50})).toBe(69);
  });

  it("nunca passa de 100, mesmo com dados inconsistentes",()=>{
    expect(areaEvidencePercent({positive:9,signals:5})).toBe(78);
  });

  it("o índice global fica sempre entre a área mais baixa e a mais alta",()=>{
    // Duas áreas com 5/5 mostram 78 cada: o índice também é 78 (juntar tudo daria 86).
    expect(overallEvidencePercent([{positive:5,signals:5},{positive:5,signals:5}])).toBe(78);
    const areas=[{positive:5,signals:5},{positive:2,signals:10},{positive:7,signals:8}];
    const values=areas.map(area=>areaEvidencePercent(area));
    const overall=overallEvidencePercent(areas);
    expect(overall).toBeGreaterThanOrEqual(Math.min(...values));
    expect(overall).toBeLessThanOrEqual(Math.max(...values));
  });

  it("as áreas com mais respostas pesam mais no índice",()=>{
    // 20/20 e 0/5: (20·22/24 + 5·2/9)/25 = 78.
    expect(overallEvidencePercent([{positive:20,signals:20},{positive:0,signals:5}])).toBe(78);
  });
});

describe("regra dos 5 respostas: o que o aluno vê",()=>{

  it("o aluno vê quanto falta, sem frações",()=>{
    expect(evidenceCollected(0)).toBe(0);
    expect(evidenceCollected(2.75)).toBe(2);
    expect(evidenceCollected(9)).toBe(5);
    expect(collectingEvidenceLabel(3.5)).toBe("3 de 5 respostas");
    expect(wholeEvidence(6.5)).toBe(6);
  });
});

const FQ="physics-chemistry-a";
const mc=(id,domain,competencyId="fqa-problems")=>({id,domain,competencyId,responseType:"multiple-choice"});
const ok=correct=>({status:"final",final:true,correct,points:correct?1:0,maxPoints:1});
const DAY=Date.UTC(2026,11,10,12);

function run(state,{kind,sessionId,items,results,at,itemById=null}){
  const started=beginSubjectSession(state,{subjectId:FQ,kind,label:kind,sessionId,items,startedAt:at});
  return recordSubjectSession(started,{subjectId:FQ,kind,label:kind,items,results,sessionId,completedAt:at+1000,itemById});
}

describe("FQ A: evidência por domínio",()=>{
  const bank=new Map();
  const byId=id=>bank.get(id)||null;
  const items=(domain,prefix,n)=>Array.from({length:n},(_,i)=>{const item=mc(`${prefix}-${i}`,domain);bank.set(item.id,item);return item});
  const energy=items("f10-energy","E",5);
  const elements=items("q10-elements","Q",3);

  it("a mesma competência em dois domínios não mistura as áreas",()=>{
    let state={subjectProgress:{},subjectProgressModelVersion:4,xp:0};
    state=run(state,{kind:"diagnostic",sessionId:"d",items:energy,results:energy.map(()=>ok(true)),at:DAY,itemById:byId});
    state=run(state,{kind:"mini_exam",sessionId:"m",items:elements,results:elements.map(()=>ok(false)),at:DAY+86400000,itemById:byId});
    const progress=subjectProgressFor(state,FQ);
    // A linha de competência fica com o domínio da última pergunta: é por isso que não serve.
    expect(progress.competence["fqa-problems"].domainId).toBe("q10-elements");
    expect(progress.domainEvidence["f10-energy"]).toMatchObject({deterministicAttempts:5,correct:5});
    expect(progress.domainEvidence["q10-elements"]).toMatchObject({deterministicAttempts:3,correct:0});
  });

  it("o Treino Livre e a segunda Missão de FQ A do dia não contam",()=>{
    let state={subjectProgress:{},subjectProgressModelVersion:4,xp:0};
    state=run(state,{kind:"training",sessionId:"t",items:energy,results:energy.map(()=>ok(true)),at:DAY,itemById:byId});
    expect(subjectProgressFor(state,FQ).domainEvidence).toEqual({});
    state=run(state,{kind:"mission",sessionId:"m1",items:elements,results:elements.map(()=>ok(true)),at:DAY+60000,itemById:byId});
    state=run(state,{kind:"mission",sessionId:"m2",items:energy,results:energy.map(()=>ok(true)),at:DAY+120000,itemById:byId});
    const evidence=subjectProgressFor(state,FQ).domainEvidence;
    expect(evidence["q10-elements"].deterministicAttempts).toBe(3);
    expect(evidence["f10-energy"]).toBeUndefined();
    expect(subjectProgressFor(state,FQ).sessions.map(row=>row.academicEvidence)).toEqual([false,true,false]);
  });

  it("progresso anterior à regra é reconstruído das sessões, com as mesmas regras",()=>{
    let recorded={subjectProgress:{},subjectProgressModelVersion:4,xp:0};
    let legacy={subjectProgress:{},subjectProgressModelVersion:4,xp:0};
    const plan=[
      {kind:"diagnostic",sessionId:"d",items:energy,results:energy.map((_,i)=>ok(i<3)),at:DAY},
      {kind:"training",sessionId:"t",items:elements,results:elements.map(()=>ok(true)),at:DAY+60000},
      {kind:"mission",sessionId:"m1",items:[...energy.slice(0,2),...elements],results:[ok(true),ok(true),ok(false),ok(true),ok(true)],at:DAY+86400000},
      {kind:"mission",sessionId:"m2",items:elements,results:elements.map(()=>ok(true)),at:DAY+86400000+60000}
    ];
    for(const step of plan){
      recorded=run(recorded,{...step,itemById:byId});
      legacy=run(legacy,step); // versão antiga: sem itemById não regista evidência por domínio
    }
    expect(subjectProgressFor(legacy,FQ).domainEvidence).toBeUndefined();
    const rebuilt=rebuildDomainEvidence(legacy,FQ,byId);
    expect(rebuilt).toEqual(subjectProgressFor(recorded,FQ).domainEvidence);
    // Repetições: as 2 perguntas de Energia da Missão pesam 1/2.
    expect(rebuilt["f10-energy"]).toMatchObject({deterministicAttempts:6,correct:4});
    expect(subjectDomainEvidence(legacy,FQ,byId)).toEqual(rebuilt);
    // Sessões gravadas antes de academicEvidence existir seguem a regra antiga e dão o mesmo.
    const old=structuredClone(legacy);
    old.subjectProgress[FQ].sessions.forEach(row=>{delete row.academicEvidence});
    expect(rebuildDomainEvidence(old,FQ,byId)).toEqual(rebuilt);
    // A primeira sessão nova semeia a evidência com o histórico e junta a nova.
    const next=run(legacy,{kind:"mini_exam",sessionId:"x",items:elements,results:elements.map(()=>ok(true)),at:DAY+3*86400000,itemById:byId});
    expect(subjectProgressFor(next,FQ).domainEvidence["q10-elements"].deterministicAttempts).toBe(rebuilt["q10-elements"].deterministicAttempts+1.5);
  });

  it("uma Missão por disciplina por dia: a de Matemática A feita antes não exclui a de FQ A",()=>{
    let state={subjectProgress:{},subjectProgressModelVersion:4,xp:0,missionHistory:[{at:DAY-60000}]};
    state=run(state,{kind:"mission",sessionId:"m",items:energy,results:energy.map(()=>ok(true)),at:DAY,itemById:byId});
    expect(subjectProgressFor(state,FQ).domainEvidence["f10-energy"]).toMatchObject({deterministicAttempts:5,correct:5});
    expect(rebuildDomainEvidence(state,FQ,byId)).toEqual(subjectProgressFor(state,FQ).domainEvidence);
  });

  it("uma sessão antiga, da regra de uma Missão por dia em toda a app, continua a não contar",()=>{
    let state={subjectProgress:{},subjectProgressModelVersion:4,xp:0,missionHistory:[{at:DAY-60000}]};
    state=run(state,{kind:"mission",sessionId:"m",items:energy,results:energy.map(()=>ok(true)),at:DAY});
    delete state.subjectProgress[FQ].sessions[0].academicEvidence;
    expect(rebuildDomainEvidence(state,FQ,byId)).toEqual({});
  });

  it("sobrevive à normalização, à junção entre dispositivos e à validação da nuvem",()=>{
    let state={subjectProgress:{},subjectProgressModelVersion:4,xp:0};
    state=run(state,{kind:"diagnostic",sessionId:"d",items:energy,results:energy.map(()=>ok(true)),at:DAY,itemById:byId});
    expect(migrateSubjectProgress(state).subjectProgress[FQ].domainEvidence).toEqual(state.subjectProgress[FQ].domainEvidence);
    const legacyDevice={...state,subjectProgress:{[FQ]:{...state.subjectProgress[FQ],domainEvidence:undefined,lastActivityAt:1}}};
    delete legacyDevice.subjectProgress[FQ].domainEvidence;
    expect(safeCloudMerge(legacyDevice,state).subjectProgress[FQ].domainEvidence["f10-energy"].deterministicAttempts).toBe(5);
    const schema="aplus-student-state-v8";
    // As respostas escritas saem antes do envio; aqui só interessa a forma da evidência.
    expect(validateCloudSnapshot({schema,subjectProgress:state.subjectProgress},{privateFields:false}).ok).toBe(true);
    expect(validateCloudSnapshot({schema,subjectProgress:{[FQ]:{...state.subjectProgress[FQ],domainEvidence:{"f10-energy":{deterministicAttempts:-1}}}}},{privateFields:false}).ok).toBe(false);
  });
});

describe("ecrãs de Progresso de Português e FQ A",()=>{
  const read=path=>readFileSync(new URL(`../../app/components/${path}`,import.meta.url),"utf8");
  for(const file of ["PortugueseSubject.js","PhysicsChemistrySubject.js"]){
    it(`${file}: áreas e índice passam pela regra dos 5`,()=>{
      const source=read(file);
      expect(source).toMatch(/overallEvidencePercent\(/u);
      expect(source).toMatch(/areaEvidencePercent\(/u);
      expect(source).toMatch(/A recolher dados/u);
      expect(source).not.toMatch(/attempts\?Math\.round\(/u);
      expect(source).not.toMatch(/deterministicAttempts\?Math\.round\(/u);
    });
    it(`${file}: explica a estimativa prudente`,()=>{
      const source=read(file);
      expect(source).toMatch(/PARTIAL_OVERALL_COPY/u);
      expect(source).toMatch(/PRUDENT_ESTIMATE_COPY/u);
      expect(source).not.toMatch(/:"Índice parcial"\}/u);
    });
  }
  it("FQ A usa a evidência por domínio, não as linhas de competência",()=>{
    const source=read("PhysicsChemistrySubject.js");
    expect(source).toMatch(/subjectDomainEvidence\(s,SUBJECT_ID,physicsChemistrySessionItemById\)/u);
    expect(source).not.toMatch(/filter\(row=>row\.domainId===domain\.id\)/u);
  });
  it("FQ A: o índice global usa as mesmas áreas que as linhas (decisão de 2026-12-13)",()=>{
    const source=read("PhysicsChemistrySubject.js");
    expect(source).toMatch(/const overall=overallEvidencePercent\(rows\.map\(row=>\(\{positive:row\.correct,signals:row\.attempts\}\)\)\)/u);
    expect(source).not.toMatch(/overallEvidencePercent\(dimensions/u);
  });
  it("FQ A: os cartões de competências não usam a autoavaliação (decisão de 2026-12-13)",()=>{
    const source=read("PhysicsChemistrySubject.js");
    expect(source).toMatch(/const objective=deterministic\+structuredScored;/u);
    expect(source).toMatch(/const positive=correct\+structuredEarned;/u);
    expect(source).toMatch(/:areaEvidencePercent\(\{positive,signals:objective,answers:objective\}\)/u);
    // Os critérios assinalados nas respostas abertas não entram no numerador nem no denominador.
    expect(source).not.toMatch(/structuredEarned\+observed/u);
    expect(source).not.toMatch(/structuredScored\+observed/u);
    expect(source).not.toMatch(/Combina respostas objetivas com evidência que tu próprio assinalaste/u);
    // Desde 2026-12-14 as explicações escritas não têm nota: aparece só a contagem, à parte,
    // e nem a correção por palavras-chave nem a autoavaliação do aluno entram na percentagem.
    expect(source).toMatch(/const written=evidence\.reduce\(\(sum,row\)=>sum\+\(row\.writtenAnswers\|\|0\),0\);/u);
    expect(source).toMatch(/respostas escritas"\} · sem nota<\/b><span>Treino de escrita com autoavaliação, fora da percentagem\./u);
    expect(source).not.toMatch(/Respostas abertas · correção automática provisória/u);
    expect(source).not.toMatch(/critérios encontrados/u);
    expect(source).not.toMatch(/critérios que assinalaste/u);
  });
  it("FQ A: Comunicação científica só mostra contagens (opção c, 2026-12-13)",()=>{
    const source=read("PhysicsChemistrySubject.js");
    expect(source).toMatch(/label:"Comunicação científica",competencies:\["fqa-communication"\],note:"[^"]+",countsOnly:true\}/u);
    expect(source).toMatch(/percent:dimension\.countsOnly\?null:areaEvidencePercent/u);
    expect(source).toMatch(/Sem percentagem: esta competência vê-se sobretudo nas respostas escritas, que a app não corrige/u);
  });
  it("o índice global não aparece quando nenhuma área tem 5 respostas, mesmo com 5 no total",()=>{
    // 5 respostas espalhadas por 5 áreas: cada linha está a recolher dados, logo o índice também.
    const rows=Array.from({length:5},()=>({positive:1,signals:1}));
    expect(overallEvidencePercent(rows)).toBeNull();
  });
  it("a área dos pais só destaca áreas com 5 respostas objetivas",()=>{
    const source=read("SecondaryScreensLegacy.js");
    expect(source).toMatch(/areaEvidencePercent\(\{positive:row\.correct,signals:attempts\}\)/u);
    expect(source).toMatch(/const attempts=Number\(row\.deterministicAttempts\)\|\|0/u);
  });
});
