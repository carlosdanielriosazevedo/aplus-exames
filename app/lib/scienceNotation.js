// Índices escritos com «_» no conteúdo de FQ A: N_A, E_c, W_R, ΔE_pg, m_real, c_iV_i…
// Corrige-se na apresentação, não no conteúdo: editar centenas de perguntas mudaria as
// impressões digitais editoriais sem mudar a ciência (Fase 0 do plano «app de topo»).
//
// O índice é a sequência logo a seguir a «_», colada a uma letra:
// - minúsculas e algarismos (E_pg, v_som, g_0, P_radiação); uma maiúscula a seguir
//   começa um novo símbolo: c_iV_i → c(i)V(i);
// - ou maiúsculas que não começam uma palavra (N_A, F_R, R_T).
// Tudo o resto (traços de preenchimento «___», identificadores) fica como está.
export const SUBSCRIPT_PATTERN=/(?<=\p{L})_([\p{Ll}\d]+|\p{Lu}+(?!\p{Ll}))/gu;

// Partes de um texto: {text} para texto normal e {sub} para índices.
export function scienceTextParts(value){
  const text=String(value??"");
  const parts=[];
  let last=0;
  for(const match of text.matchAll(SUBSCRIPT_PATTERN)){
    if(match.index>last)parts.push({text:text.slice(last,match.index)});
    parts.push({sub:match[1]});
    last=match.index+match[0].length;
  }
  if(last<text.length||!parts.length)parts.push({text:text.slice(last)});
  return parts;
}

export function hasScienceSubscript(value){
  SUBSCRIPT_PATTERN.lastIndex=0;
  const found=SUBSCRIPT_PATTERN.test(String(value??""));
  SUBSCRIPT_PATTERN.lastIndex=0;
  return found;
}

// Para aria-label e outros atributos de texto: sem o traço de baixo («N A», «E c»).
export function scienceAccessibleText(value){
  return String(value??"").replace(SUBSCRIPT_PATTERN," $1");
}
