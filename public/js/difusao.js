/* Modelo de difusão da página Sobre: gera, um depois do outro, os sólidos dos projetos e das pesquisas.
   Cada projeto e cada pesquisa tem um sólido escolhido (campo "solido"); a sequência segue essa lista.
   Um ponto por encontro; passos de remoção de ruído = (ex-membros + membros) × projetos × 10
   (calculado na página, em data-passos). A geração leva ~3 s qualquer que seja o número de passos.
   É difusão de verdade em 3D (variância explosiva, o sólido não muda de tamanho): o ruído sai passo a passo, com a estimativa exata do dado limpo
   para um conjunto de referência (pontos sobre as arestas do sólido), um "denoiser" ideal, sem rede treinada.
   Pronto o sólido, as arestas acendem; depois a amostra volta a virar ruído e vem o próximo. Clicar pula. */
(() => {
  const el = document.getElementById("arte");
  if (!el) return;
  const reduz = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const num = JSON.parse(el.dataset.numeros || "{}");
  const n = (k) => Math.max(0, Number(num[k]) || 0);
  const nPts = Math.max(80, Math.min(500, n("encontros") || 120));
  // mais de 400 passos pesa no navegador; menos de 10 não tira o ruído direito
  const T = Math.max(10, Math.min(400, Number(el.dataset.passos) || 60));
  let itens = JSON.parse(el.dataset.itens || "[]");
  if (!itens.length) itens = [{ nome: "LEARN", solido: "cubo", cor: "var(--l-bebe)" }];

  /* geometria: a mesma de public/js/solidos.js, só vértices e arestas */
  const combos = (k) => Array.from({ length: 1 << k }, (_, i) => Array.from({ length: k }, (_, b) => ((i >> b) & 1 ? 1 : -1)));
  const porDist = (V, d2) => { const E = []; for (let i = 0; i < V.length; i++) for (let j = i + 1; j < V.length; j++) if (Math.abs(V[i].reduce((a, v, k) => a + (v - V[j][k]) ** 2, 0) - d2) < 1e-6) E.push([i, j]); return E; };
  const SOLIDOS = {
    cubo: () => { const V = combos(3); return { V, E: porDist(V, 4) }; },
    octaedro: () => { const V = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map((v) => v.map((x) => x * 1.35)); return { V, E: porDist(V, 2 * 1.35 ** 2) }; },
    tetraedro: () => {
      const R = 1.55, yb = R / 3, rb = R * Math.sqrt(8) / 3, dy = (R - yb) / 2;
      return { V: [[0, -R + dy, 0], ...[0, 1, 2].map((k) => { const t = k * 2 * Math.PI / 3; return [rb * Math.cos(t), yb + dy, rb * Math.sin(t)]; })], E: [[0, 1], [0, 2], [0, 3], [1, 2], [2, 3], [3, 1]] };
    },
    prisma: () => {
      const V = []; for (const z of [-1.1, 1.1]) for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2; V.push([Math.cos(a) * 1.2, Math.sin(a) * 1.2, z]); }
      return { V, E: [[0, 1], [1, 2], [2, 0], [3, 4], [4, 5], [5, 3], [0, 3], [1, 4], [2, 5]] };
    },
    // stella octangula: arestas das 24 faces triangulares que vão das 8 pontas ao octaedro central
    estrela: () => {
      const r = .95, V = []; for (const x of [-r, r]) for (const y of [-r, r]) for (const z of [-r, r]) V.push([x, y, z]);
      const centro = {}; [0, 1, 2].forEach((e) => [-1, 1].forEach((s) => { const q = [0, 0, 0]; q[e] = s * r; V.push(q); centro[e + ":" + s] = V.length - 1; }));
      const E = new Set();
      for (let i = 0; i < 8; i++) { const c = [0, 1, 2].map((e) => centro[e + ":" + Math.sign(V[i][e])]); for (const j of c) E.add(i + "-" + j); }
      return { V, E: [...E].map((s) => s.split("-").map(Number)) };
    },
    // tesseract: projetado de 4D para 3D em perspectiva, como em solidos.js
    tesseract: () => { const V = combos(4).map((v) => v.map((x) => x * .9)); return { V, E: porDist(V, 4 * .81), dim: 4 }; },
  };
  const para3d = (p) => { if (p.length < 4) return p; const f = 2.2 / (3 - p[3]); return [p[0] * f, p[1] * f, p[2] * f]; };
  // conjunto de referência: pontos espalhados por igual ao longo das arestas
  function referencia(nome) {
    const { V, E } = (SOLIDOS[nome] || SOLIDOS.cubo)();
    const quer = 600, porAresta = Math.max(4, Math.round(quer / E.length)), ref = [];
    for (const [a, b] of E) for (let k = 0; k <= porAresta; k++) { const t = k / porAresta; ref.push(para3d(V[a].map((v, i) => v + (V[b][i] - v) * t))); }
    const arestas = E.map(([a, b]) => [para3d(V[a]), para3d(V[b])]);
    return { ref, arestas };
  }
  const formas = itens.map((it) => ({ ...it, ...referencia(it.solido) }));

  const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  // agenda de ruído de variância explosiva (Song et al.): x_t = x0 + σ_t·ε.
  // O sólido não muda de escala; o ruído só é somado em volta dele (no DDPM ele encolhia por √ᾱ).
  // σ_0 = 0 e, de 1 a T, σ cresce em progressão geométrica de .02 a 1.3
  const SMAX = 1.3, sig = Array.from({ length: T + 1 }, (_, t) => (t ? .02 * (SMAX / .02) ** ((t - 1) / Math.max(1, T - 1)) : 0));
  // estimativa exata de x0 para a distribuição empírica: média dos pontos de referência,
  // pesada pela verossimilhança de x_t ter vindo de cada um
  const lw = new Float64Array(2000);
  function x0chapeu(p, t, ref) {
    const v = 2 * sig[t] ** 2;
    let mx = -Infinity;
    for (let i = 0; i < ref.length; i++) { const q = ref[i]; lw[i] = -((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2) / v; if (lw[i] > mx) mx = lw[i]; }
    let z = 0; const e = [0, 0, 0];
    for (let i = 0; i < ref.length; i++) { const w = Math.exp(lw[i] - mx); z += w; e[0] += w * ref[i][0]; e[1] += w * ref[i][1]; e[2] += w * ref[i][2]; }
    return [e[0] / z, e[1] / z, e[2] / z];
  }
  const pts = Array.from({ length: nPts }, () => [0, 0, 0]);
  let forma = 0, t = T, fase = "gerando", espera = 0, acende = 0;
  // ponto de partida: gaussiana com o espalhamento de x_T (σ_T mais o tamanho do sólido)
  function ruidoPuro() { const d = Math.sqrt(SMAX ** 2 + .5); for (const p of pts) { p[0] = d * gauss(); p[1] = d * gauss(); p[2] = d * gauss(); } t = T; fase = "gerando"; acende = 0; }
  // passo reverso: média da posterior q(x_{t-1} | x_t, x0^) + ruído
  function passoReverso() {
    const ref = formas[forma].ref, a = sig[t] ** 2, b = sig[t - 1] ** 2, k = b / a, sd = Math.sqrt(b * (a - b) / a);
    for (const p of pts) { const h = x0chapeu(p, t, ref); for (let i = 0; i < 3; i++) p[i] = h[i] + k * (p[i] - h[i]) + sd * gauss(); }
    t--;
  }
  // caminho de ida: o sólido recebe ruído até sumir de novo
  function passoIda() {
    t++;
    const d = Math.sqrt(sig[t] ** 2 - sig[t - 1] ** 2);
    for (const p of pts) for (let i = 0; i < 3; i++) p[i] += d * gauss();
  }

  const cv = document.createElement("canvas");
  cv.setAttribute("aria-hidden", "true");
  el.prepend(cv);
  const ctx = cv.getContext("2d");
  const painel = document.getElementById("arte-painel");
  painel.innerHTML = `<span>pontos <b>${nPts}</b></span><span>passo <b id="df-t">${T}</b>/<b>${T}</b></span><span class="df-item">gerando <b id="df-f">…</b></span><span id="df-est" class="est"><span data-fase="gerando" class="on">tirando ruído…</span><span data-fase="pronto">pronto</span><span data-fase="voltando">voltando ao ruído…</span></span>
    <span class="dica"><span class="com-mouse">clique para gerar o próximo</span><span class="com-toque">toque para gerar o próximo</span></span>`;
  const oT = document.getElementById("df-t"), oF = document.getElementById("df-f"), oEst = document.getElementById("df-est");
  const cor = (v) => { const m = v.match(/^var\((.+)\)$/); return m ? getComputedStyle(el).getPropertyValue(m[1]).trim() : v; };
  let W, H, dpr, S, CORES;
  function medir() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    const r = el.getBoundingClientRect();
    W = r.width; H = r.height; S = Math.min(W, H) / 3.3;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.width = W + "px"; cv.style.height = H + "px";
    CORES = { p: cor("var(--papel)"), fundo: cor("var(--forte)"), linha: cor("var(--azul-claro)") };
  }
  // giro lento em y, com o sólido inclinado para frente; perspectiva leve
  let giro = .5;
  function proj(p) {
    const c = Math.cos(giro), s = Math.sin(giro), x = p[0] * c + p[2] * s, z0 = -p[0] * s + p[2] * c;
    const ci = Math.cos(.38), si = Math.sin(.38), y = p[1] * ci - z0 * si, z = p[1] * si + z0 * ci;
    const f = 4.5 / (4.5 - z);
    return [W / 2 + x * S * f, H / 2 + y * S * f, z];
  }
  function desenha() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const F = formas[forma], cf = cor(F.cor);
    // nível de ruído: barra fina à esquerda
    const nivel = sig[t] / SMAX;
    ctx.globalAlpha = 1; ctx.fillStyle = CORES.fundo; ctx.fillRect(0, H * .1, 2, H * .8);
    ctx.fillStyle = CORES.linha; ctx.fillRect(0, H * .1 + H * .8 * (1 - nivel), 2, H * .8 * nivel);
    // arestas acendem quando o sólido fica pronto
    if (acende > 0) {
      ctx.globalAlpha = .55 * acende; ctx.strokeStyle = cf; ctx.lineWidth = 1.2; ctx.beginPath();
      for (const [a, b] of F.arestas) { const pa = proj(a), pb = proj(b); ctx.moveTo(pa[0], pa[1]); ctx.lineTo(pb[0], pb[1]); }
      ctx.stroke();
    }
    // pontos de trás para frente; mais perto = maior e mais forte
    const P = pts.map(proj).sort((a, b) => a[2] - b[2]);
    ctx.fillStyle = nivel < .25 ? cf : CORES.p;
    for (const [x, y, z] of P) {
      const prof = Math.max(0, Math.min(1, (z + 2.5) / 5));
      ctx.globalAlpha = .35 + .65 * prof;
      ctx.beginPath(); ctx.arc(x, y, 1.5 + 1.8 * prof, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  function textos() {
    oT.textContent = String(t).padStart(String(T).length, "0");
    oF.textContent = `${formas[forma].nome} · ${formas[forma].solido}`;
    // os três estados ficam empilhados na mesma célula: a largura é sempre a do mais longo, nada quebra nem pula
    const f = fase === "gerando" || fase === "pronto" ? fase : "voltando";
    for (const e of oEst.children) e.classList.toggle("on", e.dataset.fase === f);
  }
  const proximo = () => { forma = (forma + 1) % formas.length; ruidoPuro(); };

  let visivel = false, ultimo = 0, acum = 0;
  function quadro(agora) {
    const dt = Math.min(64, agora - (ultimo || agora)); ultimo = agora; acum += dt;
    giro += dt * .00035;
    const ritmo = fase === "ida" ? 1000 / T : 3000 / T; // ms por passo: ida em ~1 s, geração em ~3 s
    while (acum > ritmo) {
      acum -= ritmo;
      if (fase === "gerando") { if (t > 0) passoReverso(); else { fase = "pronto"; espera = 0; } }
      else if (fase === "pronto") { espera += ritmo; if (espera > 3200) fase = "ida"; }
      else if (t < T) passoIda();
      else proximo();
    }
    acende = fase === "pronto" ? Math.min(1, acende + dt / 600) : Math.max(0, acende - dt / 250);
    desenha(); textos();
    if (visivel) requestAnimationFrame(quadro); else ultimo = 0;
  }

  medir(); ruidoPuro();
  if (reduz) {
    const gera = () => { ruidoPuro(); while (t > 0) passoReverso(); fase = "pronto"; acende = 1; desenha(); textos(); };
    gera();
    el.addEventListener("click", () => { forma = (forma + 1) % formas.length; gera(); });
  } else {
    new IntersectionObserver(([e]) => { const antes = visivel; visivel = e.isIntersecting; if (visivel && !antes) requestAnimationFrame(quadro); }).observe(el);
    el.addEventListener("click", proximo);
  }
  new ResizeObserver(() => { medir(); desenha(); }).observe(el);
})();
