// Todos los ejemplos se construyen con los datos del catálogo local.
function elemento(tipo, texto, clase) {
  const nodo = document.createElement(tipo);
  if (texto) nodo.textContent = texto;
  if (clase) nodo.className = clase;
  return nodo;
}

function boton(texto, activar, etiqueta) {
  const b = elemento("button", texto);
  b.type = "button";
  if (etiqueta) b.setAttribute("aria-label", etiqueta);
  b.addEventListener("click", activar);
  return b;
}

function consulta(panel, datos, item) {
  const texto = item ? "Me interesa «" + item.nombre + "»." : "Me gustaría recibir información.";
  const pregunta = datos.sector.propiedades ? "¿Podemos coordinar una visita?"
    : datos.sector.citas ? "¿Tienen citas disponibles esta semana?" : "¿Me indican el precio y la disponibilidad?";
  panel.append(elemento("p", "Hola, " + datos.nombre + ". " + texto + " " + pregunta, "pw-example-note"),
    elemento("p", "Es una consulta de ejemplo. Para hablar con Publicola, vuelve al diseño y toca «Enviar diseño por WhatsApp».", "pw-example-small"));
}

function pedido(panel, datos, items) {
  const unidades = datos.sector.catalogo && !datos.sector.propiedades;
  const cantidad = items.map(() => 1);
  const lista = elemento("div", "", "pw-example-items");
  const mensaje = elemento("p", "", "pw-example-note");
  mensaje.setAttribute("aria-live", "polite");
  if (unidades || items.length > 1) panel.append(elemento("p", unidades
    ? "Toca + o − para cambiar las cantidades." : "Quita una opción para ver cómo cambia el mensaje."));
  const controles = items.map(({nombre}, i) => {
    const fila = elemento("div", "", "pw-example-row");
    fila.append(elemento("strong", nombre));
    lista.append(fila);
    if (unidades) {
      const pasos = elemento("div", "", "pw-example-steps");
      const menos = boton("−", () => { cantidad[i]--; actualizar(); }, "Restar una unidad de " + nombre);
      const valor = elemento("span");
      const mas = boton("+", () => { cantidad[i]++; actualizar(); }, "Sumar una unidad de " + nombre);
      pasos.append(menos, valor, mas);
      fila.append(pasos);
      return {menos, valor, mas};
    }
    if (items.length < 2) return {};
    const alternar = boton("", () => { cantidad[i] = 1 - cantidad[i]; actualizar(); });
    fila.append(alternar);
    return {alternar};
  });
  function actualizar() {
    const total = cantidad.reduce((a, b) => a + b, 0);
    controles.forEach(({menos, mas, valor, alternar}, i) => {
      if (unidades) {
        menos.disabled = cantidad[i] === 0 || total === 1;
        mas.disabled = cantidad[i] >= 99;
        valor.textContent = cantidad[i];
      } else if (alternar) {
        alternar.disabled = cantidad[i] === total;
        alternar.textContent = cantidad[i] ? "Quitar" : "Añadir";
        alternar.setAttribute("aria-label", alternar.textContent + " " + items[i].nombre);
      }
    });
    const nombres = items.map((item, i) => cantidad[i] ? "• " + (unidades ? cantidad[i] + " × " : "") + item.nombre : "").filter(Boolean);
    const casas = datos.sector.propiedades;
    mensaje.textContent = ["Hola, " + datos.nombre + ". " + (casas ? "Me gustaría visitar estas propiedades:" : datos.sector.citas ? "Me interesa solicitar una cita para:" : "Quisiera cotizar"),
      ...nombres, casas ? "¿Podemos coordinar una visita?" : datos.sector.citas ? "¿Qué horarios tienen disponibles?" : "¿Me confirman el precio y la disponibilidad?"].join("\n");
  }
  actualizar();
  panel.append(lista, mensaje, elemento("p", "Es una prueba. No se envía la solicitud.", "pw-example-small"));
}

