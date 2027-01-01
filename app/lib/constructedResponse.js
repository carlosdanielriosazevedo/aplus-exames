import {canonicalPolynomial,equivalentPolynomial,equivalentPolynomialEquation,polynomialFactorCount} from "./polynomial.js";
export {CONSTRUCTED_RESPONSE_BANK} from "./constructedResponseBank.js";
export {COMPLETION_RESPONSE_BANK} from "./completionResponseBank.js";
import {scoreIaveStep,iaveSituationLabel,dependentStepCap,applyIaveGlobalPenalties,iaveGlobalPenalty} from "./iaveScoring.js";
import {buildScoreExplainability} from "./scoreExplainability.js";
import {cleanMathPunctuation,isPlainNumber,sidesOf,splitStatements} from "./mathWriting.js";
import {developmentOutcome} from "./stepDevelopment.js";
import {answerValue,dependenciesOf,expectedValue,hasChain,miscopiedData,ownSpec,rebuiltStep,sameAnswerValue} from "./stepChains.js";
import {globalPenaltyText,slipFeedback} from "./stepOutcome.js";
export {stepOutcome} from "./stepOutcome.js";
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

function normalizedInput(value){return String(value??"").trim().replace(/−/g,"-").replace(/\s+/g,"").replace(",", ".")}
function normalizedExpression(value){return normalizedInput(value).toLowerCase().replace(/′/g,"'").replace(/²/g,"^2").replace(/³/g,"^3").replace(/[×·]/g,"*").replace(/:/g,"/")}
// A mesma expressão com outra notação não é outra resposta: «3·x», «3*x» e «3x»; «1,07⁵» e
// «1,07^5». Compara só a escrita: o que é apenas equivalente não passa por aqui.
function writtenForm(value){
  const powers=String(value??"").replace(/\s[vV]\s/g," ou ").replace(/⁻?[⁰¹²³⁴⁵⁶⁷⁸⁹]+/gu,power=>"^"+[...power].map(digit=>digit==="⁻"?"-":"⁰¹²³⁴⁵⁶⁷⁸⁹".indexOf(digit)).join(""));
  return trigonometricForm(normalizedExpression(powers)
    // «∨» e «ou», «sen» e «sin», «tg» e «tan», «∫₀²» e «∫_0^2», «pi» e «π»
    .replace(/∨/g,"ou").replace(/∧/g,"e").replace(/sen(?!ã)/g,"sin").replace(/tg/g,"tan").replace(/pi/g,"π").replace(/sqrt|raiz/g,"√")
    .replace(/[₀₁₂₃₄₅₆₇₈₉]+/gu,run=>"_"+[...run].map(digit=>"₀₁₂₃₄₅₆₇₈₉".indexOf(digit)).join("")))
    .replace(/([\p{L}\d)])\*(?=[\p{L}(√])/gu,"$1")
    // «y−(−1)» e «y+1»; «2×3+(−1)×4» e «2×3−1×4»
    .replace(/-\(-([^()+-]+)\)(?!\^)/g,"+$1").replace(/\+\(-([^()+-]+)\)(?!\^)/g,"-$1");
}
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
    if(pattern.test(value))return value.replace(pattern,"");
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
  const units=named.length?named:UNITS.filter(uses(String(question?.q||""),"\\d\\s*|\\bem\\s+")).filter(([unit])=>(unit==="€")===money);
  return units.length?{...spec,optionalUnits:[...(Array.isArray(spec.optionalUnits)?spec.optionalUnits:[]),...units.flat()]}:spec;
}
// A etapa com o que a correção precisa de saber da pergunta: unidades, dados do enunciado e as
// expressões pedidas antes (repeti-las não é fazer esta etapa).
function inQuestion(question,spec){
  const steps=question?.response?.steps||[],position=steps.findIndex(other=>other.id===spec.id);
  return {...withQuestionUnits(question,spec),question,position,earlierSteps:steps.slice(0,Math.max(0,position)).filter(other=>other.type==="expression")};
}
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
const greatestCommonDivisor=(a,b)=>{a=Math.abs(a);b=Math.abs(b);while(b)[a,b]=[b,a%b];return a;};
// «F(x)=e^x+x²+C, C∈ℝ»: a indicação do domínio da constante não muda a expressão.
function withoutConstantDomain(input){
  return input.replace(/(?:[,.;]|,?com)?\(?[ck]∈(?:ℝ|ir|r)\)?$/u,"");
}

