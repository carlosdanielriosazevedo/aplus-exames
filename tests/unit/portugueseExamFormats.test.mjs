import {describe,expect,it} from "vitest";
import {existsSync,readFileSync} from "node:fs";
import {PORTUGUESE_ITEMS} from "../../app/data/portugueseContent.js";
import {PORTUGUESE_PASSAGE_PROTOTYPE_EXAMS,portuguesePassagePrototypeExam} from "../../app/data/portuguesePassagePrototype.js";
import {gradePortugueseStudentResponse,isPortugueseOpenResponse} from "../../app/lib/portugueseEngine.js";
import {gapPieces,isPortugueseSelection,portugueseSelectionAnswered,portugueseSelectionKey,portugueseSelectionText,statementNumber,toggleStatement} from "../../app/lib/portugueseSelection.js";
import {normalizePortugueseMiniExamDraft,portugueseMiniExamDraftSnapshot} from "../../app/lib/portugueseMiniExamDraft.js";
import {portugueseDraftInCurrentOrder} from "../../app/lib/optionOrderDrafts.js";

// Formatos da prova 639 de 2026 que não são escolha múltipla nem resposta aberta (Grupo I, itens 3 e 6), e a
// apreciação crítica do Grupo III. Regras e fontes em docs/PORTUGUESE_639_GRADING.md.
const FULL=["full-1","full-2"].map(id=>PORTUGUESE_PASSAGE_PROTOTYPE_EXAMS[id]);
const SELECTION=FULL.flatMap(exam=>exam.items.filter(isPortugueseSelection));
const GAPS=SELECTION.filter(item=>item.responseType==="gap-selection"),PICKS=SELECTION.filter(item=>item.responseType==="statement-selection");
const grade=(item,value)=>gradePortugueseStudentResponse(item,value);

describe("completar o texto e escolher três afirmações",()=>{
  it("cada Exame Completo tem os dois formatos, nos itens 3 e 6 do Grupo I, e são opcionais",()=>{
    for(const exam of FULL){
      const rows=exam.items.filter(isPortugueseSelection);
      expect(rows.map(item=>[item.responseType,item.groupItemNumber,item.classificationMode,item.maxPoints])).toEqual([["gap-selection",3,"best-of-five",13],["statement-selection",6,"best-of-five",13]]);
      expect(rows.some(isPortugueseOpenResponse)).toBe(false);
    }
  });
  it("completar: dois espaços, três opções cada um, e cada espaço aparece uma vez no texto",()=>{
    for(const item of GAPS){
      expect(item.gaps.map(gap=>gap.id)).toEqual(["a","b"]);
      expect(gapPieces(item).filter(piece=>piece.gap).map(piece=>piece.gap.id)).toEqual(["a","b"]);
      for(const gap of item.gaps){
        expect(new Set(gap.options).size).toBe(3);
        expect([0,1,2]).toContain(gap.answerIndex);
      }
    }
    // A opção certa não está sempre no mesmo sítio.
    expect(new Set(GAPS.flatMap(item=>item.gaps.map(gap=>gap.answerIndex))).size).toBe(3);
  });
  it("afirmações: cinco, três certas, e a explicação diz porquê de cada certa",()=>{
    for(const item of PICKS){
      expect(item.statements).toHaveLength(5);
      expect(new Set(item.statements).size).toBe(5);
      expect(item.answerIndexes).toHaveLength(item.pick);
      expect(item.pick).toBe(3);
      for(const index of [0,1,2,3,4])expect(item.explanation.includes(`(${statementNumber(index)})`),`${item.id} ${statementNumber(index)}`).toBe(item.answerIndexes.includes(index));
    }
    expect(new Set(PICKS.map(item=>item.answerIndexes.join())).size).toBe(PICKS.length);
  });
  it("vale a cotação toda ou zero, como no exame",()=>{
    for(const item of SELECTION)expect(grade(item,portugueseSelectionKey(item))).toMatchObject({status:"final",final:true,correct:true,points:13});
    const [gap]=GAPS,[pick]=PICKS;
    for(const a of [0,1,2])for(const b of [0,1,2])expect(grade(gap,{a,b}).points).toBe(a===gap.gaps[0].answerIndex&&b===gap.gaps[1].answerIndex?13:0);
    expect(grade(pick,[0,1,2])).toMatchObject({status:"final",correct:false,points:0});
    expect(grade(pick,[...pick.answerIndexes].reverse()).correct).toBe(true);
  });
  it("só conta como respondida quando está completa",()=>{
    const [gap]=GAPS,[pick]=PICKS;
    for(const value of [undefined,null,{},{a:1},{a:1,b:null},{a:1,b:7},"texto"]){
      expect(portugueseSelectionAnswered(gap,value)).toBe(false);
      expect(grade(gap,value)).toMatchObject({status:"unanswered",correct:null,points:null});
    }
    for(const value of [undefined,[],[0,2],[0,2,2],[0,2,9]])expect(portugueseSelectionAnswered(pick,value)).toBe(false);
  });
  it("não deixa escolher uma quarta afirmação sem largar outra",()=>{
    const [item]=PICKS;
    let value;
    for(const index of [4,0,2])value=toggleStatement(item,value,index);
    expect(value).toEqual([0,2,4]);
    expect(toggleStatement(item,value,1)).toEqual([0,2,4]);
    expect(toggleStatement(item,value,2)).toEqual([0,4]);
    expect(portugueseSelectionText(item,value)).toBe("I, III, V");
    expect(portugueseSelectionText(GAPS[0],{a:1})).toBe("a) focalização interna");
  });
});

