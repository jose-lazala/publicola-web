import {paletas, sectores, fotos, consultasDeCompra, textosDeOferta} from "./catalogo.js?v=20261204catalogos";
import {crearBuscador, indexar, mismoNombre} from "./buscador.js?v=20261204planes";
import {conectarEnvio} from "./envio-muestra.js?v=20261204compartir";
import {planesWeb, esPlanWeb, seccionDisponible, esSeccionOpcional} from "./planes-web.js?v=20261204nosotros";
import {articulos} from "./contenido-planes.js?v=20261204catalogos";
import {conectarCatalogo} from "./catalogo-planes.js?v=20261204catalogos";

const root = document.getElementById("muestra-web-publicola");
const q = selector => root.querySelector(selector);
const all = selector => [...root.querySelectorAll(selector)];
const form = q("#pw-config");
const fields = form.elements;
const consulta = q("#pw-inquiry");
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
const seccionesOmitidas = new Set();
const ayuda = q("[data-help]");
const chatDemo = q("#pw-chat-demo");
const actualizarCatalogo = conectarCatalogo(root, () => {
  paginaDeMuestra("servicios", false);
  recordarVista("muestra");
});
let planActual = esPlanWeb(planInicial) ? planInicial : "esencial";

for (const [clave, nombre] of [["grafito","Grafito y ámbar"],["arcilla","Arcilla y lino"]]) {
  fields.paleta.add(new Option(nombre,clave),fields.paleta.querySelector('[value="propia"]'));
}


const valido = (obj, key) => Object.hasOwn(obj, key);
const color = (value, fallback) => /^#[a-f\d]{6}$/i.test(value) ? value : fallback;
const limitar = (s, n) => typeof s === "string" ? s.slice(0, n) : "";
const limpio = s => s.trim().replace(/\s+/g, " ");
const listaPropia = () => fields.servicios.value.split(/\r?\n/).map(limpio).filter(Boolean);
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
  const servicios = elegidos.length ? elegidos.slice(0,3).map(t => {
    const referencia = sector.servicios.find(([label]) => mismoNombre(label,t));
    return [t, referencia ? referencia[1] : sector.catalogo ? "Consulta las opciones disponibles y solicita precios para la cantidad que necesitas." : "Consulta qué incluye y solicita una propuesta para tu empresa."];
  }) : sector.servicios;
  return {sector, nombre, actividad:etiquetaActividad, colores, servicios, titular: propia ? nombre : sector.titular};
}
function llenar(select, value) {all(select).forEach(el => {el.textContent = value;});}
function leerContacto() {
  return {direccion:limpio(fields.direccion.value),telefono:limpio(fields.telefono.value)};
}
function cargarContacto(valores = {}) {
  fields.direccion.value = limitar(valores?.direccion,fields.direccion.maxLength);
  fields.telefono.value = limitar(valores?.telefono,fields.telefono.maxLength);
}
function enlacesDelNumero(valor) {
  const sinEnlaces = {llamada:"",chat:""};
  const extension = valor.match(/\s*(?:ext\.?|x)\s*(\d+)$/i);
  const base = (extension ? valor.slice(0,extension.index) : valor).trim();
  if (!/^\+?[\d\s().-]+$/.test(base)) return sinEnlaces;
  let numero = base.replace(/\D/g,"");
  const prefijoExplicito = base.startsWith("+") || base.startsWith("00");
  if (base.startsWith("00")) numero = numero.slice(2);
  if (!prefijoExplicito && /^(?:809|829|849)\d{7}$/.test(numero)) numero = "1" + numero;
  if (!/^[1-9]\d{6,14}$/.test(numero)) return sinEnlaces;
  const internacional = prefijoExplicito || numero.length > 10;
  return {
    llamada:"tel:" + (internacional ? "+" : "") + numero + (extension ? ";ext=" + extension[1] : ""),
    chat:internacional ? "https://wa.me/" + numero : ""
  };
}
function mostrarContacto(datos) {
  const deEjemplo = !datos.direccion && !datos.telefono;
  q("[data-example-contact]").hidden = !deEjemplo;
  q('[data-contacto="direccion"]').hidden = !deEjemplo && !datos.direccion;
  q('[data-contacto="telefono"]').hidden = !deEjemplo && !datos.telefono;
  q("[data-address-value]").textContent = deEjemplo ? fields.direccion.placeholder : datos.direccion;
  const telefono = q("[data-phone-value]");
  const enlaces = enlacesDelNumero(datos.telefono);
  telefono.textContent = deEjemplo ? fields.telefono.placeholder : datos.telefono;
  if (enlaces.llamada) {
    const llamar = document.createElement("a");
    llamar.href = enlaces.llamada;
    llamar.textContent = datos.telefono;
    telefono.replaceChildren(llamar);
  }
  const chat = q("[data-business-chat]");
  chat.hidden = !enlaces.chat;
  if (enlaces.chat) chat.href = enlaces.chat;
  else chat.removeAttribute("href");
  all("[data-chat-status]").forEach(aviso => {aviso.hidden = true;});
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
  vista.textContent = "Mensaje de ejemplo para WhatsApp\nHola, " + datos.nombre + ". " + consulta + " " + pregunta;
  if (destino === "servicios") vista.scrollIntoView({block:"nearest"});
}
function tieneSeccion(seccion) {
  return seccionDisponible(planActual, seccion) && !seccionesOmitidas.has(seccion);
}

