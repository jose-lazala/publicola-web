import {paletas, sectores, fotos, consultasDeCompra, textosDeOferta} from "./catalogo.js";
import {crearBuscador, indexar} from "./buscador.js";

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

for (const [clave, imagen] of Object.entries(fotos)) fields.portada.add(new Option(imagen.nombre,clave));
for (const [clave, nombre] of [["grafito","Grafito y ámbar"],["arcilla","Arcilla y lino"]]) {
  fields.paleta.add(new Option(nombre,clave),fields.paleta.querySelector('[value="propia"]'));
}


const valido = (obj, key) => Object.hasOwn(obj, key);
const color = (value, fallback) => /^#[a-f\d]{6}$/i.test(value) ? value : fallback;
const limitar = (s, n) => typeof s === "string" ? s.slice(0, n) : "";
const limpio = s => s.trim().replace(/\s+/g, " ");
const listaPropia = () => fields.servicios.value.split(/\r?\n/).map(limpio).filter(Boolean);
const mismoNombre = (a, b) => a.localeCompare(b, "es", {sensitivity: "base"}) === 0;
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
    return [t, referencia ? referencia[1] : sector.catalogo ? "Consulta las opciones disponibles y solicita precios para la cantidad que necesitas." : sector.citas ? "Consulta la disponibilidad y solicita una cita con nuestro equipo." : "Consulta qué incluye y solicita una propuesta para tu empresa."];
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
  q("[data-sample-chat]").hidden = Boolean(enlaces.chat);
  q("[data-chat-status]").hidden = true;
}
q("[data-sample-chat]").addEventListener("click",() => {
  const estadoChat = q("[data-chat-status]");
  estadoChat.textContent = q("[data-example-contact]").hidden
    ? "Añade el teléfono con su código de país para abrir WhatsApp."
    : "En la web de tu empresa, este botón abrirá tu chat de WhatsApp.";
  estadoChat.hidden = false;
});
function aplicarPortada() {
  const sugerida = sectores[actividad]?.foto;
  const admiteFoto = Boolean(sugerida && valido(fotos,sugerida));
  q("#pw-cover-options").hidden = !admiteFoto;
  fields.portada.disabled = !admiteFoto;
  if (!admiteFoto && fields.portada.value !== "ninguna") fields.portada.value = "actividad";
  const clave = fields.portada.value === "actividad" ? sugerida : fields.portada.value;
  const imagen = admiteFoto && !portadasNoDisponibles.has(clave) && fotos[clave];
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
  llenar("[data-initials]",iniciales);
  llenar("[data-hero]",datos.titular);
  llenar("[data-sector-label]",datos.actividad);
  all("[data-sector-label]").forEach(el => {el.hidden = datos.titular === datos.actividad;});
  llenar("[data-services-heading]",datos.sector.encabezado);
  llenar("[data-invite]",datos.sector.invitacion);
  llenar("[data-intake]",datos.sector.solicitud);
  const {catalogo, citas, consultas} = datos.sector;
  const textos = consultas ? textosDeOferta.pedidos : catalogo ? textosDeOferta.catalogo : citas ? textosDeOferta.citas : textosDeOferta.servicios;
  llenar("[data-services-intro]",textos.introduccion);
  llenar("[data-offer-name]",textos.nombre);
  llenar("[data-explore]",textos.enlace);
  llenar("[data-interest-prompt]",textos.pregunta);
  llenar("[data-interest-label]",textos.interes);
  llenar("[data-request-title]",citas ? "Pide una cita" : "Pide una cotización");
  llenar("[data-request-action]",datos.sector.cotizar);
  llenar("[data-demo-action]",citas ? "Probar solicitud de cita" : "Probar solicitud de cotización");
  llenar("[data-custom-summary]",catalogo ? "Añadir mis líneas de productos" : "Añadir mis servicios");
  llenar("[data-custom-label]",catalogo ? "Hasta tres líneas de productos, una por renglón" : "Hasta tres servicios, uno por línea");
  all("[data-quote='']").forEach(b => {b.textContent = datos.sector.cotizar;});
  q("[data-hire]").href = "https://wa.me/18297856028?text=" + encodeURIComponent("Me interesa una página web como esta para " + datos.nombre + ".");
  const propios = listaPropia().slice(0,3);
  const listado = new Intl.ListFormat("es").format(propios);
  const presentacion = propios.length
    ? catalogo ? "te ofrecemos " + listado + ". Indícanos qué productos buscas y en qué cantidad."
      : citas ? "atendemos citas de " + listado + ". Elige el motivo de tu visita."
      : "te ofrecemos " + listado + ". Escríbenos para conocer los detalles."
    : datos.sector.intro;
  llenar("[data-intro]","En " + datos.nombre + " " + presentacion);
  q("#pw-colors").hidden = fields.paleta.value !== "propia";
  fields.servicios.placeholder = catalogo ? "Escribe las categorías de tu catálogo" : datos.sector.servicios.map(s => s[0]).join("\n");
  return datos;
}
function dibujarServicios(datos) {
  const acceso = q("[data-home-services]");
  const listado = q("[data-service-list]");
  acceso.replaceChildren();
  listado.replaceChildren();
  const variasLineas = datos.sector.catalogo && !datos.sector.consultas;
  const general = variasLineas ? "Pedido con varios productos" : "Orientación general";
  q("#pw-interest").replaceChildren(new Option(general,""));
  q("#pw-hero-interest").replaceChildren();
  datos.servicios.forEach(([nombre,descripcion],i) => {
    q("#pw-interest").append(new Option(nombre,String(i)));
    q("#pw-hero-interest").append(new Option(nombre,String(i)));
    const fila = document.createElement("div");
    fila.className = "pw-service-row";
    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = "pw-service-open";
    boton.dataset.servicio = String(i);
    const rotulo = document.createElement("strong");
    rotulo.textContent = nombre;
    const resumen = document.createElement("span");
    resumen.textContent = descripcion;
    boton.append(rotulo,resumen);
    const cotizar = document.createElement("button");
    cotizar.type = "button";
    cotizar.className = "pw-row-quote";
    cotizar.dataset.quote = String(i);
    cotizar.setAttribute("aria-label",(datos.sector.citas ? "Solicitar una cita de " : "Pedir una cotización de ") + nombre);
    cotizar.textContent = datos.sector.citas ? "Pedir cita" : "Cotizar";
    fila.append(boton,cotizar);
    acceso.append(fila);
    const detalle = document.createElement("details");
    const titulo = document.createElement("summary");
    titulo.textContent = nombre;
    const p = document.createElement("p");
    p.textContent = descripcion;
    const pedir = cotizar.cloneNode(true);
    pedir.textContent = datos.sector.citas ? "Solicitar una cita" : datos.sector.catalogo ? "Cotizar estos productos" : "Cotizar este servicio";
    detalle.append(titulo,p,pedir);
    listado.append(detalle);
  });
  if (variasLineas) q("#pw-hero-interest").append(new Option(general,""));
}
function perfil() {
  return {nombre:fields.nombre.value,sector:actividad,otra:actividadPropia,
    paleta:fields.paleta.value,principal:fields.principal.value,acento:fields.acento.value,servicios:fields.servicios.value,portada:fields.portada.value,contacto:leerContacto()};
}

