// Los tres planes comparten el vocabulario de cada actividad en todas sus vistas.
import {tipoDeSolicitud} from "./planes-web.js?v=20261211secciones";

const contenidos = {
  propiedad: {
    ficha:"propiedad", plural:"propiedades", formulario:"Consulta una propiedad",
    accion:"Probar consulta", guia:"Prepara tu visita", recurso:"Compara propiedades",
    pasos:"Elige una propiedad, revisa sus características y su ubicación. En Contacto, indica en qué horario podrías visitarla.",
    pregunta:"¿Cómo coordino una visita?",
    respuesta:"Elige una propiedad e indica el día y el horario que prefieres. El equipo te confirmará la visita.",
    novedad:"Compara opciones antes de visitar",
    noticia:"Filtra las propiedades por categoría o zona. Abre cada ficha para revisar el precio y las características antes de pedir una visita.",
    zona:"Dinos dónde quieres vivir o invertir para consultar las opciones en esa zona.",
    cierre:"Compara las propiedades que te interesan y consulta los horarios de visita."
  },
  cita: {
    ficha:"servicio", plural:"servicios", formulario:"Solicita una cita",
    accion:"Probar solicitud de cita", guia:"Antes de tu cita", recurso:"Elige el motivo de tu visita",
    pasos:"Elige el servicio que necesitas. Indica una fecha y un horario de preferencia y espera la confirmación del equipo.",
    pregunta:"¿Cómo solicito una cita?",
    respuesta:"Elige el motivo de la visita y escribe a recepción desde Contacto. La cita queda pendiente de confirmación.",
    novedad:"Solicita tu cita desde la web",
    noticia:"Revisa los servicios disponibles y consulta el horario que prefieres. Recepción te confirmará la disponibilidad.",
    zona:"Consulta la ubicación más conveniente antes de agendar tu visita.",
    cierre:"Elige el motivo de tu visita y consulta los horarios disponibles antes de reservar."
  },
  producto: {
    ficha:"producto", plural:"productos", formulario:"Consulta tu pedido",
    accion:"Probar solicitud", guia:"Prepara tu pedido", recurso:"Busca en el catálogo",
    pasos:"Busca cada producto, indica la cantidad que necesitas y revisa tu lista antes de pedir precio y disponibilidad.",
    pregunta:"¿Cómo consulto un producto?",
    respuesta:"Busca el producto en el catálogo. En Contacto puedes indicar la cantidad y consultar el precio y la disponibilidad.",
    novedad:"Reúne tus productos en una sola lista",
    noticia:"Busca por categoría y ajusta las cantidades. Revisa la lista antes de preparar el mensaje para WhatsApp.",
    zona:"Indica tu sector para confirmar si podemos atender tu pedido allí."
  },
  servicio: {
    ficha:"servicio", plural:"servicios", formulario:"Cuéntanos qué necesitas",
    accion:"Probar consulta", guia:"Prepara tu consulta", recurso:"Explora los servicios",
    pasos:"Revisa los servicios, elige el que te interesa y cuéntanos en Contacto qué necesitas y para cuándo.",
    pregunta:"¿Cómo solicito una propuesta?",
    respuesta:"Elige el servicio que te interesa y describe tu solicitud en Contacto. El equipo podrá consultar los detalles contigo.",
    novedad:"Consulta varios servicios a la vez",
    noticia:"Revisa las fichas y reúne las opciones que te interesan. Puedes pedir información sobre todas en un solo mensaje.",
    zona:"Indica dónde necesitas el servicio para confirmar si podemos atenderte allí."
  }
};

export function actualizarSecciones(root, datos, plan, cobertura) {
  const q = selector => root.querySelector(selector);
  const texto = (selector, valor) => root.querySelectorAll(selector).forEach(nodo => {
    if (nodo.textContent !== valor) nodo.textContent = valor;
  });
  const tipo = tipoDeSolicitud(datos.sector);
  const c = contenidos[tipo];
  const cantidad = tipo === "producto" || tipo === "servicio";
  texto("[data-contact-title], [data-request-title]", c.formulario);
  texto("[data-demo-action]", c.accion);
  texto("[data-guide-title]", c.guia);
  texto("[data-guide-steps]", c.pasos);
  texto("[data-resource-title]", c.recurso);
  texto("[data-news-title]", c.novedad);
  texto("[data-news-body]", c.noticia);
  texto("[data-coverage-help]", c.zona);
  if (c.cierre && plan !== "esencial") texto("[data-blog-close]", c.cierre);
  const preguntas = [
    [c.pregunta, c.respuesta],
    ["¿Qué información debo incluir?", datos.sector.solicitud],
    ["¿En qué zonas atienden?", "Atendemos en " + cobertura.replace(/[.]+$/, "") + ". " + c.zona]
  ];
  for (const zona of root.querySelectorAll("[data-faq-list]")) {
    const abiertas = [...zona.querySelectorAll("details")].map(el => el.open);
    zona.replaceChildren(...preguntas.map(([titulo, respuesta], i) => {
      const detalle = document.createElement("details");
      const sumario = document.createElement("summary");
      const parrafo = document.createElement("p");
      sumario.textContent = titulo;
      parrafo.textContent = respuesta;
      detalle.open = Boolean(abiertas[i]);
      detalle.append(sumario, parrafo);
      return detalle;
    }));
  }
  texto("[data-own-label]", "Añadir hasta tres " + c.plural);
  texto("[data-own-help]", cantidad ? "Indica el nombre, la unidad y, si quieres, el precio de cada " + c.ficha + "."
    : "Indica el nombre de cada " + c.ficha + ". El precio es opcional.");
  texto("[data-edit-label]", tipo === "propiedad" ? "Propiedad a editar" : tipo === "producto" ? "Producto a editar" : "Servicio a editar");
  texto("[data-stock-label]", tipo === "producto" ? "Marcar como agotado" : "Marcar como no disponible");
  root.querySelectorAll(".pw-own-item").forEach((fila, i) => {
    fila.querySelector("legend").textContent = c.ficha[0].toUpperCase() + c.ficha.slice(1) + " " + (i + 1);
    fila.querySelector("[data-own-unit]").closest("label").hidden = !cantidad;
  });
  q('[data-chat-action="servicio"]').textContent = "Consultar " + c.plural;
  q('[data-chat-action="cotizar"]').textContent = tipo === "propiedad" ? "Pedir una visita"
    : tipo === "cita" ? "Solicitar una cita" : "Cotizar mi selección";
  q("[data-chat-catalog]").textContent = tipo === "propiedad" ? "Ver propiedades" : tipo === "producto" ? "Ver catálogo" : "Ver servicios";
}
