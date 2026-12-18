// Esquema do conteúdo do site. Cada coleção é uma pasta em src/content/ (um arquivo por item)
// ou um arquivo .yml (listas curtas). O build falha com uma mensagem clara se um campo estiver errado.
import { defineCollection, reference } from "astro:content";
import { glob, file } from "astro/loaders";
import { z } from "astro/zod";

const solido = z.enum(["cubo", "octaedro", "tetraedro", "tesseract", "prisma", "estrela"]);
const md = (pasta: string) => glob({ pattern: "**/*.md", base: `./src/content/${pasta}` });

const eventos = defineCollection({
  loader: md("eventos"),
  schema: z.object({
    nome: z.string(),
    data: z.coerce.date(),
    local: z.string(),
    tipo: z.enum(["organizado", "participação"]),
    resumo: z.string(),
    link: z.string().optional(),
    // projeto recorrente de que o evento é uma edição (ex.: uma LEARN Talk): aparece também na página do projeto
    projeto: reference("projetos").optional(),
  }),
});

const conquistas = defineCollection({
  loader: md("conquistas"),
  schema: z.object({
    titulo: z.string(),
    quem: z.string(),
    ano: z.number().int(),
    categoria: z.enum(["Competição", "Publicação", "Congresso", "Bolsa", "Prêmio", "Carreira"]),
    detalhe: z.string().optional(),
    foto: z.string().optional(),
    link: z.string().optional(),
    destaque: z.boolean().default(false),
    // pesquisa ligada (opcional): o nome do arquivo em src/content/pesquisas. O Pages CMS grava o caminho
    // inteiro (src/content/pesquisas/2025-x.md); src/lib/pesquisas.ts aceita as duas formas.
    pesquisa: z.string().optional(),
  }),
});

const pesquisas = defineCollection({
  loader: md("pesquisas"),
  schema: z.object({
    titulo: z.string(),
    autores: z.string(),
    tipo: z.enum(["Iniciação científica", "TCC", "Mestrado", "Doutorado", "Artigo", "Outro"]),
    orientacao: z.string().optional(),
    ano: z.number().int(),
    link: z.string().optional(),
    foto: z.string().optional(),    // foto redonda de quem pesquisa
    imagem: z.string().optional(),  // imagem escolhida para representar o trabalho
    solido: solido.default("cubo"), // sólido escolhido pelo pesquisador
  }),
});

// Edição de um projeto recorrente (ex.: uma turma do Crash Course). A situação (próxima, em curso,
// realizada) sai das datas, ninguém precisa trocar à mão.
const edicao = z.object({
  nome: z.string(),                         // ex.: "2025 · 1º semestre"
  inicio: z.coerce.date(),
  fim: z.coerce.date().optional(),          // vazio = um dia só
  resumo: z.string().optional(),
  pessoas: z.string().optional(),
  local: z.string().optional(),
  link: z.string().optional(),              // inscrição ou página da edição
  material: z.string().optional(),          // slides, gravações, repositório
});

const projetos = defineCollection({
  loader: md("projetos"),
  schema: z.object({
    nome: z.string(),
    ano: z.number().int().optional(),
    // recorrente = acontece em edições (Crash Course, LEARN Talks, Gradiente); pontual = uma vez só
    tipo: z.enum(["pontual", "recorrente"]).default("pontual"),
    // num recorrente: "em andamento" = a série continua; "concluído" = a série acabou
    estado: z.enum(["em andamento", "concluído"]),
    area: z.string(),
    resumo: z.string().optional(),
    solido: solido.default("cubo"),
    pessoas: z.string().optional(),
    codigo: z.string().optional(),
    relatorio: z.string().optional(),
    pagina: z.string().optional(), // se o projeto tem página própria no site (ex.: /gradiente)
    ordem: z.number().default(0),
    edicoes: z.array(edicao).default([]),
  }),
});

const materia = z.object({ titulo: z.string(), resumo: z.string(), pagina: z.number().int().positive() });
const edicoes = defineCollection({
  loader: md("edicoes"),
  schema: z.object({
    numero: z.number().int().positive(),
    titulo: z.string(),       // palavra vertical da capa
    chamada: z.string(),
    data: z.coerce.date(),
    capa: z.enum(["noite", "papel", "azul"]),
    pdf: z.string(),
    // arte real da capa (opcional): quando vazia, o site desenha a capa animada a partir dos campos acima
    capa_imagem: z.string().optional(),
    secoes: z.object({ panorama: materia, horizonte: materia, fronteira: materia, perspectiva: materia }),
  }),
});

const encontros = defineCollection({
  loader: md("encontros"),
  schema: z.object({
    data: z.coerce.date(),
    tema: z.string(),
    quem: z.string(),
    local: z.string(),
    material: z.string().optional(),
  }),
});

const pessoas = defineCollection({
  loader: file("./src/content/pessoas.yml"),
  schema: z.object({
    nome: z.string(),
    papel: z.string().optional(),
    foto: z.string().optional(),
    entrada: z.coerce.number().int().optional(), // ano em que entrou no grupo (opcional)
    // preenchido = ex-membro: aparece em "Ex-membros", não em "Integrantes"
    saida: z.coerce.number().int().optional(),
    agora: z.string().optional(), // onde a pessoa está hoje (opcional, só para ex-membros)
  }),
});

const historia = defineCollection({
  loader: file("./src/content/historia.yml"),
  schema: z.object({ ano: z.string(), titulo: z.string(), texto: z.string() }),
});

export const collections = { eventos, conquistas, pesquisas, projetos, edicoes, encontros, pessoas, historia };
