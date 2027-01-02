/* Formularios para escribirnos (form.sol): «Quiero participar» y el cierre de la portada, y la página de Contacto.
   Envía la solicitud a nuestro servidor, que nos avisa por correo. No usa cookies ni guarda nada en el navegador.
   Si el envío falla, la persona no pierde lo escrito: puede intentarlo otra vez o mandárnoslo por correo ya redactado.
   Sin JavaScript, el formulario abre el programa de correo con los datos (action="mailto:…"). */
(() => {
  "use strict";
  // ---------------------------------------------------------------- configuración
  const DESTINO = "/api/v1/vitrina/solicitudes";
  const CORREO = "info@publicola.com.do";
  const VERSION = "solicitud-web-2026-12-21";     // versión del texto que la persona acepta; el servidor la comprueba
  const ESPERA_MS = 20000;
  const RPE = { si: "Sí", no: "No", no_se: "No estoy seguro" };

  // Lo que se le dice a la persona si falta algo, en el orden en que se revisa.
  const REVISIONES = [
    ["empresa", v => v.trim().length >= 2, "Escribe el nombre de tu empresa."],
    ["vende", v => v.trim().length >= 3, "Escribe qué vende o qué servicio ofrece tu empresa."],
    ["correo", v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()), "Escribe un correo válido para poder responderte."],
    ["rpe", v => Boolean(v), "Dinos si estás inscrito como proveedor del Estado."]
  ];
  const nueva = () => (globalThis.crypto?.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`);

  function preparar(form) {
    const boton = form.querySelector('button[type="submit"]');
    const aviso = form.querySelector(".sol-e");
    const rotulo = boton.textContent;
    const desde = performance.now();
    const informar = (tipo, datos = {}) => form.dispatchEvent(new CustomEvent("publicola:analytics", {
      bubbles: true, detail: { type: tipo, ...datos }
    }));
    let clave = nueva();                          // la misma en los reintentos: el servidor no la guarda dos veces
    form.noValidate = true;

    const valor = n => String(form.elements[n]?.value ?? "");
    function reunir() {
      return {
        clave, version: VERSION, tipo: form.dataset.tipo, empresa: valor("empresa").trim(), correo: valor("correo").trim(),
        rpe: valor("rpe"), vende: valor("vende").trim(), codigo: valor("codigo").trim(), acepto: form.elements.acepto.checked,
        no_llenar: valor("no_llenar"), demora_ms: Math.round(performance.now() - desde)
      };
    }
    function avisar(partes, campo) {
      aviso.replaceChildren(...[].concat(partes));
      aviso.hidden = false;
      const el = campo && (form.elements[campo] instanceof RadioNodeList ? form.elements[campo][0] : form.elements[campo]);
      if (el) { el.setAttribute("aria-invalid", "true"); el.focus(); }
    }
    function limpiar() {
      aviso.hidden = true;
      for (const el of form.querySelectorAll("[aria-invalid]")) el.removeAttribute("aria-invalid");
    }
    function enlaceCorreo(d) {
      const lineas = [
        d.codigo && `Licitación: ${d.codigo}${form.dataset.titulo ? ` (${form.dataset.titulo})` : ""}`, d.empresa && `Empresa: ${d.empresa}`,
        d.vende && `Qué vende u ofrece: ${d.vende}`, d.rpe && `Inscrita en el RPE: ${RPE[d.rpe]}`, `Correo: ${d.correo}`
      ].filter(Boolean);
      const asunto = d.tipo === "licitacion" ? `Quiero participar: ${d.codigo}` : "Consulta desde la web";
      const a = document.createElement("a");
      const redactado = "mailto:" + CORREO + "?subject=" + encodeURIComponent(asunto) + "&body=" + encodeURIComponent(lineas.join("\n"));
      a.href = "mailto:" + CORREO;
      a.dataset.analyticsId = "vitrina_contacto_correo_alternativo";
      a.dataset.analyticsCategory = "contacto";
      a.dataset.analyticsAction = "click_email";
      a.dataset.analyticsLocation = "contacto";
      a.addEventListener("click", e => {
        e.preventDefault();
        location.href = redactado;
      });
      a.textContent = CORREO;
      return a;
    }
    function listo(d) {
      const evento = new CustomEvent("solicitud:recibida", { bubbles: true, cancelable: true, detail: { correo: d.correo, tipo: d.tipo } });
      const propio = !form.dispatchEvent(evento);   // la portada enseña su propia respuesta en el cuadro
      form.reset();
      clave = nueva();
      if (propio) return;
      const caja = document.createElement("div");
      caja.className = "sol-listo";
      caja.setAttribute("data-clarity-mask", "true");
      caja.tabIndex = -1;
      const h = document.createElement("h3");
      h.textContent = "Recibimos tu mensaje";
      const p = document.createElement("p");
      const b = document.createElement("b");
      b.textContent = d.correo;
      p.append("Te escribiremos a ", b, " para conocer tu empresa y decirte cómo podemos ayudarte.");
      caja.append(h, p);
      form.replaceWith(caja);
      caja.focus();
    }

    form.addEventListener("input", limpiar);
    form.addEventListener("submit", async e => {
      e.preventDefault();
      if (boton.disabled) return;
      limpiar();
      const d = reunir();
      const falta = REVISIONES.find(([campo, vale]) => form.elements[campo] && !vale(d[campo]));
      if (falta) {
        informar("error", { reason: "validation" });
        avisar(falta[2], falta[0]);
        return;
      }
      if (!d.acepto) {
        informar("error", { reason: "validation" });
        avisar("Para enviarla necesitamos que aceptes la Política de Privacidad.", "acepto");
        return;
      }
      if (!d.no_llenar) informar("submit");

      boton.disabled = true;
      boton.textContent = "Enviando…";
      const corte = new AbortController();
      const reloj = setTimeout(() => corte.abort(), ESPERA_MS);
      let causa = "network";
      try {
        const res = await fetch(DESTINO, {
          method: "POST", credentials: "omit", signal: corte.signal,
          headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(d)
        });
        if (res.ok) {
          if (!d.no_llenar) informar("success", { lead: true });
          listo(d);
          return;
        }
        const detalle = await res.json().then(j => j.detail, () => null);
        if (res.status === 422 && detalle?.texto) {
          informar("error", { reason: "validation" });
          avisar(detalle.texto, detalle.campo);
        } else if (res.status === 429) {
          informar("error", { reason: "rate_limited" });
          avisar(["Recibimos varias solicitudes seguidas desde esta conexión. Inténtalo más tarde o escríbenos a ", enlaceCorreo(d), "."]);
        } else {
          causa = "server";
          throw new Error(String(res.status));
        }
      } catch {
        informar("error", { reason: causa });
        avisar(["No pudimos enviarla. Inténtalo otra vez o escríbenos a ", enlaceCorreo(d), "; el mensaje sale ya redactado."]);
      } finally {
        clearTimeout(reloj);
        boton.disabled = false;
        boton.textContent = rotulo;
      }
    });
  }
  for (const form of document.querySelectorAll("form.sol")) preparar(form);
  // Quien llega desde una licitación (/contacto/?codigo=…) encuentra el código ya escrito.
  const codigo = (new URLSearchParams(location.search).get("codigo") || "").trim().slice(0, 80);
  const casilla = document.querySelector('form.sol[data-tipo="contacto"] input[name="codigo"]');
  if (casilla && codigo && !casilla.value) casilla.value = codigo;
})();
