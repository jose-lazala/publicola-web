import {normalizar} from "./buscador.js?v=20261204planes";
import {dinero, fechaDeMuestra} from "./planes-web.js?v=20261205web";
import {mensajeDePedido, renglonTexto} from "./catalogo-planes.js?v=20261205web";

const vigenciaEnDias = 15;

function referencia(tipo) {
  return "M-" + tipo + "-" + crypto.randomUUID().slice(0, 8).toUpperCase();
}

async function descargarPdf(boton, tipo, marca, datos, avisar) {
  boton.disabled = true;
  try {
    const {generarDocumento} = await import("./documentos-muestra.js?v=20261205web");
    const pdf = await generarDocumento(tipo, marca, datos);
    const enlace = document.createElement("a");
    enlace.href = URL.createObjectURL(pdf);
    enlace.download = pdf.name;
    document.body.append(enlace);
    enlace.click();
    enlace.remove();
    setTimeout(() => URL.revokeObjectURL(enlace.href), 30000);
  } catch {
    avisar("No se pudo preparar el PDF de muestra. Intenta descargarlo de nuevo.");
  } finally {
    boton.disabled = false;
  }
}

export function conectarSolicitudes(root, catalogo, marcaActual, irAContacto, abrirCatalogo) {
  const q = selector => root.querySelector(selector);
  const historial = q("[data-chat-log]");
  const consulta = q("#pw-inquiry");
  const contacto = q("#pw-reply");
  const confirmacion = q("[data-confirmation]");
  const dialogo = q("[data-request-dialog]");
  const dialogoEmpresa = q("[data-owner-dialog]");
  const panelResultado = q("[data-chat-result]");
  const registros = [];
  const detallesDelComprador = [];
  let empresaActual = "";
  let recibo = null;
  let borrador = null;
  let porConfirmar = "";
  let resultadoActivo = "";
  let resumenAsistente = "";

  function avisar(texto) {
    q("[data-status]").textContent = texto;
  }

  function burbuja(texto, delCliente = false) {
    const mensaje = document.createElement("p");
    mensaje.className = delCliente ? "pw-chat-user" : "pw-chat-assistant";
    mensaje.textContent = texto;
    historial.append(mensaje);
    if (historial.children.length > 20) historial.firstElementChild.remove();
    historial.scrollTop = historial.scrollHeight;
  }

  function limpiarResultado() {
    resultadoActivo = "";
    borrador = null;
    panelResultado.hidden = true;
  }

  function cambiarNegocio() {
    const marca = marcaActual();
    const identidad = JSON.stringify([marca.nombre, marca.actividad]);
    if (identidad === empresaActual) return;
    empresaActual = identidad;
    registros.length = 0;
    detallesDelComprador.length = 0;
    recibo = null;
    confirmacion.hidden = true;
    historial.replaceChildren();
    limpiarResultado();
    burbuja("Hola, soy el asistente de " + marca.nombre + ". Puedo ayudarte con " +
      (marca.esCatalogo ? "los productos" : "los servicios") + ", los horarios y las cotizaciones.");
  }

  function resultado(texto, acciones = {}) {
    q("[data-chat-result-text]").textContent = texto;
    q("[data-download-quote]").hidden = !acciones.descarga;
    q("[data-chat-confirm]").hidden = !acciones.confirmar;
    q("[data-chat-catalog]").hidden = !acciones.catalogo;
    panelResultado.hidden = false;
  }

  function mostrarBorrador() {
    const pedido = catalogo.seleccion();
    if (!pedido.renglones.length) {
      borrador = null;
      resultado("Añade productos o servicios y sus cantidades en el catálogo para preparar un borrador.", {catalogo:true});
      return;
    }
    if (!pedido.preciosCompletos || !pedido.disponible) {
      borrador = null;
      resultado("La empresa debe confirmar el precio o la disponibilidad de parte de esta selección. Puedo preparar el resumen para que te atienda una persona.");
      return;
    }
    const fecha = borrador?.fecha || new Date();
    const vencimiento = new Date(fecha.getTime() + vigenciaEnDias * 86400000);
    borrador = {pedido, fecha, vencimiento, referencia:borrador?.referencia || referencia("COT")};
    resultado([
      "Borrador de cotización · Muestra",
      ...pedido.renglones.map(item => renglonTexto(item, true)),
      "Total: " + dinero(pedido.total),
      "Vigencia de muestra hasta el " + fechaDeMuestra(vencimiento) + "."
    ].join("\n"), {descarga:true, confirmar:true});
  }

  function mostrarResumen() {
    const marca = marcaActual();
    const pedido = catalogo.seleccion();
    const notas = detallesDelComprador.length ? detallesDelComprador.map(s => "• " + s) : ["Quisiera hablar con alguien de tu equipo."];
    const lineas = pedido.renglones.map(item => "• " + renglonTexto(item, pedido.preciosCompletos && pedido.disponible));
    const total = lineas.length && pedido.preciosCompletos && pedido.disponible ? ["Total de muestra: " + dinero(pedido.total)] : [];
    resumenAsistente = ["Hola, " + marca.nombre + ". El asistente preparó este resumen de mi consulta:", ...notas,
      ...(lineas.length ? ["Artículos seleccionados:", ...lineas, ...total] : [])].join("\n");
    resultado("Mensaje de muestra para WhatsApp\n\n" + resumenAsistente, {confirmar:true});
  }

  function actualizarSeleccion() {
    if (resultadoActivo === "cotizar") mostrarBorrador();
    if (resultadoActivo === "persona") mostrarResumen();
  }

  function responder(texto) {
    const marca = marcaActual();
    const pregunta = normalizar(texto);
    if (/\b(humano|persona|vendedor|agente|whatsapp|alguien)\b/.test(pregunta)) return "persona";
    if (/\b(cotizar|cotizacion|borrador)\b/.test(pregunta) && catalogo.seleccion().renglones.length) return "cotizar";

    limpiarResultado();
    const articulo = marca.fichas.find(ficha => pregunta.includes(normalizar(ficha.nombre))) ||
      marca.fichas.find(ficha => normalizar(ficha.nombre).split(" ").some(palabra => palabra.length >= 5 &&
        pregunta.split(" ").includes(palabra)));
    if (/\b(horario|horarios|abren|cierran|atienden|hora)\b/.test(pregunta)) {
      burbuja("Nuestro horario de muestra es de lunes a viernes, de 8:00 a. m. a 5:00 p. m.");
    } else if (/\b(cobertura|provincia|zona|municipio|llegan|entrega|entregan)\b/.test(pregunta)) {
      burbuja("Nuestra cobertura de muestra abarca " + marca.cobertura + ". Dime en qué sector necesitas atención para confirmarlo.");
    } else if (/\b(condiciones|pago|pagos|reserva|reservar|garantia)\b/.test(pregunta)) {
      burbuja(marca.esCatalogo
        ? "En esta muestra, los pedidos se confirman con la empresa por WhatsApp. Allí acordamos la entrega y el pago."
        : "En esta muestra, la empresa confirma el alcance, los horarios y el pago de cada servicio antes de agendarlo.");
    } else if (/\b(precio|precios|cuesta|costo|costos|vale|importe)\b/.test(pregunta)) {
      burbuja(articulo && !articulo.agotado && articulo.precioFijo !== null
        ? articulo.nombre + " cuesta " + dinero(articulo.precioFijo) + " por " + articulo.unidad + " en esta muestra."
        : "Puedes elegir tus artículos y cantidades en el catálogo. La empresa confirma el importe de los artículos sin precio fijo.");
    } else if (articulo) {
      burbuja(articulo.nombre + ". " + articulo.descripcion + (articulo.agotado ? " Este artículo figura como agotado." : ""));
    } else if (/\b(servicio|servicios|productos|catalogo|ofrecen|venden|consultar|oferta)\b/.test(pregunta)) {
      burbuja("En " + marca.nombre + " puedes consultar " + marca.oferta.join(", ") + ". ¿Cuál te interesa?");
    } else {
      burbuja("Puedo orientarte sobre " + marca.oferta.join(", ") + ". Si tu consulta requiere más detalles, elige «Hablar con alguien» y prepararé el resumen.");
    }
    return "";
  }

  function accion(accion, texto) {
    burbuja(texto, true);
    if (accion === "servicio") {
      responder(texto);
      return;
    }
    resultadoActivo = accion;
    actualizarSeleccion();
  }

  function registrar(resumen, respuesta) {
    const marca = marcaActual();
    recibo = {fecha:new Date(), referencia:referencia("SOL"), resumen, contacto:respuesta.trim(), estado:"pendiente", marca};
    registros.unshift(recibo);
    q("[data-receipt-summary]").textContent =
      recibo.referencia + " · " + fechaDeMuestra(recibo.fecha) + "\n" + recibo.resumen;
    confirmacion.hidden = false;
    irAContacto();
    confirmacion.scrollIntoView({block:"nearest"});
    avisar("Solicitud de muestra recibida. Referencia " + recibo.referencia + ".");
  }

  function confirmar(resumen) {
    porConfirmar = resumen;
    q("[data-request-preview]").textContent = resumen;
    q("#pw-request-reply").value = contacto.value;
    dialogo.showModal();
  }

  function verRegistros() {
    const lista = q("[data-owner-list]");
    lista.replaceChildren();
    if (!registros.length) {
      const vacio = document.createElement("p");
      vacio.textContent = "Confirma una solicitud de muestra desde el catálogo, el formulario o el asistente para verla aquí.";
      lista.append(vacio);
    }
    for (const solicitud of registros) {
      const tarjeta = document.createElement("article");
      const encabezado = document.createElement("h3");
      encabezado.textContent = solicitud.referencia;
      const fecha = document.createElement("p");
      fecha.textContent = fechaDeMuestra(solicitud.fecha) + " · " + (solicitud.contacto || "Sin contacto indicado");
      const resumen = document.createElement("p");
      resumen.className = "pw-wrap-text";
      resumen.textContent = solicitud.resumen;
      const campo = document.createElement("label");
      campo.className = "pw-field";
      campo.textContent = "Estado de la solicitud";
      const estado = document.createElement("select");
      estado.setAttribute("aria-label", "Estado de " + solicitud.referencia);
      estado.replaceChildren(...["Pendiente", "Cotizada", "Cerrada"].map(s => new Option(s, s.toLowerCase())));
      estado.value = solicitud.estado;
      estado.addEventListener("change", () => {
        solicitud.estado = estado.value;
        avisar("La solicitud de muestra está " + estado.value + ".");
      });
      campo.append(estado);
      tarjeta.append(encabezado, fecha, resumen, campo);
      lista.append(tarjeta);
    }
    dialogoEmpresa.showModal();
  }

  q("#pw-demo-contact").addEventListener("submit", evento => {
    evento.preventDefault();
    consulta.setCustomValidity(consulta.value.trim() ? "" : "Escribe una consulta de muestra.");
    if (!consulta.reportValidity()) return;
    const interes = q("#pw-interest").selectedOptions[0];
    const resumen = [interes?.value ? interes.textContent : "", consulta.value.trim()].filter(Boolean).join("\n");
    registrar(resumen, contacto.value);
    consulta.value = "";
    contacto.value = "";
  });
  consulta.addEventListener("input", () => consulta.setCustomValidity(""));

  q("[data-confirm-request]").addEventListener("submit", evento => {
    evento.preventDefault();
    dialogo.close();
    registrar(porConfirmar, q("#pw-request-reply").value);
  });

  q("[data-chat-form]").addEventListener("submit", evento => {
    evento.preventDefault();
    const campo = q("#pw-chat-input");
    const texto = campo.value.trim();
    if (!texto) return;
    detallesDelComprador.push(texto);
    burbuja(texto, true);
    const destino = responder(texto);
    if (destino) {
      resultadoActivo = destino;
      actualizarSeleccion();
    }
    campo.value = "";
  });

  root.addEventListener("click", evento => {
    const boton = evento.target.closest("button");
    if (!boton) return;
    if (boton.hasAttribute("data-download-presentation")) {
      descargarPdf(boton, "presentacion", marcaActual(), null, avisar);
    } else if (boton.hasAttribute("data-download-receipt") && recibo) {
      descargarPdf(boton, "comprobante", recibo.marca, recibo, avisar);
    } else if (boton.hasAttribute("data-download-quote") && borrador) {
      descargarPdf(boton, "borrador", marcaActual(), borrador, avisar);
    } else if (boton.hasAttribute("data-confirm-cart")) {
      confirmar(mensajeDePedido(marcaActual().nombre, catalogo.seleccion(), catalogo.modalidad()));
    } else if (boton.dataset.chatAction) {
      accion(boton.dataset.chatAction, boton.textContent);
    } else if (boton.hasAttribute("data-chat-confirm")) {
      const resumen = resultadoActivo === "cotizar" && borrador
        ? mensajeDePedido(marcaActual().nombre, borrador.pedido, "pedido") : resumenAsistente;
      confirmar(resumen);
    } else if (boton.hasAttribute("data-chat-catalog")) {
      abrirCatalogo();
    } else if (boton.hasAttribute("data-owner")) {
      verRegistros();
    }
  });

  return {cambiarNegocio, actualizarSeleccion};
}
