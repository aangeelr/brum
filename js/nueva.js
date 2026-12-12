// Brum · web nueva. La app se queda fija y va pasando por sus pantallas al bajar,
// con datos reales (js/datos.js: vuelta de Oulton Park; js/trazados.js: Oulton y Spa de la app).
(() => {
  const { animate, stagger, splitText, createTimeline, onScroll, svg } = window.anime;
  const D = window.BRUM_DATOS, TZ = window.BRUM_TRAZADOS;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const MENOS = "−";
  const fmt = (x, d = 1) => x.toFixed(d).replace(".", ",");
  const conSigno = (x) => (x < 0 ? MENOS : "+") + Math.abs(x).toFixed(3);

  function interp(xs, ys, x) {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[xs.length - 1]) return ys[ys.length - 1];
    let a = 0, b = xs.length - 1;
    while (b - a > 1) { const m = (a + b) >> 1; (xs[m] <= x ? (a = m) : (b = m)); }
    const k = (x - xs[a]) / (xs[b] - xs[a]);
    return ys[a] + k * (ys[b] - ys[a]);
  }

  // ---------- Circuitos en SVG (eje y del mapa hacia arriba → se invierte) ----------
  function circuito(el) {
    const T = TZ[el.dataset.circuito];
    const minX = Math.min(...T.x), maxX = Math.max(...T.x), minY = Math.min(...T.y), maxY = Math.max(...T.y);
    const s = 92 / Math.max(maxX - minX, maxY - minY);
    const ox = (100 - (maxX - minX) * s) / 2, oy = (100 - (maxY - minY) * s) / 2;
    const d = T.x.map((x, i) => (i ? "L" : "M") + (ox + (x - minX) * s).toFixed(2) + " " + (oy + (maxY - T.y[i]) * s).toFixed(2)).join("") + "Z";
    const NS = "http://www.w3.org/2000/svg";
    const mk = (tag, cls) => { const n = document.createElementNS(NS, tag); n.setAttribute("class", cls); el.appendChild(n); return n; };
    const pista = mk("path", "pista");
    pista.setAttribute("d", d);
    for (const p of [pista]) { p.setAttribute("fill", "none"); p.setAttribute("stroke-linejoin", "round"); }
    const r = { el, pista, largo: T.largo };
    if (el.closest(".nv-portada") || el.hasAttribute("data-optima")) {
      r.traza = mk("path", "traza");
      r.traza.setAttribute("d", d);
      r.traza.setAttribute("fill", "none");
    }
    if (el.hasAttribute("data-punto") || el.hasAttribute("data-optima") || el.closest(".nv-portada")) {
      r.coche = mk("circle", "coche");
      r.coche.setAttribute("r", el.closest(".nv-portada") ? "1.1" : "2.2");
      r.coche.style.fill = el.closest(".nv-portada") ? "#FF5A00" : "";
      r.L = pista.getTotalLength();
      r.pon = (frac) => { const p = pista.getPointAtLength(((frac % 1) + 1) % 1 * r.L); r.coche.setAttribute("cx", p.x); r.coche.setAttribute("cy", p.y); };
      r.pon(0);
    }
    return r;
  }
  const mapas = {};
  $$("[data-circuito]").forEach((el, i) => (mapas[i] = circuito(el)));
  const mapaDe = (sel) => Object.values(mapas).find((m) => m.el.matches(sel));

  // ---------- La vuelta real (En vivo): [t, metro, km/h, gas, freno, marcha, rpm] ----------
  const C = D.comparador, V = D.vivo;
  const VT = V.map((f) => f[0]), FIN = VT[VT.length - 1];
  const LARGO = V[V.length - 1][1];
  const rpmMax = Math.max(...V.map((f) => f[6]));
  const muestra = (t) => { const i = Math.min(V.length - 1, Math.max(0, VT.findIndex((x) => x >= t))); return V[i]; };

  // ---------- Portada: titular por letras, circuito que se dibuja y cifras que cuentan ----------
  const partes = $$("[data-parte]").map((el) => splitText(el, { chars: { class: "ch" } }));
  if (!quieto) {
    animate(partes[0].chars, { y: ["110%", "0%"], opacity: [0, 1], duration: 900, delay: stagger(18), ease: "outExpo" });
    partes.slice(1).forEach((p) => onScroll({ target: p.$target, enter: "bottom-=10% top", onEnter: () => animate(p.chars, { y: ["60%", "0%"], opacity: [0, 1], rotate: [8, 0], duration: 700, delay: stagger(22), ease: "outBack(1.4)" }) }));
    partes.slice(1).forEach((p) => p.chars.forEach((c) => (c.style.opacity = 0)));
  }
  const portada = mapaDe(".nv-circuito");
  if (portada) {
    const [dib] = svg.createDrawable(portada.traza);
    if (quieto) dib.setAttribute("draw", "0 1");
    else animate(dib, { draw: ["0 0", "0 1"], duration: 2600, delay: 300, ease: "inOutQuart" });
    let t0 = performance.now();
    const corre = (ahora) => { const t = (((ahora - t0) / 1000) % FIN); portada.pon(interp(VT, V.map((f) => f[1]), t) / LARGO); if (!quieto) requestAnimationFrame(corre); };
    requestAnimationFrame(corre);
  }
  function cuenta(el, fin, dec = 0, ms = 1600) {
    const o = { v: 0 };
    if (quieto) { el.textContent = fmt(fin, dec); return; }
    animate(o, { v: fin, duration: ms, ease: "outExpo", onUpdate: () => (el.textContent = dec ? fmt(o.v, dec) : Math.round(o.v).toLocaleString("es")) });
  }
  $$("[data-cuenta]").forEach((el, i) => setTimeout(() => cuenta(el, +el.dataset.cuenta), quieto ? 0 : 900 + i * 120));

  // ---------- Pantallas de la app ----------
  const app = $("[data-app]"), escena = $(".nv-escena"), sel = $("[data-sel]"), tit = $("[data-app-tit]");
  const PAG = {};
  const COLOR = (n) => getComputedStyle(document.documentElement).getPropertyValue("--c-" + n).trim();

  // En vivo: la vuelta real reproducida a velocidad real
  PAG.vivo = () => {
    const kmh = $("[data-v-kmh]"), mar = $("[data-v-marcha]"), del = $("[data-v-delta]");
    const gas = $("[data-v-gas]"), fre = $("[data-v-freno]"), rpm = $("[data-v-rpm]");
    const mapa = mapaDe(".hv-mapa");
    let raf, t0 = performance.now();
    const paso = (ahora) => {
      const t = ((ahora - t0) / 1000) % FIN, f = muestra(t);
      kmh.textContent = Math.round(f[2]);
      mar.textContent = f[5] > 0 ? f[5] : "N";
      gas.style.width = f[3] + "%"; fre.style.width = f[4] + "%"; rpm.style.width = (f[6] / rpmMax) * 100 + "%";
      const d = interp(C.dist, C.delta, f[1]);
      del.textContent = conSigno(d); del.className = d < 0 ? "g" : "p";
      mapa.pon(f[1] / LARGO);
      raf = requestAnimationFrame(paso);
    };
    raf = requestAnimationFrame(paso);
    // Radar: un coche te alcanza por la izquierda (barra roja), otro se queda detrás
    const a = $("[data-radar-a]"), b = $("[data-radar-b]"), av = $("[data-radar-aviso]");
    const tl = createTimeline({ loop: true })
      .add(a, { top: ["110%", "38%"], left: ["50%", "28%"], duration: 1800, ease: "inOutSine" })
      .add(av, { opacity: [0, 1], left: ["6%", "6%"], duration: 200 }, "-=300")
      .add(a, { top: "-30%", duration: 1600, ease: "inSine" }, "+=900")
      .add(av, { opacity: 0, duration: 200 }, "-=900")
      .add(b, { top: ["-30%", "75%"], left: ["50%", "50%"], duration: 1400, ease: "outSine" }, 0)
      .add(b, { top: "120%", duration: 1200, ease: "inSine" }, 2600);
    return () => { cancelAnimationFrame(raf); tl.pause(); };
  };

  // Lienzo nítido
  function lienzo(cv) {
    const r = cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
    const c = cv.getContext("2d"); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { c, w: r.width, h: r.height };
  }

  // Historial: velocidad de las dos vueltas y delta, que se dibujan de izquierda a derecha
  PAG.historial = () => {
    const vel = lienzo($("[data-h-vel]")), dl = lienzo($("[data-h-delta-c]"));
    const X = C.dist, xMax = X[X.length - 1];
    const vMax = Math.max(...C.vNueva, ...C.vAnterior) * 1.05, vMin = Math.min(...C.vNueva, ...C.vAnterior) * 0.9;
    const dMax = Math.max(...C.delta.map(Math.abs)) * 1.1;
    const linea = (L, ys, y, col, hasta) => {
      const { c, w, h } = L; c.strokeStyle = col; c.lineWidth = 2; c.beginPath();
      for (let i = 0; i < X.length && X[i] <= hasta; i++) { const px = (X[i] / xMax) * w, py = y(ys[i], h); i ? c.lineTo(px, py) : c.moveTo(px, py); }
      c.stroke();
    };
    const o = { p: 0 };
    const pinta = () => {
      const hasta = o.p * xMax;
      vel.c.clearRect(0, 0, vel.w, vel.h); dl.c.clearRect(0, 0, dl.w, dl.h);
      const yv = (v, h) => h - ((v - vMin) / (vMax - vMin)) * h;
      linea(vel, C.vAnterior, yv, "#8B9099", hasta);
      linea(vel, C.vNueva, yv, "#FF9F43", hasta);
      const { c, w, h } = dl, y0 = h / 2;
      c.fillStyle = "#30343A"; c.fillRect(0, y0, w, 1);
      for (let i = 1; i < X.length && X[i] <= hasta; i++) {
        const x0 = (X[i - 1] / xMax) * w, x1 = (X[i] / xMax) * w, yy = y0 + (C.delta[i] / dMax) * (h / 2);
        c.fillStyle = C.delta[i] < 0 ? "#2ECC71" : "#FF4B4B";
        c.fillRect(x0, Math.min(y0, yy), x1 - x0 + 0.6, Math.abs(yy - y0));
      }
      $("[data-h-delta]").textContent = conSigno(interp(X, C.delta, Math.max(hasta, X[0]))) + " s";
    };
    const sect = $("[data-h-sect]");
    sect.innerHTML = C.sectores.map((d, i) => `<div class="${d < 0 ? "g" : "p"}">Sector ${i + 1}<b>${conSigno(d)}</b></div>`).join("");
    const an = animate(o, { p: [0, 1], duration: quieto ? 0 : 2400, ease: "inOutSine", onUpdate: pinta, onComplete: pinta });
    const an2 = animate(sect.children, { y: [16, 0], opacity: [0, 1], delay: stagger(120, { start: 1600 }), duration: 500, ease: "outBack" });
    return () => { an.pause(); an2.pause(); };
  };

  // X-Y: nube G lateral / G longitudinal de la vuelta real y la envolvente ajustada
  PAG.xy = () => {
    const L = lienzo($("[data-xy]")), M = D.banco.muestras, G = 1.5;
    const { c, w, h } = L, cx = w / 2, cy = h / 2, k = Math.min(w, h) / 2 / G * 0.92;
    // Envolvente: el mayor |G| combinado en 36 sectores de ángulo (lo que haría el ajuste «envolvente» de la app)
    // Percentil 90 de |G| en cada sector y suavizado con sus vecinos, para que no lo marquen los picos sueltos
    const cubos = Array.from({ length: 36 }, () => []);
    M.forEach((f) => { const a = Math.atan2(f[7], f[6]); cubos[Math.floor(((a + Math.PI) / (2 * Math.PI)) * 36) % 36].push(Math.hypot(f[6], f[7])); });
    const p90 = cubos.map((b) => (b.length ? b.sort((x, y) => x - y)[Math.floor(b.length * 0.9)] : 0));
    const env = p90.map((_, i) => (p90[(i + 35) % 36] + 2 * p90[i] + p90[(i + 1) % 36]) / 4);
    const o = { n: 0, e: 0 };
    const pinta = () => {
      c.clearRect(0, 0, w, h);
      c.strokeStyle = "#30343A"; c.lineWidth = 1;
      for (const g of [1, 2]) { c.beginPath(); c.arc(cx, cy, g * k, 0, 7); c.stroke(); }
      c.beginPath(); c.moveTo(0, cy); c.lineTo(w, cy); c.moveTo(cx, 0); c.lineTo(cx, h); c.stroke();
      c.fillStyle = "rgba(151,117,250,0.55)";
      for (let i = 0; i < o.n; i++) { const f = M[i]; c.fillRect(cx + f[6] * k - 1, cy - f[7] * k - 1, 2.4, 2.4); }
      if (o.e > 0) {
        c.strokeStyle = "#F3F4F6"; c.lineWidth = 2; c.beginPath();
        const n = Math.round(36 * o.e);
        for (let i = 0; i <= n; i++) { const j = i % 36, a = ((j + 0.5) / 36) * 2 * Math.PI - Math.PI, r = env[j] * k; const px = cx + Math.cos(a) * r, py = cy - Math.sin(a) * r; i ? c.lineTo(px, py) : c.moveTo(px, py); }
        c.stroke();
      }
    };
    const tl = createTimeline({ onUpdate: pinta, onComplete: pinta })
      .add(o, { n: M.length, duration: quieto ? 0 : 2000, ease: "outQuad", modifier: Math.round })
      .add(o, { e: 1, duration: quieto ? 0 : 1200, ease: "inOutSine" });
    return () => tl.pause();
  };

  // Simulación: Spa, la línea óptima se dibuja y el coche la recorre
  PAG.simulacion = () => {
    const m = mapaDe(".sm-mapa");
    const [dib] = svg.createDrawable(m.traza);
    const o = { f: 0 };
    const an = animate(dib, { draw: ["0 0", "0 1"], duration: quieto ? 0 : 2200, ease: "inOutQuart" });
    const coche = animate(o, { f: 1, duration: 9000, loop: true, ease: "linear", onUpdate: () => m.pon(o.f) });
    $$("[data-cuenta-sim]").forEach((el, i) => cuenta(el, +el.dataset.cuentaSim, 1, 1800 + i * 500));
    animate(".sm-modelos li", { x: [-12, 0], opacity: [0, 1], delay: stagger(90, { start: 400 }), duration: 450, ease: "outQuad" });
    return () => { an.pause(); coche.pause(); };
  };

  // Carrera: tarjetas que cuentan, relevos que se apilan y gasolina que baja
  PAG.carrera = () => {
    $$("[data-cuenta-cr]").forEach((el) => cuenta(el, +el.dataset.cuentaCr, +(el.dataset.dec || 0), 1400));
    const a = animate("[data-relevos] > div", { scaleX: [0, 1], opacity: [0, 1], delay: stagger(140, { start: 300 }), duration: 600, ease: "outExpo" });
    const vu = animate("[data-cr-vueltas] i", { scaleY: [0, 1], delay: stagger(25, { start: 700 }), duration: 500, ease: "outBack" });
    const g = animate("[data-cr-gas]", { scaleX: [1, 0.12], duration: 6000, loop: true, ease: "linear" });
    return () => { a.pause(); vu.pause(); g.pause(); };
  };

  // Live Timing: la tabla se reordena, los coches dan vueltas al aro y los datos viajan al ingeniero
  PAG.timing = () => {
    const filas = $$("[data-lt] li"), ALTO = 46;
    let orden = filas.slice();
    const coloca = (ms) => orden.forEach((li, i) => { li.querySelector("b").textContent = i + 1; animate(li, { y: i * ALTO, duration: ms, ease: "outBack(1.2)" }); });
    coloca(0);
    const cambios = [[2, 1], [3, 2], [1, 2], [2, 3]];
    let n = 0;
    const iv = quieto ? 0 : setInterval(() => { const [i, j] = cambios[n++ % cambios.length]; [orden[i], orden[j]] = [orden[j], orden[i]]; coloca(700); }, 2200);
    const aro = $("[data-aro]"), NS = "http://www.w3.org/2000/svg";
    $$(".pto", aro).forEach((p) => p.remove());
    const ptos = [0.02, 0.09, 0.15, 0.31, 0.6].map((a, i) => { const c = document.createElementNS(NS, "circle"); c.setAttribute("r", 3.2); c.setAttribute("class", "pto" + (i === 2 ? " tu" : "")); aro.appendChild(c); return { c, a, v: 1 - i * 0.012 }; });
    const o = { t: 0 };
    const vueltas = animate(o, { t: 1, duration: 12000, loop: true, ease: "linear", onUpdate: () => ptos.forEach((p) => { const ang = (p.a - o.t * p.v) * 2 * Math.PI - Math.PI / 2; const r = 40; p.c.setAttribute("cx", 50 + r * Math.cos(-ang)); p.c.setAttribute("cy", 50 - r * Math.sin(-ang)); }) });
    const paq = animate("[data-paq]", { left: ["0%", "100%"], opacity: [0, 1, 1, 0], duration: 1500, delay: stagger(500), loop: true, ease: "inOutSine" });
    return () => { clearInterval(iv); vueltas.pause(); paq.pause(); };
  };

  // IA: la respuesta se escribe sola
  PAG.ia = () => {
    const p = $("[data-ia]"), txt = p.dataset.txt || (p.dataset.txt = p.textContent);
    const o = { n: 0 };
    const an = animate(o, { n: txt.length, duration: quieto ? 0 : txt.length * 22, delay: 400, ease: "linear", onUpdate: () => (p.textContent = txt.slice(0, Math.round(o.n))) });
    const pdf = animate(".ia-pdf", { y: [30, 0], opacity: [0, 1], delay: quieto ? 0 : txt.length * 22 + 500, duration: 600, ease: "outBack" });
    return () => { an.pause(); pdf.pause(); p.textContent = txt; };
  };

  // ---------- Cambio de pantalla al bajar ----------
  let actual = null, para = null;
  function ve(paso) {
    const id = paso.dataset.pagina;
    if (id === actual) return;
    $$(".nv-paso").forEach((p) => p.classList.toggle("activo", p === paso));
    const col = COLOR(paso.dataset.color);
    escena.style.setProperty("--acento", col);
    tit.textContent = $("h2", paso) ? paso.querySelector(".nv-eti").textContent.replace("Novedad · ", "") : id;
    // El menú: «Historial» sirve también para X-Y
    const m = id === "xy" ? "historial" : id;
    const item = $(`[data-m="${m}"]`);
    $$(".nv-app-menu a").forEach((a) => a.classList.toggle("on", a === item));
    if (item) animate(sel, { y: item.offsetTop - 10, duration: quieto ? 0 : 500, ease: "outBack(1.3)" });
    const viejo = $(".nv-pag.activa"), nuevo = $(`[data-p="${id}"]`);
    if (para) para();
    if (viejo && viejo !== nuevo) { viejo.classList.remove("activa"); animate(viejo, { opacity: 0, duration: 200 }); }
    nuevo.classList.add("activa");
    animate(nuevo, { opacity: [0, 1], y: [quieto ? 0 : 24, 0], scale: [quieto ? 1 : 0.98, 1], duration: 500, ease: "outExpo" });
    actual = id;
    para = PAG[id]();
  }
  const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && ve(e.target)), { rootMargin: "-45% 0px -45% 0px" });
  $$(".nv-paso").forEach((p) => io.observe(p));
  // La app entra desde abajo con un pequeño giro en 3D al llegar a la escena
  if (!quieto) animate(app, { rotateX: [18, 0], y: [80, 0], scale: [0.9, 1], ease: "linear", autoplay: onScroll({ target: escena, enter: "bottom top", leave: "top+=30% top", sync: 0.4 }) });

  // ---------- Bandas: entradas escalonadas ----------
  const entra = (sel, props) => { const el = $(sel); if (!el || quieto) return; [...el.children].forEach((c) => (c.style.opacity = 0)); onScroll({ target: el, enter: "bottom-=15% top", onEnter: () => animate(el.children, props) }); };
  entra("[data-rejilla]", { opacity: [0, 1], y: [40, 0], duration: 700, delay: stagger(70, { grid: [4, 2], from: "first" }), ease: "outExpo" });
  entra("[data-sims]", { opacity: [0, 1], scale: [0.6, 1], duration: 700, delay: stagger(60, { from: "center" }), ease: "outBack(1.6)" });
})();
