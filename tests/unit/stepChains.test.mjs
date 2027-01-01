import {describe,expect,it} from "vitest";
import {CONSTRUCTED_RESPONSE_BANK,gradeResponse} from "../../app/lib/constructedResponse.js";
import {MATH_FULL_EXAM_BLUEPRINTS} from "../../app/data/mathFullExams.js";
import {MATH_STEP_CHAINS} from "../../app/data/mathStepChains.js";
import {answerValue,expectedValue,rebuiltStep} from "../../app/lib/stepChains.js";

const found=[];
(function walk(node){if(!node||typeof node!=="object")return;if(Array.isArray(node.response?.steps)&&node.id)found.push(node);else Object.values(node).forEach(walk)})(MATH_FULL_EXAM_BLUEPRINTS);
const questions=[...new Map([...CONSTRUCTED_RESPONSE_BANK,...found].filter(question=>question.response?.steps).map(question=>[question.id,question])).values()];
const step=(question,id)=>question.response.steps.find(row=>row.id===id);
const only=(question,id,text)=>gradeResponse(question,{steps:{[id]:text}}).stepResults.find(row=>row.stepId===id);
// O nome da grandeza é opcional quando o segundo membro, sozinho, já é aceite.
const nameOptional=(question,spec)=>{const last=String(spec.expected).split("⇔").at(-1);return spec.type==="expression"&&last.includes("=")&&!last.includes("∨")&&only(question,spec.id,last.split("=").slice(1).join("=")).correct};

describe("dependências entre etapas",()=>{
  it("cobrem todas as perguntas por etapas e só falam de etapas que existem",()=>{
    expect(Object.keys(MATH_STEP_CHAINS).sort()).toEqual(questions.map(question=>question.id).sort());
    for(const question of questions){
      const ids=question.response.steps.map(row=>row.id);
      for(const [id,entry] of Object.entries(MATH_STEP_CHAINS[question.id])){
        expect(ids,question.id).toContain(id);
        for(const from of entry.from||[])expect(ids.indexOf(from),`${question.id}/${id} ← ${from}`).toBeLessThan(ids.indexOf(id));
        for(const from of entry.from||[])expect(ids.indexOf(from),`${question.id}/${id} ← ${from}`).toBeGreaterThanOrEqual(0);
      }
    }
  });

  // Prova dos dados: refeita com os valores certos, cada etapa dá a resposta certa do item.
  for(const question of questions)for(const [id,entry] of Object.entries(MATH_STEP_CHAINS[question.id])){
    const spec=step(question,id);
    if(entry.from&&!entry.say)it(`${question.id}/${id}: com os valores certos dá a resposta do item`,()=>{
      const answers=Object.fromEntries(entry.from.map(from=>{const upstream=step(question,from),value=expectedValue(upstream,nameOptional(question,upstream));return [from,{value,expected:value,changed:true}]}));
      for(const {value} of Object.values(answers))expect(value).not.toBeNull();
      const rebuilt=rebuiltStep(question,spec,answers);
      expect(rebuilt,"não se soube refazer").not.toBeNull();
      const result=only(question,id,rebuilt.spec.expected);
      expect(`${rebuilt.spec.expected} → ${result.points}/${result.maxPoints} ${result.reason||""}`).toBe(`${rebuilt.spec.expected} → ${spec.points}/${spec.points} `);
      expect(rebuilt.difficultyReduced,"os valores certos não facilitam nada").toBe(false);
    });
    if(entry.data)it(`${question.id}/${id}: a conta com os dados do enunciado dá a resposta do item`,()=>{
      for(const form of entry.data){
        if(spec.type==="expression")expect(only(question,id,form).correct,form).toBe(true);
        else expect(answerValue({type:"numeric"},form),form).toBeCloseTo(expectedValue(spec),6);
      }
    });
  }
});