function aplicarSecciones() {
  const enlaces = all(".pw-site-nav [data-page]");
  const delPlan = enlaces.filter(enlace => seccionDisponible(planActual, enlace.dataset.page)).length;
  for (const enlace of enlaces) enlace.hidden = !tieneSeccion(enlace.dataset.page);

  const submenu = q("[data-site-more]");
  submenu.hidden = !submenu.querySelector("[data-page]:not([hidden])");
  if (submenu.hidden) submenu.open = false;

  for (const opcion of opcionesDeSeccion) {
    const seccion = opcion.dataset.seccionOpcional;
    opcion.closest("label").hidden = !seccionDisponible(planActual, seccion);
    opcion.checked = !seccionesOmitidas.has(seccion);
  }
  q(".pw-choose-sections").hidden = false;
  q("[data-section-count]").textContent = "Hasta " + delPlan + " secciones";
  q("#pw-picked-sections").textContent = enlaces.filter(el => !el.hidden).length + " de " + delPlan + " secciones elegidas.";
  q("[data-faq-in-contact]").hidden = seccionDisponible(planActual, "preguntas");
  root.toggleAttribute("data-sin-catalogo", !tieneSeccion("servicios"));
  root.toggleAttribute("data-sin-contacto", !tieneSeccion("contacto"));
}

function fijarPlan(plan) {
  planActual = plan;
  root.dataset.plan = plan;
  selectorPlan.value = plan;
  const botonNosotros = q('.pw-site-nav [data-page="nosotros"]');
  const profesional = plan === "profesional";
  const nombreNosotros = profesional ? "Nosotros" : "Quiénes somos";
  botonNosotros.textContent = nombreNosotros;
  q("#pw-nosotros-titulo").textContent = nombreNosotros;
  q("[data-about-option]").textContent = nombreNosotros;
  if (profesional) {
    q('.pw-site-nav [data-page="documentos"]').after(botonNosotros);
  } else {
    q('[data-site-more] [data-page="recursos"]').before(botonNosotros);
  }
  aplicarSecciones();
  q("[data-site-more]").open = false;
  const avanzado = planActual !== "esencial";
  q("[data-catalog-request]").hidden = avanzado;
  ayuda.hidden = plan !== "inteligente";
  q(".pw-hero").classList.toggle("pw-hero-avanzada", avanzado);
  mostrarChat(false);
}

