"use client";
import ScienceText from "./ScienceText";
import {PHYSICS_CHEMISTRY_A_SELF_ASSESSMENT_LEVELS,physicsChemistrySelfAssessmentResult} from "../lib/physicsChemistryRubric";
import {scienceAccessibleText} from "../lib/scienceNotation";

// Níveis dos critérios da prova 715 para estes itens, por palavras nossas. É só informação: a app não
// calcula esta pontuação a partir da autoavaliação.
const EXAM_LEVELS=[[10,"os três aspetos, bem articulados e em linguagem científica"],[8,"os três aspetos, com falhas na articulação ou na linguagem"],[6,"dois aspetos, sem falhas"],[4,"dois aspetos, com falhas"],[2,"só um aspeto"]];

// Explicação escrita de FQ A (decisões do product owner de 2026-12-14): a app não dá nota.
// O aluno compara a resposta com a grelha e, em cada critério, escolhe o que a resposta
// mostra. A escolha é dele: não dá pontos e não entra no Domínio, nas percentagens, no XP
// nem na nota dos exames. Sem `onChange`, mostra só a grelha (resposta em branco ou curta).
export default function PhysicsChemistryWrittenReview({item,responseText=null,assessment={},onChange=null,compact=false}){
  const interactive=typeof onChange==="function";
  const result=physicsChemistrySelfAssessmentResult(item,responseText,assessment);
  const criteria=result.criteria;
  const assessed=criteria.filter(criterion=>criterion.status!=="pending").length;
  const toImprove=criteria.filter(criterion=>criterion.status==="partial"||criterion.status==="not-observed");
  const choose=(criterionId,status)=>onChange?.({...assessment,[criterionId]:{status}});
  return <div className={"fqaWrittenReview"+(compact?" is-compact":"")}>
    <div className="notice"><b>{interactive?"Autoavaliação · sem nota":"Resposta escrita · sem nota"}</b><span>{interactive
      ?"A app não dá nota a explicações escritas. Compara a tua resposta com a grelha e, em cada critério, escolhe o que a tua resposta mostra. É para aprenderes: a tua escolha não entra no Domínio, nas percentagens, no XP nem na nota."
      :"A app não dá nota a explicações escritas. Vê o que uma resposta completa tem de dizer."}</span></div>
    {responseText!==null&&<p className="fqaWrittenAnswer"><b>A tua resposta:</b> {String(responseText||"").trim()||"Sem resposta"}</p>}
    <section className="fqaWrittenGuide" aria-label="O que uma resposta completa tem de dizer">
      <b>O que uma resposta completa tem de dizer</b>
      <ol>{criteria.map((criterion,index)=><li key={criterion.id}>
        <ScienceText text={criterion.label}/>
        {criterion.checks.length>0&&<ul>{criterion.checks.map(check=><li key={check}><ScienceText text={check}/></li>)}</ul>}
        {interactive&&<div className="fqaSelfLevels" role="group" aria-label={"O que a tua resposta mostra no critério "+(index+1)+": "+scienceAccessibleText(criterion.label)}>
          {PHYSICS_CHEMISTRY_A_SELF_ASSESSMENT_LEVELS.map(level=><button type="button" key={level.id} className={criterion.status===level.id?"is-"+level.id:undefined} aria-pressed={criterion.status===level.id} onClick={()=>choose(criterion.id,level.id)}>{level.label}</button>)}
        </div>}
      </li>)}</ol>
      <small>Uma formulação diferente pode estar certa, desde que diga o mesmo.</small>
      {criteria.length===3&&<details className="focusDisclosure fqaExamLevels"><summary>Quanto vale no exame</summary>
        <ul>{EXAM_LEVELS.map(([points,text])=><li key={points}><b>{points} pontos:</b> {text}.</li>)}</ul>
        <small>Um aspeto contradito noutra parte da resposta não conta. Na dúvida entre dois níveis, conta o mais alto.</small>
      </details>}
    </section>
    {interactive&&!result.rubricCompleted&&<p className="fqaSelfProgress">{assessed} de {criteria.length} critérios avaliados</p>}
    {interactive&&result.rubricCompleted&&<div className="fqaSelfNext" aria-live="polite">{toImprove.length
      ?<><b>Para a próxima resposta</b><ul>{toImprove.map(criterion=><li key={criterion.id}><ScienceText text={criterion.label}/></li>)}</ul></>
      :<><b>Segundo a tua autoavaliação, a resposta cumpre todos os critérios.</b><span>Confirma que cada ponto está escrito de forma explícita, e não só subentendido.</span></>}
    </div>}
  </div>;
}
