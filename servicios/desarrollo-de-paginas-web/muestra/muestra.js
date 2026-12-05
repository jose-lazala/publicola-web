import {paletas, sectores, fotos, consultasDeCompra, textosDeOferta} from "./catalogo.js?v=20261204catalogos";
import {crearBuscador, indexar, mismoNombre} from "./buscador.js?v=20261204planes";
import {conectarEnvio, decodificarDiseno, enlaceDelDiseno} from "./envio-muestra.js?v=20261205web";
import {dinero, planesWeb, normalizarPlan, omitidasPorDefecto, seccionDisponible, esSeccionOpcional} from "./planes-web.js?v=20261205web";
import {articulos} from "./contenido-planes.js?v=20261205web";
import {conectarCatalogo, fichasDeMuestra, precioValido} from "./catalogo-planes.js?v=20261205web";
import {conectarSolicitudes} from "./solicitudes-muestra.js?v=20261205web";
import {conectarTarjeta} from "./tarjeta-muestra.js?v=20261205web";

const root = document.getElementById("muestra-web-publicola");
const q = selector => root.querySelector(selector);
const all = selector => [...root.querySelectorAll(selector)];
const form = q("#pw-config");
const fields = form.elements;
const panelSolicitud = q(".pw-request");
const portadasNoDisponibles = new Set();
let actividad = "otra";
let actividadPropia = "";
let miPerfil = null;
let pagina = "inicio";
let paginaAlGenerar = "inicio";
let sinFotoCompartida = false;

const planInicial = new URLSearchParams(location.search).get("plan");
const selectorPlan = q("[data-plan-demo]");
const opcionesDeSeccion = all("[data-seccion-opcional]");
const omitidasPorPlan = new Map(Object.keys(planesWeb).map(plan => [plan, new Set(omitidasPorDefecto(plan))]));
const ayuda = q("[data-help]");
const chatDemo = q("#pw-chat-demo");
const editor = q("#pw-edit-item");
const editorPrecio = q("#pw-edit-price");
const editorAgotado = q("#pw-edit-stock");
let planActual = normalizarPlan(planInicial) || "esencial";
let ajustes = new Map();
let fichasActuales = [];

for (let index = 1; index <= 3; index++) {
  const fila = document.createElement("fieldset");
  fila.className = "pw-own-item";
  fila.innerHTML = '<legend>Artículo ' + index + '</legend>' +
    '<label class="pw-field">Nombre<input data-own-name maxlength="180" autocomplete="off"></label>' +
    '<label class="pw-field">Unidad<input data-own-unit maxlength="28" placeholder="galón, unidad, visita…"></label>' +
    '<label class="pw-field">Precio (RD$)<input data-own-price type="number" min="0" max="999999.99" step="0.01" inputmode="decimal"></label>';
  q("[data-own-items]").append(fila);
}

const camposPropios = all(".pw-own-item").map(fila => ({
  nombre:fila.querySelector("[data-own-name]"),
  unidad:fila.querySelector("[data-own-unit]"),
  precio:fila.querySelector("[data-own-price]")
}));
const catalogo = conectarCatalogo(root, {
  mostrarCatalogo(conservarEnlace) {
    paginaDeMuestra("servicios", false);
    if (!conservarEnlace) recordarVista("muestra");
  },
  enlaceDeFicha: clave => enlaceDelDiseno(perfilCompartido(), clave).href,
  alCambiar: () => solicitudes.actualizarSeleccion()
});
const solicitudes = conectarSolicitudes(root, catalogo, marcaActual, () => {
  paginaDeMuestra("contacto", false);
  recordarVista("muestra");
}, () => {
  mostrarChat(false);
  paginaDeMuestra("servicios", true);
  recordarVista("muestra");
});
conectarTarjeta(root, marcaActual);

for (const [clave, nombre] of [["grafito","Grafito y ámbar"],["arcilla","Arcilla y lino"]]) {
  fields.paleta.add(new Option(nombre,clave),fields.paleta.querySelector('[value="propia"]'));
}


const valido = (obj, key) => Object.hasOwn(obj, key);
const color = (value, fallback) => /^#[a-f\d]{6}$/i.test(value) ? value : fallback;
const limitar = (s, n) => typeof s === "string" ? s.slice(0, n) : "";
const limpio = s => s.trim().replace(/\s+/g, " ");
const omitidas = () => omitidasPorPlan.get(planActual);
const leerPrecio = campo => campo.value ? Math.round(campo.valueAsNumber * 100) : null;

