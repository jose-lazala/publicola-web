"use strict";
// Explorador de licitaciones y solicitud del informe técnico (pagado; el precio lo da el servidor).
// Desde el 14-dic-2026 (José: «ya no es solicitar informe técnico gratis, ahora es solicitar informe técnico de
// cualquier licitación») el botón de cada licitación abre el formulario del informe para la empresa:
//   1. la persona escribe el RNC (y, si quiere, el RPE) y pulsa «Buscar mi empresa»;
//   2. ve lo que encontramos de su empresa y el precio;
//   3. escribe su correo, marca la casilla y pulsa «Recibir la orden de pago».
// La orden de pago llega a su correo; el informe se envía cuando el equipo confirma el pago.
(() => {
  const panel = document.querySelector("[data-explorador-informes]");
  if (!panel) return;

  const id = clave => document.getElementById(clave);
  const portada = panel.dataset.exploradorInformes === "portada";
  const ruta = "/solicitar-informe/";
  const API_INFORME = "/api/v1/informe-empresa";
  const limite = portada ? 2 : 10;
  const formato = new Intl.NumberFormat("es-DO");
  const consulta = id("consulta"), buscador = id("buscador");
  const resumen = id("resumen-publico");
  const opciones = Array.from(buscador.querySelectorAll("[name=tipo_compra]"));
  const tipos = opciones.map(boton => boton.value);
  const lista = id("lista"), estado = id("estado"), mas = id("mas-resultados");
  const solicitud = id("solicitud"), entrega = id("entrega");
  const consultaEmpresa = id("empresa-consulta"), pedidoEmpresa = id("empresa-pedido");
  // Lo que la página dice ante cada respuesta del servidor (voz de marca: plural, sin dramatismo).
  const mensajes = {
    rnc_invalido: "Escribe el RNC de la empresa: 9 dígitos.",
    correo_invalido: "Revisa el correo.",
    aceptacion_requerida: "Marca la casilla para continuar.",
    empresa_no_encontrada: "No encontramos una empresa con ese RNC. Revisa el número; si es correcto, escríbenos a info@publicola.com.do.",
    licitacion_no_encontrada: "Esta licitación ya no está recibiendo ofertas.",
    limite_temporal: "Recibimos muchas solicitudes seguidas. Inténtalo de nuevo en unos minutos.",
    no_disponible: "Este informe no está disponible en este momento. Inténtalo más tarde o escríbenos a info@publicola.com.do."
  };
  let tipo = "", pagina = 1, seleccion, pendiente, aceptacion = null;
  let cargando, reloj, ultimoCodigo = "", devolverFoco = false;
  let resultados = new Map();
  // Si el informe está disponible y su precio. Solo se pregunta en la página completa (no en la portada).
  const servicio = portada ? Promise.resolve({disponible:false}) :
    fetch(API_INFORME + "/disponible", {credentials:"omit", cache:"no-store"})
      .then(res => (res.ok ? res.json() : {disponible:false}))
      .catch(() => ({disponible:false}));
  servicio.then(datos => {
    if (!datos.disponible || !datos.precio) return;
    document.querySelectorAll("[data-precio-informe]").forEach(nodo => { nodo.textContent = precioCorto(datos.precio); });
    document.querySelectorAll("[data-con-precio]").forEach(nodo => { nodo.hidden = false; });
  });

  function precioCorto(texto) { return String(texto).replace(/\.00$/, ""); }   // «RD$2,000.00» → «RD$2,000»

  function elemento(etiqueta, clase, texto) {
    const nodo = document.createElement(etiqueta);
    if (clase) nodo.className = clase;
    if (texto != null) nodo.textContent = texto;
    return nodo;
  }

  function leerUrl() {
    const params = new URLSearchParams(portada ? "" : location.search);
    consulta.value = (params.get("q") || "").slice(0,160);
    tipo = tipos.includes(params.get("tipo_compra")) ? params.get("tipo_compra") : "";
    const numero = Number(params.get("pagina"));
    pagina = Number.isSafeInteger(numero) && numero >= 1 && numero <= 2147483647 ? numero : 1;
  }

  function urlCompleta(numero = 1, codigo = "", accion = "solicitar") {
    const params = new URLSearchParams();
    if (consulta.value.trim()) params.set("q",consulta.value.trim());
    if (tipo) params.set("tipo_compra",tipo);
    if (numero > 1) params.set("pagina",String(numero));
    if (codigo) params.set(accion,codigo);
    return ruta + (params.size ? "?" + params : "");
  }

  function historial(destino, reemplazar = false, desdeFila = false) {
    if (location.pathname + location.search !== destino) {
      history[reemplazar ? "replaceState" : "pushState"]({desdeFila}, "", destino);
    }
  }

  function pintarOpciones(conteos) {
    for (const boton of opciones) {
      boton.setAttribute("aria-pressed",String(boton.value === tipo));
      const n = conteos?.[boton.value];
      boton.querySelector("small").textContent = Number.isInteger(n) ? formato.format(n) : "";
      boton.setAttribute("aria-label",Number.isInteger(n) ? boton.value + ", " + formato.format(n) + (n === 1 ? " licitación" : " licitaciones") : boton.value);
    }
    id("borrar-consulta").hidden = !consulta.value;
  }

  function devolverAlListado() {
    if (resumen) resumen.hidden = true;
    if (solicitud && !solicitud.hidden) {
      solicitud.hidden = true;
      reiniciarFormulario();
    }
    id("explorar-informes").hidden = false;
    seleccion = null;
  }

  function montoDe(item) {
    if (item.monto == null || item.monto === "") return "";
    const monto = Number(item.monto);
    if (!Number.isFinite(monto)) return "";
    const unidad = {DOP:"RD$", USD:"US$"}[item.moneda] || item.moneda || "";
    // Sin céntimos y con coma de miles, igual que en la portada.
    return unidad + (unidad.endsWith("$") ? "" : " ") + Math.floor(monto).toLocaleString("en-US");
  }

  function importe(monto) {
    return elemento("span", monto ? "ir-importe" : "", monto || "Sin dato publicado");
  }

  function aviso(texto, error = false) {
    entrega.textContent = texto || "";
    if (error) entrega.dataset.error = ""; else delete entrega.dataset.error;
    if (texto && error) entrega.focus({preventScroll:false});
  }

  function reiniciarFormulario() {
    consultaEmpresa?.reset();
    pedidoEmpresa?.reset();
    aceptacion = null;
    if (!solicitud) return;
    id("empresa-encontrada").hidden = true;
    id("empresa-hecho").hidden = true;
    consultaEmpresa.hidden = false;
    aviso("");
  }

  function abrirSolicitud(item) {
    if (!solicitud || !item) return;
    seleccion = item;
    ultimoCodigo = item.codigo;
    id("explorar-informes").hidden = true;
    resumen.hidden = true;
    solicitud.hidden = false;
    reiniciarFormulario();
    id("ref").textContent = [item.tipo, item.codigo].filter(Boolean).join(" · ");
    id("objeto").textContent = item.titulo || "Licitación pública";
    const monto = montoDe(item);
    const entidad = id("entidad-elegida");
    entidad.textContent = item.institucion || "";
    if (monto) entidad.append(item.institucion ? " · Monto estimado " : "Monto estimado ", importe(monto));
    id("titulo-solicitud").focus();
    servicio.then(datos => {
      if (seleccion !== item || datos.disponible) return;
      consultaEmpresa.hidden = true;
      aviso(mensajes.no_disponible, true);
    });
  }

  // RNC: 9 dígitos (o 11 si es una cédula). Se revisa aquí para dar el aviso claro antes de llamar al servidor.
  function rncValido() {
    const digitos = id("empresa-rnc").value.replace(/\D/g, "");
    return digitos.length === 9 || digitos.length === 11;
  }

  async function llamar(ruta, cuerpo) {
    const res = await fetch(API_INFORME + ruta, {
      method:"POST", credentials:"omit", cache:"no-store",
      headers:{"Content-Type":"application/json"}, body:JSON.stringify(cuerpo)
    });
    let datos = {};
    try { datos = await res.json(); } catch { /* respuesta sin cuerpo */ }
    if (!res.ok) {
      const detalle = (datos && datos.detail) || {};
      const texto = (typeof detalle === "object" && (detalle.texto || mensajes[detalle.motivo])) ||
        (res.status === 422 ? "Revisa los datos del formulario." : mensajes.no_disponible);
      throw new Error(texto);
    }
    return datos;
  }

  function datosEmpresa() {
    return {codigo:seleccion.codigo, rnc:id("empresa-rnc").value.trim(), rpe:id("empresa-rpe").value.trim() || null};
  }

  async function buscarEmpresa(evento) {
    evento.preventDefault();
    if (!seleccion || pendiente) return;
    if (!rncValido()) { aviso(mensajes.rnc_invalido, true); return; }
    const item = seleccion, boton = id("empresa-buscar");
    pendiente = item;
    boton.disabled = true;
    id("empresa-encontrada").hidden = true;
    aviso("Buscando tu empresa…");
    try {
      const datos = await llamar("/consultar", datosEmpresa());
      if (seleccion !== item) return;
      aceptacion = datos.aceptacion;
      id("empresa-texto").textContent = datos.empresa;
      id("empresa-precio").textContent = precioCorto(datos.precio);
      id("empresa-acepto").textContent = aceptacion.texto;
      id("empresa-encontrada").hidden = false;
      aviso("");
      id("empresa-texto").focus();
    } catch (error) {
      if (seleccion === item) aviso(error.message, true);
    } finally {
      pendiente = null;
      boton.disabled = false;
    }
  }

  async function pedirOrden(evento) {
    evento.preventDefault();
    if (!seleccion || pendiente || !pedidoEmpresa.reportValidity()) return;
    const item = seleccion, boton = id("empresa-enviar");
    pendiente = item;
    boton.disabled = id("cerrar").disabled = true;
    aviso("Preparando tu orden de pago…");
    try {
      const datos = await llamar("/pedir", {...datosEmpresa(), correo:id("empresa-correo").value.trim(),
        acepta:id("empresa-acepta").checked, version_aceptacion:aceptacion && aceptacion.version});
      if (seleccion !== item) return;
      consultaEmpresa.hidden = true;
      id("empresa-encontrada").hidden = true;
      id("empresa-numero").textContent = datos.numero;
      id("empresa-hecho-texto").textContent = datos.estado === "ya_existe"
        ? "Ya habíamos emitido esta orden de pago para tu correo. Búscala en tu bandeja de entrada."
        : datos.estado === "orden_en_cola"
          ? "Estamos enviando la orden de pago a tu correo. Puede tardar unos minutos."
          : "Te enviamos la orden de pago a tu correo, en el texto del mensaje y en PDF.";
      id("empresa-hecho").hidden = false;
      aviso("");
      id("empresa-numero").focus();
    } catch (error) {
      if (seleccion === item) aviso(error.message, true);
    } finally {
      pendiente = null;
      boton.disabled = id("cerrar").disabled = false;
    }
  }

  // Los avisos del navegador salen en español, sea cual sea su idioma.
  function mensajeEnEspanol(campo, texto) {
    if (!campo) return;
    campo.addEventListener("invalid", () => campo.setCustomValidity(texto(campo)));
    campo.addEventListener("input", () => campo.setCustomValidity(""));
    campo.addEventListener("change", () => campo.setCustomValidity(""));
  }

  function fila(item) {
    const tarjeta = elemento("li","ir-lista-fila"), datos = elemento("div");
    const meta = elemento("div","ir-metadatos");
    if (item.tipo) meta.append(elemento("span","ir-categoria",item.tipo));
    meta.append(elemento("span","ir-codigo",item.codigo));
    const titulo = elemento("h3");
    const ver = elemento("a", "ir-ver", item.titulo || "Licitación pública");
    ver.href = urlCompleta(pagina,item.codigo,"ver");
    titulo.append(ver);
    datos.append(meta,titulo);
    if (item.institucion) datos.append(elemento("p","ir-entidad",item.institucion));
    const detalle = elemento("p","ir-detalles");
    const presupuesto = elemento("strong","","Monto estimado · ");
    presupuesto.append(importe(montoDe(item)));
    detalle.append(presupuesto);
    if (item.modalidad) detalle.append(elemento("span","",item.modalidad));
    if (item.cierre) detalle.append(elemento("span","","Cierre · " + item.cierre));
    datos.append(detalle);
    const enlace = elemento("a","ir-pedir","Solicitar informe técnico");
    enlace.href = urlCompleta(pagina,item.codigo);
    enlace.dataset.codigo = item.codigo;
    enlace.setAttribute("aria-label","Solicitar informe técnico de la licitación " + item.codigo);
    tarjeta.append(datos, enlace);
    return tarjeta;
  }

  async function pedirLista(params, signal) {
    const res = await fetch("/api/v1/expedientes/buscar?" + params, {credentials:"omit", cache:"no-store", signal});
    if (!res.ok) throw new Error("catalogo");
    return res.json();
  }

  function pintarResumen(item) {
    id("tipo-resumen").textContent = item.tipo || "Licitación";
    id("titulo-resumen").textContent = item.titulo || "Licitación pública";
    id("institucion-resumen").textContent = item.institucion || "";
    id("monto-resumen").replaceChildren(importe(montoDe(item)));
    id("modalidad-resumen").textContent = item.modalidad || "Sin dato publicado";
    const ejemplos = item.ejemplos || [];
    const descripcion = item.descripcion || item.titulo || "Sin descripción publicada";
    const texto = id("descripcion-resumen");
    texto.textContent = descripcion;
    texto.hidden = ejemplos.length > 0 && descripcion === item.titulo;
    id("ejemplos-resumen").replaceChildren(...ejemplos.map(e => elemento("li","",e)));
    id("inicio-resumen").textContent = item.inicio || "Fecha por confirmar";
    id("cierre-resumen").textContent = item.cierre || "Fecha por confirmar";
    id("pedir-desde-resumen").href = urlCompleta(pagina, item.codigo);
    id("contenido-resumen").hidden = false;
  }

  async function cargarFicha(codigo, accion, signal) {
    ultimoCodigo = codigo;
    solicitud.hidden = true;
    id("explorar-informes").hidden = true;
    resumen.hidden = false;
    id("volver-resumen").href = urlCompleta(pagina);
    id("contenido-resumen").hidden = true;
    id("reintentar-resumen").hidden = true;
    id("codigo-resumen").textContent = codigo;
    id("tipo-resumen").textContent = id("institucion-resumen").textContent = "";
    id("titulo-resumen").textContent = "Consultando licitación…";
    try {
      const res = await fetch("/api/v1/expedientes/resumen?" + new URLSearchParams({codigo}),
        {credentials:"omit", cache:"no-store", signal});
      if (!res.ok) throw new Error(String(res.status));
      const datos = await res.json();
      if (signal.aborted) return;
      if (accion === "solicitar") { abrirSolicitud(datos.item); return; }
      seleccion = datos.item;
      pintarResumen(datos.item);
    } catch (error) {
      if (signal.aborted) return;
      const ausente = error.message === "404";
      id("titulo-resumen").textContent = ausente ? "Esta licitación ya no está disponible" : "No pudimos cargar esta licitación";
      id("reintentar-resumen").hidden = ausente;
    }
    id("titulo-resumen").focus({preventScroll:true});
  }

  async function cargar(enfocar = false) {
    clearTimeout(reloj);
    cargando?.abort();
    const control = new AbortController();
    cargando = control;
    devolverAlListado();
    const direccion = new URLSearchParams(portada ? "" : location.search);
    const accion = direccion.has("solicitar") ? "solicitar" : "ver";
    const codigo = (direccion.get(accion) || "").slice(0,160);
    if (codigo) return cargarFicha(codigo, accion, control.signal);
    resultados = new Map();
    lista.replaceChildren();
    mas.hidden = id("paginacion").hidden = id("reintentar").hidden = id("limpiar-filtros").hidden = true;
    pintarOpciones();
    const q = consulta.value.trim();
    if (q && q.length < 3) {
      estado.textContent = "Escribe al menos tres caracteres o borra el texto y elige un tipo de compra.";
      id("limpiar-filtros").hidden = false;
      return;
    }
    if (enfocar) estado.focus({preventScroll:true});
    estado.textContent = "Buscando licitaciones…";
    const parametros = new URLSearchParams({q, etapa:"abierta", pagina:String(pagina), limite:String(limite)});
    if (tipo) parametros.set("tipo_compra",tipo);
    try {
      const datos = await pedirLista(parametros,control.signal);
      if (control.signal.aborted) return;
      const paginas = Math.max(1,Math.ceil(datos.total / limite));
      if (pagina > paginas) {
        pagina = paginas;
        historial(urlCompleta(pagina),true);
        return cargar();
      }
      pintarOpciones(datos.conteos_tipo_compra);
      const items = datos.items.map(item => ({...item,tipo:datos.tipo_compra_por_item?.[item.codigo] || ""}));
      resultados = new Map(items.map(item => [item.codigo,item]));
      lista.replaceChildren(...items.map(fila));
      estado.textContent = datos.total ? formato.format(datos.total) + (datos.total === 1 ? " licitación" : " licitaciones") +
        (tipo ? " de " + tipo.toLowerCase() : "") : "Sin coincidencias. Prueba otra palabra o cambia los filtros.";
      id("limpiar-filtros").hidden = Boolean(datos.total);
      if (portada && datos.total > limite) {
        const enlace = mas.querySelector("a");
        enlace.href = urlCompleta();
        enlace.textContent = "Ver las " + formato.format(datos.total) + " licitaciones →";
        mas.hidden = false;
      } else if (!portada && paginas > 1) {
        id("paginacion").hidden = false;
        id("anterior").disabled = pagina === 1;
        id("siguiente").disabled = pagina === paginas;
        id("pagina").textContent = "Página " + formato.format(pagina) + " de " + formato.format(paginas);
      }
      if (devolverFoco) {
        const anterior = Array.from(lista.querySelectorAll("[data-codigo]")).find(link => link.dataset.codigo === ultimoCodigo);
        (anterior || consulta).focus({preventScroll:true});
      }
      devolverFoco = false;
    } catch {
      if (control.signal.aborted) return;
      estado.textContent = "No pudimos cargar el catálogo. Vuelve a intentarlo.";
      id("reintentar").hidden = false;
    }
  }

  function aplicar(numero = 1, reemplazar = false, enfocar = false) {
    pagina = numero;
    if (!portada) historial(urlCompleta(pagina),reemplazar);
    cargar(enfocar);
  }

  buscador.addEventListener("submit", evento => {
    evento.preventDefault();
    if (evento.submitter?.name === "tipo_compra") {
      tipo = tipo === evento.submitter.value ? "" : evento.submitter.value;
      aplicar();
    } else if (portada) {
      location.assign(urlCompleta());
    } else {
      aplicar(1,false,true);
    }
  });
  consulta.addEventListener("input", () => {
    clearTimeout(reloj);
    cargando?.abort();
    id("borrar-consulta").hidden = !consulta.value;
    lista.replaceChildren();
    estado.textContent = "Buscando licitaciones…";
    mas.hidden = id("paginacion").hidden = id("reintentar").hidden = id("limpiar-filtros").hidden = true;
    pintarOpciones();
    reloj = setTimeout(() => aplicar(1,true),350);
  });
  id("borrar-consulta").addEventListener("click", () => { consulta.value = ""; aplicar(); consulta.focus(); });
  id("limpiar-filtros").addEventListener("click", () => {
    consulta.value = ""; tipo = ""; aplicar(); consulta.focus();
  });
  id("anterior").addEventListener("click", () => aplicar(pagina-1,false,true));
  id("siguiente").addEventListener("click", () => aplicar(pagina+1,false,true));
  id("reintentar").addEventListener("click", () => cargar());
  id("reintentar-resumen")?.addEventListener("click", () => cargar());
  window.addEventListener("pageshow", e => { if (e.persisted && !seleccion) cargar(); });
  if (!portada) {
    lista.addEventListener("click", evento => {
      const enlace = evento.target.closest("a[data-codigo]");
      if (!enlace || evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey || evento.button !== 0) return;
      evento.preventDefault();
      historial(enlace.href.slice(location.origin.length),false,true);
      abrirSolicitud(resultados.get(enlace.dataset.codigo));
    });
    window.addEventListener("popstate", () => {
      devolverFoco = Boolean(seleccion);
      leerUrl();
      cargar();
    });
    id("cerrar").addEventListener("click", () => {
      if (history.state?.desdeFila) history.back();
      else {
        devolverFoco = true;
        historial(urlCompleta(pagina),true);
        cargar();
      }
    });
    consultaEmpresa.addEventListener("submit", buscarEmpresa);
    pedidoEmpresa.addEventListener("submit", pedirOrden);
    mensajeEnEspanol(id("empresa-rnc"), () => mensajes.rnc_invalido);
    mensajeEnEspanol(id("empresa-correo"), campo => (campo.validity.valueMissing ? "Escribe tu correo electrónico." :
      "Revisa el correo: debe tener la forma nombre@empresa.com."));
    mensajeEnEspanol(id("empresa-acepta"), () => mensajes.aceptacion_requerida);
  }
  leerUrl();
  cargar();
})();
