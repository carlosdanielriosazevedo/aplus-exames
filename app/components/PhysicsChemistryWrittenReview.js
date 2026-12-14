"use client";
import ScienceText from "./ScienceText";
import {physicsChemistryWrittenGuide} from "../lib/physicsChemistryRubric";

// Explicação escrita de FQ A «sem nota» (decisão do product owner, 2026-12-14): a app não dá
// pontos nem marca critérios. Mostra a grelha para o aluno comparar com a sua resposta.
export default function PhysicsChemistryWrittenReview({item,responseText=null,compact=false}){
  const guide=physicsChemistryWrittenGuide(item);
  return <div className={"fqaWrittenReview"+(compact?" is-compact":"")}>
    <div className="notice"><b>Resposta escrita · sem nota</b><span>A app não dá nota a explicações escritas: a correção automática ainda não é fiável. Compara a tua resposta com o que uma resposta completa tem de dizer.</span></div>
    {responseText!==null&&<p className="fqaWrittenAnswer"><b>A tua resposta:</b> {String(responseText||"").trim()||"Sem resposta"}</p>}
    <section className="fqaWrittenGuide" aria-label="O que uma resposta completa tem de dizer">
      <b>O que uma resposta completa tem de dizer</b>
      <ol>{guide.map(criterion=><li key={criterion.id}><ScienceText text={criterion.label}/>{criterion.points.length>0&&<ul>{criterion.points.map(point=><li key={point}><ScienceText text={point}/></li>)}</ul>}</li>)}</ol>
      <small>Uma formulação diferente pode estar certa, desde que diga o mesmo.</small>
    </section>
  </div>;
}
