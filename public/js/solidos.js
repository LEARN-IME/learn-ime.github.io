/* Sólidos em wireframe, esferas ASCII e texto "scramble" — os três motivos do style guide.
   Sem dependências. Tudo respeita prefers-reduced-motion. */
(() => {
  const reduz = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const NS = "http://www.w3.org/2000/svg";

  /* ---------- geometria ---------- */
  const combos = (n) => Array.from({ length: 1 << n }, (_, i) =>
    Array.from({ length: n }, (_, b) => ((i >> b) & 1 ? 1 : -1)));
  const arestasPorDist = (V, d2) => {
    const E = [];
    for (let i = 0; i < V.length; i++)
      for (let j = i + 1; j < V.length; j++) {
        const s = V[i].reduce((a, v, k) => a + (v - V[j][k]) ** 2, 0);
        if (Math.abs(s - d2) < 1e-6) E.push([i, j]);
      }
    return E;
  };

  const SOLIDOS = {
    cubo: () => { const V = combos(3); return { V, E: arestasPorDist(V, 4) }; },
    octaedro: () => {
      const V = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].map(v => v.map(x => x * 1.35));
      return { V, E: arestasPorDist(V, 2 * 1.35 ** 2) };
    },
    // Gradiente: pirâmide de base triangular (tetraedro regular) com a ponta para cima.
    // Gira em torno do próprio eixo, vista um pouco de cima: nunca fica de perfil (achatada).
    tetraedro: () => {
      // R menor que o original (2.05): assim a pirâmide fica do mesmo tamanho aparente dos outros sólidos
      const R = 1.55, yb = R / 3, rb = R * Math.sqrt(8) / 3, dy = (R - yb) / 2;
      const V = [[0, -R + dy, 0], ...[0, 1, 2].map((k) => { const t = k * 2 * Math.PI / 3; return [rb * Math.cos(t), yb + dy, rb * Math.sin(t)]; })];
      return { V, E: [[0,1],[0,2],[0,3],[1,2],[2,3],[3,1]], piramide: true };
    },
    prisma: () => {
      const V = [];
      for (const z of [-1.1, 1.1]) for (let k = 0; k < 3; k++) {
        const a = (k / 3) * Math.PI * 2;
        V.push([Math.cos(a) * 1.2, Math.sin(a) * 1.2, z]);
      }
      return { V, E: [[0,1],[1,2],[2,0],[3,4],[4,5],[5,3],[0,3],[1,4],[2,5]] };
    },
    // Perspectiva: bipirâmide quadrada giroalongada (Johnson J17) — antiprisma quadrado + 2 pirâmides.
    // Vista pelo eixo: dois quadrados a 45° (estrela de 8 pontas) e 8 arestas saindo do centro, como no guia.
    bipiramide: () => {
      const a = 1.75, R = a / Math.SQRT2;
      const h = Math.sqrt(a * a - R * R * (2 - Math.SQRT2)), p = a / Math.SQRT2;
      const V = [];
      for (let k = 0; k < 4; k++) { const t = k * Math.PI / 2; V.push([R * Math.cos(t), R * Math.sin(t), h / 2]); }
      for (let k = 0; k < 4; k++) { const t = k * Math.PI / 2 + Math.PI / 4; V.push([R * Math.cos(t), R * Math.sin(t), -h / 2]); }
      V.push([0, 0, h / 2 + p], [0, 0, -h / 2 - p]);
      return { V, E: arestasPorDist(V, a * a), eixo: true };
    },
    // Perspectiva: stella octangula (octaedro estrelado), dois tetraedros que se atravessam.
    // É um sólido de 8 pontas: cada vértice do cubo vira uma ponta apoiada no octaedro central,
    // cujos vértices ficam nos centros das faces do cubo. Desenhada com faces opacas (só as arestas
    // visíveis), quase de frente para uma face: 8 raios saem do centro, como no guia.
    estrela: () => {
      const r = 0.95, V = [];
      for (const x of [-r, r]) for (const y of [-r, r]) for (const z of [-r, r]) V.push([x, y, z]);
      const c = (eixo, sinal) => { const q = [0, 0, 0]; q[eixo] = sinal * r; V.push(q); return V.length - 1; };
      const centro = {};
      [0, 1, 2].forEach(e => [-1, 1].forEach(sn => { centro[e + ":" + sn] = c(e, sn); }));
      const F = [];
      for (let i = 0; i < 8; i++) {
        const [cx, cy, cz] = [0, 1, 2].map(e => centro[e + ":" + Math.sign(V[i][e])]);
        F.push([i, cx, cy], [i, cy, cz], [i, cz, cx]);
      }
      return { V, E: [], F, face: true };
    },
    // prisma hexagonal (sólido preto do guia)
    prisma6: () => {
      const V = [];
      for (const z of [-.7, .7]) for (let k = 0; k < 6; k++) { const t = k * Math.PI / 3; V.push([Math.cos(t) * 1.15, Math.sin(t) * 1.15, z]); }
      const E = [];
      for (let k = 0; k < 6; k++) E.push([k, (k + 1) % 6], [6 + k, 6 + (k + 1) % 6], [k, 6 + k]);
      return { V, E };
    },
    tesseract: () => { const V = combos(4).map(v => v.map(x => x * 0.9)); return { V, E: arestasPorDist(V, 4 * 0.81), dim: 4 }; },
  };

  const rot = (p, ax, ay, az) => {
    let [x, y, z] = p;
    let c = Math.cos(ax), s = Math.sin(ax); [y, z] = [y * c - z * s, y * s + z * c];
    c = Math.cos(ay); s = Math.sin(ay); [x, z] = [x * c + z * s, -x * s + z * c];
    c = Math.cos(az); s = Math.sin(az); [x, y] = [x * c - y * s, x * s + y * c];
    return [x, y, z];
  };

  /* ---------- wireframe ---------- */
  function wireframe(el) {
    const tipo = el.dataset.solido || "cubo";
    const cor = el.dataset.cor || "currentColor";
    const vel = parseFloat(el.dataset.vel || "1");
    const traco = parseFloat(el.dataset.traco || "1.4");
    const { V, E, F, dim, eixo, face, piramide } = SOLIDOS[tipo]();
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "-2 -2 4 4");
    svg.setAttribute("aria-hidden", "true");
    svg.style.overflow = "visible";
    const linhas = E.map(() => {
      const l = document.createElementNS(NS, "line");
      l.style.stroke = cor; // style aceita var(--x); o atributo não
      l.setAttribute("stroke-width", traco);
      l.setAttribute("vector-effect", "non-scaling-stroke");
      l.setAttribute("stroke-linecap", "round");
      svg.appendChild(l);
      return l;
    });
    // sólidos com faces: polígonos opacos na cor do fundo, desenhados de trás para frente (só arestas visíveis)
    const fundo = (() => { for (let n = el; n; n = n.parentElement) { const b = getComputedStyle(n).backgroundColor; if (b && b !== "transparent" && !/rgba\(.*,\s*0\)$/.test(b)) return b; } return "#fff"; })();
    const faces = (F || []).map((f) => {
      const g = document.createElementNS(NS, "polygon");
      g.style.stroke = cor;
      // a cor das faces segue --sol-fundo quando a página define (ex.: card que muda de cor no hover);
      // senão, usa o fundo lido ao carregar
      g.style.fill = el.dataset.fundo || `var(--sol-fundo, ${fundo})`;
      g.style.transition = "fill .25s";
      g.setAttribute("stroke-width", traco);
      g.setAttribute("vector-effect", "non-scaling-stroke");
      g.setAttribute("stroke-linejoin", "round");
      svg.appendChild(g);
      return { f, g };
    });
    el.appendChild(svg);

    let mx = 0, my = 0;
    addEventListener("pointermove", (e) => {
      mx = (e.clientX / innerWidth - 0.5); my = (e.clientY / innerHeight - 0.5);
    }, { passive: true });

    const semente = Math.random() * 10;
    const quadro = (t) => {
      const k = reduz ? 0 : (t / 1000) * 0.35 * vel;
      const P = V.map((v) => {
        let p = v;
        if (dim === 4) {
          const a = k * 0.8 + semente, c = Math.cos(a), s = Math.sin(a);
          let [x, y, z, w] = p;
          [x, w] = [x * c - w * s, x * s + w * c];
          const f = 2.2 / (3 - w);
          p = [x * f, y * f, z * f];
        }
        p = piramide
          // gira no próprio eixo vertical; a inclinação mostra sempre a base e as três faces
          ? rot(rot(p, 0, k * 0.9 + semente + mx * 0.8, 0), -0.38 + Math.sin(k * 0.7 + semente) * 0.08 + my * 0.3, 0, 0)
          : face
          // quase de frente para uma face, com a face de trás deslocada para cima e à esquerda, como no guia
          ? rot(p, -0.33 + k * 0.55 + Math.sin(k * 1.3 + semente) * 0.35 + my * 0.5, 0.35 + k * 0.9 + mx * 0.6, -0.1 + Math.sin(k * 0.8 + semente) * 0.4)
          : eixo
          // gira em torno do próprio eixo, quase de frente, como no guia
          ? rot(p, 0.07 + my * 0.12, 0.05 + mx * 0.12, k * 0.5 + semente)
          : rot(p, 0.5 + k * 0.6 + my * 0.6, 0.6 + k + mx * 0.8, 0.15 + semente);
        // sólidos vistos pelo eixo: quase de frente, com perspectiva forte (um quadrado maior que o outro), como no guia
        const f = face ? 3 / (4.6 - p[2]) : eixo ? 2.6 / (3.5 - p[2]) : 4 / (5.2 - p[2]);
        return [p[0] * f, p[1] * f, p[2]];
      });
      E.forEach(([a, b], i) => {
        const l = linhas[i];
        l.setAttribute("x1", P[a][0].toFixed(3)); l.setAttribute("y1", P[a][1].toFixed(3));
        l.setAttribute("x2", P[b][0].toFixed(3)); l.setAttribute("y2", P[b][1].toFixed(3));
      });
      if (faces.length) {
        faces.forEach((o) => { o.z = o.f.reduce((t, i) => t + P[i][2], 0); });
        faces.sort((a, b) => a.z - b.z).forEach((o) => {
          o.g.setAttribute("points", o.f.map((i) => P[i][0].toFixed(3) + "," + P[i][1].toFixed(3)).join(" "));
          svg.appendChild(o.g);
        });
      }
      if (!reduz) requestAnimationFrame(quadro);
    };
    requestAnimationFrame(quadro);
  }

  /* ---------- esfera ASCII ---------- */
  const RAMPA = " .:-=+*#%";
  function ascii(el) {
    const cols = parseInt(el.dataset.cols || "46", 10);
    const rows = parseInt(el.dataset.rows || "22", 10);
    const recorte = el.dataset.recorte || "esfera"; // esfera | gota
    const pre = document.createElement("pre");
    pre.setAttribute("aria-hidden", "true");
    el.appendChild(pre);
    const quadro = (t) => {
      const a = reduz ? 0.9 : t / 2600;
      const L = [Math.cos(a) * 0.8, -0.45, Math.sin(a) * 0.8 + 0.35];
      const n = Math.hypot(...L); L[0] /= n; L[1] /= n; L[2] /= n;
      let out = "";
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          let x = (i / (cols - 1)) * 2 - 1;
          let y = (j / (rows - 1)) * 2 - 1;
          if (recorte === "gota") { x *= 1 + y * 0.25; y *= 1.05; }
          const r2 = x * x + y * y;
          if (r2 > 1) { out += " "; continue; }
          const z = Math.sqrt(1 - r2);
          let b = Math.max(0, x * L[0] + y * L[1] + z * L[2]);
          // faixas horizontais, como nas esferas do guia
          b = Math.min(1, b * 0.9 + 0.12);
          out += RAMPA[1 + Math.floor(b * (RAMPA.length - 2))];
        }
        out += "\n";
      }
      pre.textContent = out;
      if (!reduz) setTimeout(() => requestAnimationFrame(quadro), 60);
    };
    requestAnimationFrame(quadro);
  }

  /* ---------- texto scramble (decodifica ao entrar na tela) ---------- */
  const GLIFOS = "#%*+=-:.";
  function scramble(el) {
    const alvo = el.textContent;
    if (reduz) return;
    el.setAttribute("aria-label", alvo);
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const ini = performance.now(), dur = 420 + alvo.length * 28;
      const passo = (t) => {
        const p = Math.min(1, (t - ini) / dur);
        const fixos = Math.floor(p * alvo.length);
        el.textContent = alvo.split("").map((ch, i) =>
          i < fixos || ch === " " || ch === "\n" ? ch : GLIFOS[(Math.random() * GLIFOS.length) | 0]).join("");
        if (p < 1) requestAnimationFrame(passo); else el.textContent = alvo;
      };
      requestAnimationFrame(passo);
    }, { threshold: 0.4 });
    io.observe(el);
  }

  const iniciar = () => {
    document.querySelectorAll("[data-solido]").forEach(wireframe);
    document.querySelectorAll("[data-ascii]").forEach(ascii);
    document.querySelectorAll("[data-scramble]").forEach(scramble);
  };
  document.readyState === "loading" ? addEventListener("DOMContentLoaded", iniciar) : iniciar();
})();
