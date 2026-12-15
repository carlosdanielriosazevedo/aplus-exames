import {readFileSync} from "node:fs";
import {describe,expect,it} from "vitest";
import {cloudMathEngineReady,loadCloudMathEngine,normalizeAfterCloud} from "../../app/lib/cloudApply.js";
import {migrateCloudSync} from "../../app/lib/cloudReliability.js";
import {migrateDailyMission} from "../../app/lib/dailyMission.js";
import {migrateCompetition} from "../../app/lib/competition.js";
import {migrateEngagement} from "../../app/lib/engagement.js";
import {migrateSubjectXp} from "../../app/lib/subjectXp.js";

const read=path=>readFileSync(new URL(`../../${path}`,import.meta.url),"utf8");

// Fase 1 do plano «app de topo» (2026-12-14): a sincronização da conta não pode
// trazer o banco de Matemática A no arranque de Português e FQ A.
describe("cloudApply · motor de Matemática A só quando se junta progresso",()=>{
  it("não importa o motor de forma estática",()=>{
    const source=read("app/lib/cloudApply.js");
    expect(source).not.toMatch(/^\s*import\s[^;]*from\s+["']\.\/engine(\.js)?["']/mu);
    expect(source).toMatch(/import\(["']\.\/engine\.js["']\)/u);
    for(const component of ["app/components/CloudSyncLayer.js","app/components/AccountCloud.js"]){
      expect(read(component)).not.toMatch(/from\s+["']\.\.\/lib\/engine["']/u);
    }
  });

  it("recusa normalizar antes de o motor estar carregado (nunca salta a migração em silêncio)",()=>{
    expect(cloudMathEngineReady()).toBe(false);
    expect(()=>normalizeAfterCloud({scores:{}})).toThrow(/loadCloudMathEngine/u);
  });

  it("depois de carregado, dá o mesmo resultado que a composição de antes",async()=>{
    const engine=await loadCloudMathEngine();
    expect(cloudMathEngineReady()).toBe(true);
    expect(await loadCloudMathEngine()).toBe(engine);
    const base={xp:40,scores:engine.emptyScores(),profile:{schoolYear:"12.º",syllabus:"most",optionalTopics:[],taughtSubtopicIds:[]},missionHistory:[],selectedSubjectIds:["portuguese"],activeSubjectId:"portuguese"};
    const before=migrateSubjectXp(migrateCloudSync(migrateDailyMission(migrateCompetition(migrateEngagement(
      engine.migratePedagogicalIds({...base,scores:engine.recalibrateAllScores(base.scores)})
    )))));
    const strip=value=>JSON.parse(JSON.stringify(value,(key,v)=>/At$/u.test(key)&&typeof v==="number"?0:v));
    expect(strip(normalizeAfterCloud(base))).toEqual(strip(before));
  });

  it("a sincronização carrega o motor antes de juntar e volta a decidir com o estado atual",()=>{
    const sync=read("app/components/CloudSyncLayer.js");
    expect(sync).toMatch(/\(decision\.action==="apply_remote"\|\|decision\.action==="merge_remote"\)&&!cloudMathEngineReady\(\)/u);
    expect(sync).toMatch(/state=stateRef\.current;step--;continue;/u);
    const account=read("app/components/AccountCloud.js");
    expect((account.match(/prepareCloudMerge\(\)/gu)||[]).length).toBeGreaterThanOrEqual(3);
  });
});
