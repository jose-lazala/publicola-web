/* Buscador de la portada: «¿Qué vende tu empresa?» (diseño aprobado por José el 21-dic-2026).
   1. Al entrar enseña dos licitaciones abiertas, recientes y con tiempo para participar.
   2. Al buscar entiende lo que la gente escribe: quita las palabras de relleno («vendo», «servicios de»), pasa los
      plurales a singular, prueba también otros nombres de lo mismo (muebles → mobiliario, gomas → neumáticos), separa
      lo que va unido con «y» o con comas, y corrige una o dos letras equivocadas si no aparece nada.
      El servidor busca por el comienzo de cada palabra y exige que estén todas; por eso aquí se hacen varias consultas
      a la vez y se unen: primero las que tienen todo lo escrito y lo dicen en el título.
   3. «Quiero participar» cambia el cuadro por un formulario corto con la licitación ya puesta. Lo envía solicitud.js.
   Solo lee /api/v1/expedientes/buscar. Si algo falla, el cuadro lo dice y ofrece escribirnos; nada se queda en blanco. */
(() => {
  "use strict";
  // ---------------------------------------------------------------- configuración
  const API = "/api/v1/expedientes/buscar";
  const POR_CONSULTA = 25;                    // máximo de resultados que entrega el servidor por consulta
  const CONSULTAS_MAXIMO = 5;                 // consultas a la vez por búsqueda, para no cargar el servidor
  const PALABRAS_MAXIMO = 5;
  const FILAS_INICIO = 2;
  const FILAS_BUSQUEDA = 3;
  const FILAS_MAS = 5;
  const ESPERA_MS = 15000;
  const DIA_MS = 24 * 60 * 60 * 1000;
  const HUSO_MS = 4 * 60 * 60 * 1000;         // Santo Domingo: UTC-4 todo el año
  const DIAS_INICIO = 7;                      // las dos del principio cierran dentro de una semana o más
  const DIAS_COMODOS = 3;                     // al buscar, las que cierran antes de 3 días van después
  const CLAVE_CACHE = "publicola.portada.abiertas.v3";
  const VIGENCIA_CACHE_MS = 30 * 60 * 1000;

  const raiz = document.getElementById("publicola-linea-carrusel");
  const cuadro = raiz?.querySelector("[data-buscador]");
  if (!cuadro) return;

  // ================================================================ 1. entender lo que escribió la persona
  // Palabras que no dicen qué se vende. Solo se quitan si queda alguna otra.
  const RELLENO = new Set(("a al algo articulo articulos bien brindo brindamos busco cada como con contratacion contratar contratos comercializo "
    + "comercializamos compra compras cosas cualquier da damos de del dedico dedicamos diferentes distribucion distribuidor "
    + "distribuidora distribuimos diversos doy e el ella ellos empresa empresas en equipo equipos es estado etc fabrica fabricacion "
    + "fabricamos fabricante general generales hace hacemos hago importacion importador importadora importamos la las licitacion licitaciones lo los "
    + "mas material materiales mi mis mio muy negocio nos nosotros nuestra nuestro o ofrece ofrecemos ofrezco otros otras para por prestamos presto producto "
    + "productos que se servicio servicios si soy somos suministramos suministro suministros suplidor suplidora suplidores suplimos suplo tambien "
    + "tenemos tengo tienda tipo tipos toda todas todo todos trabajamos trabajo tu u un una unas unos varias varios vende vendemos "
    + "vender vendo venta ventas y yo").split(" "));

  // Otros nombres con los que las instituciones publican lo mismo. La clave es el comienzo de la palabra escrita, en
  // singular y sin tildes. Elegidos y medidos con las licitaciones abiertas del 21-dic-2026.
  const FAMILIAS = [
    [/^(muebl|mobiliari|silla|butaca|escritori|archivero)/, ["mobiliario", "mueble"]],
    [/^(uniform|ropa|textil|camis|polo|pantalon|vestiment|vestuari|indumentari|costur|confeccion|bordad|sastr)/, ["uniforme", "indumentaria", "poloshirt"]],
    [/^(zapat|calzad|botas?$)/, ["calzado", "zapato"]],
    [/^(imprent|impres|imprim|serigraf|litograf|volant|afich|brochur|banner)/, ["impresion", "impreso", "serigrafia"]],
    [/^(letrer|rotul|valla|senaliz)/, ["letrero", "senalizacion", "impresion"]],
    [/^(comput|informatic|laptop|tecnolog|impresora)/, ["informatico", "computador", "tecnologico"]],
    [/^(softwar|programador|programacion|licencia)/, ["software", "licencia"]],
    [/^(goma|neumatic|llanta)/, ["neumatico"]],
    [/^(vehicul|carro|automovil|jeepet|guagua|autobus|minibus|camioneta)/, ["vehiculo", "camioneta", "autobus"]],
    [/^(repuest|mecanic)/, ["repuesto", "mantenimiento vehiculo", "reparacion vehiculo"]],
    [/^(comida|almuerz|cater|refrigeri|bufet|buffet|picader|desayun|meriend|restaurant)/, ["almuerzo", "catering", "alimentacion", "refrigerio"]],
    [/^(aliment|comestibl|viver|supermercad|colmad|carne|embutid|vegetal|fruta)/, ["alimento", "comestible", "alimenticia"]],
    [/^(construc|ingenier|albanil|contratist|remodel|rehabilit|obra)/, ["construccion", "rehabilitacion", "remodelacion"]],
    [/^(ferreter|herramient|tornill|cement|varill)/, ["ferretero", "materiales construccion", "herramienta"]],
    [/^(electric|bombill|luminari|iluminacion|lampar)/, ["materiales electricos", "lampara", "iluminacion"]],
    [/^(plomer|tuberi|tubo)/, ["plomeria", "tuberia"]],
    [/^(aire|climatiz|refrigeracion)/, ["aire acondicionado", "climatizacion"]],
    [/^(segurid|vigilan|guachiman|guardian)/, ["seguridad vigilancia", "vigilancia"]],
    [/^(camara|cctv|videovigilan|alarma)/, ["camara", "videovigilancia"]],
    [/^(limpi|aseo|conserj|detergent|desinfect|higien)/, ["limpieza", "aseo", "higiene"]],
    [/^(fumig|plaga|desratiz)/, ["fumigacion", "plaga"]],
    [/^(jardin|grama|paisajis|poda)/, ["jardineria", "areas verdes"]],
    [/^(medicin|medicament|farmac)/, ["medicamento", "farmaceutico"]],
    [/^(medic|hospital|clinic|enfermer)/, ["medico", "hospitalario"]],
    [/^(laboratori|reactiv)/, ["laboratorio", "reactivo"]],
    [/^(dent|odont)/, ["odontologico", "dental"]],
    [/^(papel|gastabl|oficina|utiles|lapic|cuadern)/, ["gastable oficina", "papeleria", "utiles oficina"]],
    [/^(event|montaj|fiesta|sonid|audiovisual|tarima|carpa)/, ["montaje", "evento", "audiovisual"]],
    [/^(hotel|salon|hosped|alojam)/, ["salon", "hospedaje", "hotel"]],
    [/^(publicid|marketing|mercade|propagand|prensa|television|radio)/, ["publicidad", "comunicacion digital"]],
    [/^(transport|chofer|mudanza|traslad|acarre|flete)/, ["transporte", "traslado"]],
    [/^(combustibl|gasolin|gasoil|diesel)/, ["combustible", "gasoil"]],
    [/^(capacit|curso|entrenam|diplomad|charla)/, ["capacitacion", "diplomado", "entrenamiento"]],
    [/^(consult|asesor)/, ["consultoria", "asesoria"]],
    [/^(abogad|juridic|notari)/, ["legal", "notario"]],
    [/^(contab|contador|contadur|audit)/, ["auditoria", "contable"]],
    [/^(generador|inversor)/, ["generador electrico", "planta electrica", "inversor"]],
    [/^(solar|fotovolt)/, ["fotovoltaico", "solar"]],
    [/^(telecomunic|internet|telefon)/, ["telecomunicacion", "internet"]],
    [/^(electrodomestic|nevera|estufa|microonda)/, ["electrodomestico", "nevera"]],
    [/^(juguet|regal|canasta)/, ["juguete", "canasta", "bono"]],
    [/^(promocion|souvenir|gorra|mochila|bulto)/, ["promocional", "mochila"]],
    [/^(agricol|agropecuari|semilla|abono|fertiliz)/, ["agricola", "fertilizante", "semilla"]],
    [/^(asfalt|carreter|acera|hormigon|paviment)/, ["asfaltico", "acera", "hormigon"]],
    [/^(puerta|ventana|vidrio|cristal|alumini)/, ["puerta", "ventana", "vidrio"]]
  ];

  // Minúsculas, sin tildes ni signos, igual que hace el servidor.
  const plegar = t => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  // El servidor completa el final de la palabra, así que basta con quitar el plural: «generadores» → «generador».
  function singular(p) {
    if (p.length >= 6 && /[^aeiou]es$/.test(p)) return p.slice(0, -2);
    return p.length >= 5 && /[aeiou]s$/.test(p) ? p.slice(0, -1) : p;
  }
  const esCodigo = t => /^\S+-\S+-\S*\d{2,}\S*$/.test(t.trim());

  // Letras de diferencia entre dos palabras (hasta 2; más que eso, son otra palabra).
  function distancia(a, b) {
    if (Math.abs(a.length - b.length) > 2) return 3;
    let fila = [...Array(b.length + 1).keys()];
    for (let i = 1; i <= a.length; i += 1) {
      const nueva = [i];
      for (let j = 1; j <= b.length; j += 1) {
        nueva[j] = Math.min(fila[j] + 1, nueva[j - 1] + 1, fila[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      fila = nueva;
    }
    return fila[b.length];
  }
  const VOCABULARIO = [...new Set(FAMILIAS.flatMap(([, nombres]) => nombres.flatMap(n => n.split(" "))))];
  // «limpiesa» → «limpieza»; si no se parece a nada conocido, la deja igual.
  function corregir(palabra) {
    if (palabra.length < 5 || FAMILIAS.some(([re]) => re.test(palabra))) return palabra;
    const margen = palabra.length >= 8 ? 2 : 1;
    const cerca = VOCABULARIO.map(v => [distancia(palabra, v), v]).filter(([d]) => d <= margen).sort((a, b) => a[0] - b[0])[0];
    return cerca ? cerca[1] : palabra;
  }

  // De lo escrito a las consultas. Nivel 0: todo lo que escribió la persona; nivel 1: solo la palabra principal.
  // «grupos» guarda, por cada palabra, todos los nombres con que vale; sirve para saber si el título lo dice.
  function planear(texto, conCorreccion = false) {
    if (esCodigo(texto)) return { consultas: [{ q: texto.trim(), nivel: 0 }], grupos: [], palabras: [], tipo: "" };
    const llano = String(texto).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
      .replace(/material(es)? (de |para )?(la )?construccion/g, "ferreteria");
    const tipo = /\bservicios?\b/.test(llano) ? "Servicios" : /\b(producto|material|articulo|suplidor|vend|venta|tienda|fabrica|distribui)/.test(llano) ? "Bienes" : "";
    const consultas = [], grupos = [], todas = [];
    for (const parte of llano.split(/[,;/+&]|\s[yeou]\s/)) {
      const escritas = plegar(parte).split(" ").filter(p => p.length > 1);
      const utiles = escritas.filter(p => !RELLENO.has(p));
      let palabras = (utiles.length || todas.length ? utiles : escritas).slice(0, PALABRAS_MAXIMO).map(singular);
      if (conCorreccion) palabras = palabras.map(corregir);
      if (!palabras.length) continue;
      todas.push(...palabras);
      const propios = palabras.map(p => [p]);
      grupos.push(...propios);
      consultas.push({ q: palabras.join(" "), nivel: 0 });
      const i = palabras.findIndex(p => FAMILIAS.some(([re]) => re.test(p)));
      if (i < 0) continue;
      const nombres = FAMILIAS.find(([re]) => re.test(palabras[i]))[1];
      propios[i].push(...nombres);
      for (const otro of nombres) {
        if (otro.startsWith(palabras[i]) && !otro.includes(" ")) continue;   // ya lo cubre la palabra escrita
        consultas.push({ q: palabras.map((p, j) => (j === i ? otro : p)).join(" "), nivel: 0 });
      }
      if (palabras.length > 1) for (const otro of [...nombres, palabras[i]]) consultas.push({ q: otro, nivel: 1 });
    }
    // Una por parte primero y sin repetir; si hay de los dos niveles, el segundo tiene su sitio asegurado.
    const unicas = consultas.filter((c, i) => consultas.findIndex(x => x.q === c.q) === i);
    const primeras = unicas.filter(c => c.nivel === 0), segundas = unicas.filter(c => c.nivel === 1);
    const cupo = CONSULTAS_MAXIMO - Math.min(2, segundas.length);
    return { consultas: [...primeras.slice(0, cupo), ...segundas].slice(0, CONSULTAS_MAXIMO), grupos, palabras: [...new Set(todas)], tipo };
  }

  // ================================================================ 2. pedir y ordenar
  const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  const NOMBRES_MES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

  // «18 dic. 2026 · 11:30 a. m.» (hora de Santo Domingo) → milisegundos; null si no se entiende.
  function leerCierre(texto) {
    const m = /^(\d{1,2}) ([a-zñ]{3,4})\.? (\d{4}) · (\d{1,2}):(\d{2}) ([ap])\. ?m\.?$/i.exec(String(texto || "").trim());
    if (!m) return null;
    const mes = MESES.indexOf(m[2].toLowerCase().slice(0, 3));
    if (mes < 0) return null;
    const hora = (Number(m[4]) % 12) + (m[6].toLowerCase() === "p" ? 12 : 0);
    return Date.UTC(Number(m[3]), mes, Number(m[1]), hora, Number(m[5])) + HUSO_MS;
  }
  const diaLocal = ms => Math.floor((ms - HUSO_MS) / DIA_MS);
  function textoCierre(ms) {
    if (ms === null) return "Fecha de cierre por publicar";
    const f = new Date(ms - HUSO_MS);
    const h = f.getUTCHours();
    const hora = `${h % 12 || 12}:${String(f.getUTCMinutes()).padStart(2, "0")} ${h < 12 ? "a. m." : "p. m."}`;
    const faltan = diaLocal(ms) - diaLocal(Date.now());
    if (faltan === 0) return `Cierra hoy a las ${hora}`;
    if (faltan === 1) return `Cierra mañana a las ${hora}`;
    const anio = faltan > 300 ? ` de ${f.getUTCFullYear()}` : "";
    return `Cierra el ${f.getUTCDate()} de ${NOMBRES_MES[f.getUTCMonth()]}${anio}`;
  }
  const textoMonto = c => (c.monto > 0 ? `${c.moneda === "USD" ? "US$" : "RD$"}${Math.floor(c.monto).toLocaleString("en-US")}` : "Monto no publicado");

  async function pedir(q, pagina = 1) {
    const corte = new AbortController();
    const reloj = setTimeout(() => corte.abort(), ESPERA_MS);
    try {
      const res = await fetch(`${API}?${new URLSearchParams({ q, etapa: "abierta", pagina, limite: POR_CONSULTA })}`,
        { credentials: "omit", headers: { Accept: "application/json" }, signal: corte.signal });
      if (!res.ok) throw new Error(String(res.status));
      return await res.json();
    } finally {
      clearTimeout(reloj);
    }
  }
  function limpiar(datos) {
    const tipos = datos?.tipo_compra_por_item || {};
    return (datos?.items || []).filter(x => x.codigo && x.titulo).map(x => ({
      codigo: x.codigo, titulo: String(x.titulo).trim(), institucion: x.institucion || "", tipo: tipos[x.codigo] || "",
      monto: Number(x.monto) || 0, moneda: x.moneda, cierre: leerCierre(x.cierre)
    })).filter(c => c.cierre === null || c.cierre > Date.now());
  }
  // Cuántas de las palabras buscadas (o sus otros nombres) aparecen en el título.
  function enTitulo(titulo, grupos) {
    const palabras = plegar(titulo).split(" ");
    const esta = nombre => nombre.split(" ").every(n => palabras.some(p => p.startsWith(singular(n))));
    return grupos.filter(g => g.some(esta)).length;
  }

  // Una búsqueda: guarda sus consultas y por dónde va cada una, para poder pedir más.
  function crearBusqueda(plan) {
    const fuentes = plan.consultas.map(({ q, nivel }) => ({ q, nivel, pagina: 0, total: null }));
    const vistos = new Map();
    async function traer() {
      const pendientes = fuentes.filter(f => f.total === null || f.pagina * POR_CONSULTA < f.total);
      const respuestas = await Promise.allSettled(pendientes.map(f => pedir(f.q, f.pagina + 1)));
      if (!respuestas.some(r => r.status === "fulfilled")) throw new Error("sin respuesta");
      const nuevos = [];
      respuestas.forEach((r, i) => {
        if (r.status !== "fulfilled") { pendientes[i].total ??= 0; return; }
        pendientes[i].pagina += 1;
        pendientes[i].total = Number(r.value.total) || 0;
        for (const c of limpiar(r.value)) {
          if (vistos.has(c.codigo)) continue;            // las consultas van de más a menos exactas: vale la primera
          vistos.set(c.codigo, c);
          const enSuTitulo = enTitulo(c.titulo, plan.grupos);
          nuevos.push({
            ...c, enSuTitulo, puntos: enSuTitulo * 3 + (pendientes[i].nivel === 0 ? 1 : 0) + (plan.tipo && c.tipo === plan.tipo ? 1 : 0),
            justo: c.cierre !== null && c.cierre - Date.now() < DIAS_COMODOS * DIA_MS, orden: nuevos.length
          });
        }
      });
      return nuevos.sort((a, b) => b.puntos - a.puntos || a.justo - b.justo || a.orden - b.orden);
    }
    return {
      traer,
      hayMas: () => fuentes.some(f => f.total === null || f.pagina * POR_CONSULTA < f.total),
      cuantas: () => vistos.size
    };
  }

  // ================================================================ 3. el cuadro
  const $ = s => cuadro.querySelector(s);
  const vistas = { lista: $('[data-vista="lista"]'), formulario: $('[data-vista="formulario"]'), recibida: $('[data-vista="recibida"]') };
  const formulario = $("[data-caja]");
  const casilla = formulario.querySelector("input");
  const chips = [...cuadro.querySelectorAll("[data-busca]")];
  const zona = $("[data-resultados]");
  const encabezado = $("[data-encabezado]");
  const cuenta = $("[data-cuenta]");
  const lista = $("[data-lista]");
  const mas = $("[data-mas]");
  const nada = $("[data-nada]");
  const ENCABEZADO = encabezado.textContent;

  let filas = [];              // licitaciones de la búsqueda en curso, ya ordenadas
  let mostradas = 0;
  let busqueda = null;
  let turno = 0;               // descarta las respuestas que llegan tarde
  let abiertas = 0;
  let inicio = null;           // { filas, total } para volver sin consultar otra vez
  let origen = null;           // el botón que abrió el formulario

  function nodo(etiqueta, clase, texto) {
    const n = document.createElement(etiqueta);
    if (clase) n.className = clase;
    if (texto !== undefined) n.textContent = texto;
    return n;
  }
  function renglonDatos(c) {
    const p = nodo("p", "bv-m");
    p.append(c.monto > 0 ? nodo("b", "", textoMonto(c)) : textoMonto(c), ` · ${textoCierre(c.cierre)}`);
    return p;
  }
  function fila(c, posicion) {
    const li = document.createElement("li");
    li.tabIndex = -1;
    const datos = nodo("div");
    datos.append(nodo("span", "bv-k", c.tipo || "Licitación"), nodo("h3", "", c.titulo), nodo("p", "bv-i", c.institucion), renglonDatos(c));
    datos.querySelector("h3").title = c.titulo;
    const boton = nodo("button", "bv-pedir", "Quiero participar");
    boton.type = "button";
    boton.setAttribute("aria-label", `Quiero participar en ${c.titulo}`);
    boton.dataset.analyticsId = "resultados_participar";
    boton.dataset.analyticsCategory = "contacto";
    boton.dataset.analyticsAction = "click_contact";
    boton.dataset.analyticsLocation = "buscador";
    boton.dataset.analyticsPosition = String(posicion);
    boton.addEventListener("click", () => abrirFormulario(c, boton));
    li.append(datos, boton);
    return li;
  }
  function mostrar(cuantas, enfocar) {
    const nuevas = filas.slice(mostradas, mostradas + cuantas).map((datos, indice) => fila(datos, mostradas + indice + 1));
    lista.append(...nuevas);
    mostradas += nuevas.length;
    mas.hidden = !(mostradas < filas.length || (busqueda && busqueda.hayMas()));
    if (enfocar) nuevas[0]?.focus({ preventScroll: true });
  }
  function limpiarLista() {
    lista.replaceChildren();
    nada.replaceChildren();
    nada.hidden = true;
    mostradas = 0;
    mas.hidden = true;
    encabezado.hidden = false;
    encabezado.textContent = ENCABEZADO;
    zona.removeAttribute("aria-busy");
  }
  function mensaje(texto, vende) {
    limpiarLista();
    encabezado.hidden = true;
    cuenta.textContent = "";
    const boton = nodo("button", "bv-pedir", "Escribirnos");
    boton.type = "button";
    boton.dataset.analyticsId = "buscador_contacto_sin_resultados";
    boton.dataset.analyticsCategory = "contacto";
    boton.dataset.analyticsAction = "click_contact";
    boton.dataset.analyticsLocation = "buscador";
    boton.addEventListener("click", () => {
      const destino = document.getElementById("pc-contacto");
      const campo = destino?.querySelector('[name="vende"]');
      if (campo && vende) campo.value = vende;
      destino?.scrollIntoView({ block: "start" });
      campo?.focus({ preventScroll: true });
    });
    nada.append(nodo("p", "", texto), boton);
    nada.hidden = false;
  }

  // ---------------------------------------------------------------- al entrar
  const conocida = c => FAMILIAS.some(([re]) => plegar(c.titulo).split(" ").some(p => re.test(p)));
  // Hay títulos que la institución escribió sin tildes («contratacion»): se enseñan al buscar, pero no de entrada.
  const bienEscrito = t => !/(cion|sion|sultoria|sesoria|ditoria)(es)?\b/i.test(t) || /[áéíóú]/i.test(t);
  // Dos de las más recientes: con monto, con tiempo para participar, título corto y de distinta institución y tipo.
  function elegirInicio(todas) {
    const minimo = Date.now() + DIAS_INICIO * DIA_MS;
    const buenas = todas.filter(c => c.monto > 0 && c.moneda === "DOP" && c.cierre !== null && c.cierre > minimo && c.tipo
      && c.titulo.length >= 16 && c.titulo.length <= 100 && c.titulo !== c.titulo.toUpperCase() && /^[A-Za-zÁÉÍÓÚÑáéíóúñ]/.test(c.titulo) && bienEscrito(c.titulo));
    const orden = [...buenas.filter(conocida), ...buenas.filter(c => !conocida(c))];
    const primera = orden[0];
    const segunda = orden.find(c => c.institucion !== primera?.institucion && c.tipo !== primera?.tipo)
      || orden.find(c => c.institucion !== primera?.institucion) || orden[1];
    const dos = [primera, segunda].filter(Boolean);
    return dos.length === FILAS_INICIO ? dos : todas.filter(c => c.cierre !== null).slice(0, FILAS_INICIO);
  }
  const leerCache = () => {
    try {
      const g = JSON.parse(localStorage.getItem(CLAVE_CACHE));
      if (g && Date.now() - g.cuando < VIGENCIA_CACHE_MS && g.filas.every(c => c.cierre > Date.now())) return g;
    } catch { /* sin almacenamiento: se consulta de nuevo */ }
    return null;
  };
  const guardarCache = g => { try { localStorage.setItem(CLAVE_CACHE, JSON.stringify({ ...g, cuando: Date.now() })); } catch { /* no es obligatorio */ } };

  // El total del día también alimenta el contador de la etapa 1.
  function anunciarTotal(total) {
    abiertas = total;
    const tira = raiz.querySelector("[data-tira-abiertas]");
    if (!tira || !(total > 0)) return;
    const pasos = [...tira.querySelectorAll("u")];
    pasos.forEach((u, i) => { u.textContent = Math.round((total * i) / (pasos.length - 1)).toLocaleString("en-US"); });
  }
  function pintarInicio() {
    limpiarLista();
    busqueda = null;
    filas = inicio.filas;
    cuenta.textContent = `${inicio.total.toLocaleString("en-US")} abiertas hoy`;
    mostrar(FILAS_INICIO);
    mas.hidden = true;
  }
  async function entrar() {
    const mio = ++turno;
    inicio = leerCache();
    if (!inicio) {
      try {
        const datos = await pedir("");
        inicio = { filas: elegirInicio(limpiar(datos)), total: Number(datos.total) || 0 };
        if (inicio.filas.length === FILAS_INICIO && inicio.total) guardarCache(inicio);
      } catch {
        if (mio === turno) mensaje("No pudimos cargar las licitaciones. Inténtalo en unos minutos o escríbenos.");
        return;
      }
    }
    anunciarTotal(inicio.total);
    if (mio !== turno) return;               // la persona ya buscó algo mientras cargaba
    if (inicio.filas.length) pintarInicio();
    else mensaje("Escribe arriba qué vende tu empresa, o cuéntanoslo y te decimos cómo podemos ayudarte.");
  }

  // ---------------------------------------------------------------- al buscar
  function contar() {
    const n = busqueda.cuantas();
    if (busqueda.hayMas()) return `Más de ${n}`;
    return n === 1 ? "1 encontrada" : `${n} encontradas`;
  }
  function informarBusqueda(outcome) {
    cuadro.dispatchEvent(new CustomEvent("publicola:analytics", {
      bubbles: true, detail: { type: "search", source: "licitaciones", outcome }
    }));
  }
  async function buscar(texto) {
    const escrito = texto.trim();
    for (const c of chips) c.setAttribute("aria-pressed", String(plegar(c.dataset.busca) === plegar(escrito)));
    if (!plegar(escrito)) {
      turno += 1;
      if (inicio?.filas.length) pintarInicio(); else entrar();
      casilla.focus();
      return;
    }
    const mio = ++turno;
    zona.setAttribute("aria-busy", "true");
    cuenta.textContent = "Buscando…";
    encabezado.hidden = false;
    let plan = planear(escrito);
    let nueva = crearBusqueda(plan);
    let encontradas, parecidas = false;
    try {
      encontradas = await nueva.traer();
      if (!encontradas.length) {
        // Nada: puede ser una letra equivocada…
        const corregido = planear(escrito, true);
        if (corregido.palabras.join() !== plan.palabras.join()) {
          plan = corregido;
          nueva = crearBusqueda(plan);
          encontradas = await nueva.traer();
        }
      }
      if (!encontradas.length && plan.palabras.length > 1) {
        // …o que ninguna tiene todas las palabras: se busca cada una por separado y se dice.
        parecidas = true;
        nueva = crearBusqueda({ ...plan, consultas: plan.palabras.map(p => ({ q: p, nivel: 0 })).slice(0, CONSULTAS_MAXIMO) });
        encontradas = await nueva.traer();
      }
    } catch {
      if (mio === turno) {
        informarBusqueda("error");
        mensaje("La búsqueda no respondió. Inténtalo otra vez o escríbenos.", escrito);
      }
      return;
    }
    if (mio !== turno) return;
    informarBusqueda(encontradas.length ? "resultados" : "vacia");
    if (!encontradas.length) {
      mensaje(`Hoy no hay licitaciones abiertas de «${escrito}». Cuéntanos qué vende tu empresa y te decimos cómo podemos ayudarte.`, escrito);
      return;
    }
    limpiarLista();
    busqueda = nueva;
    filas = encontradas;
    // El servidor también busca dentro de los renglones de cada licitación: si el título no lo dice, se avisa.
    if (parecidas) encabezado.textContent = "No hay una igual. Estas se parecen:";
    else if (plan.grupos.length && !filas.some(c => c.enSuTitulo)) encabezado.textContent = "Estas podrían incluir lo que buscas:";
    cuenta.textContent = contar();
    mostrar(FILAS_BUSQUEDA);
  }

  // En celular la lista queda más abajo: se baja el teclado y la página sube la casilla para que se vean los resultados.
  function mostrarResultados() {
    if (!matchMedia("(max-width: 760px)").matches) return;
    casilla.blur();
    if (zona.getBoundingClientRect().top > innerHeight * .45) formulario.scrollIntoView({ block: "start" });
  }
  formulario.addEventListener("submit", e => {
    e.preventDefault();
    buscar(casilla.value);
    if (casilla.value.trim()) mostrarResultados();
  });
  casilla.addEventListener("input", () => { for (const c of chips) c.setAttribute("aria-pressed", "false"); });
  for (const c of chips) c.addEventListener("click", () => { casilla.value = c.dataset.busca; buscar(c.dataset.busca); mostrarResultados(); });
  mas.addEventListener("click", async () => {
    if (filas.length - mostradas < FILAS_MAS && busqueda?.hayMas()) {
      const mio = turno;
      mas.disabled = true;
      try { filas = filas.concat(await busqueda.traer()); } catch { /* se enseñan las que ya había */ }
      mas.disabled = false;
      if (mio !== turno) return;
      cuenta.textContent = contar();
    }
    mostrar(FILAS_MAS, true);
  });

  // ================================================================ 4. «Quiero participar»
  const ficha = $("[data-ficha]");
  const solicitud = vistas.formulario.querySelector("form");
  const MARCA = "participar";                 // paso del historial: «Atrás» vuelve a la lista en vez de salir de la página

  function ver(cual) {
    for (const [nombre, v] of Object.entries(vistas)) v.hidden = nombre !== cual;
    const arriba = cuadro.getBoundingClientRect().top;
    if (arriba < 0 || arriba > innerHeight * .6) cuadro.scrollIntoView({ block: "start" });
  }
  function abrirFormulario(c, boton) {
    origen = boton;
    ficha.replaceChildren(nodo("h3", "", c.titulo), nodo("p", "", c.institucion), renglonDatos(c));
    solicitud.elements.codigo.value = c.codigo;
    solicitud.dataset.titulo = c.titulo;
    ver("formulario");
    vistas.formulario.querySelector("h2").focus({ preventScroll: true });
    try { history.pushState({ publicola: MARCA }, ""); } catch { /* sin historial funciona igual */ }
  }
  function volver() {
    ver("lista");
    origen?.focus({ preventScroll: false });
    origen = null;
  }
  addEventListener("popstate", () => { if (vistas.lista.hidden) volver(); });
  for (const b of cuadro.querySelectorAll("[data-volver]")) {
    b.addEventListener("click", () => (history.state?.publicola === MARCA ? history.back() : volver()));
  }
  // solicitud.js avisa cuando el servidor la recibió.
  solicitud.addEventListener("solicitud:recibida", e => {
    e.preventDefault();
    $("[data-correo-recibido]").textContent = e.detail.correo;
    ver("recibida");
    vistas.recibida.querySelector("h2").focus({ preventScroll: true });
  });

  // Las fechas del ejemplo de las etapas: cuando pase el día, «Cierra el» se vuelve «Cerró el».
  for (const f of raiz.querySelectorAll("[data-cierre]")) {
    if (Date.parse(`${f.dataset.cierre}T23:59:59-04:00`) < Date.now()) f.textContent = f.textContent.replace("Cierra", "Cerró");
  }
  entrar();
})();
