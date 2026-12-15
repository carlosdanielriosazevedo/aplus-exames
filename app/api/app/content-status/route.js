import {NextResponse} from "next/server";
import {CONTENT_STATUS} from "../../../data/contentStatus";
import {normalizeContentStatus} from "../../../lib/contentSuspensions";

// Perguntas suspensas e versão mínima da app (Fase 2, ponto 5). Público e sem dados de
// ninguém: a mesma resposta para todos. Construído no deploy e servido pela cache da Vercel;
// um deploy novo chega às apps em minutos.
export const dynamic="force-static";

export function GET(){
  return NextResponse.json(normalizeContentStatus(CONTENT_STATUS),{
    headers:{"Cache-Control":"public, max-age=300, s-maxage=300, stale-while-revalidate=600"}
  });
}
