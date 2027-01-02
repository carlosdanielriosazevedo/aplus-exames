// Respostas a UMA etapa de Matemática A, escritas com os nomes, as frases e as unidades que um aluno usaria,
// e não com os da resposta-modelo. Inventadas por nós; nenhuma vem de uma prova.
// Uma etapa por linha: item/etapa|resposta|resposta… («\\n» é uma mudança de linha e «\\|» uma barra de
// módulo). Para acrescentar o caso de um testador, basta juntá-lo à linha da etapa.

// Certas: têm de valer a cotação toda da etapa.
export const NATURAL_ANSWERS=String.raw`
CRV2-11CD-MON-STEPS-1/variation|f é decrescente em ]-∞,2[ e crescente em ]2,+∞[|f é decrescente em ]-∞;2] e crescente em [2;+∞[|f decresce em ]-∞,2] e cresce em [2,+∞[|f é crescente em [2,+∞[ e decrescente em ]-∞,2]|f cresce se x>2 e decresce se x<2|decrescente em ]-∞,2[; crescente em ]2,+∞[|decrescente: ]-∞,2]; crescente: [2,+∞[|f é estritamente decrescente em ]-∞,2] e estritamente crescente em [2,+∞[|f decresce até 2 e cresce a partir de 2|f é decrescente para x<2 e crescente para x>2|decrescente ]-inf,2] crescente [2,+inf[|f'(x)<0 se x<2 e f'(x)>0 se x>2, logo f decresce em ]-∞,2] e cresce em [2,+∞[
CRV2-12RAE-STEPS-1/comparison|1,9881 < 2 < 2,0164|1.9881<2<2.0164|1,9881<2 e 2<2,0164|2,0164>2>1,9881|1,41²=1,9881<2<2,0164=1,42²
CRV2-10ELE-DHONDT-STEPS-1/quotientsA|4800; 2400; 1600; 1200|4800, 2400, 1600, 1200|4800, 2400, 1600 e 1200|4800/1=4800; 4800/2=2400; 4800/3=1600; 4800/4=1200|A: 4800, 2400, 1600, 1200|4800 2400 1600 1200|A=4800; 2400; 1600; 1200|4.800; 2.400; 1.600; 1.200
CRV2-10ELE-DHONDT-STEPS-1/ranking|4800(A) > 2800(B) > 2400(A) > 1600(A)|4800, 2800, 2400, 1600|4800 (A), 2800 (B), 2400 (A), 1600 (A)|A 4800, B 2800, A 2400, A 1600|4800A>2800B>2400A>1600A|4800>2800>2400>1600|1.º 4800 (A); 2.º 2800 (B); 3.º 2400 (A); 4.º 1600 (A)
CRV2-10ELE-DHONDT-STEPS-1/allocation|A=3; B=1; C=0|A: 3, B: 1, C: 0|A - 3, B - 1, C - 0|A tem 3 mandatos, B tem 1 e C tem 0|A 3; B 1; C 0|3 para A, 1 para B e 0 para C|A=3 e B=1|A=3, B=1, C=0 mandatos
CRV2-10GS-BAR-STEPS-1/formula|G=((0+6+0)/3, (0+0+3)/3)|G=((0+6+0)/3; (0+0+3)/3)|((0+6+0)/3,(0+0+3)/3)|G((0+6+0)/3,(0+0+3)/3)|xG=(0+6+0)/3 e yG=(0+0+3)/3|G=(6/3,3/3)|xG=(0+6+0)/3; yG=(0+0+3)/3
CRV2-10GS-BAR-STEPS-1/point|G=(2,1)|G(2,1)|(2,1)|G = (2; 1)|G=((0+6+0)/3,(0+0+3)/3)=(2,1)|G=(2;1)|G = (2, 1)|G→(2,1)
CRV2-12MAT-PROD-STEPS-1/row1|(4,4)|[4 4]|4 4|(4; 4)|[4, 4]|4, 4|(1×2+2×1, 1×0+2×2)=(4,4)|4 e 4|L1=(4,4)|4;4|(4;4)
CRV2-12MAT-PROD-STEPS-1/row2|(10,8)|[10 8]|10 8|(10; 8)|10, 8|L2=(10,8)|(3×2+4×1, 3×0+4×2)=(10,8)|[10,8]
CRV2-12MAT-PROD-STEPS-1/product|AB=[[4,4],[10,8]]|[[4,4],[10,8]]|[4 4; 10 8]|AB=[4 4; 10 8]|4 4\n10 8|[4,4]\n[10,8]|AB=(4 4; 10 8)|AB=((4,4),(10,8))|(4,4);(10,8)
CRV2-10FUN-MOD-STEPS-1/vertex|V(2,-1)|V=(2,-1)|(2;-1)|V(2; -1)|vértice (2,-1)|x=2 e y=-1|V = (2, −1)|V(2,−1)|(2,-1)|V(2;-1)|vértice=(2,−1)|V → (2,-1)
CRV2-11CD-TAN-STEPS-1/derivative|f'(x)=2x|2x|(x²)'=2x|y'=2x|f'(x)=2×x|f'(x)=(x²)'=2x|f’(x)=2x
CRV2-12EXPL-LOG-STEPS-1/domain|x-1>0 ⇔ x>1|x>1|x-1>0|D=]1,+∞[|]1,+∞[|x ∈ ]1,+∞[|x>1, logo D=]1,+∞[|Df=]1,+∞[|D={x∈ℝ: x-1>0}=]1,+∞[|x - 1 > 0, x > 1
CRV2-11TRIG-MOD-STEPS-1/model|tg(45°)=h/20|tan 45°=h/20|tg45°=h/20|tg 45 = h/20|h=20×tg 45°|h/20=tg(45°)|tg(45º)=h/20|20 tg 45°=h|tg 45° = altura/20
CRV2-12CPLX-POW-STEPS-1/trig|z³=8(cos(π/2)+i sen(π/2))|8(cos(π/2)+i sin(π/2))|z³=8cis(π/2)|8 cis(π/2)|z³=2³(cos(3π/6)+i sen(3π/6))=8(cos(π/2)+i sen(π/2))|8e^(iπ/2)|z³=8e^(iπ/2)
CRV2-11FUN-RUFFINI-STEPS-1/factorization|(x+1)(x-2)(x-3)|x+1; x-2; x-3|x+1, x-2, x-3\|P(x)=(x-2)(x+1)(x-3)|x-2, x+1 e x-3|(x-2)(x+1)(x-3)\|P(x)=(x-2)(x²-2x-3)=(x-2)(x-3)(x+1)
CRV2-11CD-TV-STEPS-1/substitution|s'(2)=2×2+3|2×2+3|2·2+3|s'(2)=2(2)+3|s'(2)=4+3|v(2)=2×2+3|s’(2)=2×2+3|v(2)=4+3|v=2×2+3
CRV2-12IE-IC-STEPS-1/interval|[47,53]|[47;53]|]47,53[|IC=[47,53]|47<μ<53|[50-3,50+3]=[47,53]|IC(95%)=[47,53]|entre 47 e 53|]47;53[|IC=]47,53[|IC95%=[47;53]|(47;53)|IC = [50-3;50+3] = [47;53]
CRV2-10FUN-MOD-STEPS-1/zeros|x=1 ou x=3|x=1 ∨ x=3|{1,3}|1 e 3|x=3 e x=1|Z={1,3}|S={1;3}|os zeros são 1 e 3|x=3 ou x=1|x=1 v x=3|S={1,3}|x=3 ∨ x=1|zeros: 1 e 3|x=1 e x=3|1; 3
CRV2-10FUN-STEPS-1/conclusion|O zero de f é 4|O zero da função é 4.|f tem um zero em x=4|4 é o zero de f|A raiz é 4|O gráfico de f interseta o eixo Ox no ponto de abcissa 4|Logo, f(4)=0, portanto 4 é o zero da função|x=4 é o zero da função f|o zero e 4|Zero: 4|A função anula-se em x=4|f anula-se para x=4|4 é zero de f|O valor de x que anula f é 4|o zero da funçao é quatro|Como f(4)=0, o zero da função é 4|A função tem um único zero, que é 4|Conclui-se que x=4 é zero de f|O zero é x=4, ou seja, f(4)=0|4 é a raiz da equação, logo é o zero de f|f tem zero em 4
CRV2-10GA-STEPS-1/conclusion|O declive é a variação de y a dividir pela variação de x|m=Δy/Δx|O declive é o quociente entre a diferença das ordenadas e a diferença das abcissas|Porque o declive é Δy sobre Δx|O declive calcula-se dividindo a variação das ordenadas pela das abcissas|o declive é a variaçao do y sobre a variaçao do x|Dividi Δy por Δx|m = Δy : Δx|O declive obtém-se dividindo a diferença das ordenadas pela diferença das abcissas|Porque o declive mede quanto varia y por cada unidade de x|é o quociente entre y2-y1 e x2-x1|O declive de uma reta é dado por Δy/Δx|Para saber o declive divide-se a variação em y pela variação em x|dividi a variação vertical pela horizontal|m=(yB-yA)/(xB-xA)|O declive é a razão entre a variação das ordenadas e das abcissas|porque m = variação de y / variação de x
CRV2-11CONT-STEPS-1/model|A ordem não interessa|Porque a ordem não importa|Porque a ordem de escolha dos alunos é irrelevante|Uso combinações porque não interessa a ordem|Porque não há ordem|Como a ordem dos alunos não conta, são combinações|porque escolher A e B é o mesmo que escolher B e A|pq a ordem nao interessa|A ordem pela qual se escolhem não interessa|Porque a ordem não é relevante|nao importa a ordem|Numa comissão a ordem não conta|Não é importante a ordem dos alunos|a ordem n interessa|não interessa quem é escolhido primeiro|Porque a comissão {A,B} é igual à comissão {B,A}|Uso combinações porque a ordem por que são escolhidos os alunos não importa|A ordem é indiferente|Não interessa a ordem de escolha|são combinações pois a ordem não é tida em conta|trata-se de subconjuntos, em que a ordem não interessa
CRV2-12FCONT-STEPS-1/conclusion|lim = 3+3 = 6|Como a função x+3 é contínua, o limite é 3+3=6|Substituindo x por 3, obtém-se 6|lim(x→3) (x+3)=6|O limite quando x tende para 3 é 6, porque x+3 é contínua em 3|O limite é 6, porque 3+3=6|Como x+3 tende para 6 quando x tende para 3, o limite é 6|Quando x→3, x+3→6|substituo x por 3 e dá 6|3+3=6|o limite é igual a 6 por continuidade|lim(x→3)(x+3)=3+3=6|O limite é 6 porque a função x+3 é contínua em x=3|lim x→3 (x+3) = 3+3 = 6|Como a função simplificada é contínua, basta substituir x por 3: 3+3=6|logo o limite é 6, substituindo x por 3 em x+3|3+3 dá 6, que é o limite|O limite dá 6 porque se pode substituir o x por 3
CRV2-10FIN-STEPS-1/conclusion|Ao fim de um ano tem 1050 €|O capital é 1050 euros|O capital final é 1050€|Passado um ano, o capital é de 1050 €|Terá 1050 euros|A Ana fica com 1050 €|1050 €|O capital acumulado é 1050 €|ao fim de 1 ano o montante é 1050€|Montante = 1050 €|No fim do ano, terá 1050 € na conta|O montante obtido é de 1050 €|C = 1050 €|Fica com 1 050 €|O montante é 1.050 €|1050 euros|O montante ao fim de um ano é 1000+50=1050 €|Depois de um ano, o montante será 1050€|Ao fim de um ano, o capital acumulado é 1050 €, sendo 50 € de juros|No final tem 1050 euros|R: 1050 €|O total é de 1050 €
CRV2-11PE-STEPS-1/conclusion|Não são perpendiculares|Os vetores não são perpendiculares|Como o produto escalar é diferente de zero, os vetores não são perpendiculares|O produto escalar é 2, logo não são perpendiculares|Não são perpendiculares porque u·v≠0|nao sao perpendiculares|Não, porque 2≠0|Não são perpendiculares, porque o produto escalar não é nulo|Os vetores não são perpendiculares, visto que u·v=2|Como u.v≠0, não são perpendiculares|Não são, porque o produto escalar não é 0|Como o produto escalar é 2, que é diferente de 0, os vetores não são perpendiculares|u e v não são perpendiculares|Não, os vetores não são perpendiculares|O produto escalar não é zero, por isso não são perpendiculares|u·v=2≠0, logo u e v não são perpendiculares|Não são ortogonais
CRV2-12PROB-STEPS-1/conclusion|Casos favoráveis a dividir pelos casos possíveis|Pela regra de Laplace, P=3/5|A probabilidade é o número de casos favoráveis sobre o número de casos possíveis|Há 3 bolas vermelhas em 5, por isso P=3/5|Regra de Laplace: casos favoráveis/casos possíveis|Porque são equiprováveis e há 3 vermelhas em 5 bolas|nº de casos favoráveis / nº de casos possíveis|3 favoráveis em 5 possíveis|É o quociente entre favoráveis e possíveis|casos favoraveis sobre casos possiveis|Divido os casos favoráveis (3) pelos possíveis (5)|P = casos favoráveis/casos possíveis = 3/5|Como as bolas são equiprováveis, a probabilidade é 3/5|casos favoráveis: 3; casos possíveis: 5; P=3/5|Há 5 casos possíveis e 3 favoráveis, logo P=3/5|Usei a regra de Laplace: 3 casos favoráveis em 5 possíveis|A probabilidade de sair vermelha é 3/5, pela lei de Laplace|Dividi o número de bolas vermelhas pelo número total de bolas
CRV2-10FUN-EXT-STEPS-1/conclusion|O mínimo é -3 em x=2|f tem mínimo -3 para x=2|O valor mínimo da função é -3 e é atingido para x=2|A função tem um mínimo absoluto igual a -3, em x = 2|f tem um mínimo em x=2, de valor -3|O mínimo é -3 e ocorre em x=2|f tem um mínimo de -3 quando x=2|Mínimo -3, em x=2|o minimo da funçao é -3 e atinge-se no ponto de abcissa 2|f(2)=-3 é o mínimo de f|-3 é o mínimo, para x=2|mínimo absoluto: -3; minimizante: 2|A função f tem um mínimo absoluto em x=2 e esse mínimo é -3|Como a concavidade é voltada para cima, f tem mínimo -3 em x=2|O mínimo, -3, é atingido quando x=2|f(x)≥-3, logo o mínimo é -3, para x=2|O vértice é (2,-3), por isso o mínimo é -3 em x=2|O mínimo é igual a -3 e a abcissa é 2
CRV2-11CD-MON-STEPS-1/extreme|f tem um mínimo em x=2 que é -4|O mínimo é -4 em x=2|A função tem mínimo absoluto -4 para x=2|f tem um mínimo igual a -4 em x=2|mínimo: f(2)=-4|f(2)=-4 é mínimo|O mínimo de f é -4, atingido em x=2|mínimo -4 em x=2|f tem mínimo absoluto f(2)=-4|Tem um mínimo no ponto (2,-4)|O extremo é um mínimo: -4, em x=2|minimo relativo -4 para x=2|O mínimo é f(2)=-4|2 é minimizante e o mínimo é -4|f tem um mínimo absoluto em x=2, f(2)=-4|O mínimo absoluto é -4 e o minimizante é 2|Em x=2 a função tem um mínimo igual a -4|f atinge o mínimo -4 em 2|O mínimo de f é f(2)=2²-4×2=-4|Há um mínimo em (2, -4)
CRV2-12RAE-STEPS-1/conclusion|1,41 < √2 < 1,42|√2 está entre 1,41 e 1,42|Logo √2 ∈ ]1,41; 1,42[|A raiz de 2 está entre 1,41 e 1,42|Portanto, 1,41<√2<1,42|Como 1,9881<2<2,0164, então 1,41<√2<1,42|raiz de 2 está entre 1,41 e 1,42|√2∈]1,41;1,42[|1,41<√2<1,42, c.q.d.|Logo √2 pertence ao intervalo ]1,41;1,42[|Assim, √2 pertence a ]1,41;1,42[|√2 fica entre 1,41 e 1,42|1.41<√2<1.42|Como 1,41²<2<1,42², temos 1,41<√2<1,42|√2 é maior que 1,41 e menor que 1,42|√2 está no intervalo ]1,41;1,42[|Logo, √2 encontra-se entre 1,41 e 1,42|sqrt(2) está entre 1,41 e 1,42
CRV2-12IE-IC-STEPS-1/interpretation|Temos 95% de confiança de que a média está entre 47 e 53|Com uma confiança de 95%, a média da população está entre 47 e 53|A média populacional pertence ao intervalo [47,53] com 95% de confiança|Há 95% de confiança que o intervalo [47;53] contém a média populacional|Com 95% de confiança, µ está entre 47 e 53|Podemos afirmar com 95% de confiança que a média da população está entre 47 e 53|a media da populaçao esta entre 47 e 53 com 95% de confiança|Estamos 95% confiantes de que a média populacional está entre 47 e 53|Em 95% das amostras o intervalo contém a média|Temos uma confiança de 95% em que μ pertence a [47;53]|A média populacional está entre 47 e 53 com um grau de confiança de 95%|Com uma confiança de 95 %, podemos dizer que o valor médio da população está entre 47 e 53|Temos 95% de confiança que μ∈[47;53]|Se fizermos muitas amostras, 95% dos intervalos vão conter a média da população|Com 95% de confiança, a média populacional pertence ao intervalo [47;53]
CRV2-12MAT-PROD-STEPS-1/order|A multiplicação de matrizes não é comutativa|AB≠BA|Porque o produto de matrizes não é comutativo|A ordem importa porque a multiplicação de matrizes não é comutativa|AB é diferente de BA|Trocar a ordem das matrizes muda o resultado|porque nao é comutativo|Não se pode trocar porque AB≠BA|a multiplicaçao de matrizes nao é comutativa|AB não é igual a BA|o produto muda se trocarmos a ordem|BA≠AB|Porque BA dá outra matriz|Não é comutativo|Porque a multiplicação de matrizes, em geral, não é comutativa|Porque se trocarmos a ordem obtemos uma matriz diferente|AB e BA são diferentes|A×B≠B×A|Não se deve trocar porque o produto de matrizes não é comutativo|BA=[[2,4],[7,10]], que é diferente de AB
CRV2-12CPLX-TRIG-STEPS-1/quadrant|2.º quadrante|segundo quadrante|Está no 2.º quadrante|2ºQ|O afixo está no segundo quadrante|Pertence ao 2º quadrante porque a parte real é negativa e a imaginária positiva|2Q|II quadrante|2º quadrante|2 quadrante|segundo|2.º Q|Está no 2º Q|No segundo quadrante, porque x<0 e y>0|quadrante 2|O ponto está no 2.º quadrante|Como a parte real é negativa e a parte imaginária é positiva, é o segundo quadrante|2.º quadrante, pois -1<0 e √3>0|é do 2º Q|z está no segundo quadrante
CRV2-12EXPL-LOG-STEPS-1/check|9>1, logo x=9 é solução|Como 9 > 1, S = {9}|x=9 pertence ao domínio, logo S={9}|9 é maior do que 1, por isso a solução é 9|9∈]1,+∞[, logo C.S.={9}|A solução é 9 porque 9>1|9>1 logo S={9}|S={9} porque 9>1|9 > 1 então a solução é x=9|x=9 é solução porque 9>1|Como 9 pertence ao domínio, S={9}|x=9 verifica a condição x>1, logo S={9}|S = {9}, pois 9 ∈ ]1,+∞[|Como 9 satisfaz a condição x>1, S={9}|9>1, por isso S={9}|9 > 1 ✓ S = {9}|x=9 respeita o domínio, S={9}|9 está no domínio, logo a solução é 9|Verifica-se que 9>1, logo o conjunto-solução é {9}
CRV2-11CONT-PERM-STEPS-1/block|A e B ficam juntos e contam como um só|Considera-se AB como um bloco|A e B são tratados como um único elemento|Juntam-se A e B num bloco|AB forma um bloco|O par AB conta como um objeto|A e B juntos formam um bloco só|A e B são um bloco|trato o A e o B como se fossem um só livro|Junto A e B e conto como 1 livro|AB é um bloco|A e B contam como um único livro|Os livros A e B formam um bloco|bloco AB|A e B, juntos, formam um bloco|Os dois livros contam como um|Considero A e B como um só|Ato os livros A e B e trato-os como um objeto|Agrupo A e B|A e B são colados e contam como um livro
CRV2-11TRIG-MOD-STEPS-1/ratio|tangente|tg|Tangente, porque tenho o cateto oposto e o adjacente|Uso a tangente|tan(45°)|A tangente, pois relaciona a altura com a distância à base|tg α = cateto oposto / cateto adjacente|Usa-se a tangente|Tangente|a tangente|tg(α)|tangente do ângulo|tg 45° = CO/CA|Usei a tangente porque sei o cateto adjacente e quero o oposto|TAN|tangente = oposto/adjacente|Usa-se a tangente porque temos o cateto adjacente e queremos o oposto|tangente (cateto oposto/cateto adjacente)|tg 45°|a razão é a tangente do ângulo|Tg|tan = oposto / adjacente
CRV2-12PROB-COND-STEPS-1/events|18 praticam desporto e 6 fazem ambas|Desporto: 18; desporto e música: 6|Dos 18 alunos do desporto, 6 estudam música|Há 18 que praticam desporto e 6 que fazem as duas|#D=18 e #(M∩D)=6|18 praticam desporto, 6 praticam desporto e estudam música|P(D)=18/30 e P(M∩D)=6/30|D: 18, M∩D: 6|18 praticam desporto e, desses, 6 estudam música|n(D)=18 e n(M∩D)=6|Praticam desporto 18 alunos e 6 fazem ambas as atividades|Dos 18 que fazem desporto, 6 fazem ambas|18 no desporto; 6 em ambas|casos possíveis: 18; favoráveis: 6|O universo passa a ser os 18 alunos que praticam desporto; desses, 6 estudam música|Há 18 alunos que praticam desporto, dos quais 6 estudam música|18 alunos no desporto e 6 na interseção|Desporto = 18, ambas = 6|P(D)=18/30; P(M∩D)=6/30|6 dos 18 alunos que praticam desporto também estudam música
CRV2-10FUN-STEPS-1/value|x=4|zero=4|3x=12 ⇔ x=4|x₀=4
CRV2-10GA-STEPS-1/deltaY|yB−yA=4−2=2|yB-yA=2|4-2=2|dy=2|delta y=2|variação das ordenadas=2|y_B-y_A=2|y2-y1=2|Δy = 2|△y=2|∆y=2
CRV2-10GA-STEPS-1/deltaX|xB−xA=5−1=4|xB-xA=4|5-1=4|dx=4|Δx = 5 - 1 = 4|∆x=4
CRV2-10GA-STEPS-1/slope|declive=1/2|a=1/2|m=2/4=1/2|Δy/Δx=2/4=1/2|Δy/Δx=1/2|2/4=1/2|m=Δy/Δx=2/4=1/2|m=Δy/Δx=1/2|mAB=1/2|m_AB=2/4
CRV2-11CD-STEPS-1/value|f'(2)=10|f’(2)=10|f´(2)=10|f‘(2)=10|f ' (2) = 10|f'(2)=12-2=10|y'=10|f’(2)=3×4−2=10|derivada=10|m=10
CRV2-11CD-STEPS-1/derivative|f’(x)=3x²−2|f´(x)=3x²-2|y'=3x²−2|f'=3x²-2|(x³−2x)'=3x²−2|df/dx=3x²−2
CRV2-11CD-STEPS-1/substitution|f’(2)=3×2²−2|f´(2)=3(2)²-2|f'(2)=3.2²-2
CRV2-11CONT-STEPS-1/expression|⁵C₂|5C2|C(5,2)|5C2=10|⁵C₂=10|(5×4)/2|5!/(2!3!)|5×4/2=10|n=5C2
CRV2-11CONT-STEPS-1/value|C(5,2)=10|⁵C₂=10|5C2=10|n=10|comissões=10|10 comissões|Número de comissões=10|total=10|número de comissões: 10
CRV2-12FCONT-STEPS-1/factorization|x²−9=(x−3)(x+3)|(x+3)(x-3)|(x-3)*(x+3)
CRV2-12FCONT-STEPS-1/simplification|f(x)=x+3|(x²−9)/(x−3)=x+3|x+3|lim(x+3)|lim x→3 (x+3)
CRV2-12INT-STEPS-1/value|∫₀¹ x dx=1/2|I=1/2|A=1/2|integral=1/2|F(1)-F(0)=1/2|0,5|1/2-0=1/2|=1/2|Área=1/2
CRV2-12INT-STEPS-1/barrow|F(1)-F(0)|[x²/2]₀¹|[x²/2]₀¹=1/2-0|1²/2−0²/2|F(1)−F(0)=1/2−0|1/2-0/2
CRV2-10FIN-STEPS-1/interest|J=50 €|juro=50|juros=50€|juros = 1000×0,05=50|J=1000×0,05=50€|1000×5%=50|5% de 1000=50|50 euros|1000×5/100=50|j=50|Juro: 50 €
CRV2-10FIN-STEPS-1/capital|C=1050|M=1050|montante=1050€|capital=1050|Cf=1050|C1=1050|1000+50=1050|Montante = 1000 + 50 = 1050 €|C₁=1050|1000×1,05=1050|M=1000+50=1050|capital final=1050|capital acumulado=1050 €
CRV2-10EST-STEPS-1/sum|soma=16|S=16|Σx=16|2+4+4+6=16|total=16|∑xi=16|Soma dos valores = 16|soma dos valores: 16
CRV2-10EST-STEPS-1/count|n=4|N=4|número de observações=4|total de valores=4|4 observações|4 valores|n.º de observações=4|nº de observações = 4|observações=4|nº de valores=4
CRV2-10EST-STEPS-1/mean|x̄=4|média=4|M=4|m=4|16/4=4|Média = 16/4 = 4|X̅=4|µ=4|μ=4|x̅ = 16/4 = 4|media=4|Média: 4|16:4=4
CRV2-11TRIG-STEPS-1/reference|α=π/6|x=π/6|x₁=π/6|arcsen(1/2)=π/6|sen(π/6)=1/2|θ=π/6|sin⁻¹(1/2)=π/6|x1=π/6
CRV2-11TRIG-STEPS-1/second|x=5π/6|x₂=5π/6|π−π/6=5π/6|x=π−π/6=5π/6|x2=5π/6
CRV2-11PE-STEPS-1/expression|u·v=2×3+(−1)×4|(2,−1)·(3,4)=2×3+(−1)×4|u.v=2×3+(-1)×4|6-4|2×3-1×4|u·v=2×3−4|u•v=2×3+(-1)×4
CRV2-11PE-STEPS-1/value|u·v=2|u.v=2|u⋅v=2|produto escalar=2|uv=2|u*v=2|u•v=2|6-4=2|u·v=6−4=2|u∙v=2|(2,-1)·(3,4)=2|u x v=2|u×v=2
CRV2-11SUC-STEPS-1/formula|un=3+2(n-1)|u_n=3+(n-1)×2|Un=3+2(n-1)|u(n)=3+2(n-1)|uₙ=u₁+(n−1)r=3+2(n−1)|un=2n+1|uₙ=3+(n−1)2
CRV2-11SUC-STEPS-1/substitution|u₁₀=3+2×9|u10=3+(10-1)×2|u_10=3+2(10-1)|u₁₀=2×10+1|3+9×2|U10=3+2(10-1)
CRV2-11SUC-STEPS-1/value|u10=21|u_10=21|u(10)=21|U10=21|a10=21|u₁₀=3+18=21|3+18=21|10.º termo=21|10º termo = 21
CRV2-12CPLX-STEPS-1/real|a=3|Re=3|Re(z)=3|2+1=3|parte real=3|x=3|parte real: 3|ℜ=3
CRV2-12CPLX-STEPS-1/imaginary|b=-2|Im=-2|Im(z)=−2|1-3=-2|i-3i=-2i|-2i|parte imaginária=-2|y=-2|1+(−3)=−2
CRV2-12CPLX-STEPS-1/result|z=3-2i|z₁+z₂=3−2i|(2+i)+(1-3i)=3-2i|3-2i|3+(-2)i|-2i+3|w=3-2i
CRV2-12PROB-STEPS-1/favourable|3|favoráveis=3|casos favoráveis=3|CF=3|cf=3|n(V)=3|#V=3|3 bolas vermelhas|vermelhas=3|3 vermelhas|3 bolas|número de casos favoráveis=3|nº casos favoráveis=3|n.º de casos favoráveis: 3
CRV2-12PROB-STEPS-1/possible|5|possíveis=5|casos possíveis=5|CP=5|3+2=5|5 bolas|total=5|n=5|cp=5|número de casos possíveis=5|#Ω=5|total de bolas=5|n(Ω)=5|n.º de casos possíveis: 5
CRV2-12PROB-STEPS-1/probability|P=3/5|P(V)=3/5|P(vermelha)=3/5|p=3/5|P(A)=3/5|P(sair vermelha)=3/5|60%|0,6|P("vermelha")=3/5|P(bola vermelha)=3/5|p(V)=3/5|probabilidade=3/5|P(«vermelha»)=3/5|P(V)=3/5=0,6|P(V)=0,6|P(V)=60%
CRV2-10FUN-EXT-STEPS-1/form|f(x)=(x-2)²-3|f(x)=(x−2)^2−3|f(x)=x²−4x+4−4+1=(x−2)²−3
CRV2-10FUN-EXT-STEPS-1/abscissa|x=2|xv=2|h=2|p=2|xᵥ=2|x_v=2|x-2=0 ⇔ x=2|abcissa=2|V(2,-3)|-b/2a=2|-b/(2a)=4/2=2|xV=2
CRV2-10FUN-EXT-STEPS-1/minimum|f(2)=-3|y=-3|mínimo=-3|k=−3|q=-3|yv=-3|min=-3|mínimo absoluto=-3|f(2)=4-8+1=-3|mínimo: -3|minimo=-3|yᵥ=-3|y_v=-3|yV=-3|valor mínimo=-3
CRV2-10GA-VET-STEPS-1/dx|4-1=3|xB-xA=3|Δx=3|xB−xA=4−1=3|x=3|dx=3
CRV2-10GA-VET-STEPS-1/dy|6-2=4|yB-yA=4|Δy=4|y=4
CRV2-10GA-VET-STEPS-1/vector|B-A=(3,4)|(3,4)|→AB=(3,4)|vetor AB=(3,4)|B−A=(4−1,6−2)=(3,4)|AB⃗=(3,4)|u=(3,4)|AB(3,4)|AB→=(3,4)|AB = (4,6)-(1,2) = (3,4)
CRV2-10GA-VET-STEPS-1/length|‖AB‖=5|\|\|AB\|\|=5|AB=5|d(A,B)=5|d=5|norma=5|comprimento=5|√(3²+4²)=5|‖AB‖=√(3²+4²)=√25=5|\|\|AB\|\|=√(9+16)=5|d=√(3²+4²)=5|c=5|\|\|AB→\|\|=5|norma de AB=5
CRV2-11CD-MON-STEPS-1/derivative|f’(x)=2x−4|f'=2x-4|y'=2x−4
CRV2-11CD-MON-STEPS-1/critical|x=2|2x-4=0 ⇔ x=2|zero=2|f'(x)=0 ⇔ x=2|f'(2)=0|f’(x)=0 ⇔ 2x−4=0 ⇔ x=2
CRV2-12FCD-CHAIN-STEPS-1/inner|u=x²+1|x²+1|u(x)=x²+1|g(x)=x²+1|h(x)=x²+1
CRV2-12FCD-CHAIN-STEPS-1/outer|3u²|g'(u)=3u²|g’(u)=3u²|(u³)'=3u²|y'=3u²
CRV2-12FCD-CHAIN-STEPS-1/innerDerivative|u'=2x|u’=2x|u'(x)=2x|2x|(x²+1)'=2x|du/dx=2x|g'(x)=2x
CRV2-12FCD-CHAIN-STEPS-1/result|f'(x)=3(x²+1)²×2x|f’(x)=6x(x²+1)²|3(x²+1)²·2x|f'(x)=3(x²+1)²(2x)|f'(x)=2x×3(x²+1)²=6x(x²+1)²
CRV2-12FCONT-ASS-STEPS-1/excluded|x=3|x−3=0 ⇔ x=3|3|zero=3|x-3=0 <=> x=3
CRV2-12FCONT-ASS-STEPS-1/vertical|x=3|A.V.: x=3|AV: x=3|AV x=3|reta x=3|assíntota vertical: x=3
CRV2-12FCONT-ASS-STEPS-1/ratio|2/1=2|m=2|b=2|lim f(x)=2|lim=2|2|k=2|lim f(x)=2/1=2|lim 2x/x=2|lim (2x+1)/(x-3)=2
CRV2-12FCONT-ASS-STEPS-1/horizontal|y=2|A.H.: y=2|AH: y=2|AH y=2|reta y=2|assíntota horizontal: y=2
CRV2-12RAE-STEPS-1/lower|1,41^2=1,9881|1,41×1,41=1,9881|1.9881|1,41*1,41=1,9881|(1,41)²=1,9881|a=1,9881
CRV2-12RAE-STEPS-1/upper|1,42^2=2,0164|1,42×1,42=2,0164|2.0164
CRV2-12INT-AREA-STEPS-1/integral|A=∫₀² x dx|∫₀²xdx|∫02 x dx|∫(0,2) x dx|∫_0^2 x dx|A=∫_0^2 xdx
CRV2-12INT-AREA-STEPS-1/barrow|F(2)-F(0)|[x²/2]₀²|[x²/2]₀²=4/2−0|4/2-0/2|F(2)−F(0)=2−0|2²/2-0
CRV2-12INT-AREA-STEPS-1/area|A=2|área=2|Área=2 u.a.|I=2|∫₀² x dx=2|4/2=2|A=2-0=2|2 u.a.|A=2 u²|area = 2|Área: 2
CRV2-12CPLX-MOD-STEPS-1/squares|3²+4²|9+16|\|z\|²=9+16|3^2+(-4)^2|a²+b²=3²+(−4)²|√(3²+(−4)²)|√(9+16)
CRV2-12CPLX-MOD-STEPS-1/sum|25|9+16=25|3²+4²=25|soma=25|a²+b²=25|=25
CRV2-12CPLX-MOD-STEPS-1/root|√25=5|√(25)=5|5|sqrt(25)=5|√(9+16)=5|√(9+16)=√25=5
CRV2-12CPLX-MOD-STEPS-1/modulus|r=5|ρ=5|módulo=5|√25=5|ǀzǀ=5|modulo de z=5|módulo de z: 5|‖z‖=5|\|\|z\|\|=5|mod z=5
CRV2-10GS-BAR-STEPS-1/xg|x=2|(0+6+0)/3=2|Gx=2|abcissa=2|6/3=2|xG=6/3=2|x_G=2|abcissa de G=2
CRV2-10GS-BAR-STEPS-1/yg|y=1|(0+0+3)/3=1|Gy=1|ordenada=1|3/3=1
CRV2-11FUN-RUFFINI-STEPS-1/verification|2³−4×2²+2+6=0|P(2)=2³-4×2²+2+6=0|8-16+2+6=0|P(2)=8−16+8=0
CRV2-11FUN-RUFFINI-STEPS-1/quotient|Q(x)=x²−2x−3|x²-2x-3|q(x)=x²-2x-3|quociente=x²-2x-3|P(x)=(x−2)(x²−2x−3)|C(x)=x²-2x-3|P(x)/(x-2)=x²-2x-3
CRV2-12IE-IC-STEPS-1/lower|LI=47|50-3=47|a=47|limite inferior=47|Li=47|x̄−E=47|LI=50−3=47|inferior=47|linf=47|min=47
CRV2-12IE-IC-STEPS-1/upper|LS=53|50+3=53|b=53|limite superior=53|Ls=53|superior=53
CRV2-10FUN-AFIM-STEPS-1/model|C(x)=4+1,5x|C(x)=1,5x+4|C=1,5x+4|y=1,5x+4|C(x)=1,50x+4|f(x)=1,5x+4|C(x) = 4 + 1,50×x
CRV2-10FUN-AFIM-STEPS-1/substitution|C(10)=4+15|C(10)=1,5×10+4|4+1,5×10|C(10)=1,50×10+4|C=4+1,5×10
CRV2-10FUN-AFIM-STEPS-1/value|C(10)=19|C=19|19€|preço=19|custo=19€|P=19|4+15=19|19 euros|C(10)=19 €|C(10)=15+4=19€|Preço: 19 €|y=19
CRV2-10GA-DIST-STEPS-1/dx|3-(-1)=4|xB-xA=4|Δx=4|3+1=4|Δx=3−(−1)=4
CRV2-10GA-DIST-STEPS-1/formula|d=√(4²+3²)|√(16+9)|d(A,B)=√(4²+3²)|√((3+1)²+(5-2)²)|AB=√(4^2+3^2)|dist=√(4²+3²)|‖AB‖=√(4²+3²)|D=√(4²+3²)|AB²=4²+3²
CRV2-10GA-DIST-STEPS-1/distance|d=5|d(A,B)=5|‖AB‖=5|distância=5|D=5|dist=5|dAB=5|d_AB=5|d(AB)=5|√25=5|AB=√25=5|\|\|AB\|\|=5|[AB]=5|distância AB=5|d=√(16+9)=√25=5
CRV2-11CD-TV-STEPS-1/derivative|s’(t)=2t+3|v(t)=2t+3|v(t)=s'(t)=2t+3|s'=2t+3|v=2t+3
CRV2-11CD-TV-STEPS-1/velocity|v(2)=7 m/s|v=7|velocidade=7|s'(2)=7|v(2)=7|s’(2)=7 m/s|v(2)=4+3=7|v=7m/s|velocidade: 7 m/s|velocidade instantânea=7 m/s|vi=7
CRV2-12EXPL-MOD-STEPS-1/substitution|P(5)=1000×1,07^5|1000×1,07⁵|P(5) = 1000 × 1.07^5|P=1000×1,07⁵
CRV2-12EXPL-MOD-STEPS-1/raw|P(5)=1402,5517307|1402,55|P(5)=1402,55|P(5)≈1402,55|1402,5517|P=1402,55|1402,552|1402,6|P(5)=1402,55173
CRV2-12EXPL-MOD-STEPS-1/rounded|1403|P(5)=1403|P(5)≈1403|≈1403|1403 indivíduos|1403 habitantes|P=1403|P≈1403|aproximadamente 1403|população=1403
CRV2-10FUN-MOD-STEPS-1/equation|\|x−2\|−1=0|\|x-2\|=1|f(x)=0 ⇔ \|x−2\|=1|\|x-2\|-1=0 ⇔ \|x-2\|=1
CRV2-11CD-TAN-STEPS-1/point|(1,1)|P(1,1)|f(1)=1|T(1,1)|(1;1)|(1,f(1))=(1,1)|A(1,1)
CRV2-11CD-TAN-STEPS-1/slope|f'(1)=2|declive=2|mt=2|2×1=2|a=2|f’(1)=2|m=f'(1)=2|m=2×1=2|f'(1)=2×1=2|mₜ=2|m_t=2
CRV2-11CD-TAN-STEPS-1/line|y=2x-1|y-1=2(x-1)|t: y=2x-1|y=2(x-1)+1|r: y=2x−1|y=-1+2x|2x-y-1=0
CRV2-12CPLX-TRIG-STEPS-1/modulus|ρ=2|r=2|√(1+3)=2|√4=2|2|\|z\|=√((−1)²+(√3)²)=2|módulo=2
CRV2-12CPLX-TRIG-STEPS-1/argument|θ=2π/3|2π/3|α=2π/3|Arg(z)=2π/3|π−π/3=2π/3|argumento=2π/3|arg z=2π/3|φ=2π/3
CRV2-12CPLX-TRIG-STEPS-1/trig|2cis(2π/3)|z=2cis(2π/3)|2(cos(2π/3)+isen(2π/3))|2e^(i2π/3)|z=2e^(2πi/3)|2 cis 2π/3|z=2(cos 2π/3 + i sen 2π/3)
CRV2-10GA-LG-STEPS-1/radius|CP=5|d(C,P)=5|raio=5|R=5|√(3²+4²)=5|r=√25=5|r²=25 ⇔ r=5|‖CP‖=5|\|\|CP\|\|=5|PC=5|d=5|r = √(3² + 4²) = 5
CRV2-10GA-LG-STEPS-1/equation|(x-2)²+(y+1)²=5²|(x−2)²+(y−(−1))²=25|(y+1)²+(x-2)²=25|(x-2)^2+(y+1)^2=25
CRV2-11CONT-PERM-STEPS-1/objects|4|n=4|4 objetos|1+3=4|3+1=4|objetos=4|5-1=4|4 elementos|número de objetos=4
CRV2-11CONT-PERM-STEPS-1/orders|P4=24|4×3×2×1=24|24|4!|P₄=4!=24|4!=4×3×2×1=24|⁴A₄=24|4A4=24|P₄=24
CRV2-11CONT-PERM-STEPS-1/internal|2!=2|2|AB ou BA=2|2 ordens|P₂=2|2!|AB e BA: 2|2×1=2|P2=2!=2|n=2
CRV2-11CONT-PERM-STEPS-1/total|2×24=48|24×2=48|48|total=48|4!×2!=48|N=48|48 maneiras|48 formas|4!×2=48|n=48|T=48|2!×4!=48|48 ordenações|número total=48|2!4!=48
CRV2-11TRIG-MOD-STEPS-1/value|tg(45°)=1|tg45=1|tan(45°)=1|1|tg 45° = 1|tg(45º)=1|tan45°=1|sen45/cos45=1
CRV2-11TRIG-MOD-STEPS-1/height|20 m|h=20m|altura=20|h=20×1=20|x=20|altura = 20 m|h/20=1 ⇔ h=20|1=h/20 ⇔ h=20|h = 20 metros|Altura: 20 m|a=20|altura da torre = 20 m
CRV2-12CPLX-POW-STEPS-1/modulus|2³=8|8|r=8|ρ=8|\|z\|³=8|\|z\|³=2³=8|\|z³\|=2³=8|módulo=8|r³=8|ρ³=2³=8
CRV2-12CPLX-POW-STEPS-1/argument|π/2|θ=π/2|arg(z³)=π/2|3×π/6=π/2|3π/6=π/2|Arg(z³)=π/2|argumento=π/2|π/6×3=π/2|3θ=π/2|arg=π/2
CRV2-12PROB-COND-STEPS-1/fraction|6/18|P=6/18|(6/30)/(18/30)=6/18|P(M\|D)=(6/30)/(18/30)=6/18|(6/30)/(18/30)|P(M/D)=6/18|p=6/18
CRV2-12PROB-COND-STEPS-1/result|1/3|P=1/3|6/18=1/3|P(M/D)=1/3|p=1/3|P(M\|D)=6/18=1/3|probabilidade=1/3
CRV2-12INT-BARROW-STEPS-1/barrow|F(2)-F(0)|[x³+x]₀²|F(2)-F(0)=(2³+2)-(0³+0)|(2³+2)−(0³+0)|[F(x)]₀²|(8+2)-0
CRV2-12INT-BARROW-STEPS-1/values|10-0|F(2)-F(0)=10-0|(8+2)−(0+0)|F(2)=10; F(0)=0|10−0=10|F(2)-F(0)=10|8+2-0|10
CRV2-12INT-BARROW-STEPS-1/result|I=10|integral=10|A=10|10-0=10|F(2)-F(0)=10|10|∫₀²(3x²+1)dx=10|∫=10|=10
MFE1-12PROB-COMISSAO/possible|20C3=1140|²⁰C₃=1140|CP=1140|casos possíveis=1140|1140|C(20,3)=1140|20!/(3!17!)=1140|(20×19×18)/6=1140|nº casos possíveis=1140|n.º casos possíveis=1140|casos possíveis: 1140|²⁰C₃ = 1140
MFE1-12PROB-COMISSAO/favourable|8C2×12=336|28×12=336|336|casos favoráveis=336|CF=336|⁸C₂×¹²C₁=336|⁸C₂×12=336|C(8,2)×12=28×12=336|favoráveis=336|12×8C2=336
MFE1-12PROB-COMISSAO/probability|P=336/1140=28/95|28/95|P(A)=28/95|P=28/95|336/1140=28/95|probabilidade=28/95|P(2 raparigas)=28/95|P(exatamente 2 raparigas)=28/95
MFE1-12EXPL-LOGEQ/domain|x>1|x+3>0 e x−1>0|x>-3 e x>1|D=]1,+∞[|]1,+∞[|x+3>0 ∧ x−1>0 ⇔ x>1|Df=]1;+∞[|x∈]1,+∞[
MFE1-12FCD-MAXIMO/critical|x=1|1-x=0 ⇔ x=1|1|zero=1|f'(x)=0 ⇔ x=1|(1−x)e^(−x)=0 ⇔ x=1
MFE1-12FCD-MAXIMO/maximum|f(1)=1/e|1/e|e^(-1)|f(1)=e⁻¹|f(1)=e^(-1)=1/e|máximo=1/e|M=1/e|y=1/e|máximo: 1/e|máx=1/e
MFE1-12FCONT-ASSINTOTAS/vertical|x=1|A.V.: x=1|AV: x=1|reta x=1
MFE1-12FCONT-ASSINTOTAS/slope|m=2|2|lim g(x)/x=2|m=lim g(x)/x=2|a=2|declive=2|lim (2x²+1)/(x²-x)=2
MFE1-12FCONT-ASSINTOTAS/intercept|b=2|2|lim (g(x)−2x)=2|b=lim (g(x)-2x)=2|ordenada na origem=2|lim(g(x)-2x)=2
MFE1-12FCONT-ASSINTOTAS/oblique|y=2x+2|A.O.: y=2x+2|AO: y=2x+2|y=mx+b=2x+2|y=2(x+1)|reta y=2x+2
MFE1-12CPLX-QUOCIENTE/numerator|1+i+3i+3i²|-2+4i|1+4i−3|(1+3i)(1+i)=-2+4i|1+i+3i−3=−2+4i|4i-2
MFE1-12CPLX-QUOCIENTE/algebraic|z=(-2+4i)/2=-1+2i|-1+2i|z=-1+2i|2i-1
MFE1-12CPLX-QUOCIENTE/modulus|√5|\|z\|=√5|√(1+4)=√5|r=√5|ρ=√5|\|z\|=√((-1)²+2²)=√5
MFE1-11PE-ANGULO/dot|u·v=4|u.v=4|u·v=2−2+4=4|4|produto escalar=4|2-2+4=4|u⋅v=4|u•v=4
MFE1-11PE-ANGULO/norms|3|\|\|u\|\|=3|\|\|u\|\|=\|\|v\|\|=3|‖u‖=√(1+4+4)=3|√9=3|\|u\|=\|v\|=3|norma=3|‖u‖=‖v‖=3
MFE1-11PE-ANGULO/cosine|cosθ=4/9|cos(α)=4/9|cos α=4/9|cos(u^v)=4/9|cos(u,v)=4/9|4/9|4/(3×3)=4/9|cos θ = 4/(3×3) = 4/9|cos(û,v)=4/9|cos x=4/9|cos(x)=4/9|cos=4/9
MFE1-11PE-ANGULO/angle|63,6|63,6°|θ=63,6°|α=63,6º|α≈63,6°|cos⁻¹(4/9)=63,6|arccos(4/9)≈63,6°|ângulo=63,6|x=63,6°|63.6|θ=cos⁻¹(4/9)≈63,6°|amplitude=63,6°
MFE1-11SUC-PG/ratioCube|r³=27|r^3=27|162=6r³|u5=u2×r³|u₅=u₂×r³ ⇔ 162=6r³ ⇔ r³=27|162/6=r³|6×r³=162|r³=162/6
MFE1-11SUC-PG/ratio|r=3|3|razão=3|r=∛27=3|r = 3|q=3|R=3
MFE1-11SUC-PG/first|u₁=2|u1=2|6/3=2|u₁=6/3=2|primeiro termo=2|u_1=2|1.º termo=2|u1=u2/r=6/3=2|U1=2|a1=2
MFE1-11SUC-PG/sum|S₆=728|S6=728|728|soma=728|S₆=2×(1−3⁶)/(1−3)=728|S=728|2×(1-729)/(-2)=728|S_6=728
MFE1-12INT-AREA/area|A=4/3|4/3|área=4/3|4/3 u.a.|A=4−8/3=4/3|∫₀²(2x−x²)dx=4/3|4-8/3=4/3|I=4/3|Área = 4/3
MFE1-11TRIG-EQUACAO/sine|sen x=-1/2|sen(x)=-1/2|-1/2|sin x=-1/2|2sen(x)=-1 ⇔ sen(x)=-1/2|sen x = −1/2|-0,5|sen x=-0,5
MFE1-10EST-MEDIA/total|5×8=40|soma=40|40|8×5=40|S=40|total=40|Σx=40|x1+x2+x3+x4+x5=40|soma dos cinco valores=40
MFE1-10EST-MEDIA/missing|x=8|40-32=8|quinto valor=8|x₅=8|x5=8|8|32+x=40 ⇔ x=8|40−(6+7+9+10)=8|5.º valor=8|5º valor=8|y=8|a=8
MFE1-12FCD-TANGENTE/slope|h'(1)=2|m=2|1/1+1=2|h’(1)=2|h'(1)=1/1+1=2|2|declive=2|1+1=2|m=h'(1)=2
MFE1-12FCD-TANGENTE/tangent|y=2x-1|t: y=2x−1|y = 2x - 1
MFE1-12IE-PROPORCAO/proportion|p̂=0,25|150/600=0,25|0,25|p=0,25|p̂=150/600=0,25|1/4|25%|p^=0,25|proporção=0,25|p̂=1/4
MFE1-12IE-PROPORCAO/margin|1,96×0,0177=0,0347|ME=0,0347|0,0347|E=0,0347|margem de erro=0,0347|margem=0,0347|0,03465|ME=1,96×0,0177≈0,0347|e=0,0347|m=0,0347
MFE1-12IE-PROPORCAO/lower|0,25-0,0347=0,215|a=0,215|LI=0,215|0,215|limite inferior=0,215|Li=0,215|0,25-0,0347=0,2153≈0,215
MFE1-12IE-PROPORCAO/upper|0,25+0,0347=0,285|b=0,285|LS=0,285|0,285|limite superior=0,285|0,25+0,0347=0,2847≈0,285
MFE1-12MAT-TRANSFORMACOES/rotation|(−1,3)|RP=(-1,3)|R×P=(-1,3)|P'=(-1,3)|P’=(-1,3)|P'(-1,3)|R·P=(-1,3)
MFE1-12MAT-TRANSFORMACOES/composition|(5,3)|C×(-1,3)=(5,3)|CRP=(5,3)|P''=(5,3)|P''(5,3)|C·R·P=(5,3)|P’’=(5,3)
MFE1-12MAT-TRANSFORMACOES/productRC|0|0×1+(−1)×0=0|(RC)11=0|a11=0|0*1+(-1)*0=0|RC₁₁=0|a₁₁=0
MFE1-12MAT-TRANSFORMACOES/productCR|2|1×0+2×1=2|(CR)11=2|a11=2|CR₁₁=2|a₁₁=2|b₁₁=2
MFE2-12PROB-DADO/single|5/6|P=5/6|1−1/6=5/6|P(não 6)=5/6|P(não sair 6)=5/6|q=5/6|p=5/6
MFE2-12PROB-DADO/none|(5/6)⁴=625/1296|625/1296|(5/6)^4=625/1296|P=625/1296|P(nenhum 6)=625/1296|P(Ā)=625/1296|5/6×5/6×5/6×5/6=625/1296|P(não sair 6)=625/1296
MFE2-12PROB-DADO/atLeastOne|1−625/1296=671/1296|671/1296|P(A)=671/1296|P=671/1296|P(A)=1−625/1296=671/1296|P(pelo menos um 6)=671/1296|P(A)=1-P(Ā)=671/1296|P(X≥1)=671/1296
MFE2-12EXPL-SUBSTITUICAO/quadratic|y²-3y-4=0|y^2−3y−4=0|y²−3y=4|y² = 3y + 4
MFE2-12EXPL-SUBSTITUICAO/admissible|y=4|2^x=4|4|2ˣ=4|y=(3+5)/2=4
MFE2-12FCD-MINIMO/critical|x=2|2|1−2/x=0 ⇔ x=2|x-2=0 ⇔ x=2|zero=2
MFE2-12FCD-MINIMO/minimum|f(2)=2-2ln2|2-2ln(2)|2−2ln2|f(2)=2−ln4|2(1-ln2)|mínimo=2−2ln(2)|m=2-2ln2|y=2−2ln2|mínimo: 2-2ln(2)
MFE2-12FCONT-CONTINUIDADE/leftLimit|5|lim f(x)=5|lim=5|lim(x+3)=5|lim (x+3)=2+3=5|2+3=5|lim x→2⁻ f(x)=5|lim(x→2⁻)(x+3)=5|L=5|lim_{x→2^-} f(x)=5
MFE2-12FCONT-CONTINUIDADE/value|f(2)=4+k|4+k|f(2)=2×2+k|k+4|f(2)=2×2+k=4+k
MFE2-12FCONT-CONTINUIDADE/k|k=1|1|4+k=5 ⇔ k=1|k=5-4=1|5=4+k ⇔ k=1|K=1
MFE2-12CPLX-EQUACAO/discriminant|Δ=-36|16-52=-36|-36|(−4)²−4×13=−36|b²-4ac=-36|D=-36|Δ=16−52=−36|discriminante=-36|∆=-36|△=-36
MFE2-12CPLX-EQUACAO/modulus|√13|\|z\|=√13|√(4+9)=√13|√(2²+3²)=√13|\|z1\|=\|z2\|=√13|\|z₁\|=√13|r=√13|ρ=√13
MFE2-11TRIG-RAZOES/cosine|cos α=-4/5|cos(α)=-4/5|-4/5|cosα=−4/5|cos a=-4/5|cos(α)=-√(16/25)=-4/5|cos=-4/5|cos x=-4/5
MFE2-11TRIG-RAZOES/tangent|tg α=-3/4|tg(α)=-3/4|-3/4|tan α=-3/4|(3/5)/(−4/5)=−3/4|tg α=(3/5)/(-4/5)=-3/4|tg=-3/4
MFE2-11TRIG-RAZOES/expression|E=12/5|12/5|4/5+8/5=12/5|E=4/5+8/5=12/5|-cos(α)-2cos(α)=12/5|−3cos(α)=12/5
MFE2-11SUC-PA/ratio|r=3|3|razão=3|21/7=3|r=(28−7)/7=3|7r=21 ⇔ r=3|r=(28-7)/(10-3)=3|d=3|R=3
MFE2-11SUC-PA/first|u₁=1|u1=1|7-6=1|1|u₁=7−2×3=1|primeiro termo=1|u_1=1|U1=1|1.º termo=1
MFE2-11SUC-PA/term|u₂₀=58|u20=58|1+19×3=58|58|u₂₀=1+19×3=58|u_20=58|U20=58|20.º termo=58
MFE2-11SUC-PA/sum|S₂₀=590|S20=590|590|(1+58)/2×20=590|S=590|soma=590|S₂₀=(1+58)/2×20=590|S_20=590|Soma: 590
MFE2-12INT-PRIMITIVA/particular|F(x)=e^x+x²+2|e^x+x²+2
MFE2-12INT-PRIMITIVA/integral|e|e-0|F(1)-F(0)=e+3-3=e|(e+1+2)−3=e|I=e|∫=e|A=e|F(1)−F(0)=e|∫₀¹f(x)dx=e
MFE2-10GA-CIRCUNFERENCIA/centre|C(2,-3)|(2,-3)|C=(2,-3)|centro=(2,−3)|centro (2,-3)|(2;-3)|A(2,-3)|O(2,-3)
MFE2-10GA-CIRCUNFERENCIA/radius|r=5|raio=5|5|√25=5|r=√25=5|r²=25 ⇔ r=5|R=5
MFE2-12IE-INTERVALO/standardError|σ/√n=1,5|12/√64=1,5|12/8=1,5|1,5|EP=1,5|erro padrão=1,5|erro-padrão=1,5|1.5|σ/√n=12/8=1,5|σx̄=1,5
MFE2-12IE-INTERVALO/margin|1,96×1,5=2,94|2,94|ME=2,94|margem de erro=2,94|E=2,94|margem=2,94|e=2,94|m=2,94
MFE2-12IE-INTERVALO/lower|75-2,94=72,06|72,06|LI=72,06|a=72,06|limite inferior=72,06|72.06
MFE2-12IE-INTERVALO/upper|75+2,94=77,94|77,94|LS=77,94|b=77,94|limite superior=77,94
MFE2-12MAT-ESCALA/scale|(2,15)|EC=(2,15)|E×C=(2,15)|(2×1+0×5, 0×1+3×5)=(2,15)|E·C=(2,15)
MFE2-12MAT-ESCALA/image|(1,19)|C'=(1,19)|C’=(1,19)|C'(1,19)|(2,15)+(-1,4)=(1,19)|C’(1,19)
MFE2-12MAT-ESCALA/area|18|A=18|Área=18|18 u.a.|3×6=18|2×3×3=18|4×9/2=18|área=18 u.a.|(4×9)/2=18
`;

