import {paletas, sectores} from "./catalogo.js?v=20261204catalogos";
import {esPlanWeb, planesWeb, esSeccionOpcional} from "./planes-web.js?v=20261204personalizar";

// Un enlace conserva la configuración del diseño para abrir su PDF en otro dispositivo.
// Los valores del formulario de consultas de prueba nunca forman parte del enlace.
function codificar(d) {
  const valores = [d.nombre.trim(), d.sector, d.paleta, d.otra || "",
    d.paleta === "propia" ? d.principal + d.acento : "", d.servicios,
    d.contacto.direccion, d.contacto.telefono, d.sinFoto ? "1" : "", d.plan || "", (d.omitidas || []).join(",")];
  while (valores.at(-1) === "") valores.pop();
  const bytes = new TextEncoder().encode(JSON.stringify(valores));
  return "1." + btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function decodificar(clave) {
  if (!/^1\.[\w-]{1,5200}$/.test(clave)) throw new Error("Enlace inválido");
  const binario = atob(clave.slice(2).replace(/-/g, "+").replace(/_/g, "/"));
  const valores = JSON.parse(new TextDecoder("utf-8", {fatal:true}).decode(Uint8Array.from(binario, c => c.charCodeAt(0))));
  const limites = [60, 70, 15, 70, 14, 180, 180, 45, 1, 16, 100];
  if (!Array.isArray(valores) || valores.length < 3 || valores.length > limites.length ||
      !valores.every((v, i) => typeof v === "string" && v.length <= limites[i])) throw new Error("Diseño inválido");
  const [nombre, sector, paleta, otra = "", colores = "", servicios = "", direccion = "", telefono = "", sinFoto = "", plan = "", secciones = ""] = valores;
  const omitidas = secciones ? secciones.split(",") : [];
  if (!nombre.trim() || !Object.hasOwn(sectores, sector) || (sector === "otra" && !otra.trim()) ||
      !(paleta === "propia" ? /^(#[\da-f]{6}){2}$/i.test(colores) : Object.hasOwn(paletas, paleta)) ||
      servicios.split(/\r?\n/).filter(s => s.trim()).length > 3 || !["1",""].includes(sinFoto) || (plan && !esPlanWeb(plan)) || !omitidas.every(esSeccionOpcional)) throw new Error("Diseño inválido");
  return {nombre, sector, otra, paleta, plan, omitidas, principal:colores.slice(0,7), acento:colores.slice(7),
    servicios, contacto:{direccion, telefono}, sinFoto:sinFoto === "1"};
}

export function conectarEnvio(root, obtenerPerfil, mostrarPerfil) {
  const q = selector => root.querySelector(selector);
  const dialogo = q(".pw-envio");
  const adjuntar = q("[data-compartir-archivo]");
  const enviar = q("[data-enviar-enlace]");
  const descargar = q("[data-descargar-envio]");
  const estado = q("[data-pdf-estado]");
  const descargarLector = q("[data-descargar-lector]");
  const abrir = q("[data-abrir-pdf]");
  const visor = q("[data-visor-pdf]");
  const reintentar = q("[data-reintentar]");
  const estadoLector = q("[data-lector-estado]");
  let cache, archivo, urlEnvio, urlLector, ultimaLectura;
  let versionEnvio = 0, versionLector = 0;

  function preparar(clave, nombre) {
    if (cache?.clave === clave) return cache.promesa;
    const copia = q(".pw-site").cloneNode(true);
    const estilo = root.style.cssText;
    const plan = root.dataset.plan;
    const promesa = import("./diseno-pdf.js?v=20261204catalogos").then(modulo => modulo.generarPdf(copia, estilo, nombre, plan));
    cache = {clave, promesa};
    promesa.catch(() => { if (cache?.promesa === promesa) cache = null; });
    return promesa;
  }
  function enlaceDescarga(elemento, url, nombre) {
    elemento.href = url;
    elemento.download = nombre;
    elemento.hidden = false;
  }
  function botonPrincipal(esAdjunto) {
    enviar.classList.toggle("pw-action-outline", esAdjunto);
    enviar.classList.toggle("pw-action-solid", !esAdjunto);
    adjuntar.hidden = !esAdjunto;
  }
  q("[data-hire]").addEventListener("click", async () => {
    const d = obtenerPerfil();
    const clave = codificar(d);
    const turno = ++versionEnvio;
    const url = new URL(location.pathname, location.origin);
    if (esPlanWeb(d.plan)) url.searchParams.set("plan", d.plan);
    url.hash = "pdf=" + clave;
    const nombrePlan = planesWeb[d.plan];
    const mensaje = (nombrePlan ? "Me interesa el plan " + nombrePlan : "Me interesa una página web como esta")
      + " para " + d.nombre.trim() + ".\nDiseño en PDF: " + url.href;
    enviar.href = "https://wa.me/18297856028?text=" + encodeURIComponent(mensaje);
    q("[data-pdf-nombre]").textContent = nombrePlan ? d.nombre.trim() + " · " + nombrePlan : d.nombre.trim();
    descargar.hidden = true;
    adjuntar.disabled = false;
    botonPrincipal(false);
    estado.textContent = "Preparando tu archivo PDF…";
    dialogo.showModal();
    try {
      const pdf = await preparar(clave, d.nombre.trim());
      if (turno !== versionEnvio || !dialogo.open) return;
      archivo = pdf;
      urlEnvio = URL.createObjectURL(pdf);
      enlaceDescarga(descargar, urlEnvio, pdf.name);
      const admiteArchivo = !!(navigator.share && navigator.canShare?.({files:[pdf]}));
      botonPrincipal(admiteArchivo);
      estado.textContent = admiteArchivo
        ? "Para enviar el archivo, elige WhatsApp y el chat de Publicola (+1 829-785-6028)."
        : "El mensaje a Publicola incluirá el enlace al diseño. Para enviarlo como archivo, descarga el PDF y adjúntalo en ese chat.";
    } catch {
      if (turno === versionEnvio) estado.textContent = "Puedes enviar el enlace por WhatsApp. El PDF se preparará al abrirlo.";
    }
  });
  adjuntar.addEventListener("click", async () => {
    if (!archivo) return;
    const turno = versionEnvio;
    adjuntar.disabled = true;
    try {
      // La hoja de compartir requiere un gesto del visitante con el archivo ya preparado.
      await navigator.share({files:[archivo]});
    } catch (error) {
      if (turno === versionEnvio && error.name !== "AbortError") {
        estado.textContent = "Puedes enviar el enlace al PDF directamente al WhatsApp de Publicola.";
      }
    } finally {
      if (turno === versionEnvio) adjuntar.disabled = false;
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
    titulo.textContent = "Diseño web en PDF";
    let d;
    try { d = decodificar(clave); } catch {
      estadoLector.textContent = "El enlace al diseño está incompleto. Pide que te compartan el enlace completo.";
      return;
    }
    mostrarPerfil(d);
    titulo.textContent = "Diseño web de " + d.nombre;
    estadoLector.textContent = "Preparando el PDF…";
    try {
      const pdf = await preparar(clave, d.nombre);
      if (turno !== versionLector) return;
      urlLector = URL.createObjectURL(pdf);
      enlaceDescarga(descargarLector, urlLector, pdf.name);
      abrir.href = visor.src = urlLector;
      visor.hidden = abrir.hidden = false;
      estadoLector.textContent = "El diseño completo está listo para ver o descargar.";
    } catch {
      if (turno !== versionLector) return;
      estadoLector.textContent = "No se pudo preparar el PDF. Comprueba tu conexión y vuelve a intentarlo.";
      reintentar.hidden = false;
    }
  }
  reintentar.addEventListener("click", () => leer(ultimaLectura, true));
  return leer;
}
