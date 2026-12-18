// Ligação opcional entre conquista e pesquisa.
// O campo "pesquisa" da conquista pode vir como nome do arquivo ("2025-meu-trabalho")
// ou como caminho inteiro, que é o que o Pages CMS grava ("src/content/pesquisas/2025-meu-trabalho.md").
export const idPesquisa = (ref?: string) => (ref ? ref.split("/").pop()!.replace(/\.md$/, "") : undefined);
