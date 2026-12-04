import {sectores} from "./catalogo.js";
import {normalizar, mismoNombre} from "./buscador.js?v=20261204planes";
import {fichasDeCatalogo} from "./contenido-planes.js?v=20261204planes";

export function conectarCatalogo(root, mostrarCatalogo) {
  const q = selector => root.querySelector(selector);
  const filtro = q("#pw-filter");
  const categorias = q("#pw-category");
  const cuadricula = q("[data-catalog-grid]");
  const destacados = q("[data-home-catalog]");
  const elementos = new Map();
  const pedido = new Map();
  let empresa = "";
  let firmaCatalogo = "";

  function actualizar(actividad, datos) {
    empresa = datos.nombre;
    const originales = sectores[actividad].servicios;
    const lineas = datos.sector.consultas ? originales : datos.servicios;
    const firma = JSON.stringify([actividad, datos.nombre, datos.actividad, lineas]);
    if (firma !== firmaCatalogo) {
      const ejemplos = fichasDeCatalogo[actividad];
      firmaCatalogo = firma;
      elementos.clear();
      pedido.clear();
      for (const [grupo, [categoria, descripcion]] of lineas.entries()) {
        const numero = originales.findIndex(([nombre]) => mismoNombre(nombre, categoria));
        const productos = (numero >= 0 ? ejemplos?.[numero] : undefined) || [categoria];
        for (const [posicion, nombre] of productos.entries()) {
          if (elementos.size >= 30) break;
          const clave = `${grupo}-${posicion}`;
          elementos.set(clave, { clave, nombre, categoria, descripcion, grupo });
        }
      }
      categorias.replaceChildren(
        new Option("Todas las categorías", ""),
        ...lineas.map(([categoria], grupo) => new Option(categoria, String(grupo)))
      );
      filtro.value = "";
    }
    q("[data-catalog-term]").textContent = datos.sector.catalogo ? "productos" : "servicios";
    dibujarCatalogo();
    dibujarDestacados();
    dibujarPedido();
  }

  function elemento(tag, clase, texto) {
    const nodo = document.createElement(tag);
    if (clase) nodo.className = clase;
    if (texto) nodo.textContent = texto;
    return nodo;
  }

  function ficha(item, destacada) {
    const tarjeta = elemento("article", "pw-item");
    tarjeta.dataset.item = item.clave;
    tarjeta.append(
      elemento("p", "pw-item-group", item.categoria),
      elemento("h3", null, item.nombre)
    );
    if (destacada) {
      const ir = elemento("button", "pw-item-go", "Ver ficha →");
      ir.type = "button";
      ir.dataset.ficha = item.clave;
      ir.setAttribute("aria-label", "Ver ficha de " + item.nombre);
      tarjeta.append(ir);
      return tarjeta;
    }

    const detalle = document.createElement("details");
    const resumen = elemento("summary", "pw-item-more", "Ver ficha");
    resumen.setAttribute("aria-label", "Ver ficha de " + item.nombre);
    detalle.append(resumen, elemento("p", null, item.descripcion));

    const acciones = elemento("div", "pw-item-actions");
    const cantidad = elemento("label", null, "Cant.");
    const entrada = document.createElement("input");
    entrada.type = "number";
    entrada.min = "1";
    entrada.max = "999";
    entrada.step = "1";
    entrada.value = String(pedido.get(item.clave) || 1);
    entrada.required = true;
    entrada.setAttribute("aria-label", "Cantidad de " + item.nombre);
    cantidad.append(entrada);
    const agregar = elemento("button", null, "Añadir a cotización");
    agregar.type = "button";
    agregar.dataset.agregarItem = item.clave;
    agregar.setAttribute("aria-label", "Añadir a cotización " + item.nombre);
    acciones.append(cantidad, agregar);
    tarjeta.append(detalle, acciones);
    return tarjeta;
  }

  function dibujarDestacados() {
    const primeros = [...elementos.values()].filter((item, index, items) => index === 0 || items[index - 1].grupo !== item.grupo);
    destacados.replaceChildren(...primeros.map(item => ficha(item, true)));
  }

  function dibujarCatalogo() {
    const texto = normalizar(filtro.value);
    const categoria = categorias.value;
    const coincidencias = [...elementos.values()].filter(item =>
      (categoria === "" || String(item.grupo) === categoria)
        && normalizar(item.nombre + " " + item.categoria).includes(texto)
    );
    cuadricula.replaceChildren(...coincidencias.map(item => ficha(item, false)));
    q("[data-catalog-count]").textContent = coincidencias.length === 0
      ? "Prueba otra búsqueda o categoría."
      : coincidencias.length === 1 ? "1 ficha de ejemplo" : coincidencias.length + " fichas de ejemplo";
  }

  function dibujarPedido() {
    const lista = q("[data-cart-items]");
    const filas = [];
    for (const [clave, cantidad] of pedido) {
      const item = elementos.get(clave);
      const fila = elemento("li");
      const quitar = elemento("button", null, "Quitar");
      quitar.type = "button";
      quitar.dataset.quitarItem = clave;
      quitar.setAttribute("aria-label", "Quitar " + item.nombre);
      fila.append(elemento("span", null, cantidad + " × " + item.nombre), quitar);
      filas.push(fila);
    }
    lista.replaceChildren(...filas);
    lista.hidden = filas.length === 0;
    q("[data-cotizar-lista]").disabled = filas.length === 0;
    q("[data-cart-count]").textContent = filas.length === 0
      ? "Sin artículos o servicios seleccionados"
      : filas.length === 1 ? "1 ficha seleccionada" : filas.length + " fichas seleccionadas";
    q("[data-order-message]").hidden = true;
  }

  function mostrarPedido() {
    const renglones = [...pedido].map(([clave, cantidad]) => "• " + cantidad + " × " + elementos.get(clave).nombre);
    q("[data-order-copy]").textContent = ["Hola, " + empresa + ". Quisiera cotizar lo siguiente:", ...renglones].join("\n");
    q("[data-order-message]").hidden = false;
  }

  function abrirFicha(clave) {
    filtro.value = "";
    categorias.value = "";
    dibujarCatalogo();
    mostrarCatalogo();
    const detalle = q(`[data-catalog-grid] [data-item="${clave}"] details`);
    detalle.open = true;
    detalle.querySelector("summary").focus();
    detalle.scrollIntoView({ block: "nearest" });
  }

  filtro.addEventListener("input", dibujarCatalogo);
  categorias.addEventListener("change", dibujarCatalogo);
  root.addEventListener("click", (evento) => {
    const boton = evento.target.closest("button");
    if (!boton) return;
    if (boton.dataset.ficha) {
      abrirFicha(boton.dataset.ficha);
    } else if (boton.dataset.agregarItem) {
      const cantidad = boton.closest(".pw-item").querySelector("input");
      if (!cantidad.reportValidity()) return;
      pedido.set(boton.dataset.agregarItem, cantidad.valueAsNumber);
      dibujarPedido();
    } else if (boton.dataset.quitarItem) {
      pedido.delete(boton.dataset.quitarItem);
      dibujarPedido();
      const otraFila = q("[data-cart-items] button");
      const catalogoInput = cuadricula.querySelector("input");
      (otraFila || catalogoInput || filtro).focus({ preventScroll: true });
    } else if (boton.hasAttribute("data-cotizar-lista")) {
      mostrarPedido();
    }
  });
  return actualizar;
}