// Resolução escrita na etapa, avaliada pelos critérios gerais do IAVE (stepDevelopment.js).
// `others`: nomes das grandezas das outras etapas («1,42²=1,9881» não responde a «1,41²»).
function developmentOf(spec,value,others=[]){
  const expectedPrefix=String(spec.expected).includes("=")?String(spec.expected).split("=")[0]:null;
  return developmentOutcome(spec,value,{accepts:statement=>gradeWholeStep(spec,statement).correct,isName:name=>prefixAccepted(spec,name,expectedPrefix),others,clean:statement=>stripOptionalUnit(spec,statement),start:spec.startsFrom||null,repeats:text=>(spec.earlierSteps||[]).some(other=>gradeWholeStep(other,text).correct)});
}
function otherQuantities(question,spec){
  return (question?.response?.steps||[]).filter(other=>other!==spec&&["numeric","fraction","expression"].includes(other.type)).flatMap(other=>{
    const [first,...rest]=String(other.expected??"").split("="),expression=other.type==="expression";
    const value=expression?rest.at(-1):other.type==="fraction"?`${other.numerator}/${other.denominator}`:String(other.value);
    const named=rest.length&&(!expression||/^[\p{L}|‖][\p{L}\d₀-₉ₙ′'|‖_]*(?:\([^()]*\))?$/u.test(first.trim()));
    return [...(named?[first]:[]),...(expression?[]:other.prefixes||[])].map(name=>({name,value,formula:expression}));
  });
}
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
    const reason="conceptual_error",points=scoreIaveStep({maxPoints:spec.points,basePoints:spec.points,reason});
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
// «AB=4,47» quando o valor exato é √20 (situação 13).
function approximates(spec,value){
  const [,decimals]=String(sidesOf(splitStatements(value).at(-1)||"").at(-1)).trim().match(/^[−-]?\d+[.,](\d+)$/)||[];
  const typed=decimals&&parseNumeric(sidesOf(splitStatements(value).at(-1)).at(-1));
  return !!decimals&&typed!==null&&Math.abs(typed-Number(spec.value))<=0.5*10**-decimals.length+1e-12;
}
// Situação 6: um dado do enunciado mal copiado. A etapa conta por inteiro com esse dado e o ponto sai
// da soma das pontuações (gradeResponse).
function gradeStep(spec,value,others=[]){
  const result=gradeAsExpected(spec,value,others);
  if(result.correct||result.status==="partial"||!spec.question||["instruction_violation","missing_required_work"].includes(result.reason))return result;
  const copied=miscopiedData(spec.question,spec,value,nameIsOptional(spec));
  const adapted=copied&&gradeAsExpected({...inQuestion(spec.question,copied.spec),startsFrom:spec.startsFrom},value,others);
  if(!adapted||!(adapted.correct||adapted.reason==="occasional_calculation_error"))return result;
  const reason="copied_data_error";
  return {...adapted,expected:spec.expected,status:"partial",correct:false,reason,iaveSituation:iaveSituationLabel(reason),classificationConfidence:"high",difficultyReduced:copied.difficultyReduced,swapped:{typed:copied.typed,meant:copied.meant}};
}
// Primeiro a regra da etapa sobre a resposta inteira; depois, a resolução escrita à volta dela.
function gradeAsExpected(spec,value,others=[]){
  let direct=gradeWholeStep(spec,value);
  const settled=row=>row.status==="partial"||["instruction_violation","missing_required_work"].includes(row.reason);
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

function gradeWholeStep(spec,value){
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
    correct=parsed!==null&&Math.abs(parsed-Number(spec.value))<=tolerance+Number.EPSILON;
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
      if(decimal?.exact){
        reason="wrong_final_form";
        return {stepId:spec.id,label:spec.label,status:"partial",correct:false,points:scoreIaveStep({maxPoints:spec.points,basePoints:spec.points,reason}),maxPoints:spec.points,expected:spec.expected,answer:value??"",reason,iaveSituation:iaveSituationLabel(reason),classificationConfidence:"high"};
      }
      if(decimal?.looksRounded){
        reason="approximate_instead_of_exact";
        return {stepId:spec.id,label:spec.label,status:"partial",correct:false,points:scoreIaveStep({maxPoints:spec.points,basePoints:spec.points,reason}),maxPoints:spec.points,expected:spec.expected,answer:value??"",reason,iaveSituation:iaveSituationLabel(reason),classificationConfidence:"high"};
      }
      reason="invalid_fraction_format";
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
}

function stepwiseLines(answer){
  if(typeof answer==="string")return answer.split(/\r?\n/).map(row=>row.trim()).filter(Boolean);
  if(hasText(answer?.working))return answer.working.split(/\r?\n/).map(row=>row.trim()).filter(Boolean);
  return [];
}
function presentsOnlyFinalResult(question,answer){
  if(answer&&typeof answer==="object"&&Object.values(answer.steps||{}).some(hasText))return false;
  const lines=stepwiseLines(answer);
  if(lines.length!==1||question?.response?.type!=="stepwise"||question.response.steps.length<2)return false;
  const line=lines[0];
  const equalityCount=(line.match(/=/g)||[]).length;
  if(/[→⇒]/u.test(line))return false;
  if(equalityCount>1&&!line.includes(";"))return false;
  const finalSpec=question.response.steps.at(-1);
  if(gradeStep(finalSpec,line).correct)return true;
  return gradeStepFromWorking(finalSpec,[line],line,new Set()).correct;
}

function constantValue(source){
  const canonical=canonicalPolynomial(normalizedExpression(source));
  if(!canonical||canonical.includes(","))return null;
  const [n,d]=canonical.split("/").map(Number);
  const value=n/d;return Number.isFinite(value)?value:null;
}

function gradeStepFromWorking(spec,lines,fullAnswer,usedUnlabelled=new Set(),others=[]){
  const candidates=lines.map((value,index)=>({value,index,labelled:value.includes("=")})).filter(row=>row.labelled||!usedUnlabelled.has(row.index));
  const explicit=[];
  const expectedPrefix=String(spec.expected).includes("=")?String(spec.expected).split("=")[0]:null;
  for(const [index,line] of lines.entries()){
    const parts=line.split("=").map(x=>x.trim());
    const matches=parts.length>1&&[expectedPrefix,...(spec.prefixes||[])].filter(Boolean).some(prefix=>normalizedExpression(parts[0])===normalizedExpression(prefix));
    if(matches){
      candidates.push(...parts.slice(1).map(value=>({value,index,labelled:true})));
      if(["numeric","fraction"].includes(spec.type)){
        const values=parts.slice(1).map(constantValue);
        if(values.every(value=>value!==null)){
          const target=spec.type==="numeric"?spec.value:spec.numerator/spec.denominator;
          const tolerance=Math.max(0,Number(spec.tolerance)||0)+Number.EPSILON;
          explicit.push({line,index,parts,values,target,tolerance,correct:values.every(value=>Math.abs(value-target)<=tolerance)});
        }
      }
    }
  }
  const base=gradeStep(spec,"");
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
      if(["slip","notation","concept"].includes(development?.verdict))return withDevelopment(spec,{...base,answer:row.line},development);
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
  const namesQuantity=text=>{const sides=sidesOf(splitStatements(text).at(-1)||"");return sides.length>1&&prefixAccepted(spec,sides[0],expectedPrefix||sides[0]+"?")};
  let partial=null;
  for(const candidate of candidates){
    const result={...gradeStep(spec,candidate.value,others),matchedUnlabelledIndex:candidate.labelled?null:candidate.index};
    if(result.correct)return result;
    if(result.status==="partial"&&!partial&&(!(result.unfinished||result.wrongRule||result.carriedSlip)||namesQuantity(candidate.value)))partial=result;
  }
  if(partial)return partial;
  // «f′(x)=3x²+2»: não é a resposta, mas é o que o aluno usa a seguir.
  const attempt=lines.findLast(line=>line.includes("=")&&expectedPrefix&&prefixAccepted(spec,line.split("=")[0],expectedPrefix))
    // Uma linha por etapa, como a app pede: sem nome, a da mesma posição.
    ||(spec.type==="expression"&&lines.length===spec.question?.response?.steps?.length?lines[spec.position]:null);
  if(attempt)base.attempt=attempt;
  const recognizable=lines.some(line=>canonicalPolynomial(normalizedExpression(line))!==null||/[=→∫√]/.test(line)||/[a-zÀ-ÿ]{3,}/i.test(line));
  return fullAnswer.trim()?{...base,status:"needs_review",reason:recognizable?"not_verified":"no_recognizable_work",answer:""}:base;
}

function mathLearningErrorDiagnosis(stepResults=[],overallReason=null){
  const reasons=stepResults.map(row=>row.reason).filter(Boolean);
  const correctSteps=stepResults.filter(row=>row.correct||row.status==="correct");
  const problemSteps=stepResults.filter(row=>row.reason&&row.reason!=="upstream_error_effect");
  const firstByPriority=[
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

export function stepFeedback(row){
  const slip=slipFeedback(row);
  if(slip)return slip;
  if(row.reason==="final_result_only")return "Nos itens de construção por etapas, o resultado final isolado não é pontuado: apresenta os cálculos e justificações necessários.";
  if(row.reason==="instruction_violation")return "Foi usado um processo que o enunciado excluía explicitamente. Esta etapa e apenas as etapas declaradas como dependentes recebem zero, de acordo com os critérios IAVE.";
  if(row.reason==="missing_required_work")return "Faltam os cálculos ou a justificação que o critério exige nesta etapa; por isso, esta etapa recebe zero pontos.";
  if(row.reason==="implicit_non_calculation_step")return row.implicitTraversal?"A etapa não foi escrita isoladamente, mas a resolução posterior prova inequivocamente que foi percorrida; foi atribuída a cotação prevista.":"A etapa não foi apresentada e a resolução não prova inequivocamente que foi percorrida; esta etapa e as dependentes declaradas recebem zero.";
  if(row.reason==="dependent_zero_due_to_iave")return "Esta etapa depende de uma etapa anterior que, pelos critérios IAVE, obriga a cotação zero nas etapas dependentes.";
  if(row.reason==="copied_data_error")return row.difficultyReduced?"Foi identificado um erro de cópia de dados que altera a dificuldade. O corretor mantém essa origem explícita para aplicar corretamente os limites nas etapas dependentes.":"Foi identificado um erro de cópia de dados sem redução de dificuldade. Aplicámos a desvalorização global prevista nos critérios IAVE.";
  if(row.reason==="copied_number_or_sign_error")return "A cadeia mostra o valor correto e uma troca isolada de algarismo ou sinal na sua transcrição. Aplicámos apenas a desvalorização prevista para esta situação.";
  if(row.reason==="occasional_calculation_error")return "O processo identificado está correto, mas há uma falha ocasional no cálculo final desta etapa. Aplicámos a desvalorização prevista nos critérios IAVE.";
  if(row.reason==="conceptual_error")return "O item identifica esta resposta como um erro conceptual específico. A etapa ficou limitada à parte inteira de metade da cotação, de acordo com os critérios IAVE.";
  if(row.reason==="incomplete_step")return row.missingOnlyFinalPassage?"A etapa está correta até à última passagem necessária. Foi aplicada apenas a desvalorização prevista para essa omissão final.":"A etapa está incompleta segundo o critério específico do item. Foi aplicado o limite de cotação previsto nos critérios IAVE.";
  if(row.reason==="intermediate_rounding")return "Foi identificado um cálculo intermédio com número de casas decimais diferente do solicitado ou um arredondamento intermédio incorreto. A regra geral IAVE retira um ponto à soma das pontuações da resposta.";
  if(row.reason==="upstream_error_effect")return row.difficultyReduced?"Esta etapa segue corretamente o erro anterior, mas esse erro tornou a etapa mais fácil. Aplicámos o limite de metade da cotação previsto na Nota 2 dos critérios IAVE.":"Esta etapa segue corretamente o erro anterior sem redução de dificuldade e foi classificada pelo critério específico adaptado.";
  if(row.reason==="wrong_final_form")return "O valor é matematicamente equivalente, mas não está apresentado na forma final pedida. Aplicámos a desvalorização prevista nos critérios IAVE.";
  if(row.reason==="approximate_instead_of_exact")return "Foi apresentado um valor aproximado quando era exigido um valor exato. Aplicámos a desvalorização prevista nos critérios IAVE.";
  if(row.reason==="approximate_used_instead_of_exact")return "Uma aproximação anterior foi usada num cálculo seguinte em vez do valor exato. Aplicámos o limite de cotação previsto nos critérios IAVE.";
  if(row.reason==="wrong_final_rounding")return "A cadeia mostra o valor não arredondado correto, mas o arredondamento final indicado está incorreto. Aplicámos a desvalorização prevista nos critérios IAVE.";
  if(row.reason==="excess_elements")return row.affectsPerformance?"Foram identificados elementos em excesso que afetam o desempenho pedido. Aplicámos a desvalorização global prevista nos critérios IAVE.":"Foram identificados elementos em excesso, mas sem efeito no desempenho pedido; não houve desvalorização automática.";
  if(row.reason==="formal_notation_error")return row.onlyZeroPointSteps?"Foi identificada uma incorreção de simbologia apenas em etapas sem pontuação; não houve desvalorização global.":"Foi identificada uma incorreção de simbologia formal numa etapa pontuada. Aplicámos a desvalorização global prevista nos critérios IAVE.";
  if(row.reason==="calculation_error")return "O cálculo identificado não dá o valor esperado. Como não é seguro concluir automaticamente que se trata apenas de uma falha ocasional, esta classificação não é inferida sem evidência suficiente.";
  if(row.reason==="conflicting_results")return "Encontrámos resultados incompatíveis para a mesma grandeza. Não atribuímos estes pontos automaticamente.";
  if(row.reason==="not_factored")return `«${row.answer}» é equivalente, mas ainda não está fatorizado: escreve-o como um produto de fatores.`;
  if(row.reason==="no_recognizable_work")return "Não identificámos cálculos ou uma explicação que permitam avaliar esta etapa.";
  if(row.status==="needs_review")return "Não conseguimos confirmar esta etapa. Pode estar incompleta ou escrita de uma forma que o corretor ainda não reconhece.";
  return `Identificado na tua resolução: ${row.answer||"Não identificado"}`;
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
function followOwnErrors(question,answer,results,{lines,fullAnswer,usedUnlabelled}){
  if(!hasChain(question))return results;
  const steps=[...question.response.steps],answers={};
  return results.map((result,index)=>{
    const spec=steps[index],nameOptional=nameIsOptional(spec),direct=answer?.steps?.[spec.id];
    const open=!result.correct&&result.status!=="partial"&&!["instruction_violation","missing_required_work","implicit_non_calculation_step","dependent_zero_due_to_iave"].includes(result.reason);
    const rebuilt=rebuiltStep(question,spec,answers),startsFrom=openEquation(question,spec,answers);
    let row=result;
    if(open&&(rebuilt||startsFrom)){
      const wanted=rebuilt?.spec||spec,adapted={...inQuestion({...question,response:{...question.response,steps}},wanted),question:rebuilt?null:question,startsFrom};
      const others=otherQuantities({response:{steps:steps.map((step,position)=>position===index?wanted:step)}},wanted);
      const found=hasText(direct)?gradeStep(adapted,direct,others):lines.length?gradeStepFromWorking(adapted,lines,fullAnswer,usedUnlabelled,others):null;
      if(found&&(found.correct||found.status==="partial")){
        const points=rebuilt?Math.min(found.points,dependentStepCap(spec.points,{upstreamDifficultyReduced:rebuilt.difficultyReduced})):found.points;
        const full=points===spec.points;
        row={...found,expected:spec.expected,points,status:full?"correct":points?"partial":"incorrect",correct:full,classificationConfidence:"high",
          ...(rebuilt?{reason:found.correct?"upstream_error_effect":found.reason,iaveRule:"Nota 2",sourceStepId:rebuilt.from,difficultyReduced:rebuilt.difficultyReduced,followedOwnError:true}:{})};
        if(Number.isInteger(found.matchedUnlabelledIndex))usedUnlabelled.add(found.matchedUnlabelledIndex);
      }
    }
    // O valor que o aluno leva para as etapas seguintes. Se deixou esta em branco, é o que lhe daria.
    const expected=expectedValue(spec,nameOptional),written=result.correct?expected:answerValue(spec,hasText(direct)?direct:row.answer||row.attempt,nameOptional);
    const value=written??(rebuilt?expectedValue(rebuilt.spec,nameOptional):expected),changed=!sameAnswerValue(value,expected);
    answers[spec.id]={value,expected,changed,easier:!!(rebuilt?.difficultyReduced||result.difficultyReduced)};
    if(changed)steps[index]=ownSpec(spec,value,nameOptional)||rebuilt?.spec||spec;
    return row;
  });
}
// A equação de onde a etapa parte, como o aluno a escreveu.
function openEquation(question,spec,answers){
  return dependenciesOf(question,spec).map(id=>answers[id]?.value).find(value=>typeof value==="string"&&value.includes("="))||null;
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
    if(presentsOnlyFinalResult(question,answer))return {status:"incorrect",correct:false,points:0,maxPoints,stepResults:[],pendingPoints:0,reviewRequired:false,reason:"final_result_only",iaveSituation:iaveSituationLabel("final_result_only"),classificationConfidence:"high",errorDiagnosis:mathLearningErrorDiagnosis([],"final_result_only")};
    const lines=stepwiseLines(answer);
    const fullAnswer=typeof answer==="string"?answer:answer?.working||"";
    const usedUnlabelled=new Set();
    const rawStepResults=question.response.steps.map(spec=>{
      if(hasText(answer?.steps?.[spec.id])){
        const result=gradeStep(inQuestion(question,spec),answer.steps[spec.id],otherQuantities(question,spec));
        return !result.correct&&result.status!=="partial"&&spec.type==="text"?{...result,status:"needs_review",reason:"not_verified"}:result;
      }
      const result=gradeStepFromWorking(inQuestion(question,spec),lines,fullAnswer,usedUnlabelled,otherQuantities(question,spec));
      if((result.correct||result.status==="partial")&&Number.isInteger(result.matchedUnlabelledIndex))usedUnlabelled.add(result.matchedUnlabelledIndex);
      return result;
    });
    const implicitAdjustedResults=rawStepResults.map((result,index)=>{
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
    const stepResults=followOwnErrors(question,answer,declaredEffects,{lines,fullAnswer,usedUnlabelled});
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
