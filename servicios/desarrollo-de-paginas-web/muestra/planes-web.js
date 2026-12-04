export const planesWeb = {
  esencial: "Web Esencial",
  profesional: "Web Profesional",
  inteligente: "Web Inteligente"
};

const nivelDelPlan = { esencial: 0, profesional: 1, inteligente: 2 };
const minimoPorSeccion = {
  inicio: 0, servicios: 0, contacto: 0,
  blog: 1, documentos: 1,
  nosotros: 2, recursos: 2, cobertura: 2, preguntas: 2, novedades: 2
};

export function esPlanWeb(plan) {
  return typeof plan === "string" && Object.hasOwn(planesWeb, plan);
}

export function seccionDisponible(plan, seccion) {
  if (plan === "profesional" && (seccion === "documentos" || seccion === "nosotros")) {
    return seccion === "nosotros";
  }
  return Object.hasOwn(minimoPorSeccion, seccion) && nivelDelPlan[plan] >= minimoPorSeccion[seccion];
}

export function esSeccionOpcional(seccion) {
  return seccion !== "inicio" && Object.hasOwn(minimoPorSeccion, seccion);
}
