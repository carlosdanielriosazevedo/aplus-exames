import {describe,expect,it} from "vitest";
import {PORTUGUESE_ITEMS,portugueseItemById} from "../../app/data/portugueseContent.js";
import {PORTUGUESE_PASSAGE_PROTOTYPE_EXAMS} from "../../app/data/portuguesePassagePrototype.js";
import {PORTUGUESE_ANSWER_TOPICS} from "../../app/data/portugueseAnswerTopics.js";
import {PORTUGUESE_EXAM_GRIDS,WRITING_GENRES} from "../../app/data/portugueseExamCriteria.js";
import {
  currentGridAssessment,errorChoices,examLengthRule,gridEntry,gridOutcome,languageOutcome,parameterStatuses,
  portugueseExamChecks,portugueseExamGrid,portugueseExamKind,portugueseWritingGenre
} from "../../app/lib/portugueseExamGrid.js";
import {
  assessPortugueseGridCheck,buildAdaptivePortugueseMission,gradePortugueseStudentResponse,gridAssessmentFromResult,portugueseCriterionLevelResult,restorePortugueseRubricEvidence
} from "../../app/lib/portugueseEngine.js";
import {advanceSubjectSession,beginSubjectSession} from "../../app/lib/subjectProgress.js";
import {studentStateForCloud} from "../../app/lib/cloud.js";
import {validateCloudSnapshot} from "../../app/lib/cloudSnapshotValidation.js";
import {recordPortugueseWritingMemory,writingMemoryInsight} from "../../app/lib/portugueseWritingMemory.js";
import {portugueseWordCount,portugueseWordLimitFeedback} from "../../app/lib/portugueseWordLimit.js";

// Ordem do product owner (2026-12-31): os critérios da app o mais parecidos possível com os do exame.
// Regras e fontes em docs/PORTUGUESE_639_GRADING.md.
const isOpen=item=>["restricted-response","extended-writing"].includes(item.responseType);
const OPEN=[...new Map([...PORTUGUESE_ITEMS,...Object.values(PORTUGUESE_PASSAGE_PROTOTYPE_EXAMS).flatMap(exam=>exam.items)].filter(isOpen).map(item=>[item.id,item])).values()];
const ANSWER=portugueseItemById("PT639-FND-005"),EXPOSITION=portugueseItemById("PT639-FND-010"),OPINION=portugueseItemById("PT639-FND-012");
const assess=(item,choices)=>Object.fromEntries(portugueseExamChecks(item).filter(check=>choices[check.id]!==undefined).map(check=>[check.id,gridEntry(item,check,choices[check.id])]));
const outcome=(item,choices)=>Object.fromEntries(gridOutcome(item,assess(item,choices)).parameters.map(row=>[row.id,row]));
const S={e:{status:"met"},f:{status:"partial"},n:{status:"not-yet"}};

