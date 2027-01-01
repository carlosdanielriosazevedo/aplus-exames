import {describe,expect,it} from "vitest";
import {readFileSync} from "node:fs";
import {PHYSICS_CHEMISTRY_A_ITEMS} from "../../app/data/physicsChemistryFoundation.js";
import {PHYSICS_CHEMISTRY_A_EXAM2_CONSTRUCTED} from "../../app/data/physicsChemistryExamModel2.js";
import {PHYSICS_CHEMISTRY_PROBLEM_MODELS as MODELS} from "../../app/data/physicsChemistryProblemModels.js";
import {environmentOf,evaluateFormula,needsOf,readProcess,symbolOf} from "../../app/lib/physicsProcess.js";
import {compareUnit,withoutUnits} from "../../app/lib/physicsUnits.js";
import {readResult,roundsTo} from "../../app/lib/physicsWriting.js";
import {NOT_THE_PROCESS} from "../fixtures/physicsSolutions.mjs";

const ITEMS=[...PHYSICS_CHEMISTRY_A_ITEMS,...PHYSICS_CHEMISTRY_A_EXAM2_CONSTRUCTED].filter(item=>item.responseType==="stepwise");
const itemById=id=>ITEMS.find(item=>item.id===id);
const rightResult=step=>step.type==="numeric"?{value:step.value,place:Math.abs(step.value)*1e-3}:null;
const read=(id,stepId,work,options={})=>readProcess(work,{model:MODELS[id],stepId,typed:rightResult(itemById(id).steps.find(step=>step.id===stepId)),...options});

describe("FQ A · os modelos dos problemas dizem o mesmo que os itens",()=>{
  it("todos os problemas por etapas têm modelo, e só eles",()=>{
    expect(Object.keys(MODELS).sort()).toEqual(ITEMS.map(item=>item.id).sort());
  });
  for(const item of ITEMS)it(item.id,()=>{
    const model=MODELS[item.id],env=environmentOf(model);
    expect(Object.keys(model.steps)).toEqual(item.steps.map(step=>step.id));
    for(const step of item.steps){
      const spec=model.steps[step.id];
      // Cada maneira de calcular a etapa dá a resposta do item.
      for(const formula of spec.formulas)if(step.type==="numeric")expect(Math.abs(evaluateFormula(formula,env)/step.value-1),`${step.id}: ${formula}`).toBeLessThan(0.001);
      // Só se depende de etapas anteriores.
      for(const id of needsOf(model,step.id))expect(item.steps.findIndex(row=>row.id===id)).toBeLessThan(item.steps.findIndex(row=>row.id===step.id));
      expect(model.names[symbolOf(model,step.id)]?.length,step.id).toBeGreaterThan(0);
      // O valor certo tem significado físico.
      const [min,max]=spec.range||[null,null];
      if(step.type==="numeric")expect((min===null||step.value>=min)&&(max===null||step.value<=max),step.id).toBe(true);
    }
    // Cada dado do modelo está no enunciado (mesmo que noutra unidade: 250,0 mL, 8,0 min).
    const figures=[...item.prompt.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/gu,run=>`^${[...run].map(char=>"⁰¹²³⁴⁵⁶⁷⁸⁹".indexOf(char)).map(digit=>digit<0?"-":digit).join("")}`).matchAll(/(\d+(?:,\d+)?)(?:×10\^(-?\d+))?/g)].map(([,mantissa,exponent])=>Number(mantissa.replace(",","."))*10**Number(exponent||0));
    for(const [name,value] of Object.entries(model.given))expect(figures.some(figure=>[1,1e3,1/60].some(factor=>Math.abs(figure/(value*factor)-1)<1e-9)),`${name}=${value}`).toBe(true);
  });
  it("pede-se um resultado em cada problema, e a unidade fixa é a do enunciado",()=>{
    for(const item of ITEMS){
      const steps=Object.values(MODELS[item.id].steps);
      expect(steps.some(step=>step.requested),item.id).toBe(true);
      expect(steps.at(-1).requested,item.id).toBe(true);
    }
    expect(Object.entries(MODELS).flatMap(([id,model])=>Object.entries(model.steps).filter(([,step])=>step.fixedUnit).map(([step])=>`${id}/${step}`))).toEqual(["FQA-W3-C-ENE-01/joule","FQA-W3-C-ENE-01/kwh","FQA-W3-C-EQ-01/yield","FQA-FE2-C-ENE-01/eta"]);
  });
});

