import {afterEach} from "vitest";
import {gradeResponse} from "../../app/lib/constructedResponse.js";
import {questionWith} from "./mathQuestions.fixture.mjs";

// Usado pelos testes que corrigem centenas de resoluções inteiras (mathPaperResolutions e mathOneLineResolutions).
export const grade=(id,text)=>gradeResponse(questionWith(id),text);
export const cases=table=>Object.entries(table).flatMap(([id,rows])=>rows.map(row=>Array.isArray(row)?[id,...row]:[id,row]));
export const shown=(id,text,result)=>`${id} «${text.replace(/\n/g," ⏎ ")}» ${result.points}/${result.maxPoints} ${result.stepResults.filter(row=>row.points<row.maxPoints).map(row=>`${row.stepId}:${row.points}`).join(" ")}`;

// O Vitest desiste de um ficheiro que não lhe responde durante 60 segundos («Timeout calling onTaskUpdate»), mesmo
// com todos os testes a passar. Estes testes são contas seguidas: sem esta pausa, num computador lento não respondem.
export const pauseBetweenTests=()=>afterEach(()=>new Promise(resolve=>{setImmediate(resolve)}));
