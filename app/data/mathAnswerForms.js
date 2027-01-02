// Outras respostas certas de cada etapa de Matemática A, que não se deduzem da resposta-modelo.
//
// Os critérios da prova 635 mandam aceitar qualquer processo cientificamente correto. Esta lista está
// fora das perguntas para não mudar o seu conteúdo, e só serve com os valores originais (numa etapa
// refeita a partir de um erro do aluno, não se usa).
//
// - `also`: respostas que valem o mesmo que a esperada;
// - `almost`: [resposta, o que falta]: está certa, mas falta a passagem final (situação 10: −1);
// - `half`: [resposta, o que falta]: está certa em parte (situação 10: metade, no máximo);
// - `rule`: [resposta, a regra]: o processo é o certo, com uma regra mal aplicada (situação 9: metade, no máximo);
// - `names`: outros nomes da grandeza; `not`: palavras que mostram que se fala de outra coisa.
export const MATH_ANSWER_FORMS={
  "CRV2-11CONT-STEPS-1/expression":{also:["5C2","C(5,2)","(5×4)/2","5×4/2","(5×4)/2!","(5×4)/(2×1)","5!/(3!×2!)","5A2/2!","5A2/2"]},
  "CRV2-11CONT-STEPS-1/value":{names:["5C2"]},
  "CRV2-11CD-TAN-STEPS-1/point":{also:["f(1)=1","f(1)=1²=1"]},
  "CRV2-11TRIG-STEPS-1/reference":{also:["sen(π/6)=1/2","sen π/6=1/2"]},
  "CRV2-11TRIG-STEPS-1/second":{also:["sen(5π/6)=1/2","sen 5π/6=1/2"]},
  "CRV2-11CONT-PERM-STEPS-1/internal":{also:["2!","2!=2"],names:["A e B trocam","A e B podem trocar","A e B podem trocar entre si","A e B trocam entre si","trocam","dentro do bloco","ordem de A e B"]},
  "CRV2-12PROB-COND-STEPS-1/fraction":{also:["(6/30)/(18/30)","0,2/0,6","(1/5)/(3/5)"]},
  "MFE2-12PROB-DADO/none":{almost:[["(5/6)⁴","calcular a potência"],["5/6×5/6×5/6×5/6","fazer a conta"]]},
  "CRV2-12INT-STEPS-1/barrow":{also:["F(1)−F(0)","[x²/2]₀¹","1/2−0/2","1²/2−0","(1²/2+C)−(0²/2+C)","(1/2+C)−(0+C)","(1/2+C)−C"]},
  "CRV2-12INT-AREA-STEPS-1/integral":{also:["∫02 x dx","∫(0,2) x dx","∫(0;2) x dx","∫[0,2] x dx","∫0^2 x dx","∫2_0 x dx"]},
  "CRV2-12INT-AREA-STEPS-1/barrow":{also:["F(2)−F(0)","[x²/2]₀²","4/2−0/2","2²/2−0","2−0","(2²/2+C)−(0²/2+C)","(2+C)−(0+C)","(2+C)−C"]},
  "CRV2-12INT-BARROW-STEPS-1/barrow":{also:["[x³+x]₀²","[F(x)]₀²","(8+2)−0","(8+2)−(0+0)","(2³+2)−0","10−0","2³+2−0","8+2−0","2³+2","(2³+2+C)−(0³+0+C)","(10+C)−(0+C)","(10+C)−C"]},
  "CRV2-12INT-BARROW-STEPS-1/values":{also:["10","F(2)−F(0)=10","8+2−0","8+2","F(2)=10; F(0)=0","F(2)=10, F(0)=0","F(0)=0 e F(2)=10"]},
  "CRV2-12CPLX-MOD-STEPS-1/root":{also:["5","√(9+16)=5","√(3²+4²)=5","√(3²+(−4)²)=5"]},
  "CRV2-11FUN-RUFFINI-STEPS-1/quotient":{also:["P(x)=(x−2)(x²−2x−3)","(x−2)(x²−2x−3)","P(x)=(x²−2x−3)(x−2)"]},
  "CRV2-10FUN-EXT-STEPS-1/abscissa":{also:["V(2,−3)","V=(2,−3)","V(2;−3)","V=(2;−3)"],names:["-b/(2a)","-b/2a"]},
  "CRV2-10FUN-EXT-STEPS-1/minimum":{not:/^f\((?!2\)|x)/},
  "CRV2-11CD-MON-STEPS-1/critical":{also:["f′(2)=0"]},
  "MFE1-12EXPL-LOGEQ/domain":{also:["x>−3 e x>1","x>1 e x>−3","x>−3 ∧ x>1","x>1 ∧ x>−3"]},
  "MFE1-12FCD-MAXIMO/critical":{also:["f′(1)=0"]},
  "MFE2-12FCD-MINIMO/critical":{also:["f′(2)=0"]},
  "CRV2-11SUC-STEPS-1/substitution":{also:["2×10+1"]},
  "CRV2-11SUC-STEPS-1/value":{not:/^n$|razao/},
  "CRV2-11CD-TV-STEPS-1/velocity":{not:/acelera|^a$|posic/},
  "CRV2-11TRIG-MOD-STEPS-1/height":{not:/distancia|base|^[bd]$/},
  "CRV2-12PROB-STEPS-1/favourable":{not:/azu/},
  "CRV2-12PROB-STEPS-1/probability":{not:/azu/},
  "CRV2-12EXPL-MOD-STEPS-1/raw":{not:/^arredond/},
  "CRV2-12EXPL-MOD-STEPS-1/rounded":{names:["P(5)"]},
  "CRV2-12CPLX-POW-STEPS-1/argument":{not:/^arg\(z(?!\^3|³)/},
  "CRV2-12CPLX-POW-STEPS-1/modulus":{names:["|z|³","r³","ρ³"]},
  "CRV2-10GA-LG-STEPS-1/radius":{almost:[["r²=25","calcular a raiz quadrada"]]},
  "CRV2-11FUN-RUFFINI-STEPS-1/factorization":{rule:["x−1; x−2; x−3","x+1; x+2; x+3"].map(form=>[form,"a raiz a dá o fator x−a"])},
  "MFE2-10GA-CIRCUNFERENCIA/radius":{rule:["r=25","25"].map(form=>[form,"em (x−a)²+(y−b)²=r², o segundo membro é r², e não r"])},
  "CRV2-10GA-LG-STEPS-1/equation":{rule:[...["(x−2)²+(y+1)²=5","(x−2)²+(y+1)²=√5"].map(form=>[form,"o segundo membro é r², e não r"]),...["(x−2)²+(y−1)²=25","(x+2)²+(y−1)²=25","(x+2)²+(y+1)²=25","(x−2)²+(y−1)²=5²","(x+2)²+(y−1)²=5²","(x+2)²+(y+1)²=5²"].map(form=>[form,"com centro (a, b), a equação é (x−a)²+(y−b)²=r²"])]},
  "MFE2-10GA-CIRCUNFERENCIA/centre":{rule:["C=(−2,3)","(−2,3)","C(−2,3)","C=(−2;3)","(−2;3)","C(−2;3)"].map(form=>[form,"em (x−a)²+(y−b)²=r², o centro é (a, b)"])},
  "CRV2-10GA-DIST-STEPS-1/formula":{also:["AB²=4²+3²","d²=4²+3²","AB²=16+9","d²=16+9"]},
  "CRV2-10FUN-MOD-STEPS-1/equation":{also:["|x−2|−1=0"]},
  "MFE1-11PE-ANGULO/angle":{almost:["θ=arccos(4/9)","arccos(4/9)","θ=cos⁻¹(4/9)","cos⁻¹(4/9)"].map(form=>[form,"calcular o ângulo na calculadora e arredondar"])},
  "MFE1-12PROB-COMISSAO/favourable":{names:["28×12"]},
  "MFE1-12PROB-COMISSAO/probability":{not:/rapaz|(?<!\d)[013] raparig/},
  "MFE1-10EST-MEDIA/total":{not:/media|^x[\u0304\u0305]$/u},
  "MFE1-10EST-MEDIA/missing":{not:/media|soma/,names:["falta","valor que falta"]},
  "MFE1-12MAT-TRANSFORMACOES/productRC":{names:["RC11"]},
  "MFE1-12MAT-TRANSFORMACOES/productCR":{names:["CR11","a11"]},
  "MFE2-12IE-INTERVALO/standardError":{not:/^σ$/u},
  "MFE2-12EXPL-SUBSTITUICAO/admissible":{half:[["y=4 ∨ y=−1","rejeitar y=−1, porque 2ˣ é sempre positivo"],["y=−1 ∨ y=4","rejeitar y=−1, porque 2ˣ é sempre positivo"]]},
  "MFE2-12INT-PRIMITIVA/integral":{also:["e−0","e+3−3","(e+3)−3","(e+1+2)−3","(e+1+2)−(1+0+2)"]},
  "MFE2-12INT-PRIMITIVA/particular":{almost:[["C=2","escrever a primitiva com esse valor de C"],["F(0)=3 ⇔ C=2","escrever a primitiva com esse valor de C"],["F(0)=1+C=3 ⇔ C=2","escrever a primitiva com esse valor de C"],["1+C=3 ⇔ C=2","escrever a primitiva com esse valor de C"]]}
};
