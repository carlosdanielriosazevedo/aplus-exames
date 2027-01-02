// Modelo de cada problema de cálculo de Física e Química A: os dados do enunciado, as fórmulas de cada
// etapa e os nomes que os alunos dão às grandezas. Com isto, a app confirma por cálculo o processo que
// o aluno escreveu (app/lib/physicsProcess.js), em vez de o comparar com uma lista de frases.
//
// - `given`: dados do enunciado, nas unidades da resposta (volumes em dm³, tempos em s…);
// - `constants`: valores que o enunciado deixa implícitos (parte do repouso: vi=0);
// - `fixed`: dados que não se podem trocar ao ver se uma relação é verdadeira em geral (o Kw a 25 °C);
// - `derived` e `balances`: outras grandezas que se tiram dos dados («Δv», «pOH») e das etapas («ΔEm»);
// - `steps[id].formulas`: maneiras certas de calcular a etapa, com os dados e as outras etapas. A
//   primeira é a da resolução e diz de que etapas depende. `symbol`: a grandeza que a etapa pede;
// - `steps[id].requested`: o enunciado pede este resultado, por isso a unidade conta;
// - `steps[id].fixedUnit`: o enunciado diz em que unidade o quer;
// - `steps[id].magnitude`: pede-se um módulo; `range`: valores com significado físico;
// - `steps[id].factor`: a relação escrita por letras pode não trazer este fator («η=Q/E», «E=PΔt» com
//   kW e h);
// - `steps[id].shows`: etapas que ficam demonstradas quando esta mostra a conta;
// - `names`: como cada grandeza se pode escrever. O mesmo nome pode servir para duas («c» e «V» numa
//   diluição): fica a leitura em que a igualdade é verdadeira.
// Um método certo que não esteja aqui também conta (app/lib/physicsDerivation.js).
// tests/unit/physicsProcess.test.mjs confirma que os modelos dão as respostas dos itens.
const positive=[0,null];
const AMOUNT=["n"],NUMBER=["N"],MASS=["m"],MOLAR=["M","Mr","MM"],AVOGADRO=["NA","N_A","Na","Nₐ","N(A)","L"];
const of=(names,...tags)=>names.flatMap(name=>[name,...tags.flatMap(tag=>[`${name}(${tag})`,`${name}${tag}`,`${name}_${tag}`])]);
const inBrackets=(...species)=>species.flatMap(name=>[`[${name}]`,`[${name}]e`,`[${name}]eq`,`[${name}]f`,`c(${name})`,`C(${name})`]);
const YIELD=["η","η(%)","rendimento","rendimento(%)","rend","n","R","r"];

