// Brum · web nueva (prueba 2).
// Una ventana real de Brum en el centro. Al bajar, anime.js mueve una línea de tiempo enganchada al scroll:
// la ventana se levanta, se desmonta en capas, suelta el HUD, cambia de pantalla girando, se acerca a un detalle,
// saca piezas de la simulación y acaba en un carrusel con todas las pantallas.
// Todas las imágenes y el vídeo son capturas de la app (código fuente) con datos reales grabados.
(() => {
  const { createTimeline, onScroll, animate, stagger, splitText } = window.anime;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const recorrido = $("[data-recorrido]"), V = $("[data-ventana]"), video = $("[data-video]");
  const cara = (n) => $(`[data-cara="${n}"]`);
  const ANCHO = 1924, ALTO = 1055;           // tamaño de las capturas
  const VIDEO_X = 1600 / 1539;               // píxel lógico de Qt → píxel del vídeo (la ventana medía 1539 × 844)
  const A_1924 = 1924 / 1539;                // píxel lógico de Qt → píxel de la captura

  // ---------- En vivo: el vídeo real y sus piezas, que se dibujan desde el mismo vídeo ----------
  // Sitio de cada pieza dentro de la ventana (px lógicos de Qt, sacados de la app al grabar) y cuánto sale hacia ti al desmontar.
  const PIEZAS_VIVO = [
    { x: 0, y: 3, w: 1539, h: 64, z: 40 },          // cabecera
    { x: 0, y: 67, w: 68, h: 777, z: 110 },         // menú de la izquierda
    { x: 92, y: 126, w: 1423, h: 35, z: 70 },       // simulador y grabación
    { x: 92, y: 182, w: 1423, h: 76, z: 240 },      // delta
    { x: 92, y: 270, w: 1423, h: 76, z: 170 },      // delta de combustible
    { x: 92, y: 407, w: 520, h: 397, z: 290 },      // tiempos y sectores
    { x: 628, y: 407, w: 444, h: 199, z: 380 },     // pedales
    { x: 1072, y: 407, w: 443, h: 199, z: 330 },    // velocidad
    { x: 628, y: 606, w: 444, h: 198, z: 350 },     // volante
    { x: 1072, y: 606, w: 443, h: 198, z: 410 },    // rpm y marcha
  ];
  const caja = $("[data-piezas-vivo]");
  const lienzos = PIEZAS_VIVO.map((p) => {
    const c = document.createElement("canvas");
    c.width = Math.round(p.w * VIDEO_X); c.height = Math.round(p.h * VIDEO_X);
    for (const [k, v] of Object.entries({ x: p.x, y: p.y, w: p.w, h: p.h })) c.style.setProperty("--" + k, v * A_1924);
    caja.appendChild(c);
    return { c, g: c.getContext("2d"), p };
  });
  function pintaPiezas() {
    if (video.readyState >= 2 && +lienzos[0].c.style.opacity > 0) {
      for (const { c, g, p } of lienzos) g.drawImage(video, p.x * VIDEO_X, p.y * VIDEO_X, c.width, c.height, 0, 0, c.width, c.height);
    }
    requestAnimationFrame(pintaPiezas);
  }
  requestAnimationFrame(pintaPiezas);
  new IntersectionObserver(([e]) => (e.isIntersecting ? video.play().catch(() => {}) : video.pause())).observe(recorrido);

  // ---------- El carrusel del final: todas las pantallas ----------
  const MURO = ["vivo", "comp", "micro", "general", "neumaticos", "suspension", "sim", "simfija", "rig", "adel", "clasif", "datos", "tandas", "setup", "inicio", "ejercicios"];
  const anillo = $("[data-anillo]");
  MURO.forEach((n) => { const i = new Image(); i.src = `assets/app/${n}.webp`; i.alt = ""; i.loading = "lazy"; anillo.appendChild(i); });

  // Con «menos movimiento» en el sistema se mantiene: todo lo mueve tu propio scroll, nada se anima solo
  // salvo el vídeo de la app (que ya se para fuera de la vista).

  // ---------- La línea de tiempo enganchada al scroll (10 000 = todo el recorrido) ----------
  let tl = null;
  const CAPITULOS = [700, 2200, 3000, 4600, 5400, 7200, 8400, 10000];   // inicio de cada capítulo
  function construye() {
    if (tl) { tl.revert(); }
    const vw = V.offsetWidth, vh = V.offsetHeight;
    const R = (vw * 0.42 * MURO.length) / (2 * Math.PI) * 1.08;           // radio del carrusel
    $$("img", anillo).forEach((im, i) => (im.style.transform = `rotateY(${(i * 360) / MURO.length}deg) translateZ(${R}px)`));

    tl = createTimeline({
      defaults: { ease: "inOutQuad", duration: 300 },
      autoplay: onScroll({ target: recorrido, enter: { target: "top", container: "top" }, leave: { target: "bottom", container: "bottom" }, sync: 0.12 }),
      onUpdate: (t) => marcaPunto(t.currentTime),
    });

    // Rótulos de cada capítulo: entran desde abajo y se van hacia arriba
    const cap = (n, ini, fin) => {
      const el = $(`[data-cap="${n}"]`);
      tl.add(el, { opacity: [0, 1], translateY: [40, 0], duration: 220, ease: "outQuad" }, ini);
      if (fin) tl.add(el, { opacity: [1, 0], translateY: [0, -40], duration: 180, ease: "inQuad" }, fin - 180);
    };
    // Cambio de pantalla: la ventana gira de canto, se cambia la cara y vuelve
    const gira = (de, a, t) => {
      tl.add(V, { rotateY: [0, 88], duration: 180, ease: "inQuad" }, t)
        .add(cara(de), { opacity: [1, 0], duration: 1 }, t + 180)
        .add(cara(a), { opacity: [0, 1], duration: 1 }, t + 181)
        .add(V, { rotateY: [-88, 0], duration: 220, ease: "outBack(1.2)" }, t + 182);
    };

    // 0 · Portada: la ventana está tumbada y se levanta
    tl.add(V, { rotateX: [62, 0], rotateZ: [-18, 0], scale: [0.66, 1], translateY: [vh * 0.32, 0], translateX: [vw * 0.12, 0], duration: 700, ease: "inOutCubic" }, 0)
      .add("[data-portada]", { opacity: [1, 0], translateY: [0, -160], duration: 450 }, 150)
      .add("[data-baja]", { opacity: [1, 0], duration: 150 }, 0);

    // 1 · En vivo: se desmonta en capas y se vuelve a montar
    cap(1, 700, 2200);
    tl.add(V, { rotateY: [0, -32], rotateX: [0, 16], scale: [1, 0.8], duration: 500, ease: "inOutCubic" }, 950)
      .add(lienzos.map((l) => l.c), { opacity: [0, 1], duration: 60 }, 950)
      .add(video, { opacity: [1, 0.25], duration: 400 }, 1000)
      .add(lienzos.map((l) => l.c), { translateZ: (el, i) => [0, PIEZAS_VIVO[i].z * 1.5], duration: 480, delay: stagger(25), ease: "outCubic" }, 980)
      .add(lienzos.map((l) => l.c), { translateZ: 0, duration: 380, delay: stagger(20, { from: "last" }), ease: "inCubic" }, 1780)
      .add(video, { opacity: 1, duration: 300 }, 1900)
      .add(V, { rotateY: 0, rotateX: 0, scale: 1, duration: 400, ease: "inOutCubic" }, 1800)
      .add(lienzos.map((l) => l.c), { opacity: 0, duration: 40 }, 2200);

    // 2 · HUD: tres piezas salen de la ventana y se quedan flotando alrededor
    cap(2, 2250, 3000);
    const HUD = { delta: [-vw * 0.26, -vh * 0.56, 260], gg: [vw * 0.16, -vh * 0.58, 200], gasolina: [vw * 0.02, vh * 0.52, 320] };
    tl.add(V, { scale: [1, 0.6], rotateX: [0, 10], duration: 350 }, 2250);
    for (const [k, [x, y, z]] of Object.entries(HUD)) {
      const el = $(`[data-hud="${k}"]`);
      tl.add(el, { opacity: [0, 1], translateX: [0, x], translateY: [0, y], translateZ: [-200, z], scale: [0.3, 1.3], rotateY: [-60, 0], duration: 420, ease: "outBack(1.1)" }, 2330)
        .add(el, { opacity: 0, translateZ: z + 700, duration: 220, ease: "inQuad" }, 2820);
    }
    tl.add(V, { scale: 1, rotateX: 0, duration: 250 }, 2800);

    // 3 · Telemetría: gira a Historial › Comparador, se inclina y despega el delta; entra la tabla de microsectores
    gira("vivo", "comp", 3000);
    cap(3, 3100, 4600);
    tl.add(V, { rotateX: [0, 22], rotateY: [0, -14], scale: [1, 0.84], duration: 400, ease: "inOutCubic" }, 3500)
      .add('[data-pz="comp-tramos"]', { translateZ: [0, 320], duration: 400, ease: "outBack(1.3)" }, 3560)
      .add('[data-pz="comp-delta"]', { translateZ: [0, 230], scale: [1, 1.06], duration: 400, ease: "outBack(1.3)" }, 3600)
      .add('[data-pz="comp-vel"]', { translateZ: [0, 120], duration: 400, ease: "outBack(1.3)" }, 3640)
      .add('[data-suelta="micro"]', { opacity: [0, 1], translateY: [vh * 0.9, vh * 0.16], translateZ: [100, 380], rotateX: [-35, 0], duration: 360, ease: "outCubic" }, 4000)
      .add('[data-suelta="micro"]', { opacity: 0, translateZ: 900, duration: 200 }, 4380)
      .add('[data-pz^="comp-"]', { translateZ: 0, scale: 1, duration: 220 }, 4380)
      .add(V, { rotateX: 0, rotateY: 0, scale: 1, duration: 220 }, 4380);

    // 4 · Asistente IA: el panel entra por la derecha y se despega un poco
    gira("comp", "general", 4600);
    cap(4, 4700, 5400);
    tl.add(V, { rotateY: [0, 16], duration: 300 }, 4950)
      .add('[data-pz="ia"]', { translateX: ["110%", "0%"], opacity: [0, 1], duration: 300, ease: "outCubic" }, 5000)
      .add('[data-pz="ia"]', { translateZ: [0, 160], duration: 220, ease: "outBack(1.4)" }, 5180)
      .add(V, { rotateY: 0, duration: 200 }, 5390);

    // 5 · Simulación: gira a Simulación y las gráficas del resultado salen en abanico
    gira("general", "sim", 5600);
    cap(5, 5700, 7200);
    tl.add(V, { translateX: [0, -vw * 0.26], rotateY: [0, 30], scale: [1, 0.66], duration: 420, ease: "inOutCubic" }, 6050);
    const SIM = [["sim-cab", -0.34, 300], ["sim-vel", -0.12, 260], ["sim-pedales", 0.14, 220], ["sim-ruedas", 0.36, 180]];
    SIM.forEach(([n, fy, z], i) => tl.add(`[data-suelta="${n}"]`, {
      opacity: [0, 1], translateX: [-(vw * 0.26), vw * 0.2], translateY: [0, vh * fy * 1.6],
      translateZ: [0, z], rotateY: [30, -14], scale: [0.3, 0.8], duration: 420, ease: "outCubic" }, 6150 + i * 70));
    tl.add('[data-suelta="sim-mapa"]', { opacity: [0, 1], translateX: [0, -(vw * 0.02)], translateY: [0, -(vh * 0.42)],
      translateZ: [0, 420], rotate: [-200, 0], scale: [0.2, 1.25], duration: 500, ease: "outBack(1.2)" }, 6350)
      .add('[data-suelta^="sim-"]', { opacity: 0, translateZ: -400, duration: 260, delay: stagger(30), ease: "inQuad" }, 6850)
      .add(V, { translateX: 0, rotateY: 0, scale: 1, duration: 300 }, 6900);

    // 6 · Carrera y setup: la tarjeta de gasolina se despega y entra la calculadora de presiones
    gira("sim", "clasif", 7250);
    cap(6, 7350, 8400);
    tl.add(V, { rotateX: [0, 14], rotateY: [0, 20], scale: [1, 0.88], duration: 350 }, 7650)
      .add('[data-pz="clasif"]', { translateZ: [0, 260], scale: [1, 1.04], duration: 350, ease: "outBack(1.4)" }, 7700)
      .add('[data-suelta="presiones"]', { opacity: [0, 1], translateX: [-(vw * 0.6), vw * 0.08], translateY: [vh * 0.7, vh * 0.12],
        translateZ: [0, 360], rotateY: [-40, 20], rotateX: [0, 14], scale: [0.5, 0.7], duration: 420, ease: "outCubic" }, 7850)
      .add('[data-suelta="presiones"]', { opacity: 0, translateZ: 900, duration: 200 }, 8250)
      .add('[data-pz="clasif"]', { translateZ: 0, scale: 1, duration: 200 }, 8250)
      .add(V, { rotateX: 0, rotateY: 0, scale: 1, duration: 200 }, 8250);

    // 7 · Final: la ventana se encoge y aparecen todas las pantallas en un carrusel que gira con el scroll
    const desvio = parseFloat(getComputedStyle($(".mundo")).left) || 0;
    tl.add(".mundo", { translateX: [0, -desvio], duration: 350 }, 8450)
      .add(V, { scale: [1, 0.3], opacity: [1, 0], translateZ: [0, -600], duration: 350, ease: "inCubic" }, 8450)
      .add(anillo, { translateZ: [-R * 2.4, -R * 1.25], rotateX: [-14, -8], duration: 500, ease: "outCubic" }, 8500)
      .add($$("img", anillo), { opacity: [0, 1], duration: 250, delay: stagger(18) }, 8550)
      .add(anillo, { rotateY: [0, -300], duration: 1450, ease: "linear" }, 8550);
    cap(7, 9300, 0);
  }

  // Puntos de la derecha y menú: en qué capítulo estás
  const puntos = $$("[data-puntos] li");
  function marcaPunto(t) {
    const n = CAPITULOS.findIndex((c, i) => t >= c && t < (CAPITULOS[i + 1] ?? 1e9));
    puntos.forEach((p, i) => p.classList.toggle("on", i === n));
  }
  $$("[data-ir]").forEach((a) => a.addEventListener("click", (e) => {
    e.preventDefault();
    const t = CAPITULOS[+a.dataset.ir - 1] + 150;
    const alto = recorrido.offsetHeight - innerHeight;
    scrollTo({ top: recorrido.offsetTop + (t / 10000) * alto, behavior: "smooth" });
  }));

  construye();
  let espera;
  addEventListener("resize", () => { clearTimeout(espera); espera = setTimeout(construye, 250); });

  // ---------- Bandas de después ----------
  $$("[data-trocea]").forEach((el) => {
    const { chars } = splitText(el, { chars: { class: "ch" } });
    chars.forEach((c) => (c.style.opacity = 0));
    onScroll({ target: el, enter: { target: "top", container: "bottom-=15%" }, onEnter: () => animate(chars, { opacity: [0, 1], translateY: ["60%", "0%"], rotate: [10, 0], duration: 700, delay: stagger(24), ease: "outBack(1.4)" }) });
  });
  const sims = $("[data-sims]");
  [...sims.children].forEach((c) => (c.style.opacity = 0));
  onScroll({ target: sims, enter: { target: "top", container: "bottom-=10%" }, onEnter: () => animate(sims.children, { opacity: [0, 1], scale: [0.6, 1], duration: 700, delay: stagger(60, { from: "center" }), ease: "outBack(1.6)" }) });
})();
