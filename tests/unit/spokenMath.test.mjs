import {describe,expect,it} from "vitest";
import {spoken} from "../../app/lib/spokenMath.js";
import {grade} from "./mathGradingHelpers.mjs";

// Uma resolução contada por palavras passa a contas escritas, e mais nada: o que está errado continua errado.
describe("contas ditas por palavras",()=>{
  it.each([
    ["Somei os valores: 16. Como são quatro valores, dividi 16 por 4 e deu uma média de 4.","soma = 16. Como são 4 valores, 16/4=4\nmédia = 4."],
    ["o quadrado de 1,41 é 1,9881","1,41²=1,9881"],["1,07 elevado a 5","1,07^5"],["três quintos","3/5"],["metade de 48","48/2"],
    ["2/4, que simplificado dá 1/2","2/4=1/2"],["4+k tem de ser 5","4+k = 5"],["multiplico 24 por 2 e fico com 48","24×2=48"],["o produto de 5 por 8 dá 40","5×8=40"],
    ["a soma dos 5 valores é 40, tirando os 32 que já lá estão falta 8","soma dos 5 = 40, tirando os 32 que já lá estão\no valor que falta é 8"],
    ["área=3, vezes 6 = 18","área=3\n3×6 = 18"]
  ])("«%s»",(text,written)=>{expect(spoken(text)).toBe(written)});
  it("não corrige a conta: «dividi 16 por 4 e deu 5» continua a ser um engano",()=>{
    expect(spoken("dividi 16 por 4 e deu 5")).toBe("16/4=5");
    expect(grade("CRV2-10EST-STEPS-1","somei os valores e deu 16. como são quatro valores, dividi 16 por 4 e deu uma média de 5").points).toBeLessThan(35);
  });
  it("não mexe no que o aluno nega, nem no que só supõe",()=>{for(const text of ["não dá 4","se fosse 4, dava","u·v=2, diferente de zero","x passa de 1 para 5"])expect(spoken(text)).toBe(null)});
});
