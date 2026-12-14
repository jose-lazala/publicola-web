/* Carrusel de la portada de servicios (boceto del 14-dic-2026).
   Tres diapositivas que cambian solas cada 7 segundos, con una línea azul que se llena mientras tanto.
   Al pulsar una flecha (o las teclas ← →) el avance automático se detiene y queda la diapositiva elegida.
   Se pausa con el puntero encima, cuando el carrusel no se ve, con la pestaña oculta y si la persona
   pidió menos movimiento en su equipo. Diseño tomado del boceto que aprobó José. */
(() => {
  // ---------------------------------------------------------------- configuración
  const DURACION_MS = 7000;          // tiempo de cada diapositiva
  const VISIBLE_MINIMO = 0.24;       // fracción del carrusel que debe verse para avanzar
  const UMBRAL_ENTRADA = 0.14;       // fracción visible para animar la entrada de cada sección

  const raiz = document.getElementById("publicola-linea-carrusel");
  if (!raiz) return;
  const carrusel = raiz.querySelector(".pc-hero");
  const controles = raiz.querySelector(".pc-hero-controls");
  const paneles = [...carrusel.querySelectorAll("[data-slide]")];
  const estado = raiz.querySelector("[data-slide-status]");
  const linea = raiz.querySelector("[data-rotation-meter]");
  const menosMovimiento = matchMedia("(prefers-reduced-motion: reduce)");

  let indice = 0;
  let detenido = false;                                // true cuando la persona eligió con las flechas
  let enPantalla = !globalThis.IntersectionObserver;
  let punteroDentro = false;
  let reloj;                                           // temporizador del cambio
  let terminaEn;                                       // momento previsto del cambio
  let restante = DURACION_MS;
  let animacionLinea;

  // Pausa el temporizador y la línea, guardando cuánto falta.
  function pausar() {
    if (reloj === undefined) return;
    clearTimeout(reloj);
    reloj = undefined;
    restante = Math.max(0, terminaEn - performance.now());
    if (animacionLinea) {
      animacionLinea.pause();
      animacionLinea.currentTime = DURACION_MS - restante;
    }
  }

  function detener() {
    detenido = true;
    pausar();
  }

  // Programa el próximo cambio si nada lo impide.
  function programar() {
    if (detenido || menosMovimiento.matches || !enPantalla || punteroDentro || document.hidden) {
      pausar();
      return;
    }
    if (reloj !== undefined) return;
    if (animacionLinea) {
      animacionLinea.play();
    } else {
      animacionLinea = linea?.animate?.(
        [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }],
        { duration: DURACION_MS, easing: "linear", fill: "forwards" }
      );
    }
    terminaEn = performance.now() + restante;
    reloj = setTimeout(() => {
      reloj = undefined;
      restante = DURACION_MS;
      animacionLinea?.cancel();
      animacionLinea = undefined;
      mover(1);
      programar();
    }, restante);
  }

  // Muestra la diapositiva siguiente (paso 1) o la anterior (paso -1).
  function mover(paso) {
    const anterior = paneles[indice];
    anterior.hidden = true;
    anterior.inert = true;
    anterior.classList.remove("pc-changed");
    indice = (indice + paso + paneles.length) % paneles.length;
    const actual = paneles[indice];
    actual.hidden = false;
    actual.inert = false;
    actual.classList.add("pc-changed");
    return actual;
  }

  // Elección con flecha o teclado: se detiene el avance y se anuncia la diapositiva.
  function elegir(paso) {
    detener();
    animacionLinea?.cancel();
    animacionLinea = undefined;
    const titulo = mover(paso).querySelector(".pc-title").textContent.trim();
    if (estado) estado.textContent = `${indice + 1} de ${paneles.length}. ${titulo}`;
  }

  for (const flecha of controles.querySelectorAll("[data-shift]")) {
    flecha.addEventListener("click", () => elegir(Number(flecha.dataset.shift)));
  }
  controles.addEventListener("keydown", evento => {
    if (evento.key !== "ArrowLeft" && evento.key !== "ArrowRight") return;
    evento.preventDefault();
    elegir(evento.key === "ArrowLeft" ? -1 : 1);
  });
  carrusel.addEventListener("pointerenter", evento => {
    if (evento.pointerType === "touch") return;
    punteroDentro = true;
    programar();
  });
  carrusel.addEventListener("pointerleave", () => {
    punteroDentro = false;
    programar();
  });
  // Si la persona entra con el teclado a una diapositiva, no se le cambia debajo.
  carrusel.addEventListener("focusin", detener);
  document.addEventListener("visibilitychange", programar);

  if (globalThis.IntersectionObserver) {
    new IntersectionObserver(([entrada]) => {
      const visible = entrada.intersectionRatio >= VISIBLE_MINIMO;
      if (visible === enPantalla) return;
      enPantalla = visible;
      programar();
    }, { threshold: VISIBLE_MINIMO }).observe(carrusel);
  }

  // Entrada suave de las secciones al bajar (solo si la persona no pidió menos movimiento).
  let observadorEntrada;
  function ajustarMovimiento() {
    const conMovimiento = !menosMovimiento.matches;
    raiz.toggleAttribute("data-motion", conMovimiento);
    observadorEntrada?.disconnect();
    if (conMovimiento && globalThis.IntersectionObserver) {
      observadorEntrada = new IntersectionObserver(entradas => {
        for (const entrada of entradas) {
          if (!entrada.isIntersecting) continue;
          entrada.target.classList.add("pc-appeared");
          observadorEntrada.unobserve(entrada.target);
        }
      }, { threshold: UMBRAL_ENTRADA });
      for (const elemento of raiz.querySelectorAll("[data-enter]:not(.pc-appeared)")) observadorEntrada.observe(elemento);
    }
  }
  ajustarMovimiento();
  programar();
  menosMovimiento.addEventListener("change", () => {
    ajustarMovimiento();
    programar();
  });
})();
