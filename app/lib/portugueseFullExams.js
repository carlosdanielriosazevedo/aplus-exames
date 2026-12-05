// Exames Completos de Português (prova 639): só ids e rótulos, sem os textos, para
// poder ser usado nos cartões de sessão em pausa e nos avisos sem carregar o conteúdo.
// O conteúdo de cada modelo está em app/data/portuguesePassagePrototype.js.
export const PORTUGUESE_FULL_EXAM_MODELS=Object.freeze([
  Object.freeze({
    id:"full-1",
    label:"Exame Completo · Modelo 1",
    pausedTitle:"Exame Completo de Português · Modelo 1",
    summary:"15 itens · 120 min + 30 min de tolerância · 200 pontos classificáveis"
  }),
  Object.freeze({
    id:"full-2",
    label:"Exame Completo · Modelo 2",
    pausedTitle:"Exame Completo de Português · Modelo 2",
    summary:"15 itens · 120 min + 30 min · poema, cena dramática e texto de opinião originais"
  })
]);

export function portugueseFullExamModel(id){
  return PORTUGUESE_FULL_EXAM_MODELS.find(model=>model.id===id)||null;
}

export function isPortugueseFullExamId(id){
  return !!portugueseFullExamModel(id);
}
