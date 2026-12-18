/* Rede neural da página inicial: navegação + pulsos + retropropagação no hover + probabilidades (softmax da proximidade do mouse). */
(() => {
  const reduz = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const svg = document.getElementById("rede"), NS = "http://www.w3.org/2000/svg";
  if (!svg) return;
  // entradas L·E·A·R·N, camadas ocultas de tamanhos diferentes (data-ocultas) e saídas = páginas (data-saidas)
  const ocultas = (svg.dataset.ocultas || "9,4").split(",").map(Number);
  const camadas = [["L", "E", "A", "R", "N"], ...ocultas.map(n => Array(n).fill(0)), JSON.parse(svg.dataset.saidas)];
  const U = camadas.length - 1; // índice da camada de saída
  let s = 7; const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  const el = (tag, at, pai = svg) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); pai.appendChild(e); return e; };
  let arestas = [], nos = [], posSaida = null;
  const montar = () => {
    svg.innerHTML = ""; arestas = []; nos = []; s = 7; cargas.length = 0;
    const { width: W, height: H } = svg.getBoundingClientRect();
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    // espaço das bordas: no celular as letras ficam junto da margem e os nomes das páginas cabem inteiros à direita
    const estreito = W < 640, dx = estreito ? 14 : 24;
    const medida = el("a", { class: "saida" }), tt = el("text", {}, medida);
    const rotulo = Math.max(...camadas[U].map(([n]) => { tt.textContent = n; return tt.getComputedTextLength(); }));
    medida.remove();
    const mg = el("g", { class: "entrada" }), lt = el("text", {}, mg);
    const letra = Math.max(...camadas[0].map((c) => { lt.textContent = c; return lt.getComputedTextLength(); }));
    mg.remove();
    const esq = estreito ? letra + dx + 16 : .1 * W;
    // no desktop, a sobra depois dos nomes das páginas é a mesma que antes das letras: a rede fica centrada
    const dir = estreito ? rotulo + dx + 18 : rotulo + dx + (esq - dx - letra);
    const xs = camadas.map((_, i) => esq + (W - esq - dir) * i / U);
    const t = estreito ? .75 : 1; // nós menores no celular
    // cada camada ocupa uma altura proporcional ao número de nós: camadas estreitas ficam compactas no centro
    const maior = Math.max(...camadas.map(c => c.length));
    posSaida = null;
    const pos = camadas.map((c, i) => {
      const alt = i === 0 || i === U ? .8 : .8 * Math.max(.35, (c.length - 1) / (maior - 1));
      return c.map((_, j) => [xs[i], H * (.5 - alt / 2 + alt * (c.length > 1 ? j / (c.length - 1) : .5))]);
    });
    const g = el("g", {});
    for (let i = 0; i < U; i++) pos[i].forEach((a, j) => pos[i + 1].forEach((b, k) => {
      const w = rnd();
      arestas.push({ i, j, k, a, b, ln: el("line", { x1: a[0], y1: a[1], x2: b[0], y2: b[1], class: "aresta", "stroke-opacity": (.25 + .75 * w * w).toFixed(2) }, g) });
    }));
    posSaida = pos[U];
    camadas.forEach((c, i) => c.forEach((r, j) => {
      const [x, y] = pos[i][j];
      if (i === 0) {
        const gg = el("g", { class: "entrada", "aria-hidden": "true" });
        el("text", { x: x - dx + 2, y: y + (estreito ? 6 : 9), "text-anchor": "end" }, gg).textContent = r;
        nos.push({ i, j, n: el("rect", { x: x - 6 * t, y: y - 6 * t, width: 12 * t, height: 12 * t, class: "no" }, gg) });
      } else if (i === U) {
        const a = el("a", { href: r[1], class: "saida" });
        nos.push({ i, j, n: el("rect", { x: x - 7 * t, y: y - 7 * t, width: 14 * t, height: 14 * t, class: "no" }, a) });
        el("text", { x: x + dx, y: y + (estreito ? 5 : 8) }, a).textContent = r[0];
        el("text", { x: x + dx, y: y + (estreito ? 21 : 28), class: "peso", "aria-hidden": "true" }, a).textContent = "p = 0.00";
        const on = (v) => () => { retro(j, v); alvo = v ? j : -1; };
        a.addEventListener("mouseenter", on(true)); a.addEventListener("focus", on(true));
        a.addEventListener("mouseleave", on(false)); a.addEventListener("blur", on(false));
      } else nos.push({ i, j, n: el("rect", { x: x - 5 * t, y: y - 5 * t, width: 10 * t, height: 10 * t, class: "no", "aria-hidden": "true" }) });
    }));
  };
  const retro = (k, on) => {
    const alvo = new Set([`${U}:${k}`]);
    for (let i = U - 1; i >= 0; i--) arestas.filter(e => e.i === i && alvo.has(`${i + 1}:${e.k}`)).forEach(e => { e.ln.classList.toggle("ativa", on); alvo.add(`${i}:${e.j}`); });
    nos.forEach(o => o.n.classList.toggle("aceso", on && alvo.has(`${o.i}:${o.j}`)));
  };
  /* cargas contínuas que se multiplicam: cada carga percorre um trecho; ao chegar, o nó acende e dali saem uma ou
     duas cargas novas para a camada seguinte, até acender uma página na saída. Com o mouse (ou o foco do teclado)
     numa página, a maioria das cargas que chegam à última camada segue para ela. */
  const TRECHO = 1100, MAX = 48, cargas = [];
  let alvo = -1;
  const acender = (x) => { x.classList.add("carga"); setTimeout(() => x.classList.remove("carga"), 450); };
  const noDe = (i, j) => nos.find(o => o.i === i && o.j === j);
  const viva = (e, d) => { e.vivas = (e.vivas || 0) + d; e.ln.classList.toggle("viva", e.vivas > 0); };
  const soltar = (i, j, t0) => {
    if (cargas.length >= MAX) return;
    const n = camadas[i + 1].length;
    const k = i + 1 === U && alvo >= 0 && Math.random() < .85 ? alvo : (Math.random() * n) | 0;
    const e = arestas.find(a => a.i === i && a.j === j && a.k === k);
    if (!e) return;
    viva(e, 1);
    cargas.push({ e, t0, el: el("rect", { x: e.a[0] - 3, y: e.a[1] - 3, width: 6, height: 6, class: "pulso", "aria-hidden": "true" }) });
  };
  const disparar = () => {
    if (!arestas.length) return;
    const j = (Math.random() * camadas[0].length) | 0, t0 = performance.now();
    const o = noDe(0, j); o && acender(o.n);
    soltar(0, j, t0);
    if (Math.random() < .35) soltar(0, j, t0);
  };
  const loop = (t) => {
    for (let q = cargas.length - 1; q >= 0; q--) {
      const c = cargas[q], e = c.e, f = Math.max(0, (t - c.t0) / TRECHO);
      if (f >= 1) {
        c.el.remove(); viva(e, -1); cargas.splice(q, 1);
        const o = noDe(e.i + 1, e.k); o && acender(o.n);
        if (e.i + 1 === U) { const a = svg.querySelectorAll(".saida")[e.k]; a && acender(a); continue; }
        // a carga se multiplica: segue por um trecho e, às vezes, por mais um
        const t0 = c.t0 + TRECHO;
        soltar(e.i + 1, e.k, t0);
        if (Math.random() < .45) soltar(e.i + 1, e.k, t0);
        continue;
      }
      c.el.setAttribute("x", e.a[0] + (e.b[0] - e.a[0]) * f - 3);
      c.el.setAttribute("y", e.a[1] + (e.b[1] - e.a[1]) * f - 3);
    }
    requestAnimationFrame(loop);
  };
  montar();

  /* probabilidades das saídas: softmax da proximidade do mouse (somam 1).
     Logit de cada saída = -distância/τ; sem mouse, os logits derivam devagar. Com foco no teclado, a saída focada domina. */
  const N = camadas[U].length, TAU = 60;
  let mouse = null, foco = -1, prob = Array(N).fill(1 / N);
  svg.addEventListener("pointermove", (e) => { const r = svg.getBoundingClientRect(); mouse = [e.clientX - r.left, e.clientY - r.top]; });
  svg.addEventListener("pointerleave", () => { mouse = null; });
  svg.addEventListener("focusin", (e) => { foco = [...svg.querySelectorAll(".saida")].indexOf(e.target.closest(".saida")); });
  svg.addEventListener("focusout", () => { foco = -1; });
  const softmax = (z) => { const m = Math.max(...z), e = z.map(v => Math.exp(v - m)), t = e.reduce((a, b) => a + b, 0); return e.map(v => v / t); };
  // arredonda para centésimos mantendo a soma exatamente 1,00 (maiores restos)
  const centesimos = (p) => {
    const base = p.map(v => Math.floor(v * 100)), falta = 100 - base.reduce((a, b) => a + b, 0);
    p.map((v, i) => [v * 100 - base[i], i]).sort((a, b) => b[0] - a[0]).slice(0, falta).forEach(([, i]) => base[i]++);
    return base;
  };
  const probs = (t) => {
    if (posSaida) {
      const z = posSaida.map(([x, y], k) =>
        foco >= 0 ? (k === foco ? 6 : 0)
        : mouse ? -Math.hypot(mouse[0] - x, mouse[1] - y) / TAU
        : reduz ? 0 : 0.6 * Math.sin(t * 0.0006 + k * 1.7));
      const alvo = softmax(z);
      prob = prob.map((v, k) => v + (alvo[k] - v) * (reduz ? 1 : 0.12)); // média de duas distribuições: continua somando 1
      const c = centesimos(prob), top = c.indexOf(Math.max(...c));
      svg.querySelectorAll(".saida").forEach((a, k) => {
        a.querySelector(".peso").textContent = "p = " + (c[k] / 100).toFixed(2);
        a.classList.toggle("topo", k === top);
      });
    }
    requestAnimationFrame(probs);
  };
  requestAnimationFrame(probs);
  let montarT; addEventListener("resize", () => { clearTimeout(montarT); montarT = setTimeout(montar, 150); });
  // os nomes das páginas são medidos para caber na tela: refaz a rede quando a fonte do site terminar de carregar
  if (document.fonts) document.fonts.ready.then(() => { montar(); if (!reduz) disparar(); });
  if (!reduz) { disparar(); setInterval(disparar, 650); requestAnimationFrame(loop); }
})();
