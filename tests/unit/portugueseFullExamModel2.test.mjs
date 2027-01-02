import {describe,expect,it} from "vitest";
import {readFileSync} from "node:fs";
import {
  PORTUGUESE_FULL_PRACTICE_EXAM,
  PORTUGUESE_FULL_PRACTICE_EXAM_2,
  PORTUGUESE_PASSAGE_PROTOTYPE_EXAMS,
  classifyPortugueseFullExamResults as classifyWithDefault,
  portuguesePassagePrototypeExam
} from "../../app/data/portuguesePassagePrototype.js";
import {classifyPortugueseFullExamResults} from "../../app/lib/portugueseFullExamClassification.js";
import {portugueseItemById} from "../../app/data/portugueseContent.js";
import {portugueseWritingGenre} from "../../app/lib/portugueseExamGrid.js";
import {PORTUGUESE_FULL_EXAM_MODELS,isPortugueseFullExamId,portugueseFullExamModel} from "../../app/lib/portugueseFullExams.js";
import {describePendingAssessment} from "../../app/lib/pendingAssessment.js";
import {isPortugueseOpenResponse} from "../../app/lib/portugueseEngine.js";

// Exame Completo de Português · Modelo 2 (2026-12-05): mesma estrutura do Modelo 1
// (prova 639 de 2026), conteúdo original e sem itens repetidos.
const exam=PORTUGUESE_FULL_PRACTICE_EXAM_2;
const source=JSON.parse(readFileSync("content/vnext/portuguese/portuguese-639-full-exam-2.json","utf8"));
const sourceItems=source.passages.flatMap(passage=>passage.items);

