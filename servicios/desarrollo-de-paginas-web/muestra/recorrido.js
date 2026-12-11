// Un conteo por paso y plan en la pestaña. No se transmite el estado del diseño.
export function recorrido(root, plan) {
  const aviso = root.querySelector("[data-nudge]");
  const volver = root.querySelector("[data-hire]");
  const muestra = root.querySelector('[data-view="muestra"]');
  const fuente = origen();
  const memoria = new Set();
  function visto(clave) {
    if (memoria.has(clave)) return true;
    try { return sessionStorage.getItem(clave) === "1"; } catch { return false; }
  }
  function recordar(clave) {
    memoria.add(clave);
    try { sessionStorage.setItem(clave, "1"); } catch { /* Navegación privada. */ }
  }
  function contar(paso) {
    if (window !== window.top || !["publicola.com.do", "www.publicola.com.do"].includes(location.hostname)) return;
    const clave = "publicola.muestras." + plan() + "." + paso;
    if (visto(clave)) return;
    recordar(clave);
    fetch("/api/v1/captacion/muestras", {
      method:"POST", credentials:"omit", mode:"same-origin", referrerPolicy:"strict-origin", redirect:"error",
      keepalive:true, cache:"no-store", headers:{"Content-Type":"application/json"},
      body:JSON.stringify({plan:plan(), paso, origen:fuente})
    }).catch(() => {}); // La muestra y WhatsApp siguen funcionando sin conexión.
  }
  const claveAviso = "publicola.muestras.aviso.v1";
  let transcurrido = 0;
  let inicio = null;
  let ultimaAccion = -Infinity;
  function ocultar() {
    if (!aviso.hidden) aviso.hidden = true;
  }
  function revisar() {
    const ahora = performance.now();
    const visible = !muestra.hidden && !document.hidden && !root.querySelector("dialog[open], #pw-chat-demo:not([hidden])");
    if (!visible) {
      inicio = null;
      ocultar();
      return;
    }
    if (visto(claveAviso)) return;
    if (inicio !== null) transcurrido += Math.max(0, ahora - inicio);
    inicio = ahora;
    if (transcurrido < 60000 || ahora - ultimaAccion < 1600 ||
        document.activeElement?.matches("input,select,textarea,[contenteditable=true]") ||
        root.querySelector("[data-site-more][open]")) return;
    recordar(claveAviso);
    aviso.hidden = false;
    contar("aviso");
  }
  document.addEventListener("visibilitychange", revisar);
  window.addEventListener("pagehide", () => { inicio = null; ocultar(); });
  document.addEventListener("pointerdown", () => { ultimaAccion = performance.now(); }, {passive:true});
  root.addEventListener("click", evento => {
    const b = evento.target.closest("[data-hire], [data-enviar-enlace]");
    if (!b) return;
    if (!aviso.hidden) contar("whatsapp_aviso");
    contar("whatsapp");
    recordar(claveAviso);
    ocultar();
  }, true);
  function cerrar() {
    if (aviso.hidden) return;
    contar("cerrar");
    ocultar();
    volver.focus({preventScroll:true});
  }
  aviso.querySelector("[data-dismiss]").addEventListener("click", cerrar);
  document.addEventListener("keydown", ev => { if (ev.key === "Escape") cerrar(); });
  new MutationObserver(revisar).observe(root, {attributes:true, subtree:true, attributeFilter:["open","hidden"]});
  if (!visto(claveAviso)) {
    const reloj = setInterval(() => {
      revisar();
      if (visto(claveAviso)) clearInterval(reloj);
    }, 250);
  }
  contar("visita");
  return contar;
}

function origen() {
  const params = new URLSearchParams(location.search);
  const etiqueta = (params.get("utm_source") || "").toLowerCase();
  let host = "";
  try { host = new URL(document.referrer).hostname; } catch { /* Acceso sin referente. */ }
  if (["instagram","ig"].includes(etiqueta) || /(^|\.)instagram\.com$/.test(host)) return "instagram";
  if (["facebook","fb"].includes(etiqueta) || /(^|\.)(facebook\.com|fb\.me)$/.test(host)) return "facebook";
  if (params.has("fbclid")) return "meta";
  if (location.hash.startsWith("#diseno=")) return "compartido";
  if (host === location.hostname) return "publicola";
  return "otro";
}
