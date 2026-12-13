import {readFileSync} from "node:fs";
import {describe,expect,it} from "vitest";

const source=readFileSync(new URL("../../app/components/RankingScreen.js",import.meta.url),"utf8");

// Uma competição por disciplina (decisão do product owner, 2026-12-13): o XP de
// disciplinas diferentes não se soma; cada disciplina tem a sua liga e a sua divisão.
describe("ranking: uma competição por disciplina",()=>{
  it("não tem a opção «Todas» nem textos sobre um XP total",()=>{
    expect(source).not.toMatch(/value="all"/u);
    expect(source).not.toMatch(/Todas as disciplinas/u);
    expect(source).not.toMatch(/XP total/u);
    expect(source).not.toMatch(/globalSummary/u);
  });

  it("escolhe entre as disciplinas do aluno, pela ordem pedagógica, a começar pela ativa",()=>{
    expect(source).toMatch(/const RANKING_SUBJECT_IDS=\["math-a","portuguese","physics-chemistry-a"\]/u);
    expect(source).toMatch(/function rankingSubjectsFor\(s\)/u);
    expect(source).toMatch(/useState\(rankingSubjects\.includes\(s\.activeSubjectId\)\?s\.activeSubjectId:rankingSubjects\[0\]\)/u);
    expect(source).toMatch(/rankingSubjects\.length>1&&<section aria-label="Escolher a competição da disciplina">/u);
    expect(source).toMatch(/<select id="rankingSubjectFilter" className="rankingSubjectSelect" value=\{subjectId\} onChange=\{event=>setSubjectId\(event\.target\.value\)\}>/u);
    expect(source).toMatch(/O XP de uma disciplina não se soma ao das outras/u);
  });

  it("divisão, projeção, liga e último ganho são todos da disciplina escolhida",()=>{
    expect(source).toMatch(/const summary=competitionSummary\(s,Date\.now\(\),\{subjectId\}\)/u);
    expect(source).toMatch(/const projection=leagueProjection\(s,Date\.now\(\),subjectId\)/u);
    expect(source).toMatch(/demoLeaderboard\(s,\{scope,subjectId\}\)/u);
    expect(source).toMatch(/latestCompetitiveActivity\(s,Date\.now\(\),subjectId\)/u);
    expect(source).toMatch(/const divisionMode=scope==="league";/u);
  });

  it("torna explícita a regra do Exame Completo",()=>{
    expect(source).toMatch(/até \+120/u);
    expect(source).toMatch(/Exame Completo/u);
    expect(source).toMatch(/parte da prova respondida, nunca da nota/u);
    expect(source).toMatch(/Uma recompensa por disciplina\/dia/u);
  });

  it("a Missão e o 1.º Diagnóstico contam em cada disciplina",()=>{
    expect(source).toMatch(/A primeira Missão do dia desta disciplina\./u);
    expect(source).toMatch(/Bónus inicial: conta uma vez nesta disciplina\./u);
  });

  it("não apresenta uma atividade de zero XP como último ganho",()=>{
    expect(source).toMatch(/const latestGain=latest\?\.rankedXp>0\?latest:null/u);
    expect(source).toMatch(/latestGain&&<div className="lastRankXp"/u);
    expect(source).not.toMatch(/latest&&<div className="lastRankXp"/u);
  });

  it("mantém ligas pequenas, uma por disciplina",()=>{
    expect(source).toMatch(/até 20 alunos/u);
    expect(source).toMatch(/Cada disciplina tem a sua liga/u);
  });
});

describe("🏆 do cabeçalho: XP desta semana na disciplina ativa",()=>{
  const chrome=readFileSync(new URL("../../app/components/chrome.js",import.meta.url),"utf8");
  const css=["globals.css","apronso-parity.css"].map(file=>readFileSync(new URL(`../../app/${file}`,import.meta.url),"utf8")).join("\n");

  it("mostra o XP competitivo da disciplina ativa, não o XP total da conta",()=>{
    expect(chrome).toMatch(/weekXp=weeklyCompetitiveXp\(s,Date\.now\(\),subject\.id\)/u);
    expect(chrome).toMatch(/className="studentTopXp" onClick=\{\(\)=>go\("ranking"\)\} aria-label=\{`\$\{weekXp\} XP esta semana em \$\{subject\.shortName\|\|subject\.name\}`\}>🏆 <b>\{weekXp\}<\/b>/u);
    expect(chrome).not.toMatch(/🏆 <b>\{s\.xp\}<\/b>/u);
  });

  it("o CSS usa a classe do botão, não o texto do aria-label",()=>{
    // Um seletor pelo fim do aria-label escondeu o botão quando o rótulo mudou.
    expect(css).not.toMatch(/aria-label\$=" XP"/u);
    expect(css).toMatch(/\.studentTopActions>button\.studentTopXp\{display:inline-flex;width:auto\}/u);
  });
});
