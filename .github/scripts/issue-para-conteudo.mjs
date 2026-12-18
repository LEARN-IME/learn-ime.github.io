// Converte uma issue criada pelos formulários (.github/ISSUE_TEMPLATE) em um arquivo de conteúdo.
// Roda no GitHub Actions quando alguém aplica a etiqueta "aprovado". Sem dependências.
// O corpo da issue é texto de terceiros: aqui ele só é lido como dado e escrito como YAML entre aspas.
import { readFileSync, readdirSync, writeFileSync, mkdirSync, appendFileSync } from "node:fs";
import { extname } from "node:path";

const evento = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, "utf8"));
const issue = evento.issue;
const etiquetas = issue.labels.map((l) => l.name);
const num = issue.number;

// "### Rótulo\n\nvalor" → { "Rótulo": "valor" }
const campos = {};
for (const bloco of (issue.body || "").split(/^### /m).slice(1)) {
  const [rotulo, ...resto] = bloco.split("\n");
  const valor = resto.join("\n").trim();
  campos[rotulo.trim()] = valor === "_No response_" || valor === "None" ? "" : valor;
}
const c = (rotulo) => (campos[rotulo] || "").trim();

const slug = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
  .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || `issue-${num}`;
const yaml = (obj) => Object.entries(obj)
  .filter(([, v]) => v !== "" && v !== undefined && v !== null)
  .map(([k, v]) => `${k}: ${typeof v === "string" ? JSON.stringify(v) : v}`).join("\n");
const inteiro = (s, rotulo) => {
  const n = parseInt(s, 10);
  if (!Number.isInteger(n)) throw new Error(`O campo "${rotulo}" precisa ser um número (recebi "${s}").`);
  return n;
};

// Baixa a primeira imagem anexada num campo (arrastar e soltar no GitHub) para public/uploads/.
async function imagem(valor, pasta, nome) {
  const url = (valor.match(/\((https:\/\/[^)\s]+)\)/) || valor.match(/src="(https:\/\/[^"]+)"/) || [])[1];
  if (!url) return "";
  if (!/^https:\/\/(github\.com\/user-attachments|user-images\.githubusercontent\.com|private-user-images\.githubusercontent\.com)\//.test(url)) return "";
  try {
    const r = await fetch(url, { redirect: "follow" });
    if (!r.ok) throw new Error(String(r.status));
    const tipo = r.headers.get("content-type") || "";
    if (!tipo.startsWith("image/")) throw new Error(`não é imagem (${tipo})`);
    const ext = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp", "image/gif": ".gif" }[tipo] || extname(new URL(url).pathname) || ".jpg";
    mkdirSync(`public/uploads/${pasta}`, { recursive: true });
    const arquivo = `${pasta}/${nome}${ext}`;
    writeFileSync(`public/uploads/${arquivo}`, Buffer.from(await r.arrayBuffer()));
    return `/uploads/${arquivo}`;
  } catch (e) {
    console.warn(`Não consegui baixar a imagem (${e.message}); o campo fica vazio para preencher no painel.`);
    return "";
  }
}

// Lê o campo titulo do frontmatter. O Pages CMS grava títulos longos em várias linhas
// (titulo: >- e o texto nas linhas seguintes, com recuo), então não basta ler uma linha.
function tituloDoArquivo(texto) {
  const linhas = texto.split("\n");
  const i = linhas.findIndex((l) => /^titulo:/.test(l));
  if (i < 0) return "";
  const valor = linhas[i].replace(/^titulo:\s*/, "").trim();
  if (/^[>|][+-]?$/.test(valor)) {
    const bloco = [];
    for (let j = i + 1; j < linhas.length && /^\s+\S|^\s*$/.test(linhas[j]) && !/^---/.test(linhas[j]); j++) bloco.push(linhas[j].trim());
    return bloco.filter(Boolean).join(" ");
  }
  if (valor.startsWith('"')) { try { return JSON.parse(valor); } catch { return valor.slice(1, -1); } }
  if (valor.startsWith("'")) return valor.slice(1, -1).replace(/''/g, "'");
  return valor;
}

let caminho, conteudo, titulo;
if (etiquetas.includes("evento")) {
  const data = c("Data");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) throw new Error(`Data inválida: "${data}". Use AAAA-MM-DD.`);
  const fm = { nome: c("Nome do evento"), data, local: c("Local"), tipo: c("Tipo"), resumo: c("Resumo (uma linha)"), link: c("Link (inscrição, página do evento ou fotos)"),
    projeto: c("Faz parte de um projeto recorrente?") === "não" ? "" : c("Faz parte de um projeto recorrente?") };
  caminho = `src/content/eventos/${data}-${slug(fm.nome)}.md`;
  conteudo = `---\n${yaml(fm).replace(/^data: "(.*)"$/m, "data: $1")}\n---\n`;
  titulo = `Evento: ${fm.nome}`;
} else if (etiquetas.includes("conquista")) {
  const ano = inteiro(c("Ano"), "Ano");
  const base = `${ano}-${slug(c("Conquista"))}`;
  // pesquisa ligada: procura pelo título entre os arquivos de src/content/pesquisas
  let pesquisa = "";
  const tituloP = c("Pesquisa ligada (opcional)");
  if (tituloP) {
    const dir = "src/content/pesquisas";
    const achada = readdirSync(dir).filter((f) => f.endsWith(".md")).find((f) => {
      return slug(tituloDoArquivo(readFileSync(`${dir}/${f}`, "utf8"))) === slug(tituloP);
    });
    if (achada) pesquisa = achada.replace(/\.md$/, "");
    else console.warn(`Pesquisa "${tituloP}" não encontrada; o campo fica vazio para escolher no painel.`);
  }
  const fm = { titulo: c("Conquista"), quem: c("Quem"), ano, categoria: c("Categoria"), detalhe: c("Detalhe (uma linha)"), link: c("Link"), pesquisa, foto: await imagem(c("Foto"), "conquistas", base) };
  caminho = `src/content/conquistas/${base}.md`;
  conteudo = `---\n${yaml(fm)}\n---\n`;
  titulo = `Conquista: ${fm.titulo}`;
} else if (etiquetas.includes("pesquisa")) {
  const ano = inteiro(c("Ano"), "Ano");
  const base = `${ano}-${slug(c("Título do trabalho"))}`;
  const fm = {
    titulo: c("Título do trabalho"), autores: c("Autores"), tipo: c("Tipo"), orientacao: c("Orientação"), ano,
    link: c("Link (artigo, repositório, pôster)"), solido: c("Sólido do seu card") || "cubo",
    foto: await imagem(c("Sua foto"), "pesquisas", `${base}-foto`),
    imagem: await imagem(c("Imagem do trabalho"), "pesquisas", `${base}-imagem`),
  };
  caminho = `src/content/pesquisas/${base}.md`;
  conteudo = `---\n${yaml(fm)}\n---\n${c("Resumo") ? c("Resumo") + "\n" : ""}`;
  titulo = `Pesquisa: ${fm.titulo}`;
} else if (etiquetas.includes("membro")) {
  // pessoas.yml é uma lista única: acrescenta um item no fim, com id que ainda não exista.
  caminho = "src/content/pessoas.yml";
  const atual = readFileSync(caminho, "utf8");
  const ids = new Set([...atual.matchAll(/^\s*-?\s*id:\s*["']?([^"'\s#]+)/gm)].map((m) => m[1]));
  let id = slug(c("Nome"));
  if (ids.has(id)) id = `${id}-${num}`;
  const entrada = c("Ano em que entrou (opcional)").match(/\d{4}/)?.[0];
  const fm = { id, nome: c("Nome"), papel: c("Curso ou área (opcional)"), ...(entrada ? { entrada: Number(entrada) } : {}), foto: await imagem(c("Foto"), "pessoas", id) };
  const item = yaml(fm).split("\n").map((l, i) => (i ? "  " : "- ") + l).join("\n");
  // o arquivo começa como "[]" (lista vazia em uma linha): troca por lista em blocos
  const base = atual.replace(/^\[\]\s*$/m, "").replace(/\s*$/, "\n");
  conteudo = `${base}${item}\n`;
  titulo = `Integrante: ${fm.nome}`;
} else {
  throw new Error("Esta issue não tem as etiquetas evento, conquista, pesquisa ou membro.");
}

writeFileSync(caminho, conteudo);
console.log(`Criado ${caminho}:\n${conteudo}`);
appendFileSync(process.env.GITHUB_OUTPUT, `arquivo=${caminho}\ntitulo=${titulo.replace(/[\r\n]/g, " ").slice(0, 120)}\n`);
