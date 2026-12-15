// Normalização única de um estado vindo da cloud antes de o aplicar localmente.
// Usada pelo ecrã Conta e progresso e pela sincronização automática.
//
// O motor de Matemática A (com o banco de perguntas, ~1,3 MB) só é preciso para
// recalibrar os scores e migrar os IDs pedagógicos quando se junta progresso da
// conta. Por isso não é importado aqui de forma estática: quem sincroniza chama
// `loadCloudMathEngine()` antes de `normalizeAfterCloud()`. Assim, um aluno de
// Português ou FQ A com conta não descarrega o banco de Matemática ao abrir a app
// (Fase 1 do plano «app de topo», 2026-12-14). O resultado é o mesmo de antes.
import {migrateCloudSync} from "./cloudReliability.js";
import {migrateDailyMission} from "./dailyMission.js";
import {migrateCompetition} from "./competition.js";
import {migrateEngagement} from "./engagement.js";
import {migrateSubjectXp} from "./subjectXp.js";

let mathEngine=null;
let mathEnginePromise=null;

export function loadCloudMathEngine(){
  if(mathEngine)return Promise.resolve(mathEngine);
  if(!mathEnginePromise){
    mathEnginePromise=import("./engine.js").then(module=>{mathEngine=module;return module}).catch(error=>{
      mathEnginePromise=null;
      throw error;
    });
  }
  return mathEnginePromise;
}

export function cloudMathEngineReady(){
  return !!mathEngine;
}

export function normalizeAfterCloud(base){
  if(!mathEngine)throw new Error("normalizeAfterCloud: carregar primeiro o motor com loadCloudMathEngine().");
  return migrateSubjectXp(
    migrateCloudSync(
      migrateDailyMission(
        migrateCompetition(
          migrateEngagement(
            mathEngine.migratePedagogicalIds({
              ...base,
              scores:mathEngine.recalibrateAllScores(base.scores)
            })
          )
        )
      )
    )
  );
}