describe("Português · Exame Completo · Modelo 2",()=>{
  it("tem a estrutura da prova 639 de 2026",()=>{
    expect(portuguesePassagePrototypeExam("full-2")).toBe(exam);
    expect(exam).toMatchObject({
      id:"full-2",kind:"practice-exam",title:"Simulado completo · Modelo 2",
      durationMinutes:120,toleranceMinutes:30,itemCount:15,maxPoints:200,availablePoints:226
    });
    expect(exam.scoringPolicy).toEqual(PORTUGUESE_FULL_PRACTICE_EXAM.scoringPolicy);
    expect(exam.responseTypes).toEqual({"restricted-response":5,"multiple-choice":7,"gap-selection":1,"statement-selection":1,"extended-writing":1});
    expect(exam.description).toContain("10 obrigatórios");
    expect(exam.description).toContain("3 melhores de 5 opcionais");
    expect(exam.description).toContain("Não é uma prova oficial do IAVE");
    expect(new Set(exam.items.map(item=>item.domain))).toEqual(new Set(["leitura","educacao-literaria","gramatica","escrita"]));
    expect(exam.items.filter(item=>item.classificationMode==="mandatory")).toHaveLength(10);
    const optional=exam.items.filter(item=>item.classificationMode==="best-of-five");
    expect(optional).toHaveLength(5);
    expect(optional.every(item=>item.gradingMode==="deterministic"&&item.maxPoints===13)).toBe(true);
  });

  it("é original, de 12.º ano e protótipo, sem repetir o Modelo 1 nem os Mini-exames",()=>{
    expect(source.status).toBe("prototype-not-live");
    expect(source.sourcePolicy).toBe("original-only");
    expect(source.passages.every(passage=>passage.sourceOrigin==="original")).toBe(true);
    expect(exam.items.every(item=>item.year==="12.º"&&item.sourceOrigin==="original"&&item.reviewStatus==="prototype")).toBe(true);
    expect(new Set(exam.items.map(item=>item.id)).size).toBe(15);
    const others=Object.entries(PORTUGUESE_PASSAGE_PROTOTYPE_EXAMS).filter(([id])=>id!=="full-2").flatMap(([,other])=>other.items);
    const otherIds=new Set(others.map(item=>item.id));
    const otherTexts=new Set(others.map(item=>item.passageText).filter(Boolean));
    expect(exam.items.filter(item=>otherIds.has(item.id))).toEqual([]);
    expect(exam.items.filter(item=>otherTexts.has(item.passageText))).toEqual([]);
  });

  it("o Grupo I tem um poema, uma cena dramática e a mobilização de uma obra estudada",()=>{
    const [poem,scene,partC]=source.passages;
    expect(poem.text.split("\n").length).toBeGreaterThanOrEqual(16);
    expect(scene.text).toMatch(/\(Sala modesta\./u);
    expect(scene.text).toMatch(/TOMÁS \(/u);
    expect(partC.items[0].prompt).toMatch(/obra estudada/u);
    expect(partC.items[0].wordLimit).toEqual({min:120,max:180});
  });

  it("escolha múltipla: chave válida, posições equilibradas e sem pista de comprimento",()=>{
    const choice=sourceItems.filter(item=>item.responseType==="multiple-choice");
    expect(choice).toHaveLength(7);
    const positions=[0,0,0,0];
    for(const item of choice){
      expect(item.options).toHaveLength(4);
      expect(new Set(item.options).size).toBe(4);
      expect(Number.isInteger(item.answerIndex)&&item.answerIndex>=0&&item.answerIndex<4).toBe(true);
      expect(item.explanation.length).toBeGreaterThan(40);
      positions[item.answerIndex]++;
    }
    expect(Math.max(...positions)-Math.min(...positions)).toBeLessThanOrEqual(1);
    const correct=item=>item.options[item.answerIndex].length;
    const others=item=>item.options.filter((_,index)=>index!==item.answerIndex).map(option=>option.length);
    expect(choice.filter(item=>correct(item)>Math.max(...others(item))).length/choice.length).toBeLessThanOrEqual(1/3);
    expect(choice.filter(item=>correct(item)>=1.2*Math.max(...others(item)))).toEqual([]);
  });

  it("respostas abertas: grelha com observações, âncoras e variantes aceitáveis",()=>{
    const open=exam.items.filter(isPortugueseOpenResponse);
    expect(open).toHaveLength(6);
    for(const item of open){
      expect(item.gradingMode).toMatch(/provisional/u);
      expect(item.referenceAnswer.length).toBeGreaterThan(180);
      expect(item.rubric.criteria.reduce((sum,criterion)=>sum+criterion.points,0)).toBe(item.maxPoints);
      expect(item.rubric.criteria.every(criterion=>criterion.observations.length>=1)).toBe(true);
      expect(item.scoringGuidance.acceptableVariants.length).toBeGreaterThanOrEqual(3);
      expect(item.scoringGuidance.commonPitfalls.length).toBeGreaterThanOrEqual(3);
    }
    const writing=open.find(item=>item.responseType==="extended-writing");
    expect(writing.maxPoints).toBe(44);
    expect(writing.rubric.criteria.map(criterion=>criterion.points)).toEqual([10,10,10,14]);
    expect(writing.prompt).toContain("200 a 350 palavras");
  });

  it("classifica: 10 obrigatórios e os 3 melhores dos 5 opcionais",()=>{
    const optionalIds=exam.items.filter(item=>item.classificationMode==="best-of-five").map(item=>item.id);
    const scores=Object.fromEntries(optionalIds.map((id,index)=>[id,[13,0,13,0,13][index]]));
    const results=exam.items.map(item=>({itemId:item.id,points:item.classificationMode==="best-of-five"?scores[item.id]:item.responseType==="multiple-choice"?13:null}));
    const classification=classifyPortugueseFullExamResults(exam,results);
    expect(classification.selectedOptionalItemIds).toEqual([optionalIds[0],optionalIds[2],optionalIds[4]]);
    expect(classification.excludedOptionalItemIds).toEqual([optionalIds[1],optionalIds[3]]);
    expect(classification.pendingItemIds).toContain("PT639-FULL2-G3-Q1-2027");
    expect(classification.maxPoints).toBe(200);
    expect(classifyWithDefault(results,exam)).toEqual(classification);
  });

  it("registo de modelos: ids, rótulos e avisos de exame em pausa",()=>{
    expect(PORTUGUESE_FULL_EXAM_MODELS.map(model=>model.id)).toEqual(["full-1","full-2"]);
    for(const model of PORTUGUESE_FULL_EXAM_MODELS){
      expect(PORTUGUESE_PASSAGE_PROTOTYPE_EXAMS[model.id]?.kind).toBe("practice-exam");
      expect(isPortugueseFullExamId(model.id)).toBe(true);
    }
    expect(isPortugueseFullExamId("mini-1")).toBe(false);
    expect(portugueseFullExamModel("full-2").pausedTitle).toBe("Exame Completo de Português · Modelo 2");
    const state={subjectProgress:{},subjectSettings:{portuguese:{miniExamDraft:{examId:"full-2"}}}};
    expect(describePendingAssessment(state)).toMatchObject({subjectId:"portuguese",kind:"full_exam",screen:"exams"});
  });
});

// Segunda revisão por IA (PR #548, 2026-12-05).
describe("Exame Completo de Português · Modelo 2 · segunda revisão",()=>{
  const exam=PORTUGUESE_FULL_PRACTICE_EXAM_2;
  const item=id=>exam.items.find(row=>row.id===id);
  const words=text=>String(text||"").split(/\s+/u).filter(Boolean).length;
  const documentText=readFileSync(new URL("../../content/vnext/portuguese/portuguese-639-full-exam-2.json",import.meta.url),"utf8");

  it("#1 a grelha do G1-Q5 avalia como a fala esclarece a atitude, sem impor a «aparência de desaprovação»",()=>{
    const labels=item("PT639-FULL2-G1-Q5").rubric.criteria.flatMap(criterion=>criterion.observations.map(observation=>observation.label)).join(" ");
    expect(labels).not.toMatch(/desfaz a aparência de desaprovação/u);
    expect(labels).toMatch(/esclarece a atitude anterior de Tomás/u);
  });

  it("#2 #3 só indica obras de leitura obrigatória e identifica o sermão completo",()=>{
    expect(documentText).not.toMatch(/Felizmente Há Luar/u);
    expect(documentText).toMatch(/Sermão de Santo António aos Peixes/u);
    expect(documentText).toMatch(/Frei Luís de Sousa/u);
  });

  it("#4 #8 há exemplos completos de resposta dentro dos limites de palavras",()=>{
    for(const id of ["PT639-FULL2-G1-Q7"]){
      const row=item(id);
      expect(words(row.exampleAnswer),id).toBeGreaterThanOrEqual(row.wordLimit.min);
      expect(words(row.exampleAnswer),id).toBeLessThanOrEqual(row.wordLimit.max);
      // A orientação usada pelo corretor automático continua genérica (não favorece uma obra).
      expect(row.referenceAnswer,id).not.toBe(row.exampleAnswer);
    }
    expect(item("PT639-FULL2-G1-Q7").referenceAnswer).not.toMatch(/Vieira|Sermão/u);
  });

  it("#5 #6 os distratores do Grupo II não têm marcas categóricas que denunciem a chave",()=>{
    for(const id of ["PT639-FULL2-G2-Q2","PT639-FULL2-G2-Q7"]){
      const row=item(id);
      const distractors=row.options.filter((_,index)=>index!==row.answerIndex).join(" ");
      expect(distractors,id).not.toMatch(/\b(sempre|garante|substitui|só|reservada|obrigatória|nunca|qualquer)\b/iu);
      const lengths=row.options.map(option=>option.length);
      expect(lengths[row.answerIndex],id).toBeLessThan(Math.max(...lengths.filter((_,index)=>index!==row.answerIndex))+1);
    }
  });

  it("#7 o texto de opinião que era o G3 está no Treino e pede um exemplo por argumento",()=>{
    const row=portugueseItemById("PT639-FND-338");
    expect(row.prompt).toMatch(/ensinar a formular perguntas do que a ensinar respostas/u);
    expect(portugueseWritingGenre(row).requirements.join(" ")).toMatch(/dois argumentos diferentes, cada um com um exemplo/u);
    expect(row.referenceParts.filter(part=>/com exemplo/u.test(part))).toHaveLength(2);
  });

  it("a revisão do exame mostra o exemplo completo como uma resposta possível entre muitas",()=>{
    const component=readFileSync(new URL("../../app/components/PortuguesePassageMiniExam.js",import.meta.url),"utf8");
    expect(component).toMatch(/row\.exampleAnswer&&/u);
    expect(component).toMatch(/É uma resposta possível entre muitas/u);
  });
});
