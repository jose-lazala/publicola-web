import {normalizar} from "./buscador.js?v=20261204planes";
import {dinero, fechaDeMuestra} from "./planes-web.js?v=20261211secciones";
import {mensajeDePedido, renglonTexto} from "./catalogo-planes.js?v=20261211secciones";

const vigenciaEnDias = 15;

function referencia(tipo) {
  return "M-" + tipo + "-" + crypto.randomUUID().slice(0, 8).toUpperCase();
}

async function descargarPdf(boton, tipo, marca, datos, avisar) {
  boton.disabled = true;
  try {
    const {generarDocumento} = await import("./documentos-muestra.js?v=20261211secciones");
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
  const panelResultado = q("[data-chat-result]");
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
    const identidad = JSON.stringify([marca.nombre, marca.actividad, marca.cobertura,
      marca.fichas.map(({nombre, precioFijo, agotado}) => [nombre, precioFijo, agotado])]);
    if (identidad === empresaActual) return;
    empresaActual = identidad;
    detallesDelComprador.length = 0;
    recibo = null;
    confirmacion.hidden = true;
    historial.replaceChildren();
    consulta.value = "";
    contacto.value = "";
    q("#pw-chat-input").value = "";
    limpiarResultado();
    const tema = marca.tipo === "propiedad" ? "las propiedades y las visitas" : marca.tipo === "cita" ? "los servicios y las citas"
      : (marca.esCatalogo ? "los productos" : "los servicios") + ", los horarios y las cotizaciones";
    burbuja("Hola, soy el asistente de " + marca.nombre + ". Puedo ayudarte con " + tema + ".");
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
    if (pedido.tipo === "propiedad" || pedido.tipo === "cita") {
      borrador = null;
      if (!pedido.renglones.length || !pedido.disponible) {
        resultado(pedido.tipo === "propiedad" ? "Elige una propiedad disponible para solicitar una visita."
          : "Elige un servicio disponible para solicitar una cita.", {catalogo:true});
      } else {
        resumenAsistente = mensajeDePedido(marcaActual().nombre, pedido, "cotizar");
        resultado("Mensaje de muestra para WhatsApp\n\n" + resumenAsistente, {confirmar:true});
      }
      return;
    }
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
    const conPrecios = pedido.tipo !== "propiedad" && pedido.tipo !== "cita" && pedido.preciosCompletos && pedido.disponible;
    const lineas = pedido.renglones.map(item => "• " + renglonTexto(item, conPrecios));
    const total = lineas.length && conPrecios ? ["Total de muestra: " + dinero(pedido.total)] : [];
    resumenAsistente = ["Hola, " + marca.nombre + ". El asistente preparó este resumen de mi consulta:", ...notas,
      ...(lineas.length ? ["Mi selección:", ...lineas, ...total] : [])].join("\n");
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

    if ((marca.tipo === "propiedad" || marca.tipo === "cita") && /\b(visita|visitar|cita|agendar)\b/.test(pregunta)) return "cotizar";
    limpiarResultado();
    const articulo = marca.fichas.find(ficha => pregunta.includes(normalizar(ficha.nombre))) ||
      marca.fichas.find(ficha => normalizar(ficha.nombre).split(" ").some(palabra => palabra.length >= 5 &&
        pregunta.split(" ").includes(palabra)));
    if (/\b(horario|horarios|abren|cierran|atienden|hora)\b/.test(pregunta)) {
      burbuja("Nuestro horario de muestra es de lunes a viernes, de 8:00 a. m. a 5:00 p. m.");
    } else if (/\b(cobertura|provincia|zona|municipio|llegan|entrega|entregan)\b/.test(pregunta)) {
      burbuja("Nuestra cobertura de muestra abarca " + marca.cobertura + ". Dime en qué sector necesitas atención para confirmarlo.");
    } else if (/\b(condiciones|pago|pagos|reserva|reservar|garantia)\b/.test(pregunta)) {
      burbuja(marca.tipo === "propiedad" ? "Indica la propiedad que te interesa. El equipo te explicará las condiciones de venta o alquiler."
        : marca.esCatalogo
        ? "En esta muestra, los pedidos se confirman con la empresa por WhatsApp. Allí acordamos la entrega y el pago."
        : "En esta muestra, la empresa confirma el alcance, los horarios y el pago de cada servicio antes de agendarlo.");
    } else if (/\b(precio|precios|cuesta|costo|costos|vale|importe)\b/.test(pregunta)) {
      if (marca.tipo === "propiedad" || marca.tipo === "cita") {
        const fichas = articulo ? [articulo] : marca.fichas.slice(0, 3);
        burbuja(fichas.map(item => item.nombre + " · " + (item.agotado ? "No disponible"
          : item.precio || (item.precioFijo === null ? "Precio por consultar" : dinero(item.precioFijo)))).join("\n"));
        return "";
      }
      burbuja(articulo && !articulo.agotado && articulo.precioFijo !== null
        ? articulo.nombre + " cuesta " + dinero(articulo.precioFijo) + " por " + articulo.unidad + " en esta muestra."
        : "Puedes elegir tus artículos y cantidades en el catálogo. La empresa confirma el importe de los artículos sin precio fijo.");
    } else if (articulo) {
      burbuja(articulo.nombre + ". " + articulo.descripcion + (articulo.agotado ? " Esta opción no está disponible." : ""));
    } else if (!marca.oferta.length) {
      burbuja("No hay opciones disponibles en este momento. Puedes dejar una consulta desde Contacto.");
    } else if (/\b(servicio|servicios|productos|propiedades|catalogo|ofrecen|venden|consultar|oferta)\b/.test(pregunta)) {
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
    recibo = {fecha:new Date(), referencia:referencia("SOL"), resumen, contacto:respuesta.trim(), marca};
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
        ? q("[data-chat-result-text]").textContent : resumenAsistente;
      confirmar(resumen);
    } else if (boton.hasAttribute("data-chat-catalog")) {
      abrirCatalogo();
    }
  });

  return {cambiarNegocio, actualizarSeleccion};
}
