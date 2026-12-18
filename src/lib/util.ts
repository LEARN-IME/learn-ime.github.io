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

/** Grafo para a prancha de um card sem imagem (viewBox 0 0 120 90).
 *  Nós espalhados por amostragem de melhor candidato, longe da borda, do centro (onde fica o sólido)
 *  e do canto de baixo à esquerda (onde entra a foto de quem pesquisa);
 *  arestas = árvore geradora mínima (tudo conectado) + ligações curtas entre vizinhos próximos;
 *  os nós mais perto do centro se ligam ao sólido, que faz o papel de nó principal.
 *  A semente é um texto (ex.: o id do trabalho): o mesmo trabalho tem sempre o mesmo grafo. */
export function grafo(semente: string, n = 15) {
  let h = 2166136261;
  for (const ch of semente) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  let s = h >>> 0;
  const r = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const W = 120, H = 90, M = 9, C: [number, number] = [W / 2, H / 2], RC = 19;
  const d = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const nos: [number, number][] = [];
  while (nos.length < n) {
    let melhor: [number, number] | null = null, md = -1;
    for (let k = 0; k < 24; k++) {
      const c: [number, number] = [M + r() * (W - 2 * M), M + r() * (H - 2 * M)];
      if (d(c, C) < RC + 6) continue;
      if (c[0] < 34 && c[1] > 64) continue; // canto de baixo à esquerda: fica sob a foto redonda de quem pesquisa
      const m = nos.reduce((x, p) => Math.min(x, d(p, c)), 99);
      if (m > md) { md = m; melhor = c; }
    }
    if (melhor) nos.push(melhor);
  }
  // árvore geradora mínima (Prim)
  const arestas = new Set<string>();
  const dentro = new Set([0]);
  while (dentro.size < n) {
    let a = -1, b = -1, m = Infinity;
    dentro.forEach((i) => nos.forEach((p, j) => { if (!dentro.has(j) && d(nos[i], p) < m) { m = d(nos[i], p); a = i; b = j; } }));
    dentro.add(b); arestas.add(a < b ? `${a}-${b}` : `${b}-${a}`);
  }
  // mais algumas ligações curtas, para virar rede e não só árvore
  nos.forEach((p, i) => {
    const viz = nos.map((q, j) => [j, d(p, q)] as const).filter(([j]) => j !== i).sort((x, y) => x[1] - y[1]);
    const [j, dist] = viz[1];
    if (dist < 30 && r() < .55) arestas.add(i < j ? `${i}-${j}` : `${j}-${i}`);
  });
  // os nós mais perto do centro se ligam ao sólido; a aresta para na borda dele
  const centrais = nos.map((p, i) => [i, d(p, C)] as const).sort((x, y) => x[1] - y[1]).slice(0, 4).map(([i]) => i);
  const aoCentro = centrais.map((i) => { const p = nos[i], k = (RC - 2) / d(p, C); return [p, [C[0] + (p[0] - C[0]) * k, C[1] + (p[1] - C[1]) * k]] as [number[], number[]]; });
  // alguns nós cheios, como ativações
  const cheios = new Set(nos.map((_, i) => i).filter(() => r() < .28));
  return {
    W, H,
    nos: nos.map((p, i) => ({ x: p[0], y: p[1], cheio: cheios.has(i) })),
    arestas: [...arestas].map((k) => k.split("-").map(Number)).map(([a, b]) => [nos[a], nos[b]] as [number[], number[]]),
    aoCentro,
  };
}
