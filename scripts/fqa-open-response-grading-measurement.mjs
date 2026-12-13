// Medição da correção automática das respostas abertas de FQ A (2026-12-13).
// Para cada pergunta, quatro respostas escritas de propósito: uma forte escrita de raiz,
// uma cópia das observações da grelha, uma errada que usa o vocabulário certo e uma vaga.
// Uma correção fiável dá mais à forte do que à errada e à vaga. Não corre no gate:
// serve para repetir a medição descrita em docs/content-quality/correcao-respostas-abertas-fqa.md.
// Uso: node scripts/fqa-open-response-grading-measurement.mjs
import {PHYSICS_CHEMISTRY_A_ITEMS} from "../app/data/physicsChemistryFoundation.js";
import {physicsChemistryRubricFor,automaticPhysicsChemistryRubricResult} from "../app/lib/physicsChemistryRubric.js";
const A={
"FQA-R-EQ-01":{
 forte:"Se a reação direta é exotérmica, a inversa absorve energia. Ao aquecer, o sistema evolui no sentido inverso para contrariar a subida de temperatura, por isso forma-se mais reagente e a constante de equilíbrio diminui. Um catalisador não faz isto: torna as duas reações mais rápidas na mesma proporção, de modo que o equilíbrio é atingido mais depressa, mas as concentrações finais e o valor de K ficam iguais.",
 errada:"Aumentar a temperatura favorece o sentido direto, que é exotérmico, e por isso aumenta Kc e altera a composição de equilíbrio. O catalisador também altera a composição de equilíbrio porque acelera mais o sentido direto do que o inverso.",
 vaga:"A temperatura muda o equilíbrio e o catalisador ajuda a reação."},
"FQA-W3-R-MAT-01":{
 forte:"O que decide a temperatura de ebulição não é só a massa das moléculas mas a força com que elas se atraem umas às outras. Se uma das substâncias tem moléculas polares que formam pontes de hidrogénio (por exemplo, tem grupos O–H) e a outra só tem forças de London, é preciso fornecer muito mais energia para afastar as moléculas da primeira, por isso ferve a uma temperatura bem mais alta.",
 errada:"Como as massas molares são semelhantes, a diferença vem das ligações covalentes dentro das moléculas: a que tem ligações mais fortes precisa de mais energia para as partir quando ferve, por isso tem maior temperatura de ebulição.",
 vaga:"Porque são substâncias diferentes e têm propriedades diferentes."},
"FQA-W3-R-WAV-01":{
 forte:"Só aparece corrente quando o número de linhas de campo que atravessa as espiras está a mudar. Ao aproximar ou afastar o íman, esse número varia e surge uma f.e.m. induzida, que faz passar corrente no circuito fechado. Se nada se mexe, o fluxo fica sempre igual e não há f.e.m., logo não há corrente.",
 errada:"O íman tem carga elétrica e ao mover-se empurra os eletrões da bobina, criando corrente. Quando está parado, o campo magnético desaparece e por isso não há corrente.",
 vaga:"Porque o íman faz corrente quando se mexe."},
"FQA-R-ELEM-01":{
 forte:"Os eletrões de um átomo só podem ter certas energias. Quando um eletrão desce de um nível para outro mais baixo, liberta um fotão com energia igual à diferença entre os níveis, o que dá uma risca de cor bem definida. Como cada elemento tem os seus próprios níveis, o conjunto de riscas é diferente de elemento para elemento e funciona como uma impressão digital.",
 errada:"Os espectros identificam os elementos porque cada elemento tem uma massa diferente, e os átomos mais pesados emitem riscas de maior energia. As transições eletrónicas entre níveis de energia são iguais em todos os átomos.",
 vaga:"Porque cada elemento tem uma cor."},
"FQA-W3-R-ENE-01":{
 forte:"Uma máquina térmica funciona em ciclos, recebendo energia de um corpo quente. Para voltar ao estado inicial e repetir o ciclo, tem obrigatoriamente de ceder parte dessa energia a um corpo mais frio. A Segunda Lei diz que não existe nenhuma máquina cíclica cujo único efeito seja transformar todo o calor recebido em trabalho, por isso o rendimento é sempre menor do que 100%.",
 errada:"Não converte tudo porque há atrito nas peças; se a máquina fosse perfeita, sem atrito, converteria toda a energia recebida por aquecimento em trabalho, e a Segunda Lei permite isso.",
 vaga:"Porque há perdas de energia."},
"FQA-R-MEC-01":{
 forte:"A aceleração é a inclinação da reta no intervalo: divide-se a variação da velocidade pelo intervalo de tempo; se a velocidade diminui, a inclinação é negativa e a aceleração também. O deslocamento é a área entre o gráfico e o eixo do tempo, contando como negativa a parte abaixo do eixo. Para a distância percorrida soma-se o valor absoluto de todas as áreas.",
 errada:"A aceleração é a área debaixo do gráfico velocidade-tempo e o deslocamento é o declive. A distância e o deslocamento são sempre iguais, por isso não é preciso considerar áreas negativas.",
 vaga:"Usa-se o gráfico para calcular."}
};
const rows=[];
for(const [id,answers] of Object.entries(A)){
  const item=PHYSICS_CHEMISTRY_A_ITEMS.find(x=>x.id===id);
  const grelha=physicsChemistryRubricFor(item).flatMap(c=>(c.observations||[]).map(o=>o.label)).join(" ");
  const all={forte:answers.forte,grelha,errada:answers.errada,vaga:answers.vaga};
  const row={id,max:item.maxPoints};
  for(const [k,text] of Object.entries(all)){
    const r=automaticPhysicsChemistryRubricResult(item,text);
    row[k]=r.provisionalPoints;
  }
  rows.push(row);
}
console.log("| Pergunta | Máx. | Forte (escrita de raiz) | Copia a grelha | Errada com vocabulário certo | Vaga |");
console.log("| --- | --- | --- | --- | --- | --- |");
for(const r of rows)console.log(`| ${r.id} | ${r.max} | ${r.forte} | ${r.grelha} | ${r.errada} | ${r.vaga} |`);
const sum=k=>rows.reduce((s,r)=>s+(r[k]||0),0),max=rows.reduce((s,r)=>s+r.max,0);
console.log(`| Total | ${max} | ${sum("forte").toFixed(1)} | ${sum("grelha").toFixed(1)} | ${sum("errada").toFixed(1)} | ${sum("vaga").toFixed(1)} |`);
