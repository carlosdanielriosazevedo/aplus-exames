import {describe,expect,it} from "vitest";
import {asMath,layoutsOf} from "../../app/lib/plainWriting.js";

// O que se escreve no telemóvel, passado para escrita matemática antes de ser corrigido.
describe("escrita do dia a dia",()=>{
  it.each([
    ["1000 x 1,07^5","1000 × 1,07^5"],["2x10+1","2×10+1"],["1000 vezes 0,05","1000 × 0,05"],["150 a dividir por 600","150 / 600"],
    ["raiz de (9+16)","√(9+16)"],["raiz quadrada de 25","√25"],["1,41²=1,9881 é menor que 2","1,41²=1,9881 < 2"],
    ["5% de 1000 € são 50 €","5%×1000 € = 50 €"],["P(5)=1000×(1,07)⁵","P(5)=1000×1,07⁵"],["1402,55...","1402,55"],["x=π/6 (1.º Q)","x=π/6"],
    ["x=4 R: 4","x=4\nR: 4"],["θ=cos⁻¹(4/9)","θ=arccos(4/9)"],["Em [0,2π]: x=π/6","x=π/6"],["resultado 3-2i","3-2i"],["min f(2)=-4","mínimo f(2)=-4"],
    ["1) Δy=2","Δy=2"],["2. x=4","x=4"],["P(2)=0 pq 8-16+2+6=0","P(2)=0 porque 8-16+2+6=0"],["min: -4","mínimo: -4"],["k=0: π/6 e 5π/6","π/6 e 5π/6"],
    ["4800 | 2400 | 1600","4800; 2400; 1600"],["(2,-1).(3,4) = 6-4","u·v=2×3+(-1)×4 = 6-4"],["A.V.: x=3","AV: x=3"],["∫ de 0 a 2 de x dx","∫_0^2 x dx"],
    ["O vetor AB tem coordenadas (3,4)","AB=(3,4)"],["75 ± 1,96×1,5 = 75 ± 2,94","1,96×1,5=2,94"],["Primitiva de 2x-x²: x²-x³/3","x²-x³/3"],
    ["1000(1,07)⁵","1000×1,07⁵"],["x=arcsen(1/2)=π/6","x=π/6"],["2[cos(π/2)+i sen(π/2)]","2(cos(π/2)+i sen(π/2))"],["=1402,55 aproximadamente 1403","=1402,55 ≈ 1403"]
  ])("«%s» → «%s»",(typed,read)=>{expect(asMath(typed)).toBe(read)});
  // Com uma incógnita x na pergunta, «3x2» pode ser 3x²: só conta com espaços.
  it("não confunde a incógnita x com um sinal de vezes",()=>{
    expect(asMath("3x2-2",{variable:true})).toBe("3x2-2");
    expect(asMath("3 x 4 - 2",{variable:true})).toBe("3 × 4 - 2");
    expect(asMath("3x-12=0 ⇔ x=4",{variable:true})).toBe("3x-12=0 ⇔ x=4");
  });
  // «3.2²» ou «1.41»: decide a conta.
  it("lê o ponto como sinal de vezes só quando é isso que dá a conta certa",()=>{
    expect(asMath("f'(2)=3.2²-2=3.4-2=10",{variable:true})).toBe("f'(2)=3×2²-2=3×4-2=10");
    expect(asMath("1.41²=1.9881")).toBe("1.41²=1.9881");
    expect(asMath("1000.1,05=1050")).toBe("1000×1,05=1050");
  });
  it("não mexe no que já está bem escrito, nem nas frases",()=>{
    for(const text of ["- 3x = -12","-2+4i","3(x-2)²","a=1, b=2","n(Ω)=5","|x-2|=1","||u||=3","f'(x)=3x²-2","√2 é maior que 1,41 e menor que 1,42","O mínimo é -3 e é atingido em x=2","min=47","Ganhou 1050 € de juros","3(2)²-2","f decresce até 2 e cresce a partir de 2"])expect(asMath(text,{variable:true})).toBe(text);
  });
});

// A mesma resolução, com uma igualdade por linha: o corretor experimenta estas quando não percebe tudo como está.
describe("resolução toda na mesma linha",()=>{
  const has=(text,lines)=>expect(layoutsOf(text,{variable:true})).toContain(lines.join("\n"));
  it("parte nos pontos finais, nos pontos e vírgula e nas ligações",()=>{
    has("3x-12=0. 3x=12. x=4. O zero de f é 4",["3x-12=0","3x=12","x=4","O zero de f é 4"]);
    has("x-1=8; x=9",["x-1=8","x=9"]);
    has("3x=12, logo x=4",["3x=12","x=4"]);
    has("f(1)=1, f'(x)=2x",["f(1)=1","f'(x)=2x"]);
  });
  it("não parte números, listas, intervalos nem ideias a meio",()=>{
    has("IC=]47; 53[; Com 95% de confiança, a média está entre 47 e 53",["IC=]47; 53[","Com 95% de confiança, a média está entre 47 e 53"]);
    has("A: 4800; 2400; 1600. B: 2800; 1400",["A: 4800; 2400; 1600","B: 2800; 1400"]);
    expect(layoutsOf("C.S. = {π/6; 5π/6}")).toEqual(["CS = {π/6; 5π/6}"]);
    for(const text of ["1,5x+4","G=(2; 1)","O juro é 50 €","x → infinito"])expect(layoutsOf(text)).toEqual([]);
  });
});
