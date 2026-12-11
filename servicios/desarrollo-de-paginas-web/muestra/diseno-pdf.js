import "./vendor/html2canvas-pro-2.6.6.min.js";
import {PDFDocument} from "./vendor/pdf-lib-1.17.1.esm.min.js";

import {agregarResumenDelDiseno, nombreArchivo} from "./documentos-muestra.js?v=20261210facil";

const ancho = 1000;

async function prepararLienzo(marco, muestra, estilo, {plan, modalidad}) {
  const doc = marco.contentDocument;
  doc.documentElement.lang = "es-DO";
  const base = doc.createElement("base");
  base.href = document.baseURI;
  doc.head.append(base);
  await Promise.all(Array.from(document.querySelectorAll('link[rel="stylesheet"]'), enlace => {
    const hoja = doc.createElement("link");
    hoja.rel = "stylesheet";
    hoja.href = enlace.href;
    return new Promise((resolve, reject) => {
      hoja.onload = resolve;
      hoja.onerror = () => reject(new Error("No se pudo cargar el estilo del diseño."));
      doc.head.append(hoja);
    });
  }));
  doc.body.className = document.body.className;
  doc.body.style.margin = "0";
  const raiz = doc.createElement("div");
  raiz.id = "muestra-web-publicola";
  raiz.style.cssText = estilo;
  raiz.dataset.plan = plan;
  raiz.toggleAttribute("data-sin-catalogo", muestra.querySelector('.pw-site-nav [data-page="servicios"]').hidden);
  raiz.toggleAttribute("data-sin-contacto", muestra.querySelector('.pw-site-nav [data-page="contacto"]').hidden);
  raiz.append(muestra);
  doc.body.append(raiz);
  const foto = muestra.querySelector("img[data-page-cover][src]");
  if (foto) await foto.decode();
  for (const campo of muestra.querySelectorAll("input, textarea")) campo.value = campo.type === "number" ? "1" : "";
  for (const selector of muestra.querySelectorAll("select")) {
    if (selector.id === "pw-mode") selector.value = modalidad;
    else selector.selectedIndex = 0;
    for (const opcion of selector.options) opcion.toggleAttribute("selected", opcion.selected);
  }
  muestra.querySelector("[data-site-more]").open = false;
  muestra.querySelector(".pw-more-menu").hidden = true;
  for (const aviso of muestra.querySelectorAll(
    "[data-confirmation], [data-chat-status], [data-red-status], [data-order-message], .pw-chat"
  )) aviso.hidden = true;
  muestra.querySelector("[data-cart-items]")?.replaceChildren();
  muestra.querySelector("[data-cart-total]").hidden = true;
  muestra.querySelector("[data-cart-count]").textContent = "Sin artículos o servicios seleccionados";
  muestra.querySelector("[data-cotizar-lista]").disabled = true;
  muestra.querySelector("[data-chat-toggle]")?.setAttribute("aria-expanded", "false");
  for (const detalle of muestra.querySelectorAll("details:not([data-site-more])")) detalle.open = true;
  if (!raiz.hasAttribute("data-sin-catalogo")) {
    const fotos = Array.from(muestra.querySelectorAll(".pw-item-photo"), imagen => imagen.decode());
    await Promise.allSettled(fotos);
  }
  await doc.fonts.ready;
}

async function dibujarPagina(pdf, muestra, seccion) {
  for (const vista of muestra.querySelectorAll("[data-site-view]")) {
    vista.hidden = vista.dataset.siteView !== seccion;
  }
  for (const boton of muestra.querySelectorAll(".pw-site-nav [data-page]")) {
    if (boton.dataset.page === seccion) boton.setAttribute("aria-current", "page");
    else boton.removeAttribute("aria-current");
  }
  const ayuda = muestra.querySelector("[data-help]");
  const ancla = muestra.querySelector('[data-site-view="' + seccion + '"] [data-help-slot]');
  if (ayuda && ancla) ancla.append(ayuda);
  const alto = Math.ceil(muestra.getBoundingClientRect().height);
  const canvas = await window.html2canvas(muestra, {
    windowWidth: ancho, windowHeight: alto, scale: Math.min(1.5, Math.sqrt(3600000 / (ancho * alto))),
    scrollX: 0, scrollY: 0, backgroundColor: "#ffffff", logging: false
  });
  try {
    const jpeg = await new Promise((resolve, reject) => canvas.toBlob(blob => {
      if (blob) resolve(blob);
      else reject(new Error("No se pudo convertir la página a PDF."));
    }, "image/jpeg", .93));
    const imagen = await pdf.embedJpg(new Uint8Array(await jpeg.arrayBuffer()));
    const pagina = pdf.addPage([750, 750 * canvas.height / canvas.width]);
    pagina.drawImage(imagen, {x: 0, y: 0, width: pagina.getWidth(), height: pagina.getHeight()});
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

export async function generarPdf(muestra, estilo, resumen) {
  const {nombre} = resumen;
  // Una ventana de ancho fijo conserva la composición del diseño tanto en móvil como en escritorio.
  const marco = document.createElement("iframe");
  marco.tabIndex = -1;
  marco.setAttribute("aria-hidden", "true");
  marco.style.cssText = "position:fixed;left:-12000px;top:0;width:1000px;height:900px;border:0;pointer-events:none";
  document.body.append(marco);
  try {
    await prepararLienzo(marco, muestra, estilo, resumen);
    const pdf = await PDFDocument.create();
    pdf.setTitle("Diseño web elegido · Muestra · " + nombre);
    pdf.setAuthor("Publicola");
    pdf.setSubject("Muestra de la página web de " + nombre);
    await agregarResumenDelDiseno(pdf, resumen);
    const secciones = Array.from(muestra.querySelectorAll(".pw-site-nav [data-page]"))
      .filter(boton => !boton.hidden).map(boton => boton.dataset.page);
    for (const seccion of secciones) {
      await dibujarPagina(pdf, muestra, seccion);
    }
    return new File([await pdf.save()], nombreArchivo("Diseno-web-elegido", nombre), {type: "application/pdf"});
  } finally {
    marco.remove();
  }
}
