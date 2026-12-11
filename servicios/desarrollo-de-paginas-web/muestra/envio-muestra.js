import {paletas, sectores} from "./catalogo.js?v=20261204catalogos";
import {dinero, esSeccionOpcional, modalidades, normalizarPlan, omitidasPorDefecto, planesWeb} from "./planes-web.js?v=20261211secciones";
import {claveDeFicha, precioValido} from "./catalogo-planes.js?v=20261211secciones";

const cadenaValida = (valor, limite) => typeof valor === "string" && valor.length <= limite;
const invalido = () => new Error("Diseño inválido");

export function resumenDelDiseno(d) {
  const plan = planesWeb[d.plan];
  return [
    ["Empresa", d.nombre],
    ["Actividad", d.actividad],
    ["Plan", plan.nombre],
    ["Precio", dinero(plan.precio)],
    ["Colores", d.colores.join(" / ")],
    ["Secciones", d.secciones.join(", ")],
    ["Modalidad", d.tipo === "propiedad" ? "Consulta de propiedades y solicitud de visita"
      : d.tipo === "cita" ? "Solicitud de cita y contacto por WhatsApp" : d.plan === "esencial" ? "Formulario de cotización y contacto por WhatsApp" : modalidades[d.modalidad]]
  ];
}

const sinContacto = {direccion:"", telefono:"", correo:"", cobertura:""};

