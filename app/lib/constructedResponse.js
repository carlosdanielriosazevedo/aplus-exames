import {canonicalPolynomial,equivalentPolynomial,equivalentPolynomialEquation,polynomialFactorCount} from "./polynomial.js";
export {CONSTRUCTED_RESPONSE_BANK} from "./constructedResponseBank.js";
export {COMPLETION_RESPONSE_BANK} from "./completionResponseBank.js";
import {scoreIaveStep,iaveSituationLabel,dependentStepCap,applyIaveGlobalPenalties,iaveGlobalPenalty} from "./iaveScoring.js";
import {buildScoreExplainability} from "./scoreExplainability.js";
import {clausesIn,cleanMathPunctuation,isFinal,isPlainNumber,listedIn,nameKey,sentencesIn,sidesOf,splitStatements,structure} from "./mathWriting.js";
import {unknownsIn} from "./mathReadings.js";
import {developmentOutcome} from "./stepDevelopment.js";
import {remembered,rememberedFor} from "./remembered.js";
import {answerValue,dependenciesOf,expectedValue,functionOf,hasChain,miscopiedData,needsEarned,needsOneRight,onlyCopies,ownSpec,rebuiltStep,sameAnswerValue,miscalculatedStart} from "./stepChains.js";
import {derivativeAttempt} from "./derivativeStep.js";
import {sameShape} from "./answerShapes.js";
import {hasSentenceRule,sentenceOutcome} from "./answerSentences.js";
import {misnaming,namesDerivative,otherForm,renamedAnswer,speaksOf,usesLetter} from "./answerNames.js";
import {asLimit,equivalentWriting,otherUnknown,withoutLimit} from "./answerWriting.js";
import {partsInView,withImpliedSteps,withStepsInView} from "./stepsInView.js";
import {MATH_FINAL_RESULTS,MATH_REQUIRED_PROCESS} from "../data/mathStepViews.js";
import {calculationValue,wrongLines} from "./lineChecks.js";
import {isOtherRounding,withRounding} from "./rounding.js";
import {inconsistentLine} from "./lineEquivalences.js";
import {withSingleSlips} from "./singleSlip.js";
import {asMath,layoutsOf,piecesOfLine} from "./plainWriting.js";
import {spoken,withBareMath} from "./spokenMath.js";
import {complexOf,evaluate,exact,near} from "./stepValues.js";
import {globalPenaltyText} from "./stepOutcome.js";
export {stepFeedback,stepOutcome} from "./stepOutcome.js";
export function responseType(question){return question?.response?.type||"choice"}
export function isConstructedResponse(question){return !["choice","completion"].includes(responseType(question))}
export function completionFilledCount(question,answer){
  return (question.response?.blanks||[]).filter(blank=>Number.isInteger(answer?.[blank.id])&&answer[blank.id]>=0&&answer[blank.id]<blank.options.length).length;
}
const hasText=value=>typeof value==="string"&&value.trim().length>0;

export function isResponseAnswered(question,answer){
  if(responseType(question)==="completion")return completionFilledCount(question,answer)>0;
  if(responseType(question)==="choice")return Number.isInteger(answer);
  if(responseType(question)==="stepwise")return hasText(answer)||hasText(answer?.working)||Object.values(answer?.steps||{}).some(hasText);
  return hasText(answer);
}

