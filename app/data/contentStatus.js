// Estado do conteúdo publicado (Fase 2, ponto 5, do plano «app de topo»).
//
// - suspendedItemIds: perguntas com um erro conhecido. Saem do Diagnóstico, das Missões, do
//   Treino e dos exames gerados pelos motores até a correção chegar numa versão nova da app.
//   Aceita o id da pergunta ou o id do modelo (templateId) das variantes geradas.
// - minAppBuild: versão mínima da app nativa (número de build da loja) por plataforma. Abaixo
//   dela, a app pede para atualizar. 0 = sem mínimo. Só subir quando for indispensável, por
//   exemplo quando o servidor deixar de aceitar uma versão antiga.
//
// O servidor serve este ficheiro em /api/app/content-status (um deploy chega às apps em
// minutos, sem passar pelas lojas) e a app guarda-o no telemóvel para o usar sem rede. Cada app
// traz também a cópia do momento em que foi construída. Como usar: docs/operations/apps-nativas.md,
// «Perguntas suspensas e versão mínima».
export const CONTENT_STATUS={
  schemaVersion:1,
  updatedAt:"2026-12-15",
  suspendedItemIds:[],
  minAppBuild:{android:0,ios:0}
};
