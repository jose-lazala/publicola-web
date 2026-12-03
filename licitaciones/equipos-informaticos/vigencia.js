(() => {
  const lista = document.querySelector(".rubro-filas[data-codigos]");
  if (!lista) return;
  const aviso = document.querySelector(".rubro-vacio");
  let cargando = false;
  let temporizador;

  function nodo(tag, clase, texto) {
    const el = document.createElement(tag);
    if (clase) el.className = clase;
    if (texto) el.textContent = texto;
    return el;
  }

  function enlace(clase, texto, href) {
    const a = nodo("a", clase, texto);
    a.href = href;
    return a;
  }

  function tarjeta(item) {
    const fila = nodo("li", "rubro-fila");
    const datos = nodo("div");
    datos.append(nodo("span", "rubro-codigo", item.codigo), nodo("h3", "", item.titulo),
      nodo("p", "rubro-institucion", [item.institucion, item.modalidad].filter(Boolean).join(" · ")));
    const cierre = nodo("p", "rubro-cierre");
    const fecha = nodo("time", "", item.cierre);
    fecha.dateTime = item.cierre_iso;
    cierre.append(nodo("span", "", "Cierre publicado"), fecha);
    const acciones = nodo("div", "rubro-fila-acciones");
    if (item.codigo === "DGAP-CCC-LPN-2026-0013") {
      acciones.append(enlace("b-enlace", "Ver expediente", "/expedientes/?ficha=aduanas-portatiles"));
    } else {
      acciones.append(enlace("b-enlace", "Seguir en Publicola",
        "/app/?acceso=crear#/oportunidades?seleccion=" + encodeURIComponent(item.codigo)));
    }
    if (item.oficial) acciones.append(enlace("rubro-fuente", "Expediente oficial", item.oficial));
    fila.append(datos, cierre, acciones);
    return fila;
  }

  async function actualizar() {
    if (cargando) return;
    clearTimeout(temporizador);
    cargando = true;
    let espera = 60000;
    try {
      const params = new URLSearchParams({codigos: lista.dataset.codigos});
      const res = await fetch("/api/v1/expedientes/vigentes?" + params, {credentials:"omit", cache:"no-store"});
      if (!res.ok) throw new Error("Consulta no disponible");
      const {items} = await res.json();
      const ahora = Date.now();
      const abiertos = items.filter(item => Date.parse(item.cierre_iso) > ahora);
      lista.replaceChildren(...abiertos.map(tarjeta));
      for (const item of abiertos) espera = Math.min(espera, Date.parse(item.cierre_iso) - ahora);
    } catch {
      lista.replaceChildren();
    } finally {
      aviso.hidden = lista.childElementCount > 0;
      cargando = false;
      temporizador = setTimeout(() => {
        for (const fila of Array.from(lista.children)) {
          if (Date.parse(fila.querySelector("time").dateTime) <= Date.now()) fila.remove();
        }
        actualizar();
      }, Math.max(0, espera));
    }
  }

  actualizar();
  window.addEventListener("pageshow", e => { if (e.persisted) actualizar(); });
})();