const cierresDelBlog = {
  profesional: "Reúne todo en una sola solicitud e indica qué opciones quieres comparar. Así podremos preparar una cotización para tu caso.",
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
  mostrarContacto(leerContacto());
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
    q(".pw-choose-sections [data-offer-name]").textContent = "Catálogo o servicios";
  }
  llenar("[data-offer-title]",textos.titulo || textos.nombre);
  llenar("[data-explore]",textos.enlace);
  const limite = planActual === "esencial" ? 10 : 30;
  llenar("[data-limit]",propiedades ? "" : "Demostración · hasta " + limite + (catalogo ? " productos" : " servicios"));
  llenar("[data-interest-prompt]",textos.pregunta);
  llenar("[data-interest-label]",textos.interes);
  llenar("[data-request-title]","Pide una cotización");
  const accion = datos.sector.citas ? "Solicitar información" : datos.sector.cotizar;
  llenar("[data-request-action]",accion);
  llenar("[data-demo-action]","Probar solicitud de cotización");
  const lineasPropias = propiedades ? "propiedades" : catalogo ? "líneas de productos" : "servicios";
  llenar("[data-custom-summary]","Añadir mis " + lineasPropias);
  llenar("[data-custom-label]","Escribe hasta tres " + lineasPropias + " con un nombre por renglón");
  all("[data-quote='']").forEach(b => {b.textContent = accion;});
  const propios = listaPropia().slice(0,3);
  const listado = new Intl.ListFormat("es").format(propios);
  const presentacion = propios.length
    ? catalogo ? "te ofrecemos " + listado + ". Indícanos qué productos buscas y en qué cantidad."
      : "te ofrecemos " + listado + ". Escríbenos para conocer los detalles."
    : datos.sector.intro;
  llenar("[data-intro]","En " + datos.nombre + " " + presentacion);
  q("#pw-colors").hidden = fields.paleta.value !== "propia";
  fields.servicios.placeholder = catalogo ? "Escribe las categorías de tu catálogo" : datos.sector.servicios.map(s => s[0]).join("\n");
  return datos;
}
function dibujarServicios(datos) {
  const fichas = actualizarCatalogo(actividad, datos, planActual);
  const variasLineas = planActual !== "esencial" && datos.sector.catalogo && !datos.sector.consultas;
  const general = variasLineas ? "Pedido con varios productos" : "Consulta general";
  const opcionesDeOferta = () => fichas.map(({nombre, clave}) => new Option(nombre, clave));
  q("#pw-interest").replaceChildren(new Option(general,""), ...opcionesDeOferta());
  q("#pw-hero-interest").replaceChildren(...opcionesDeOferta());
  if (variasLineas) q("#pw-hero-interest").append(new Option(general,""));
  q("[data-about-services]").replaceChildren(...datos.servicios.map(([nombre]) => {
    const servicio = document.createElement("li");
    servicio.textContent = nombre;
    return servicio;
  }));
}
function perfil() {
  return {nombre:fields.nombre.value,sector:actividad,otra:actividadPropia,
    paleta:fields.paleta.value,principal:fields.principal.value,acento:fields.acento.value,servicios:fields.servicios.value,contacto:leerContacto(),
    omitidas:[...seccionesOmitidas].filter(seccion => seccionDisponible(planActual, seccion))};
}

const opciones = indexar(Object.entries(sectores).filter(([id])=>id !== "otra").map(([key,ficha])=>({
  key, label:ficha.etiqueta, alias:[ficha.nombre,...ficha.alias]
})).sort((a,b)=>a.label.localeCompare(b.label,"es")));
const porClave = new Map(opciones.map(item=>[item.key,item]));
const buscadorFormulario = crearBuscador(q('[data-buscador="pw-sector"]'), {
  opciones:()=>opciones,
  alElegir(item) {
    actividad = item.key || "otra";
    actividadPropia = actividad === "otra" ? item.label : "";
    aplicarIdentidad();
    validar();
  },
  alEscribir(texto, claveGuardada) {
    actividad = porClave.has(claveGuardada) ? claveGuardada : "otra";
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
      cargarPerfil({...base,sector:"otra",otra:item.label,servicios:""});
      opcionActual = item;
    } else {
      const ejemplo = sectores[item.key];
      cargarPerfil({sector:item.key,nombre:ejemplo.empresa,paleta:ejemplo.paleta});
      opcionActual = item;
    }
    buscadorMuestra.fijar(opcionActual);
    iniciarMuestra(pagina,false);
    q("[data-status]").textContent = "Muestra de " + seleccion().nombre + ".";
  }
});
let opcionActual = null;
function sincronizarActividad() {
  const item = porClave.get(actividad) || {key:actividadPropia ? "otra" : "",label:actividadPropia};
  buscadorFormulario.fijar(item);
}
function cargarPerfil(d) {
  fields.nombre.value = limitar(d.nombre,60);
  actividad = porClave.has(d.sector) ? d.sector : "otra";
  actividadPropia = actividad === "otra" ? limitar(d.otra,70) : "";
  fields.paleta.value = valido(paletas,d.paleta) || d.paleta === "propia" ? d.paleta : "petroleo";
  fields.servicios.value = limitar(d.servicios,180);
  fields.principal.value = color(d.principal,"#13475a");
  fields.acento.value = color(d.acento,"#efd59e");
  cargarContacto(d.contacto);
  if (Array.isArray(d.omitidas)) {
    seccionesOmitidas.clear();
    d.omitidas.filter(esSeccionOpcional).forEach(seccion => seccionesOmitidas.add(seccion));
    aplicarSecciones();
  }
  sincronizarActividad();
}

