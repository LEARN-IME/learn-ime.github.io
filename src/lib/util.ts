// Utilidades comuns às páginas.
const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

/** Caminho interno com a base do site (funciona em usuario.github.io/repo e em domínio próprio). Links externos passam direto. */
export const u = (p = "/") => (/^(https?:|mailto:|#)/.test(p) ? p : BASE + "/" + p.replace(/^\//, ""));

export const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
export const dia = (d: Date) => String(d.getUTCDate()).padStart(2, "0");
export const mes = (d: Date) => MESES[d.getUTCMonth()];
export const ddmm = (d: Date) => `${dia(d)}/${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
export const n2 = (n: number) => String(n).padStart(2, "0");

/** As 4 seções fixas de toda edição da Gradiente. */
export const SECOES = [
  { id: "panorama", nome: "Panorama", cor: "var(--vermelho)", solido: "cubo", partes: ["Pano", "rama"] },
  { id: "horizonte", nome: "Horizonte", cor: "var(--verde)", solido: "octaedro", partes: ["Hori", "zonte"] },
  { id: "fronteira", nome: "Fronteira", cor: "var(--violeta)", solido: "tesseract", partes: ["Fron", "teira"] },
  { id: "perspectiva", nome: "Perspectiva", cor: "var(--lima)", solido: "estrela", partes: ["Pers", "pectiva"] },
] as const;

/** Cores da marca LEARN para os sólidos, em rodízio. */
export const CORES_LEARN = ["var(--l-bebe)", "var(--l-branco)", "var(--l-aco)", "var(--l-cinza)"];

/** Pequena rede determinística (placeholder de foto/imagem), no espírito da logo. */
export function rede(semente: number, n = 9) {
  let s = (semente * 7919) % 233280 || 1;
  const r = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  const nos = Array.from({ length: n }, () => [12 + r() * 76, 12 + r() * 76] as [number, number]);
  const arestas: [number[], number[]][] = [];
  nos.forEach((a, i) => nos.forEach((b, j) => { if (j > i && Math.hypot(a[0] - b[0], a[1] - b[1]) < 38) arestas.push([a, b]); }));
  return { nos, arestas };
}

export const iniciais = (nome: string) => nome.replace(/[\[\]]/g, "").split(/[ ,]+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase();