export const PHYSICS_CHEMISTRY_PROBLEM_MODELS={
  "FQA-C-ELEM-01":{
    given:{m:5.40,M:27.0,NA:6.02e23},
    steps:{n:{formulas:["m/M"],range:positive},N:{formulas:["n*NA"],range:positive,requested:true}},
    names:{m:of(MASS,"Al"),M:of(MOLAR,"Al"),NA:AVOGADRO,n:of(AMOUNT,"Al"),N:of(NUMBER,"Al","átomos","atomos")}
  },
  "FQA-C-MAT-01":{
    given:{cf:0.0800,Vf:0.2500,ci:0.500},
    steps:{n:{formulas:["cf*Vf"],range:positive},V:{formulas:["n/ci"],range:positive,requested:true}},
    names:{cf:["c","C","cf","c2","c_2","c_f","cfinal","c(final)","cd"],Vf:["V","v","Vf","vf","V2","V_2","V_f","Vfinal","V(final)","Vd"],ci:["c","C","ci","c1","c_1","c_i","c0","cinicial","c(mãe)","cmãe","cc"],n:["n","nf","ni","n(soluto)","n1","n2"],V:["V","v","Vi","vi","V1","V_1","V_i","V0","Vinicial","V(mãe)","Vmãe","Vc"]}
  },
  "FQA-C-ENE-01":{
    given:{m:2.0,W:36},constants:{Eci:0,vi:0},
    steps:{Ec:{formulas:["W"],range:positive},v:{formulas:["sqrt(2*Ec/m)"],range:positive,requested:true,magnitude:true}},
    names:{m:MASS,W:["W","WR","W_R","Wr","W(FR)","WFR","W_FR","WFr","W_Fr","W(Fr)","Wtotal","Wt","Wres","Wresultante"],Ec:["Ec","EC","ΔEc","ΔEC","Ecf","Ec(f)","Ec_f","Ecfinal","Ec final","ΔE","E"],Eci:["Eci","Ec(i)","Ec_i","Ec0","Ecinicial"],v:["v","V","vf","v_f","vfinal"],vi:["vi","v0","v_0","v₀","v_i"]}
  },
  "FQA-C-MEC-01":{
    given:{m:0.80,vi:1.0,vf:5.0,dt:2.0},derived:{dv:"vf-vi"},
    steps:{a:{formulas:["(vf-vi)/dt"]},F:{formulas:["m*a"],requested:true,magnitude:true}},
    names:{m:MASS,vi:["vi","v0","v₀","v_0","vo","v_i","v1"],vf:["vf","v","V","v_f","v2"],dt:["Δt","t","dt"],dv:["Δv","dv"],a:["a","am"],F:["F","FR","Fr","F_R","F_r","Fres","Fresultante","ΣF"]}
  },
  "FQA-C-WAV-01":{
    given:{f:250,lam:1.36,d:680},derived:{T:"1/f"},
    steps:{v:{formulas:["f*lam","lam/T"],range:positive,requested:true},t:{formulas:["d/v"],range:positive,requested:true}},
    names:{f:["f"],lam:["λ","lambda","l"],d:["d","Δx","Δs","D"],T:["T"],v:["v","V","c","vp"],t:["t","Δt"]}
  },
  "FQA-C-EQ-01":{
    given:{A:0.50,B:0.40},
    steps:{expr:{formulas:["B^2/A"],symbol:"Kc"},Kc:{formulas:["B^2/A"],range:positive,requested:true,shows:["expr"]}},
    names:{A:[...inBrackets("A"),"A"],B:[...inBrackets("B"),"B"],Kc:["Kc","KC","kc","K"]}
  },
  "FQA-C-AQ-01":{
    given:{pH:3.40,Kw:1e-14},fixed:["Kw"],derived:{pOH:"14-pH"},
    steps:{h:{formulas:["10^(-pH)"],range:positive,requested:true},oh:{formulas:["Kw/h","10^(-(14-pH))","10^(-pOH)"],range:positive,requested:true}},
    names:{pH:["pH","ph","PH"],pOH:["pOH","poh","POH"],Kw:["Kw","KW","kw"],h:[...inBrackets("H3O+","H+"),"H3O+","H+"],oh:[...inBrackets("OH-","HO-"),"OH-","HO-"]}
  },
  "FQA-W3-C-ELEM-01":{
    given:{N:3.01e22,NA:6.02e23,M:44.0},
    steps:{n:{formulas:["N/NA"],range:positive},m:{formulas:["n*M"],range:positive,requested:true}},
    names:{N:of(NUMBER,"CO2","moléculas"),NA:AVOGADRO,M:of(MOLAR,"CO2"),n:of(AMOUNT,"CO2"),m:of(MASS,"CO2")}
  },
  "FQA-W3-C-MAT-01":{
    given:{E1:18.0,n1:0.250,n2:0.600},
    steps:{molar:{formulas:["E1/n1"],requested:true,magnitude:true},energy:{formulas:["molar*n2","E1*n2/n1"],requested:true,magnitude:true}},
    names:{E1:["E","E1","E_1","Q","ΔH","Q1"],n1:["n","n1","n_1"],n2:["n","n2","n_2"],molar:["Em","E_m","E","ΔH","E(mol)","E(1mol)","E(1 mol)","E/mol","Emol","Emolar","ΔHm"],energy:["E","E2","E_2","Q","Q2","ΔH"]}
  },
  "FQA-W3-C-ENE-01":{
    given:{P:1200,dt:480},
    steps:{joule:{formulas:["P*dt"],range:positive,requested:true,fixedUnit:true},kwh:{formulas:["joule/3.6e6","P*dt/3.6e6"],range:positive,requested:true,fixedUnit:true,factor:3.6e6}},
    names:{P:["P"],dt:["Δt","t","dt"],joule:["E","W","EJ","E(J)"],kwh:["E","W","E(kWh)"]}
  },
  "FQA-W3-C-MEC-01":{
    given:{F:18,Fa:6.0,m:4.0},
    steps:{fr:{formulas:["F-Fa"],requested:true},a:{formulas:["fr/m"],requested:true}},
    names:{F:["F","Fap","Faplicada","Fmotora","F1"],Fa:["Fa","FA","F_a","fa","Fatrito","F(atrito)","Fat"],m:MASS,fr:["FR","Fr","F_R","F_r","F","Fres","Fresultante","ΣF"],a:["a"]}
  },
  "FQA-W3-C-WAV-01":{
    given:{c:3.00e8,ni:1.50,f:5.00e14},derived:{lam0:"c/f"},
    steps:{v:{formulas:["c/ni"],range:[0,3.00e8],requested:true},lambda:{formulas:["v/f","c/f/ni"],range:positive,requested:true}},
    names:{c:["c","C"],ni:["n"],f:["f"],lam0:["λ0","λ₀","λ_0","λvazio","λar"],v:["v","V","vmaterial","v(material)"],lambda:["λ","lambda","l"]}
  },
  "FQA-W3-C-EQ-01":{
    given:{mt:12.0,mr:9.30,eta:85.0},
    steps:{yield:{formulas:["mr/mt*100"],range:[0,100],requested:true,fixedUnit:true,factor:100},mass:{formulas:["eta/100*mt"],range:positive,requested:true,factor:100}},
    names:{mt:["mt","mteo","mteorica","mteórica","m(teórica)","m(teorica)","m_t","mprevista"],mr:["mr","mreal","mobtida","mexp","m(obtida)","m(real)","m_r","mob","m"],yield:YIELD,eta:YIELD,mass:["m","mr","mreal","mobtida","m(obtida)","m(real)"]}
  },
  "FQA-W3-C-AQ-01":{
    given:{cb:0.1000,Vb:0.02040,Va:0.02500},
    steps:{n:{formulas:["cb*Vb"],range:positive,requested:true},c:{formulas:["n/Va"],range:positive,requested:true}},
    names:{cb:["c","C","cb","c(NaOH)","cNaOH","cB","[NaOH]","c2","c_b"],Vb:["V","v","Vb","V(NaOH)","VNaOH","VB","Veq","V2","V_b"],Va:["V","v","Va","V(HCl)","VHCl","VA","V1","V_a"],n:["n","nb","n(NaOH)","nNaOH","nB","n(HCl)","nHCl","na","nA"],c:["c","C","ca","c(HCl)","cHCl","cA","[HCl]","c1","c_a"]}
  },
  "FQA-FE2-C-ELEM-01":{
    given:{m:9.00,M:18.0,NA:6.02e23},
    steps:{n:{formulas:["m/M"],range:positive,requested:true},N:{formulas:["n*NA"],range:positive,requested:true},NH:{formulas:["2*N"],range:positive,requested:true}},
    names:{m:of(MASS,"H2O","água"),M:of(MOLAR,"H2O"),NA:AVOGADRO,n:of(AMOUNT,"H2O"),N:of(NUMBER,"H2O","moléculas"),NH:["N(H)","NH","N_H","N(átomos)","N(atomos)","N","N(átomos H)","N(átomos de H)"]}
  },
  "FQA-FE2-C-ENE-01":{
    given:{P:500,m:0.400,Ti:18.0,Tf:43.0,dt:100,c:4180},derived:{dT:"Tf-Ti"},
    steps:{Q:{formulas:["m*c*(Tf-Ti)"],range:positive,requested:true},E:{formulas:["P*dt"],range:positive,requested:true},eta:{formulas:["Q/E*100"],range:[0,100],requested:true,fixedUnit:true,factor:100}},
    names:{P:["P","Pot"],m:MASS,c:["c","C","cágua","c(água)"],Ti:["Ti","T0","T1","θi","T_i"],Tf:["Tf","T2","θf","T","T_f"],dT:["ΔT","Δθ","ΔƟ","dT","Δt"],dt:["Δt","t","dt"],Q:["Q","E","Eu","Eútil","Eutil","Eabsorvida","Erecebida","Eu(água)","ΔE"],E:["E","Ef","Efornecida","Et","Etotal","W","Ec"],eta:YIELD}
  },
  "FQA-FE2-C-MEC-01":{
    given:{m:0.500,h:20.0,g:9.80},constants:{vi:0,yf:0,Epf:0,Eci:0},derived:{Ep:"m*g*h",dEp:"0-m*g*h"},balances:{dEm:"Ec-m*g*h"},
    steps:{t:{formulas:["sqrt(2*h/g)","sqrt(h/(0.5*g))","v/g"],range:positive,requested:true},v:{formulas:["g*t","sqrt(2*g*h)"],range:positive,requested:true,magnitude:true},Ec:{formulas:["0.5*m*v^2","m*g*h"],range:positive,requested:true}},
    names:{m:MASS,h:["h","Δy","y","y0","y₀","d","Δh","H","hi","s","x"],yf:["y","yf","y_f","hf"],g:["g","a"],t:["t","Δt"],v:["v","V","vf","v_f"],vi:["v0","vi","v₀","v_0","vo","v0y"],Ec:["Ec","EC","Ecf","Ec(f)","Ecfinal","Ec_f","ΔEc","Emf","Em","Emfinal"],Ep:["Ep","Epg","Epi","Epgi","Epinicial","Epginicial","Emi","Em","Eminicial","WP","W(P)","W_P","Wp"],dEp:["ΔEp","ΔEpg"],Epf:["Epf","Epgf"],Eci:["Eci","Ecinicial"],dEm:["ΔEm"]}
  },
  "FQA-FE2-C-EQ-01":{
    given:{V:2.00,a0:1.00,b0:3.00,x:0.800},derived:{na:"a0-x/2",nb:"b0-3*x/2"},
    steps:{nh3:{formulas:["x/V"],range:positive,requested:true},n2:{formulas:["(a0-x/2)/V","a0/V-nh3/2"],range:positive,requested:true},h2:{formulas:["(b0-3*x/2)/V","(b0-3*(x/2))/V","b0/V-3*nh3/2","b0/V-3*(nh3/2)"],range:positive,requested:true},Kc:{formulas:["nh3^2/(n2*h2^3)"],range:positive,requested:true}},
    names:{V:["V","v"],a0:["ni(N2)","n0(N2)","n(N2)i","n(N2)0"],b0:["ni(H2)","n0(H2)","n(H2)i","n(H2)0"],x:["n(NH3)","nNH3","n","ne(NH3)"],na:["n(N2)","nN2","n","ne(N2)"],nb:["n(H2)","nH2","n","ne(H2)"],nh3:[...inBrackets("NH3"),"c"],n2:[...inBrackets("N2"),"c"],h2:[...inBrackets("H2"),"c"],Kc:["Kc","KC","kc","K"]}
  }
};
