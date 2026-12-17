// Edições dos projetos recorrentes, juntando as três fontes:
//  - a lista "edicoes" dentro do próprio arquivo do projeto (ex.: turmas do Crash Course);
//  - eventos que apontam para o projeto (ex.: cada LEARN Talk é um evento com projeto: learn-talks),
//    agrupados por ano: os eventos de um mesmo ano formam uma edição, e cada um vira uma palestra dela;
//  - as edições da Gradiente (coleção própria, com PDF).
import { getCollection, type CollectionEntry } from "astro:content";
import { dia, mes } from "./util";

export type Situacao = "próxima" | "em curso" | "realizada";
export type Edicao = {
  nome: string;
  inicio: Date;
  fim?: Date;
  resumo?: string;
  pessoas?: string;
  local?: string;
  link?: string;
  material?: string;
  /** só nas edições feitas de eventos (ex.: LEARN Talks): os eventos daquele ano, em ordem de data */
  palestras?: Palestra[];
  situacao: Situacao;
};
export type Palestra = { nome: string; data: Date; resumo?: string; link?: string };

const DIA = 86_400_000;
export function situacao(inicio: Date, fim: Date | undefined, hoje = new Date()): Situacao {
  if (+hoje < +inicio) return "próxima";
  return +hoje < +(fim ?? inicio) + DIA ? "em curso" : "realizada";
}

/** id do projeto → edições, da mais recente para a mais antiga. */
export async function edicoesPorProjeto() {
  const [projetos, eventos, gradiente] = await Promise.all([getCollection("projetos"), getCollection("eventos"), getCollection("edicoes")]);
  const mapa = new Map<string, Edicao[]>(projetos.map((p) => [p.id, []]));
  const poe = (id: string, e: Omit<Edicao, "situacao">) => mapa.get(id)?.push({ ...e, situacao: situacao(e.inicio, e.fim) });

  for (const p of projetos) for (const e of p.data.edicoes) poe(p.id, e);
  // eventos de um projeto: um grupo por ano = uma edição
  const grupos = new Map<string, CollectionEntry<"eventos">[]>();
  for (const ev of eventos) {
    if (!ev.data.projeto) continue;
    const chave = `${ev.data.projeto.id}|${ev.data.data.getUTCFullYear()}`;
    grupos.set(chave, [...(grupos.get(chave) ?? []), ev]);
  }
  for (const [chave, evs] of grupos) {
    const [id, ano] = chave.split("|");
    const nomeProj = projetos.find((p) => p.id === id)?.data.nome ?? "";
    evs.sort((a, b) => +a.data.data - +b.data.data);
    const unico = <T,>(xs: (T | undefined)[]) => (new Set(xs).size === 1 ? xs[0] : undefined); // só se todos os eventos têm o mesmo valor
    poe(id, {
      nome: `Edição ${ano}`,
      inicio: evs[0].data.data,
      fim: evs.at(-1)!.data.data,
      local: unico(evs.map((e) => e.data.local)),
      link: unico(evs.map((e) => e.data.link)),
      palestras: evs.map((e) => ({
        // "LEARN Talks: Título" → "Título", já que a página é do próprio projeto
        nome: e.data.nome.replace(new RegExp(`^${nomeProj.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*[:·—-]\\s*`, "i"), ""),
        data: e.data.data,
        resumo: e.data.resumo,
        link: e.data.link,
      })),
    });
  }
  for (const g of gradiente) poe("gradiente", { nome: `Nº ${g.data.numero}`, inicio: g.data.data, resumo: g.data.chamada, link: `/gradiente/${g.data.numero}` });

  for (const lista of mapa.values()) lista.sort((a, b) => +b.inicio - +a.inicio);
  return mapa;
}

/** Etiqueta do card: num recorrente, diz o que está acontecendo agora em vez de "em andamento" eterno. */
export function etiqueta(p: CollectionEntry<"projetos">, eds: Edicao[]): { texto: string; viva: boolean } {
  if (p.data.tipo !== "recorrente") return { texto: p.data.estado, viva: p.data.estado === "em andamento" };
  if (p.data.estado === "concluído") return { texto: "encerrado", viva: false };
  if (eds.some((e) => e.situacao === "em curso")) return { texto: "edição em curso", viva: true };
  const prox = eds.filter((e) => e.situacao === "próxima").at(-1); // a mais próxima de hoje
  if (prox) return { texto: `próxima: ${dia(prox.inicio)} ${mes(prox.inicio)}`, viva: true };
  return { texto: "ativo", viva: true };
}

export const nEdicoes = (n: number) => (n === 1 ? "1 edição" : `${n} edições`);
const nPalestras = (n: number) => (n === 1 ? "1 palestra" : `${n} palestras`);
/** "2 edições" ou, se as edições são feitas de eventos, "1 edição · 4 palestras" */
export function contagem(eds: Edicao[]) {
  if (!eds.length) return "";
  const p = eds.reduce((s, e) => s + (e.palestras?.length ?? 0), 0);
  return p ? `${nEdicoes(eds.length)} · ${nPalestras(p)}` : nEdicoes(eds.length);
}
