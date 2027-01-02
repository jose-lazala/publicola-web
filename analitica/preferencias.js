export function preferenceControl(options, current, onChange) {
  const css = document.createElement("link");
  css.rel = "stylesheet";
  css.href = "/analitica/preferencias.css";
  document.head.append(css);

  const launcher = document.createElement("button");
  launcher.type = "button";
  launcher.className = "pa-preferencias";
  launcher.setAttribute("aria-haspopup", "dialog");
  launcher.textContent = "Preferencias de analítica";

  const panel = document.createElement("dialog");
  panel.className = "pa-dialog";
  panel.setAttribute("aria-labelledby", "pa-titulo");
  panel.innerHTML = [
    '<div class="pa-encabezado"><h2 id="pa-titulo">Preferencias de analítica</h2>',
    '<button class="pa-cerrar" type="button" aria-label="Cerrar preferencias">×</button></div>',
    '<p>Puedes permitir estadísticas de uso y grabaciones de navegación en las páginas públicas. ',
    'Si retiras un permiso activo, la página se recarga. Consulta la <a href="/privacidad/#13-cookies-y-almacenamiento-en-tu-navegador">Política de Privacidad</a>.</p>',
    '<form method="dialog" data-clarity-mask="true">',
    '<label data-opcion="metrics"><input type="checkbox" name="metrics"> <span><strong>Estadísticas de uso</strong>',
    '<small>Google Analytics mide visitas, acciones y solicitudes recibidas.</small></span></label>',
    '<label data-opcion="replay"><input type="checkbox" name="replay"> <span><strong>Mapas y grabaciones</strong>',
    '<small>Microsoft Clarity permite revisar clics y desplazamientos.</small></span></label>',
    '<div class="pa-botones"><button type="button" data-rechazar>Rechazar</button>',
    '<button type="submit">Guardar selección</button><button type="button" data-aceptar>Aceptar todo</button></div>',
    '</form>',
  ].join("");
  const form = panel.querySelector("form");
  for (const key of ["metrics", "replay"]) {
    panel.querySelector('[data-opcion="' + key + '"]').hidden = !options[key];
  }

  const notice = document.createElement("aside");
  notice.className = "pa-aviso";
  notice.setAttribute("aria-label", "Analítica opcional");
  notice.innerHTML = [
    '<p>Tú decides si Publicola puede usar analítica adicional en las páginas públicas.</p>',
    '<div class="pa-botones"><button type="button" data-rechazar>Rechazar</button>',
    '<button type="button" data-configurar>Configurar</button><button type="button" data-aceptar>Aceptar todo</button></div>',
  ].join("");
  notice.hidden = Boolean(current);
  document.body.append(notice, panel);
  const footer = document.querySelector("footer") || document.body;
  footer.appendChild(launcher);

  let saved = current;
  const open = () => {
    form.elements.metrics.checked = Boolean(saved?.metrics);
    form.elements.replay.checked = Boolean(saved?.replay);
    if (typeof panel.showModal === "function") panel.showModal();
    else panel.setAttribute("open", "");
  };
  const close = () => {
    if (!panel.open) return;
    if (typeof panel.close === "function") panel.close();
    else panel.removeAttribute("open");
  };
  const choose = (value) => {
    saved = { metrics: options.metrics && value.metrics, replay: options.replay && value.replay };
    notice.hidden = true;
    close();
    onChange(saved);
  };
  for (const root of [panel, notice]) {
    root.querySelector("[data-aceptar]").addEventListener("click", () => choose({ metrics: true, replay: true }));
    root.querySelector("[data-rechazar]").addEventListener("click", () => choose({ metrics: false, replay: false }));
  }
  panel.querySelector(".pa-cerrar").addEventListener("click", close);
  launcher.addEventListener("click", open);
  notice.querySelector("[data-configurar]").addEventListener("click", open);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    choose({ metrics: form.elements.metrics.checked, replay: form.elements.replay.checked });
  });

  return { open, refresh: (value) => { saved = value; notice.hidden = Boolean(value); } };
}