const normalizedInput=remembered(text=>text.trim().replace(/−/g,"-").replace(/\s+/g,"").replace(",", "."));
const normalizedExpression=remembered(text=>normalizedInput(text).toLowerCase().replace(/º/g,"°").replace(/′/g,"'").replace(/²/g,"^2").replace(/³/g,"^3").replace(/[×·]/g,"*").replace(/:/g,"/"));
// A mesma expressão com outra notação não é outra resposta: «3·x», «3*x» e «3x»; «1,07⁵» e
// «1,07^5». Compara só a escrita: o que é apenas equivalente não passa por aqui.
const writtenForm=remembered(text=>{
  const powers=text.replace(/\s[vV]\s/g," ou ").replace(/⁻?[⁰¹²³⁴⁵⁶⁷⁸⁹]+/gu,power=>"^"+[...power].map(digit=>digit==="⁻"?"-":"⁰¹²³⁴⁵⁶⁷⁸⁹".indexOf(digit)).join(""));
  return trigonometricForm(normalizedExpression(powers)
    // «∨» e «ou», «sen» e «sin», «tg» e «tan», «∫₀²» e «∫_0^2», «pi» e «π»
    .replace(/∨/g,"ou").replace(/∧/g,"e").replace(/sen(?!ã)/g,"sin").replace(/tg/g,"tan").replace(/pi/g,"π").replace(/sqrt|raiz/g,"√")
    .replace(/[₀₁₂₃₄₅₆₇₈₉]+/gu,run=>"_"+[...run].map(digit=>"₀₁₂₃₄₅₆₇₈₉".indexOf(digit)).join("")))
    .replace(/([\p{L}\d)])\*(?=[\p{L}(√])/gu,"$1")
    // «y−(−1)» e «y+1»; «2×3+(−1)×4» e «2×3−1×4»
    .replace(/-\(-([^()+-]+)\)(?!\^)/g,"+$1").replace(/\+\(-([^()+-]+)\)(?!\^)/g,"-$1");
});
// «2cis(θ)», «2e^(iθ)» e «2(cos θ+i sin θ)» são a mesma forma trigonométrica, com ou sem
// parênteses no ângulo.
function trigonometricForm(text){
  const form=angle=>`(cos(${angle})+isin(${angle}))`;
  return text.replace(/cis\(([^()]*)\)/g,(match,angle)=>form(angle))
    .replace(/e\^\(([^()]*)\)/g,(match,exponent)=>(exponent.match(/i/g)||[]).length===1?form(exponent.replace(/\*?i\*?/,"")):match)
    .replace(/(sin|cos|tan|ln)\(([^()+-]*)\)(?![*/^\d(])/g,"$1$2");
}
// Entre algarismos, o ponto tanto pode ser decimal como sinal de vezes («2.2+3» por «2×2+3»).
// Numa lista, tanto se separa com vírgula como com ponto e vírgula («A=3, B=1, C=0»).
const writtenForms=value=>[String(value??""),String(value??"").replace(/(\d)\.(?=\d)/g,"$1·"),String(value??"").replace(/,\s+/g,";")].map(writtenForm);
// «f(x)=», «P(5)=», «uₙ=» e «G=» só dizem o nome do que se calcula e podem faltar. «x=3»,
// «y=2x−1», «x(2−x)=0» e «tg(45°)=h/20» não têm nome: a igualdade é a própria resposta.
const withoutOptionalName=candidate=>String(candidate).replace(/^\s*(?:[fghsv\p{Lu}][′']*\([^()=]*\)|\p{L}(?:ₙ|_n)|\p{Lu}{1,2})\s*=/u,"");
function normalizedWords(value){
  const base=String(value??"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[−–—]/g,"-").replace(/\s+/g," ").trim();
  const numberWords={zero:"0",um:"1",uma:"1",dois:"2",duas:"2",tres:"3",quatro:"4",cinco:"5",seis:"6",sete:"7",oito:"8",nove:"9",dez:"10"};
  return base.replace(/\b(zero|um|uma|dois|duas|tres|quatro|cinco|seis|sete|oito|nove|dez)\b/g,word=>numberWords[word]||word);
}
function escapeRegex(value){return String(value).replace(/[.*+?^$()|[\]\\{}]/g,"\\$&")}
function conceptPresent(input,candidate){
  const concept=normalizedWords(candidate);
  if(!concept)return false;
  if(/^-?\d+(?:[.,]\d+)?$/u.test(concept)){
    const escaped=escapeRegex(concept);
    const pattern=concept.startsWith("-")
      ?new RegExp("(?:^|[^0-9])"+escaped+"(?:$|[^0-9])","u")
      :new RegExp("(?:^|[^0-9-])"+escaped+"(?:$|[^0-9])","u");
    if(pattern.test(input))return true;
  }else if(new RegExp("(?:^|\\b)"+escapeRegex(concept)+"(?:\\b|$)","u").test(input))return true;
  if(concept.endsWith("r")&&concept.length>=6){
    const stem=concept.slice(0,-1);
    return new RegExp("\\b"+escapeRegex(stem)+"[a-z]*\\b","u").test(input);
  }
  return false;
}
function conceptGroupsMatch(spec,input){
  const groups=Array.isArray(spec?.conceptGroups)?spec.conceptGroups:[];
  if(!groups.length||!input)return false;
  const allCandidates=groups.flat().map(normalizedWords).filter(Boolean);
  const explicitNegation=allCandidates.some(candidate=>candidate.includes("nao")&&conceptPresent(input,candidate));
  if(/\b(?:nao|nunca|jamais)\b/u.test(input)&&!explicitNegation)return false;
  return groups.every(group=>group.some(candidate=>conceptPresent(input,candidate)));
}
function optionalUnitOmissionMatches(input,candidate){
  const normalizedCandidate=normalizedWords(candidate).replace(/[.!]$/g,"");
  const withoutUnit=normalizedCandidate.replace(/\s*(?:€|eur|euros?|%|º|graus?|mm|cm|dm|km|m|mg|g|kg|ml|cl|dl|l)\s*$/u,"").trim();
  return withoutUnit!==normalizedCandidate&&input.replace(/[.!]$/g,"")===withoutUnit;
}

function withoutPrefix(value){return normalizedInput(value).replace(/^[\p{L}′']+(?:\([^)]*\))?=/u,"")}
function parseNumeric(value){
  const input=withoutPrefix(value);
  if(!/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(input))return null;
  const parsed=Number(input);return Number.isFinite(parsed)?parsed:null;
}
function parseFraction(value){
  const match=withoutPrefix(value).match(/^([+-]?\d+)\/([+-]?\d+)$/);
  if(!match)return null;
  const numerator=Number(match[1]),denominator=Number(match[2]);
  if(!Number.isSafeInteger(numerator)||!Number.isSafeInteger(denominator)||denominator===0)return null;
  return {numerator,denominator};
}
function decimalExactness(value,target){
  const input=withoutPrefix(value);
  const match=input.match(/^([+-]?(?:\d+\.\d+|\.\d+))$/);
  if(!match)return null;
  const parsed=Number(match[1]);
  if(!Number.isFinite(parsed))return null;
  const decimals=(match[1].split(".")[1]||"").length;
  const exactTolerance=Number.EPSILON*Math.max(1,Math.abs(target))*4;
  return {parsed,decimals,exact:Math.abs(parsed-target)<=exactTolerance,looksRounded:Math.abs(parsed-target)<=0.5*Math.pow(10,-decimals)+Number.EPSILON};
}
function highConfidenceTranscriptionSlip(previousPart,finalPart,target,tolerance){
  const previous=parseNumeric(previousPart),final=parseNumeric(finalPart);
  if(previous===null||final===null||Math.abs(previous-target)>tolerance||Math.abs(final-target)<=tolerance)return false;
  const a=normalizedInput(previousPart).replace(/^\+/,"");
  const b=normalizedInput(finalPart).replace(/^\+/,"");
  const unsignedA=a.replace(/^[+-]/,"");
  const unsignedB=b.replace(/^[+-]/,"");
  if(unsignedA===unsignedB&&a!==b)return true;
  if(a.length!==b.length)return false;
  let changes=0;
  for(let i=0;i<a.length;i++)if(a[i]!==b[i])changes++;
  return changes===1;
}
function decimalPlaces(value){
  const input=withoutPrefix(value);
  const match=input.match(/^[+-]?\d+(?:\.(\d+))?$/);
  if(!match)return null;
  return (match[1]||"").length;
}
function roundedValue(value,decimals){
  const factor=10**decimals;
  return Math.round((Number(value)+Number.EPSILON)*factor)/factor;
}
function highConfidenceWrongFinalRounding(spec,row){
  const decimals=Number(spec?.rounding?.decimals);
  const source=Number(spec?.rounding?.sourceValue);
  if(!row||!Number.isInteger(decimals)||decimals<0||decimals>10||!Number.isFinite(source)||row.values.length<2)return false;
  const expected=Number(spec.value);
  const mathematicallyRounded=roundedValue(source,decimals);
  const scale=Math.max(1,Math.abs(expected),Math.abs(source));
  if(!Number.isFinite(expected)||Math.abs(expected-mathematicallyRounded)>Number.EPSILON*scale*16)return false;
  const previous=row.values.at(-2),final=row.values.at(-1);
  if(Math.abs(previous-source)>Number.EPSILON*scale*16||Math.abs(final-expected)<=Number.EPSILON*scale*16)return false;
  if(decimalPlaces(row.parts.at(-1))!==decimals)return false;
  const unit=10**(-decimals);
  return Math.abs(final-expected)<=unit+Number.EPSILON*scale*16;
}
function matchesPropagatedApproximation(spec,value){
  const parsed=parseNumeric(value);
  if(parsed===null||!Array.isArray(spec?.propagatedApproximationValues))return false;
  return spec.propagatedApproximationValues.some(candidate=>Number.isFinite(Number(candidate))&&Math.abs(parsed-Number(candidate))<=Number.EPSILON*Math.max(1,Math.abs(parsed),Math.abs(Number(candidate)))*16);
}
function normalizedDeclaredStepValue(spec,value){
  if(spec?.type==="text")return normalizedWords(value).replace(/[.!]$/g,"");
  if(spec?.type==="expression")return normalizedExpression(value);
  return normalizedInput(value);
}
function declaredExactIssue(spec,value,key){
  if(!hasText(value)||!Array.isArray(spec?.[key]))return null;
  const actual=normalizedDeclaredStepValue(spec,value);
  return spec[key].map(entry=>typeof entry==="string"?{value:entry}:entry).find(entry=>entry&&hasText(entry.value)&&normalizedDeclaredStepValue(spec,entry.value)===actual)||null;
}
function declaredIncompleteStep(spec,value){
  if(!hasText(value)||!Array.isArray(spec?.incompleteAccepted))return null;
  const actual=normalizedDeclaredStepValue(spec,value);
  return spec.incompleteAccepted.find(entry=>entry&&typeof entry==="object"&&hasText(entry.value)&&typeof entry.missingOnlyFinalPassage==="boolean"&&normalizedDeclaredStepValue(spec,entry.value)===actual)||null;
}
function declaredIntermediateRounding(spec,value){
  if(!hasText(value)||!Array.isArray(spec?.intermediateRoundingAccepted))return null;
  const actual=normalizedDeclaredStepValue(spec,value);
  return spec.intermediateRoundingAccepted.find(entry=>hasText(entry)&&normalizedDeclaredStepValue(spec,entry)===actual)||null;
}
function declaredUpstreamErrorEffect(spec,value,stepResults){
  if(!hasText(value)||!Array.isArray(spec?.errorEffects))return null;
  const actual=normalizedDeclaredStepValue(spec,value);
  return spec.errorEffects.find(effect=>{
    if(!effect||typeof effect.from!=="string"||typeof effect.difficultyReduced!=="boolean"||!Array.isArray(effect.reasons)||!effect.reasons.length||!Array.isArray(effect.accepted)||!effect.accepted.length)return false;
    const upstream=stepResults.find(row=>row.stepId===effect.from);
    if(!upstream||!effect.reasons.includes(upstream.reason))return false;
    return effect.accepted.some(candidate=>hasText(candidate)&&normalizedDeclaredStepValue(spec,candidate)===actual);
  })||null;
}
function declaredInstructionViolation(spec,value){
  const issue=declaredExactIssue(spec,value,"instructionViolationAccepted");
  if(!issue||!Array.isArray(issue.dependentStepIds))return null;
  const dependentStepIds=issue.dependentStepIds.filter(id=>typeof id==="string"&&id.length>0);
  return {...issue,dependentStepIds};
}
function declaredImplicitRule(spec){
  const rule=spec?.implicitNonCalculation;
  if(!rule||!Array.isArray(rule.evidence)||!Array.isArray(rule.dependentStepIds))return null;
  const validEvidence=rule.evidence.filter(entry=>entry&&typeof entry.from==="string"&&Array.isArray(entry.accepted)&&entry.accepted.some(hasText));
  if(!validEvidence.length)return null;
  return {...rule,evidence:validEvidence,dependentStepIds:rule.dependentStepIds.filter(id=>typeof id==="string"&&id.length>0)};
}
function implicitEvidenceMatches(question,answer,rule){
  return rule.evidence.some(entry=>{
    const sourceSpec=question.response.steps.find(stepSpec=>stepSpec.id===entry.from);
    const sourceValue=answer?.steps?.[entry.from];
    if(!sourceSpec||!hasText(sourceValue))return false;
    const actual=normalizedDeclaredStepValue(sourceSpec,sourceValue);
    return entry.accepted.some(candidate=>hasText(candidate)&&normalizedDeclaredStepValue(sourceSpec,candidate)===actual);
  });
}

function correctedStepValue(value){
  const raw=String(value??"");
  const parts=raw.split(/\b(?:corrigindo|corrijo|retifico|retificando|na verdade|pensando melhor|melhor dizendo)\b\s*:?\s*/iu);
  if(parts.length<2)return value;
  const tail=parts.at(-1)?.trim();
  return tail||value;
}

function textFinalNumberContradictsExpected(spec,value){
  const expectedNumbers=String(spec?.expected??"").replace(",",".").match(/-?\d+(?:\.\d+)?/g)||[];
  if(!expectedNumbers.length)return false;
  const expectedFinal=Number(expectedNumbers.at(-1));
  if(!Number.isFinite(expectedFinal))return false;
  const normalized=normalizedWords(value).replace(",",".");
  const claimMatches=[...normalized.matchAll(/(?:limite|zero|media|mínimo|minimo|capital|valor|resultado)\s+(?:e|é|vale|=)\s*(-?\d+(?:\.\d+)?)/gu)];
  if(!claimMatches.length)return false;
  const claimed=Number(claimMatches.at(-1)?.[1]);
  return Number.isFinite(claimed)&&Math.abs(claimed-expectedFinal)>Number.EPSILON;
}

// Segunda revisão por IA do Modelo 2 (2026-12-05). Extensões pedidas pelo próprio
// item (opt-in), exceto a leitura de cadeias de igualdades, que vale para todos:
// «r=√25=5» lia-se como formato inválido e dava zero.
function stripOptionalUnit(spec,value){
  // «63,6°» quando a etapa já pede a amplitude em graus.
  const units=[...(Array.isArray(spec?.optionalUnits)?spec.optionalUnits:[]),...(spec?.type==="numeric"&&/\bgraus\b/iu.test(spec.label||"")?["°","º","graus"]:[])];
  if(!units.length||typeof value!=="string")return value;
  for(const unit of units){
    const pattern=new RegExp("\\s*"+escapeRegex(unit)+"\\s*$","u");
    // «63,61°≈63,6°»: a mesma unidade nos membros de trás.
    if(pattern.test(value))return value.replace(pattern,"").replace(new RegExp(`(?<=\\d)\\s*${escapeRegex(unit)}(?=\\s*[=≈])`,"gu"),"");
  }
  return value;
}
// Unidades que o enunciado usa («a 20 m da base», «cobra 4 €»): o aluno pode escrevê-las no fim.
const UNITS=[["€","euros","euro","eur"],["m/s"],["km/h"],["km","quilómetros"],["cm","centímetros"],["mm"],["m","metros"],["kg"],["g","gramas"],["s","segundos"],["min","minutos"],["anos"]];
function withQuestionUnits(question,spec){
  if(spec.type!=="numeric")return spec;
  const label=String(spec.label||""),money=/preço|custo|juro|capital|montante|lucro|saldo/iu.test(label);
  const uses=(text,before)=>group=>group.some(unit=>new RegExp(`(?:${before})${escapeRegex(unit)}(?![\\p{L}/])`,"u").test(text));
  // «Valor de s′(2), em m/s» aceita só m/s; um preço, só euros.
  const named=UNITS.filter(uses(label,"\\bem\\s+"));
  const units=named.length?named:UNITS.filter(uses(String(question?.q||""),"\\d\\s*|\\bem\\s+")).filter(([unit])=>(unit==="€")===money&&unit!=="anos");
  return units.length?{...spec,optionalUnits:[...(Array.isArray(spec.optionalUnits)?spec.optionalUnits:[]),...units.flat()]}:spec;
}
// A etapa com o que a correção precisa de saber da pergunta: unidades, dados do enunciado e as
// expressões pedidas antes (repeti-las não é fazer esta etapa).
const inQuestion=rememberedFor((question,spec)=>{
  const steps=question?.response?.steps||[],position=steps.findIndex(other=>other.id===spec.id);
  return {...withQuestionUnits(question,spec),question,asked:question,position,key:`${question?.id}/${spec.id}`,earlierSteps:steps.slice(0,Math.max(0,position)).filter(other=>other.type==="expression")};
});
// «f′(x)=3x²−2» também se aceita sem o nome; em «3x−12=0» a igualdade é a própria resposta.
function nameIsOptional(spec){
  const [,...rest]=sidesOf(splitStatements(spec.expected).at(-1)||"");
  return spec.type==="expression"&&(!rest.length||gradeWholeStep(spec,rest.join("=")).correct);
}
function prefixAccepted(spec,typedPrefix,expectedPrefix){
  const typed=normalizedExpression(typedPrefix),written=writtenForms(typedPrefix);
  if([expectedPrefix,...(spec.prefixes||[])].some(prefix=>normalizedExpression(prefix)===typed||written.includes(writtenForm(prefix))))return true;
  return (spec.prefixPatterns||[]).some(pattern=>new RegExp(pattern,"u").test(typed));
}
function chainValueConflicts(spec,segments,finalValue){
  if(!Number.isFinite(finalValue))return false;
  const tolerance=Math.max(0,Number(spec.tolerance)||0)+Number.EPSILON*Math.max(1,Math.abs(finalValue))*16;
  return segments.some(segment=>{
    const numeric=parseNumeric(segment);
    if(numeric!==null)return Math.abs(numeric-finalValue)>tolerance;
    const fraction=parseFraction(segment);
    return fraction?Math.abs(fraction.numerator/fraction.denominator-finalValue)>tolerance:false;
  });
}
// «na forma de fração»: só então um número decimal exato («0,6») não tem a forma pedida.
const asksForFraction=spec=>/fra[cç][ãa]o/iu.test(`${spec.label||""} ${spec.asked?.q||""}`);
// «Valor antes do arredondamento»: «1402,55» também serve, arredondado ou truncado, com pelo menos uma
// casa decimal. Os critérios só mandam não arredondar de mais nos cálculos intermédios.
function unroundedValue(spec,input){
  if(!/antes do arredondamento/iu.test(spec.label||""))return false;
  const typed=parseNumeric(input),decimals=decimalPlaces(input);
  const gap=Number(spec.value)-typed,unit=10**-(decimals||0);
  return typed!==null&&decimals>0&&(Math.abs(gap)<=unit/2+1e-12||(gap>=0&&gap<unit));
}
const greatestCommonDivisor=(a,b)=>{a=Math.abs(a);b=Math.abs(b);while(b)[a,b]=[b,a%b];return a;};
// «F(x)=e^x+x²+C, C∈ℝ»: a indicação do domínio da constante não muda a expressão.
function withoutConstantDomain(input){
  return input.replace(/(?:[,.;]|,?com)?\(?[ck]∈(?:ℝ|ir|r)\)?$/u,"");
}

// Resolução escrita na etapa, avaliada pelos critérios gerais do IAVE (stepDevelopment.js).
// `others`: nomes das grandezas das outras etapas («1,42²=1,9881» não responde a «1,41²»).
function developmentOf(spec,value,others=[]){
  const expectedPrefix=String(spec.expected).includes("=")?String(spec.expected).split("=")[0]:null;
  // «f cresce em …» noutra escrita só se lê numa afirmação inteira: o «2» de «x=−4 ou x=2» não é a solução.
  const statements=new Set(splitStatements(value));
  return developmentOutcome(spec,value,{accepts:statement=>gradeWholeStep(spec,statement).correct||(statements.has(statement)&&sameShape(spec,statement)==="same"),isName:name=>prefixAccepted(spec,name,expectedPrefix),others,clean:statement=>stripOptionalUnit(spec,statement),start:spec.startsFrom||null,repeats:text=>(spec.earlierSteps||[]).some(other=>gradeWholeStep(other,text).correct)});
}
const otherQuantities=rememberedFor((question,spec)=>{
  return (question?.response?.steps||[]).filter(other=>other!==spec&&["numeric","fraction","expression"].includes(other.type)).flatMap(other=>{
    const [first,...rest]=String(other.expected??"").split("="),expression=other.type==="expression";
    const value=expression?rest.at(-1):other.type==="fraction"?`${other.numerator}/${other.denominator}`:String(other.value);
    const named=rest.length&&(!expression||/^[\p{L}|‖][\p{L}\d₀-₉ₙ′'|‖_]*(?:\([^()]*\))?$/u.test(first.trim()));
    return [...(named?[first]:[]),...(expression?[]:other.prefixes||[])].map(name=>({name,value,formula:expression}));
  });
});
function withDevelopment(spec,direct,outcome){
  if(outcome.verdict==="correct")return {...direct,status:"correct",correct:true,points:spec.points,reason:null,...(outcome.unread?{unverifiedSteps:true}:{})};
  if(outcome.verdict==="notation"){
    // Situação 18: a etapa fica certa; o ponto sai da soma das pontuações (gradeResponse).
    const reason="formal_notation_error";
    return {...direct,status:"correct",correct:true,points:spec.points,reason,iaveSituation:iaveSituationLabel(reason),classificationConfidence:"high",runningEquality:true,slips:[outcome.note]};
  }
  if(outcome.verdict==="slip"){
    // Situações 7 e 8: um ponto por cada engano, na etapa onde acontece.
    const reason=outcome.errors.every(error=>error.copied)?"copied_number_or_sign_error":"occasional_calculation_error";
    const points=Math.max(0,scoreIaveStep({maxPoints:spec.points,basePoints:spec.points,reason})-(outcome.errors.length-1));
    return {...direct,status:points?"partial":"incorrect",correct:false,points,reason,iaveSituation:iaveSituationLabel(reason),classificationConfidence:"high",slips:outcome.errors.map(error=>error.note),finalSlip:!!outcome.final,...(outcome.carried?{carriedSlip:true}:{})};
  }
  if(outcome.verdict==="concept"){
    // Situação 9: uma regra mal aplicada, com o resto coerente.
    const reason="conceptual_error",points=Math.max(0,scoreIaveStep({maxPoints:spec.points,basePoints:spec.points,reason})-(outcome.errors.length-1));
    return {...direct,status:points?"partial":"incorrect",correct:false,points,reason,iaveSituation:iaveSituationLabel(reason),classificationConfidence:"high",slips:outcome.errors.map(error=>error.note),wrongRule:true};
  }
  if(outcome.verdict==="incomplete"){
    // Situação 10: está certo até onde chegou, mas falta acabar.
    const reason="incomplete_step",missingOnlyFinalPassage=outcome.onlyLast,points=scoreIaveStep({maxPoints:spec.points,basePoints:spec.points,reason,missingOnlyFinalPassage});
    return {...direct,status:points?"partial":"incorrect",correct:false,points,reason,iaveSituation:iaveSituationLabel(reason),classificationConfidence:"high",missingOnlyFinalPassage,unfinished:outcome.left};
  }
  if(outcome.verdict==="conflict")return {...direct,status:"incorrect",correct:false,points:0,reason:"conflicting_results"};
  return direct.correct?direct:{...direct,status:"needs_review",reason:"not_verified"};
}
// Uma frase que diz o que se pede, toda ou em parte (answerSentences.js). Situação 10: aquela a que
// falta uma parte vale metade, no máximo.
function withSentence(spec,direct){
  if(!hasSentenceRule(spec.key))return direct;
  const found=sentenceOutcome(spec.key,spec,direct.answer);
  // As ideias soltas do item («zero», «4») não chegam: «f(0)=4» também as tem.
  if(!found)return direct.correct&&!gradeWholeStep({...spec,conceptGroups:null},direct.answer).correct?{...direct,status:"incorrect",correct:false,points:0,reason:"not_verified"}:direct;
  if(found.wrong)return {...direct,status:"incorrect",correct:false,points:0,reason:"conceptual_error",iaveSituation:iaveSituationLabel("conceptual_error"),classificationConfidence:"high",contradicts:found.wrong};
  if(!found.share)return {...direct,status:"incorrect",correct:false,points:0,reason:"not_verified"};
  return found.share===1?asRight(spec,direct):withReason(spec,direct,"incomplete_step",{lacks:found.missing,missingOnlyFinalPassage:false});
}
// «AB=4,47» quando o valor exato é √20 (situação 13).
function approximates(spec,value){
  const [,decimals]=String(sidesOf(splitStatements(value).at(-1)||"").at(-1)).trim().match(/^[−-]?\d+[.,](\d+)$/)||[];
  const typed=decimals&&parseNumeric(sidesOf(splitStatements(value).at(-1)).at(-1));
  return !!decimals&&typed!==null&&Math.abs(typed-Number(spec.value))<=0.5*10**-decimals.length+1e-12;
}
// Um erro ou uma falta que a pergunta já prevê («uₙ=3+2n») conta como lá está, escrito de qualquer
// maneira: «2n+3», «u(n)=3+n×2».
const FORESEEN=["conceptualErrorAccepted","incompleteAccepted","copiedDataAccepted","excessElementsAccepted","formalNotationAccepted"];
function foreseenAnswer(spec,value,others){
  if(spec.type!=="expression"||!hasText(value))return null;
  const name=nameIsOptional(spec)&&String(spec.expected).includes("=")?`${sidesOf(spec.expected)[0]}=`:"",plain={...spec,...Object.fromEntries(FORESEEN.map(key=>[key,undefined])),accepted:[],prefixes:spec.prefixes};
  return FORESEEN.flatMap(key=>spec[key]||[]).map(entry=>typeof entry==="string"?entry:entry?.value).filter(hasText)
    .find(form=>gradeAsExpected({...plain,expected:form.includes("=")?form:`${name}${form}`},value,others).correct)||null;
}
// «Δx=2», quando se pede «Δy»: o aluno lê qual é a grandeza e se o valor servia.
function withQuantity(spec,row){
  const sides=sidesOf(splitStatements(row.answer).at(-1)||""),meant=sidesOf(splitStatements(spec.expected).at(-1)||"");
  // «3x−12=0 ⇔ 3x=13 ⇔ 3x=14 ⇔ x=6»: a grandeza é a pedida, o valor é que não.
  if(row.reason==="wrong_quantity"&&sides.length>1&&meant.length>1&&nameKey(sides[0])===nameKey(meant[0]))return {...row,reason:"calculation_error"};
  return row.reason!=="wrong_quantity"||sides.length<2?row:{...row,quantity:{typed:sides[0],meant:meant.length>1?meant[0]:null,right:gradeWholeStep(spec,sides.at(-1)).correct}};
}
// Situação 6: um dado do enunciado mal copiado. A etapa conta por inteiro com esse dado e o ponto sai
// da soma das pontuações (gradeResponse).
const NO_OTHERS=[];
const gradeStep=(spec,value,others=NO_OTHERS)=>gradedStep(spec,value,others);
const gradedStep=rememberedFor((spec,value,others)=>{
  const result=repeated(spec,withQuantity(spec,gradeAsExpected(spec,value,others)));
  if(result.correct||result.status==="partial"||!spec.question||["instruction_violation","missing_required_work"].includes(result.reason))return result;
  // «x²+C», quando a primitiva tem de se anular em 0: o erro previsto em «x²» e uma constante por escolher.
  const settled=withoutConstant(spec,value),foreseen=foreseenAnswer(spec,settled,others);
  if(foreseen){const row=gradeWholeStep(spec,foreseen);return {...row,answer:value,points:Math.max(0,row.points-(settled===value?0:1))}}
  const copied=miscopiedData(spec.question,spec,value,nameIsOptional(spec));
  const adapted=copied&&gradeAsExpected({...inQuestion(spec.question,copied.spec),startsFrom:spec.startsFrom},value,others);
  if(!adapted||!(adapted.correct||adapted.reason==="occasional_calculation_error"))return result;
  if(copied.percent)return withReason(spec,{...adapted,expected:spec.expected},"conceptual_error",{wrongRule:true,ownCalculation:true,slips:[`${exact(copied.percent)}% é ${copied.meant}, não ${copied.typed}`]});
  const reason="copied_data_error";
  return {...adapted,expected:spec.expected,status:"partial",correct:false,reason,iaveSituation:iaveSituationLabel(reason),classificationConfidence:"high",difficultyReduced:copied.difficultyReduced,swapped:{typed:copied.typed,meant:copied.meant}};
});
// Uma etapa com desconto, pela situação dos critérios gerais.
function withReason(spec,row,reason,{onlyLast=false,...extra}={}){
  const points=scoreIaveStep({maxPoints:spec.points,basePoints:spec.points,reason,missingOnlyFinalPassage:onlyLast});
  return {...row,status:points?"partial":"incorrect",correct:false,points,reason,iaveSituation:iaveSituationLabel(reason),classificationConfidence:"high",...extra};
}
const asRight=(spec,row)=>({...row,status:"correct",correct:true,points:spec.points,reason:null});
// Situação 18: a etapa fica certa e o ponto sai da soma das pontuações (gradeResponse).
const misspelled=(spec,row,extra)=>({...asRight(spec,row),reason:"formal_notation_error",iaveSituation:iaveSituationLabel("formal_notation_error"),classificationConfidence:"high",...extra});
// Uma resposta certa com o nome de outra grandeza (answerNames.js).
function withNameChecked(spec,row,text){
  const name=row.correct&&!row.reason?misnaming(spec,text,nameIsOptional(spec)):null;
  if(!name)return row;
  // «C(6,2)=10» e «S₂₁=590»: o número mal copiado está no nome (situação 7).
  if(name.copied)return withReason(spec,row,"copied_number_or_sign_error",{slips:[`escreveste «${name.typed}»${name.meant?` em vez de «${name.meant}»`:""}`]});
  if(name.value!==undefined)return withReason(spec,row,"copied_number_or_sign_error",{slips:[`«${name.typed}» é ${String(Math.round(name.value*1e4)/1e4).replace(".",",").replace("-","−")}, não ${String(name.answer).replace(/-/g,"−")}`]});
  // «A.H.: y=2/1=2» é a resposta de outra etapa, e é lá que o nome está certo; aqui só se lê a conta.
  if(spec.inWorking&&(spec.asked?.response?.steps||[]).some(other=>other.id!==spec.id&&String(other.expected).includes("=")&&nameKey(sidesOf(splitStatements(other.expected).at(-1)||"")[0])===nameKey(name.typed)))return row;
  return name.working?misspelled(spec,row,{misnamed:name}):{...row,status:"incorrect",correct:false,points:0,reason:"wrong_quantity"};
}
const repeatsEarlier=(spec,value)=>(spec.earlierSteps||[]).some(other=>gradeWholeStep(other,value).correct);
// «C(10)=4+1,5×10», na etapa do valor: é a resposta da etapa anterior, falta fazer a conta.
const repeated=(spec,row)=>!row.points&&!row.correct&&["numeric","fraction"].includes(spec.type)&&["invalid_numeric_format","invalid_fraction_format","calculation_error","incorrect"].includes(row.reason)&&repeatsEarlier(spec,row.answer)?{...row,reason:"repeated_step"}:row;
// A resposta como está escrita; se não chegar, com os nomes e a escrita que a etapa espera.
function gradeAsExpected(spec,value,others=[]){
  const result=gradeAsWritten(spec,value,others);
  if(!hasText(value)||!["numeric","fraction","expression"].includes(spec.type)||["instruction_violation","missing_required_work"].includes(result.reason))return result;
  if(result.correct)return withNameChecked(spec,result,value);
  // Um engano provado não se apaga por se ler a resposta de outra maneira.
  if(result.points&&["copied_number_or_sign_error","occasional_calculation_error","conceptual_error"].includes(result.reason))return result;
  const limit=asLimit(value);
  if(limit!==value&&!result.points){const row=gradeAsExpected(spec,limit,others);if(row.points)return {...row,answer:value}}
  const reading=renamedAnswer(spec,value,{boxed:!spec.inWorking,nameOptional:nameIsOptional(spec)});
  // «Raio 25» é «r=25».
  const form=spec.question?otherForm(spec,value,writtenForms)||(reading&&!reading.misnamed&&reading.text!==value?otherForm(spec,reading.text,writtenForms):null):null;
  if(form?.rule)return withReason(spec,result,"conceptual_error",{wrongRule:true,ownCalculation:true,slips:[form.rule]});
  if(form)return form.same?asRight(spec,result):withReason(spec,result,"incomplete_step",{onlyLast:form.onlyLast,lacks:form.lacks,missingOnlyFinalPassage:form.onlyLast});
  const again=gradeOtherWriting(spec,reading?.text??value,others);
  // «soma=15»: o nome serve; o que está errado é o valor.
  if(again.points<=result.points)return reading&&!reading.misnamed&&!reading.unit&&!result.points&&!again.points?{...again,answer:value}:result;
  // Repetir a resposta de uma etapa anterior não é avançar.
  if(again.unfinished&&repeatsEarlier(spec,value))return result;
  if(!reading?.misnamed&&!reading?.unit)return {...withNameChecked(spec,again,reading?.text??value),answer:value};
  // «f(2)=3×4−2=10», quando se pede f′(2), e «20 cm» por 20 m: as contas estão certas e a escrita não
  // (situação 18).
  const wrong=reading.misnamed?{misnamed:reading.misnamed}:{wrongUnit:reading.unit};
  return result.points?result:{...(again.correct&&!again.reason?misspelled(spec,again,wrong):again),answer:value};
}
// A mesma resposta com outra escrita (answerWriting.js).
function gradeOtherWriting(spec,value,others){
  const result=gradeAsWritten(spec,value,others);
  if(result.correct)return result;
  if(spec.question&&otherForm(spec,value,writtenForms)?.same)return asRight(spec,result);
  // Um desconto provado («3x²−2x=3x²−2») não se apaga.
  const found=result.points?null:equivalentWriting(spec,value,{nameOptional:nameIsOptional(spec),statement:spec.asked?.q});
  if(found==="same")return asRight(spec,result);
  if(found?.unfinished)return withDevelopment(spec,result,{verdict:"incomplete",onlyLast:true,left:found.unfinished});
  if(found?.form)return withReason(spec,result,"wrong_final_form");
  // A letra da incógnita só é um erro de escrita se o enunciado já lhe der outra.
  const other=result.points?null:otherUnknown(spec,value),row=other?gradeAsWritten(spec,other.text,others):null;
  if(row?.correct)return usesLetter(spec.asked,other.meant)?misspelled(spec,row,{otherLetter:{typed:other.typed,meant:other.meant}}):row;
  const plain=spec.type==="expression"&&/^\s*lim/iu.test(value)&&!/lim/iu.test(spec.expected)?withoutLimit(value,spec.asked?.q):null,bare=plain?gradeAsWritten(spec,plain,others):null;
  return bare?.correct?bare:result;
}
// «h/20=tg(45°)» é a mesma igualdade que «tg(45°)=h/20». Só nas etapas que pedem uma equação: em
// «z³=8i», o primeiro membro é o nome do que se calcula.
function gradeAsWritten(spec,value,others=[]){
  const result=gradeWorking(spec,value,others),sides=spec.type==="expression"&&!result.correct?sidesOf(value):[];
  // «162/6=27=r³».
  const last=sides.length>2&&nameKey(sides.at(-1))===nameKey(sidesOf(String(spec.expected))[0]);
  if((sides.length!==2&&!last)||!sides[1]||!String(spec.expected).includes("=")||!unknownsIn(spec.expected).length||nameIsOptional(spec))return result;
  const turned=gradeWorking(spec,`${sides.at(-1)}=${sides.slice(0,-1).join("=")}`,others);
  return turned.correct?{...turned,answer:value}:result;
}
// Primeiro a regra da etapa sobre a resposta inteira; depois, a resolução escrita à volta dela.
function gradeWorking(spec,value,others=[]){
  let direct=gradeWholeStep(spec,value);
  const settled=row=>row.status==="partial"||["instruction_violation","missing_required_work"].includes(row.reason);
  if(spec.type==="text"&&hasText(value)&&!settled(direct))return withSentence(spec,direct);
  if(settled(direct)||!hasText(value)||!["numeric","fraction","expression"].includes(spec.type))return direct;
  if(!direct.correct){
    const cleaned=cleanMathPunctuation(value);
    if(cleaned!==value&&!cleaned.includes("\n")){
      const retried=gradeWholeStep(spec,cleaned);
      if(settled(retried))return {...retried,answer:value};
      if(retried.correct)direct={...retried,answer:value};
    }
  }
  if(direct.correct&&spec.type==="expression")return direct;
  const shape=sameShape(spec,value);
  if(shape==="same")return {...direct,status:"correct",correct:true,points:spec.points,reason:null};
  // «1,41²<2<1,42²»: só faltam os valores das contas.
  if(shape==="slip"&&!misnaming(spec,value,nameIsOptional(spec)))return withReason(spec,direct,"occasional_calculation_error",{slips:[`em «${String(value).trim()}», um dos valores não está certo`]});
  if(shape==="unfinished")return {...withDevelopment(spec,direct,{verdict:"incomplete",onlyLast:true,left:String(value).trim()}),ownCalculation:true};
  // Números em linhas diferentes não são um só número («1,07» e «98» não são 1,0798).
  if(direct.correct&&/\S[^\S\n]*\n\s*\S/u.test(value))direct={...direct,status:"incorrect",correct:false,points:0,reason:"conflicting_results"};
  const outcome=developmentOf(spec,correctedStepValue(value),others);
  if(outcome)return withDevelopment(spec,direct,outcome);
  if(direct.correct)return direct;
  if(spec.exactForms&&approximates(spec,value)){
    const reason="approximate_instead_of_exact";
    return {...direct,status:"partial",points:scoreIaveStep({maxPoints:spec.points,basePoints:spec.points,reason}),reason,iaveSituation:iaveSituationLabel(reason),classificationConfidence:"high"};
  }
  // «336/1140 ⇔ 168/570», se se pede a fração irredutível: conta a forma da última afirmação.
  const last=spec.type==="expression"?null:splitStatements(value).at(-1);
  if(last&&last!==value){const closing=gradeWholeStep(spec,last);if(settled(closing))return {...closing,answer:value}}
  // «1402,5517≈1402»: o valor está certo e só o arredondamento final falha (situação 15).
  const parts=String(value).split(/\n|⇔/).at(-1).split(/[=≈]/).map(part=>part.trim()),values=parts.map(constantValue).filter(number=>number!==null);
  if(!highConfidenceWrongFinalRounding(spec,{parts,values}))return direct;
  const reason="wrong_final_rounding";
  return {...direct,status:"partial",points:scoreIaveStep({maxPoints:spec.points,basePoints:spec.points,reason}),reason,iaveSituation:iaveSituationLabel(reason),classificationConfidence:"high"};
}

// «2n+1» e «3+2(n−1)», «3+2t» e «2t+3»: polinómios iguais, comparados de forma exata, quando a
// variável não é x.
function sameOneVariablePolynomial(value,answers){
  const read=text=>{
    const plain=normalizedExpression(text),letters=[...new Set(plain.match(/\p{L}/gu)||[])];
    // «F(2)» é um valor da função, não «F×2».
    return letters.length===1&&!["x","e","i","π"].includes(letters[0])&&!plain.includes("=")&&!/\p{L}\((?:-?[\d.]+|\p{L})\)/u.test(plain)?{letter:letters[0],polynomial:canonicalPolynomial(plain.split(letters[0]).join("x"))}:null;
  };
  const typed=read(value);
  return !!typed?.polynomial&&answers.some(answer=>{const wanted=read(withoutOptionalName(answer));return wanted?.letter===typed.letter&&wanted.polynomial===typed.polynomial});
}
// Numa etapa de fatorização, a forma é o exercício: «x²−9» é equivalente a «(x−3)(x+3)», mas é
// só copiar o enunciado. Devolve quantos fatores a resposta tem de ter (0: não é essa a etapa).
function requestedFactorCount(spec){
  if(!/\bfac?toriza/iu.test(spec.label||""))return 0;
  const count=polynomialFactorCount(normalizedExpression(spec.expected));
  return count>1?count:0;
}

const gradeWholeStep=rememberedFor((spec,value)=>{
  value=stripOptionalUnit(spec,correctedStepValue(value));
  let correct=false,reason="incorrect";
  const instructionViolation=declaredInstructionViolation(spec,value);
  if(instructionViolation){
    reason="instruction_violation";
    return {stepId:spec.id,label:spec.label,status:"incorrect",correct:false,points:0,maxPoints:spec.points,expected:spec.expected,answer:value??"",reason,iaveSituation:iaveSituationLabel(reason),classificationConfidence:"high",dependentStepIds:instructionViolation.dependentStepIds};
  }
  const missingRequiredWork=declaredExactIssue(spec,value,"missingRequiredWorkAccepted");
  if(missingRequiredWork){
    reason="missing_required_work";
    return {stepId:spec.id,label:spec.label,status:"incorrect",correct:false,points:0,maxPoints:spec.points,expected:spec.expected,answer:value??"",reason,iaveSituation:iaveSituationLabel(reason),classificationConfidence:"high"};
  }
  const typedPrefix=String(value??"").includes("=")?String(value).split("=")[0]:null;
  const expectedPrefix=String(spec.expected).includes("=")?String(spec.expected).split("=")[0]:null;
  let numericInput=value,chainSegments=[];
  if(["numeric","fraction"].includes(spec.type)&&typedPrefix&&expectedPrefix){
    if(!prefixAccepted(spec,typedPrefix,expectedPrefix))return {stepId:spec.id,label:spec.label,status:"incorrect",correct:false,points:0,maxPoints:spec.points,expected:spec.expected,answer:value,reason:"wrong_quantity"};
    // O próprio passo pode identificar o valor com uma potência, um integral ou um módulo.
    // Numa cadeia («r=√25=5») conta o último membro; um membro intermédio numérico
    // diferente desse valor é uma contradição.
    const quantityValue=String(value).slice(typedPrefix.length+1);
    const segments=quantityValue.split("=");
    // Um membro intermédio que é outra grandeza («1,41²=r=1,9881») não é um cálculo:
    // a cadeia continua a não ser lida.
    const namesQuantity=segment=>/^[\p{L}′'_|]+(?:\([^)]*\))?\|?$/u.test(normalizedInput(segment));
    if(segments.length===1||!segments.slice(0,-1).some(namesQuantity)){
      numericInput=segments.at(-1);
      chainSegments=segments.slice(0,-1);
    }
  }
  if(spec.type==="numeric"){
    const parsed=parseNumeric(numericInput),tolerance=Math.max(0,Number(spec.tolerance)||0);
    correct=parsed!==null&&(Math.abs(parsed-Number(spec.value))<=tolerance+Number.EPSILON||unroundedValue(spec,numericInput));
    if(parsed===null)reason="invalid_numeric_format";
    else if(!correct)reason="calculation_error";
    if(correct&&chainValueConflicts(spec,chainSegments,parsed)){correct=false;reason="conflicting_results";}
  }
  if(spec.type==="fraction"){
    const parsed=parseFraction(numericInput);
    const target=spec.numerator/spec.denominator;
    correct=!!parsed&&parsed.numerator*spec.denominator===spec.numerator*parsed.denominator;
    if(correct&&chainValueConflicts(spec,chainSegments,parsed.numerator/parsed.denominator)){correct=false;reason="conflicting_results";}
    // Fração pedida na forma irredutível e apresentada redutível (Situação 12).
    if(correct&&spec.irreducible&&greatestCommonDivisor(parsed.numerator,parsed.denominator)!==1){
      reason="wrong_final_form";
      return {stepId:spec.id,label:spec.label,status:"partial",correct:false,points:scoreIaveStep({maxPoints:spec.points,basePoints:spec.points,reason}),maxPoints:spec.points,expected:spec.expected,answer:value??"",reason,iaveSituation:iaveSituationLabel(reason),classificationConfidence:"high"};
    }
    if(!parsed){
      const decimal=decimalExactness(numericInput,target);
      // «3/5=0,6» também mostra a fração.
      const shown=chainSegments.map(parseFraction).some(part=>part&&part.numerator*spec.denominator===spec.numerator*part.denominator&&(!spec.irreducible||greatestCommonDivisor(part.numerator,part.denominator)===1));
      if(decimal?.exact&&(shown||!asksForFraction(spec)))correct=true;
      else if(decimal?.exact){
        reason="wrong_final_form";
        return {stepId:spec.id,label:spec.label,status:"partial",correct:false,points:scoreIaveStep({maxPoints:spec.points,basePoints:spec.points,reason}),maxPoints:spec.points,expected:spec.expected,answer:value??"",reason,iaveSituation:iaveSituationLabel(reason),classificationConfidence:"high"};
      }
      if(!correct&&decimal?.looksRounded){
        reason="approximate_instead_of_exact";
        return {stepId:spec.id,label:spec.label,status:"partial",correct:false,points:scoreIaveStep({maxPoints:spec.points,basePoints:spec.points,reason}),maxPoints:spec.points,expected:spec.expected,answer:value??"",reason,iaveSituation:iaveSituationLabel(reason),classificationConfidence:"high"};
      }
      if(!correct)reason="invalid_fraction_format";
    }
  }
  if(spec.type==="expression"){
    // «Primitiva de 2x−x²»: qualquer uma serve, também escrita com «+C».
    if(/primitiva de/iu.test(spec.label||"")&&!/anula|\bcom\b/iu.test(spec.label)&&!/\bC\b/u.test(spec.expected)&&hasText(value))value=value.replace(/\s*\+\s*[ck]\s*$/iu,"");
    const input=withoutConstantDomain(normalizedExpression(value)),factors=requestedFactorCount(spec);
    const answers=[spec.expected,...(spec.accepted||[])].filter(Boolean),candidates=answers.map(normalizedExpression),written=writtenForms(value);
    const sameWriting=answers.some(answer=>[answer,withoutOptionalName(answer)].some(form=>written.includes(writtenForm(form))));
    correct=hasText(value)&&(sameWriting||candidates.some(expected=>{
      if(expected===input)return true;
      if(spec.equationVariable&&equivalentPolynomialEquation(input,expected,spec.equationVariable))return true;
      if(sameOneVariablePolynomial(value,answers))return !factors;
      const strip=s=>s.replace(/^f'\(x\)=/,"");
      const a=strip(input),b=strip(expected);
      return a.includes("x")&&b.includes("x")&&equivalentPolynomial(a,b)&&(!factors||polynomialFactorCount(a)>=factors);
    }));
    if(!input)reason="empty_expression";
    else if(!correct&&factors&&input.split("=").every(part=>candidates.some(expected=>equivalentPolynomial(part,expected))))reason="not_factored";
  }
  if(spec.type==="text"){
    const input=normalizedWords(value);
    const candidates=[spec.expected,...(spec.accepted||[])].filter(Boolean);
    const accepted=candidates.map(candidate=>normalizedWords(candidate).replace(/[.!]$/g,""));
    correct=hasText(value)&&accepted.includes(input.replace(/[.!]$/g,""));
    if(!correct&&hasText(value))correct=candidates.some(candidate=>optionalUnitOmissionMatches(input,candidate));
    if(!correct&&hasText(value)&&conceptGroupsMatch(spec,input))correct=true;
    if(correct&&textFinalNumberContradictsExpected(spec,value)){
      correct=false;
      reason="conflicting_results";
    }
    if(!input)reason="empty_justification";
  }
  if(!correct&&hasText(value)){
    const copiedData=declaredExactIssue(spec,value,"copiedDataAccepted");
    if(copiedData&&typeof copiedData.difficultyReduced==="boolean"){
      reason="copied_data_error";
      return {stepId:spec.id,label:spec.label,status:"partial",correct:false,points:spec.points,maxPoints:spec.points,expected:spec.expected,answer:value??"",reason,iaveSituation:iaveSituationLabel(reason),classificationConfidence:"high",difficultyReduced:copiedData.difficultyReduced};
    }
    const conceptual=declaredExactIssue(spec,value,"conceptualErrorAccepted");
    if(conceptual){
      reason="conceptual_error";
      return {stepId:spec.id,label:spec.label,status:"partial",correct:false,points:scoreIaveStep({maxPoints:spec.points,basePoints:spec.points,reason}),maxPoints:spec.points,expected:spec.expected,answer:value??"",reason,iaveSituation:iaveSituationLabel(reason),classificationConfidence:"high"};
    }
    const excess=declaredExactIssue(spec,value,"excessElementsAccepted");
    if(excess&&typeof excess.affectsPerformance==="boolean"){
      reason="excess_elements";
      return {stepId:spec.id,label:spec.label,status:"partial",correct:false,points:spec.points,maxPoints:spec.points,expected:spec.expected,answer:value??"",reason,iaveSituation:iaveSituationLabel(reason),classificationConfidence:"high",affectsPerformance:excess.affectsPerformance};
    }
    const formal=declaredExactIssue(spec,value,"formalNotationAccepted");
    if(formal&&typeof formal.onlyZeroPointSteps==="boolean"){
      reason="formal_notation_error";
      return {stepId:spec.id,label:spec.label,status:"partial",correct:false,points:spec.points,maxPoints:spec.points,expected:spec.expected,answer:value??"",reason,iaveSituation:iaveSituationLabel(reason),classificationConfidence:"high",onlyZeroPointSteps:formal.onlyZeroPointSteps};
    }
    const incomplete=declaredIncompleteStep(spec,value);
    if(incomplete){
      reason="incomplete_step";
      return {stepId:spec.id,label:spec.label,status:"partial",correct:false,points:scoreIaveStep({maxPoints:spec.points,basePoints:spec.points,reason,missingOnlyFinalPassage:incomplete.missingOnlyFinalPassage}),maxPoints:spec.points,expected:spec.expected,answer:value??"",reason,iaveSituation:iaveSituationLabel(reason),classificationConfidence:"high",missingOnlyFinalPassage:incomplete.missingOnlyFinalPassage};
    }
    if(declaredIntermediateRounding(spec,value)){
      reason="intermediate_rounding";
      return {stepId:spec.id,label:spec.label,status:"partial",correct:false,points:spec.points,maxPoints:spec.points,expected:spec.expected,answer:value??"",reason,iaveSituation:iaveSituationLabel(reason),classificationConfidence:"high",globalPenalty:1};
    }
  }
  return {stepId:spec.id,label:spec.label,status:correct?"correct":"incorrect",correct,points:correct?spec.points:0,maxPoints:spec.points,expected:spec.expected,answer:value??"",reason:correct?null:reason};
});

function stepwiseLines(answer){
  const text=typeof answer==="string"?answer:hasText(answer?.working)?answer.working:"";
  // «=1402,55», no início de uma linha, continua a de cima.
  return text.replace(/\s*\r?\n\s*(?=(?:=(?!=*>)|[≈⇔]|<=+>))/gu," ").split(/\r?\n/).map(row=>row.trim()).filter(Boolean);
}
// Situação 3: só o resultado final, sem nenhuma conta à vista, vale zero. Repeti-lo («x=4», e depois «O zero é
// 4») não muda nada.
function presentsOnlyFinalResult(question,answer){
  if(answer&&typeof answer==="object"&&Object.values(answer.steps||{}).some(hasText))return false;
  const lines=stepwiseLines(answer);
  if(!lines.length||lines.length>3||question?.response?.type!=="stepwise"||question.response.steps.length<2)return false;
  const finals=MATH_FINAL_RESULTS[question.id]||[question.response.steps.at(-1).id],specs=question.response.steps.filter(({id})=>finals.includes(id)).map(spec=>inQuestion(question,spec));
  // «C(5,2)=10» mostra a conta; «f′(2)=10» só diz o resultado.
  const showsWork=piece=>/[→⇒⇔]|<=+>/u.test(piece)||piece.split(/∨|\s(?:ou|v)\s/iu).some(part=>{
    const [named,...rest]=sidesOf(part),first=named.replace(/^[^\d(√[=]*\p{L}{2}[^\d(√[=]*\s(?=[\d(√])/u,""),last=rest.at(-1),[,over,under]=last?.match(/^\s*[-−]?(\d+)\/(\d+)\s*$/u)||[];
    // «[x²/2]₀¹=1/2» mostra a primitiva, e «1000×1,07⁵≈1403» a conta.
    if(/^\s*\[[^\]]*\p{L}[^\]]*\]/u.test(first)||/\d\s*[-−+*/×·^]\s*\d[^≈]*≈/u.test(part))return true;
    // «3/5» é só o resultado; «6/18» já mostra as duas contagens.
    if(under&&greatestCommonDivisor(Number(over),Number(under))===1&&rest.length===1&&/\p{L}/u.test(first))return false;
    // «3(x²+1)²×2x=6x(x²+1)²» também; «(x−2)²+(y+1)²=25» é a própria resposta.
    if(rest.length===1&&!/\p{L}{3}/u.test(part.replace(/lim|sen|sin|cos|tan|log|cis/giu,""))&&/\)|\d\s*\p{L}/u.test(first)&&/[-−+*×·/²³^]/u.test(first)&&/\p{L}/u.test(last)&&!/\p{L}\s*['′]?\s*\(\s*\p{L}\s*\)\s*$/u.test(first))return true;
    // «G=((0+6+0)/3; (0+0+3)/3)=(2; 1)» tem contas; «A=3; B=1; C=0» não.
    // «((0+6+0)/3; (0+0+3)/3)=(2; 1)», sem o nome.
    if(rest.length===1&&structure(first)&&/\d\s*[-−+*/×·:]\s*\d/u.test(first))return true;
    return (rest.length>1&&(!part.includes(";")||/\d\s*[-−+*×·/:]\s*\d[^=]*=/u.test(part)))||(rest.length===1&&/[-+*/^×·√!²³−]|\dC\d|C\(/u.test(first)&&(evaluate(first)??complexOf(first))!==null)||(rest.length===1&&evaluate(last)!==null&&!isFinal(last)&&!isPlainNumber(last));
  });
  const clauses=lines.flatMap(piecesOfLine).flatMap(sentencesIn).flatMap(clausesIn).flatMap(listedIn);
  // «y−1=2(x−1)», e depois «y=2x−1»: a mesma reta, mas a primeira forma já mostra trabalho.
  const isResult=piece=>specs.some(spec=>isOtherRounding(question,spec.id,piece)||gradeStep(spec,piece).correct||gradeStepFromWorking(spec,[piece],piece,new Set()).correct);
  // «…, porque o declive é Δy/Δx», «…, pela regra de Laplace»: já é mais do que um resultado. «Porque sim» não.
  const explained=/(?:porque|pois|j[áa]\s+que|visto\s+que|uma\s+vez\s+que)\s+(?:\S+\s+){2,}\S+|(?<!\p{L})(?:regra|lei|teorema|defini[çc][ãa]o)\s+d/iu.test(lines.join(" ")),phrased=question.response.steps.some(({type})=>type==="text");
  // «A média é 4 porque é o valor que aparece mais vezes»: sem uma conta, e sem uma etapa que peça uma frase, a
  // razão não se confirma, e fica só o resultado.
  const justified=(explained&&phrased)||/(?<!\p{L})(?:denominador|numerador)(?!\p{L})/iu.test(lines.join(" "));
  // Há algum número ou igualdade que a resposta esperada não tenha?
  const plain=text=>text.replace(/\s/gu,"").replace(/−/gu,"-"),brings=(text,expected)=>(text.match(/\S*\d\S*/gu)||[]).map(token=>plain(token).replace(/^[(]+(?=[^()]*$)|(?<=^[^()]*)[)]+$|[.,;:]+$/gu,"")).some(token=>token&&!new RegExp(`(?<![\\d,.])${escapeRegex(token)}(?![\\d]|[,.]\\d)`,"u").test(plain(expected)));
  // Só a conclusão por palavras («O declive é o quociente entre…»).
  const closing=inQuestion(question,question.response.steps.at(-1));
  if(closing.type==="text"&&lines.every(line=>gradeStep(closing,line).correct&&!showsWork(line)&&!brings(line,closing.expected)))return true;
  if(justified)return false;
  const pieces=clauses.filter(piece=>(finals.length<2&&phrased)||/\d|[=<>]/u.test(piece)||specs.some(({type})=>type==="text")&&!/^(?:sim|n[ãa]o)$/iu.test(piece)).map(piece=>piece.replace(/^[^=]*\p{L}[^=]*:\s*(?=\S)/u,""));
  // «A=3, B=1, C=0» é uma resposta só; em «|z|=2; θ=2π/3; z=2cis(2π/3)», a última já é a resposta, e o resto diz de onde vem.
  const whole=lines.join("; ");
  if(!pieces.some(piece=>showsWork(piece)||isResult(piece))&&specs.some(spec=>spec.type==="expression"&&!brings(whole,[spec.expected,...(spec.accepted||[])].join(" "))&&gradeStep(spec,whole).correct))return true;
  const ending=piece=>sidesOf(piece).at(-1).replace(/\s/gu,"");
  if(pieces.some(showsWork)||(pieces.length>1&&finals.length<2&&(lines.length===1||pieces.some(piece=>ending(piece)!==ending(pieces[0])))))return false;
  if(pieces.length&&pieces.every(isResult))return true;
  // O mesmo resultado errado, dito duas vezes: a segunda não é uma conclusão tirada da primeira (Nota 2).
  const stated=pieces.map(piece=>/[\d)²³\p{L}]\s*[-−+*/×·:^]\s*\d/u.test(piece)?null:evaluate(piece.match(/[-−]?\d+(?:[.,]\d+)?(?=\s*(?:€|\p{L}{1,10})?[.\s]*$)/u)?.[0]||""));
  return finals.length>1&&pieces.length>1&&stated.every(value=>value!==null&&value===stated[0]);
}

function constantValue(source){
  const canonical=canonicalPolynomial(normalizedExpression(source));
  if(!canonical||canonical.includes(","))return null;
  const [n,d]=canonical.split("/").map(Number);
  const value=n/d;return Number.isFinite(value)?value:null;
}

// Uma etapa dentro da resolução: primeiro nas linhas como estão, depois nas frases de cada linha («P=3/5,
// pela regra de Laplace») e nas igualdades que ela enumera («soma=16, média=4»).
function workingReader(lines,fullAnswer){
  const levels=[lines.map(text=>[text])];
  for(const split of [sentencesIn,clausesIn,listedIn,text=>splitStatements(text)])levels.push(levels.at(-1).map(texts=>texts.flatMap(split)));
  const used=new Set();
  // «x=3» é o zero do denominador e a assíntota vertical: cada etapa precisa da sua linha.
  // Conta a pergunta original: «|z|=√21», a partir de um engano, serve para a raiz e para o módulo.
  const twinOf=spec=>{const steps=(spec.asked?.original||spec.asked)?.response?.steps||[],own=steps.find(({id})=>id===spec.id);return own?steps.find(other=>other.id!==spec.id&&normalizedExpression(other.expected)===normalizedExpression(own.expected)):undefined};
  return (spec,others)=>{
    let best=null,denied=null;
    const twin=twinOf(spec),order=[...levels.entries()];
    for(const [level,split] of twin?order.reverse():order){
      if(level&&split.every((texts,index)=>texts.join("\n")===levels[level-1][index].join("\n")))continue;
      // Uma linha que não se partiu é a mesma em todos os níveis.
      const isUsed=({key,line})=>used.has(key)||used.has(`${line}`);
      const rows=split.flatMap((texts,line)=>texts.map((text,index)=>({text,key:texts.length>1?`${line}/${level}/${index}`:`${line}`,line}))).filter(row=>!twin||(!isUsed(row)&&speaksOf(row.text,spec,twin)===spec.id))
        // «Como u·v≠1, não são perpendiculares»: uma parte da frase não a salva.
        .filter(({text})=>!denied?.includes(text));
      const row=gradeStepFromWorking(spec,rows.map(({text})=>text),fullAnswer,new Set(rows.flatMap((row,index)=>isUsed(row)?[index]:[])),others);
      if(row.contradicts)denied=row.answer;
      // Com os mesmos pontos, uma tentativa errada diz mais do que nada.
      if(best&&row.points<=best.points&&(hasText(best.answer)||!hasText(row.answer)))continue;
      const index=Number.isInteger(row.matchedUnlabelledIndex)?row.matchedUnlabelledIndex:twin?rows.findIndex(({text})=>text===row.answer):-1;
      best={...row,matchedKey:rows[index]?.key||null};
      if(row.correct)break;
    }
    // «x<2: f decrescente», e na linha de baixo «x>2: f crescente»: as duas juntas é que dizem tudo.
    // «x−2=1 ⇔ x=3» e, por baixo, «x−2=−1 ⇔ x=1»: os dois casos, um por linha.
    if(!best.correct&&spec.type==="expression"&&/∨|\sou\s|\{/u.test(spec.expected))for(let index=1;index<lines.length;index++){
      const [first,second]=[lines[index-1],lines[index]].map(text=>splitStatements(text));
      // «x²=2x ⇔ x=0» e, por baixo, «x=2».
      if(second.length===1&&first.length>1&&/^\p{Ll}$/u.test(sidesOf(second[0])[0].trim())&&sidesOf(second[0])[0].trim()===sidesOf(first.at(-1))[0].trim()){const row=gradeStep(spec,`${first.at(-1)} ou ${second[0]}`,others);if(row.correct)return {...row,answer:"",inView:`${lines[index-1]}; ${lines[index]}`}}
      if(first.length!==second.length||first.length>4)continue;
      for(const [place,text] of first.entries()){const row=gradeStep(spec,`${text} ou ${second[place]}`,others);if(row.correct)return {...row,answer:"",inView:`${lines[index-1]}; ${lines[index]}`}}
    }
    // «A=3», «B=1» e «C=0», os três fatores, ou os quatro quocientes («4800:2=2400»), um em cada linha.
    const named=!best.correct&&spec.type==="expression"&&/^[^;=]+=[^;=]+(?:;[^;=]+=[^;=]+)+$|^[^;=()[\]{}]+(?:;[^;=()[\]{}]+)+$/u.test(spec.expected),listed=!best.correct&&!named&&spec.type==="expression"?structure(sidesOf(spec.expected).at(-1)):null,count=named?spec.expected.split(";").length:listed?.open==="{"?listed.parts.length:0;
    if(count>1)for(let index=0;index+count<=lines.length;index++){
      const rows=lines.slice(index,index+count),values=rows.map(line=>sidesOf(line)).map(sides=>sides.length>1&&evaluate(sides[0])!==null?sides.at(-1):null);
      const text=named?rows.join("; "):values.includes(null)?null:values.join("; "),row=text?gradeStep(spec,text,others):null;
      if(row?.correct)return {...row,answer:"",inView:rows.join("; ")};
    }
    // «9>1, serve» e, por baixo, «S={9}»: a conclusão em duas linhas seguidas.
    if(!best.correct&&spec.type==="text")for(let index=1;index<lines.length;index++){const row=gradeStep(spec,`${lines[index-1]}; ${lines[index]}`,others);if(row.correct)return {...row,answer:"",inView:`${lines[index-1]}; ${lines[index]}`}}
    const halves=!best.correct&&spec.type==="expression"&&/cresc/iu.test(spec.expected)?lines.filter(line=>/cresc/iu.test(line)):[];
    if(halves.length>1){const row=gradeStep(spec,halves.join(" e "),others);if(row.correct)return {...row,answer:"",inView:halves.join("; ")}}
    // «Soma 16, são 4, média=16×4=64»: o 4 é o número de valores, e a média está errada.
    if(best.correct&&["numeric","fraction"].includes(spec.type)&&/^\s*[-−]?\d+(?:[.,/]\d+)?\s*(?:$|[,;.]\s)/u.test(best.answer)){
      // «P(não sair 6)=5/6» é de outra etapa; «média=16» não é a soma.
      const isOther=text=>/^\s*\p{L}\s*(?:\(|=)/u.test(text)&&others.some(({value,formula})=>!formula&&near(evaluate(value)??NaN,evaluate(sidesOf(text).at(-1))??Infinity));
      const wrong=levels.at(-1).flat().filter(text=>claimsQuantity(spec,text)&&!isOther(text)).map(text=>gradeStepFromWorking(spec,[text],text,new Set(),others)).filter(row=>!row.correct);
      if(wrong.length&&wrong[0].reason==="calculation_error")best={...wrong[0],matchedKey:null};
    }
    if((best.correct||best.status==="partial")&&best.matchedKey)used.add(best.matchedKey);
    return best;
  };
}
// Na resolução numa só caixa, cada linha com o nome que esta etapa espera («juro = 50 €» por «J=50»).
// Só os nomes que são de certeza desta grandeza: a linha pode ser de outra etapa.
// «2ˣ=−1 é impossível»: o aluno está a pôr esse valor de parte.
const REJECTED=/imposs[íi]vel|rejeit|exclu[ií]|n[ãa]o\s+(?:serve|pode|interessa|pertence)/iu;
function gradeStepFromWorking(spec,lines,fullAnswer,usedUnlabelled=new Set(),others=[]){
  const nameOptional=nameIsOptional(spec),readings=lines.map(line=>{
    // «Custo = 4 + 1,5 por cada km» descreve a função, não diz quanto custa.
    if(["numeric","fraction"].includes(spec.type)&&(REJECTED.test(line)||/=.*(?<!\p{L})por\s+(?:cada|km|quil[óo]metro)(?!\p{L})/iu.test(line)))return "";
    const found=renamedAnswer(spec,line,{boxed:false,nameOptional});
    return found&&!found.misnamed?stripOptionalUnit(spec,found.text):line;
  });
  const row=gradeLines(inWorkingOf(spec,NO_OTHERS),readings,fullAnswer,usedUnlabelled,others,lines),index=readings.indexOf(row.answer);
  if(index>=0)return {...row,answer:lines[index]};
  // «∫x dx=x²/2+C», «derivada 3x²+2»: o aluno diz que é a função pedida, mesmo que não esteja certa.
  const entry=spec.question?functionOf(spec.question,spec):null,said=entry&&!row.points&&!row.correct&&!hasText(row.attempt)?lines.findLastIndex(line=>(entry.integrates?/^\s*(?:∫(?![₀-₉_^]).*d\p{L}\s*=|(?:uma?\s+)?primitiva(?!\p{L}))/iu:/^\s*(?:a\s+)?derivada(?!\p{L})/iu).test(line)):-1;
  return said<0?row:{...row,attempt:readings[said]};
}
// A linha diz quanto vale esta grandeza, pelo nome dela?
function claimsQuantity(spec,text){
  const reading=hasText(text)?renamedAnswer(spec,text,{boxed:false,nameOptional:nameIsOptional(spec)}):null,sides=sidesOf(reading&&!reading.misnamed?reading.text:String(text??"")),[own]=String(spec.expected).includes("=")?sidesOf(spec.expected):[];
  return sides.length>1&&[own,...(spec.prefixes||[])].filter(Boolean).some(name=>normalizedExpression(name)===normalizedExpression(sides[0]));
}
const inWorkingOf=rememberedFor(spec=>({...spec,inWorking:true}));
// «Soma dos 4 = 32», quando se pede a dos cinco; «área do triângulo original = 3»: é outra grandeza.
const COUNTS=["","um","dois|duas","tr[êe]s","quatro","cinco","seis","sete","oito","nove","dez"];
function namesAnother(spec,name){
  const label=String(spec.label||""),count=name.match(/(?<!\p{L})d[oa]s\s+(?:outr[oa]s\s+)?(\d+)(?!\d)/iu)?.[1],word=name.match(/(?<!\p{L})(?:origina|inicia|conhecid|restantes)/iu)?.[0].trim();
  // «Área de ABC=3», quando se pede a de A′B′C′.
  const figure=name.match(/(?<![\p{L}'′])\p{Lu}{3,4}(?!['′\p{L}])/u)?.[0];
  if(figure&&new RegExp([...figure].join("\\s*['′]\\s*")+"\\s*['′]","u").test(label))return true;
  return (!!count&&!new RegExp(`(?<![\\p{L}\\d])(?:${count}|${COUNTS[count]||count})(?![\\p{L}\\d])`,"iu").test(label))||(!!word&&!label.toLowerCase().includes(word.toLowerCase()));
}
// `written`: as linhas como o aluno as escreveu, com os nomes que lhes deu.
function gradeLines(spec,lines,fullAnswer,usedUnlabelled,others,written){
  const candidates=lines.map((value,index)=>({value,index,labelled:/[=≈]/u.test(value)})).filter(row=>row.labelled||!usedUnlabelled.has(row.index));
  const explicit=[];
  let stopped=null;
  const expectedPrefix=String(spec.expected).includes("=")?String(spec.expected).split("=")[0]:null;
  for(const [index,line] of lines.entries()){
    const parts=line.split("=").map(x=>x.trim());
    const matches=parts.length>1&&[expectedPrefix,...(spec.prefixes||[])].filter(Boolean).some(prefix=>normalizedExpression(parts[0])===normalizedExpression(prefix));
    if(matches){
      if(["numeric","fraction"].includes(spec.type)){
        const target=spec.type==="numeric"?spec.value:spec.numerator/spec.denominator,tolerance=Math.max(0,Number(spec.tolerance)||0)+Number.EPSILON;
        // «P(Ā)=(5/6)⁴=625/1296»: uma potência ou uma raiz pelo meio não esconde uma resposta certa.
        let values=parts.slice(1).map(constantValue);
        if(values.includes(null)){const read=parts.slice(1).map(part=>evaluate(part));if(read.every(value=>value!==null&&Math.abs(value-target)<=Math.max(tolerance,1e-9)))values=read.map(()=>target)}
        if(values.every(value=>value!==null)){
          // «C(10)=4+1,5×10» é a resposta da etapa anterior: falta fazer a conta.
          if(spec.type==="numeric"&&!isPlainNumber(parts.at(-1))&&repeatsEarlier(spec,line))stopped=line;
          // «1000×1,07^5=1402,55»: o valor exato é 1402,5517…, e está bem arredondado.
          else explicit.push({line,index,parts,values,target,tolerance,correct:values.every((value,place)=>Math.abs(value-target)<=tolerance||(decimalPlaces(parts[place+1])>0&&!spec.exactForms&&Math.abs(value-target)<=0.5*10**-decimalPlaces(parts[place+1])))});
        }
      }
    }
  }
  const base={...gradeStep(spec,"")};
  // «P(não sair 6)=5/6» e «P=671/1296»: o que é a resposta certa de outra etapa não contradiz esta.
  const answersOther=({parts})=>others.some(({value,formula})=>!formula&&near(evaluate(value)??NaN,evaluate(parts.at(-1))??Infinity));
  // «soma dos 5 = 40» e «soma dos 4 = 32»: são duas somas.
  const nameOf=({index})=>String(written[index]??"").split("=")[0],eventOf=row=>nameOf(row).match(/^\s*p\s*\((.*)\)\s*$/iu)?.[1].replace(/\s/gu,"").toLowerCase()||"",figures=row=>(nameOf(row).match(/\d+/gu)||[]).join(";"),chosen=explicit.find(row=>row.correct);
  // «Δx=3» e «Δx=4»: o mesmo nome, com dois valores. Só um nome geral («P») pode ser de duas grandezas.
  const sameName=row=>nameKey(nameOf(row)).length>1&&nameKey(nameOf(row))===nameKey(nameOf(chosen));
  // «P(A)=5/6», «P(A)=625/1296» e, no fim, «P(A)=671/1296»: três grandezas certas, todas com o mesmo nome.
  if(explicit.at(-1)?.correct&&explicit.some(row=>!row.correct)&&explicit.every(row=>row.correct||(answersOther(row)&&sameName(row))))return misspelled(spec,{...base,answer:explicit.at(-1).line},{sameName:nameOf(chosen).trim()});
  if(chosen)for(const row of explicit.filter(row=>!row.correct&&((answersOther(row)&&!sameName(row))||(figures(row)&&figures(chosen)&&figures(row)!==figures(chosen))||(namesAnother(spec,nameOf(row))&&!namesAnother(spec,nameOf(chosen)))||(/\p{L}{3}/u.test(eventOf(chosen))&&/^\s*p\s*(?:\(.*\)\s*)?$/iu.test(nameOf(row))&&eventOf(row)!==eventOf(chosen)))))explicit.splice(explicit.indexOf(row),1);
  // «P(não sair 6)=5/6» e, por baixo, «5/6×5/6×5/6×5/6=625/1296»: a primeira é a resposta de outra etapa.
  if(!chosen&&explicit.length&&explicit.every(answersOther)){
    const found=candidates.filter(({index})=>!explicit.some(row=>row.index===index)).map(({value,index,labelled})=>({...gradeStep(spec,value,others),matchedUnlabelledIndex:labelled?null:index})).find(row=>row.correct);
    if(found)return found;
  }
  // «área=3» e, a seguir, «3×6=18»: o aluno dá o mesmo nome ao valor de onde parte, e a resposta é a da última conta.
  const first=explicit.find(row=>!row.correct),start=first?evaluate(first.parts.at(-1)):null;
  if(start){
    const operand=new RegExp(`(?<![\\d.,])${escapeRegex(String(Math.abs(start)).replace(".",","))}(?![\\d]|[.,]\\d)`,"u"),last=lines.slice(first.index).flatMap(line=>splitStatements(line)).flatMap(listedIn).findLast(text=>{const sides=sidesOf(text),value=sides.length>1?evaluate(sides.at(-1)):null;return value!==null&&near(value,first.target)&&sides.slice(0,-1).some(side=>/\d\s*[-−+*×·/:]\s*\d/u.test(side)&&operand.test(side)&&near(evaluate(side)??NaN,value))});
    if(last&&explicit.every(row=>row.correct||near(evaluate(row.parts.at(-1))??NaN,start)))return {...base,status:"correct",correct:true,points:spec.points,reason:null,answer:last};
  }
  if(explicit.length){
    const right=explicit.some(row=>row.correct),wrong=explicit.some(row=>!row.correct);
    if(wrong){
      const row=explicit.length===1?explicit[0]:null;
      const previousPart=row?.parts?.at(-2)||"";
      const finalPart=row?.parts?.at(-1)||"";
      const previousValue=row?.values?.at(-2);
      const finalValue=row?.values?.at(-1);
      if(highConfidenceWrongFinalRounding(spec,row)){
        const reason="wrong_final_rounding";
        return {...base,status:"partial",correct:false,points:scoreIaveStep({maxPoints:spec.points,basePoints:spec.points,reason}),reason,iaveSituation:iaveSituationLabel(reason),classificationConfidence:"high",answer:row.line};
      }
      const transcriptionSlip=!!row&&row.values.length>=2&&highConfidenceTranscriptionSlip(previousPart,finalPart,row.target,row.tolerance);
      if(transcriptionSlip){
        const reason="copied_number_or_sign_error";
        return {...base,status:"partial",correct:false,points:scoreIaveStep({maxPoints:spec.points,basePoints:spec.points,reason}),reason,iaveSituation:iaveSituationLabel(reason),classificationConfidence:"high",answer:row.line};
      }
      const arithmeticSlip=!!row&&row.values.length>=2&&/[+\-*/^]/.test(previousPart)&&parseNumeric(finalPart)!==null&&Math.abs(previousValue-row.target)<=row.tolerance&&Math.abs(finalValue-row.target)>row.tolerance;
      if(arithmeticSlip){
        const reason="occasional_calculation_error";
        return {...base,status:"partial",correct:false,points:scoreIaveStep({maxPoints:spec.points,basePoints:spec.points,reason}),reason,iaveSituation:iaveSituationLabel(reason),classificationConfidence:"high",answer:row.line};
      }
      const development=row?developmentOf(spec,row.line,others):null;
      // «P(5)=1000×1,07⁵=1000×1,4026=1402,6»: uma conta com um valor já bem arredondado pelo meio.
      if(["slip","notation","concept"].includes(development?.verdict)||(development?.verdict==="correct"&&!development.unread&&spec.type==="numeric"&&!spec.exactForms))return withDevelopment(spec,{...base,answer:row.line},development);
      // A resolução vem em várias linhas: «3x=13» e, por baixo, «x=13/3»; ou «u₁₀=3+2(10−1)» e
      // «u₁₀=3+18=20». Só quando a última é a errada: o contrário são dois resultados diferentes.
      const final=explicit.at(-1),before=final.correct?"":lines.slice(0,final.index+1).join("\n"),whole=before&&before!==row?.line?developmentOf(spec,before,others):null;
      if((whole?.verdict==="slip"&&(whole.carried||whole.final))||whole?.verdict==="concept")return withDevelopment(spec,{...base,answer:final.line},whole);
      const copied=row?gradeStep(spec,row.line,others):null;
      if(copied?.reason==="copied_data_error")return copied;
      return {...base,status:right?"needs_review":"incorrect",reason:right?"conflicting_results":"calculation_error",classificationConfidence:right?"unknown":"low",answer:explicit.map(row=>row.line).join("\n")};
    }
    // «x=12/3», sem mais nada: falta a passagem final.
    const unfinished=spec.type==="numeric"&&explicit.every(row=>!isPlainNumber(row.parts.at(-1)))?developmentOf(spec,explicit.at(-1).line,others):null;
    if(unfinished?.verdict==="incomplete")return withDevelopment(spec,{...base,answer:explicit.at(-1).line},unfinished);
    return {...base,status:"correct",correct:true,points:spec.points,reason:null,answer:explicit[0].line};
  }
  if(spec.type==="text"&&hasText(fullAnswer))candidates.push({value:fullAnswer,index:null,labelled:true});
  // Uma linha certa vale mais do que outra com desconto. Sem o nome da grandeza, uma linha com
  // contas por acabar ou com um erro pode ser de outra etapa.
  const namesQuantity=text=>{const sides=sidesOf(splitStatements(text).at(-1)||"");return sides.length>1&&(prefixAccepted(spec,sides[0],expectedPrefix||sides[0]+"?")||(!!expectedPrefix&&nameKey(sides[0])===nameKey(expectedPrefix)))};
  // «(5×4)/2=10/2=5»: começa pelo valor desta etapa, que não é o de mais nenhuma.
  const startsRight=text=>{const sides=sidesOf(splitStatements(text).at(-1)||""),target=spec.type==="numeric"?Number(spec.value):spec.type==="fraction"?spec.numerator/spec.denominator:NaN,first=sides.length>1?evaluate(sides[0])??(sides.length>2?evaluate(sides[1]):null):null;return first!==null&&Number.isFinite(target)&&near(first,target)&&!(spec.asked?.response?.steps||[]).some(other=>other.id!==spec.id&&near(evaluate(sidesOf(splitStatements(String(other.expected)).at(-1)||"").at(-1))??NaN,target)&&other.type!=="expression")};
  let partial=null,lacking=null,contradicted=null;
  for(const candidate of candidates){
    const result={...gradeStep(spec,candidate.value,others),matchedUnlabelledIndex:candidate.labelled?null:candidate.index};
    if(result.correct)return result;
    if(result.status==="partial"&&result.lacks)lacking||=result;
    if(result.contradicts&&candidate.index!==null)contradicted||=result;
    if(result.status==="partial"&&!partial&&!result.lacks&&(!(result.unfinished||result.wrongRule||result.carriedSlip)||result.ownCalculation||namesQuantity(candidate.value)||startsRight(candidate.value)))partial=result;
  }
  if(partial)return partial;
  // «Como u·v≠1, não são perpendiculares» ou «r²=25»: diz o contrário, ou falta-lhe uma parte.
  if(contradicted||lacking)return contradicted||lacking;
  if(stopped)return {...base,reason:"repeated_step",answer:stopped};
  // «f′(x)=3x²+2»: não é a resposta, mas é o que o aluno usa a seguir.
  const attempt=lines.findLast(line=>line.includes("=")&&expectedPrefix&&prefixAccepted(spec,line.split("=")[0],expectedPrefix))
    // Uma linha por etapa, como a app pede: sem nome, a da mesma posição.
    ||(spec.type==="expression"&&lines.length===spec.question?.response?.steps?.length&&!written.some((line,index)=>index&&written[index-1].includes(line))?lines[spec.position]:null);
  // «v=10/2=5» não é uma tentativa de derivar: não tem a variável, nem a plica, nem a palavra.
  const source=attempt?written[lines.indexOf(attempt)]??attempt:"",derives=spec.question?functionOf(spec.question,spec)?.derives:null;
  if(attempt&&!(derives&&source!==attempt&&!/['′’]|deriva/iu.test(source)&&!unknownsIn(derives).some(letter=>unknownsIn(sidesOf(source).slice(1).join("=")).includes(letter))))base.attempt=attempt;
  const recognizable=lines.some(line=>canonicalPolynomial(normalizedExpression(line))!==null||/[=→∫√]/.test(line)||/[a-zÀ-ÿ]{3,}/i.test(line));
  return fullAnswer.trim()?{...base,status:"needs_review",reason:recognizable?"not_verified":"no_recognizable_work",answer:""}:base;
}

function mathLearningErrorDiagnosis(stepResults=[],overallReason=null){
  const reasons=stepResults.map(row=>row.reason).filter(Boolean);
  const correctSteps=stepResults.filter(row=>row.correct||row.status==="correct");
  const problemSteps=stepResults.filter(row=>row.reason&&row.reason!=="upstream_error_effect");
  const firstByPriority=[
    "instruction_violation",
    "conceptual_error",
    "conflicting_results",
    "not_factored",
    "occasional_calculation_error",
    "copied_number_or_sign_error",
    "copied_data_error",
    "wrong_final_rounding",
    "intermediate_rounding",
    "wrong_final_form",
    "approximate_instead_of_exact",
    "approximate_used_instead_of_exact",
    "incomplete_step",
    "missing_required_work",
    "final_result_only",
    "formal_notation_error",
    "calculation_error",
    "not_verified"
  ].find(reason=>reasons.includes(reason))||overallReason;

  const map={
    instruction_violation:{code:"instruction_violation",label:"Não era este o processo pedido",message:"A pergunta diz que processo usar. Com outro, a resposta vale zero, mesmo com o resultado certo."},
    conceptual_error:{code:"conceptual_error",label:"Erro conceptual",message:"O método usado revela uma ideia matemática incorreta. Revê o conceito antes de repetir um exercício semelhante."},
    conflicting_results:{code:"internal_contradiction",label:"Resultados contraditórios",message:"A resolução apresenta resultados incompatíveis para a mesma grandeza. Confirma qual é a conclusão final."},
    not_factored:{code:"not_factored",label:"Falta fatorizar",message:"A expressão é equivalente à do enunciado, mas não está escrita como um produto de fatores."},
    occasional_calculation_error:{code:"calculation_slip",label:"Erro de cálculo pontual",message:"O método está essencialmente correto, mas houve uma falha num cálculo intermédio ou final."},
    copied_number_or_sign_error:{code:"transcription_slip",label:"Erro de transcrição",message:"O raciocínio estava no caminho certo, mas um número ou sinal foi copiado incorretamente."},
    copied_data_error:{code:"transcription_slip",label:"Dado mal copiado",message:"Um número ou um sinal do enunciado foi copiado incorretamente. O raciocínio a partir daí conta."},
    wrong_final_rounding:{code:"rounding_error",label:"Erro de arredondamento",message:"O valor antes do arredondamento está correto, mas a apresentação final foi arredondada incorretamente."},
    intermediate_rounding:{code:"rounding_error",label:"Arredondamento intermédio inadequado",message:"Foi arredondado um valor demasiado cedo ou com precisão diferente da pedida."},
    wrong_final_form:{code:"presentation_error",label:"Forma final incorreta",message:"O valor é equivalente, mas não está apresentado na forma exigida pelo enunciado."},
    approximate_instead_of_exact:{code:"exactness_error",label:"Valor aproximado em vez de exato",message:"Era pedido um valor exato, mas foi apresentada uma aproximação."},
    approximate_used_instead_of_exact:{code:"propagated_approximation",label:"Aproximação propagada",message:"Uma aproximação anterior foi reutilizada quando o cálculo seguinte exigia o valor exato."},
    incomplete_step:{code:"incomplete_reasoning",label:"Raciocínio incompleto",message:"O processo está parcialmente construído, mas falta uma passagem necessária para justificar a conclusão."},
    missing_required_work:{code:"missing_work",label:"Falta de desenvolvimento",message:"A resposta não mostra os cálculos ou a justificação que o item exige."},
    final_result_only:{code:"result_only",label:"Resultado sem desenvolvimento",message:"O resultado final isolado não demonstra o processo pedido neste item."},
    formal_notation_error:{code:"notation_error",label:"Erro de notação",message:"A matemática pode estar próxima do correto, mas a simbologia usada não está formalmente correta."},
    calculation_error:{code:"calculation_error",label:"Erro de cálculo",message:"O cálculo apresentado não conduz ao valor esperado e não há evidência suficiente para o tratar como um simples lapso."},
    not_verified:{code:"unverified_method",label:"Método não reconhecido com segurança",message:"A resolução pode conter trabalho relevante, mas o corretor não consegue validá-lo com confiança suficiente."}
  };
  const base=map[firstByPriority]||{
    code:reasons.length?"mixed_error":"correct_or_near_correct",
    label:reasons.length?"Erro misto":"Resposta essencialmente correta",
    message:reasons.length?"Existem vários pontos a rever na resolução.":"A resolução cobre corretamente as etapas principais."
  };
  // Evitar sugerir que toda a resolução é inválida quando há etapas já confirmadas.
  const groundedBase=firstByPriority==="not_verified"&&correctSteps.length>0
    ?{...base,label:"Etapa ainda não validada",message:"O corretor confirmou parte da resolução, mas não conseguiu validar com segurança a etapa restante."}
    :base;
  const mainProblem=problemSteps.find(row=>row.reason===firstByPriority)||problemSteps[0]||null;
  const masteredLabels=correctSteps.map(row=>row.label).filter(Boolean);
  return {
    ...groundedBase,
    whatWasCorrect:masteredLabels.length?masteredLabels.slice(0,2):[],
    whereItFailed:mainProblem?.label||"",
    studentWork:mainProblem?.answer||"",
    expected:mainProblem?.expected||"",
    preserveCorrectWork:correctSteps.length>0,
    primaryStep:mainProblem?{id:mainProblem.stepId||null,label:mainProblem.label||mainProblem.stepId||"Etapa",reason:mainProblem.reason||firstByPriority||null,answer:String(mainProblem.answer||"").trim(),expected:mainProblem.expected??null}:null,
    grounding:{stepIds:problemSteps.map(row=>row.stepId).filter(Boolean),source:"student-working"},
    nextAction:base.code==="correct_or_near_correct"
      ?"Mantém este processo numa próxima questão."
      :correctSteps.length
        ?"Mantém as etapas já corretas e corrige apenas o ponto identificado."
        :"Revê o conceito ou processo identificado e volta a aplicá-lo numa nova questão."
  };
}

export function expectedResponseLabel(question){
  const response=question?.response;
  if(response?.type==="completion")return response.blanks.map(b=>`${b.label} ${b.options[b.correct]}`).join(" · ");
  if(!response)return question?.o?.[question?.a]??"—";
  if(response.type==="numeric")return String(response.value).replace(".",",");
  if(response.type==="fraction")return `${response.numerator}/${response.denominator}`;
  if(response.type==="stepwise")return response.steps.map(row=>`${row.label}: ${row.expected}`).join(" · ");
  return "—";
}

export function studentResponseLabel(question,answer){
  if(!isResponseAnswered(question,answer))return "Sem resposta";
  if(responseType(question)==="completion")return question.response.blanks.map(b=>`${b.label} ${b.options[answer?.[b.id]]??"Sem resposta"}`).join(" · ");
  if(responseType(question)==="choice")return `${String.fromCharCode(65+answer)} — ${question.o[answer]}`;
  if(responseType(question)==="stepwise"){
    if(typeof answer==="string")return answer.trim();
    const filled=question.response.steps.filter(row=>hasText(answer?.steps?.[row.id])).length;
    return hasText(answer?.working)?answer.working.trim():`${filled}/${question.response.steps.length} etapas preenchidas`;
  }
  return String(answer).trim();
}

function withMathExplainability(result){
  if(!result||!Number.isFinite(result.maxPoints))return result;
  const awarded=Number.isFinite(result.points)?result.points:null;
  if(awarded===null)return result;
  const scoreExplainability=buildScoreExplainability({awardedPoints:awarded,maxPoints:result.maxPoints,steps:result.stepResults||[],globalPenalty:result.globalPenalty||0,globalPenaltyReason:globalPenaltyText(result.globalPenalties),requiresReview:result.reviewRequired});
  return {...result,scoreExplainability,reviewRequired:result.reviewRequired||!!scoreExplainability.consistencyError};
}

// Nota 2: cada etapa que depende de um valor diferente do esperado corrige-se com esse valor. As
// dependências estão em app/data/mathStepChains.js; sem elas, nada muda.
function followOwnErrors(question,answer,results,readWorking,lines){
  if(!hasChain(question))return results;
  const steps=[...question.response.steps],answers={},earned={},sources={};
  return results.map((result,index)=>{
    const spec=steps[index],nameOptional=nameIsOptional(spec),direct=answer?.steps?.[spec.id];
    // «Mínimo de f: −3, para x=3», com um engano na abcissa: incompleta face à resposta certa, mas não ao que o aluno tem.
    const unfinished=result.status==="partial"&&result.reason==="incomplete_step",open=!result.correct&&(unfinished||result.status!=="partial")&&!["instruction_violation","missing_required_work","implicit_non_calculation_step","dependent_zero_due_to_iave"].includes(result.reason);
    const idle=needsEarned(question,spec).some(id=>!earned[id]),noneRight=needsOneRight(question,spec)&&dependenciesOf(question,spec).every(id=>!earned[id]);
    const rebuilt=noneRight||idle?null:rebuiltStep(question,spec,answers),startsFrom=openEquation(question,spec,answers);
    let row=result;
    if(open&&(rebuilt||startsFrom)){
      const wanted=rebuilt?.spec||spec,adapted={...inQuestion({...question,original:question,response:{...question.response,steps}},wanted),question:rebuilt?null:question,startsFrom};
      const others=otherQuantities({response:{steps:steps.map((step,position)=>position===index?wanted:step)}},wanted);
      const read=hasText(direct)?gradeBox(question,adapted,answer,direct,others):readWorking(adapted,others);
      // «√(25+9)», lida dentro de «AB=√(25+9)=√34», vale a partir de Δx=5.
      const again=rebuilt&&!hasText(direct)&&!(read?.correct||read?.status==="partial")?partsInView(question,spec.id,lines).map(({text,source})=>({...gradeInView({...question,response:{...question.response,steps}},wanted,text),inView:source})).find(row=>row.correct):null;
      // «v=10/2=5» não é a substituição errada e, ao mesmo tempo, o resultado que vem dela.
      const found=rebuilt&&!again&&read&&hasText(read.answer)&&!earned[rebuilt.from]&&sources[rebuilt.from]===read.answer?null:again||read;
      if(found&&(found.correct||(!unfinished&&found.status==="partial"))){
        const points=rebuilt?Math.min(found.points,dependentStepCap(spec.points,{upstreamDifficultyReduced:rebuilt.difficultyReduced})):found.points;
        const full=points===spec.points;
        row={...found,expected:spec.expected,points,status:full?"correct":points?"partial":"incorrect",correct:full,classificationConfidence:"high",
          ...(rebuilt?{reason:found.correct?"upstream_error_effect":found.reason,iaveRule:"Nota 2",sourceStepId:rebuilt.from,difficultyReduced:rebuilt.difficultyReduced,followedOwnError:true}:{})};
      }
    }
    const start=open&&!row.points&&!row.correct?miscalculatedStart(question,spec,answers,hasText(direct)?[direct]:lines):null;
    if(start)row=withReason(spec,row,start.concept?"conceptual_error":"occasional_calculation_error",{slips:[start.note],...(start.concept?{wrongRule:true}:{})});
    // O valor que o aluno leva para as etapas seguintes. Se deixou esta em branco, é o que lhe daria.
    const expected=expectedValue(spec,nameOptional),written=result.correct?expected:answerValue(spec,withoutConstant({...spec,question},inExpectedWords(question,spec,hasText(direct)?direct:row.answer||row.attempt,nameOptional)),nameOptional);
    const value=written??(rebuilt?expectedValue(rebuilt.spec,nameOptional):expected),changed=!sameAnswerValue(value,expected);
    answers[spec.id]={value,expected,changed,easier:!!(rebuilt?.difficultyReduced||result.difficultyReduced)};
    if(changed)steps[index]=ownSpec(spec,value,nameOptional)||rebuilt?.spec||spec;
    row=withAttempt(question,spec,row,hasText(direct)?direct:row.attempt);
    earned[spec.id]=row.points;
    sources[spec.id]=row.points||row.inView||hasText(direct)?null:lines.find(line=>hasText(row.attempt)&&(line===row.attempt||sidesOf(line).slice(1).join("=")===sidesOf(row.attempt).slice(1).join("=")))||row.answer||null;
    return noneRight&&!row.points&&hasText(direct)?{...row,noneRight:true}:row;
  });
}
// «x²/2+C» por «x²/2», quando a pergunta fixa a primitiva: a constante não muda o que se faz a seguir.
function withoutConstant(spec,text){
  return hasText(text)&&spec.question&&functionOf(spec.question,spec)?.integrates&&!/\+\s*C/u.test(spec.expected)?text.replace(/\s*\+\s*[ck]\s*$/iu,""):text;
}
// «juro = 60 €» por «J=60»: o valor do aluno, sem a unidade e com o nome que a etapa espera.
function inExpectedWords(question,spec,text,nameOptional){
  if(!hasText(text))return text;
  const inside=inQuestion(question,spec);
  return stripOptionalUnit(inside,renamedAnswer(inside,text,{nameOptional})?.text??text);
}
// Uma derivada errada não vale zero, se se vê que o aluno quis derivar (derivativeStep.js).
function withAttempt(question,spec,row,text){
  const entry=functionOf(question,spec);
  if(!entry||row.points||row.correct||!hasText(text)||["conflicting_results","instruction_violation","missing_required_work"].includes(row.reason))return row;
  // «0=3x−12» ou «F(x)=x⁴» não são uma tentativa de derivar f.
  const [name,...rest]=sidesOf(splitStatements(text).at(-1)||""),named=rest.length>0&&namesDerivative(inQuestion(question,spec),name);
  if(rest.length&&!named&&entry.derives)return row;
  const forms=[spec.expected,...(spec.accepted||[])].map(form=>sidesOf(form).filter(side=>!/['′]\s*(?:\(|$)/u.test(side)).at(-1)).filter(Boolean);
  const found=derivativeAttempt(entry,{text,forms,named});
  if(!found)return row;
  // «x²/2+C», quando se pede a primitiva que se anula em 0: só falta escolher a constante.
  if(found.share==="almost")return withReason(spec,{...row,answer:row.answer||text},"incomplete_step",{onlyLast:true,missingOnlyFinalPassage:true,lacks:"escolher C=0, porque a primitiva pedida se anula em 0"});
  const points=found.share==="half"?Math.floor(spec.points/2):Math.max(1,Math.floor(spec.points/3)),reason="conceptual_error";
  return {...row,status:"partial",correct:false,points,answer:row.answer||text,reason,iaveSituation:iaveSituationLabel(reason),classificationConfidence:"high",attempted:{...found,primitive:!entry.derives}};
}
// Uma caixa em branco pode estar feita noutra: as caixas são uma só resolução. Não serve a resposta da
// outra etapa, a não ser que seja uma conta que chega até aqui («f′(2)=3×2²−2=10», na da substituição).
function otherBoxes(question,answer,spec,rows){
  const feeds=dependenciesOf(question,spec);
  return question.response.steps.flatMap((other,index)=>{
    const text=answer?.steps?.[other.id];
    if(other.id===spec.id||!hasText(text)||!(feeds.includes(other.id)||rows[index]?.correct))return [];
    const statements=splitStatements(text),inside=inQuestion(question,other),owner=statements.findIndex(statement=>gradeStep(inside,statement).correct);
    return statements.filter((statement,position)=>position!==owner||(feeds.includes(other.id)&&sidesOf(statement).filter(side=>evaluate(side)!==null).length>1));
  });
}
// «11», na caixa do valor, e «3×2²−2=12−2=11», na da substituição: as contas estão à vista.
function gradeBox(question,spec,answer,typed,others){
  const row=gradeStep(spec,typed,others),value=row.points||row.correct||!["numeric","fraction"].includes(spec.type)?null:evaluate(sidesOf(splitStatements(typed).at(-1)||"").at(-1));
  if(value===null||row.reason!=="calculation_error")return row;
  for(const {id} of question.response.steps.slice(0,Math.max(0,spec.position)).reverse()){
    const sides=sidesOf(splitStatements(answer?.steps?.[id]||"").at(-1)||""),working=sides.slice(sides.findIndex(side=>evaluate(side)!==null));
    if(working.length<2||!near(evaluate(working.at(-1))??NaN,value))continue;
    const shown=gradeStep(spec,working.join("="),others);
    if(shown.points)return {...shown,answer:typed};
  }
  return row;
}
// As soluções certas que a resolução dá a cada incógnita: {x:[4]}.
function solutionsIn(question,rows){
  const found={};
  question.response.steps.forEach((spec,index)=>{
    const sides=sidesOf(splitStatements(spec.expected).at(-1)||""),set=sides.at(-1).match(/^\{([^{}]+)\}$/u);
    // Com um engano no caminho, a solução pode estar certa na mesma.
    const row=rows[index],right=row.correct||(row.status==="partial"&&row.reason==="occasional_calculation_error"&&!row.finalSlip&&!row.carriedSlip);
    if(!right||row.followedOwnError)return;
    if(set&&/(?<!\p{L})x(?!\p{L})/u.test(question.q)){const values=set[1].split(";").map(part=>evaluate(part));if(!values.includes(null))found.x=values}
    // «x²=2x ⇔ x=0 ∨ x=2»
    else if(/∨/u.test(spec.expected)){const roots=(splitStatements(spec.expected).at(-1)||"").split("∨").map(part=>sidesOf(part)),values=roots.map(([name,value])=>name==="x"&&value?evaluate(value):null);if(!values.includes(null))found.x=values}
    else if(sides.length===2&&/^\p{Ll}$/u.test(sides[0])&&evaluate(sides[1])!==null)found[sides[0]]=[evaluate(sides[1])];
  });
  return found;
}
// As equações em x e y a que o aluno chegou e que estão certas: «y=2x−1», «(x−2)²+(y+1)²=25».
const curvesIn=(question,rows)=>question.response.steps.flatMap(({type,expected},index)=>{
  const text=splitStatements(expected).at(-1)||"",letters=type==="expression"&&rows[index].correct&&!rows[index].followedOwnError?unknownsIn(text):[];
  return sidesOf(text).length===2&&letters.includes("x")&&letters.includes("y")&&letters.length===2?[text]:[];
});
// «A velocidade é 8 m/s», no fim, quando antes estava certo que é 7. Só quando a frase diz de que
// grandeza fala: «5 bolas» ou «há 5 bolas» podem ser outra contagem.
const namesWhatItCounts=piece=>/\p{L}{3}/u.test(piece.slice(0,Math.max(0,piece.search(/[-−\d√]/u))).replace(/(?<!\p{L})(?:são|tem|têm|temos|existem|fica|ficam|logo|então|portanto|assim|total|resposta)(?!\p{L})/giu,""));
function otherClaims(question,rows,lines){
  return question.response.steps.flatMap((spec,index)=>{
    const row=rows[index];
    if(!row.correct||row.followedOwnError||!["numeric","fraction"].includes(spec.type)||!hasText(row.answer))return [];
    // «A soma é 17», e depois «a média é 16/4»: a soma certa só se vê na conta, e a frase errada vem antes.
    const seen=hasText(row.inView)?lines.findIndex(line=>line.includes(row.inView)||row.inView.includes(line)):-1,
      // «5 valores» diz quantos são, e não quanto vale a soma dos valores.
      words=/soma|m[ée]dia|diferen|produto/iu.test(spec.label||"")?[]:(String(spec.label||"").match(/\p{L}{5,}/gu)||[]).map(word=>word.toLowerCase());
    const inside=inQuestion(question,spec),from=seen>=0?seen:lines.findIndex(line=>line.includes(row.answer)),target=spec.type==="numeric"?Number(spec.value):spec.numerator/spec.denominator,margin=Math.max(0,Number(spec.tolerance)||0,/arredond/iu.test(question.q)?.5:0);
    return lines.flatMap((line,place)=>from<0||(seen<0&&place<from)?[]:sentencesIn(line).flatMap(clausesIn).flatMap(listedIn).flatMap(piece=>{
      // «Não sair 6 num lançamento: 6/6. Não sair 6 nos quatro: (5/6)⁴»: a etapa vê-se na segunda frase, e a primeira diz outra coisa.
      if(place===from&&(seen>=0?line===row.inView||row.inView.includes(piece)||piece.includes(row.inView):piece.includes(row.answer)||!/\p{L}{3}[^:=]*(?::|(?<!\p{L})(?:é|vale)(?!\p{L}))\s*[-−]?\d+(?:[.,/]\d+)?[.\s]*$/u.test(piece)))return [];
      if(!(namesWhatItCounts(piece)||words.some(word=>piece.toLowerCase().includes(word)))||/=/.test(piece))return [];
      // «São 4 valores», depois da soma dos valores: é a resposta certa de outra etapa.
      const bare=text=>text.replace(/^(?:s[ãa]o|h[áa]|temos)\s+|[.;,\s]+$/giu,"");
      if(rows.some((other,position)=>position!==index&&other.correct&&hasText(other.answer)&&bare(other.answer)===bare(piece)))return [];
      const found=renamedAnswer(inside,piece,{boxed:false}),text=found&&!found.misnamed?stripOptionalUnit(inside,found.text):null,last=text?sidesOf(text).at(-1):"",value=isPlainNumber(last)||(spec.type==="fraction"&&/^\s*\d+\s*\/\s*\d+\s*$/u.test(last))?evaluate(last):null;
      // «Não sair 6 num lançamento: 5/6», quando se pede a dos quatro: é o valor de outra etapa.
      if(value!==null&&question.response.steps.some((other,position)=>position!==index&&[rows[position].answer,rows[position].inView].some(shown=>hasText(shown)&&shown.includes(piece))&&near(evaluate(sidesOf(splitStatements(String(other.expected)).at(-1)||"").at(-1))??NaN,value)))return [];
      return value===null||Math.abs(value-target)<=margin+1e-9?[]:[{line:place,member:piece,step:seen>=0?index:undefined,note:`escreveste «${piece.replace(/[.\s]+$/u,"")}», mas ${place<from?"a seguir usaste":"antes tinhas"} ${String(target).replace(".",",").replace("-","−")}`}];
    }));
  });
}
function chargeSlip(row,note,calculation){
  const points=Math.max(0,row.points-1),reason=calculation?"occasional_calculation_error":"copied_number_or_sign_error";
  // A etapa já tinha um desconto por outra razão («falta a passagem final»): o aluno vê as duas.
  const also=row.also||(!row.correct&&row.points<row.maxPoints&&!row.slips?.length?row:undefined);
  return {...row,status:points?"partial":"incorrect",correct:false,points,reason,iaveSituation:iaveSituationLabel(reason),classificationConfidence:"high",slips:[...(row.slips||[]),note],inLine:true,quantity:undefined,...(also?{also}:{})};
}
// Há uma etapa certa, escrita pelo aluno noutro sítio, que não podia vir do que ele escreveu nesta? Então
// fez a conta com o valor certo, e o errado é só um engano a escrever. `free(etapa)`: está noutro sítio?
function usesRightValue(question,rows,index,{before,free}){
  const steps=question.response.steps,spec=steps[index],nameOptional=nameIsOptional(spec),right=Object.fromEntries(steps.map(step=>[step.id,expectedValue(step,nameIsOptional(step))]));
  const value=hasText(before)?answerValue(spec,inExpectedWords(question,spec,before,nameOptional),nameOptional):null;
  if(value===null||sameAnswerValue(value,right[spec.id]))return false;
  const answers=Object.fromEntries(steps.map(step=>[step.id,{value:step.id===spec.id?value:right[step.id],expected:right[step.id],changed:step.id===spec.id}]));
  return steps.some((later,position)=>{
    const row=rows[position],rebuilt=position>index?rebuiltStep(question,later,answers):null,carried=rebuilt?expectedValue(rebuilt.spec,nameIsOptional(later)):null;
    if(!rebuilt||carried===null||sameAnswerValue(carried,right[later.id]))return false;
    answers[later.id]={value:carried,expected:right[later.id],changed:true};
    return row.correct&&!row.followedOwnError&&free(row,later);
  });
}
// O mesmo engano, visto em duas etapas («|z|=√(9+16)=√26»), desconta só uma vez.
function oncePerSlip(rows){
  const seen=new Set(),sources=rows.filter(row=>row.inView&&row.slips?.length).map(row=>row.inView);
  return rows.map(row=>{
    const repeated=row.slips?.length&&row.maxPoints-row.points===row.slips.length&&(row.slips.every(note=>seen.has(note))||(!row.inView&&row.slips.length===1&&sources.some(source=>source===row.answer)));
    for(const note of row.slips||[])seen.add(note);
    return repeated?{...row,status:"correct",correct:true,points:row.maxPoints,reason:null,slips:undefined,finalSlip:undefined,carriedSlip:undefined}:row;
  });
}
// Um engano numa linha que não mudou nada tira 1 ponto à etapa a que essa linha pertence (lineChecks.js),
// a não ser que essa etapa já o tenha descontado.
function withWrongLines(question,graded,lines,certain=[]){
  const rows=lines.length?oncePerSlip(graded):graded;
  const slips=lines.length?[...certain.map(slip=>({line:lines.findIndex(line=>line.includes(slip.member)),statement:"",...slip})),...wrongLines(lines,{rounds:/arredond/iu.test(question.q),solutions:solutionsIn(question,rows),curves:curvesIn(question,rows),statement:question.q}),...otherClaims(question,rows,lines)]:[];
  if(!slips.length)return rows;
  const lineOf=row=>{const text=row.inView||row.answer||row.attempt;return hasText(text)?lines.findIndex(line=>line.includes(text)||text.includes(line)):-1},places=rows.map(lineOf),charged=[...rows],hadLoss=rows.map(row=>row.points<row.maxPoints);
  const heads=question.response.steps.map(({expected})=>nameKey(sidesOf(splitStatements(expected).at(-1)||"")[0]));
  for(const {line,statement="",member,note,kind,step} of slips){
    if(rows.some(row=>row.slips?.some(known=>known===note||known.includes(`«${member}»`))))continue;
    // «0,25+0,0347=0,29»: o arredondamento do resultado final já foi visto (rounding.js).
    if(rows.some(({misrounded})=>misrounded&&statement.includes(misrounded)))continue;
    // «s′(2)=8»: é a resposta de uma etapa que já vale zero, ou o que a estragou.
    if(rows.some((row,index)=>!row.points&&((/=/.test(statement)&&heads[index]===nameKey(sidesOf(statement)[0]))||(!["calculation","equation"].includes(kind)&&(places[index]<0||places[index]===line)))))continue;
    const credited=places.map((place,index)=>({place,index})).filter(({index})=>rows[index].points>0);
    const own=credited.filter(({place})=>place===line),next=credited.filter(({place})=>place>line).sort((a,b)=>a.place-b.place)[0],target=step!==undefined&&charged[step].points>0?step:(own.find(({index})=>hadLoss[index])||own.at(-1)||next||credited.at(-1))?.index;
    // A linha de uma etapa que já perdeu pontos: o engano já lá está.
    if(target===undefined||(own.length&&hadLoss[target])||places.some((place,index)=>place===line&&!rows[index].points))continue;
    charged[target]=chargeSlip(charged[target],note,true);
  }
  return charged;
}
// Uma etapa lida dentro de outra (stepsInView.js): «(4−2)», em «(4−2)/(5−1)=1/2», é Δy. A conta por acabar
// não desconta, porque a seguir vê-se que foi bem feita.
// `changed`: a conta com o valor que passou a ter na passagem seguinte («3²+(−4)²=9+18»); só serve se for um engano.
function gradeInView(question,spec,text,{changed}={}){
  const inside=inQuestion(question,spec),value=evaluate(text);
  if(changed){const row=gradeStep(inside,text,otherQuantities(question,spec));return row.slips?.length?{...row,answer:text}:null}
  if(spec.type==="text"||(spec.type!=="expression"&&value===null))return null;
  const right=extra=>({...asRight(spec,gradeStep(inside,"")),answer:text,...extra});
  if(spec.type!=="expression"){
    const target=spec.type==="numeric"?Number(spec.value):spec.numerator/spec.denominator,tolerance=Math.max(0,Number(spec.tolerance)||0);
    if(near(value,target)||Math.abs(value-target)<=tolerance||unroundedValue(spec,text))return right();
    return {...gradeStep(inside,isPlainNumber(text)?text:`${text}=${exact(value)??value}`,otherQuantities(question,spec)),answer:text};
  }
  const target=sidesOf(splitStatements(spec.expected).at(-1)||"").at(-1),row=gradeStep(inside,withoutConstant(inside,text),otherQuantities(question,spec)),wanted=evaluate(target);
  // «(1+i+3i−3)/2»: o numerador, antes de juntar as parcelas.
  const [mine,theirs]=/i/.test(target)&&!row.correct?[text,target].map(complexOf):[];
  if(mine&&theirs&&near(mine[0],theirs[0])&&near(mine[1],theirs[1]))return right({byValue:true});
  // «3×4−2» por «3×2²−2»: a mesma conta, já com a potência feita.
  return !row.correct&&wanted!==null&&value!==null&&!isPlainNumber(text)&&near(wanted,value)?right({byValue:true}):{...row,answer:text};
}
// A equação de onde a etapa parte, como o aluno a escreveu.
function openEquation(question,spec,answers){
  return dependenciesOf(question,spec).map(id=>answers[id]?.value).find(value=>typeof value==="string"&&value.includes("="))||null;
}

// As etapas de uma resposta, corrigidas uma a uma.
function stepResultsOf(question,answer){
  const lines=stepwiseLines(answer),readLines=workingReader(lines,typeof answer==="string"?answer:answer?.working||"");
  const boxResults=question.response.steps.map(spec=>{
    const inside=inQuestion(question,spec),typed=answer?.steps?.[spec.id];
    if(!hasText(typed))return null;
    const result=gradeBox(question,inside,answer,typed,otherQuantities(question,spec));
    return !result.correct&&result.status!=="partial"&&spec.type==="text"&&!result.contradicts?{...result,status:"needs_review",reason:"not_verified"}:result;
  });
  // Uma etapa por escrever: na resolução toda ou, se há uma caixa para cada etapa, nas outras caixas.
  const readWorking=(spec,others)=>{
    if(lines.length)return readLines(spec,others);
    const rest=otherBoxes(question,answer,spec,boxResults),row=rest.length?gradeStepFromWorking(spec,rest,rest.join("\n"),new Set(),others):null;
    return row?.correct?{...row,inView:row.answer}:gradeStep(spec,"");
  };
  const rawStepResults=boxResults.map((result,index)=>{
    const spec=question.response.steps[index];
    return result||readWorking(inQuestion(question,spec),otherQuantities(question,spec));
  });
  const seenStepResults=withStepsInView(question,rawStepResults,{
    texts:rawStepResults.map(row=>answer?.steps?.[row.stepId]||row.answer||""),
    lines,
    loose:lines.filter(line=>!rawStepResults.some(row=>row.answer===line)),
    grade:(spec,text,options)=>gradeInView(question,spec,text,options)
  });
  const implicitAdjustedResults=seenStepResults.map((result,index)=>{
    const spec=question.response.steps[index];
    const rule=declaredImplicitRule(spec);
    if(!rule||hasText(answer?.steps?.[spec.id]))return result;
    const implicitTraversal=implicitEvidenceMatches(question,answer,rule);
    const reason="implicit_non_calculation_step";
    return {...result,status:implicitTraversal?"correct":"incorrect",correct:implicitTraversal,points:implicitTraversal?spec.points:0,reason,iaveSituation:iaveSituationLabel(reason),classificationConfidence:"high",implicitTraversal,dependentStepIds:rule.dependentStepIds};
  });
  const approximationAdjustedResults=implicitAdjustedResults.map((result,index)=>{
    const spec=question.response.steps[index];
    if(result.correct||!spec?.approximationDependsOn||!matchesPropagatedApproximation(spec,answer?.steps?.[spec.id]))return result;
    const upstreamIds=Array.isArray(spec.approximationDependsOn)?spec.approximationDependsOn:[spec.approximationDependsOn];
    const upstreamApproximation=implicitAdjustedResults.some(row=>upstreamIds.includes(row.stepId)&&row.reason==="approximate_instead_of_exact");
    if(!upstreamApproximation)return result;
    const reason="approximate_used_instead_of_exact";
    return {...result,status:"partial",correct:false,points:scoreIaveStep({maxPoints:spec.points,basePoints:spec.points,reason}),reason,iaveSituation:iaveSituationLabel(reason),classificationConfidence:"high"};
  });
  const dependencySources=approximationAdjustedResults.filter(row=>(row.reason==="instruction_violation"||(row.reason==="implicit_non_calculation_step"&&!row.implicitTraversal))&&Array.isArray(row.dependentStepIds));
  const zeroedByDependency=approximationAdjustedResults.map(result=>{
    const source=dependencySources.find(row=>row.dependentStepIds.includes(result.stepId));
    if(!source||result.stepId===source.stepId)return result;
    return {...result,status:"incorrect",correct:false,points:0,reason:"dependent_zero_due_to_iave",classificationConfidence:"high",sourceStepId:source.stepId,iaveRule:source.iaveSituation};
  });
  const declaredEffects=zeroedByDependency.map((result,index)=>{
    const spec=question.response.steps[index];
    const directValue=answer?.steps?.[spec.id];
    if(result.correct||result.status==="partial"||!hasText(directValue))return result;
    const effect=declaredUpstreamErrorEffect(spec,directValue,zeroedByDependency);
    if(!effect)return result;
    const points=effect.difficultyReduced?dependentStepCap(spec.points,{upstreamDifficultyReduced:true}):spec.points;
    return {...result,status:points===spec.points?"correct":"partial",correct:points===spec.points,points,reason:"upstream_error_effect",classificationConfidence:"high",iaveRule:"Nota 2",sourceStepId:effect.from,difficultyReduced:effect.difficultyReduced};
  });
  const followedResults=followOwnErrors(question,answer,declaredEffects,readWorking,lines);
  const seenResults=withImpliedSteps(question,followedResults,{
    lines,
    grade:(spec,text)=>gradeInView(question,spec,text),
    textOf:(spec,row)=>answer?.steps?.[spec.id]||row.answer,
    // Em branco, ou lida na frase que afinal era de outra etapa («mínimo −3 para x=2»).
    slipped:(row,note)=>chargeSlip({...row,points:row.maxPoints},note,true),
    almost:(spec,row,lacks)=>withReason(spec,row,"incomplete_step",{onlyLast:true,missingOnlyFinalPassage:true,lacks}),
    blank:(spec,row)=>!hasText(answer?.steps?.[spec.id])&&(!hasText(row.answer)||(row.inView&&!row.points)||followedResults.some(other=>other.correct&&other.stepId!==spec.id&&String(other.answer).includes(row.answer)))
  });
  const shownIn=id=>{const typed=answer?.steps?.[id];return hasText(typed)?[typed]:Object.values(answer?.steps||{}).some(hasText)?[]:lines};
  return withRounding(question,seenResults,{
    linesOf:shownIn,
    hasBox:id=>hasText(answer?.steps?.[id]),
    valueOf:evaluate,
    charge:(id,row,reason,note)=>{
      const spec=question.response.steps.find(step=>step.id===id);
      if(!reason)return {...asRight(spec,row),slips:undefined,lacks:undefined};
      if(reason==="formal_notation_error")return misspelled(spec,row,{slips:undefined});
      if(reason!=="intermediate_rounding")return {...withReason(spec,row,reason,{rounding:note}),slips:undefined,followedOwnError:undefined};
      return {...asRight(spec,row),status:"partial",correct:false,reason,iaveSituation:iaveSituationLabel(reason),classificationConfidence:"high",slips:undefined,rounding:note};
    }
  });
}

// «m=1/2» e, por baixo, «m=1», sem mais nada: nada diz qual dos dois vale.
function onlyContradicts(lines){
  const claims=lines.flatMap(line=>splitStatements(line)).map(sidesOf);
  return claims.length>1&&claims.every(sides=>sides.length===2&&nameKey(sides[0])===nameKey(claims[0][0]))&&claims.some(([,value])=>!near(evaluate(value)??NaN,evaluate(claims[0][1])??NaN));
}
// A resposta em escrita matemática (plainWriting.js), em todas as caixas.
const hasUnknownX=question=>/(?<!\p{L})x(?!\p{L})/u.test(`${question.q} ${question.response.steps.map(step=>step.expected).join(" ")}`);
function inMathWriting(question,answer){
  const variable=hasUnknownX(question),fixed=text=>typeof text==="string"?asMath(text,{variable}):text;
  if(typeof answer==="string")return fixed(answer);
  return answer&&typeof answer==="object"?{...answer,...(hasText(answer.working)?{working:fixed(answer.working)}:{}),...(answer.steps?{steps:Object.fromEntries(Object.entries(answer.steps).map(([id,text])=>[id,fixed(text)]))}:{})}:answer;
}
// «x=3» é o zero do denominador e a assíntota vertical: escrito uma vez, só responde a uma das etapas.
const repeatedAnswers=question=>{const all=question.response.steps.map(({expected})=>normalizedExpression(expected)),twice=all.filter((text,index)=>all.indexOf(text)!==index);return text=>twice.includes(normalizedExpression(text))};
// «P(x)=x³+x»: o aluno escolhe a letra da primitiva, se o enunciado não lhe der uma. Corrige-se com F, a das
// respostas esperadas, e no ecrã fica a dele.
function ownPrimitiveLetter(question,answer){
  if(!question.response.steps.some(step=>/primitiva/iu.test(step.label||"")))return null;
  const text=typeof answer==="string"?answer:[answer?.working,...Object.values(answer?.steps||{})].filter(hasText).join("\n"),letter=/(?<!\p{L})F\s*\(/u.test(text)?null:text.match(/(?<!\p{L})([G-Z])\s*\(\s*x\s*\)\s*=/u)?.[1];
  return letter&&!new RegExp(`(?<!\\p{L})(?:${letter}|F)(?!\\p{L})`,"u").test(String(question.q))?letter:null;
}
const SHOWN=["answer","inView","attempt","unfinished"];
function withLetter(question,answer,letter){
  const fixed=text=>typeof text==="string"?text.replace(new RegExp(`(?<!\\p{L})${letter}(?=\\s*\\()`,"gu"),"F"):text,back=text=>typeof text==="string"?text.replace(/(?<!\p{L})F(?=\s*\()/gu,letter):text;
  const result=gradeResponse(question,typeof answer==="string"?fixed(answer):{...answer,...(hasText(answer.working)?{working:fixed(answer.working)}:{}),...(answer.steps?{steps:Object.fromEntries(Object.entries(answer.steps).map(([id,text])=>[id,fixed(text)]))}:{})});
  return {...result,stepResults:result.stepResults.map(row=>({...row,...Object.fromEntries(SHOWN.filter(key=>hasText(row[key])).map(key=>[key,back(row[key])])),...(row.slips?{slips:row.slips.map(back)}:{})}))};
}
export function gradeResponse(question,answer){
  const type=responseType(question),maxPoints=Number(question?.points)||(type==="choice"?5:35);
  if(!isResponseAnswered(question,answer))return {status:"unanswered",correct:false,points:0,maxPoints,stepResults:[]};
  if(type==="completion"){
    const blanks=question.response.blanks;
    const blankResults=blanks.map(b=>({id:b.id,label:b.label,correct:answer?.[b.id]===b.correct,answer:b.options[answer?.[b.id]]??"Sem resposta",expected:b.options[b.correct]}));
    const correctCount=blankResults.filter(b=>b.correct).length;
    const points=maxPoints*correctCount/blanks.length,correct=correctCount===blanks.length;
    return withMathExplainability({status:correct?"correct":points>0?"partial":"incorrect",correct,points,maxPoints,stepResults:[],blankResults});
  }
  if(type==="stepwise"){
    const letter=ownPrimitiveLetter(question,answer);
    if(letter)return withLetter(question,answer,letter);
    answer=inMathWriting(question,answer);
    // A resolução como está; se não chegar, com uma igualdade por linha (plainWriting.js).
    const asWritten=gradeStepwise(question,answer,maxPoints),text=typeof answer==="string"?answer:Object.values(answer?.steps||{}).some(hasText)?null:answer?.working;
    if(asWritten.correct||asWritten.reason==="final_result_only"||!hasText(text))return asWritten;
    // Percebeu-se tudo, e só falta o que se descontou por um engano à vista: outra leitura não o apaga.
    // Um algarismo que só se trocou para experimentar («em vez de») pode ser da leitura, e não do aluno.
    const slips=asWritten.stepResults.flatMap(row=>row.slips||[]);
    if(slips.length&&asWritten.points===maxPoints-slips.length&&!slips.some(note=>/» em vez de «/u.test(note)))return asWritten;
    // Uma afirmação errada não desaparece por se partir a frase.
    const denied=new Set(stepResultsOf(question,answer).filter(row=>row.contradicts).map(row=>row.stepId));
    // Um texto muito comprido não é uma resolução: não se experimentam mais leituras, para o ecrã não prender.
    const certain=stepwiseLines(answer).map(line=>inconsistentLine(line,question.q)).filter(Boolean);
    const options={variable:hasUnknownX(question)},told=text.length>1200?null:spoken(text),own=layoutsOf(text,options);
    // «AV: x=3 (lim=∞) ⇒ AH: …»: o que está dito entre parênteses só se vê depois de partir a linha.
    const again=text.length<=1200&&own.length?spoken(own.at(-1)):null,layouts=[...new Set([...own,...(told?[told,...layoutsOf(told,options)]:[]),...(again?[again]:[])])],bare=text.length>1200?null:withBareMath((layouts.at(-1)||text).split("\n"),repeatedAnswers(question));
    const readings=[];
    const best=[...layouts,...(bare?[bare]:[])].reduce((best,layout)=>{
      if(best.correct)return best;
      const other=gradeStepwise(question,typeof answer==="string"?layout:{...answer,working:layout},maxPoints,certain);
      if(other.stepResults.some(row=>row.points&&denied.has(row.stepId)))return best;
      readings.push(other);
      return other.points>best.points?other:best;
    },asWritten);
    return best.correct?best:withOtherReadings(question,best,[asWritten,...readings],maxPoints);
  }
  let correct=false,reason="incorrect";
  if(type==="choice")correct=answer===question.a;
  if(type==="numeric"){
    const parsed=parseNumeric(answer),tolerance=Math.max(0,Number(question.response.tolerance)||0);
    correct=parsed!==null&&Math.abs(parsed-Number(question.response.value))<=tolerance+Number.EPSILON;
    if(parsed===null)reason="invalid_numeric_format";
  }
  if(type==="fraction"){
    const parsed=parseFraction(answer);
    correct=!!parsed&&parsed.numerator*question.response.denominator===question.response.numerator*parsed.denominator;
    if(!parsed)reason="invalid_fraction_format";
  }
  return withMathExplainability({status:correct?"correct":"incorrect",correct,points:correct?maxPoints:0,maxPoints,stepResults:[],reason:correct?null:reason});
}
// Uma etapa que a melhor leitura não percebeu, e que outra leitura do mesmo texto dá como toda certa, também conta.
function withOtherReadings(question,best,readings,maxPoints){
  const isRepeated=repeatedAnswers(question),rows=best.stepResults.map((row,index)=>{
    if(row.points||row.status!=="needs_review"||isRepeated(row.expected))return row;
    return readings.map(({stepResults})=>stepResults[index]).find(other=>other?.correct&&!other.reason&&!other.slips?.length)||row;
  });
  return rows.every((row,index)=>row===best.stepResults[index])?best:totalled(rows,maxPoints);
}
// `certain`: os enganos que já se viam no texto como o aluno o escreveu (lineEquivalences.js).
function gradeStepwise(question,answer,maxPoints,certain=[]){
  if(presentsOnlyFinalResult(question,answer))return {status:"incorrect",correct:false,points:0,maxPoints,stepResults:[],pendingPoints:0,reviewRequired:false,reason:"final_result_only",iaveSituation:iaveSituationLabel("final_result_only"),classificationConfidence:"high",errorDiagnosis:mathLearningErrorDiagnosis([],"final_result_only")};
  // Situação 2: a área de um triângulo, quando se pede a primitiva e a fórmula de Barrow.
  const required=MATH_REQUIRED_PROCESS[question.id],written=stepwiseLines(answer).join("\n");
  if(required?.when.test(written)&&!required.unless.test(written)){
    const reason="instruction_violation",stepResults=question.response.steps.map((spec,index)=>({...gradeStep(inQuestion(question,spec),""),status:"incorrect",correct:false,points:0,reason:index?"dependent_zero_due_to_iave":reason,required:required.asks,iaveSituation:iaveSituationLabel(reason),classificationConfidence:"high"}));
    return withMathExplainability({status:"incorrect",correct:false,points:0,maxPoints,stepResults,pendingPoints:0,reviewRequired:false,globalPenalty:0,globalPenalties:[],reason:"incorrect",errorDiagnosis:mathLearningErrorDiagnosis(stepResults,"incorrect")});
  }
  const unresolved=onlyContradicts(stepwiseLines(answer)),stepResults=withSingleSlips(question,answer,stepResultsOf(question,answer),{
    linesOf:stepwiseLines,
    regrade:other=>presentsOnlyFinalResult(question,other)?[]:stepResultsOf(question,other),
    rounds:unresolved?0:undefined,
    // `all`: também os que não se sabem corrigir, para refazer as contas que vinham de outro engano.
    slipsIn:(lines,rows,{all=false}={})=>wrongLines(lines,{rounds:/arredond/iu.test(question.q),solutions:solutionsIn(question,rows),curves:curvesIn(question,rows),statement:question.q}).filter(({kind,chain,value})=>all||["calculation","equation","concept"].includes(kind)||chain||(kind==="solution"&&Number.isFinite(value))),
    isRight:(spec,text)=>gradeStepFromWorking(inQuestion(question,spec),[text],text,new Set(),otherQuantities(question,spec)).correct,
    usesRight:(graded,index,repair)=>usesRightValue(question,graded,index,repair),
    onlyCopies:(rows,index)=>{const spec=question.response.steps[index],from=dependenciesOf(question,spec);return onlyCopies(question,spec)&&from.length>0&&from.every(id=>rows.find(row=>row.stepId===id)?.correct)},
    valueOf:text=>calculationValue(text,question.q),
    charge:chargeSlip,
    chargeConcept:(row,note)=>withReason({points:row.maxPoints},row,"conceptual_error",{slips:[note],wrongRule:true}),
    finish:(other,rows)=>withWrongLines(question,rows,stepwiseLines(other),certain)
  });
  return totalled(stepResults,maxPoints);
}
// As etapas corrigidas, somadas, com o que se desconta à pergunta toda.
function totalled(stepResults,maxPoints){
  const stepPoints=stepResults.reduce((sum,row)=>sum+row.points,0);
  const globalReasons=[];
  if(stepResults.some(row=>row.reason==="intermediate_rounding"))globalReasons.push({reason:"intermediate_rounding"});
  for(const row of stepResults){
    if(row.reason==="copied_data_error")globalReasons.push({reason:row.reason,difficultyReduced:row.difficultyReduced});
    if(row.reason==="excess_elements")globalReasons.push({reason:row.reason,affectsPerformance:row.affectsPerformance});
  }
  // A incorreção formal desconta uma vez na resposta, mesmo que apareça em várias etapas.
  const notation=stepResults.filter(row=>row.reason==="formal_notation_error");
  if(notation.length)globalReasons.push({reason:"formal_notation_error",onlyZeroPointSteps:notation.every(row=>row.onlyZeroPointSteps)});
  const points=applyIaveGlobalPenalties(stepPoints,globalReasons),globalPenalty=stepPoints-points,correct=points===maxPoints;
  const pendingPoints=stepResults.filter(row=>row.status==="needs_review").reduce((sum,row)=>sum+row.maxPoints,0);
  const globalPenalties=globalReasons.map(item=>({reason:item.reason,iaveSituation:iaveSituationLabel(item.reason),points:iaveGlobalPenalty(item.reason,item),classificationConfidence:"high"})).filter(item=>item.points>0);
  const reason=pendingPoints?"not_verified":correct?null:points>0?"partial_credit":"incorrect";
  const errorDiagnosis=mathLearningErrorDiagnosis(stepResults,reason);
  return withMathExplainability({status:pendingPoints?"needs_review":correct?"correct":points>0?"partial":"incorrect",correct,points,maxPoints,stepResults,pendingPoints,reviewRequired:pendingPoints>0,globalPenalty,globalPenalties,reason,errorDiagnosis});
}

export function miniExamPointSummary(questions=[],answers=[]){
  const results=questions.map((question,index)=>({questionId:question.id,answer:answers[index],...gradeResponse(question,answers[index])}));
  const earnedPoints=results.reduce((sum,row)=>sum+row.points,0),maxPoints=results.reduce((sum,row)=>sum+row.maxPoints,0);
  const score20=maxPoints?Math.round((earnedPoints/maxPoints)*200)/10:0;
  const pendingPoints=results.reduce((sum,row)=>sum+(row.pendingPoints||0),0);
  return {results,earnedPoints,maxPoints,score20,pendingPoints,reviewRequired:pendingPoints>0,score20Upper:maxPoints?Math.round((earnedPoints+pendingPoints)/maxPoints*200)/10:0,correctCount:results.filter(row=>row.correct).length};
}

export function examScoreLabel(result){
  const lower=String(result.score20).replace(".",",");
  return result.reviewRequired?"Avaliação incompleta":`${lower}/20`;
}
