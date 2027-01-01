// Exame Completo de Física e Química A · Modelo 2 (conteúdo original APProva+).
// Mesma estrutura do Modelo 1 (120 min + 30 min de tolerância, 200 pontos, 15 itens
// obrigatórios e 8 opcionais em que contam os 4 melhores). Os itens de cálculo novos
// existem só no exame (não entram no Treino); os restantes vêm do banco, já revisto,
// e nenhum repete o Modelo 1 nem os Mini-exames. Nenhum item, figura ou critério
// oficial do IAVE é reproduzido ou adaptado.
import {buildPhysicsChemistryExamBlueprint} from "./physicsChemistryExamBlueprint.js";

const exam=item=>({...item,sourceOrigin:"original",reviewStatus:"prototype",contexts:["full_exam"],competencyId:"fqa-problems",responseType:"stepwise",gradingMode:"structured-provisional"});

// Segunda revisão por IA (2026-12-05, PR #548): «quantidade de matéria», contagens
// sem unidade obrigatória, dados com 3 algarismos significativos, rendimento pedido
// em percentagem e limitado a 0–100 %, relações de energia sem ambiguidade,
// propagação a partir de várias etapas e unidades equivalentes convertidas.

export const PHYSICS_CHEMISTRY_A_EXAM2_CONSTRUCTED=[
  exam({
    id:"FQA-FE2-C-ELEM-01",year:"10.º",domain:"q10-elements",subtopicId:"q10-amount-molar",difficultyTarget:3,maxPoints:12,
    prompt:"Um copo contém 9,00 g de água, H₂O. Considera M(H₂O)=18,0 g mol⁻¹ e N_A=6,02×10²³ mol⁻¹. Determina a quantidade de matéria de água, o número de moléculas de água e o número de átomos de hidrogénio na amostra.",
    steps:[
      {id:"n",label:"Quantidade de matéria de H₂O",type:"numeric",value:0.500,tolerance:0.005,unit:"mol",points:3,expected:"0,500 mol"},
      {id:"N",label:"Número de moléculas de H₂O",type:"numeric",value:3.01e23,tolerance:3e21,unit:"moléculas",points:4,expected:"3,01×10²³ moléculas"},
      {id:"NH",label:"Número de átomos de hidrogénio (H)",type:"numeric",value:6.02e23,tolerance:6e21,unit:"átomos",points:5,expected:"6,02×10²³ átomos de H"}
    ],
    guidance:"Usa n=m/M, depois N=n×N_A e, por fim, a proporção de átomos de H em cada molécula."
  }),
  exam({
    id:"FQA-FE2-C-ENE-01",year:"10.º",domain:"f10-energy",subtopicId:"f10-thermal-radiation",difficultyTarget:4,maxPoints:12,
    prompt:"Um aquecedor de imersão de 5,00×10² W aquece 0,400 kg de água de 18,0 °C para 43,0 °C em 1,00×10² s. Considera c(água)=4,18×10³ J kg⁻¹ °C⁻¹. Determina a energia recebida pela água, a energia fornecida pelo aquecedor e o rendimento do processo, em percentagem.",
    steps:[
      {id:"Q",label:"Energia recebida pela água",type:"numeric",value:41800,tolerance:200,unit:"J",points:4,expected:"4,18×10⁴ J"},
      {id:"E",label:"Energia fornecida pelo aquecedor",type:"numeric",value:50000,tolerance:200,unit:"J",points:3,expected:"5,00×10⁴ J"},
      {id:"eta",label:"Rendimento (em percentagem)",type:"numeric",value:83.6,tolerance:0.5,unit:"%",points:5,expected:"83,6 %"}
    ],
    guidance:"Calcula a energia útil com Q=mcΔT, a energia fornecida com E=PΔt e o rendimento como razão entre as duas, multiplicada por 100 para o exprimir em percentagem."
  }),
  exam({
    id:"FQA-FE2-C-MEC-01",year:"11.º",domain:"f11-mechanics",subtopicId:"f11-forces-motion",difficultyTarget:4,maxPoints:12,
    prompt:"Uma bola de 0,500 kg é largada, sem velocidade inicial, de uma altura de 20,0 m. Considera a resistência do ar desprezável e g=9,80 m s⁻². Determina o tempo de queda, o módulo da velocidade ao chegar ao solo e a energia cinética nesse instante.",
    steps:[
      {id:"t",label:"Tempo de queda",type:"numeric",value:2.02,tolerance:0.02,unit:"s",points:4,expected:"2,02 s"},
      {id:"v",label:"Módulo da velocidade ao chegar ao solo",type:"numeric",value:19.8,tolerance:0.2,unit:"m s⁻¹",points:4,expected:"19,8 m s⁻¹"},
      {id:"Ec",label:"Energia cinética ao chegar ao solo",type:"numeric",value:98.0,tolerance:1,unit:"J",points:4,expected:"98,0 J"}
    ],
    guidance:"Usa a equação do movimento uniformemente acelerado para o tempo, v=gt para a velocidade e Ec=½mv² (ou a conservação da energia mecânica, com o solo como nível de referência: Ec,final=Epg,inicial=mgh)."
  }),
  exam({
    id:"FQA-FE2-C-EQ-01",year:"11.º",domain:"q11-equilibrium",subtopicId:"q11-kq",difficultyTarget:4,maxPoints:12,
    prompt:"Num reator fechado de 2,00 dm³ introduziram-se 1,00 mol de N₂(g) e 3,00 mol de H₂(g), a temperatura constante. Estabeleceu-se o equilíbrio N₂(g)+3 H₂(g) ⇌ 2 NH₃(g), com 0,800 mol de NH₃. Determina as concentrações de equilíbrio de NH₃, N₂ e H₂ e o valor de Kc a essa temperatura.",
    steps:[
      {id:"nh3",label:"[NH₃] no equilíbrio",type:"numeric",value:0.400,tolerance:0.004,unit:"mol dm⁻³",points:3,expected:"0,400 mol dm⁻³"},
      {id:"n2",label:"[N₂] no equilíbrio",type:"numeric",value:0.300,tolerance:0.003,unit:"mol dm⁻³",points:3,expected:"0,300 mol dm⁻³"},
      {id:"h2",label:"[H₂] no equilíbrio",type:"numeric",value:0.900,tolerance:0.009,unit:"mol dm⁻³",points:3,expected:"0,900 mol dm⁻³"},
      {id:"Kc",label:"Valor de Kc",type:"numeric",value:0.732,tolerance:0.006,unit:null,points:3,expected:"0,732"}
    ],
    guidance:"Usa a estequiometria: formar 0,800 mol de NH₃ consome 0,400 mol de N₂ e 1,20 mol de H₂. Divide pelo volume antes de calcular Kc=[NH₃]²/([N₂][H₂]³)."
  })
];

