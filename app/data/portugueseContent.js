import {balanceOptionOrder} from "../lib/optionOrder.js";
import pilot from "../../content/vnext/portuguese/foundation/portuguese-639-pilot.json";
import wave1 from "../../content/vnext/portuguese/foundation/portuguese-639-wave1.json";
import wave2 from "../../content/vnext/portuguese/foundation/portuguese-639-wave2.json";
import wave3 from "../../content/vnext/portuguese/foundation/portuguese-639-wave3.json";
import wave4 from "../../content/vnext/portuguese/foundation/portuguese-639-wave4.json";
import wave5 from "../../content/vnext/portuguese/foundation/portuguese-639-wave5.json";
import wave6 from "../../content/vnext/portuguese/foundation/portuguese-639-wave6.json";
import wave7 from "../../content/vnext/portuguese/foundation/portuguese-639-wave7.json";
import wave8 from "../../content/vnext/portuguese/foundation/portuguese-639-wave8.json";
import wave9 from "../../content/vnext/portuguese/foundation/portuguese-639-wave9.json";
import wave10 from "../../content/vnext/portuguese/foundation/portuguese-639-wave10.json";
import wave11 from "../../content/vnext/portuguese/foundation/portuguese-639-wave11.json";
import wave12 from "../../content/vnext/portuguese/foundation/portuguese-639-wave12.json";
import wave13 from "../../content/vnext/portuguese/foundation/portuguese-639-wave13.json";
import wave14 from "../../content/vnext/portuguese/foundation/portuguese-639-wave14.json";
import wave15 from "../../content/vnext/portuguese/foundation/portuguese-639-wave15.json";
import wave16 from "../../content/vnext/portuguese/foundation/portuguese-639-wave16.json";
import wave17 from "../../content/vnext/portuguese/foundation/portuguese-639-wave17.json";
import wave18 from "../../content/vnext/portuguese/foundation/portuguese-639-wave18.json";
import difficulty from "../../content/vnext/portuguese/foundation/portuguese-639-difficulty.json";
import {applyPortugueseDifficulty} from "../lib/portugueseDifficulty.js";
import {applyPortugueseRubricObservations} from "./portugueseRubrics.js";
import {withPortugueseAnswerTopics} from "./portugueseAnswerTopics.js";
import {PORTUGUESE_LITERARY_ITEMS} from "./portugueseLiteraryQuestions.js";
import {isRetiredPortugueseItem} from "./portugueseRetired.js";
export {PORTUGUESE_RETIRED_ITEM_PATTERN,isRetiredPortugueseItem} from "./portugueseRetired.js";
import {PORTUGUESE_LITERARY_TRAINING_VARIANTS} from "./portugueseLiteraryTrainingVariants.js";
import {PORTUGUESE_LITERARY_TRAINING_VARIANTS_WAVE3} from "./portugueseLiteraryTrainingVariantsWave3.js";
import {PORTUGUESE_LITERARY_TRAINING_VARIANTS_WAVE4} from "./portugueseLiteraryTrainingVariantsWave4.js";
import {PORTUGUESE_LITERARY_TRAINING_VARIANTS_WAVE5} from "./portugueseLiteraryTrainingVariantsWave5.js";
import {PORTUGUESE_LITERARY_TRAINING_VARIANTS_WAVE6} from "./portugueseLiteraryTrainingVariantsWave6.js";

export const PORTUGUESE_CONTENT_PACKS=[pilot,wave1,wave2,wave3,wave4,wave5,wave6,wave7,wave8,wave9,wave10,wave11,wave12,wave13,wave14,wave15,wave16,wave17,wave18];
export const PORTUGUESE_DIFFICULTY_MATRIX=difficulty;
// Posição da resposta certa: regra única e sem padrão entre perguntas seguidas
// (lib/optionOrder.js), aplicada por cima das rotações antigas por ID.
export const PORTUGUESE_ALL_ITEMS=withPortugueseAnswerTopics(applyPortugueseRubricObservations(applyPortugueseDifficulty([...PORTUGUESE_CONTENT_PACKS.flatMap(pack=>pack.items),...PORTUGUESE_LITERARY_ITEMS,...PORTUGUESE_LITERARY_TRAINING_VARIANTS,...PORTUGUESE_LITERARY_TRAINING_VARIANTS_WAVE3,...PORTUGUESE_LITERARY_TRAINING_VARIANTS_WAVE4,...PORTUGUESE_LITERARY_TRAINING_VARIANTS_WAVE5,...PORTUGUESE_LITERARY_TRAINING_VARIANTS_WAVE6],difficulty))).map(item=>item.responseType==="multiple-choice"?balanceOptionOrder(item,{optionsKey:"options",answerKey:"answerIndex"}):item);

// Banco usado pela app para selecionar perguntas.
export const PORTUGUESE_ITEMS=PORTUGUESE_ALL_ITEMS.filter(item=>!isRetiredPortugueseItem(item));

export function portugueseItemById(id){
  return PORTUGUESE_ALL_ITEMS.find(item=>item.id===id)||null;
}