function listaPropia() {
  return camposPropios.filter(item => limpio(item.nombre.value)).map(item => {
    const precio = leerPrecio(item.precio);
    return {nombre:limpio(item.nombre.value), unidad:limpio(item.unidad.value), precioFijo:precioValido(precio) ? precio : null};
  });
}
function rgb(hex) { return [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)); }
function mezcla(a, b, peso) {
  const fin = rgb(b);
  return "#" + rgb(a).map((c, i) => Math.round(c * (1 - peso) + fin[i] * peso).toString(16).padStart(2,"0")).join("");
}
function luminancia(hex) {
  const c = rgb(hex).map(v => v / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
  return c[0] * .2126 + c[1] * .7152 + c[2] * .0722;
}
function tinta(fondo) {
  const l = luminancia(fondo);
  return (l + .05) / .05 > 1.05 / (l + .05) ? "#000000" : "#ffffff";
}
function seleccion() {
  const elegidos = listaPropia();
  const propia = actividad === "otra";
  const nombre = limpio(fields.nombre.value) || "Tu empresa";
  let sector = sectores[actividad] || sectores.otra;
  if (actividad === "comercio" && (!mismoNombre(nombre,sectores.comercio.empresa) || elegidos.length)) {
    sector = {...sector, titular:"Prepara tu próximo pedido.", intro:"recibimos tu lista de productos y preparamos una cotización según las cantidades que necesitas.",
      consultas:!elegidos.length, encabezado:elegidos.length ? "Líneas de productos" : "Opciones de compra", servicios:consultasDeCompra};
  }
  const etiquetaActividad = propia ? limpio(actividadPropia) || "Tu actividad" : sector.nombre;
  const colores = paletas[fields.paleta.value] || [color(fields.principal.value,"#13475a"), color(fields.acento.value,"#efd59e")];
  const propios = elegidos.map(item => ({...item, unidad:item.unidad || (sector.catalogo ? "unidad" : "servicio")}));
  const servicios = propios.length ? propios.map(({nombre}) => {
    const referencia = sector.servicios.find(([label]) => mismoNombre(label, nombre));
    return [nombre, referencia ? referencia[1] : sector.catalogo ? "Consulta las opciones disponibles y solicita precios para la cantidad que necesitas." : "Consulta qué incluye y solicita una propuesta para tu empresa."];
  }) : sector.servicios;
  return {sector, nombre, actividad:etiquetaActividad, colores, servicios, propios, titular: propia ? nombre : sector.titular};
}
function llenar(select, value) {all(select).forEach(el => {el.textContent = value;});}
const camposContacto = ["direccion", "telefono", "correo", "cobertura"];

function leerContacto() {
  return Object.fromEntries(camposContacto.map(campo => [campo, limpio(fields[campo].value)]));
}

function cargarContacto(valores) {
  for (const campo of camposContacto) fields[campo].value = limitar(valores?.[campo], fields[campo].maxLength);
}

function contactoDeMuestra() {
  const datos = leerContacto();
  const deEjemplo = !datos.direccion && !datos.telefono && !datos.correo;
  for (const campo of camposContacto) {
    if (deEjemplo || campo === "cobertura") datos[campo] ||= fields[campo].placeholder;
  }
  return {...datos, deEjemplo};
}

function mostrarContacto() {
  const datos = contactoDeMuestra();
  q("[data-example-contact]").hidden = !datos.deEjemplo;
  q('[data-contacto="direccion"]').hidden = !datos.direccion;
  q('[data-contacto="telefono"]').hidden = !datos.telefono;
  q("[data-address-value]").textContent = datos.direccion;
  q("[data-phone-value]").textContent = datos.telefono;
  q("[data-email-value]").textContent = datos.correo;
  q("[data-coverage]").textContent = "Atendemos en " + datos.cobertura + ".";
}


function mostrarCotizacionPorWhatsApp(destino = "contacto") {
  const datos = seleccion();
  const [opcion] = q("#pw-interest").selectedOptions;
  const articulo = opcion?.value ? opcion.textContent : "";
  const consulta = articulo ? "Me interesa «" + articulo + "»." : "Quisiera más información.";
  const pregunta = datos.sector.propiedades
    ? "¿Me indican las condiciones y cómo puedo visitar la propiedad?"
    : "¿Me indican precio y disponibilidad?";
  const vista = q('[data-site-view="' + destino + '"] [data-chat-status]');
  vista.hidden = false;
  vista.textContent = "Mensaje de muestra para WhatsApp\nHola, " + datos.nombre + ". " + consulta + " " + pregunta;
  if (destino === "servicios") vista.scrollIntoView({block:"nearest"});
}
function tieneSeccion(seccion) {
  return seccionDisponible(planActual, seccion) && !omitidas().has(seccion);
}

function seccionesElegidas() {
  return all(".pw-site-nav [data-page]").filter(enlace => tieneSeccion(enlace.dataset.page));
}

function aplicarSecciones() {
  const nombre = fields.cuarta.value === "trabajos" ? "Trabajos realizados" : "Quiénes somos";
  q('.pw-site-nav [data-page="nosotros"]').textContent = nombre;
  q("#pw-nosotros-titulo").textContent = nombre;
  q("[data-about-option]").textContent = nombre;
  const enlaces = all(".pw-site-nav [data-page]");
  const maximo = planesWeb[planActual].secciones;
  for (const enlace of enlaces) enlace.hidden = !tieneSeccion(enlace.dataset.page);

  const submenu = q("[data-site-more]");
  submenu.hidden = !submenu.querySelector("[data-page]:not([hidden])");
  if (submenu.hidden) submenu.open = false;

  for (const opcion of opcionesDeSeccion) {
    const seccion = opcion.dataset.seccionOpcional;
    opcion.closest("label").hidden = !seccionDisponible(planActual, seccion);
    opcion.checked = tieneSeccion(seccion);
  }
  const vecesElegidas = seccionesElegidas().length;
  q(".pw-choose-sections").hidden = false;
  q("[data-section-count]").textContent = "Hasta " + maximo + " secciones";
  q("#pw-picked-sections").textContent = vecesElegidas + " de " + maximo + " secciones elegidas.";
  q("[data-faq-in-contact]").hidden = tieneSeccion("preguntas");
  q("[data-about-choice]").hidden = !tieneSeccion("nosotros");
}

function fijarPlan(plan) {
  planActual = plan;
  root.dataset.plan = plan;
  selectorPlan.value = plan;
  const botonNosotros = q('.pw-site-nav [data-page="nosotros"]');
  if (plan !== "inteligente") {
    q('.pw-site-nav [data-page="contacto"]').after(botonNosotros);
  } else {
    q('[data-site-more] [data-page="recursos"]').before(botonNosotros);
  }
  aplicarSecciones();
  q("[data-site-more]").open = false;
  const avanzado = planActual !== "esencial";
  q("[data-catalog-request]").hidden = avanzado;
  q("#pw-catalog-editor").hidden = !avanzado;
  q("[data-business-card]").hidden = !avanzado;
  q("[data-owner]").hidden = plan !== "inteligente";
  ayuda.hidden = plan !== "inteligente";
  q(".pw-hero").classList.toggle("pw-hero-avanzada", avanzado);
  mostrarChat(false);
}


const cierresDelBlog = {
  comercial: "Reúne todo en una sola solicitud e indica qué opciones quieres comparar. Así podremos preparar una cotización para tu caso.",
  inteligente: "Empieza con lo que ya sabes y señala lo que te falta confirmar. Es una forma sencilla de pedir ayuda y avanzar con la consulta."
};

function actualizarBlog() {
  const [tituloProfesional, tituloInteligente, texto] = articulos[actividad] || articulos.otra;
  const incluido = seccionDisponible(planActual, "blog");
  const titulo = planActual === "inteligente" ? tituloInteligente : tituloProfesional;
  q("[data-blog-title]").textContent = incluido ? titulo : "";
  q("[data-blog-lead]").textContent = incluido ? texto : "";
  q("[data-blog-close]").textContent = incluido ? cierresDelBlog[planActual] : "";

  const portada = q("[data-page-cover]");
  const foto = q("[data-blog-photo]");
  const tienePortada = incluido && !q(".pw-cover").hidden && Boolean(portada.dataset.foto);
  q("[data-blog-figure]").hidden = !tienePortada;
  if (tienePortada && foto.dataset.foto !== portada.dataset.foto) {
    foto.dataset.foto = portada.dataset.foto;
    foto.alt = portada.alt;
    foto.src = portada.src;
  } else if (!tienePortada) {
    delete foto.dataset.foto;
    foto.alt = "";
    foto.removeAttribute("src");
  }
}

function colocarAyuda() {
  const ancla = q(`[data-site-view="${pagina}"] [data-help-slot]`);
  if (ayuda.parentElement !== ancla) ancla.append(ayuda);
}

function mostrarChat(abierto) {
  chatDemo.hidden = !abierto;
  q("[data-chat-toggle]").setAttribute("aria-expanded", String(abierto));
}

function aplicarPortada() {
  const clave = sectores[actividad]?.foto;
  const imagen = clave && !sinFotoCompartida && !portadasNoDisponibles.has(clave) && fotos[clave];
  q(".pw-cover").hidden = !imagen;
  q("[data-form-banner]").hidden = !imagen;
  q(".pw-hero").classList.toggle("pw-has-cover",Boolean(imagen));
  q('[data-site-view="inicio"]').setAttribute("aria-labelledby",imagen ? "pw-banner-name" : "pw-hero");
  const lugar = imagen ? q("[data-catalog-request]") : q(".pw-hero");
  if (panelSolicitud.parentNode !== lugar) lugar.append(panelSolicitud);
  q("[data-catalog-cta]").hidden = Boolean(imagen);
  for (const nodo of all("[data-page-cover], [data-form-cover]")) {
    if (imagen && nodo.dataset.foto !== clave) {
      nodo.dataset.foto = clave;
      nodo.alt = imagen.alt;
      nodo.src = imagen.src;
    } else if (!imagen) {
      delete nodo.dataset.foto;
      nodo.alt = "";
      nodo.removeAttribute("src");
    }
  }
  actualizarBlog();
}
q("[data-page-cover]").addEventListener("error",evento => {
  const clave = evento.target.dataset.foto;
  if (!clave || !valido(fotos,clave)) return;
  portadasNoDisponibles.add(clave);
  aplicarPortada();
});
function aplicarIdentidad() {
  const datos = seleccion();
  aplicarPortada();
  mostrarContacto();
  const [principal, acento] = datos.colores;
  const palabras = datos.nombre.match(/[\p{L}\p{N}]+/gu) || [datos.nombre];
  const iniciales = palabras.slice(0,2).map(s => Array.from(s)[0]).join("").toLocaleUpperCase("es");
  const colores = {"--pw-brand": principal, "--pw-onbrand": tinta(principal), "--pw-accent": acento, "--pw-onaccent": tinta(acento),
    "--pw-ink": mezcla(principal,"#0e1b21",.80), "--pw-wash": mezcla(principal,"#ffffff",.94), "--pw-line": mezcla(principal,"#ffffff",.76)};
  Object.entries(colores).forEach(([k,v]) => root.style.setProperty(k,v));
  llenar("[data-company]",datos.nombre);
  q("[data-red-status]").hidden = true;
  llenar("[data-initials]",iniciales);
  llenar("[data-hero]",datos.titular);
  llenar("[data-sector-label]",datos.actividad);
  all("[data-sector-label]").forEach(el => {el.hidden = datos.titular === datos.actividad;});
  llenar("[data-services-heading]",datos.sector.encabezado);
  llenar("[data-invite]",datos.sector.invitacion);
  llenar("[data-intake]",datos.sector.solicitud);
  const {catalogo, consultas, propiedades} = datos.sector;
  const tipo = propiedades ? "propiedades" : catalogo ? "catalogo" : "servicios";
  const textos = consultas && planActual === "esencial" ? textosDeOferta.pedidos : textosDeOferta[tipo];
  q(".pw-site").dataset.tipoOferta = tipo;
  llenar("[data-services-intro]",textos.introduccion);
  llenar("[data-offer-name]",textos.nombre);
  if (actividad === "otra" && !actividadPropia) {
    q(".pw-choose-sections [data-offer-name]").textContent = "Catálogo o Servicios";
  }
  llenar("[data-offer-title]",textos.titulo || textos.nombre);
  llenar("[data-explore]",textos.enlace);
  const limite = planesWeb[planActual].fichas;
  llenar("[data-limit]","Muestra · hasta " + limite + (propiedades ? " propiedades" : catalogo ? " productos" : " servicios"));
  llenar("[data-interest-prompt]",textos.pregunta);
  llenar("[data-interest-label]",textos.interes);
  llenar("[data-request-title]","Pide una cotización");
  const accion = datos.sector.citas ? "Solicitar información" : datos.sector.cotizar;
  llenar("[data-request-action]",accion);
  llenar("[data-demo-action]","Probar solicitud de cotización");
  all("[data-quote='']").forEach(b => {b.textContent = accion;});
  const propios = datos.propios;
  const listado = new Intl.ListFormat("es").format(propios.map(item => item.nombre));
  const presentacion = propios.length
    ? catalogo ? "te ofrecemos " + listado + ". Indícanos qué productos buscas y en qué cantidad."
      : "te ofrecemos " + listado + ". Escríbenos para conocer los detalles."
    : datos.sector.intro;
  llenar("[data-intro]","En " + datos.nombre + " " + presentacion);
  q("#pw-colors").hidden = fields.paleta.value !== "propia";
  actualizarEditor(datos);
  return datos;
}
function fichasConCambios(datos) {
  return fichasDeMuestra(actividad, datos).map(item => ({...item, ...ajustes.get(item.clave)}));
}

function aplicarCamposEditor(lista) {
  const articulo = lista.find(item => item.clave === editor.value);
  if (!articulo) return;
  editorPrecio.value = articulo.precioFijo === null ? "" : String(articulo.precioFijo / 100);
  editorAgotado.checked = Boolean(articulo.agotado);
}

function actualizarEditor(datos = seleccion(), forzar = false) {
  if (planActual === "esencial") return;
  const lista = fichasConCambios(datos);
  const clave = editor.value;
  const firma = JSON.stringify(lista.map(({clave, nombre, precioFijo, agotado}) => [clave, nombre, precioFijo, agotado]));
  if (!forzar && firma === editor.dataset.fichas) return;
  editor.dataset.fichas = firma;
  editor.replaceChildren(...lista.map(item => new Option(item.nombre, item.clave)));
  if (lista.some(item => item.clave === clave)) editor.value = clave;
  aplicarCamposEditor(lista);
}

function dibujarTrabajos(datos) {
  const proyectos = {
    ferreteria: [
      ["Materiales para renovar un local", "Preparamos el pedido de pintura, rodillos y herramientas para completar los acabados de un local comercial."],
      ["Insumos para mantenimiento residencial", "Surtimos fijaciones, herramientas y materiales para renovar varias áreas de un residencial."]
    ],
    limpieza: [
      ["Limpieza de una oficina antes de abrir", "Hicimos una jornada de limpieza de pisos, cristales y áreas de trabajo antes de la apertura."],
      ["Entrega de un local remodelado", "Retiramos polvo de obra y acondicionamos pisos y superficies para la entrega del local."]
    ]
  };
  const casos = proyectos[actividad] || datos.servicios.slice(0, 2).map(([nombre, descripcion]) => [
    nombre, "Trabajo de muestra de " + datos.nombre + ". " + descripcion
  ]);
  if (casos.length === 1) {
    casos.push(["Segundo trabajo de muestra", "Atención para otro cliente que solicitó " + casos[0][0].toLocaleLowerCase("es") + "."]);
  }
  q("[data-about-story]").hidden = fields.cuarta.value === "trabajos";
  const panel = q("[data-projects]");
  panel.hidden = fields.cuarta.value !== "trabajos";
  panel.replaceChildren(...casos.map(([titulo, descripcion]) => {
    const tarjeta = document.createElement("article");
    tarjeta.className = "pw-resource";
    const h = document.createElement("h3");
    h.textContent = titulo;
    const p = document.createElement("p");
    p.textContent = descripcion;
    tarjeta.append(h, p);
    return tarjeta;
  }));
}

function dibujarServicios(datos) {
  fichasActuales = fichasConCambios(datos);
  solicitudes.cambiarNegocio();
  const fichas = catalogo.actualizar(datos, planActual, fichasActuales, catalogo.modalidad());
  const variasLineas = planActual !== "esencial" && datos.sector.catalogo && !datos.sector.consultas;
  const general = variasLineas ? "Pedido con varios productos" : "Consulta general";
  const interes = q("#pw-interest");
  const anterior = interes.value;
  const opcionesDeOferta = () => fichas.filter(item => !item.agotado).map(({nombre, clave}) => new Option(nombre, clave));
  interes.replaceChildren(new Option(general,""), ...opcionesDeOferta());
  if ([...interes.options].some(opcion => opcion.value === anterior)) interes.value = anterior;
  q("#pw-hero-interest").replaceChildren(...opcionesDeOferta(), new Option(general,""));
  q("[data-about-services]").replaceChildren(...datos.servicios.map(([nombre]) => {
    const servicio = document.createElement("li");
    servicio.textContent = nombre;
    return servicio;
  }));
  dibujarTrabajos(datos);
}

function perfil() {
  return {
    nombre:limpio(fields.nombre.value), sector:actividad, otra:actividadPropia,
    paleta:fields.paleta.value, principal:fields.principal.value, acento:fields.acento.value,
    propios:listaPropia(), contacto:leerContacto(), cuarta:fields.cuarta.value,
    modalidad:catalogo.modalidad(), ajustes:[...ajustes], omitidas:[...omitidas()]
  };
}

function perfilCompartido() {
  return {...perfil(), plan:planActual, sinFoto:Boolean(sectores[actividad]?.foto && q(".pw-cover").hidden)};
}

function marcaActual() {
  const datos = seleccion();
  const oferta = (datos.propios.length ? datos.propios : fichasActuales).slice(0, 3).map(item => item.nombre);
  return {
    ...contactoDeMuestra(), nombre:datos.nombre, actividad:datos.actividad, colores:datos.colores,
    introduccion:"En " + datos.nombre + " " + datos.sector.intro, oferta, esCatalogo:Boolean(datos.sector.catalogo),
    fichas:fichasActuales
  };
}

function resumenActual() {
  return {...marcaActual(), plan:planActual, modalidad:catalogo.modalidad(),
    secciones:seccionesElegidas().map(boton => boton.textContent)};
}


const opciones = indexar(Object.entries(sectores).filter(([id])=>id !== "otra").map(([key,ficha])=>({
  key, label:ficha.etiqueta, alias:[ficha.nombre,...ficha.alias]
})).sort((a,b)=>a.label.localeCompare(b.label,"es")));
const porClave = new Map(opciones.map(item=>[item.key,item]));
const buscadorFormulario = crearBuscador(q('[data-buscador="pw-sector"]'), {
  opciones:()=>opciones,
  alElegir(item) {
    if (actividad !== (item.key || "otra")) ajustes.clear();
    actividad = item.key || "otra";
    actividadPropia = actividad === "otra" ? item.label : "";
    aplicarIdentidad();
    validar();
  },
  alEscribir(texto, claveGuardada) {
    const proxima = porClave.has(claveGuardada) ? claveGuardada : "otra";
    if (actividad !== proxima) ajustes.clear();
    actividad = proxima;
    actividadPropia = actividad === "otra" ? limpio(texto) : "";
    aplicarIdentidad();
  }
});
function opcionPersonal() {
  return {key:"personal",label:"Mi página · "+(miPerfil?.nombre || "Mi empresa"),alias:["mi muestra","mi negocio"]};
}
function actividadDeMiPagina() {
  return {key:"personal",label:porClave.get(actividad)?.label || actividadPropia};
}
const buscadorMuestra = crearBuscador(q('[data-buscador="pw-example"]'), {
  opciones:()=>miPerfil ? [...indexar([opcionPersonal()]), ...opciones] : opciones,
  alElegir(item) {
    if (!item.key) {
      buscadorMuestra.fijar(opcionActual);
      return;
    }
    if (item.key === "personal" && miPerfil) {
      cargarPerfil(miPerfil);
      opcionActual = actividadDeMiPagina();
    } else if (item.key === "otra") {
      const base = miPerfil || {nombre:item.label,paleta:"petroleo"};
      cargarPerfil({...base,sector:"otra",otra:item.label,propios:[],ajustes:[]});
      opcionActual = item;
    } else {
      const ejemplo = sectores[item.key];
      usarEjemplo(item.key);
      return;
    }
    buscadorMuestra.fijar(opcionActual);
    iniciarMuestra(pagina,false);
    q("[data-status]").textContent = "Muestra de " + seleccion().nombre + ".";
  }
});
let opcionActual = null;

function usarEjemplo(clave) {
  const ejemplo = sectores[clave];
  cargarPerfil({
    sector:clave, nombre:ejemplo.empresa, paleta:ejemplo.paleta,
    cuarta:fields.cuarta.value, modalidad:catalogo.modalidad()
  });
  opcionActual = porClave.get(clave);
  buscadorMuestra.fijar(opcionActual);
  iniciarMuestra("inicio", true);
  recordarVista("muestra");
}

function sincronizarActividad() {
  const item = porClave.get(actividad) || {key:actividadPropia ? "otra" : "",label:actividadPropia};
  buscadorFormulario.fijar(item);
}
function cargarPerfil(d) {
  fields.nombre.value = limitar(d.nombre,60);
  actividad = porClave.has(d.sector) ? d.sector : "otra";
  actividadPropia = actividad === "otra" ? limitar(d.otra,70) : "";
  fields.paleta.value = valido(paletas,d.paleta) || d.paleta === "propia" ? d.paleta : "petroleo";
  fields.principal.value = color(d.principal,"#13475a");
  fields.acento.value = color(d.acento,"#efd59e");
  fields.cuarta.value = d.cuarta === "trabajos" ? "trabajos" : "nosotros";
  q("#pw-mode").value = d.modalidad === "pedido" ? "pedido" : "cotizar";
  ajustes = new Map(d.ajustes || []);
  for (const [i, campos] of camposPropios.entries()) {
    const item = d.propios?.[i];
    campos.nombre.value = item?.nombre || "";
    campos.unidad.value = item?.unidad || "";
    campos.precio.value = item?.precioFijo == null ? "" : String(item.precioFijo / 100);
  }
  cargarContacto(d.contacto);
  if (Array.isArray(d.omitidas)) {
    const delPlan = new Set(d.omitidas.filter(esSeccionOpcional));
    omitidasPorPlan.set(planActual, delPlan);
    const opcionales = opcionesDeSeccion.map(opcion => opcion.dataset.seccionOpcional).filter(tieneSeccion);
    opcionales.slice(planesWeb[planActual].secciones - 3).forEach(seccion => delPlan.add(seccion));
  }
  aplicarSecciones();
  sincronizarActividad();
}

function validar() {
  fields.nombre.setCustomValidity(limpio(fields.nombre.value) ? "" : "Escribe el nombre que quieres en tu página.");
  buscadorFormulario.entrada.setCustomValidity(limpio(buscadorFormulario.entrada.value) ? "" : "Escribe o elige la actividad de tu empresa.");
  for (const item of camposPropios) {
    const necesitaNombre = item.unidad.value || item.precio.value;
    item.nombre.setCustomValidity(necesitaNombre && !limpio(item.nombre.value) ? "Escribe el nombre de este artículo." : "");
  }
}


function mostrarVista(vista, enfocar) {
  all("[data-view]").forEach(el => {el.hidden = el.dataset.view !== vista;});
  q("[data-pw-planbar]").hidden = vista === "pdf";
  if (!enfocar) return;
  const foco = vista === "formulario" ? fields.nombre : q(".pw-site-nav [aria-current]");
  foco.focus({preventScroll:true});
  window.scrollTo({top:0,behavior:"instant"});
  q("[data-status]").textContent = vista === "formulario" ? "Formulario para personalizar tu página." : "Muestra de " + seleccion().nombre + " generada.";
}
function paginaDeMuestra(proxima, enfocar) {
  pagina = tieneSeccion(proxima) ? proxima : "inicio";
  colocarAyuda();
  all("[data-site-view]").forEach(el=>{el.hidden = el.dataset.siteView !== pagina;});
  all(".pw-site-nav [data-page]").forEach(b=>{
    if (b.dataset.page === pagina) b.setAttribute("aria-current","page");
    else b.removeAttribute("aria-current");
  });
  if (enfocar) {
    let foco = q(".pw-site-nav [aria-current]");
    const menu = q("[data-site-more]");
    if (foco.closest("[data-site-more]")) foco = menu.querySelector("summary");
    menu.open = false;
    foco.focus({preventScroll:true});
    q(".pw-tools").scrollIntoView({block:"start"});
    q("[data-status]").textContent = foco.textContent;
  }
}
function recordarVista(vista) {
  const hash = vista === "muestra" ? "#"+pagina : "#formulario";
  if (location.hash !== hash) history.pushState(null,"",hash);
}
function iniciarMuestra(destino,enfocar) {
  dibujarServicios(aplicarIdentidad());
  paginaDeMuestra(destino,false);
  mostrarVista("muestra",enfocar);
}
selectorPlan.addEventListener("change", () => {
  fijarPlan(selectorPlan.value);
  const url = new URL(location.href);
  url.searchParams.set("plan", planActual);
  history.replaceState(null, "", url);
  dibujarServicios(aplicarIdentidad());
  if (!q('[data-view="muestra"]').hidden) {
    paginaDeMuestra(pagina, false);
    recordarVista("muestra");
  }
  q("[data-status]").textContent = "Estás viendo " + planesWeb[planActual].nombre + " por " + dinero(planesWeb[planActual].precio) + ".";
});

form.addEventListener("input", evento => {
  const campo = evento.target;
  if (campo.hasAttribute("data-seccion-opcional") || campo.closest("#pw-catalog-editor")) return;
  const indice = camposPropios.findIndex(item => item.precio === campo);
  if (indice !== -1) {
    const clave = "propio-" + camposPropios.slice(0, indice).filter(item => limpio(item.nombre.value)).length;
    const ajuste = ajustes.get(clave);
    const precio = leerPrecio(campo);
    if (ajuste && precioValido(precio)) ajuste.precioFijo = precio;
  }
  if (!campo.matches('[role="combobox"]')) aplicarIdentidad();
  validar();
});
form.addEventListener("change", evento => {
  const seccion = evento.target.dataset.seccionOpcional;
  if (seccion) {
    if (evento.target.checked && seccionesElegidas().length >= planesWeb[planActual].secciones) {
      evento.target.checked = false;
      q("#pw-picked-sections").textContent = "Desmarca una sección opcional para elegir otra.";
      return;
    }
    if (evento.target.checked) omitidas().delete(seccion);
    else omitidas().add(seccion);
    aplicarSecciones();
  } else if (evento.target === fields.cuarta) {
    aplicarSecciones();
  }
});

editor.addEventListener("change", () => aplicarCamposEditor(fichasConCambios(seleccion())));
q("[data-update-item]").addEventListener("click", publicarCambioDeMuestra);

function publicarCambioDeMuestra() {
  const clave = editor.value;
  if (!clave || !editorPrecio.reportValidity()) return false;
  const precioFijo = leerPrecio(editorPrecio);
  if (!precioValido(precioFijo)) return false;
  ajustes.set(clave, {precioFijo, agotado:editorAgotado.checked});
  if (clave.startsWith("propio-")) {
    const propios = camposPropios.filter(item => limpio(item.nombre.value));
    propios[Number(clave.slice(7))].precio.value = editorPrecio.value;
  }
  q("[data-editor-status]").textContent = "Cambio de muestra publicado. Ya puedes verlo en el catálogo.";
  return true;
}


form.addEventListener("invalid",e=>{
  const seccion = e.target.closest("details");
  if (seccion) seccion.open = true;
},true);
form.addEventListener("submit",e=>{
  e.preventDefault();
  buscadorFormulario.confirmar();
  validar();
  if (!form.reportValidity()) return;
  miPerfil = perfil();
  opcionActual = actividadDeMiPagina();
  buscadorMuestra.fijar(opcionActual);
  iniciarMuestra(paginaAlGenerar,true);
  recordarVista("muestra");
});

root.addEventListener("click",e=>{
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.exampleSector) {
    usarEjemplo(b.dataset.exampleSector);
  } else if (b.hasAttribute("data-chat-toggle")) {
    mostrarChat(chatDemo.hidden);
    if (!chatDemo.hidden) q("#pw-chat-input").focus({preventScroll:true});
  } else if (b.hasAttribute("data-chat-close")) {
    mostrarChat(false);
    q("[data-chat-toggle]").focus();
  } else if (b.dataset.red) {
    const estado = q("[data-red-status]");
    estado.hidden = false;
    estado.textContent = "Vista previa del enlace a " + seleccion().nombre + " en " + b.dataset.red + ".";
  } else if (b.hasAttribute("data-sample-chat")) {
    mostrarCotizacionPorWhatsApp();
  } else if (b.hasAttribute("data-whatsapp")) {
    q("#pw-interest").value = b.dataset.whatsapp;
    const destino = tieneSeccion("contacto") ? "contacto" : "servicios";
    if (destino === "contacto") {
      paginaDeMuestra(destino, true);
      recordarVista("muestra");
    }
    mostrarCotizacionPorWhatsApp(destino);
  } else if (b.dataset.action === "configurar") {
    paginaAlGenerar = pagina;
    q("#pw-contact-settings").open = pagina === "contacto";
    actualizarEditor(seleccion(), true);
    mostrarVista("formulario",true);
    recordarVista("formulario");
  } else if (b.hasAttribute("data-quote") || b.hasAttribute("data-quote-choice")) {
    q("#pw-interest").value = b.hasAttribute("data-quote-choice") ? q("#pw-hero-interest").value : b.dataset.quote;
    all("[data-chat-status]").forEach(aviso => {aviso.hidden = true;});
    paginaDeMuestra("contacto",true);
    recordarVista("muestra");
  } else if (b.dataset.page) {
    paginaDeMuestra(b.dataset.page,true);
    recordarVista("muestra");
  }
});
root.addEventListener("keydown", evento => {
  if (evento.key === "Escape" && !chatDemo.hidden && evento.target.closest("[data-help]")) {
    evento.preventDefault();
    mostrarChat(false);
    q("[data-chat-toggle]").focus();
  }
});