function preguntasDeEjemplo(actividad, datos, items) {
  if (!datos.propios.length) {
    if (actividad === "inmobiliaria" && items.length === 2) {
      const [casa, alquiler] = items;
      return [
        ["¿Tienen casas de 3 habitaciones?", casa.nombre + " en " + casa.ubicacion + ". " + casa.caracteristicas + ". " + (casa.precio ? "Precio de venta de " + casa.precio + "." : "Consulta el precio de venta."), "Coordinar una visita a la casa con jardín."],
        ["¿Qué tienen en alquiler?", alquiler.nombre + " en " + alquiler.ubicacion + (alquiler.precio ? " por " + alquiler.precio + "." : ". Consulta el precio del alquiler."), "Confirmar el interés y el horario de visita."],
        ["¿Cómo organizo una visita?", "Indica la propiedad y el horario que prefieres. El equipo te confirmará la cita.", "Confirmar la disponibilidad para la visita."]
      ];
    }
    if (actividad === "ferreteria") return [
      ["¿Cómo pido varios materiales?", "Reúne los artículos y cantidades en una solicitud para confirmar precios.", "Revisar cantidades antes de cotizar."],
      ["¿Qué necesito para pedir tornillos?", "Indica el tipo de tornillo, la medida y la cantidad.", "Verificar medidas y existencias."],
      ["¿Qué herramientas ofrecen?", "Puedes consultar los modelos disponibles en el catálogo de herramientas.", "Confirmar el modelo y la medida."]
    ];
    if (actividad === "limpieza") return [
      ["¿Limpian oficinas?", "Sí. Puedes solicitar una visita periódica o una limpieza puntual.", "Confirmar zona, tamaño y frecuencia."],
      ["¿Limpian después de una obra?", "Sí. Indica los metros cuadrados y la fecha de entrega.", "Pedir fotos y fecha de entrega."],
      ["¿Cómo pido una cotización?", datos.sector.solicitud, "Cotizar según el espacio y la frecuencia."]
    ];
    if (actividad === "viajes") return [
      ["¿Cómo cotizo un viaje?", datos.sector.solicitud, "Confirmar fechas y destino."],
      ["¿Puedo incluir el hotel?", "Puedes solicitar un paquete con estadía y traslado.", "Preguntar por la cantidad de habitaciones."],
      ["¿Organizan excursiones?", "Sí. Indica la zona, la fecha y cuántas personas van.", "Confirmar el grupo y la fecha."]
    ];
  }
  const opciones = datos.sector.propiedades || datos.propios.length ? items.map(item => [item.nombre, item.descripcion]) : datos.servicios;
  const preguntas = opciones.slice(0, 3).map(([titulo, descripcion]) =>
    [titulo, descripcion, "Confirmar los detalles de la solicitud sobre " + titulo.toLocaleLowerCase("es") + "."]);
  if (!preguntas.length) preguntas.push(["¿Hay disponibilidad?", "Consulta con el equipo cuándo habrá nuevas opciones.", "Comprobar la disponibilidad."]);
  if (preguntas.length < 3) preguntas.push(["¿Cómo solicito información?", datos.sector.solicitud, "Confirmar qué necesita el cliente."]);
  if (preguntas.length < 3) preguntas.push(["¿Cómo me contactan?", "Puedes dejar tu consulta desde la página de contacto.", "Revisar la consulta y responder al cliente."]);
  return preguntas;
}

function preguntas(panel, actividad, datos, items) {
  const opciones = preguntasDeEjemplo(actividad, datos, items);
  const lista = elemento("div", "", "pw-example-questions");
  const respuesta = elemento("p", "", "pw-example-note");
  respuesta.setAttribute("aria-live", "polite");
  const accion = elemento("p", "", "pw-example-follow");
  const botones = opciones.map(([titulo], i) => boton(titulo, () => elegir(i)));
  function elegir(indice) {
    botones.forEach((b, i) => b.setAttribute("aria-pressed", String(i === indice)));
    respuesta.textContent = opciones[indice][1];
    accion.replaceChildren(elemento("strong", "Para el negocio"), elemento("span", opciones[indice][2]));
  }
  lista.append(...botones);
  elegir(0);
  panel.append(elemento("p", "Elige una opción."), lista, respuesta, accion,
    elemento("p", "Respuestas preparadas para esta prueba.", "pw-example-small"));
}

export function abrirPrueba(root, plan, actividad, datos, fichas, ficha) {
  const dialogo = root.querySelector("[data-quick-dialog]");
  const panel = dialogo.querySelector("[data-quick-content]");
  const items = fichas.filter(item => !item.agotado).slice(0, 2);
  const comercial = plan.id === "comercial";
  const titulo = comercial ? (datos.sector.propiedades ? "Una consulta de propiedades" : datos.sector.citas ? "Una solicitud de cita" : "Una solicitud completa")
    : plan.id === "inteligente" ? "Preguntas frecuentes" : "Así te escribiría tu cliente";
  const encabezado = elemento("h2", titulo);
  encabezado.id = "pw-demo-title";
  panel.replaceChildren(elemento("span", "Ejemplo · " + plan.nombre, "pw-example-label"), encabezado);
  if (plan.id === "inteligente") preguntas(panel, actividad, datos, fichas.filter(item => !item.agotado).slice(0,3));
  else if (plan.id === "comercial" && items.length) pedido(panel, datos, items);
  else consulta(panel, datos, ficha || items[0]);
  dialogo.showModal();
  dialogo.scrollTop = 0;
}
