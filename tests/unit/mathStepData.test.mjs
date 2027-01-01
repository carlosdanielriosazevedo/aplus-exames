import {describe,expect,it} from "vitest";
import {MATH_ANSWER_FORMS} from "../../app/data/mathAnswerForms.js";
import {MATH_STEP_CHAINS} from "../../app/data/mathStepChains.js";
import {MATH_STEP_VIEWS} from "../../app/data/mathStepViews.js";
import {hasSentenceRule,SENTENCE_STEPS} from "../../app/lib/answerSentences.js";
import {asFunction,derivativeOf,differ} from "../../app/lib/functionFacts.js";
import {compact,sidesOf,splitStatements} from "../../app/lib/mathWriting.js";
import {STEP_QUESTIONS,gradeOnly,questionWith,stepWith} from "./mathQuestions.fixture.mjs";

// Os quatro ficheiros que dizem à correção o que há em cada etapa. Uma pergunta nova tem de entrar em todos.
const keyExists=key=>{const [id,step]=key.split("/");return !!stepWith(id,step)};
describe("dados da correção de Matemática A",()=>{
  it("só falam de etapas que existem",()=>{
    expect(Object.keys(MATH_ANSWER_FORMS).filter(key=>!keyExists(key))).toEqual([]);
    expect(SENTENCE_STEPS.filter(key=>!keyExists(key))).toEqual([]);
    const missing=[];
    for(const [id,views] of Object.entries(MATH_STEP_VIEWS))for(const [step,view] of Object.entries(views)){
      const named=[step,...(view.reads||[]).flatMap(({ids})=>ids),...(view.states||[]),...(view.reveals||[]),...(view.after||[]),...(view.instead?.steps||[]),...Object.entries(view.built||{}).flatMap(([built,parts])=>[built,...parts])];
      missing.push(...named.filter(name=>!stepWith(id,name)).map(name=>`${id}/${name}`));
    }
    expect(missing).toEqual([]);
  });
  // Nestas, cada etapa escreve-se à parte e nenhuma se lê dentro de outra. Uma pergunta nova obriga a decidir.
  const EACH_ON_ITS_OWN=["CRV2-10ELE-DHONDT-STEPS-1","MFE1-12EXPL-LOGEQ","MFE1-12FCONT-ASSINTOTAS","MFE1-12MAT-TRANSFORMACOES","MFE1-11TRIG-EQUACAO","MFE1-12FCD-TANGENTE","MFE2-12INT-PRIMITIVA","MFE2-10GA-CIRCUNFERENCIA","MFE2-11FUN-INEQUACAO"];
  it("todas as outras perguntas por etapas dizem o que se vê nas outras etapas",()=>{
    expect(STEP_QUESTIONS.filter(({id})=>!MATH_STEP_VIEWS[id]).map(({id})=>id).sort()).toEqual([...EACH_ON_ITS_OWN].sort());
  });
  it("todas as etapas de texto têm uma regra para a frase",()=>{
    expect(STEP_QUESTIONS.flatMap(({id,response})=>response.steps.filter(({type})=>type==="text").map(step=>`${id}/${step.id}`)).filter(key=>!hasSentenceRule(key))).toEqual([]);
  });
  // A função que a etapa manda derivar ou primitivar tem mesmo a resposta do item.
  it("as derivadas e as primitivas batem certo com a resposta",()=>{
    const wrong=[];let count=0;
    for(const [id,chain] of Object.entries(MATH_STEP_CHAINS))for(const [step,{derives,integrates}] of Object.entries(chain)){
      if(!derives&&!integrates)continue;
      const answer=sidesOf(splitStatements(stepWith(id,step).expected).at(-1)).at(-1).replace(/\s*\+\s*C$/u,""),letter=compact(derives||integrates).match(/(?<!\p{L})[xtu](?!\p{L})/u)?.[0];
      const [source,wanted]=derives?[derives,answer]:[answer,integrates];
      count++;
      if(!letter||differ(derivativeOf(asFunction(source,letter)),asFunction(wanted,letter),1e-4)!==false)wrong.push(`${id}/${step}: ${derives||integrates} → ${answer}`);
    }
    expect(count).toBeGreaterThan(8);
    expect(wrong).toEqual([]);
  });
  it("cada resposta alternativa vale o que diz",()=>{
    const wrong=[];
    for(const [key,{also=[],almost=[],half=[]}] of Object.entries(MATH_ANSWER_FORMS)){
      const [id,step]=key.split("/"),{points}=stepWith(id,step);
      for(const form of also){const row=gradeOnly(id,step,form);if(row.points!==points||row.globalPenalty)wrong.push(`${key} «${form}» ${row.points}/${points}`)}
      for(const [form] of almost)if(gradeOnly(id,step,form).points!==points-1)wrong.push(`${key} «${form}» quase`);
      for(const [form] of half)if(gradeOnly(id,step,form).points!==Math.floor(points/2))wrong.push(`${key} «${form}» metade`);
    }
    expect(wrong).toEqual([]);
  });
  it("uma resposta-modelo nunca é lida como errada",()=>{
    expect(STEP_QUESTIONS.flatMap(({id,response})=>response.steps.filter(step=>gradeOnly(id,step.id,step.expected).points!==step.points).map(step=>`${id}/${step.id}`))).toEqual([]);
    expect(questionWith("CRV2-10FUN-STEPS-1")).toBeTruthy();
  });
});
