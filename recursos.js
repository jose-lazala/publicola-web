/* recursos.js — Buscador de Recursos. Filtra en el navegador sobre /recursos/indice.json: no envía lo que se escribe a ningún
   servidor, no guarda nada y no usa servicios externos. Si el archivo no carga, la lista completa sigue ahí. */
(function () {
  "use strict";
  // La navegación por categoría también aparece en páginas sin buscador.
  var categorias = document.querySelector(".rec-categorias");
  if (categorias) {
    var actual = categorias.querySelector('[aria-current="page"]');
    var boton = document.createElement("button");
    boton.type = "button";
    boton.className = "s-rec-toggle";
    boton.dataset.analyticsId = "guias_menu_categorias";
    boton.dataset.analyticsCategory = "navegacion";
    boton.dataset.analyticsAction = "menu_click";
    boton.dataset.analyticsLocation = "menu";
    boton.textContent = actual && actual.textContent.trim() !== "Todas"
      ? actual.textContent.trim() : "Todas las categorías";
    boton.setAttribute("aria-expanded", "false");
    boton.addEventListener("click", function () {
      boton.setAttribute("aria-expanded", String(boton.getAttribute("aria-expanded") !== "true"));
    });
    categorias.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && boton.getAttribute("aria-expanded") === "true" && boton.offsetWidth) {
        boton.setAttribute("aria-expanded", "false");
        boton.focus();
      }
    });
    categorias.prepend(boton);
  }

  var campo = document.getElementById("rec-q");
  var rejilla = document.getElementById("rec-rejilla");
  if (!campo || !rejilla) return;

  var original = rejilla.innerHTML;
  var indice = null;
  var cargando = false;
  var relojBusqueda;
  var ultimaBusqueda;
  var ocultables = document.querySelectorAll(".rec-destacados, .rec-subtitulo, .rec-paginacion, .rec-categorias");

  function normalizar(texto) {
    return String(texto || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
      .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  }

  /* Diseño B (12-nov-2026): la misma tarjeta de texto que genera el servidor (s-art). */
  function tarjeta(a) {
    var art = document.createElement("a");
    art.className = "s-art";
    art.href = "/recursos/" + a.slug + "/";
    art.dataset.analyticsId = "resultados_guia";
    art.dataset.analyticsCategory = "navegacion";
    art.dataset.analyticsAction = "card_click";
    art.dataset.analyticsLocation = "buscador";
    var chip = document.createElement("p");
    chip.className = "s-cat"; chip.textContent = a.categoria;
    var h3 = document.createElement("h3"); h3.textContent = a.titulo;
    var p = document.createElement("p"); p.textContent = a.extracto;
    var t = document.createElement("time"); t.setAttribute("datetime", a.fecha); t.textContent = a.fecha_larga;
    art.appendChild(chip); art.appendChild(h3); art.appendChild(p); art.appendChild(t);
    return art;
  }

  function mostrar(resultados, consulta) {
    rejilla.textContent = "";
    if (!resultados.length) {
      var vacio = document.createElement("p");
      vacio.className = "rec-vacio";
      vacio.textContent = "No encontramos guías para «" + consulta + "». Prueba con otra palabra, por ejemplo «pliego», «RPE» o «oferta».";
      rejilla.appendChild(vacio);
      return;
    }
    resultados.forEach(function (a, indice) {
      var enlace = tarjeta(a);
      enlace.dataset.analyticsPosition = String(indice + 1);
      rejilla.appendChild(enlace);
    });
  }

  function buscar() {
    var consulta = campo.value.trim();
    var vacia = consulta.length === 0;
    ocultables.forEach(function (e) { e.style.display = vacia ? "" : "none"; });
    clearTimeout(relojBusqueda);
    if (vacia) { ultimaBusqueda = null; rejilla.innerHTML = original; return; }
    if (!indice) return;
    var terminos = normalizar(consulta).split(/\s+/).filter(Boolean);
    var resultados = indice.filter(function (a) {
      var pajar = normalizar([a.titulo, a.slug, a.extracto, a.categoria, a.palabra_clave].join(" "));
      return terminos.every(function (t) { return pajar.indexOf(t) !== -1; });
    });
    mostrar(resultados, consulta);
    relojBusqueda = setTimeout(function () {
      if (consulta === ultimaBusqueda) return;
      ultimaBusqueda = consulta;
      rejilla.dispatchEvent(new CustomEvent("publicola:analytics", {
        bubbles: true, detail: { type: "search", source: "guias", outcome: resultados.length ? "resultados" : "vacia" }
      }));
    }, 650);
  }

  function cargarIndice() {
    if (indice || cargando) return;
    cargando = true;
    fetch("/recursos/indice.json", { credentials: "omit" })
      .then(function (r) { return r.ok ? r.json() : Promise.reject(); })
      .then(function (d) { indice = d.articulos || []; buscar(); })
      .catch(function () { cargando = false; });
  }

  campo.addEventListener("focus", cargarIndice);
  campo.addEventListener("input", function () { cargarIndice(); buscar(); });
})();