// Erradas, ou com o nome de outra grandeza («Δx=2», quando se pede Δy): nunca valem o mesmo que uma certa.
export const WRONG_ANSWERS=String.raw`
CRV2-11CD-MON-STEPS-1/variation|f é crescente em ]-∞,2[ e decrescente em ]2,+∞[|f cresce se x<2 e decresce se x>2|f decresce em ]-∞,-2] e cresce em [-2,+∞[|f é decrescente em ]-∞,4] e crescente em [4,+∞[|f é crescente em [2,+∞[|f é decrescente|f não é decrescente em ]-∞,2] nem crescente em [2,+∞[|f decresce em ]-∞,2] e decresce em [2,+∞[|f decresce se x>2 e cresce se x<2|f decresce em ]2,+∞[ e cresce em ]-∞,2[|decrescente em ]-∞,2] e crescente em [3,+∞[|f cresce até 2 e decresce a partir de 2
CRV2-12RAE-STEPS-1/comparison|1,9881<2|2<1,9881<2,0164|1,9881>2>2,0164|1,41<2<1,42|1,9881<2,0164|2,0164<2<1,9881|1,988<2<2,016|1,9881<√2<2,0164
CRV2-10ELE-DHONDT-STEPS-1/quotientsA|4800; 2400; 1600|4800; 2400; 1200; 800|4800; 2400; 1600; 1201|B={4800;2400;1600;1300}|4800/1=4800; 4800/2=2400; 4800/3=1500; 4800/4=1200|4800; 2400; 1600; 1200; 960
CRV2-10ELE-DHONDT-STEPS-1/ranking|4800(A)>2800(A)>2400(B)>1600(A)|4800(A)<2800(B)<2400(A)<1600(A)|4800, 2400, 2800, 1600|4800(A)>2800(B)>2400(A)>1400(B)|4800, 2800, 2400|2800(B)>4800(A)>2400(A)>1600(A)|4800 B, 2800 A, 2400 A, 1600 A
CRV2-10ELE-DHONDT-STEPS-1/allocation|A=2; B=1; C=1|A=3; B=1; C=1|A=1; B=3; C=0|3 para B, 1 para A|A=4; B=0; C=0|A=3; B=0; C=1|A tem 3 e C tem 1|A=3|B=1; C=0|A não tem 3 mandatos, B tem 1
CRV2-10GS-BAR-STEPS-1/formula|G=((0+6+0)/2,(0+0+3)/2)|G(2,1)|G=((0+0+3)/3,(0+6+0)/3)|xG=(0+6+0)/3|G=(2,1)|xG=(0+0+3)/3 e yG=(0+6+0)/3
CRV2-10GS-BAR-STEPS-1/point|G(1,2)|(2;2)|G=(2,1,0)|G=(-2,1)|x=1 e y=2|G=(2,1) ou (1,2)
CRV2-12MAT-PROD-STEPS-1/row1|(4,5)|4|44|(4;4;4)|8|(4,4,10,8)
CRV2-12MAT-PROD-STEPS-1/row2|(8,10)|10|108|(10,8,0)
CRV2-12MAT-PROD-STEPS-1/product|[[4,4],[8,10]]|[[10,8],[4,4]]|[[4,10],[4,8]]|4 4 10 8|[4 4]|[[2,4],[7,10]]|(4,4)
CRV2-10FUN-MOD-STEPS-1/vertex|(-2,-1)|(2,1)|(-1,2)|x=-1 e y=2|V=(2,-1,0)|2|y=2 e x=-1|(0,-1)
CRV2-10FUN-MOD-STEPS-1/zeros|1|3|{1,2}|{1,3,5}|x=-1 ou x=3|y=1 ou y=3|não há zeros|{-1;-3}|13|os zeros não são 1 e 3
CRV2-12EXPL-LOG-STEPS-1/domain|x≥1|]-1,+∞[|[1,+∞[|x<1|x>-1|D=]0,+∞[|D=ℝ|]1,2[|x>1 ou x<0|x-1≥0|x+1>0|y>1|x>1, x<5
CRV2-11TRIG-MOD-STEPS-1/model|sen(45°)=h/20|tg(45°)=20/h|h/20=sen(45°)|cos 45°=h/20|20/h=tg(45°)|h=20|h/20=tg(54°)|tg(45°)=h
CRV2-11FUN-RUFFINI-STEPS-1/factorization|x-1; x+2; x+3|x+1; x-2|x-2, x+1|(x+1)(x-2)|x-2; x-1; x-3|x+1; x-2; x-3; x-4|x=-1; x=2; x=3
CRV2-12IE-IC-STEPS-1/interval|]47,54[|[53,47]|47<μ|μ<53|entre 46 e 53|50|53-47|[47;53;50]|x<47 ou x>53|]-∞,47]∪[53,+∞[
MFE2-12EXPL-SUBSTITUICAO/solution|S={4}|{2,0}|y=2|S={-2}|S={1;2}|2 e 4|S=∅|]2,+∞[|2^x=2
MFE2-11FUN-INEQUACAO/solution|]-∞,-1]∪[2,+∞[|]-1,2]|x<-1|x≥2|x<-1 e x≥2|]-∞,-1[|[2,+∞[|]-∞,-1[∩[2,+∞[|x≤-1 ou x≥2|]-∞,-2[∪[1,+∞[
MFE2-10GA-CIRCUNFERENCIA/centre|(-2,3)|(2,3)|C=(-3,2)|r=5|(2,-3,5)
MFE1-12EXPL-LOGEQ/solution|S={-4;2}|S={-4}|x=-4 ou x=2|{2,0}|4|S={2}∪{-4}
MFE1-12EXPL-LOGEQ/domain|x>-3|]-3,+∞[|x≥1|x>1 ou x>-3|[1,+∞[|x<1
MFE1-12MAT-TRANSFORMACOES/rotation|(1,-3)|(3,-1)|(-1,-3)|(3,1)|x=3 e y=-1
MFE1-12MAT-TRANSFORMACOES/composition|(3,5)|(5,-3)|5|(5,3,1)
CRV2-10FUN-STEPS-1/conclusion|O zero de f é -4|O zero é 3|f não tem zeros|O zero de f não é 4|f(0)=4|f(4)=12|O gráfico corta o eixo Oy em 4|O gráfico corta o eixo Ox em 12|O zero de f é 14|f anula-se em x=3|f não se anula em x=4|O gráfico corta o eixo Ox em 4,5|f(4)=0,5|zero: 12|o zero é -12, e 4 é o declive|f anula-se em 3 e 4|O zero de f está entre 3 e 5
CRV2-10GA-STEPS-1/conclusion|O declive é o quociente entre a variação das abcissas e a variação das ordenadas|m=Δx/Δy|Divide-se a variação de x pela variação de y|O declive é a soma das ordenadas com as abcissas|O declive não é Δy/Δx|O declive é Δy|É o produto de Δy por Δx|m = Δx : Δy|quociente entre x2-x1 e y2-y1|A variação das abcissas sobre a das ordenadas|Divido as abcissas pelas ordenadas|O declive é a diferença entre as ordenadas e as abcissas|O declive é o produto das ordenadas pelas abcissas|O declive é m
CRV2-11CONT-STEPS-1/model|Porque a ordem interessa|A ordem é importante|Porque são 5 alunos|Porque a ordem conta|Uso combinações|Não sei|Porque não há repetição|A ordem dos alunos importa, não é irrelevante|n interessa o número de alunos|Porque a ordem interessa e não pode haver repetição|Não interessa quantos são|Porque AB é diferente de BA|Não há repetição, mas a ordem conta|A ordem importa muito
CRV2-12FCONT-STEPS-1/conclusion|O limite é 0|O limite não existe|O limite é 3+3=5|Substituindo x por 3, obtém-se 0/0|O limite é 9 porque x+3 é contínua|lim(x→3)(x+3)=3|O limite não é 6|x+3 é contínua|O limite é 16|O limite é -6, porque x+3 é contínua|x+3→3|O limite é igual a 7 por continuidade|Quando x→3, x+3→9|O limite é 6x|3+3=6, mas o limite não existe|lim(x→3)(x+3)=0|O limite é 60 porque x+3 é contínua|O limite é 6,5 porque x+3 é contínua|x→6
CRV2-10FIN-STEPS-1/conclusion|O capital é 1000 €|O montante é 1050 dólares|O juro é 50 €|O capital ao fim de um ano é 50 €|O montante é 1005 €|O montante não é 1050 €|O capital é 1100 €, e não 1050 €|O juro é 1050 €, e o montante é 2050 €|1500 €|O capital inicial é 1000 € e o montante é 1000 €|O montante é 1050 € por mês, ou seja, 12600 €|O montante é 1000+50=1060 €|1000 €+50 €=1040 €|Ganhou 1050 € de juros|O capital é 1,050 €|O montante é 10 500 €|-1050 €
CRV2-11PE-STEPS-1/conclusion|São perpendiculares|Os vetores são perpendiculares porque o produto escalar não é zero|Não são perpendiculares porque o produto escalar é zero|Não são paralelos|Os vetores são ortogonais|Os vetores são perpendiculares|u·v=2|Não são perpendiculares, porque u·v=0|Não, porque u·v=0|Não, porque 2=0|Sim, porque 2≠0|Não são paralelos, porque u·v≠0|São perpendiculares porque u·v=2|Não sei se são perpendiculares|Não, porque o produto escalar é zero|São perpendiculares, não são paralelos
CRV2-12PROB-STEPS-1/conclusion|Casos possíveis a dividir pelos favoráveis|Porque há 3 bolas vermelhas|P=2/5 pela regra de Laplace|Pela regra de Laplace|É 3/5|Não uso a regra de Laplace, P=3/5|Porque são 3 vermelhas e 2 azuis, P=3/2|A probabilidade é o número de casos possíveis sobre os favoráveis|São equiprováveis, P=5/3|5 favoráveis em 3 possíveis|casos possíveis/casos favoráveis = 5/3|São equiprováveis|É a soma dos casos favoráveis|Pela regra de Laplace, P=3/2|Há 2 azuis em 5, por isso P=2/5 pela regra de Laplace|Pela regra de Laplace, 3×5
CRV2-10FUN-EXT-STEPS-1/conclusion|O máximo de f é -3 em x=2|O mínimo é 2 em x=-3|f não tem mínimo|O mínimo de f é 2|mínimo (-3,2)|f(-3)=2 é mínimo|O mínimo não é -3|minimizante: -3; mínimo: 2|O mínimo é -3 e o maximizante é 2|2 é o mínimo e -3 o minimizante|mínimo -3 em x=2 e em x=3|O minimizante é 2|f tem um mínimo em (2,3)
CRV2-11CD-MON-STEPS-1/extreme|f tem máximo -4 em x=2|f tem mínimo 2 em x=-4|f tem mínimo 4 em x=2|f tem mínimo -4 em x=4|f tem máximo em x=2|O mínimo é f(-4)=2|f não tem mínimo -4 em x=2|f tem mínimo -4 em x=-2|f(4)=0 é mínimo|-4 é minimizante e o mínimo é 2|f tem um mínimo relativo em (-4,2)|f tem mínimo -4 em x=2 e máximo 0 em x=0|f tem um mínimo de 2|minimizante -4|x=2 é máximo de valor -4
CRV2-12RAE-STEPS-1/conclusion|1,42<√2<1,41|√2 está entre 1,42 e 1,43|√2<1,41|√2 não está entre 1,41 e 1,42|1,41<2<1,42|√3 está entre 1,41 e 1,42|√2∈]1,42;1,41[|√2=1,41|1,41>√2>1,42|√2 é maior do que 1,42|√2 não pertence a ]1,41;1,42[|1,41<√2|1,41 é menor do que 1,42|entre 1,41 e 1,42 está √3|√20 está entre 1,41 e 1,42|1,41<√2<1,43|√2∈]1,40;1,42[|1,412<√2<1,42
CRV2-12IE-IC-STEPS-1/interpretation|Há 95% de probabilidade de a média estar entre 47 e 53|95% dos valores estão entre 47 e 53|Com 95% de confiança, a média da amostra está entre 47 e 53|Com 90% de confiança, a média está entre 47 e 53|Com 95% de confiança, a média está entre 48 e 53|A média é 50|Com 95% de confiança, a média não está entre 47 e 53|Com 5% de confiança, a média está entre 47 e 53|Com 95% de confiança, os valores estão entre 47 e 53|Em 95% das amostras a média da amostra é 50|95% das amostras têm média entre 47 e 53|Estou 95% confiante de que a média é 50|Em 5% das amostras o intervalo contém a média|A confiança é 95%|Com 95% de confiança, a média é 47 ou 53 ou 60
CRV2-12MAT-PROD-STEPS-1/order|O produto de matrizes é comutativo|AB=BA|A ordem não importa|Porque as matrizes são quadradas|Trocar a ordem não muda o resultado|A multiplicação é comutativa, por isso AB=BA|AB não existe|A ordem dos fatores não altera o produto|BA=AB|o produto não muda se trocarmos a ordem|O produto é comutativo, não muda|Trocar a ordem não altera o resultado|BA não dá outra matriz|AB e BA são iguais|A ordem é importante na soma
CRV2-12CPLX-TRIG-STEPS-1/quadrant|1.º quadrante|terceiro quadrante|4.º quadrante|Não é o 2.º quadrante|primeiro ou segundo quadrante|IV quadrante|12.º quadrante|III quadrante|Está entre o 1.º e o 2.º quadrante|quadrante 3|primeiro|3|IV|terceiro|22|segundo ou terceiro|No 1.º quadrante, com ângulo de referência π/3|quadrante 4|2.º ou 3.º
CRV2-12EXPL-LOG-STEPS-1/check|S={8}|S={9;1}|9<1, logo S=∅|S={-9}|9>1, logo não há solução|x=9 não satisfaz a condição|S={1}|Como 9>1, S={8}|S={9,8}|x=19|9>1, S={1}|S={9} porque 9>10|x=9 ou x=1|x=1 é solução|9 é maior que 1|9<1, S={9}|S={9}∪{1}|Como 9>1, não há solução
CRV2-11CONT-PERM-STEPS-1/block|A e B não ficam juntos|A e B ficam separados|São 5 livros|Há 2 ordens|A fica à esquerda de B|A e B não são um bloco|A e B nunca ficam juntos|A e C formam um bloco|O A é um bloco|Cada livro é um bloco|Junto os livros todos|São 5 blocos|A e B são dois objetos diferentes
CRV2-11TRIG-MOD-STEPS-1/ratio|seno|cosseno|Uso o seno porque tenho o cateto oposto|Pitágoras|tangente = cateto adjacente / cateto oposto|Não uso a tangente|seno ou tangente|sen 45°|a hipotenusa|cateto adjacente sobre o cateto oposto|A cotangente|cos|O teorema de Pitágoras|sen ou tg|tg = CA/CO|tangente é adjacente/oposto
CRV2-12PROB-COND-STEPS-1/events|6 praticam desporto e 18 fazem ambas|18 estudam música e 6 praticam desporto|Há 30 alunos|18 praticam desporto|12 estudam música e 6 fazem ambas|18 fazem ambas e 6 praticam desporto|Dos 6 que praticam desporto, 18 estudam música|18 e 6|18 não praticam desporto e 6 fazem ambas|D: 6, M∩D: 18|n(D)=6 e n(M∩D)=18|desporto 6, ambas 18|casos possíveis: 6; favoráveis: 18|18 em ambas; 6 no desporto|n(M)=18 e n(D)=6|18 alunos e 6 alunos|M: 18; M∩D: 6
CRV2-10FUN-STEPS-1/value|y=4|f(x)=4|f=4|f(4)=4
CRV2-10GA-STEPS-1/deltaY|Δx=2|variação das abcissas=2|m=2|dx=2|declive=2|A=2
CRV2-10GA-STEPS-1/deltaX|Δy=4|variação das ordenadas=4|dy=4|B=4
CRV2-10GA-STEPS-1/slope|Δy=1/2|Δx=1/2|b=1/2
CRV2-11CD-STEPS-1/value|f(2)=10|x=10|f'(x)=10|f(x)=10|y=10|f(2)=3×2²−2=10|f'(x)=3×4−2=10
CRV2-12INT-STEPS-1/value|x=1/2
CRV2-10FIN-STEPS-1/interest|C=50|capital=50|montante=50|C1=50|Montante: 50 €|50 anos|50%
CRV2-10FIN-STEPS-1/capital|J=1050|juro=1050|juros: 1050 €
CRV2-10EST-STEPS-1/sum|n=16|média=16|número de observações=16|x̄=16
CRV2-10EST-STEPS-1/count|S=4|soma=4|média=4|x̄=4
CRV2-10EST-STEPS-1/mean|n=4|S=4|soma=4|N=4|número de observações=4|mediana=4|moda=4|n=16/4=4
CRV2-11PE-STEPS-1/value|u=2|v=2
CRV2-11SUC-STEPS-1/value|u₁=21|n=21|u9=21|u(9)=21|razão=21
CRV2-12CPLX-STEPS-1/real|b=3|Im=3|parte imaginária=3|y=3|3i
CRV2-12CPLX-STEPS-1/imaginary|a=-2|Re=-2|parte real=-2|x=-2
CRV2-12PROB-STEPS-1/favourable|casos possíveis=3|CP=3|possíveis=3|3 azuis|azuis=3|n(Ω)=3|3 casos possíveis
CRV2-12PROB-STEPS-1/possible|casos favoráveis=5|CF=5|5 casos favoráveis|favoráveis: 5
CRV2-12PROB-STEPS-1/probability|P(azul)=3/5|P(sair azul)=3/5|P(não vermelha)=3/5|P(não sair vermelha)=3/5
CRV2-10FUN-EXT-STEPS-1/abscissa|y=2|q=2|mínimo=2|f(x)=2|ordenada=2|yv=2|k=2
CRV2-10FUN-EXT-STEPS-1/minimum|x=-3|p=-3|abcissa=-3|xv=-3|máximo=-3
CRV2-10GA-VET-STEPS-1/dx|Δy=3|y=3|dy=3|yB-yA=3
CRV2-10GA-VET-STEPS-1/dy|Δx=4|x=4|dx=4
CRV2-10GA-VET-STEPS-1/length|A=5|B=5
CRV2-11CD-MON-STEPS-1/critical|y=2|f(x)=2|f'(x)=2
CRV2-12FCONT-ASS-STEPS-1/excluded|y=3|f(x)=3
CRV2-12FCONT-ASS-STEPS-1/vertical|y=3|f(x)=3|A.V.: y=3
CRV2-12FCONT-ASS-STEPS-1/horizontal|x=2|A.H.: x=2
CRV2-12RAE-STEPS-1/lower|1,42²=1,9881|√2=1,9881
CRV2-12RAE-STEPS-1/upper|1,41²=2,0164
CRV2-12CPLX-MOD-STEPS-1/sum|\|z\|=25|z=25
CRV2-12CPLX-MOD-STEPS-1/modulus|z=5|\|z\|²=5|z²=5|z=√25=5
CRV2-10GS-BAR-STEPS-1/xg|yG=2|y=2|ordenada=2|y_G=2
CRV2-10GS-BAR-STEPS-1/yg|xG=1|x=1|abcissa=1
CRV2-12IE-IC-STEPS-1/lower|LS=47|b=47|limite superior=47|superior=47
CRV2-12IE-IC-STEPS-1/upper|LI=53|a=53|limite inferior=53|inferior=53
CRV2-10FUN-AFIM-STEPS-1/value|x=19|19 km|km=19|19 m
CRV2-10GA-DIST-STEPS-1/dx|Δy=4|y=4|dy=4
CRV2-10GA-DIST-STEPS-1/distance|Δx=5|A=5
CRV2-11CD-TV-STEPS-1/velocity|s(2)=7|t=7|s=7|aceleração=7|a=7|7 m|posição=7|7 s|s(2)=2×2+3=7
CRV2-12EXPL-MOD-STEPS-1/rounded|t=1403|1403 anos
CRV2-11CD-TAN-STEPS-1/slope|x=2|y=2|b=2|f(1)=2
CRV2-10GA-LG-STEPS-1/radius|r²=5|C=5|diâmetro=5|P=5
CRV2-11TRIG-MOD-STEPS-1/height|20 cm|distância=20|base=20|20 km|20°
CRV2-12CPLX-POW-STEPS-1/modulus|\|z\|=8|z=8|z³=8
CRV2-12PROB-COND-STEPS-1/fraction|P(D\|M)=6/18|P(M)=6/18|P(D)=6/18|P(M∩D)=6/18
CRV2-12PROB-COND-STEPS-1/result|P(D\|M)=1/3|P(M∩D)=1/3|P(M)=1/3|P(D)=1/3|P(D/M)=1/3
MFE1-12PROB-COMISSAO/possible|casos favoráveis=1140|8C2×12=1140|CF=1140
MFE1-12PROB-COMISSAO/favourable|casos possíveis=336|20C3=336|CP=336
MFE1-12PROB-COMISSAO/probability|P(2 rapazes)=28/95|P(não A)=28/95
MFE1-12FCD-MAXIMO/critical|y=1|f(x)=1|f(1)=1
MFE1-12FCD-MAXIMO/maximum|x=1/e|f'(1)=1/e
MFE1-12FCONT-ASSINTOTAS/slope|b=2|y=2|ordenada na origem=2|x=2
MFE1-12FCONT-ASSINTOTAS/intercept|m=2|declive=2|x=2
MFE1-11PE-ANGULO/dot|u=4|cosθ=4|‖u‖=4|v=4
MFE1-11PE-ANGULO/norms|u·v=3|u=3
MFE1-11PE-ANGULO/cosine|θ=4/9|u·v=4/9|sen(θ)=4/9
MFE1-11PE-ANGULO/angle|cosθ=63,6|63,6%
MFE1-11SUC-PG/ratio|u1=3|r³=3
MFE1-11SUC-PG/first|r=2|u2=2|razão=2
MFE1-11SUC-PG/sum|u6=728
MFE1-10EST-MEDIA/total|média=40|x̄=40
MFE1-10EST-MEDIA/missing|soma=8|média=8|S=8
MFE1-12FCD-TANGENTE/slope|h(1)=2|b=2|x=2|h(x)=2|h(1)=1/1+1=2
MFE1-12IE-PROPORCAO/proportion|n=0,25|z=0,25
MFE1-12IE-PROPORCAO/margin|EP=0,0347|z=0,0347
MFE1-12IE-PROPORCAO/lower|b=0,2153|LS=0,2153|limite superior=0,2153
MFE1-12IE-PROPORCAO/upper|a=0,2847|LI=0,2847|limite inferior=0,2847
MFE1-12MAT-TRANSFORMACOES/productRC|(C×R)11=0|CR11=0|b11=0
MFE1-12MAT-TRANSFORMACOES/productCR|(R×C)11=2|RC11=2
MFE2-12PROB-DADO/single|P(6)=5/6|P(sair 6)=5/6
MFE2-12PROB-DADO/none|P(A)=625/1296|P(sair 6)=625/1296
MFE2-12PROB-DADO/atLeastOne|P(Ā)=671/1296|P(não sair 6)=671/1296|P(nenhum 6)=671/1296
MFE2-12EXPL-SUBSTITUICAO/admissible|x=4
MFE2-12FCD-MINIMO/critical|y=2|f(2)=2|f'(2)=2
MFE2-12FCD-MINIMO/minimum|x=2−2ln(2)|f'(2)=2−2ln(2)
MFE2-12FCONT-CONTINUIDADE/leftLimit|k=5|x=5
MFE2-12FCONT-CONTINUIDADE/k|x=1|f(2)=1
MFE2-12CPLX-EQUACAO/discriminant|z=-36
MFE2-12CPLX-EQUACAO/modulus|z=√13|\|z\|²=√13
MFE2-11TRIG-RAZOES/cosine|sen(α)=-4/5|tg(α)=-4/5|sen=-4/5
MFE2-11TRIG-RAZOES/tangent|cos(α)=-3/4|sen α=-3/4
MFE2-11TRIG-RAZOES/expression|cos(α)=12/5
MFE2-11SUC-PA/ratio|u1=3|u3=3
MFE2-11SUC-PA/first|r=1|u3=1|razão=1
MFE2-11SUC-PA/term|S20=58|u10=58|soma=58
MFE2-11SUC-PA/sum|u20=590
MFE2-10GA-CIRCUNFERENCIA/radius|r²=5|C=5|diâmetro=5
MFE2-12IE-INTERVALO/standardError|σ=1,5|n=1,5|margem=1,5
MFE2-12IE-INTERVALO/margin|EP=2,94|σ/√n=2,94
MFE2-12IE-INTERVALO/lower|b=72,06|LS=72,06|limite superior=72,06
MFE2-12IE-INTERVALO/upper|a=77,94|LI=77,94|limite inferior=77,94
MFE2-12MAT-ESCALA/scale|C'=(2,15)
MFE2-12MAT-ESCALA/image|E×C=(1,19)
MFE2-12MAT-ESCALA/area|perímetro=18
CRV2-11CD-STEPS-1/derivative|f(x)=3x²−2
CRV2-11CD-TV-STEPS-1/derivative|s(t)=2t+3
CRV2-11CD-TV-STEPS-1/substitution|s(2)=2×2+3
CRV2-12FCD-CHAIN-STEPS-1/innerDerivative|u=2x|f'(x)=2x
CRV2-12FCD-CHAIN-STEPS-1/outer|f'(x)=3u²
CRV2-10GA-DIST-STEPS-1/formula|Δx=√(4²+3²)
CRV2-12CPLX-TRIG-STEPS-1/modulus|z=2
CRV2-12CPLX-TRIG-STEPS-1/argument|z=2π/3|\|z\|=2π/3
MFE2-12INT-PRIMITIVA/general|f(x)=e^x+x²+C
MFE2-12INT-PRIMITIVA/particular|f(x)=e^x+x²+2
`;

// [{id, step, answer}]
export const answersIn=text=>text.trim().split("\n").flatMap(line=>{
  const [place,...answers]=line.split(/(?<!\\)\|/u),[id,step]=place.split("/");
  return answers.map(answer=>({id,step,answer:answer.replace(/\\\|/gu,"|").replace(/\\n/gu,"\n")}));
});
