import {Fragment} from "react";
import {scienceTextParts} from "../lib/scienceNotation";

// Mostra «N_A» como N com índice A. Só para texto de conteúdo de FQ A; aceita números e
// valores vazios sem os alterar.
export default function ScienceText({text}){
  if(typeof text!=="string")return text??null;
  const parts=scienceTextParts(text);
  if(parts.length===1&&parts[0].sub===undefined)return text;
  return parts.map((part,index)=>part.sub===undefined
    ?<Fragment key={index}>{part.text}</Fragment>
    :<sub key={index} className="sciSub">{part.sub}</sub>);
}
