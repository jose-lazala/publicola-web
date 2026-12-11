import {sectores} from "./catalogo.js?v=20261204catalogos";
import {normalizar, mismoNombre} from "./buscador.js?v=20261204planes";
import {fichasDeCatalogo} from "./contenido-planes.js?v=20261211secciones";
import {dinero, tipoDeSolicitud, planesWeb} from "./planes-web.js?v=20261211secciones";

export const precioMaximo = 99999999999;
export const claveDeFicha = /^(?:propio-\d|[0-9]{1,2}-[0-9]{1,2})$/;
export const precioValido = valor => valor === null || (Number.isInteger(valor) && valor >= 0 && valor <= precioMaximo);

export function fichasDeMuestra(actividad, datos) {
  const originales = sectores[actividad].servicios;
  if (datos.propios.length) {
    return datos.propios.map((item, index) => ({
      clave: "propio-" + index,
      categoria: datos.sector.propiedades ? "Propiedades" : datos.sector.catalogo ? "Productos" : "Servicios",
      descripcion: datos.servicios[index][1],
      ...item
    }));
  }

  const lineas = datos.sector.consultas ? originales : datos.servicios;
  return lineas.flatMap(([categoria, descripcion], grupo) => {
    const numero = originales.findIndex(([nombre]) => mismoNombre(nombre, categoria));
    const fichas = fichasDeCatalogo[actividad]?.[numero] || [categoria];
    return fichas.map((ficha, posicion) => {
      const contenido = typeof ficha === "string" ? { nombre: ficha } : ficha;
      const precioFijo = datos.sector.propiedades || datos.sector.citas ? null : (grupo + 1) * 25000 + posicion * 7500;
      return {
        clave: grupo + "-" + posicion, categoria, descripcion,
        unidad: datos.sector.catalogo ? "unidad" : "servicio",
        precioFijo, ...contenido
      };
    });
  }).slice(0, 30);
}

export function renglonTexto(item, incluirPrecio = false) {
  if (item.tipo === "propiedad" || item.tipo === "cita") return item.nombre + (item.ubicacion ? " · " + item.ubicacion : "");
  const base = item.cantidad + " × " + item.nombre + " (" + item.unidad + ")";
  return incluirPrecio && item.precioFijo !== null
    ? base + " · " + dinero(item.precioFijo) + " por " + item.unidad + " = " + dinero(item.subtotal)
    : base;
}

export function mensajeDePedido(empresa, pedido, modo) {
  if (pedido.tipo === "propiedad" || pedido.tipo === "cita") {
    const visita = pedido.tipo === "propiedad";
    return ["Hola, " + empresa + ". " + (visita ? "Me interesan estas opciones:" : "Quisiera solicitar una cita para:"),
      ...pedido.renglones.map(item => "• " + renglonTexto(item)),
      visita ? "¿Me confirman la disponibilidad y los horarios de visita?" : "¿Qué horarios tienen disponibles?"].join("\n");
  }
  const fijo = modo === "pedido";
  return [
    "Hola, " + empresa + ". " + (fijo ? "Quisiera hacer este pedido:" : "Quisiera cotizar lo siguiente:"),
    ...pedido.renglones.map(item => "• " + renglonTexto(item, fijo)),
    fijo ? "Total: " + dinero(pedido.total) : "¿Me indican el precio y la disponibilidad?",
    fijo ? "¿Me confirman el pedido y cómo lo puedo recibir?" : ""
  ].filter(Boolean).join("\n");
}