function aplicarEnlace(d) {
  fijarPlan(d.plan || planActual);
  sinFotoCompartida = d.sinFoto;
  cargarPerfil(d);
}

const leerPdf = conectarEnvio(root, perfilCompartido, resumenActual, catalogo.copiarSitio, d => {
  aplicarEnlace(d);
  dibujarServicios(aplicarIdentidad());
  paginaDeMuestra("inicio", false);
});

function abrirEnlaceCompartido() {
  if (location.hash.startsWith("#pdf=")) {
    mostrarVista("pdf", false);
    leerPdf(location.hash.slice(5));
    return true;
  }
  if (!location.hash.startsWith("#diseno=")) return false;
  const parametros = new URLSearchParams(location.hash.slice(1));
  let datos;
  try {
    datos = decodificarDiseno(parametros.get("diseno"));
  } catch {
    q("[data-status]").textContent = "El enlace al diseño de muestra está incompleto.";
    return false;
  }
  aplicarEnlace(datos);
  miPerfil = perfil();
  opcionActual = actividadDeMiPagina();
  buscadorMuestra.fijar(opcionActual);
  iniciarMuestra("inicio", false);
  if (parametros.has("ficha")) catalogo.abrirFicha(parametros.get("ficha"), true);
  return true;
}

window.addEventListener("popstate", () => {
  if (abrirEnlaceCompartido()) return;
  if (!q('[data-view="pdf"]').hidden) {
    sinFotoCompartida = false;
    const anterior = new URLSearchParams(location.search).get("plan");
    fijarPlan(normalizarPlan(anterior) || "esencial");
    cargarPerfil(miPerfil || {paleta:"marino"});
    dibujarServicios(aplicarIdentidad());
    validar();
  }
  const destino = location.hash.slice(1);
  if (destino && destino !== "formulario" && seccionDisponible(planActual, destino)) {
    paginaDeMuestra(destino,false);
    mostrarVista("muestra",true);
  } else mostrarVista("formulario",true);
});

fijarPlan(planActual);
if (!abrirEnlaceCompartido()) {
  if (location.hash && location.hash !== "#formulario") {
    history.replaceState(null, "", location.pathname + location.search);
  }
  dibujarServicios(aplicarIdentidad());
  validar();
}