const opciones = indexar(Object.entries(sectores).filter(([id])=>id !== "otra").map(([key,ficha])=>({
  key, label:ficha.etiqueta, alias:[ficha.nombre,...ficha.alias]
})).sort((a,b)=>a.label.localeCompare(b.label,"es")));
const porClave = new Map(opciones.map(item=>[item.key,item]));
const buscadorFormulario = crearBuscador(q('[data-buscador="pw-sector"]'), {
  opciones:()=>opciones,
  alElegir(item) {
    const siguiente = item.key || "otra";
    if (siguiente !== actividad) fields.portada.value = "actividad";
    actividad = siguiente;
    actividadPropia = siguiente === "otra" ? item.label : "";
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
      cargarPerfil({...base,sector:"otra",otra:item.label,servicios:"",portada:"ninguna"});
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
  fields.portada.value = d.portada === "ninguna" || valido(fotos,d.portada) ? d.portada : "actividad";
  cargarContacto(d.contacto);
  sincronizarActividad();
}

function validar() {
  fields.nombre.setCustomValidity(limpio(fields.nombre.value) ? "" : "Escribe el nombre que quieres en tu página.");
  buscadorFormulario.entrada.setCustomValidity(limpio(buscadorFormulario.entrada.value) ? "" : "Escribe o elige la actividad de tu empresa.");
  fields.servicios.setCustomValidity(listaPropia().length > 3 ? "Escribe hasta tres opciones, una por línea." : "");
}
function mostrarVista(vista, enfocar) {
  all("[data-view]").forEach(el => {el.hidden = el.dataset.view !== vista;});
  if (!enfocar) return;
  const foco = vista === "formulario" ? (paginaAlGenerar === "contacto" ? fields.direccion : fields.nombre) : q(".pw-site-nav [aria-current]");
  foco.focus({preventScroll:true});
  window.scrollTo({top:0,behavior:"instant"});
  q("[data-status]").textContent = vista === "formulario" ? "Formulario para personalizar tu página." : "Muestra de " + seleccion().nombre + " generada.";
}
function paginaDeMuestra(proxima, indice, enfocar) {
  pagina = ["inicio","servicios","contacto"].includes(proxima) ? proxima : "inicio";
  all("[data-site-view]").forEach(el=>{el.hidden = el.dataset.siteView !== pagina;});
  all(".pw-site-nav [data-page]").forEach(b=>{
    if (b.dataset.page === pagina) b.setAttribute("aria-current","page");
    else b.removeAttribute("aria-current");
  });
  let foco = q(".pw-site-nav [aria-current]");
  if (pagina === "servicios" && Number.isInteger(indice)) {
    const detalles = all("[data-service-list] details");
    detalles.forEach((n,i)=>{n.open = i === indice;});
    if (detalles[indice]) foco = detalles[indice].querySelector("summary");
  }
  if (enfocar) {
    foco.focus({preventScroll:true});
    if (Number.isInteger(indice)) foco.scrollIntoView({block:"center"});
    else q(".pw-tools").scrollIntoView({block:"start"});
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
  paginaDeMuestra(destino,undefined,false);
  mostrarVista("muestra",enfocar);
}
form.addEventListener("input",e=>{
  if (!e.target.matches('[role="combobox"]')) aplicarIdentidad();
  validar();
});
form.addEventListener("change",()=>{aplicarIdentidad();validar();});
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
  if (b.dataset.action === "configurar") {
    paginaAlGenerar = pagina === "contacto" ? "contacto" : "inicio";
    q("#pw-contact-settings").open = paginaAlGenerar === "contacto";
    mostrarVista("formulario",true);
    recordarVista("formulario");
  } else if (b.hasAttribute("data-quote") || b.hasAttribute("data-quote-choice")) {
    q("#pw-interest").value = b.hasAttribute("data-quote-choice") ? q("#pw-hero-interest").value : b.dataset.quote;
    q(".pw-demo-status").hidden = true;
    paginaDeMuestra("contacto",undefined,true);
    recordarVista("muestra");
  } else if (b.dataset.page || b.hasAttribute("data-servicio")) {
    const indice = b.hasAttribute("data-servicio") ? Number(b.dataset.servicio) : undefined;
    paginaDeMuestra(b.dataset.page || "servicios",indice,true);
    recordarVista("muestra");
  }
});
window.addEventListener("popstate",()=>{
  const destino = location.hash.slice(1);
  if (miPerfil && ["inicio","servicios","contacto"].includes(destino)) {
    paginaDeMuestra(destino,undefined,false);
    mostrarVista("muestra",true);
  } else mostrarVista("formulario",true);
});
if (location.hash) history.replaceState(null,"",location.pathname+location.search);
dibujarServicios(aplicarIdentidad());
validar();