describe("uma prova deixada a meio continua com as perguntas com que começou",()=>{
  const OLD={
    "full-1":["PT639-FULL-G1-Q3","PT639-FULL-G1-Q6"],
    "full-2":["PT639-FULL2-G1-Q3","PT639-FULL2-G1-Q6","PT639-FULL2-G3-Q1"]
  };
  it.each(Object.keys(OLD))("%s",examId=>{
    const current=portuguesePassagePrototypeExam(examId),startedIds=current.items.map(item=>item.id.replace("-2027",""));
    const started=portuguesePassagePrototypeExam(examId,startedIds);
    expect(startedIds.filter(id=>OLD[examId].includes(id))).toEqual(OLD[examId]);
    expect(started.items.map(item=>item.id)).toEqual(startedIds);
    expect(started.items.filter(isPortugueseSelection)).toEqual([]);
    expect(started.responseTypes).toEqual({"restricted-response":5,"multiple-choice":9,"extended-writing":1});
    expect({...started,items:null,blocks:null,responseTypes:null,readingWords:null}).toEqual({...current,items:null,blocks:null,responseTypes:null,readingWords:null});
    // As respostas guardadas continuam todas lá.
    const answers={[startedIds[0]]:"Uma resposta.",[startedIds[2]]:1,[startedIds[14]]:"Um texto de opinião."};
    const draft=portugueseMiniExamDraftSnapshot({examId,itemIds:startedIds,index:3,answers,attemptId:"t",startedAt:1});
    expect(normalizePortugueseMiniExamDraft(draft,{examId,itemIds:started.items.map(item=>item.id)}).answers).toEqual(answers);
    // Uma prova nova, ou começada depois da alteração, usa as perguntas atuais.
    for(const ids of [null,undefined,current.items.map(item=>item.id),["outra"]])expect(portuguesePassagePrototypeExam(examId,ids)).toBe(current);
  });
  it("as respostas dos formatos novos voltam depois de uma pausa",()=>{
    const exam=portuguesePassagePrototypeExam("full-1"),itemIds=exam.items.map(item=>item.id);
    const answers={"PT639-FULL-G1-Q3-2027":{a:1,b:2},"PT639-FULL-G1-Q6-2027":[0,2,4]};
    const saved=JSON.parse(JSON.stringify(portugueseMiniExamDraftSnapshot({examId:"full-1",itemIds,index:2,answers,attemptId:"t",startedAt:1})));
    expect(portugueseDraftInCurrentOrder(normalizePortugueseMiniExamDraft(saved,{examId:"full-1",itemIds}),{},exam.items).answers).toEqual(answers);
  });
});

describe("imagens das apreciações críticas",()=>{
  it("cada imagem existe, é original e tem uma descrição para quem não a vê",()=>{
    const items=[...PORTUGUESE_ITEMS,...FULL.flatMap(exam=>exam.items)].filter(item=>item.figure);
    expect(items.map(item=>item.figure.title).sort()).toEqual(["Conversa","Peso","Rega","Volta completa"]);
    for(const {id,figure,prompt} of items){
      const file=`public${figure.src}`;
      expect(existsSync(file),id).toBe(true);
      const svg=readFileSync(file,"utf8");
      expect(svg).toContain(`<title>${figure.title}</title>`);
      expect(svg,id).not.toMatch(/<script|<foreignObject|href=|<text/u);
      expect(figure.alt.length,id).toBeGreaterThan(200);
      expect(prompt).toContain(`«${figure.title}»`);
    }
  });
});
