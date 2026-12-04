"use strict";

const $ = s => document.querySelector(s);
const crear = (tag, attrs = {}) => Object.assign(document.createElement(tag), attrs);
const escapar = valor => String(valor ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const flujo = $("#publi-flujo"), conversacion = $("#publi-conversacion"), inicio = $("#publi-inicio");
const panelPubli = $("#publi-panel"), contenidoPanel = $("#publi-panel-contenido");
const dlgEquipo = $("#publi-dialogo-compartir"), campo = $("#publi-mensaje"), boton = $(".publi-enviar");
const anteriores = $("[data-publi-anteriores]");
const panelBiblioteca = null, raiz = $(".publi-chat"), pro = true, soloEmpresa = false, admiteCopia = false;
const restaurando = true;
let origenPanel = null, intercambio = 0;
const guardado = "TDR CM 0207 TOPES DE COCINA.pdf · páginas revisadas 1–14. Enmienda_1_.pdf · páginas revisadas 1–2.";
const oficial = "https://comunidad.comprasdominicana.gob.do/Public/Archive/RetrieveFile/Index?DocumentId=";
const archivo = (id, nombre, pagina) => ({nombre, pagina, url: oficial + id + "&InCommunity=False&InPaymentGateway=False&DocUniqueIdentifier="});
const enmienda = archivo("13998440", "Enmienda_1_.pdf", 2);
const tdr = archivo("13973565", "TDR CM 0207 TOPES DE COCINA.pdf", 11);
const codigo = "PROCURADURIA-DAF-CM-2026-0207";
const turnos = [
 {pregunta: "Para PROCURADURIA-DAF-CM-2026-0207, ¿desde cuándo se cuenta el plazo para instalar el tope de granito según la enmienda 1? ¿En qué página lo dice?",
  parrafos: [{texto:"El plazo máximo de siete (7) días laborables para instalar el tope de granito se cuenta a partir de la notificación o instrucción de ejecución correspondiente, salvo que la institución coordine algo distinto.", fuente:enmienda}],
  aviso: "Revisión completa · 16 de 16 páginas revisadas. " + guardado},
 {pregunta:"¿Puedo cotizar solo algunos artículos o tengo que ofertar el lote completo? Cítame la página.",
  parrafos:[{texto:"La adjudicación también se hace por la totalidad, al menor precio entre las ofertas que cumplen las condiciones y presentan la documentación exigida.",fuente:tdr},{texto:"La enmienda confirma que la oferta debe incluir todos los ítems del lote único.",fuente:enmienda}],
  aviso:"16 de 16 páginas revisadas. " + guardado + " La respuesta es parcial: se omitieron afirmaciones sin respaldo suficiente o se alcanzó el límite de hallazgos."}
];
function guardarBiblioteca() {}
function urlDeFuentePubli(fuente, externa = false) {
  try {
    const url = new URL(fuente.url);
    if (url.protocol !== "https:" || url.username || url.password
        || !(externa ? url.hostname.includes(".") : url.hostname.endsWith(".gob.do") && !url.port)) return null;
    // La ficha pública de la DGCP no es un PDF: la página citada va en el texto, no como #page.
    if (Number.isInteger(fuente.pagina) && fuente.pagina > 0 && !fuente.pagina_aproximada && fuente.enlace !== "ficha_publica") {
      url.hash = `page=${fuente.pagina}`;
    }
    return url;
  } catch (_) {
    return null;
  }
}

function enlacePubliOficial(fuente, texto, titulo = "") {
  const url = urlDeFuentePubli(fuente);
  if (!url) return "";
  const detalle = titulo ? ` title="${escapar(titulo)}"` : "";
  return `<a href="${escapar(url.href)}" target="_blank" rel="noopener noreferrer"${detalle}>${escapar(texto)}</a>`;
}

function agruparFuentesPubli(fuentes) {
  const documentos = new Map();
  for (const fuente of fuentes) {
    if (!fuente) continue;
    const enlace = urlDeFuentePubli(fuente, fuente.externa === true);
    if (!enlace) continue;
    const base = new URL(enlace);
    base.hash = "";
    if (!documentos.has(base.href)) {
      documentos.set(base.href, { nombre: fuente.nombre || "Fuente del resultado", enlaces: new Map() });
    }
    const documento = documentos.get(base.href);
    documento.enlaces.set(enlace.href, fuente.pagina
      ? `Página ${fuente.pagina_aproximada ? "aproximada " : ""}${fuente.pagina}` : "Abrir documento");
  }
  return [...documentos.values()];
}

function fuentesPubliHtml(fuentes) {
  if (!fuentes.length) return "";
  return `<ul class="publi-lista-fuentes">${fuentes.map(fuente => `<li>
    <p><strong>${escapar(fuente.nombre)}</strong></p>
    <ul>${Array.from(fuente.enlaces, ([url, etiqueta]) =>
      `<li><a href="${escapar(url)}" target="_blank" rel="noopener noreferrer">${escapar(etiqueta)}</a></li>`).join("")}</ul>
    </li>`).join("")}</ul>`;
}


function revisionVisiblePubli(aviso = "") {
  if (!aviso) return { aviso: "", detalle: "" };
  const inicio = /^(?:Revisión (?:completa|parcial) · )?\d+ (?:de \d+ páginas revisadas|páginas revisadas y \d+ decorativas de \d+ páginas físicas)\.\s*/u.exec(aviso);
  if (!inicio) return { aviso, detalle: "" };
  const despues = aviso.slice(inicio[0].length);
  const rangos = / · páginas (?:revisadas|decorativas|pendientes) \d+(?:[–-]\d+)?(?:, \d+(?:[–-]\d+)?)*\.\s*/gu;
  let fin = 0;
  for (const tramo of despues.matchAll(rangos)) fin = tramo.index + tramo[0].length;
  let nota = despues.slice(fin).trim().replace(
    "La respuesta es parcial: se omitieron afirmaciones sin respaldo suficiente o se alcanzó el límite de hallazgos.",
    "Parte de la consulta quedó por verificar."
  );
  if (!nota && (/^Revisión parcial/u.test(aviso) || / · páginas pendientes /u.test(aviso))) {
    nota = "Quedó documentación por verificar en el expediente.";
  }
  return { aviso: nota, detalle: aviso };
}

function recuperarContenidoPubli(turno) {
  if (turno.puntos || turno.aviso) return { parrafos: turno.puntos || [turno.texto], aviso: turno.aviso };
  const bloques = turno.texto.split(/\n\s*\n/u);
  const indice = bloques.findIndex(bloque => Boolean(revisionVisiblePubli(bloque).detalle));
  if (indice < 0) return { parrafos: [turno.texto] };
  return { parrafos: bloques.slice(0, indice), aviso: bloques.slice(indice).join(" ") };
}

function textoDeRespuestaPubli(parrafos, datos) {
  const puntos = parrafos.map((p, i) => {
    const prefijo = datos.numerada ? `${i + 1}. ` : "";
    return prefijo + [p.encabezado, p.texto].filter(Boolean).join("\n");
  });
  return [...puntos, revisionVisiblePubli(datos.aviso).aviso, ...(datos.detallesParaCopiar || [])].filter(Boolean).join("\n\n");
}


function agregarAccionCompartirPubli(tarjeta, compartir, titulo = "", destino = tarjeta, fuentesAgrupadas = []) {
  if (!tarjeta || !compartir) return;
  const boton = crear("button", { type: "button", className: "publi-compartir-accion", title: "Compartir con el equipo" });
  boton.setAttribute("aria-label", "Compartir con el equipo");
  boton.setAttribute("aria-haspopup", "dialog");
  boton.innerHTML = '<svg aria-hidden="true" viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="5" cy="10" r="2.3"/><circle cx="14.5" cy="4.5" r="2.3"/><circle cx="14.5" cy="15.5" r="2.3"/><path d="m7.1 8.8 5.3-3.1m-5.3 5.5 5.3 3.1"/></svg><span>Compartir</span>';
  boton.addEventListener("click", () => {
    const asunto = titulo || tarjeta.querySelector("h2,h3")?.textContent.trim() || "Respuesta de Publi";
    const enlacesTarjeta = Array.from(tarjeta.querySelectorAll("a[href]"));
    const locales = enlacesTarjeta.filter(enlace => enlace.protocol === "blob:");
    let contenido = tarjeta.querySelector("textarea")?.value.trim() || Array.from(tarjeta.children)
      .filter(elemento => elemento !== boton && !elemento.querySelector("[data-publi-ver-fuentes], [data-publi-ver-ficha]"))
      .map(elemento => {
        let texto = elemento.innerText.trim();
        for (const enlace of locales) {
          const etiqueta = enlace.textContent.trim();
          if (etiqueta) texto = texto.replaceAll(etiqueta,
            etiqueta.replace(/^(?:abrir|ver|descargar)\s+(?:el\s+)?/i, "") + " (archivo local no incluido)");
        }
        return texto;
      }).filter(Boolean).join("\n\n");
    if (locales.length) contenido += "\n\nSe comparte el resultado; el archivo local no se incluye.";
    const fuentes = new Map();
    for (const enlace of enlacesTarjeta) {
      const comercial = enlace.dataset?.publiSuplidor === "true";
      const url = comercial ? urlDeSitioSuplidorPubli(enlace.href) : urlDeFuentePubli({ url: enlace.href });
      if (url && !fuentes.has(url.href) && fuentes.size < 10) {
        fuentes.set(url.href, comercial ? { etiqueta: "Sitio del suplidor", url: url.href, tipo: "suplidor" }
          : { etiqueta: enlace.textContent.trim().slice(0, 220), url: url.href });
      }
    }
    for (const documento of fuentesAgrupadas) {
      for (const [url, etiqueta] of documento.enlaces) {
        if (fuentes.size < 10 && !fuentes.has(url) && urlDeFuentePubli({ url })) {
          fuentes.set(url, { etiqueta: `${documento.nombre} · ${etiqueta}`.slice(0, 220), url });
        }
      }
    }
    compartir(asunto, contenido, Array.from(fuentes.values()), { archivoLocalNoIncluido: locales.length > 0 });
  });
  destino.append(boton);
}


function fuentesCompartidasPubli(fuentes) {
  const enlaces = fuentes.map(fuente => {
    if (fuente.tipo === "suplidor") {
      const url = urlDeSitioSuplidorPubli(fuente.url);
      return url ? `<a href="${escapar(url.href)}" target="_blank" rel="noopener noreferrer">Sitio del suplidor · ${escapar(url.hostname)}</a>` : "";
    }
    return enlacePubliOficial(fuente, fuente.etiqueta);
  }).filter(Boolean);
  return enlaces.length ? `<ul>${enlaces.map(enlace => `<li>${enlace}</li>`).join("")}</ul>` : "";
}


  function iniciarRespuestaPubli(textoEstado, vigente) {
    let respondio = false;
    const turno = crear("article", { className: "publi-turno-oficial" });
    turno.setAttribute("aria-label", "Respuesta de Publi");
    turno.innerHTML = '<div class="publi-bloque-oficial publi-respuesta"><p class="publi-autor">Publi</p><div class="publi-cuerpo-respuesta"></div></div>';
    const cuerpo = turno.querySelector(".publi-cuerpo-respuesta");
    const estado = crear("p", { className: "publi-pendiente", textContent: textoEstado });
    estado.setAttribute("role", "status");
    function mostrarTurno(terminada = false, seguir = true) {
      if (turno.parentElement !== conversacion) conversacion.append(turno);
      if (!seguir) return;
      const comienzo = flujo.scrollTop + turno.getBoundingClientRect().top - flujo.getBoundingClientRect().top;
      flujo.scrollTop = terminada && turno.offsetHeight > flujo.clientHeight - 24 ? Math.max(0, comienzo - 12) : flujo.scrollHeight;
    }
    const espera = setTimeout(() => {
      if (!vigente()) return;
      cuerpo.replaceChildren(estado);
      mostrarTurno();
    }, 400);
    return {
      progreso(texto) { estado.textContent = texto; },
      cerrar() {
        clearTimeout(espera);
        estado.remove();
        if (!respondio) turno.remove();
      },
      presentar(datos, contextoTurno = null) {
        clearTimeout(espera);
        if (!vigente() || respondio) return;
        respondio = true;
        const seguir = !turno.isConnected || flujo.scrollHeight - flujo.scrollTop - flujo.clientHeight < 64;
        const parrafos = (datos.parrafos || []).map(p => typeof p === "string" ? { texto: p } : p);
        if (datos.numerada && parrafos.length && parrafos.every(p => p.codigoFicha)) {
          ultimaLista = parrafos.map(p => p.codigoFicha);
        } else if (datos.fichas?.length > 1 && datos.fichas.every(f => f.codigo)) {
          ultimaLista = datos.fichas.map(f => f.codigo);
        }
        const textos = parrafos.map(p => {
          if (p.codigoFicha) {
            const destino = "#/licitacion/" + encodeURIComponent(p.codigoFicha);
            return `<strong><a href="${escapar(destino)}">${escapar(p.encabezado)}</a></strong>
              <p class="publi-monto-estimado">${escapar(p.texto)}</p>`;
          }
          const encabezado = p.encabezado ? `<p class="publi-encabezado-proceso"><strong>${escapar(p.encabezado)}</strong></p>` : "";
          return `${encabezado}<p>${escapar(p.texto)}</p>`;
        });
        const fuentes = agruparFuentesPubli([...parrafos.map(p => p.fuente), ...(datos.fuentes || [])]);
        const revision = revisionVisiblePubli(datos.aviso);
        const detalleRevision = revision.detalle
          ? `<details class="publi-revision"><summary>Detalle de la revisión</summary><p>${escapar(revision.detalle)}</p></details>` : "";
        const variasFichas = (datos.fichas?.length || 0) > 1;
        const etiquetaFichas = variasFichas ? `Ver fichas (${datos.fichas.length})` : "Ver ficha oficial";
        cuerpo.innerHTML = `${datos.numerada
          ? `<ol class="publi-enmienda-puntos">${textos.map(p => `<li>${p}</li>`).join("")}</ol>` : textos.join("")}
          ${datos.tabla ? tablaPubli(datos.tabla) : ""}
          ${revision.aviso ? `<p class="publi-aviso">${escapar(revision.aviso)}</p>` : ""}
          ${!fuentes.length && !datos.accionesDocumento ? detalleRevision : ""}
          ${datos.seguimiento ? `<p class="publi-seguimiento">${escapar(datos.seguimiento.texto)}</p>` : ""}
          ${datos.complemento || ""}
          ${datos.fichas?.length ? `<p><button type="button" class="publi-enlace" data-publi-ver-ficha aria-haspopup="dialog">${etiquetaFichas}</button></p>` : ""}
          ${fuentes.length || datos.accionesDocumento ? `<p class="publi-fuente"><button type="button" class="publi-enlace"
            data-publi-ver-fuentes aria-controls="publi-panel" aria-expanded="false" aria-haspopup="dialog"><svg aria-hidden="true" viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 3h8l4 4v10H4z M12 3v5h4 M7 11h6m-6 3h4"/></svg>Ver fuente</button></p>` : ""}`;
        cuerpo.querySelector("[data-publi-ver-ficha]")?.addEventListener("click", e =>
          abrirPanel(variasFichas ? "Fichas oficiales" : "Ficha oficial", fichasPubliOficial(datos.fichas), e.currentTarget));
        cuerpo.querySelector("[data-publi-ver-fuentes]")?.addEventListener("click", e =>
          abrirPanel(fuentes.length > 1 ? "Fuentes de la respuesta" : "Fuente de la respuesta", fuentesPubliHtml(fuentes) + (datos.accionesDocumento || "") + detalleRevision, e.currentTarget, true));
        const codigoParaConsulta = datos.codigoFicha || contextoTurno?.codigo;
        if (pro && !datos.entregable && contextoTurno?.herramienta === "oficial"
            && !contextoTurno.privado && codigoParaConsulta && fuentes.length) {
          const borrador = crear("button", { type: "button", className: "publi-utilidad publi-preparar-consulta", textContent: "Redactar mi consulta" });
          borrador.addEventListener("click", () => {
            if (boton.disabled) return;
            if (panelPubli.open) {
              origenPanel = null;
              panelPubli.close();
            }
            prepararMensaje("consultas", contextoTurno.mensaje || "");
            codigoConsulta.value = codigoParaConsulta;
          });
          turno.append(borrador);
        }
        if (datos.entregable?.tipo === "Borrador editable" && contextoTurno?.herramienta === "consultas") {
          const detalle = crear("details", { className: "publi-borrador-en-chat" });
          detalle.append(crear("summary", {textContent: "Abrir borrador editable"}), datos.entregable.contenido);
          turno.append(detalle);
        } else if (datos.entregable) {
          const { titulo, tipo, contenido } = datos.entregable;
          const entrega = crear("div", { className: "publi-entregable" });
          entrega.innerHTML = `<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none"
            stroke="currentColor" stroke-width="1.5"><path d="M6 3h8l4 4v14H6z M14 3v5h4 M9 12h6m-6 4h6"/></svg>
            <div><strong>${escapar(titulo)}</strong><span>${escapar(tipo)}</span></div>
            <button type="button" class="publi-utilidad" aria-haspopup="dialog"
              aria-label="Abrir ${escapar(titulo)}">Abrir</button>`;
          entrega.querySelector("button").addEventListener("click", e => abrirPanel(titulo, contenido, e.currentTarget));
          turno.append(entrega);
        }
        const acciones = crear("div", { className: "publi-acciones-respuesta" });
        acciones.innerHTML = `<button type="button" class="publi-enlace" data-publi-copiar>Copiar</button>
          ${contextoTurno && !contextoTurno.privado && !soloEmpresa ? '<button type="button" class="publi-enlace" data-publi-corregir>Corregir</button>' : ""}
          <span class="solo-lectores" role="status"></span>`;
        const estadoAccion = acciones.querySelector("[role=status]");
        acciones.querySelector("[data-publi-copiar]").addEventListener("click", async e => {
          const control = e.currentTarget;
          const texto = textoDeRespuestaPubli(parrafos, datos);
          try {
            await navigator.clipboard.writeText(texto);
            estadoAccion.textContent = "Respuesta copiada.";
            control.textContent = "Copiado";
          } catch (_) {
            const seleccion = window.getSelection();
            const rango = document.createRange();
            rango.selectNodeContents(cuerpo);
            seleccion.removeAllRanges();
            seleccion.addRange(rango);
            estadoAccion.textContent = "Puedes copiar el texto seleccionado con el teclado.";
          }
        });
        acciones.querySelector("[data-publi-corregir]")?.addEventListener("click", () => prepararCorreccion(contextoTurno));
        if (datos.compartible && !contextoTurno?.privado) agregarAccionCompartirPubli(cuerpo, compartir, datos.tituloCompartir, acciones, fuentes);
        turno.append(acciones);
        mostrarTurno(true, seguir);
        if (!restaurando && admiteCopia) {
          const lista = datos.numerada && parrafos.length && parrafos.every(p => p.codigoFicha);
          const sencillas = parrafos.map(p => ({texto:p.texto || "", ...(p.encabezado ? {encabezado:p.encabezado} : {}),
            ...(p.fuente && urlDeFuentePubli(p.fuente) ? {fuente:fuenteDeCopiaPubli(p.fuente)} : {})}));
          const fuentesOficiales = (datos.fuentes || []).filter(f => urlDeFuentePubli(f)).map(fuenteDeCopiaPubli);
          const sencilla = !datos.tabla && !datos.entregable && !datos.accionesDocumento
            && !datos.fichas?.length && (!datos.complemento || cuerpo.querySelector(".publi-ir-ficha"));
          const oficialOCatalogo = ["oficial", "catalogo"].includes(contextoTurno?.herramienta);
          if (oficialOCatalogo && !contextoTurno.documento && !contextoTurno.privado && (lista || sencilla)) {
            const enlace = cuerpo.querySelector(".publi-ir-ficha a");
            turnosParaRecuperar.push(lista ? { autor:"publi", licitaciones:parrafos.map(p => ({
              codigo:p.codigoFicha, titulo:p.encabezado, monto:p.texto,
            })) } : { autor:"publi", texto:[...parrafos.map(p=>p.texto), datos.aviso, datos.seguimiento?.texto].filter(Boolean).join("\n\n"),
              ...(fuentes.length || datos.numerada || revision.detalle ? {puntos:sencillas, numerada:!!datos.numerada,
                fuentes:fuentesOficiales, aviso:[datos.aviso, datos.seguimiento?.texto].filter(Boolean).join(" ")} : {}),
              ...(enlace ? {codigoFicha:decodeURIComponent(enlace.hash.slice("#/licitacion/".length))} : {}) });
            guardarCopiaDePestana();
          } else {
            // Adjuntos, informes, borradores y documentos privados solo viajan en el DOM de esta sesión.
            admiteCopia = false;
            turnosParaRecuperar.length = 0;
            // La copia ya guardada contiene solo los turnos públicos anteriores.
          }
        }
      },
    };
  }

  function abrirPanel(titulo, contenido, origen, esFuente = false) {
    if (esFuente && panelPubli.open && origenPanel === origen) { panelPubli.close(); return; }
    if (origenPanel?.hasAttribute("aria-expanded")) origenPanel.setAttribute("aria-expanded", "false");
    if (panelPubli.open && panelPubli.hasAttribute("data-fuente") !== esFuente) panelPubli.close();
    panelPubli.toggleAttribute("data-fuente", esFuente);
    if (esFuente) origen.setAttribute("aria-expanded", "true");
    if (contenido !== panelBiblioteca) guardarBiblioteca();
    $("#publi-panel-titulo").textContent = titulo;
    if (typeof contenido === "string") contenidoPanel.innerHTML = contenido;
    else contenidoPanel.replaceChildren(contenido);
    origenPanel = origen;
    if (!panelPubli.open) {
      origen?.focus({ preventScroll: true });
      if (esFuente) {
        panelPubli.show();
        panelPubli.querySelector("button").focus({ preventScroll: true });
        const respuesta = origen.closest(".publi-turno-oficial");
        if (respuesta && panelPubli.getBoundingClientRect().top >= flujo.getBoundingClientRect().bottom - 2) {
          flujo.scrollTop += respuesta.getBoundingClientRect().top - flujo.getBoundingClientRect().top - 12;
        }
      } else panelPubli.showModal();
    } else {
      panelPubli.querySelector("button").focus({ preventScroll: true });
    }
  }
  raiz.addEventListener("keydown", e => {
    if (e.key === "Escape" && panelPubli.open && panelPubli.hasAttribute("data-fuente")) {
      e.preventDefault(); panelPubli.close();
    }
  });
  panelPubli.addEventListener("close", () => {
    if (panelPubli.open) return;
    guardarBiblioteca();
    if (origenPanel?.hasAttribute("aria-expanded")) origenPanel.setAttribute("aria-expanded", "false");
    panelPubli.removeAttribute("data-fuente");
    contenidoPanel.replaceChildren();
    if (origenPanel?.getClientRects().length) origenPanel.focus({ preventScroll: true });
    origenPanel = null;
  });

function compartir(asunto, contenido, fuentes) {
  $("#publi-compartir-asunto").value=asunto;
  $("#publi-compartir-texto").value=contenido;
  $("#publi-compartir-fuentes").innerHTML=fuentesCompartidasPubli(fuentes);
  $("#publi-compartir-estado").textContent="";
  dlgEquipo.showModal();
}
function prepararCorreccion() { campo.focus(); campo.select(); }
function prepararMensaje() { campo.focus(); }
function respuesta(i) {
  const item=turnos[i];
  const r=iniciarRespuestaPubli("",()=>true);
  r.presentar({...item, compartible:true}, {mensaje:item.pregunta,herramienta:"oficial",codigo});
  r.cerrar();
}
function pregunta(i) {
  const linea=crear("div",{className:"publi-mensaje-propio"});
  linea.append(crear("p",{className:"publi-autor",textContent:"Tú"}),crear("p",{textContent:turnos[i].pregunta}));
  conversacion.append(linea);
}
function mostrar(i, soloPregunta=false) {
  intercambio=i;
  const expediente=$("[data-publi-expediente]"); expediente.hidden=false; expediente.textContent=codigo;
  if(panelPubli.open)panelPubli.close();
  conversacion.replaceChildren();
  inicio.hidden=true; campo.value="";
  pregunta(i); if(!soloPregunta)respuesta(i);
  {
    conversacion.querySelectorAll("[data-publi-corregir], .publi-preparar-consulta").forEach(control=>{
      control.disabled=true; control.title="Disponible en la plataforma de Publicola";
    });
  }
  anteriores.hidden=false; anteriores.textContent=i===1?"Ver la pregunta sobre el plazo":"Ver la pregunta sobre el lote";
  anteriores.setAttribute("aria-expanded","false");
  flujo.scrollTop=flujo.scrollHeight;
}
anteriores.addEventListener("click",()=>mostrar(1-intercambio));
$("#publi-compartir-cerrar").addEventListener("click",()=>dlgEquipo.close());
$("#publi-compartir-formulario").addEventListener("submit",e=>e.preventDefault());
$("#publi-formulario").addEventListener("submit",e=>{e.preventDefault();mostrar(intercambio);});
mostrar(1);
campo.readOnly=true;
campo.placeholder="Esta muestra permite recorrer las dos preguntas grabadas.";
boton.disabled=true;
$("[data-historial-charlas]").addEventListener("click",evento=>{
 const lista=crear("div",{className:"publi-lista-fuentes"});
 turnos.forEach((turno,i)=>{
   const elegir=crear("button",{type:"button",className:"publi-utilidad",textContent:turno.pregunta});
   elegir.addEventListener("click",()=>{panelPubli.close();mostrar(i);});
   lista.append(elegir);
 });
 abrirPanel("Preguntas de la muestra",lista,evento.currentTarget);
});
$("#abrir-menu")?.addEventListener("click",()=>{const n=$("#navegacion"); n.toggleAttribute("data-abierto");});
