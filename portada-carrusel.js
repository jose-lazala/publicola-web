/* Portada de publicola.com.do (diseño aprobado por José el 15-dic-2026). Tres cosas:
   1. Carrusel de la izquierda (.pc-mensajes): tres mensajes que cambian solos cada 7 segundos, con una línea azul
      que se llena mientras tanto. Al pulsar una flecha (o las teclas ← →) el avance se detiene y queda el mensaje elegido.
      Se pausa con el puntero o el foco dentro de los mensajes, cuando los mensajes no se ven, con la pestaña oculta y
      si la persona pidió menos movimiento. Solo escucha a .pc-mensajes: usar el buscador de la derecha NO lo detiene.
   2. Gráficos del recorrido «Un equipo para cada etapa de tu oferta»: esperan en pausa hasta que se ven, se arman una
      sola vez y se quedan armados (la lista de la etapa 1 se repite sin parar).
   3. Etapa 1: la lista sale de las licitaciones abiertas que ya sirve /api/v1/expedientes/buscar.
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

  // ================================================================ 3. etapa 1: licitaciones abiertas reales
  const etapa = raiz.querySelector(".e1");
  const columna = etapa?.querySelector(".esc-g");
  const lista = etapa?.querySelector("[data-lista-etapa1]");
  if (!etapa || !columna || !lista) return;

  const API = "/api/v1/expedientes/buscar";
  const CLAVE_CACHE = "publicola.portada.etapa1.v1";
  const VIGENCIA_CACHE_MS = 90 * 60 * 1000;   // el resultado se guarda más de una hora: no se busca en cada visita
  const DIAS_MINIMOS = 3;                     // solo licitaciones que cierran dentro de 3 días o más
  const DIA_MS = 24 * 60 * 60 * 1000;
  const POR_RUBRO = 10;                       // resultados que se piden por cada palabra de rubro
  const AMPLIA = 25;                          // resultados de la consulta general (máximo que admite el servidor)

  // Rubros que se reconocen en el nombre de la licitación. Los cuatro primeros son los que pueden formar la pareja
  // «Encaja con tu empresa» (posiciones 3 y 6), en ese orden de prueba; los demás completan las otras cuatro filas.
  const RUBROS = [
    { id: "mobiliario", busca: "mobiliario", pareja: true, re: /mobiliari/i },
    { id: "limpieza", busca: "limpieza", pareja: true, re: /limpieza/i },
    { id: "transporte", busca: "transporte", pareja: true, re: /transporte/i },
    { id: "alimentos", busca: "alimentos", pareja: true, re: /aliment/i },
    { id: "neumaticos", re: /neum[aá]tic|llantas?\b/i },
    { id: "construccion", re: /construcci[oó]n|remodelaci[oó]n|rehabilitaci[oó]n|\bobras?\b/i },
    { id: "medicamentos", re: /medicament|insumos? m[eé]dic|inmunoglobulina|antibi[oó]tic/i },
    { id: "combustible", re: /combustible|gasolina|gasoil|\bgln\b/i },
    { id: "tecnologia", re: /inform[aá]tic|computador|licencias?\b|antenas?\b|software|tecnol[oó]g/i },
    { id: "papeleria", re: /papeler[ií]a|[uú]tiles de oficina|material gastable/i },
    { id: "vehiculos", re: /veh[ií]culo|camioneta|autob[uú]s/i },
    { id: "decoracion", re: /decoraci[oó]n|navide[ñn]/i },
    { id: "mantenimiento", re: /mantenimiento|reparaci[oó]n/i }
  ];
  const MESES = { ene: 0, feb: 1, mar: 2, abr: 3, may: 4, jun: 5, jul: 6, ago: 7, sep: 8, sept: 8, oct: 9, nov: 10, dic: 11 };

  // «18 dic. 2026 · 11:30 a. m.» (hora de Santo Domingo, UTC-4 todo el año) → milisegundos; null si no se entiende.
  function leerCierre(texto) {
    const m = /^(\d{1,2}) ([a-zñ]{3,4})\.? (\d{4}) · (\d{1,2}):(\d{2}) ([ap])\. ?m\.?$/i.exec(String(texto || "").trim());
    if (!m) return null;
    const mes = MESES[m[2].toLowerCase()];
    if (mes === undefined) return null;
    let hora = Number(m[4]) % 12;
    if (m[6].toLowerCase() === "p") hora += 12;
    return Date.UTC(Number(m[3]), mes, Number(m[1]), hora + 4, Number(m[5]));
  }

  const rubroDe = titulo => RUBROS.find(r => r.re.test(titulo))?.id;

  // Convierte la respuesta de la API en candidatos válidos: monto mayor que cero, moneda DOP y cierre legible.
  function candidatos(datos) {
    const tipos = datos?.tipo_compra_por_item || {};
    const salida = [];
    for (const item of datos?.items || []) {
      const monto = Number(item.monto);
      const cierre = leerCierre(item.cierre);
      const rubro = rubroDe(item.titulo || "");
      if (!(monto > 0) || item.moneda !== "DOP" || cierre === null || !rubro) continue;
      if (!item.codigo || !item.titulo || !item.institucion || !tipos[item.codigo]) continue;
      salida.push({ codigo: item.codigo, tipo: tipos[item.codigo], titulo: item.titulo, institucion: item.institucion, monto, cierre, rubro });
    }
    return salida;
  }

  // De los candidatos que todavía cierran a 3 días o más, arma las seis filas: posiciones 3 y 6 del mismo rubro
  // (el primero de la lista de pareja que tenga dos) y las otras cuatro de rubros distintos entre sí y de ese.
  // Devuelve null si no alcanzan los datos.
  function elegirSeis(todos) {
    const limite = Date.now() + DIAS_MINIMOS * DIA_MS;
    const vigentes = todos.filter(c => c.cierre >= limite).sort((a, b) => b.monto - a.monto);
    const porRubro = new Map();
    for (const c of vigentes) {
      if (!porRubro.has(c.rubro)) porRubro.set(c.rubro, []);
      porRubro.get(c.rubro).push(c);
    }
    const pareja = RUBROS.find(r => r.pareja && (porRubro.get(r.id) || []).length >= 2);
    if (!pareja) return null;
    const dos = porRubro.get(pareja.id).slice(0, 2);
    const otras = RUBROS.filter(r => r.id !== pareja.id && porRubro.has(r.id)).slice(0, 4).map(r => porRubro.get(r.id)[0]);
    if (otras.length < 4) return null;
    return [otras[0], otras[1], dos[0], otras[2], otras[3], dos[1]];
  }

  function leerCache() {
    try {
      const guardado = JSON.parse(localStorage.getItem(CLAVE_CACHE));
      if (guardado && Array.isArray(guardado.items) && Date.now() - guardado.cuando < VIGENCIA_CACHE_MS) return guardado.items;
    } catch { /* sin almacenamiento o dato dañado: se consulta de nuevo */ }
    return null;
  }
  function guardarCache(items) {
    try { localStorage.setItem(CLAVE_CACHE, JSON.stringify({ cuando: Date.now(), items })); } catch { /* no es obligatorio */ }
  }

  async function pedir(params) {
    const res = await fetch(`${API}?${new URLSearchParams({ etapa: "abierta", pagina: "1", ...params })}`, { credentials: "omit" });
    if (!res.ok) throw new Error(String(res.status));
    return res.json();
  }

  // Una consulta general y una por cada rubro de pareja, todas a la vez. Si alguna falla, se usa lo que llegó.
  async function traerCandidatos() {
    const consultas = [
      pedir({ q: "", limite: String(AMPLIA) }),
      ...RUBROS.filter(r => r.pareja).map(r => pedir({ q: r.busca, limite: String(POR_RUBRO) }))
    ];
    const respuestas = await Promise.allSettled(consultas);
    if (!respuestas.some(r => r.status === "fulfilled")) throw new Error("sin respuesta");
    const unicos = new Map();
    for (const r of respuestas) {
      if (r.status !== "fulfilled") continue;
      for (const c of candidatos(r.value)) unicos.set(c.codigo, c);
    }
    return [...unicos.values()];
  }

  const formatoMonto = new Intl.NumberFormat("es-DO", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  function nodo(etiqueta, clase, texto) {
    const n = document.createElement(etiqueta);
    if (clase) n.className = clase;
    n.textContent = texto;
    return n;
  }
  function fila(c) {
    const li = document.createElement("li");
    li.append(nodo("span", "ir-categoria", c.tipo), nodo("strong", "", c.titulo),
      nodo("span", "g1-i", c.institucion), nodo("span", "g1-m", `RD$ ${formatoMonto.format(c.monto)}`));
    return li;
  }

  // Muestra la etapa con su lista (las seis filas se repiten para que el giro sea continuo) o, sin datos, solo con su texto.
  function pintar(todos) {
    const seis = elegirSeis(todos);
    if (!seis) return;
    lista.replaceChildren(...seis.map(fila), ...seis.map(fila));
    columna.hidden = false;
    etapa.classList.remove("esc-solo");
  }

  async function cargarEtapa1() {
    let todos = leerCache();
    if (!todos) {
      try {
        todos = await traerCandidatos();
      } catch {
        return;                       // falla la consulta: la etapa queda sin lista, sin avisos de error
      }
      if (todos.length) guardarCache(todos);
    }
    pintar(todos);
  }

  // La consulta empieza cuando la etapa está por aparecer, para no pedir datos a quien no baja hasta ahí.
  if (globalThis.IntersectionObserver) {
    const cerca = new IntersectionObserver(([entrada]) => {
      if (!entrada.isIntersecting) return;
      cerca.disconnect();
      cargarEtapa1();
    }, { rootMargin: "1000px 0px" });
    cerca.observe(etapa);
  } else {
    cargarEtapa1();
  }
})();