describe("FQ A · reconhece o processo por cálculo",()=>{
  // As listas de frases aceites até 2026-12-31: o leitor tem de as reconhecer todas.
  const accepted=JSON.parse(readFileSync(new URL("../fixtures/fqaAcceptedRelations.json",import.meta.url),"utf8"));
  for(const [id,steps] of Object.entries(accepted))it(`${id}: todas as relações que a app já aceitava`,()=>{
    for(const [stepId,works] of Object.entries(steps))for(const work of works){
      const reading=read(id,stepId,work);
      expect(!!(reading.row||reading.relation||reading.partial),`${stepId}: ${work}`).toBe(true);
    }
  });
  for(const [id,steps] of Object.entries(NOT_THE_PROCESS))it(`${id}: recusa o que não é o processo da etapa`,()=>{
    for(const [stepId,works] of Object.entries(steps))for(const work of works){
      const reading=read(id,stepId,work);
      expect(reading.row,`${stepId}: ${work}`).toBe(null);
      expect(reading.relation,`${stepId}: ${work}`).toBe(null);
    }
  });

  it("uma relação só é certa se for verdadeira em geral, não por coincidência dos números",()=>{
    // m=2,0 kg e W=36 J: «√W» também dá 6, mas não é a velocidade.
    expect(read("FQA-C-ENE-01","v","v=√W").relation).toBe(null);
    expect(read("FQA-C-ENE-01","v","v=√(Ec/2m)")).toMatchObject({row:null,relation:null});
    expect(read("FQA-C-ENE-01","v","v=√(2Ec/m)").relation).toBeTruthy();
  });
  it("percebe qual das grandezas com o mesmo nome se quer dizer",()=>{
    for(const work of ["c.V=c.V","ci×Vi=cf×Vf","c1V1=c2V2","V=cf×Vf/ci"])expect(read("FQA-C-MAT-01","V",work).relation?.implied,work).toEqual(["n"]);
    expect(read("FQA-W3-C-MEC-01","fr","F=F-Fa").relation).toBeTruthy();
  });
  it("sabe que dado foi mal copiado e que etapas já estão feitas na conta",()=>{
    expect(read("FQA-C-ELEM-01","n","4,5/27",{typed:null}).row.slips).toEqual([{kind:"miscopied",typed:"4,5",meant:5.4}]);
    expect(read("FQA-C-ELEM-01","N","0,2×6×10²³").row.slips[0]).toMatchObject({kind:"rounded",meant:6.02e23});
    expect(read("FQA-C-ELEM-01","N","5,4/27×6,02×10²³").row).toMatchObject({implied:["n"],slips:[]});
    // Arredondar um resultado intermédio não é um erro.
    expect(read("FQA-FE2-C-MEC-01","v","9,8×2").row.slips).toEqual([]);
  });
  it("resolve equações com a grandeza pedida, mesmo com um número trocado",()=>{
    expect(read("FQA-C-ENE-01","v","36=1/2×2×v²").row.expected).toBeCloseTo(6,9);
    expect(read("FQA-FE2-C-MEC-01","t","0=20-4,9t²").row.expected).toBeCloseTo(2.0203,4);
    expect(read("FQA-W3-C-MEC-01","a","12=5a",{typed:null}).row).toMatchObject({expected:2.4,slips:[{typed:"5",meant:4}]});
  });
  it("lê a regra de três e a conversão de unidades",()=>{
    expect(read("FQA-C-ELEM-01","n","27,0 g — 1 mol ; 5,40 g — x").row.expected).toBeCloseTo(0.2,9);
    expect(read("FQA-W3-C-ENE-01","kwh","1 kWh = 3,6×10⁶ J").partial).toBeTruthy();
  });
  it("encontra a conta cujo valor escrito não é o dela",()=>{
    expect(read("FQA-C-ELEM-01","n","5,4/27=0,3").slip).toMatchObject({shown:"5,4/27",value:expect.closeTo(0.2,9)});
    for(const work of ["5,4/27=0,2","5,4/27=0,20","0,08×250=0,02"])expect(read("FQA-C-ELEM-01","n",work).slip,work).toBe(null);
  });
  it("o que não se lê não é um erro",()=>{
    for(const work of ["faço a conservação do soluto por proporção","???","n ∝ m","vê na folha"]){
      const reading=read("FQA-C-MAT-01","V",work);
      expect(reading.wrong,work).toEqual([]);
      expect(reading.row||reading.relation,work).toBeFalsy();
    }
  });
});