describe("grelha da prova 639",()=>{
  it("cada tipo de resposta tem os parâmetros e as cotações do exame",()=>{
    const shape=item=>portugueseExamGrid(item).parameters.map(row=>[row.id,row.points]);
    expect(shape(ANSWER)).toEqual([["conteudo-discurso",10],["correcao-linguistica",3]]);
    expect(shape(EXPOSITION)).toEqual([["conteudo",8],["estruturacao",3],["correcao-linguistica",2]]);
    expect(shape(OPINION)).toEqual([["genero-formato",10],["tema-pertinencia",10],["organizacao-coesao",10],["correcao-linguistica",14]]);
    for(const grid of Object.values(PORTUGUESE_EXAM_GRIDS))expect(grid.parameters.reduce((sum,row)=>sum+row.points,0)).toBe(grid.maxPoints);
    for(const item of OPEN)expect(portugueseExamGrid(item).maxPoints,item.id).toBe(item.maxPoints);
  });

  // Dois tópicos (explicado, com falhas, em falta) e a ligação das ideias: 10, 8, 6, 4, 2 ou 0 pontos.
  it.each([
    ["e","e",10,8],["e","f",8,6],["f","e",8,6],["f","f",6,4],["e","n",6,4],["n","e",6,4],["f","n",2,2],["n","n",0,0]
  ])("conteúdo e estruturação do discurso: %s + %s",(first,second,linked,loose)=>{
    const points=ligacao=>outcome(ANSWER,{"topico-1":S[first],"topico-2":S[second],ligacao})["conteudo-discurso"].points;
    expect(points(S.e)).toBe(linked);
    expect(points(S.n)).toBe(loose);
  });
  it.each([["e","e",8,4],["e","f",6,3],["f","f",4,2],["e","n",4,2],["n","f",2,1],["n","n",0,0]])("conteúdo da exposição: %s + %s",(first,second,points,level)=>{
    expect(outcome(EXPOSITION,{"topico-1":S[first],"topico-2":S[second]}).conteudo).toMatchObject({points,level,levels:4});
  });

  // [erros A, erros B, pontos], nas três cotações.
  it.each([
    [3,[[0,0,3],[1,0,3],[2,0,2],[3,0,1],[4,0,0],[0,1,2],[1,1,1],[2,1,0],[0,2,0]]],
    [2,[[0,0,2],[1,0,2],[2,0,1],[3,0,1],[4,0,0],[0,1,1],[1,1,0],[2,1,0]]],
    [14,[[2,0,14],[3,0,11],[8,0,8],[9,0,5],[14,0,2],[15,0,0],[0,1,14],[1,1,11],[6,1,8],[1,2,11],[2,2,8],[2,3,8],[5,3,5],[0,4,8],[1,4,5],[1,5,5],[4,5,2],[5,5,0],[0,6,2],[1,6,0],[2,6,0],[0,7,2],[0,8,0]]]
  ])("correção linguística de %s pontos",(max,cases)=>{
    for(const [a,b,points] of cases)expect(languageOutcome(max,{a,b}).points,`${a} A, ${b} B`).toBe(points);
  });
  it("para cada número de erros do tipo B, quantos do tipo A ainda deixam pontos",()=>{
    const most=(max,b)=>Array.from({length:20},(_,a)=>a).filter(a=>languageOutcome(max,{a,b}).points>0).at(-1)??null;
    expect([0,1,2].map(b=>most(3,b))).toEqual([3,1,null]);
    expect([0,1,2].map(b=>most(2,b))).toEqual([3,0,null]);
    expect([0,1,2,3,4,5,6,7,8].map(b=>most(14,b))).toEqual([14,12,10,8,6,4,0,0,null]);
  });
  it("as escolhas de erros vão até ao primeiro número que já vale zero",()=>{
    expect(errorChoices(3,"a")).toEqual([0,1,2,3,4]);
    expect(errorChoices(3,"b")).toEqual([0,1,2]);
    expect(errorChoices(14,"a").at(-1)).toBe(15);
    expect(errorChoices(14,"b").at(-1)).toBe(8);
  });

  it("no texto longo, cada parâmetro tem quatro níveis e o nível acima diz o que falta",()=>{
    const rows=outcome(OPINION,{"genero-formato":{level:3},"tema-pertinencia":{level:4},"organizacao-coesao":{level:1},"correcao-linguistica":{a:5,b:1}});
    expect(rows["genero-formato"]).toMatchObject({points:8,level:3,levels:4,status:"partial"});
    expect(rows["genero-formato"].next[0]).toMatch(/^Para o nível 4: defende um ponto de vista claro/u);
    expect(rows["tema-pertinencia"]).toMatchObject({points:10,status:"met",next:[]});
    expect(rows["organizacao-coesao"]).toMatchObject({points:3,level:1});
    expect(rows["correcao-linguistica"]).toMatchObject({points:8,weight:7});
  });

  it("sem conteúdo ou fora do género ou do tema, a resposta vale zero",()=>{
    const zero=(item,choices)=>gridOutcome(item,assess(item,choices)).zero;
    expect(zero(ANSWER,{"topico-1":S.n,"topico-2":S.n,ligacao:S.e})).toMatch(/vale zero/u);
    expect(zero(ANSWER,{"topico-1":S.f,"topico-2":S.n,ligacao:S.e})).toBeNull();
    expect(zero(OPINION,{"genero-formato":{level:0}})).toMatch(/vale zero/u);
    expect(zero(OPINION,{"tema-pertinencia":{level:0}})).toMatch(/vale zero/u);
    expect(zero(OPINION,{"organizacao-coesao":{level:0}})).toBeNull();
    // Nos critérios do item 7 não há essa regra escrita.
    expect(zero(EXPOSITION,{"topico-1":S.n,"topico-2":S.n})).toBeNull();
  });

  it("a extensão só desconta no texto longo: 1 ponto por palavra, até 5, e zero abaixo de 80",()=>{
    const {min,max}=OPINION.wordLimit;
    expect(examLengthRule(OPINION,min)).toMatchObject({off:0,deduction:0,zero:false});
    expect(examLengthRule(OPINION,max+3)).toMatchObject({off:3,deduction:3});
    expect(examLengthRule(OPINION,min-40)).toMatchObject({off:40,deduction:5,zero:false});
    expect(examLengthRule(OPINION,79)).toMatchObject({zero:true});
    expect(examLengthRule(ANSWER,500)).toMatchObject({applies:false,deduction:0});
    expect(portugueseWordLimitFeedback(OPINION,"um").exam).toMatch(/desconta 1 ponto, até 5/u);
    expect(portugueseWordLimitFeedback(ANSWER,"um").exam).toMatch(/não tem limite de palavras/u);
    // Hífenes e números contam como uma palavra; um travessão solto não conta.
    expect(portugueseWordCount("Dir-se-ia — em 2026 — que sim.")).toBe(5);
  });
});

