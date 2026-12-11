export const planesWeb = {
  esencial: { nombre: "Web Esencial", precio: 1500000, secciones: 4, fichas: 15 },
  comercial: { nombre: "Web Comercial", precio: 2500000, secciones: 5, fichas: 30 },
  inteligente: { nombre: "Web Inteligente", precio: 3500000, secciones: 10, fichas: 30 }
};

export const modalidades = {
  cotizar: "Solicitar cotización",
  pedido: "Hacer pedido por WhatsApp"
};

const nivelDelPlan = { esencial: 0, comercial: 1, inteligente: 2 };
const minimoPorSeccion = {
  inicio: 0, servicios: 0, contacto: 0, nosotros: 0,
  blog: 1, documentos: 1, recursos: 2, cobertura: 2, preguntas: 2, novedades: 2
};

const formatoFecha = new Intl.DateTimeFormat("es-DO", {dateStyle:"long", timeZone:"America/Santo_Domingo"});
export const fechaDeMuestra = fecha => formatoFecha.format(fecha);

const formatoImporte = new Intl.NumberFormat("en-US");
const formatoDecimal = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function dinero(centavos) {
  const formato = centavos % 100 ? formatoDecimal : formatoImporte;
  return "RD$" + formato.format(centavos / 100);
}

export function normalizarPlan(plan) {
  if (plan === "profesional") return "comercial";
  return typeof plan === "string" && Object.hasOwn(planesWeb, plan) ? plan : null;
}

export function seccionDisponible(plan, seccion) {
  return Object.hasOwn(minimoPorSeccion, seccion) && nivelDelPlan[plan] >= minimoPorSeccion[seccion];
}

export function esSeccionOpcional(seccion) {
  return Object.hasOwn(minimoPorSeccion, seccion) && !["inicio", "servicios", "contacto"].includes(seccion);
}

export function omitidasPorDefecto(plan) {
  // En Comercial los documentos se ofrecen al pie del blog, dentro de la misma sección.
  return plan === "comercial" ? ["documentos"] : [];
}

export function tipoDeSolicitud(sector) {
  return sector.propiedades ? "propiedad" : sector.citas ? "cita" : sector.catalogo ? "producto" : "servicio";
}
