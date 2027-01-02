(() => {
  "use strict";
  const form = document.querySelector(".filtros");
  const panels = document.querySelector("#paneles");
  const index = document.querySelector(".indice");
  const int = new Intl.NumberFormat("es-DO");
  const pct = new Intl.NumberFormat("es-DO", { style: "percent", maximumFractionDigits: 1 });
  const labels = new Map([
    ["resumen", "Resumen"], ["comportamiento", "Comportamiento"], ["comercial", "Inteligencia comercial"],
    ["acceso", "Adquisición"], ["geografia", "Geografía"], ["tecnologia", "Dispositivos"],
    ["embudo", "Embudo"], ["seo", "SEO"],
  ]);
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  const day = (base, delta) => new Date(base.getFullYear(), base.getMonth(), base.getDate() + delta, 12);
  const iso = (date) => [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(n => String(n).padStart(2, "0")).join("-");
  const ratio = (x, y) => y ? x / y : 0;
  const services = ["Gestión del RPE", "Asesoría en licitaciones", "Constitución de empresas", "Gestión de documentos", "Eficompras"];
  const devices = ["Celular", "Computadora", "Tablet"];
  const markets = [
    ["República Dominicana", "Distrito Nacional", "Santo Domingo"], ["República Dominicana", "Santiago", "Santiago"],
    ["República Dominicana", "La Altagracia", "Higüey"], ["Estados Unidos", "Nueva York", "Nueva York"],
  ];
  const sources = [
    ["Google", "Orgánico", "Sin campaña"], ["Instagram", "Social", "Orientación RPE"],
    ["Facebook", "Social pagado", "Asesoría para ofertar"], ["LinkedIn", "Social", "Guías para proveedores"],
    ["WhatsApp", "Mensajería", "Sin campaña"], ["Directo", "Directo", "Sin campaña"],
    ["Sitio de referencia", "Referencia", "Sin campaña"],
  ];
  const data = [];
  for (let offset = 0; offset < 370; offset += 1) {
    for (let s = 0; s < services.length; s += 1) {
      for (let d = 0; d < devices.length; d += 1) {
        const seed = (offset * 119 + s * 43 + d * 23) % 101;
        const sessions = 2 + ((seed + s * 3) % 17) + (d === 0 ? 9 : 0);
        const metric = (value) => Math.floor(sessions * value);
        const leads = metric(.05 + ((seed + s) % 7) / 100);
        const [pais, region, ciudad] = markets[(seed + d) % markets.length];
        const [fuente, medio, campana] = sources[(seed + offset) % sources.length];
        data.push({
          fecha: iso(day(today, -offset)), servicio: services[s], dispositivo: devices[d], pais, region, ciudad,
          fuente, medio, campana, sesiones: sessions, nuevas: metric(.72), comprometidas: metric(.60 + d * .07),
          vistas: sessions + metric(1.36), segundos: sessions * (42 + s * 8 + d * 9 + seed % 38),
          whatsapp: metric(.13 + s / 100), leads, clientes: Math.floor(leads * .38), clics: metric(.87),
          formularios: metric(.23), lectura: metric(.53), cotizacion: Math.floor(leads * .60),
          navegador: ["Chrome", "Safari", "Firefox", "Edge"][seed % 4],
          sistema: [["Android", "iOS"], ["Windows", "macOS"], ["iPadOS", "Android"]][d][seed % 2],
          resolucion: [["390 × 844", "360 × 800"], ["1440 × 900", "1280 × 800"], ["834 × 1112", "768 × 1024"]][d][seed % 2],
          ruta: ["/", "/servicios/", "/recursos/", "/plataforma/"][s % 4],
        });
      }
    }
  }
  const displayDate = (date) => date.toLocaleDateString("es-DO", { day: "numeric", month: "short", year: "numeric" });
  const sum = (rows, field) => rows.reduce((total, row) => total + row[field], 0);
  const escape = (text) => String(text).replace(/[&<>"]/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[char]));
  const table = (head, rows) => '<table class="tabla"><thead><tr>' + head.map((title, index) =>
    '<th scope="col"' + (index ? ' class="numero"' : "") + '>' + escape(title) + "</th>"
  ).join("") + "</tr></thead><tbody>" + (rows.length ? rows.map(row => "<tr>" + row.map((value, i) =>
    '<td' + (i ? ' class="numero"' : "") + ">" + escape(value) + "</td>"
  ).join("") + "</tr>").join("") : '<tr><td colspan="' + head.length + '">Sin datos en este rango.</td></tr>') + "</tbody></table>";
  const groups = (rows, key, metric) => {
    const totals = new Map();
    for (const row of rows) totals.set(row[key], (totals.get(row[key]) || 0) + row[metric]);
    return [...totals].sort((a, b) => b[1] - a[1]);
  };
  function barTable(items, label, metric) {
    const max = Math.max(1, ...items.map(([, value]) => value));
    return '<table class="tabla"><thead><tr><th scope="col">' + escape(label) + '</th><th scope="col"></th><th scope="col" class="numero">' + escape(metric) + '</th></tr></thead><tbody>' +
      (items.length ? items.map(([name, value]) =>
        '<tr><td>' + escape(name) + '</td><td style="width:28%"><div class="barra" aria-hidden="true"><i style="width:' +
        (value / max * 100) + '%"></i></div></td><td class="numero">' + int.format(value) + '</td></tr>').join("") :
        '<tr><td colspan="3">Sin datos en este rango.</td></tr>') + '</tbody></table>';
  }
  const chart = (title, content, note = "") => '<article class="tarjeta"><h3>' + escape(title) + "</h3>" + content +
    (note ? '<p class="nota">' + escape(note) + "</p>" : "") + "</article>";
  const grid = (...items) => '<div class="graficos">' + items.join("") + "</div>";
  const section = (id, content) => '<section id="' + id + '" aria-labelledby="' + id + '-titulo"><h2 id="' + id +
    '-titulo">' + labels.get(id) + "</h2>" + content + "</section>";
  for (const [id, name] of labels) {
    const link = document.createElement("a");
    link.href = "#" + id;
    link.textContent = name;
    index.append(link);
  }
  for (const field of ["servicio", "dispositivo", "pais", "ciudad", "fuente", "campana"]) {
    const select = form.elements[field];
    select.add(new Option("Todos", ""));
    for (const item of [...new Set(data.map(row => row[field]))].sort()) select.add(new Option(item));
  }

  function interval() {
    const preset = form.elements.periodo.value;
    const first = new Date(today.getFullYear(), today.getMonth(), 1, 12);
    if (preset === "hoy") return [today, today];
    if (preset === "ayer") return [day(today, -1), day(today, -1)];
    if (preset === "mes") return [first, today];
    if (preset === "mesAnterior") return [new Date(today.getFullYear(), today.getMonth() - 1, 1, 12), day(first, -1)];
    if (preset === "anio") return [new Date(today.getFullYear(), 0, 1, 12), today];
    if (preset === "personalizado") {
      const start = new Date(form.elements.desde.value + "T12:00:00");
      const end = new Date(form.elements.hasta.value + "T12:00:00");
      return [start, end];
    }
    return [day(today, 1 - Number(preset)), today];
  }
  function withFilters(first, last) {
    const fields = ["servicio", "dispositivo", "pais", "ciudad", "fuente", "campana"];
    return data.filter(row => row.fecha >= first && row.fecha <= last &&
      fields.every(key => !form.elements[key].value || row[key] === form.elements[key].value));
  }

  function summary(rows) {
    const sessions = sum(rows, "sesiones");
    const newUsers = sum(rows, "nuevas");
    const engaged = sum(rows, "comprometidas");
    const leads = sum(rows, "leads");
    return [sessions, newUsers, sessions - newUsers, sessions, sum(rows, "vistas"), ratio(sum(rows, "segundos"), sessions),
      ratio(engaged, sessions), sessions ? 1 - ratio(engaged, sessions) : 0, leads, ratio(leads, sessions), sum(rows, "whatsapp")];
  }

  function render() {
    const custom = form.elements.periodo.value === "personalizado";
    for (const field of ["desde", "hasta"]) form.elements[field].parentElement.hidden = !custom;
    const [start, end] = interval();
    if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || start > end) {
      form.querySelector(".rango").textContent = "Selecciona un rango de fechas válido.";
      panels.replaceChildren();
      return;
    }
    const days = Math.round((end - start) / 86_400_000) + 1;
    const rows = withFilters(iso(start), iso(end));
    const prior = withFilters(iso(day(start, -days)), iso(day(start, -1)));
    form.querySelector(".rango").textContent = displayDate(start) + " al " + displayDate(end) +
      " · Comparación del " + displayDate(day(start, -days)) + " al " + displayDate(day(start, -1));
    const kpis = ["Visitantes estimados", "Usuarios nuevos", "Usuarios recurrentes", "Sesiones", "Páginas vistas",
      "Tiempo activo promedio", "Tasa de interacción", "Tasa de rebote", "Prospectos", "Conversión", "Clics en WhatsApp"];
    const previous = summary(prior);
    const totals = summary(rows);
    const cards = kpis.map((label, i) => {
      const value = totals[i];
      const formatted = [6, 7, 9].includes(i) ? pct.format(value) : i === 5 ? int.format(value) + " s" : int.format(value);
      const comparison = previous[i] ? pct.format((value - previous[i]) / previous[i]) : "Sin base comparable";
      return '<article class="tarjeta"><div class="etiqueta">' + label + '</div><p class="cifra">' + formatted +
        '</p><p class="comparacion">' + comparison + '</p></article>';
    }).join("");
    const trend = groups(rows, "fecha", "sesiones").sort((a, b) => a[0].localeCompare(b[0])).slice(-90);
    const max = Math.max(1, ...trend.map(([, n]) => n));
    const trendChart = '<div class="evolucion" role="img" aria-label="Sesiones por fecha">' + trend.map(([date, n]) =>
      '<span title="' + date + ' · ' + int.format(n) + '" style="height:' + (n / max * 100) + '%"></span>').join("") + "</div>";
    const s = (field) => sum(rows, field);
    const k = (field, metric) => groups(rows, field, metric);
    const serviceTable = k("servicio", "leads").map(([service, leads]) => {
      const group = rows.filter(row => row.servicio === service);
      return [service, int.format(sum(group, "vistas")), int.format(leads), pct.format(ratio(leads, sum(group, "sesiones")))];
    });
    const funnel = [
      ["Entrada", s("sesiones")], ["Exploración", s("comprometidas")], ["Vista de servicio", Math.floor(s("sesiones") * .49)],
      ["Detalles del servicio", Math.floor(s("sesiones") * .38)], ["Interés", Math.floor(s("sesiones") * .31)],
      ["Contacto", Math.floor(s("sesiones") * .27)], ["Inicio de formulario", s("formularios")],
      ["Solicitud aceptada", s("leads")], ["Prospecto", s("leads")], ["Cliente confirmado", s("clientes")],
    ];
    const organic = rows.filter(row => row.fuente === "Google");
    panels.innerHTML =
      section("resumen", '<div class="mosaico">' + cards + "</div>" + grid(chart("Sesiones por día", trendChart))) +
      section("comportamiento", grid(
        chart("Acciones", barTable([["WhatsApp", s("whatsapp")], ["Apertura de tarjetas", s("clics")], ["Formularios", s("formularios")]], "Elemento", "Interacciones")),
        chart("Lectura", barTable([["Vistas", s("vistas")], ["Lectura de al menos 75 %", s("lectura")]], "Comportamiento", "Conteo")),
        chart("Páginas de entrada", barTable(k("ruta", "sesiones"), "Ruta", "Sesiones"), "Los mapas de clics, recorridos, salidas y grabaciones se consultan con los conectores y el acceso del equipo."))) +
      section("comercial", grid(
        chart("Interés por servicio", barTable(k("servicio", "vistas"), "Servicio", "Vistas")),
        chart("Prospectos por servicio", table(["Servicio", "Vistas", "Prospectos", "Conversión"], serviceTable)),
        chart("Canales e intención", table(["Indicador", "Conteo"], [["WhatsApp", int.format(s("whatsapp"))], ["Cotizaciones", int.format(s("cotizacion"))],
          ["Intención alta", int.format(Math.floor(s("sesiones") * .12))], ["Intención muy alta", int.format(Math.floor(s("sesiones") * .06))]])))) +
      section("acceso", grid(
        chart("Fuentes", barTable(k("fuente", "sesiones"), "Fuente", "Sesiones")),
        chart("Campañas y solicitudes", barTable(k("campana", "leads"), "Campaña", "Prospectos")),
        chart("Medios", barTable(k("medio", "sesiones"), "Medio", "Sesiones")))) +
      section("geografia", grid(
        chart("Países", barTable(k("pais", "sesiones"), "País", "Sesiones")),
        chart("Regiones", barTable(k("region", "sesiones"), "Región", "Sesiones")),
        chart("Prospectos por ciudad", barTable(k("ciudad", "leads"), "Ciudad", "Prospectos")))) +
      section("tecnologia", grid(
        chart("Dispositivos", barTable(k("dispositivo", "sesiones"), "Dispositivo", "Sesiones")),
        chart("Navegadores", barTable(k("navegador", "sesiones"), "Navegador", "Sesiones")),
        chart("Sistemas y resoluciones", table(["Tecnología", "Sesiones"], [...k("sistema", "sesiones"), ...k("resolucion", "sesiones")].map(([label, n]) => [label, int.format(n)]))),
        chart("Prospectos por dispositivo", barTable(k("dispositivo", "leads"), "Dispositivo", "Prospectos")))) +
      section("embudo", grid(
        chart("Etapas comerciales", barTable(funnel, "Etapa", "Total")),
        chart("Conversión entre etapas", table(["Paso", "Avance", "Abandono"], funnel.slice(1).map(([label, n], i) =>
          [label, pct.format(ratio(n, funnel[i][1])), pct.format(funnel[i][1] ? 1 - ratio(n, funnel[i][1]) : 0)])),
        "Las conversaciones, citas y clientes se verifican en el registro comercial."))) +
      section("seo", grid(
        chart("Búsquedas orgánicas", table(["Consulta", "Clics", "Impresiones", "CTR", "Posición"],
          [["actualizar rpe", .42, 6.4, 6.1], ["guías para licitar", .31, 7.4, 8.3], ["buscar licitaciones", .27, 11.2, 13.2]]
            .map(([label, share, factor, position]) => {
              const clicks = Math.floor(sum(organic, "sesiones") * share);
              const impressions = Math.round(clicks * factor);
              return [label, int.format(clicks), int.format(impressions), pct.format(ratio(clicks, impressions)), position];
            }))),
        chart("Páginas orgánicas", barTable(groups(organic, "ruta", "sesiones"), "Ruta", "Clics estimados"))));
  }

  form.elements.desde.value = iso(day(today, -29));
  form.elements.hasta.value = iso(today);
  form.addEventListener("submit", event => event.preventDefault());
  form.addEventListener("change", render);
  render();
})();
