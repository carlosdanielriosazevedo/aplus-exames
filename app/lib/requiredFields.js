// Leva o aluno ao campo em falta. Sem animação: com o teclado a abrir, a área visível
// muda a meio de um scroll animado e o campo podia ficar fora do ecrã.
export function revealRequiredField(key,doc=globalThis.document){
  const block=doc?.querySelector?.(`[data-required-field="${key}"]`);
  const target=doc?.querySelector?.(`[data-required-focus="${key}"]`);
  target?.focus?.({preventScroll:true});
  (block||target)?.scrollIntoView?.({block:"start"});
  return !!(block||target);
}
