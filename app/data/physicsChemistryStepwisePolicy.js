export const PHYSICS_CHEMISTRY_A_STEPWISE_SOURCE={
  authority:"IAVE",
  exam:"Prova 715 · 1.ª Fase · 2026",
  criteriaUrl:"https://iave.pt/wp-content/uploads/2026/06/EX-FQA715-F1-2026-CC-VT_net.pdf"
};

export const PHYSICS_CHEMISTRY_A_STEPWISE_RULES={
  type1Penalty:1,
  oneType2Penalty:2,
  multipleType2Penalty:4,
  finalAnswerOnlyZero:true,
  alternativeValidMethods:true,
  downstreamDependency:true,
  intermediateUnitOmissionNoAutomaticPenalty:true,
  finalUnitRequiredWhenApplicable:true,
  intermediateRoundingUsuallyNoAutomaticPenalty:true
};

export const PHYSICS_CHEMISTRY_A_STEPWISE_POLICIES={
  "FQA-C-ELEM-01":{
    steps:{
      n:{acceptedRelations:["n=m/M","m/M","5.40/27.0","5,40/27,0"]},
      // Contagem de entidades: a designação «átomos» é opcional (unidade SI 1);
      // se for escrita outra unidade (p. ex. «kg»), continua a ser erro de unidade.
      N:{acceptedRelations:["N=n*NA","n*NA","n×NA","n.NA"],followThrough:{from:"n",kind:"multiply",factor:6.02e23},final:true,acceptedUnits:["átomos","atomos"],unitOptional:true}
    }
  },
  "FQA-C-MAT-01":{
    steps:{
      n:{acceptedRelations:["n=cV","c*V","c×V","0.0800*0.2500","0,0800×0,2500"]},
      V:{acceptedRelations:["V=n/c","n/c","c1V1=c2V2","c₁V₁=c₂V₂"],followThrough:{from:"n",kind:"divide",factor:0.500},final:true,acceptedUnits:["dm3","dm³","L","l","mL","ml"],unitScales:{"ml":0.001,"l":1,"dm3":1}}
    }
  },
  "FQA-C-ENE-01":{
    steps:{
      // «Ec=36» era só o resultado, sem a relação (segunda revisão, 2026-12-05).
      Ec:{acceptedRelations:["W=ΔEc","Ec=W","ΔEc=W","Ecf=W","W=Ecf-Eci","W=Ecf-0"]},
      v:{acceptedRelations:["Ec=1/2mv^2","Ec=1/2mv²","v=sqrt(2Ec/m)","v=√(2Ec/m)"],followThrough:{from:"Ec",kind:"sqrtScaled",factor:1},final:true,acceptedUnits:["m/s","m s-1","m s⁻¹"]}
    }
  },
  "FQA-C-MEC-01":{
    steps:{
      a:{acceptedRelations:["a=Δv/Δt","a=(vf-vi)/Δt","a=(v-v0)/t","a=(5-1)/2","a=(5.0-1.0)/2.0"]},
      F:{acceptedRelations:["F=ma","FR=ma","F_R=ma","m*a","m×a"],followThrough:{from:"a",kind:"multiply",factor:0.80},final:true,acceptedUnits:["N","n"]}
    }
  },
  "FQA-C-WAV-01":{
    steps:{
      v:{acceptedRelations:["v=fλ","v=λf","v=f*lambda","v=f×λ","v=250*1.36","v=250×1,36"],acceptedUnits:["m/s","m s-1","m s⁻¹","m·s⁻¹","ms-1"]},
      t:{acceptedRelations:["t=d/v","d=vt","t=680/v"],followThrough:{from:"v",kind:"constantDivide",factor:680},final:true,acceptedUnits:["s"]}
    }
  },
  "FQA-C-EQ-01":{
    steps:{
      expr:{acceptedRelations:["Kc=[B]^2/[A]","[B]^2/[A]","[B]²/[A]","B^2/A"]},
      Kc:{acceptedRelations:["Kc=0.40^2/0.50","0.40^2/0.50","0,40²/0,50","[B]^2/[A]"],requires:["expr"],final:true,acceptedUnits:[]}
    }
  },
  "FQA-C-AQ-01":{
    steps:{
      h:{acceptedRelations:["[H3O+]=10^-pH","[H₃O⁺]=10^-pH","10^-3.40","10^-3,40"],acceptedUnits:["mol/dm3","mol dm-3","mol dm⁻³","M","mol/L","mol L-1"]},
      oh:{acceptedRelations:["[OH-]=Kw/[H3O+]","[OH⁻]=Kw/[H₃O⁺]","Kw/[H3O+]","Kw/[H₃O⁺]"],followThrough:{from:"h",kind:"constantDivide",factor:1e-14},final:true,acceptedUnits:["mol/dm3","mol dm-3","mol dm⁻³"]}
    }
  },
  // Itens de cálculo da vaga 3 (2026-12-05): sem política, qualquer resolução ficava
  // «por rever», mesmo quando estava totalmente certa.
  "FQA-W3-C-ELEM-01":{
    steps:{
      n:{acceptedRelations:["n=N/NA","N/NA","3.01e22/6.02e23","3,01×10^22/6,02×10^23"]},
      m:{acceptedRelations:["m=n*M","m=nM","n*M","n×M","m=n×M"],followThrough:{from:"n",kind:"multiply",factor:44.0},final:true,acceptedUnits:["g","kg","mg"],unitScales:{"kg":1000,"mg":0.001}}
    }
  },
  "FQA-W3-C-MAT-01":{
    steps:{
      molar:{acceptedRelations:["E/n","18.0/0.250","ΔH=E/n","Em=E/n","E(1mol)=18.0/0.250"],acceptedUnits:["kJ/mol","kJ mol-1","kJ mol⁻¹","kJ·mol⁻¹","kJmol-1"]},
      // «proporcionalidade» e «regra de três» nomeavam o método sem o mostrar.
      energy:{acceptedRelations:["E=n*Em","n*Em","E=72*0.600","72×0,600","E=Em×n","18.0/0.250*0.600","E=18.0*0.600/0.250","18.0/0.250=E/0.600","0.250/18.0=0.600/E","E=0.600*72.0"],followThrough:{from:"molar",kind:"multiply",factor:0.600},final:true,acceptedUnits:["kJ","J"],unitScales:{"j":0.001}}
    }
  },
  "FQA-W3-C-ENE-01":{
    steps:{
      joule:{acceptedRelations:["E=PΔt","E=P*t","E=P×Δt","P*t","P×t","1200*480","1200×480"],acceptedUnits:["J"]},
      kwh:{acceptedRelations:["E=PΔt","E=P*t","1.2*8/60","1,2×(8/60)","E/3.6e6","E/3,6×10^6","1kWh=3.6e6J","1kWh=3,6×10^6J","E=P×Δt"],followThrough:{from:"joule",kind:"divide",factor:3.6e6},final:true,acceptedUnits:["kWh","kW h","kW·h","kw.h"]}
    }
  },
  "FQA-W3-C-MEC-01":{
    steps:{
      fr:{acceptedRelations:["FR=F-Fa","F-Fa","18-6","Fr=F-Fa","FR=F−Fa","FR=18-6.0"],acceptedUnits:["N"]},
      a:{acceptedRelations:["a=FR/m","F=ma","FR=ma","a=F/m","12/4.0"],followThrough:{from:"fr",kind:"divide",factor:4.0},final:true,acceptedUnits:["m/s2","m s-2","m s⁻²","m/s^2","m/s²"]}
    }
  },
  "FQA-W3-C-WAV-01":{
    steps:{
      v:{acceptedRelations:["v=c/n","c/n","n=c/v","3.00e8/1.50","3,00×10^8/1,50"],acceptedUnits:["m/s","m s-1","m s⁻¹","m·s⁻¹","ms-1"]},
      lambda:{acceptedRelations:["λ=v/f","v=λf","v=fλ","lambda=v/f","λ=v/f"],followThrough:{from:"v",kind:"divide",factor:5.00e14},final:true,acceptedUnits:["m","nm"],unitScales:{"nm":1e-9}}
    }
  },
  "FQA-W3-C-EQ-01":{
    steps:{
      // Rendimento: limitado a 0–100 % e, escrito como razão, erro de apresentação.
      yield:{acceptedRelations:["η=mreal/mteorica*100","η=m(obtida)/m(teórica)×100","9.30/12.0*100","9,30/12,0×100","η=mexp/mteo","rendimento=mobtida/mteorica"],acceptedUnits:["%"],validRange:[0,100],acceptRatioForPercent:true},
      mass:{acceptedRelations:["m=η*mteorica","m=0.850*12.0","0,850×12,0","m=85/100*12.0","m=η×mteórica","0.85*12"],final:true,acceptedUnits:["g","kg","mg"],unitScales:{"kg":1000,"mg":0.001}}
    }
  },
  "FQA-W3-C-AQ-01":{
    steps:{
      n:{acceptedRelations:["n=cV","n=c*V","c×V","n=c×V","0.1000*0.02040","0,1000×0,02040"],acceptedUnits:["mol"]},
      c:{acceptedRelations:["c=n/V","n/V","nHCl=nNaOH","n(HCl)=n(NaOH)","c(HCl)=n/V","cAVA=cBVB"],followThrough:{from:"n",kind:"divide",factor:0.02500},final:true,acceptedUnits:["mol/dm3","mol dm-3","mol dm⁻³","M","mol/L","mol L-1"]}
    }
  }
};

// Itens só de exame (p. ex. Exame Completo · Modelo 2) trazem a sua própria política.
export function physicsChemistryStepwisePolicyFor(item){
  return PHYSICS_CHEMISTRY_A_STEPWISE_POLICIES[item?.id]||item?.stepwisePolicy||{steps:{}};
}
