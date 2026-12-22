/* Portada de publicola.com.do (diseño aprobado por José el 15 y el 21-dic-2026). Dos cosas:
   1. Carrusel de la izquierda (.pc-mensajes): tres mensajes que cambian solos cada 7 segundos, con una línea azul
      que se llena mientras tanto. Al pulsar una flecha (o las teclas ← →) el avance se detiene y queda el mensaje elegido.
      Se pausa con el puntero o el foco dentro de los mensajes, cuando los mensajes no se ven, con la pestaña oculta y
      si la persona pidió menos movimiento. Solo escucha a .pc-mensajes: usar el buscador de la derecha NO lo detiene.
   2. Gráficos del recorrido «Un equipo para cada etapa de tu oferta»: esperan en pausa hasta que se ven, se arman una
      sola vez y se quedan armados.
   El buscador «¿Qué vende tu empresa?» tiene su propio programa: portada-buscador.js.
   Sin JavaScript, o con «reducir movimiento», todo se ve completo y quieto. */
(() => {
  // ---------------------------------------------------------------- configuración
  const DURACION_MS = 7000;          // tiempo de cada mensaje
  const VISIBLE_MINIMO = 0.24;       // fracción de los mensajes que debe verse para avanzar
  const VISIBLE_GRAFICO = 0.3;       // fracción de un gráfico que debe verse para armarlo

  const raiz = document.getElementById("publicola-linea-carrusel");
  if (!raiz) return;
  const menosMovimiento = matchMedia("(prefers-reduced-motion: reduce)");

  // ================================================================ 1. carrusel de mensajes
  const zona = raiz.querySelector(".pc-mensajes");
  if (zona) {
    const flechas = zona.querySelector(".pc-slide-arrows");
    const paneles = [...zona.querySelectorAll("[data-slide]")];
    const estado = zona.querySelector("[data-slide-status]");
    const linea = raiz.querySelector("[data-rotation-meter]");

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

    // Muestra el mensaje siguiente (paso 1) o el anterior (paso -1).
    function mover(paso) {
      const anterior = paneles[indice];
      anterior.hidden = true;
      anterior.inert = true;
      indice = (indice + paso + paneles.length) % paneles.length;
      const actual = paneles[indice];
      actual.hidden = false;
      actual.inert = false;
      return actual;
    }

    // Elección con flecha o teclado: se detiene el avance y se anuncia el mensaje.
    function elegir(paso) {
      detener();
      animacionLinea?.cancel();
      animacionLinea = undefined;
      const titulo = mover(paso).querySelector(".pc-title").textContent.trim();
      if (estado) estado.textContent = `${indice + 1} de ${paneles.length}. ${titulo}`;
    }

    for (const flecha of flechas.querySelectorAll("[data-shift]")) {
      flecha.addEventListener("click", () => elegir(Number(flecha.dataset.shift)));
    }
    flechas.addEventListener("keydown", evento => {
      if (evento.key !== "ArrowLeft" && evento.key !== "ArrowRight") return;
      evento.preventDefault();
      elegir(evento.key === "ArrowLeft" ? -1 : 1);
    });
    zona.addEventListener("pointerenter", evento => {
      if (evento.pointerType === "touch") return;
      punteroDentro = true;
      programar();
    });
    zona.addEventListener("pointerleave", () => {
      punteroDentro = false;
      programar();
    });
    // Si la persona entra con el teclado a un mensaje, no se le cambia debajo.
    zona.addEventListener("focusin", detener);
    document.addEventListener("visibilitychange", programar);

    if (globalThis.IntersectionObserver) {
      new IntersectionObserver(([entrada]) => {
        const visible = entrada.intersectionRatio >= VISIBLE_MINIMO;
        if (visible === enPantalla) return;
        enPantalla = visible;
        programar();
      }, { threshold: VISIBLE_MINIMO }).observe(zona);
    }
    menosMovimiento.addEventListener("change", programar);
    programar();
  }

  // ================================================================ 2. gráficos del recorrido
  // Con JavaScript y sin «reducir movimiento», la raíz lleva data-motion (los gráficos se animan) y cada gráfico
  // espera con .quieta hasta que se ve. Una vez visto no vuelve a pausarse.
  const graficos = [...raiz.querySelectorAll(".esc-g, .jn")];
  const vistos = new WeakSet();
  let ojo;
  function ajustarMovimiento() {
    const conMovimiento = !menosMovimiento.matches;
    raiz.toggleAttribute("data-motion", conMovimiento);
    ojo?.disconnect();
    ojo = undefined;
    if (!conMovimiento || !globalThis.IntersectionObserver) {
      for (const grafico of graficos) grafico.classList.remove("quieta");
      return;
    }
    ojo = new IntersectionObserver(entradas => {
      for (const entrada of entradas) {
        if (!entrada.isIntersecting) continue;
        entrada.target.classList.remove("quieta");
        vistos.add(entrada.target);
        ojo.unobserve(entrada.target);
      }
    }, { threshold: VISIBLE_GRAFICO });
    for (const grafico of graficos) {
      if (vistos.has(grafico)) continue;
      grafico.classList.add("quieta");
      ojo.observe(grafico);
    }
  }
  ajustarMovimiento();
  menosMovimiento.addEventListener("change", ajustarMovimiento);
})();