export function conectarCatalogo(root, {mostrarCatalogo, enlaceDeFicha, alCambiar}) {
  const q = selector => root.querySelector(selector);
  const filtro = q("#pw-filter");
  const categorias = q("#pw-category");
  const cuadricula = q("[data-catalog-grid]");
  const destacados = q("[data-home-catalog]");
  const modo = q("#pw-mode");
  const pedido = new Map();
  let elementos = new Map();
  let visibles = [];
  let empresa = "";
  let firma = "";
  let avanzado = false;
  let tipo = "";
  const consulta = () => tipo === "propiedad" || tipo === "cita";
  let mostrarMensaje = false;

  function actualizar(datos, plan, lista, modalidad) {
    tipo = tipoDeSolicitud(datos.sector);
    const identidad = JSON.stringify([datos.nombre, datos.actividad, lista.map(item => [item.clave, item.nombre, item.unidad])]);
    if (firma !== identidad) {
      firma = identidad;
      pedido.clear();
      filtro.value = "";
      categorias.value = "";
      mostrarMensaje = false;
    }
    empresa = datos.nombre;
    avanzado = plan !== "esencial";
    visibles = lista.slice(0, planesWeb[plan].fichas).map(item => ({...item, tipo}));
    elementos = new Map(visibles.map(item => [item.clave, item]));
    // En Esencial no hay controles para retirar un filtro del plan anterior.
    if (!avanzado) {
      filtro.value = "";
      categorias.value = "";
    }
    modo.value = consulta() || !avanzado ? "cotizar" : modalidad;
    const anterior = categorias.value;
    categorias.replaceChildren(
      new Option("Todas las categorías", ""),
      ...Array.from(new Set(visibles.map(item => item.categoria)), nombre => new Option(nombre, nombre))
    );
    if ([...categorias.options].some(opcion => opcion.value === anterior)) categorias.value = anterior;
    q("[data-catalog-tools]").hidden = !avanzado;
    q("[data-catalog-count]").hidden = !avanzado;
    q("[data-order-mode]").hidden = !avanzado || consulta();
    q(".pw-cart").hidden = !avanzado;
    q("[data-catalog-term]").textContent = datos.sector.propiedades ? "propiedades" : datos.sector.catalogo ? "productos" : "servicios";
    dibujarModalidad();
    return visibles;
  }

  function elemento(tag, clase, texto) {
    const nodo = document.createElement(tag);
    if (clase) nodo.className = clase;
    if (texto) nodo.textContent = texto;
    return nodo;
  }

  function boton(accion, texto, clase) {
    const nodo = elemento("button", clase, texto);
    nodo.type = "button";
    nodo.dataset[accion[0]] = accion[1];
    return nodo;
  }

  function fotografia([archivo, descripcion]) {
    const img = elemento("img", "pw-item-photo");
    img.width = 960;
    img.height = 640;
    img.alt = descripcion;
    img.decoding = "async";
    img.src = "./imagenes/" + archivo;
    return img;
  }

  function admitePedido(item) {
    return !item.agotado && (modo.value === "cotizar" || item.precioFijo !== null);
  }

  function ficha(item, destacada) {
    const tarjeta = elemento("article", "pw-item");
    tarjeta.dataset.item = item.clave;
    if (item.fotos) tarjeta.append(fotografia(item.fotos[0]));
    tarjeta.append(
      elemento("p", "pw-item-group", item.categoria),
      elemento("h3", null, item.nombre)
    );
    if (item.ubicacion) {
      tarjeta.append(
        elemento("p", "pw-item-place", item.ubicacion),
        elemento("p", "pw-item-description", item.caracteristicas)
      );
    }
    if (consulta() && !item.agotado && (tipo === "propiedad" || item.precioFijo !== null)) {
      tarjeta.append(elemento("p", "pw-item-price", item.precio ||
        (item.precioFijo === null ? "Precio por consultar" : dinero(item.precioFijo))));
    }
    if (avanzado && modo.value === "pedido" && !item.agotado) {
      const precio = item.precioFijo === null ? "Precio por consultar" : dinero(item.precioFijo) + " / " + item.unidad;
      tarjeta.append(elemento("p", "pw-item-price", precio));
    }
    if (item.agotado) tarjeta.append(elemento("p", "pw-item-stock", tipo === "producto" ? "Agotado" : "No disponible"));
    if (destacada) {
      if (!item.fotos) tarjeta.append(elemento("p", "pw-item-description", item.descripcion));
      const ir = boton(["ficha", item.clave], "Ver ficha →", "pw-item-go");
      ir.setAttribute("aria-label", "Ver ficha de " + item.nombre);
      tarjeta.append(ir);
      return tarjeta;
    }

    const detalle = document.createElement("details");
    const resumen = elemento("summary", "pw-item-more", item.fotos ? "Ver fotos y detalles" : "Ver ficha");
    resumen.setAttribute("aria-label", "Ver ficha de " + item.nombre);
    detalle.append(resumen, elemento("p", null, item.descripcion));
    if (item.fotos) detalle.append(fotografia(item.fotos[1]));
    if (avanzado) detalle.append(boton(["compartirFicha", item.clave], "Compartir ficha", "pw-item-go"));
    tarjeta.append(detalle);

    if (item.agotado) return tarjeta;
    const acciones = elemento("div", "pw-item-actions");
    tarjeta.append(acciones);
    if (!avanzado || !admitePedido(item)) {
      const texto = tipo === "propiedad" ? "Consultar esta propiedad" : tipo === "cita" ? "Solicitar una cita" : "Probar una consulta";
      const consultar = boton(["whatsapp", item.clave], texto);
      consultar.setAttribute("aria-label", texto + " " + item.nombre);
      acciones.append(consultar);
      return tarjeta;
    }

    const cantidad = elemento("label", null, "Cant.");
    cantidad.append(entradaCantidad(item));
    const texto = consulta() ? "Añadir a mi consulta" : modo.value === "pedido" ? "Añadir al pedido" : "Añadir a cotización";
    const agregar = boton(["agregarItem", item.clave], consulta() && pedido.has(item.clave) ? "Quitar de mi consulta" : texto);
    if (consulta()) agregar.setAttribute("aria-pressed", String(pedido.has(item.clave)));
    agregar.setAttribute("aria-label", agregar.textContent + " " + item.nombre);
    if (!consulta()) acciones.append(cantidad);
    acciones.append(agregar);
    return tarjeta;
  }

  function entradaCantidad(item, enCarrito = false) {
    const entrada = document.createElement("input");
    entrada.type = "number";
    entrada.inputMode = "numeric";
    entrada.min = "1";
    entrada.max = "999";
    entrada.step = "1";
    entrada.value = String(pedido.get(item.clave) || 1);
    entrada.required = true;
    entrada.setAttribute("aria-label", "Cantidad de " + item.nombre + (enCarrito ? " en tu selección" : ""));
    return entrada;
  }

  function dibujarDestacados() {
    const categoriasVistas = new Set();
    const primeros = visibles.filter(item => {
      const clave = item.clave.startsWith("propio-") ? item.clave : item.categoria;
      if (categoriasVistas.has(clave)) return false;
      categoriasVistas.add(clave);
      return true;
    });
    destacados.replaceChildren(...primeros.map(item => ficha(item, true)));
  }

  function textoConteo(cantidad) {
    return cantidad === 0 ? "Prueba otra búsqueda o categoría."
      : cantidad === 1 ? "1 ficha de muestra" : cantidad + " fichas de muestra";
  }

  function dibujarCatalogo() {
    const texto = normalizar(filtro.value);
    const categoria = categorias.value;
    const coincidencias = visibles.filter(item =>
      (!categoria || categoria === item.categoria) &&
      normalizar([item.nombre, item.categoria, item.ubicacion].filter(Boolean).join(" ")).includes(texto)
    );
    cuadricula.replaceChildren(...coincidencias.map(item => ficha(item, false)));
    q("[data-catalog-count]").textContent = textoConteo(coincidencias.length);
  }

  function seleccion() {
    const renglones = [...pedido].flatMap(([clave, cantidad]) => {
      const item = elementos.get(clave);
      if (!item) return [];
      const subtotal = item.precioFijo === null ? null : cantidad * item.precioFijo;
      return [{ ...item, cantidad, subtotal }];
    });
    return {
      tipo, renglones,
      total: renglones.reduce((suma, item) => suma + (item.subtotal ?? 0), 0),
      preciosCompletos: renglones.every(item => item.subtotal !== null),
      disponible: renglones.every(item => !item.agotado)
    };
  }

  function actualizarTotales() {
    const datos = seleccion();
    const total = q("[data-cart-total]");
    const fijo = modo.value === "pedido";
    total.hidden = !fijo || !datos.renglones.length;
    total.textContent = datos.preciosCompletos && datos.disponible ? "Total: " + dinero(datos.total) : "Revisa los artículos seleccionados.";
    const botonMensaje = q("[data-cotizar-lista]");
    botonMensaje.disabled = !datos.renglones.length || !datos.disponible || (fijo && !datos.preciosCompletos);
    for (const boton of root.querySelectorAll("[data-agregar-item]")) {
      const elegido = pedido.has(boton.dataset.agregarItem);
      if (consulta()) {
        boton.setAttribute("aria-pressed", String(elegido));
        boton.textContent = elegido ? "Quitar de mi consulta" : "Añadir a mi consulta";
        boton.setAttribute("aria-label", boton.textContent + " " + elementos.get(boton.dataset.agregarItem).nombre);
      }
    }
    const mensaje = q("[data-order-message]");
    mensaje.hidden = !mostrarMensaje || botonMensaje.disabled;
    if (!mensaje.hidden) {
      q("[data-order-copy]").textContent = mensajeDePedido(empresa, datos, modo.value);
      q("[data-confirm-cart]").textContent = consulta() ? "Probar envío de consulta" : fijo ? "Probar confirmación del pedido" : "Probar solicitud de cotización";
    }
    alCambiar();
  }

  function dibujarPedido() {
    const lista = q("[data-cart-items]");
    const fijo = modo.value === "pedido";
    const filas = seleccion().renglones.map(item => {
      const fila = elemento("li");
      const contenido = elemento("div", "pw-cart-line");
      const nombre = elemento("strong", null, item.nombre);
      const importe = elemento("span", "pw-cart-line-price");
      const actualizarImporte = () => {
        if (item.agotado) importe.textContent = tipo === "producto" ? "Agotado" : "No disponible";
        else if (consulta()) importe.textContent = item.ubicacion || item.precio || "";
        else if (item.precioFijo === null && fijo) importe.textContent = "Precio por consultar";
        else importe.textContent = fijo
          ? dinero(item.precioFijo) + " / " + item.unidad + " · Subtotal: " + dinero(item.precioFijo * pedido.get(item.clave))
          : item.unidad;
      };
      const cantidad = entradaCantidad(item, true);
      cantidad.addEventListener("input", () => {
        if (!cantidad.validity.valid) return;
        pedido.set(item.clave, cantidad.valueAsNumber);
        const fichaCantidad = q('[data-catalog-grid] [data-item="' + item.clave + '"] input');
        if (fichaCantidad) fichaCantidad.value = cantidad.value;
        actualizarImporte();
        actualizarTotales();
      });
      cantidad.addEventListener("blur", () => {
        if (!cantidad.validity.valid) cantidad.value = String(pedido.get(item.clave));
      });
      actualizarImporte();
      contenido.append(nombre, importe);
      const quitar = boton(["quitarItem", item.clave], "Quitar");
      quitar.setAttribute("aria-label", "Quitar " + item.nombre);
      fila.append(contenido);
      if (!consulta()) fila.append(cantidad);
      fila.append(quitar);
      return fila;
    });
    lista.replaceChildren(...filas);
    lista.hidden = filas.length === 0;
    q("[data-cart-count]").textContent = filas.length === 0
      ? "Sin " + (tipo === "propiedad" ? "propiedades seleccionadas" : tipo === "producto" ? "productos seleccionados" : "servicios seleccionados")
      : filas.length === 1 ? "1 ficha seleccionada" : filas.length + " fichas seleccionadas";
    actualizarTotales();
  }

  function dibujarModalidad() {
    const fijo = modo.value === "pedido";
    q("#pw-cart-title").textContent = consulta() ? "Tu consulta" : fijo ? "Tu pedido" : "Tu solicitud de cotización";
    q("[data-mode-help]").textContent = fijo
      ? "Revisa los precios de muestra, las cantidades y el total. Tu empresa confirma los pedidos por WhatsApp."
      : "Reúne los artículos y las cantidades en un mensaje. Si ya tienes una lista en Excel o PDF, puedes adjuntarla directamente en el chat con la empresa.";
    dibujarCatalogo();
    dibujarDestacados();
    dibujarPedido();
  }

  function abrirFicha(clave, conservarEnlace = false) {
    if (!claveDeFicha.test(clave) || !visibles.some(item => item.clave === clave)) return false;
    filtro.value = "";
    categorias.value = "";
    dibujarCatalogo();
    mostrarCatalogo(conservarEnlace);
    const detalle = q('[data-catalog-grid] [data-item="' + clave + '"] details');
    detalle.open = true;
    detalle.querySelector("summary").focus({preventScroll: true});
    detalle.scrollIntoView({block: "nearest"});
    return true;
  }

  filtro.addEventListener("input", dibujarCatalogo);
  categorias.addEventListener("change", dibujarCatalogo);
  modo.addEventListener("change", () => {
    mostrarMensaje = false;
    dibujarModalidad();
  });
  root.addEventListener("click", async evento => {
    const pulsado = evento.target.closest("button");
    if (!pulsado) return;
    if (pulsado.dataset.ficha) {
      abrirFicha(pulsado.dataset.ficha);
    } else if (pulsado.dataset.agregarItem) {
      const cantidad = pulsado.closest(".pw-item").querySelector("input");
      const clave = pulsado.dataset.agregarItem;
      if (consulta()) {
        if (pedido.has(clave)) pedido.delete(clave);
        else pedido.set(clave, 1);
      } else {
        if (!cantidad.reportValidity()) return;
        pedido.set(clave, cantidad.valueAsNumber);
      }
      dibujarPedido();
    } else if (pulsado.dataset.quitarItem) {
      const clave = pulsado.dataset.quitarItem;
      pedido.delete(clave);
      const campo = q('[data-catalog-grid] [data-item="' + clave + '"] input');
      if (campo) campo.value = "1";
      dibujarPedido();
      (q("[data-cart-items] button") || campo || filtro).focus({preventScroll: true});
    } else if (pulsado.hasAttribute("data-cotizar-lista")) {
      mostrarMensaje = true;
      actualizarTotales();
      q("[data-order-message]").scrollIntoView({block: "nearest"});
    } else if (pulsado.dataset.compartirFicha) {
      q("[data-item-url]").value = enlaceDeFicha(pulsado.dataset.compartirFicha);
      q("[data-copy-status]").textContent = "";
      q("[data-item-share]").showModal();
    } else if (pulsado.hasAttribute("data-copy-item")) {
      const entrada = q("[data-item-url]");
      try {
        await navigator.clipboard.writeText(entrada.value);
        q("[data-copy-status]").textContent = "Enlace copiado.";
      } catch {
        entrada.select();
        q("[data-copy-status]").textContent = "Copia el enlace seleccionado.";
      }
    }
  });
  function copiarSitio() {
    const copia = q(".pw-site").cloneNode(true);
    copia.querySelector("[data-catalog-grid]").replaceChildren(...visibles.map(item => ficha(item, false)));
    copia.querySelector("[data-catalog-count]").textContent = textoConteo(visibles.length);
    for (const boton of copia.querySelectorAll('[data-agregar-item][aria-pressed="true"]')) {
      boton.textContent = "Añadir a mi consulta";
      boton.setAttribute("aria-pressed","false");
    }
    return copia;
  }

  return {actualizar, seleccion, abrirFicha, copiarSitio, modalidad: () => modo.value};
}