// [id, pontos]. Por domínio: um item de dados (tabela) e um item de cálculo ou de
// resposta restrita; Energia tem três itens, como no Modelo 1. Cotações da prova 715: 12 pontos
// cada um dos 5 problemas de cálculo, 10 os outros itens.
const mandatory=[
  ["FQA-W3-DATA-ELEM-01",10],["FQA-FE2-C-ELEM-01",12],
  ["FQA-W3-DATA-MAT-01",10],["FQA-W3-R-MAT-01",10],
  ["FQA-W3-DATA-ENE-01",10],["FQA-FE2-C-ENE-01",12],["FQA-W3-R-ENE-01",10],
  ["FQA-W3-DATA-MEC-01",10],["FQA-FE2-C-MEC-01",12],
  ["FQA-W3-DATA-WAV-01",10],["FQA-W3-R-WAV-01",10],
  ["FQA-W3-DATA-EQ-01",10],["FQA-FE2-C-EQ-01",12],
  ["FQA-W3-DATA-AQ-01",10],["FQA-W3-C-AQ-01",12]
];

const optional=[
  ["FQA-ELEM-06",10],["FQA-R-ELEM-01",10],["FQA-MEC-06",10],["FQA-R-MEC-01",10],
  ["FQA-DATA-WAV-01",10],["FQA-DATA-EQ-01",10],["FQA-V-KQ-V2",10],["FQA-C-AQ-01",10]
];

export const PHYSICS_CHEMISTRY_A_FULL_EXAM_2_BLUEPRINT=buildPhysicsChemistryExamBlueprint({
  id:"fqa-715-sim-2",
  label:"Exame Completo · Modelo 2",
  mandatory,
  optional,
  extraItems:PHYSICS_CHEMISTRY_A_EXAM2_CONSTRUCTED
});