describe("tópicos de cada resposta",()=>{
  it("todas as respostas restritas têm dois tópicos diferentes, escritos como o que a resposta faz",()=>{
    const restricted=OPEN.filter(item=>item.responseType==="restricted-response");
    expect(Object.keys(PORTUGUESE_ANSWER_TOPICS).sort()).toEqual(restricted.map(item=>item.id).sort());
    for(const item of restricted){
      expect(item.answerTopics,item.id).toHaveLength(2);
      expect(item.answerTopics[0]).not.toBe(item.answerTopics[1]);
      for(const topic of item.answerTopics)expect(topic,item.id).toMatch(/^(Explica|Relaciona|Interpreta|Identifica|Justifica|Reconhece|Conclui|Propõe|Classifica|Desenvolve|Toma|Considera|Fundamenta|Apresenta)\b.{15,110}\.$/u);
    }
  });
  it("os textos curtos de Escrita usam a grelha da exposição; os outros, a das respostas restritas",()=>{
    for(const item of OPEN.filter(row=>row.responseType==="restricted-response")){
      const short=item.domain==="escrita"&&item.wordLimit.min>=80||/breve exposição/u.test(item.prompt);
      expect(portugueseExamKind(item),item.id).toBe(short?"exposicao":"resposta");
    }
  });
  it("o género do texto longo é o que o enunciado pede",()=>{
    for(const item of OPEN.filter(row=>row.responseType==="extended-writing")){
      const asked=/^Escreve (um texto de opinião|uma apreciação crítica|um texto expositivo)\b.*, com 200 a 350 palavras/u.exec(item.prompt)?.[1];
      const genre=portugueseWritingGenre(item);
      expect(asked,item.id).toBeTruthy();
      expect(`${genre.id==="apreciacao"?"uma":"um"} ${genre.label.toLowerCase()}`,item.id).toBe(asked);
      expect(item.textGenre,item.id).toBe(genre.id);
      expect(portugueseExamGrid(item).parameters[0].none,item.id).toBe(`Não é ${asked}.`);
      expect(item.wordLimit,item.id).toEqual({min:200,max:350});
      expect(!!item.figure,item.id).toBe(genre.id==="apreciacao");
    }
  });
  it("cada género diz ao aluno o que o texto tem de ter e tem propostas para treinar",()=>{
    for(const genre of WRITING_GENRES){
      expect(genre.requirements).toHaveLength(4);
      expect(OPEN.filter(item=>portugueseWritingGenre(item)?.id===genre.id).length,genre.id).toBeGreaterThanOrEqual(4);
    }
    // O exame alterna entre estes dois: os Exames Completos têm um de cada.
    for(const [id,genre] of [["full-1","opiniao"],["full-2","apreciacao"]])expect(PORTUGUESE_PASSAGE_PROTOTYPE_EXAMS[id].items.at(-1).textGenre).toBe(genre);
  });
  it("o texto de referência cumpre o que o nível mais alto pede: extensão, parágrafos e cada parte no seu lugar",()=>{
    const PARTS={
      opiniao:[/^Ponto de vista$/u,/^1\.º argumento, com exemplo$/u,/^2\.º argumento, com exemplo$/u,/^Resposta a uma objeção$/u,/^Conclusão$/u],
      apreciacao:[/^Descrição da imagem$/u,/^Comentário: 1\.º aspeto$/u,/^Comentário: 2\.º aspeto$/u,/^Comentário: 3\.º aspeto$/u,/^Conclusão$/u],
      exposicao:[/^Apresentação do tema$/u,/^1\.º aspeto: /u,/^2\.º aspeto: /u,/^3\.º aspeto: /u,/^Conclusão$/u]
    };
    for(const item of OPEN.filter(row=>row.responseType==="extended-writing")){
      const paragraphs=item.referenceAnswer.split("\n\n"),words=portugueseWordCount(item.referenceAnswer);
      expect(words>=200&&words<=350,`${item.id}: ${words} palavras`).toBe(true);
      expect(item.referenceParts,item.id).toHaveLength(paragraphs.length);
      const expected=PARTS[item.textGenre].filter((_,index)=>paragraphs.length===5||index!==3);
      item.referenceParts.forEach((part,index)=>expect(part,item.id).toMatch(expected[index]));
      expect(item.referenceAnswer,item.id).not.toMatch(/ {2}|\s[,;:.!?]|[^\n]\n[^\n]|"|'/u);
    }
  });
  it("quando o enunciado manda apoiar a resposta no texto, a grelha lembra-o",()=>{
    const asks=OPEN.filter(item=>item.responseType==="restricted-response"&&portugueseExamGrid(item).needsEvidence).map(item=>item.id);
    expect(asks).toContain("PT639-PASSAGE-LEITURA-001-Q3");
    expect(asks).toContain("PT639-FULL2-G1-Q4");
    expect(asks.every(id=>/PASSAGE|FULL/u.test(id))).toBe(true);
    for(const item of OPEN)if(/(Apoia|Fundamenta) a resposta/u.test(item.prompt))expect(asks,item.id).toContain(item.id);
  });
});

describe("a grelha não dá nota",()=>{
  const complete={"topico-1":S.e,"topico-2":S.f,ligacao:S.e,"correcao-linguistica":{a:2,b:0}};
  it("o resultado de uma missão ou de um exame não leva pontos, só as escolhas do aluno",()=>{
    let mission=gradePortugueseStudentResponse(ANSWER,"O relógio é personificado e lembra que o tempo passa.");
    for(const check of portugueseExamChecks(ANSWER))mission=assessPortugueseGridCheck(mission,check,gridEntry(ANSWER,check,complete[check.id]));
    const exam=portugueseCriterionLevelResult(ANSWER,mission.responseText,assess(ANSWER,complete));
    for(const result of [mission,exam])expect(result).toMatchObject({rubricCompleted:true,final:false,correct:null,points:null,provisionalPoints:null,finalScore:null});
    expect(exam.criteria).toEqual(mission.criteria);
    expect(gridAssessmentFromResult(mission)).toEqual(assess(ANSWER,complete));
    expect(mission.criteria[1].observations[0]).toMatchObject({status:"partial",value:{a:2,b:0}});
  });
  it("o nível e os erros escolhidos voltam depois de uma pausa, também noutro aparelho com a mesma conta",()=>{
    const choices={"genero-formato":{level:3},"tema-pertinencia":{level:4},"organizacao-coesao":{level:0},"correcao-linguistica":{a:7,b:2}};
    const result=portugueseCriterionLevelResult(OPINION,"Um texto de opinião sobre as bibliotecas.",assess(OPINION,choices));
    const session=beginSubjectSession({xp:0,streak:0},{subjectId:"portuguese",kind:"training",label:"Treino",items:[OPINION]});
    const paused=advanceSubjectSession(session,"portuguese",{current:0,results:[],currentResult:result});
    const account=JSON.parse(JSON.stringify(studentStateForCloud(paused)));
    expect(validateCloudSnapshot(account)).toMatchObject({ok:true});
    for(const state of [JSON.parse(JSON.stringify(paused)),account]){
      const restored=restorePortugueseRubricEvidence(OPINION,state.subjectProgress.portuguese.lastPosition.currentResult);
      expect(gridAssessmentFromResult(restored)).toEqual(assess(OPINION,choices));
    }
  });
  it("as escolhas de uma grelha antiga não servem: o critério volta a ficar por avaliar",()=>{
    const old={conteudo:{status:"met",source:"student"},fundamentacao:{status:"partial",source:"student"},"correcao-linguistica":{status:"met",source:"student"}};
    expect(currentGridAssessment(ANSWER,old)).toEqual({});
    expect(currentGridAssessment(OPINION,{"genero-formato":{status:"met"},"tema-pertinencia":{status:"met",value:{level:9}},...old})).toEqual({});
    expect(currentGridAssessment(ANSWER,{"topico-1":{status:"met",source:"automatic"}})).toEqual({});
    expect(gridOutcome(ANSWER,old)).toMatchObject({assessed:0,total:4,complete:false});
  });
  it("a memória de escrita guarda os parâmetros do exame, não os tópicos de uma pergunta",()=>{
    const item={...ANSWER,rubric:{criteria:portugueseExamGrid(ANSWER).parameters}};
    let memory=[];
    for(const attemptId of ["a","b"])memory=recordPortugueseWritingMemory(memory,{attemptId,item,assessment:parameterStatuses(ANSWER,assess(ANSWER,complete)),at:1});
    expect(Object.keys(memory[0].assessment)).toEqual(["conteudo-discurso","correcao-linguistica"]);
    expect(writingMemoryInsight(memory,item).rows.map(row=>[row.label,row.tone])).toEqual([["Conteúdo e estruturação do discurso","attention"],["Correção linguística","attention"]]);
  });
  it("o foco de uma missão não mostra os tópicos de uma pergunta que ainda vai aparecer",()=>{
    const progress={competence:{[ANSWER.competencyId]:{rubricReviews:1,rubricNeedsReview:3,rubricEvidenceByObservation:{"topico-1":{status:"partial"},"topico-2":{status:"not-observed"},ligacao:{status:"not-observed"}}}}};
    const mission=buildAdaptivePortugueseMission(PORTUGUESE_ITEMS,{progress});
    expect(mission.targetEvidenceObservations.map(row=>row.label)).toEqual(["Explicar bem cada aspeto pedido","Ligar as ideias e dar-lhes uma ordem"]);
    const topics=new Set(Object.values(PORTUGUESE_ANSWER_TOPICS).flat());
    for(const row of mission.targetEvidenceObservations)expect(topics.has(row.label)).toBe(false);
  });
});