function validar() {
  fields.nombre.setCustomValidity(limpio(fields.nombre.value) ? "" : "Escribe el nombre que quieres en tu página.");
  buscadorFormulario.entrada.setCustomValidity(limpio(buscadorFormulario.entrada.value) ? "" : "Escribe o elige la actividad de tu empresa.");
  fields.servicios.setCustomValidity(listaPropia().length > 3 ? "Escribe hasta tres opciones, una por línea." : "");
}
function mostrarVista(vista, enfocar) {
  all("[data-view]").forEach(el => {el.hidden = el.dataset.view !== vista;});
  q("[data-pw-planbar]").hidden = vista === "pdf";
  if (!enfocar) return;
  const foco = vista === "formulario" ? (paginaAlGenerar === "contacto" ? fields.direccion : fields.nombre) : q(".pw-site-nav [aria-current]");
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
  consulta.value = "";
  q("#pw-reply").value = "";
  consulta.setCustomValidity("");
  q(".pw-demo-status").hidden = true;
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
  q("[data-status]").textContent = "Estás viendo " + planesWeb[planActual] + ".";
});

form.addEventListener("input",e=>{
  if (e.target.hasAttribute("data-seccion-opcional")) return;
  if (!e.target.matches('[role="combobox"]')) aplicarIdentidad();
  validar();
});
form.addEventListener("change", evento => {
  const seccion = evento.target.dataset.seccionOpcional;
  if (seccion) {
    if (evento.target.checked) seccionesOmitidas.delete(seccion);
    else seccionesOmitidas.add(seccion);
    aplicarSecciones();
    return;
  }
  aplicarIdentidad();
  validar();
});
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
q("#pw-demo-contact").addEventListener("submit",e=>{
  e.preventDefault();
  consulta.setCustomValidity(limpio(consulta.value) ? "" : "Escribe una consulta de prueba.");
  if (!consulta.reportValidity()) return;
  consulta.value = "";
  q("#pw-reply").value = "";
  q(".pw-demo-status").hidden = false;
});
consulta.addEventListener("input",()=>{consulta.setCustomValidity("");q(".pw-demo-status").hidden=true;});
root.addEventListener("click",e=>{
  const b = e.target.closest("button");
  if (!b) return;
  if (b.hasAttribute("data-chat-toggle")) {
    mostrarChat(chatDemo.hidden);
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
    paginaAlGenerar = pagina === "contacto" ? "contacto" : "inicio";
    q("#pw-contact-settings").open = paginaAlGenerar === "contacto";
    mostrarVista("formulario",true);
    recordarVista("formulario");
  } else if (b.hasAttribute("data-quote") || b.hasAttribute("data-quote-choice")) {
    q("#pw-interest").value = b.hasAttribute("data-quote-choice") ? q("#pw-hero-interest").value : b.dataset.quote;
    q(".pw-demo-status").hidden = true;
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

const leerPdf = conectarEnvio(root, () => ({
  ...perfil(), plan:planActual, sinFoto:Boolean(sectores[actividad]?.foto && q(".pw-cover").hidden)
}), datos => {
  fijarPlan(datos.plan || planActual);
  sinFotoCompartida = datos.sinFoto;
  cargarPerfil(datos);
  dibujarServicios(aplicarIdentidad());
  paginaDeMuestra("inicio", false);
});
function mostrarPdfCompartido() {
  if (!location.hash.startsWith("#pdf=")) return false;
  mostrarVista("pdf", false);
  leerPdf(location.hash.slice(5));
  return true;
}
window.addEventListener("popstate",()=>{
  if (mostrarPdfCompartido()) return;
  if (!q('[data-view="pdf"]').hidden) {
    // Regresar desde un enlace recibido restaura el formulario y su historial habitual.
    sinFotoCompartida = false;
    const anterior = new URLSearchParams(location.search).get("plan");
    fijarPlan(esPlanWeb(anterior) ? anterior : "esencial");
    if (miPerfil) cargarPerfil(miPerfil);
    else {
      form.reset();
      actividad = "otra";
      actividadPropia = "";
      seccionesOmitidas.clear();
      sincronizarActividad();
      aplicarSecciones();
    }
    dibujarServicios(aplicarIdentidad());
    validar();
  }
  const destino = location.hash.slice(1);
  if (miPerfil && destino && destino !== "formulario") {
    paginaDeMuestra(destino,false);
    mostrarVista("muestra",true);
  } else mostrarVista("formulario",true);
});
fijarPlan(planActual);
if (!mostrarPdfCompartido()) {
  if (location.hash && location.hash !== "#formulario") {
    history.replaceState(null, "", location.pathname + location.search);
  }
  dibujarServicios(aplicarIdentidad());
  validar();
}