describe("FQ A · números e unidades como se escrevem no telemóvel",()=>{
  it("lê a notação científica em todas as formas",()=>{
    for(const text of ["1,204×10^23","1,204×10²³","1,204x10^23","1,204 x 10^23","1.204E23","1,204·10^23","1,204 × 10^(23)","1,204x10 23","N = 1,204×10²³ átomos"])expect(readResult(text).value/1.204e23,text).toBeCloseTo(1,9);
    expect(readResult("2,04x10-3").value).toBeCloseTo(0.00204,12);
    expect(readResult("576 000 J")).toMatchObject({value:576000,unit:"J"});
    expect(readResult("v = 6,0 m/s")).toMatchObject({value:6,unit:"m/s"});
    expect(readResult("1/5").value).toBeCloseTo(0.2,12);
    for(const text of ["","abc","?"])expect(readResult(text),text).toBe(null);
  });
  it("aceita o valor bem arredondado ou cortado, a qualquer número de algarismos",()=>{
    const agrees=(text,value)=>roundsTo(readResult(text),value);
    for(const [text,value] of [["5,8×10⁵",576000],["0,2",0.16],["0,1",0.16],["340",342],["1×10²³",1.204e23],["19,8",19.799],["77,5",77.5]])expect(agrees(text,value),text).toBe(true);
    for(const [text,value] of [["1,3×10²³",1.204e23],["0,3",0.16],["342",340],["77,6",77.5],["19,9",19.799]])expect(agrees(text,value),text).toBe(false);
  });
  it("compara unidades pelas dimensões",()=>{
    for(const [typed,asked] of [["m/s","m s⁻¹"],["m.s-1","m s⁻¹"],["ms-1","m s⁻¹"],["N/kg","m s⁻²"],["mol/L","mol dm⁻³"],["mol dm-3","mol dm⁻³"],["kg m s-2","N"],["Kwh","kWh"],["kW h","kWh"],["átomos de H","átomos"]])expect(compareUnit(typed,asked),typed).toMatchObject({status:"ok",factor:expect.closeTo(1,9)});
    expect(compareUnit("mL","dm³").factor).toBeCloseTo(0.001,12);
    expect(compareUnit("km/h","m s⁻¹").factor).toBeCloseTo(1/3.6,9);
    for(const [typed,asked] of [["mol","g"],["kg","átomos"],["m","m s⁻¹"],["abc","N"]])expect(compareUnit(typed,asked).status,typed).toBe("wrong");
    expect(compareUnit("","mol").status).toBe("missing");
  });
  it("tira as unidades das contas",()=>{
    expect(withoutUnits("5,40 g / 27,0 g mol⁻¹").replace(/\s/g,"")).toBe("5,40/27,0");
    expect(withoutUnits("36=1/2×2v²")).toBe("36=1/2×2v²");
  });
});
