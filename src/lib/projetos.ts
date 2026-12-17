// Edições dos projetos recorrentes, juntando as três fontes:
//  - a lista "edicoes" dentro do próprio arquivo do projeto (ex.: turmas do Crash Course);
//  - eventos que apontam para o projeto (ex.: cada LEARN Talk é um evento com projeto: learn-talks);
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
  situacao: Situacao;
};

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
  for (const ev of eventos) {
    if (ev.data.projeto) poe(ev.data.projeto.id, { nome: ev.data.nome, inicio: ev.data.data, resumo: ev.data.resumo, local: ev.data.local, link: ev.data.link });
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