function codificar(d) {
  const simple = d.paleta !== "propia" && d.sector !== "otra" && !d.sinFoto &&
    d.cuarta === "nosotros" && d.modalidad === "cotizar" && !d.propios.length && !d.ajustes.length &&
    JSON.stringify(d.omitidas) === JSON.stringify(omitidasPorDefecto(d.plan));
  const valores = simple ? [d.nombre.trim(), d.sector, d.paleta, d.plan] : [d.nombre.trim(), d.sector, d.paleta, d.otra,
    d.paleta === "propia" ? d.principal + d.acento : "", d.plan, d.omitidas,
    d.cuarta, d.modalidad, d.propios, d.ajustes, sinContacto, d.sinFoto];
  const bytes = new TextEncoder().encode(JSON.stringify(valores));
  return (simple ? "3." : "2.") + btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function enlaceDelDiseno(d, ficha) {
  const url = new URL(location.pathname, location.origin);
  url.searchParams.set("plan", d.plan);
  url.hash = "diseno=" + codificar(d) + (ficha ? "&ficha=" + ficha : "");
  return url;
}

export function enlaceWhatsApp(d, personalizado) {
  const plan = planesWeb[d.plan];
  const actividad = d.otra || sectores[d.sector].nombre;
  const inicio = personalizado ? "Vi el diseño para " + d.nombre : "Probé la muestra de " + actividad.toLocaleLowerCase("es");
  const url = new URL("https://wa.me/18297856028");
  url.searchParams.set("text", "Hola, Publicola. " + inicio + " con " + plan.nombre + " (" + dinero(plan.precio) +
    "). ¿Qué necesitan para empezar y cuándo podría estar lista mi web?\n\n" + enlaceDelDiseno(d).href);
  return url.href;
}

function leerVersionAnterior(valores) {
  const limites = [60, 70, 15, 70, 14, 180, 180, 45, 1, 16, 100];
  if (valores.length > limites.length || !valores.every((valor, i) => cadenaValida(valor, limites[i]))) throw invalido();
  const [nombre, sector, paleta, otra = "", colores = "", servicios = "", direccion = "", telefono = "", sinFoto = "", plan = "", secciones = ""] = valores;
  if (!["1", ""].includes(sinFoto) || (plan && !normalizarPlan(plan))) throw invalido();
  const planAnterior = normalizarPlan(plan);
  const omitidas = new Set(secciones.split(",").filter(esSeccionOpcional));
  if (planAnterior === "comercial") omitidas.add("documentos");
  if (planAnterior === "esencial") omitidas.add("nosotros");
  const propios = servicios.split(/\r?\n/).map(s => s.trim()).filter(Boolean)
    .map(nombre => ({nombre, unidad:"", precioFijo:null}));
  return {nombre, sector, otra, paleta, colores, plan:planAnterior, omitidas:[...omitidas], propios,
    cuarta:"nosotros", modalidad:"cotizar", ajustes:[], contacto:{direccion, telefono, correo:"", cobertura:""}, sinFoto:sinFoto === "1"};
}

export function decodificarDiseno(clave) {
  if (!/^[123]\.[\w-]{1,9000}$/.test(clave)) throw invalido();
  const binario = atob(clave.slice(2).replace(/-/g, "+").replace(/_/g, "/"));
  let valores = JSON.parse(new TextDecoder("utf-8", {fatal:true}).decode(Uint8Array.from(binario, c => c.charCodeAt(0))));
  if (!Array.isArray(valores) || valores.length < 3) throw invalido();
  if (clave.startsWith("3.")) {
    if (valores.length !== 4) throw invalido();
    const [nombre, sector, paleta, plan] = valores;
    valores = [nombre, sector, paleta, "", "", plan, omitidasPorDefecto(plan),
      "nosotros", "cotizar", [], [], {...sinContacto}, false];
  }
  const anterior = clave.startsWith("1.");
  let datos;
  if (anterior) {
    datos = leerVersionAnterior(valores);
  } else {
    if (valores.length !== 13) throw invalido();
    const [nombre, sector, paleta, otra, colores, plan, omitidas, cuarta, modalidad, propios, ajustes, contacto, sinFoto] = valores;
    datos = {nombre, sector, paleta, otra, colores, plan:normalizarPlan(plan), omitidas, cuarta, modalidad,
      propios, ajustes, contacto, sinFoto};
    if (!datos.plan) throw invalido();
  }
  const {nombre, sector, paleta, otra, colores, omitidas, cuarta, modalidad, propios, ajustes, contacto, sinFoto} = datos;
  if (!cadenaValida(nombre, 60) || !nombre.trim() || !cadenaValida(sector, 70) || !Object.hasOwn(sectores, sector) ||
      !cadenaValida(otra, 70) || (sector === "otra" && !otra.trim()) ||
      !cadenaValida(paleta, 15) || !cadenaValida(colores, 14) ||
      !(paleta === "propia" ? /^(#[\da-f]{6}){2}$/i.test(colores) : Object.hasOwn(paletas, paleta)) ||
      !Array.isArray(omitidas) || omitidas.length > 7 || !omitidas.every(esSeccionOpcional) ||
      !["nosotros", "trabajos"].includes(cuarta) || !Object.hasOwn(modalidades, modalidad) ||
      !Array.isArray(propios) || propios.length > 3 || !propios.every(item => item &&
        cadenaValida(item.nombre, 180) && item.nombre.trim() && cadenaValida(item.unidad, 28) && precioValido(item.precioFijo)) ||
      !Array.isArray(ajustes) || ajustes.length > 30 || !ajustes.every(par => Array.isArray(par) &&
        par.length === 2 && typeof par[0] === "string" && claveDeFicha.test(par[0]) &&
        par[1] && precioValido(par[1].precioFijo) && typeof par[1].agotado === "boolean") ||
      !contacto || !cadenaValida(contacto.direccion, 180) || !cadenaValida(contacto.telefono, 45) ||
      !cadenaValida(contacto.correo, 95) || !cadenaValida(contacto.cobertura, 105) || typeof sinFoto !== "boolean") throw invalido();

  return {...datos, principal:colores.slice(0, 7), acento:colores.slice(7)};
}

export function conectarEnvio(root, obtenerPerfil, obtenerResumen, copiarSitio, mostrarPerfil) {
  const q = selector => root.querySelector(selector);
  const dialogo = q(".pw-envio[aria-labelledby='pw-envio-titulo']");
  const compartir = q("[data-compartir-archivo]");
  const descargar = q("[data-descargar-envio]");
  const estado = q("[data-pdf-estado]");
  const descargarLector = q("[data-descargar-lector]");
  const abrir = q("[data-abrir-pdf]");
  const visor = q("[data-visor-pdf]");
  const reintentar = q("[data-reintentar]");
  const estadoLector = q("[data-lector-estado]");
  let cache, archivo, urlEnvio, urlLector, ultimaLectura;
  let versionEnvio = 0, versionLector = 0;

  function preparar(clave, resumen) {
    if (cache?.clave === clave) return cache.promesa;
    const copia = copiarSitio();
    const estilo = root.style.cssText;
    const promesa = import("./diseno-pdf.js?v=20261211secciones").then(modulo => modulo.generarPdf(copia, estilo, resumen));
    cache = {clave, promesa};
    promesa.catch(() => { if (cache?.promesa === promesa) cache = null; });
    return promesa;
  }

  function enlaceDescarga(elemento, url, nombre) {
    elemento.href = url;
    elemento.download = nombre;
    elemento.hidden = false;
  }

  q("[data-design-pdf]").addEventListener("click", async () => {
    const d = obtenerPerfil();
    const resumen = obtenerResumen();
    const url = enlaceDelDiseno(d);
    const turno = ++versionEnvio;
    const datos = resumenDelDiseno(resumen);
    q("[data-pdf-nombre]").textContent = "Diseño web elegido · Muestra";
    q("[data-design-summary]").replaceChildren(...datos.flatMap(([campo, valor]) => {
      const etiqueta = document.createElement("dt");
      etiqueta.textContent = campo;
      const contenido = document.createElement("dd");
      contenido.textContent = valor;
      return [etiqueta, contenido];
    }));
    archivo = null;
    descargar.hidden = true;
    compartir.disabled = true;
    estado.textContent = "Preparando tu PDF…";
    dialogo.showModal();
    try {
      const pdf = await preparar(JSON.stringify([url.hash, d.contacto]), resumen);
      if (turno !== versionEnvio || !dialogo.open) return;
      archivo = pdf;
      urlEnvio = URL.createObjectURL(pdf);
      enlaceDescarga(descargar, urlEnvio, pdf.name);
      compartir.disabled = false;
      estado.textContent = "";
    } catch {
      if (turno === versionEnvio) estado.textContent = "Vuelve a abrir esta ventana para preparar el PDF o comparte tu diseño por WhatsApp.";
    }
  });

  compartir.addEventListener("click", async () => {
    if (!archivo) return;
    const datos = {files:[archivo]};
    if (!navigator.share || !navigator.canShare?.(datos)) {
      descargar.click();
      estado.textContent = "Puedes adjuntar el PDF descargado en la aplicación que prefieras.";
      return;
    }
    const turno = versionEnvio;
    compartir.disabled = true;
    try {
      await navigator.share(datos);
    } catch (error) {
      if (turno === versionEnvio && error.name !== "AbortError") {
        estado.textContent = "Descarga el PDF y compártelo desde la aplicación que prefieras.";
      }
    } finally {
      if (turno === versionEnvio) compartir.disabled = false;
    }
  });

  dialogo.addEventListener("close", () => {
    ++versionEnvio;
    archivo = null;
    if (urlEnvio) URL.revokeObjectURL(urlEnvio);
    urlEnvio = null;
    descargar.removeAttribute("href");
  });

  async function leer(clave, forzar = false) {
    if (!forzar && ultimaLectura === clave) return;
    ultimaLectura = clave;
    const turno = ++versionLector;
    visor.hidden = abrir.hidden = descargarLector.hidden = reintentar.hidden = true;
    visor.removeAttribute("src");
    if (urlLector) URL.revokeObjectURL(urlLector);
    urlLector = null;
    const titulo = q("#pw-lector-titulo");
    titulo.textContent = "Diseño web elegido · Muestra";
    let d;
    try { d = decodificarDiseno(clave); } catch {
      estadoLector.textContent = "El enlace al diseño está incompleto. Pide que te compartan el enlace completo.";
      return;
    }
    mostrarPerfil(d);
    titulo.textContent = "Diseño web de " + d.nombre + " · Muestra";
    estadoLector.textContent = "Preparando el PDF…";
    try {
      const pdf = await preparar("pdf=" + clave, obtenerResumen());
      if (turno !== versionLector) return;
      urlLector = URL.createObjectURL(pdf);
      enlaceDescarga(descargarLector, urlLector, pdf.name);
      abrir.href = visor.src = urlLector;
      visor.hidden = abrir.hidden = false;
      estadoLector.textContent = "El diseño está listo para ver o descargar.";
    } catch {
      if (turno !== versionLector) return;
      estadoLector.textContent = "No se pudo preparar el PDF. Comprueba tu conexión y vuelve a intentarlo.";
      reintentar.hidden = false;
    }
  }
  reintentar.addEventListener("click", () => leer(ultimaLectura, true));
  return leer;
}
