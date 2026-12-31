// Resoluções CERTAS, escritas à mão como um aluno as escreveria no telemóvel: com passos a mais,
// nomes, unidades, «sen» ou «sin», «∨» ou «ou». Nenhuma pode perder pontos.
// Uma etapa por linha: item/etapa|resolução|resolução… («\\n» é uma mudança de linha e «\\|» uma
// barra de módulo). Para acrescentar um caso de um testador, basta juntá-lo à linha da etapa.
export const CORRECT_ANSWERS=String.raw`
CRV2-10FUN-STEPS-1/equation|f(x)=0 ⇔ 3x-12=0|f(x)=3x-12=0|3x−12=0 ⇔ 3x=12 ⇔ x=12/3 ⇔ x=4|0=3x-12
CRV2-10FUN-STEPS-1/value|3x-12=0\n3x=12\nx=12/3\nx=4|x=12:3=4|x = 4|3x=12, x=4|f(x)=0 ⇔ 3x=12 ⇔ x=4|x=4, porque 3×4-12=0
CRV2-10GA-STEPS-1/deltaY|Δy=5-3=2|5-3=2|y2-y1=5-3=2|Δy=y₂-y₁=2
CRV2-10GA-STEPS-1/slope|m=Δy/Δx=2/4=1/2|m=2/4=1/2|2/4=1/2|m=(5-3)/(5-1)=2/4=1/2
CRV2-11CD-STEPS-1/derivative|f'(x)=(x³-2x+1)'=3x²-2|f'(x)=3x^2-2|f'(x)=3x²-2×1=3x²-2|(x³)'-(2x)'=3x²-2
CRV2-11CD-STEPS-1/substitution|f'(2)=3×2²-2|f'(2)=3×2²-2=12-2=10|3·2²-2=3·4-2=10|f'(2)=3(2)²-2
CRV2-11CD-STEPS-1/value|f'(2)=3×2²-2=12-2=10|f'(2)=3×4-2=10|3×2²-2=10|10
CRV2-11CONT-STEPS-1/expression|C(5,2)=5!/(2!3!)|C(5,2)=5!/(2!(5-2)!)=5!/(2!3!)|5C2=5!/(2!×3!)|C(5,2)=5!/(2!3!)=120/12=10
CRV2-11CONT-STEPS-1/value|C(5,2)=10|C(5,2)=5!/(2!3!)=120/(2×6)=10|5×4/2=10|5!/(2!3!)=(5×4)/2=10|5C2=10|120/12=10
CRV2-10FIN-STEPS-1/interest|J=1000×0,05×1=50|J=C×i×t=1000×0,05=50|1000×5/100=50|J=5% de 1000=50|1000×5%=50
CRV2-10FIN-STEPS-1/capital|C=1000+50=1050|1000+50=1050|C=1000×1,05=1050
CRV2-10EST-STEPS-1/sum|S=2+4+4+6=16|2+4+4+6=16|2+4=6; 6+4=10; 10+6=16
CRV2-10EST-STEPS-1/mean|média=16/4=4|x̄=16/4=4|16/4=4|média=S/n=16/4=4
CRV2-12FCONT-STEPS-1/factorization|x²-9=(x-3)(x+3)|x²−9 = x²−3² = (x−3)(x+3)|(x+3)(x-3)
CRV2-12FCONT-STEPS-1/simplification|(x²-9)/(x-3)=(x-3)(x+3)/(x-3)=x+3|(x-3)(x+3)/(x-3)=x+3|x+3
CRV2-12INT-STEPS-1/primitive|F(x)=x²/2|∫x dx=x²/2|x^2/2|1/2 x²
CRV2-12INT-STEPS-1/barrow|F(1)-F(0)=1²/2-0²/2|[x²/2]₀¹=1²/2-0²/2|1²/2-0²/2=1/2
CRV2-12INT-STEPS-1/value|1/2-0=1/2|1²/2-0²/2=1/2|∫₀¹x dx=1/2|F(1)-F(0)=1/2-0=1/2
CRV2-11TRIG-STEPS-1/reference|sen(x)=1/2 ⇔ x=π/6|α=π/6|x=π/6|30°=π/6
CRV2-11TRIG-STEPS-1/second|x=π-π/6=5π/6|π-π/6=6π/6-π/6=5π/6|π−π/6=5π/6
CRV2-11TRIG-STEPS-1/set|x=π/6 ∨ x=5π/6|S={π/6,5π/6}|sen x=1/2 ⇔ x=π/6 ∨ x=5π/6
CRV2-11PE-STEPS-1/expression|u·v=2×3+(-1)×4|u·v=2×3+(−1)×4=6−4=2|2×3-1×4
CRV2-11PE-STEPS-1/value|u·v=2×3+(-1)×4=6-4=2|6-4=2|u.v=2
CRV2-11SUC-STEPS-1/formula|uₙ=u₁+(n-1)r=3+2(n-1)|un=3+2(n−1)=3+2n−2=2n+1|uₙ=3+(n-1)×2|uₙ=2n+1
CRV2-11SUC-STEPS-1/substitution|u₁₀=3+2(10-1)|u10=3+2×9=21|u₁₀=3+2(10-1)=3+18=21
CRV2-11SUC-STEPS-1/value|u₁₀=3+2×9=3+18=21|3+18=21|u10=21|u₁₀=2×10+1=21
CRV2-12CPLX-STEPS-1/real|a=1+2=3|Re(z)=3|1+2=3|a=3
CRV2-12CPLX-STEPS-1/result|z=(1+2)+(3-5)i=3-2i|z=3−2i|3-2i
CRV2-12PROB-STEPS-1/probability|P(V)=3/5|P(V)=casos favoráveis/casos possíveis=3/5|3/5|P(V)=3/(3+2)=3/5
CRV2-12EXPL-STEPS-1/rewrite|8=2³|8=2×2×2=2³|2³=8|8=2^3
CRV2-12EXPL-STEPS-1/equation|2ˣ=8 ⇔ 2ˣ=2³|2^x=2^3 ⇔ x=3|2ˣ=2³|2^x=2³
CRV2-12EXPL-STEPS-1/value|2ˣ=2³ ⇔ x=3|x=3|2^x=8 ⇔ x=log₂8 ⇔ x=3|x=log₂(8)=3
CRV2-10FUN-EXT-STEPS-1/form|f(x)=x²-4x+1=x²-4x+4-4+1=(x-2)²-3|f(x)=(x−2)²−3|(x-2)²-3
CRV2-10FUN-EXT-STEPS-1/abscissa|x=-b/(2a)=4/2=2|x-2=0 ⇔ x=2|x=2
CRV2-10FUN-EXT-STEPS-1/minimum|f(2)=(2-2)²-3=-3|mínimo=-3|f(2)=-3|f(2)=2²-4×2+1=-3
CRV2-10GA-VET-STEPS-1/dx|Δx=4-1=3|4-1=3|x_B-x_A=4-1=3
CRV2-10GA-VET-STEPS-1/vector|AB=B-A=(3,4)|AB=(4-1,6-2)=(3,4)|B-A=(4,6)-(1,2)=(3,4)|(3, 4)|AB=(3;4)
CRV2-10GA-VET-STEPS-1/length|\|AB\|=√(3²+4²)=√(9+16)=√25=5|√(3²+4²)=√25=5|AB=√25=5|\|\|AB\|\|=√(9+16)=5
CRV2-11CD-MON-STEPS-1/derivative|f'(x)=(x²-4x+3)'=2x-4|f'(x)=2x−4|2x-4
CRV2-11CD-MON-STEPS-1/critical|f'(x)=0 ⇔ 2x-4=0 ⇔ 2x=4 ⇔ x=2|2x-4=0\n2x=4\nx=2|x=4/2=2
CRV2-12FCD-CHAIN-STEPS-1/inner|u=x²+1|u(x)=x²+1|x²+1
CRV2-12FCD-CHAIN-STEPS-1/outer|(u³)'=3u²|3u^2|y'=3u²
CRV2-12FCD-CHAIN-STEPS-1/innerDerivative|u'=(x²+1)'=2x|u'=2x+0=2x|2x
CRV2-12FCD-CHAIN-STEPS-1/result|f'(x)=3u²×u'=3(x²+1)²×2x=6x(x²+1)²|f'(x)=3(x²+1)²·2x=6x(x²+1)²|6x(x²+1)²
CRV2-12FCONT-ASS-STEPS-1/excluded|x-3=0 ⇔ x=3|x=3|x≠3 porque x-3=0 ⇔ x=3
CRV2-12FCONT-ASS-STEPS-1/ratio|2/1=2|lim f(x)=2/1=2|2
CRV2-12FCONT-ASS-STEPS-1/vertical|x-3=0 ⇔ x=3|x=3
CRV2-12FCONT-ASS-STEPS-1/horizontal|y=2/1=2|y=2|lim f(x)=2 ⇔ y=2
CRV2-12RAE-STEPS-1/lower|1,41²=1,9881|1,41×1,41=1,9881|1.41^2=1.9881|1,9881
CRV2-12INT-AREA-STEPS-1/integral|A=∫₀² x dx|∫₀²x dx|∫_0^2 x dx
CRV2-12INT-AREA-STEPS-1/primitive|F(x)=x²/2|∫x dx=x²/2|x²/2
CRV2-12INT-AREA-STEPS-1/barrow|A=[x²/2]₀²=2²/2-0²/2|F(2)-F(0)=2²/2-0²/2=2|2²/2-0²/2
CRV2-12INT-AREA-STEPS-1/area|A=2²/2-0²/2=4/2-0=2|A=4/2=2|2-0=2
CRV2-12CPLX-MOD-STEPS-1/squares|3²+(-4)²|3²+(−4)²=9+16=25|\|z\|²=3²+(-4)²|\|z\|=√(3²+(-4)²)
CRV2-12CPLX-MOD-STEPS-1/sum|3²+(-4)²=9+16=25|9+16=25|\|z\|²=9+16=25
CRV2-12CPLX-MOD-STEPS-1/root|\|z\|=√25=5|√25=5|√(9+16)=√25=5
CRV2-12CPLX-MOD-STEPS-1/modulus|\|z\|=√(3²+(-4)²)=√(9+16)=√25=5|√25=5|\|z\|=√25=5
CRV2-10ELE-DHONDT-STEPS-1/allocation|A=3; B=1; C=0|A=3, B=1, C=0|A:3;B:1;C:0
CRV2-10GS-BAR-STEPS-1/xg|xG=(0+6+0)/3=6/3=2|(0+6+0)/3=2|xG=(xA+xB+xC)/3=6/3=2
CRV2-10GS-BAR-STEPS-1/point|G=(6/3,3/3)=(2,1)|G=(2,1)|(2,1)
CRV2-11FUN-RUFFINI-STEPS-1/verification|P(2)=2³-4×2²+2+6=8-16+2+6=0|P(2)=8-16+2+6=0|8-16+8=0
CRV2-11FUN-RUFFINI-STEPS-1/quotient|Q(x)=x²-2x-3|x²-2x-3
CRV2-12IE-IC-STEPS-1/lower|LI=50-3=47|50-3=47|47
CRV2-12IE-IC-STEPS-1/interval|IC=[50-3;50+3]=[47;53]|[47;53]
CRV2-10FUN-AFIM-STEPS-1/model|C(x)=4+1,5x|C(x)=1,5x+4|y=1,5x+4|C(x)=4+1.5x
CRV2-10FUN-AFIM-STEPS-1/substitution|C(10)=4+1,5×10|C(10)=4+1,5×10=4+15=19|C(10)=4+15=19
CRV2-10FUN-AFIM-STEPS-1/value|C(10)=4+1,5×10=4+15=19|4+15=19|C(10)=19
CRV2-10GA-DIST-STEPS-1/formula|AB=√((5-1)²+(4-1)²)=√(4²+3²)|AB=√(4²+3²)=√25=5|√(4²+3²)|AB²=4²+3² ⇔ AB=√(4²+3²)
CRV2-10GA-DIST-STEPS-1/distance|AB=√(4²+3²)=√(16+9)=√25=5|√25=5|AB²=25 ⇔ AB=5|d(A,B)=√25=5
CRV2-11CD-TV-STEPS-1/derivative|s'(t)=(t²+3t)'=2t+3|s'(t)=2t+3|v(t)=s'(t)=2t+3
CRV2-11CD-TV-STEPS-1/velocity|s'(2)=2×2+3=4+3=7|4+3=7|s'(2)=7 m/s
CRV2-12EXPL-MOD-STEPS-1/substitution|P(5)=1000×1,07⁵|P(5)=1000×(1+0,07)⁵=1000×1,07⁵|P(5)=1000×1,07^5≈1402,55|1000*1.07^5
CRV2-12EXPL-MOD-STEPS-1/raw|P(5)=1000×1,07⁵=1402,5517307|1000×1,07⁵≈1402,5517307|1402,5517307|1000×1,4025517307=1402,5517307
CRV2-12EXPL-MOD-STEPS-1/rounded|1402,55≈1403|P(5)≈1403|1403
CRV2-10FUN-MOD-STEPS-1/equation|\|x-2\|-1=0 ⇔ \|x-2\|=1|\|x−2\|=1|f(x)=0 ⇔ \|x-2\|=1
CRV2-10FUN-MOD-STEPS-1/branches|x-2=1 ∨ x-2=-1|x-2=1 ou x-2=-1 ⇔ x=3 ou x=1|x−2=1 ou x−2=−1
CRV2-10FUN-MOD-STEPS-1/zeros|x=3 ∨ x=1|Z={1;3}|x=1 ou x=3|x-2=1 ou x-2=-1 ⇔ x=3 ou x=1
CRV2-11CD-TAN-STEPS-1/point|f(1)=1²=1 ⇔ P=(1,1)|P(1,1)|P=(1,1)|(1,1)
CRV2-11CD-TAN-STEPS-1/slope|m=f'(1)=2×1=2|f'(1)=2|m=2
CRV2-11CD-TAN-STEPS-1/line|y-1=2(x-1) ⇔ y=2x-2+1 ⇔ y=2x-1|y=2x+b ⇔ 1=2×1+b ⇔ b=-1 ⇔ y=2x-1|y=2x-1
CRV2-12CPLX-TRIG-STEPS-1/modulus|\|z\|=√((-1)²+(√3)²)=√(1+3)=√4=2|\|z\|=√4=2|2
CRV2-12CPLX-TRIG-STEPS-1/argument|arg(z)=π-π/3=2π/3|θ=π−π/3=2π/3|tgθ=-√3 ⇔ θ=2π/3|2π/3
CRV2-12CPLX-TRIG-STEPS-1/trig|z=2(cos(2π/3)+i sin(2π/3))|z=2(cos(2π/3)+i sen(2π/3))|2 cis(2π/3)
CRV2-12EXPL-LOG-STEPS-1/exponential|log₂(x-1)=3 ⇔ x-1=2³|x-1=2³ ⇔ x-1=8|x-1=2^3
CRV2-12EXPL-LOG-STEPS-1/solution|x-1=8 ⇔ x=9|x=8+1=9|x=9|x-1=2³ ⇔ x-1=8 ⇔ x=8+1 ⇔ x=9
CRV2-10GA-LG-STEPS-1/radius|r=√(3²+4²)=√25=5|r²=9+16=25 ⇔ r=5|r=5
CRV2-10GA-LG-STEPS-1/equation|(x-2)²+(y+1)²=5² ⇔ (x-2)²+(y+1)²=25|(x-2)²+(y-(-1))²=25|(x-2)²+(y+1)²=25
CRV2-11CONT-PERM-STEPS-1/orders|P₄=4!=24|4!=4×3×2×1=24|4×3×2×1=24|24
CRV2-11CONT-PERM-STEPS-1/internal|2!=2|2!=2×1=2|2
CRV2-11CONT-PERM-STEPS-1/total|2!×4!=2×24=48|2×24=48|48|2×4!=2×24=48
CRV2-11TRIG-MOD-STEPS-1/value|tg(45°)=1|tg 45°=1|1
CRV2-11TRIG-MOD-STEPS-1/height|h=20×tg(45°)=20×1=20|h=20×1=20|h/20=1 ⇔ h=20|h=20 m
CRV2-12CPLX-POW-STEPS-1/modulus|\|z³\|=\|z\|³=2³=8|2³=8|\|z\|³=8
CRV2-12CPLX-POW-STEPS-1/argument|arg(z³)=3×π/6=π/2|3×π/6=3π/6=π/2|π/2
CRV2-12CPLX-POW-STEPS-1/algebraic|z³=8(0+i)=8i|z³=8(cos(π/2)+i sin(π/2))=8i|z³=0+8i=8i|8i
CRV2-12PROB-COND-STEPS-1/fraction|P(M\|D)=6/18|P(M\|D)=(6/40)/(18/40)=6/18|6/18|6/18=1/3
CRV2-12PROB-COND-STEPS-1/result|P(M\|D)=6/18=1/3|6/18=1/3|1/3|P(M\|D)=6/18=3/9=1/3
CRV2-12INT-BARROW-STEPS-1/primitive|F(x)=3x³/3+x=x³+x|∫(3x²+1)dx=x³+x|F(x)=x³+x
CRV2-12INT-BARROW-STEPS-1/barrow|∫₀²(3x²+1)dx=[x³+x]₀²=F(2)-F(0)|F(2)-F(0)|[x³+x]₀²=F(2)−F(0)
CRV2-12INT-BARROW-STEPS-1/values|F(2)-F(0)=(8+2)-(0+0)=10-0|10-0|F(2)=8+2=10 ⇔ F(0)=0 ⇔ F(2)-F(0)=10-0
CRV2-12INT-BARROW-STEPS-1/result|∫₀²(3x²+1)dx=10-0=10|10-0=10|10|F(2)-F(0)=10
MFE1-11PE-ANGULO/dot|u·v=1×2+2×(-1)+2×2=2-2+4=4|1×2+2×(−1)+2×2=4|u.v=2-2+4=4|(1,2,2)·(2,-1,2)=2-2+4=4|4
MFE1-11PE-ANGULO/norms|\|\|u\|\|=√(1²+2²+2²)=√9=3|‖u‖=√(1+4+4)=√9=3|\|u\|=3|√9=3|\|\|u\|\|=\|\|v\|\|=3|3
MFE1-11PE-ANGULO/cosine|cosθ=(u·v)/(\|\|u\|\|×\|\|v\|\|)=4/(3×3)=4/9|cos θ=4/9|cos(θ)=4/(3×3)=4/9|4/9|4/(3×3)=4/9
MFE1-11PE-ANGULO/angle|θ=cos⁻¹(4/9)≈63,6|θ≈63,6°|cosθ=4/9 ⇔ θ=63,6|θ=arccos(4/9)=63,6º|63.6|θ=63,61≈63,6
MFE1-11SUC-PG/ratioCube|u₅=u₂×r³ ⇔ 162=6r³ ⇔ r³=27|u₅/u₂=r³ ⇔ 162/6=r³ ⇔ r³=27|r³=162/6=27|r^3=27|6×r³=162
MFE1-11SUC-PG/ratio|r³=27 ⇔ r=∛27=3|r³=162/6=27 ⇔ r=3|r=3|r^3=27\nr=3
MFE1-11SUC-PG/first|u₁=u₂/r=6/3=2|u1=6/3=2|6/3=2|u₂=u₁×r ⇔ 6=3u₁ ⇔ u₁=2|u₁=2
MFE1-11SUC-PG/sum|S₆=2×(1-3⁶)/(1-3)=2×(1-729)/(-2)=728|S₆=2×(3^6-1)/(3-1)=729-1=728|S6=728|2+6+18+54+162+486=728|S₆=u₁×(1-r⁶)/(1-r)=2×(-728)/(-2)=728
MFE1-12PROB-COMISSAO/possible|C(20,3)=1140|20C3=20!/(3!17!)=1140|²⁰C₃=1140|(20×19×18)/6=1140|20C3=(20×19×18)/(3×2×1)=6840/6=1140|1140
MFE1-12PROB-COMISSAO/favourable|8C2×12C1=28×12=336|C(8,2)×C(12,1)=28×12=336|8C2×12=336|28×12=336|⁸C₂×¹²C₁=336|(8×7)/2×12=336
MFE1-12PROB-COMISSAO/probability|P=336/1140=28/95|336/1140=28/95|P=336/1140=168/570=84/285=28/95|P(A)=336/1140=28/95|28/95
MFE1-12CPLX-QUOCIENTE/numerator|(1+3i)(1+i)=1+i+3i+3i²=1+4i-3=-2+4i|(1+3i)(1+i)=-2+4i|1+i+3i+3i²=-2+4i|-2+4i|(1+3i)(1+i)=1+4i+3i²=1+4i−3=−2+4i
MFE1-12CPLX-QUOCIENTE/algebraic|z=(-2+4i)/2=-1+2i|z=((1+3i)(1+i))/((1-i)(1+i))=(-2+4i)/2=-1+2i|(-2+4i)/2=-1+2i|z=-1+2i|z=-2/2+4i/2=-1+2i|z=(1+3i)/(1-i)=(-2+4i)/(1-i²)=(-2+4i)/2=-1+2i
MFE1-12CPLX-QUOCIENTE/modulus|\|z\|=√((-1)²+2²)=√(1+4)=√5|\|z\|=√5|√(1+4)=√5|\|z\|=√5≈2,24|\|-1+2i\|=√5
MFE1-12EXPL-LOGEQ/domain|x+3>0 ∧ x-1>0 ⇔ x>-3 ∧ x>1 ⇔ x>1|x>1|x-1>0 ⇔ x>1|x+3>0 e x-1>0\nx>-3 e x>1\nx>1
MFE1-12EXPL-LOGEQ/polynomial|ln((x+3)(x-1))=ln5 ⇔ (x+3)(x-1)=5|(x+3)(x-1)=5 ⇔ x²-x+3x-3=5 ⇔ x²+2x-8=0|x²+2x-8=0|x²+2x-3=5 ⇔ x²+2x-8=0|x²+2x−3=5
MFE1-12EXPL-LOGEQ/solution|x=(-2±√36)/2 ⇔ x=2 ∨ x=-4 ⇔ x=2|x=2|S={2}|x=-4 ou x=2\nx=2|x²+2x-8=0 ⇔ x=2 ∨ x=-4\nS={2}|(x-2)(x+4)=0 ⇔ x=2 ∨ x=-4 ⇔ x=2 porque x>1
MFE1-12FCONT-ASSINTOTAS/vertical|x-1=0 ⇔ x=1|x=1
MFE1-12FCONT-ASSINTOTAS/slope|m=lim g(x)/x=2|m=lim(x→+∞) (2x²+1)/(x²-x)=2|m=2/1=2|m=2|2
MFE1-12FCONT-ASSINTOTAS/intercept|b=lim (g(x)-2x)=2|b=2|2/1=2|b=lim(x→+∞) (2x+1)/(x-1)=2
MFE1-12FCONT-ASSINTOTAS/oblique|y=mx+b=2x+2|y=2x+2|m=2 e b=2 ⇔ y=2x+2|y=2(x+1)
MFE1-12FCD-MAXIMO/derivative|f'(x)=e^(-x)-xe^(-x)=(1-x)e^(-x)|f'(x)=(x)'e^(-x)+x(e^(-x))'=e^(-x)-xe^(-x)|f'(x)=(1-x)e^(-x)|f'(x)=e^-x-xe^-x|f'(x)=1×e^(-x)+x×(-e^(-x))=e^(-x)(1-x)
MFE1-12FCD-MAXIMO/critical|f'(x)=0 ⇔ (1-x)e^(-x)=0 ⇔ 1-x=0 ⇔ x=1|1-x=0 ⇔ x=1|x=1|1-x=0 ou e^(-x)=0\nx=1
MFE1-12FCD-MAXIMO/maximum|f(1)=1×e^(-1)=1/e|f(1)=e^(-1)|f(1)=1/e|1/e|f(1)=1e^-1=1/e≈0,37
MFE1-12IE-PROPORCAO/proportion|p̂=150/600=0,25|150/600=0,25|p̂=150/600=1/4=0,25|0,25|p̂=25%
MFE1-12IE-PROPORCAO/standardError|√(0,25×0,75/600)=0,0177|EP=√(0,25×(1-0,25)/600)≈0,0177|EP=√(0,1875/600)=√0,0003125=0,0177|0,0177|√(p̂(1-p̂)/n)=√(0,25×0,75/600)≈0,0177
MFE1-12IE-PROPORCAO/margin|ME=1,96×0,0177=0,0347|1,96×0,0177≈0,0347|0,0347|ME=1,96×0,0177=0,034692≈0,0347
MFE1-12IE-PROPORCAO/lower|a=0,25-0,0347=0,2153≈0,215|0,25-0,0347≈0,215|a=0,215|0,25−0,035=0,215
MFE1-12IE-PROPORCAO/upper|b=0,25+0,0347=0,2847≈0,285|0,25+0,0347=0,285|b=0,285
MFE1-12INT-AREA/intersections|x²=2x ⇔ x²-2x=0 ⇔ x(x-2)=0 ⇔ x=0 ∨ x=2|x²-2x=0 ⇔ x=0 ou x=2|x=0 ∨ x=2|x=0 e x=2|x(x-2)=0 ⇔ x=0 ∨ x-2=0 ⇔ x=0 ∨ x=2|S={0,2}
MFE1-12INT-AREA/primitive|F(x)=2x²/2-x³/3=x²-x³/3|∫(2x-x²)dx=x²-x³/3|F(x)=x²-x³/3|x²−x³/3|F(x)=x²-x³/3+C|x²-x³/3+c
MFE1-12INT-AREA/area|A=∫₀²(2x-x²)dx=[x²-x³/3]₀²=4-8/3=4/3|A=4-8/3=12/3-8/3=4/3|4-8/3=4/3|A=4/3|A=F(2)-F(0)=4-8/3=4/3
MFE1-12MAT-TRANSFORMACOES/rotation|R×P=(0×3-1×1,1×3+0×1)=(-1,3)|P'=(-1,3)|(-1,3)|R×P=(0-1,3+0)=(-1,3)
MFE1-12MAT-TRANSFORMACOES/composition|C×(R×P)=(-1+2×3,3)=(5,3)|(5,3)|C×(-1,3)=(1×(-1)+2×3,0×(-1)+1×3)=(5,3)
MFE1-12MAT-TRANSFORMACOES/productRC|0×1+(-1)×0=0|(R×C)₁₁=0×1+(-1)×0=0|0
MFE1-12MAT-TRANSFORMACOES/productCR|1×0+2×1=2|(C×R)₁₁=1×0+2×1=2|2
MFE1-10EST-MEDIA/total|S/5=8 ⇔ S=5×8=40|5×8=40|S=8×5=40|soma=5×8=40|40
MFE1-10EST-MEDIA/missing|6+7+9+10=32 ⇔ x=40-32=8|x=40-32=8|x=40-(6+7+9+10)=40-32=8|40-32=8|32+x=40 ⇔ x=8|6+7+9+10+x=40 ⇔ 32+x=40 ⇔ x=40-32 ⇔ x=8
MFE1-11TRIG-EQUACAO/sine|2sen(x)+1=0 ⇔ 2sen(x)=-1 ⇔ sen(x)=-1/2|sen x=-1/2|sin(x)=-1/2|2senx=-1 ⇔ senx=-1/2|-1/2
MFE1-11TRIG-EQUACAO/solutions|x=π+π/6 ∨ x=2π-π/6 ⇔ x=7π/6 ∨ x=11π/6|sen(x)=-1/2 ⇔ x=7π/6 ∨ x=11π/6|x=7π/6 ou x=11π/6|S={7π/6,11π/6}|S={7π/6; 11π/6}
MFE1-12FCD-TANGENTE/slope|h'(x)=1/x+1 ⇔ h'(1)=1/1+1=2|h'(1)=1/1+1=1+1=2|m=h'(1)=2|h'(1)=2|1+1=2|m=2
MFE1-12FCD-TANGENTE/tangent|y-1=2(x-1) ⇔ y=2x-1|h(1)=ln1+1=1 ⇔ y=2x+b ⇔ 1=2+b ⇔ b=-1 ⇔ y=2x-1|y=2(x-1)+1=2x-1|y=2x-1
MFE2-11TRIG-RAZOES/cosine|cos²α=1-(3/5)²=1-9/25=16/25 ⇔ cosα=-4/5|sen²α+cos²α=1 ⇔ cos²α=16/25 ⇔ cos(α)=-4/5|cos(α)=-√(16/25)=-4/5|cosα=-4/5|-4/5
MFE2-11TRIG-RAZOES/tangent|tan(α)=sen(α)/cos(α)=(3/5)/(-4/5)=-3/4|tg(α)=-3/4|tanα=(3/5)/(-4/5)=-3/4|tg α=-3/4|-3/4
MFE2-11TRIG-RAZOES/expression|E=-cos(α)-2cos(α)=-3cos(α)=-3×(-4/5)=12/5|E=4/5+8/5=12/5|E=-3×(-4/5)=12/5|12/5
MFE2-11SUC-PA/ratio|u₁₀=u₃+7r ⇔ 28=7+7r ⇔ 7r=21 ⇔ r=3|r=(28-7)/(10-3)=21/7=3|7r=21 ⇔ r=3|21/7=3|r=3
MFE2-11SUC-PA/first|u₃=u₁+2r ⇔ 7=u₁+6 ⇔ u₁=1|u₁=7-2×3=1|u1=7-6=1|7-2×3=7-6=1|u₁=1
MFE2-11SUC-PA/term|u₂₀=u₁+19r=1+19×3=1+57=58|u20=1+19×3=58|1+57=58|u₂₀=58|u₂₀=28+10×3=58
MFE2-11SUC-PA/sum|S₂₀=(u₁+u₂₀)/2×20=(1+58)/2×20=59×10=590|S₂₀=(1+58)×20/2=590|S20=59/2×20=590|(1+58)×10=590|590
MFE2-12PROB-DADO/single|1-1/6=5/6|P(B)=1-1/6=5/6|5/6|p=5/6
MFE2-12PROB-DADO/none|(5/6)⁴=625/1296|(5/6)^4=5^4/6^4=625/1296|5/6×5/6×5/6×5/6=625/1296|625/1296|P(Ā)=(5/6)⁴=625/1296
MFE2-12PROB-DADO/atLeastOne|P(A)=1-(5/6)⁴=1-625/1296=671/1296|1-625/1296=671/1296|P(A)=1-P(Ā)=1-625/1296=1296/1296-625/1296=671/1296|671/1296
MFE2-12CPLX-EQUACAO/discriminant|Δ=(-4)²-4×1×13=16-52=-36|Δ=b²-4ac=16-52=-36|16-52=-36|(-4)²-4×13=-36|-36
MFE2-12CPLX-EQUACAO/roots|z=(4±√(-36))/2=(4±6i)/2=2±3i|z=(4±6i)/2 ⇔ z=2+3i ∨ z=2-3i|z=2+3i ou z=2-3i|z=2±3i|z²-4z+13=0 ⇔ z=2+3i ∨ z=2-3i|S={2+3i;2-3i}
MFE2-12CPLX-EQUACAO/modulus|\|z\|=√(2²+3²)=√(4+9)=√13|\|2+3i\|=√(2²+3²)=√13|√(4+9)=√13|√13|\|z\|=√(2²+(-3)²)=√13
MFE2-12EXPL-SUBSTITUICAO/quadratic|(2^x)²-3×2^x-4=0 ⇔ y²-3y-4=0|y²-3y-4=0|y=2^x ⇔ y²-3y-4=0|y²−3y−4=0 ⇔ (y-4)(y+1)=0
MFE2-12EXPL-SUBSTITUICAO/admissible|y=(3±5)/2 ⇔ y=4 ∨ y=-1 ⇔ 2^x=4|y=4 ou y=-1\n2^x=4|2^x=4|y=4|2^x=(3+√25)/2=8/2=4
MFE2-12EXPL-SUBSTITUICAO/solution|2^x=4 ⇔ 2^x=2² ⇔ x=2|2^x=2^2 ⇔ x=2\nS={2}|S={2}|x=2|x=log₂4=2
MFE2-12FCONT-CONTINUIDADE/leftLimit|lim (x-2)(x+3)/(x-2)=lim (x+3)=2+3=5|lim(x→2⁻) f(x)=2+3=5|2+3=5|lim(x→2⁻) (x²+x-6)/(x-2)=5|5
MFE2-12FCONT-CONTINUIDADE/value|f(2)=2×2+k=4+k|f(2)=4+k|4+k|k+4
MFE2-12FCONT-CONTINUIDADE/k|4+k=5 ⇔ k=5-4=1|f(2)=5 ⇔ 4+k=5 ⇔ k=1|k=1|5-4=1|4+k=5\nk=1
MFE2-12FCD-MINIMO/derivative|f'(x)=(x)'-2(ln x)'=1-2×1/x=1-2/x|f'(x)=1-2/x=x/x-2/x=(x-2)/x|f'(x)=1-2/x|1-2/x=(x-2)/x|f'(x)=1-2·(1/x)
MFE2-12FCD-MINIMO/critical|f'(x)=0 ⇔ 1-2/x=0 ⇔ x-2=0 ⇔ x=2|(x-2)/x=0 ⇔ x-2=0 ⇔ x=2|1=2/x ⇔ x=2|x=2
MFE2-12FCD-MINIMO/minimum|f(2)=2-2ln(2)|2-2ln2|f(2)=2-2ln2|f(2)=2-ln4|f(2)=2-2ln(2)≈0,61
MFE2-12IE-INTERVALO/standardError|σ/√n=12/√64=12/8=1,5|12/√64=12/8=1,5|12/8=1,5|1,5|σ/√n=1,5 g
MFE2-12IE-INTERVALO/margin|1,96×1,5=2,94|margem=1,96×1,5=2,94|ME=2,94|2,94|z×σ/√n=1,96×1,5=2,94|2,94 g
MFE2-12IE-INTERVALO/lower|75-2,94=72,06|x̄-ME=75-2,94=72,06|72,06|72,06 g|a=75-2,94=72,06
MFE2-12IE-INTERVALO/upper|75+2,94=77,94|77,94|b=75+2,94=77,94
MFE2-12INT-PRIMITIVA/general|F(x)=∫(e^x+2x)dx=e^x+x²+C|F(x)=e^x+x²+C|e^x+2x²/2+C=e^x+x²+C|F(x)=e^x+x²+C, C∈ℝ|F(x)=e^x+x^2+c
MFE2-12INT-PRIMITIVA/particular|F(0)=3 ⇔ e^0+0+C=3 ⇔ C=2 ⇔ F(x)=e^x+x²+2|F(x)=e^x+x²+2|1+C=3 ⇔ C=2\nF(x)=e^x+x²+2|e^x+x²+2
MFE2-12INT-PRIMITIVA/integral|∫₀¹f(x)dx=[e^x+x²]₀¹=(e+1)-(1+0)=e|F(1)-F(0)=(e+1+2)-(1+0+2)=e|F(1)-F(0)=e+3-3=e|[e^x+x²]₀¹=e+1-1=e|e|∫₀¹(e^x+2x)dx=e
MFE2-12MAT-ESCALA/scale|E×C=(2×1+0×5,0×1+3×5)=(2,15)|(2,15)|E×C=(2×1,3×5)=(2,15)
MFE2-12MAT-ESCALA/image|C'=E×C+T=(2-1,15+4)=(1,19)|(2,15)+(-1,4)=(1,19)|C'=(1,19)|C'(1,19)|(1,19)
MFE2-12MAT-ESCALA/area|A=(4×9)/2=18|A=b×h/2=4×9/2=36/2=18|A=\|det(E)\|×3=6×3=18|Área=18|18 u.a.|4×9/2=18
MFE2-10GA-CIRCUNFERENCIA/reduced|x²-4x+4+y²+6y+9=12+4+9 ⇔ (x-2)²+(y+3)²=25|(x-2)²-4+(y+3)²-9-12=0 ⇔ (x-2)²+(y+3)²=25|(x-2)²+(y+3)²=5²|(x-2)²+(y+3)²=25
MFE2-10GA-CIRCUNFERENCIA/centre|C(2,-3)|C=(2,-3)|centro=(2,-3)|(2;-3)|(2, −3)
MFE2-10GA-CIRCUNFERENCIA/radius|r²=25 ⇔ r=5|r=√25=5|r=5|√25=5|r²=25 ⇔ r=±5 ⇔ r=5
MFE2-11FUN-INEQUACAO/reduced|(2x-1)/(x+1)-1≥0 ⇔ (2x-1-(x+1))/(x+1)≥0 ⇔ (x-2)/(x+1)≥0|(x-2)/(x+1)≥0|(2x-1-x-1)/(x+1)≥0 ⇔ (x-2)/(x+1)≥0
MFE2-11FUN-INEQUACAO/solution|x∈]-∞,-1[∪[2,+∞[|S=]-∞,-1[∪[2,+∞[|x<-1 ou x≥2|x<-1 ∨ x>=2|]-∞;-1[∪[2;+∞[
`.trim().split("\n").map(line=>{
  const [step,...answers]=line.split(/(?<!\\)\|/).map(part=>part.replace(/\\\|/g,"|").replace(/\\n/g,"\n"));
  return {itemId:step.split("/")[0],stepId:step.split("/")[1],answers};
});
