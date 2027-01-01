import {describe,expect,it} from "vitest";
import {remembered,rememberedFor} from "../../app/lib/remembered.js";

describe("leituras guardadas",()=>{
  it("lê cada texto uma só vez",()=>{
    let reads=0;const double=remembered(text=>{reads++;return `${text}${text}`});
    expect([double("a"),double("a"),double("b")]).toEqual(["aa","aa","bb"]);
    expect(reads).toBe(2);
  });
  it("guarda por etapa: o mesmo texto noutra etapa, ou com outras grandezas, lê-se outra vez",()=>{
    let reads=0;const grade=rememberedFor((spec,text,others)=>{reads++;return `${spec.id}/${text}/${others?.length??"-"}`});
    const first={id:"a"},second={id:"b"},others=[1,2];
    expect([grade(first,"4"),grade(first,"4"),grade(second,"4"),grade(first,"4",others),grade(first,"4",others)]).toEqual(["a/4/-","a/4/-","b/4/-","a/4/2","a/4/2"]);
    expect(reads).toBe(3);
  });
  it("o que não é texto nem objeto passa sempre",()=>{
    let reads=0;const read=rememberedFor((spec,value)=>{reads++;return value});
    expect([read({},null),read({},undefined),read(null,"4")]).toEqual([null,undefined,"4"]);
    expect(reads).toBe(3);
  });
  it("esvazia-se ao chegar ao limite, sem trocar respostas",()=>{
    const read=rememberedFor((spec,value)=>`${spec.id}${value}`,2),spec={id:"s"};
    for(const value of ["1","2","3","1","4","2"])expect(read(spec,value)).toBe(`s${value}`);
  });
});
