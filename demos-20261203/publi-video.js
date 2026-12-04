(() => {
  "use strict";
  const videoPubli = document.querySelector("video[data-demo-publi]");
  if (videoPubli) {
    const vertical = videoPubli.querySelector("source[media]");
    const horizontal = videoPubli.querySelector("source:not([media])");
    const pantallaEstrecha = matchMedia(vertical.media);
    function elegirFormato() {
      if (!videoPubli.paused || (videoPubli.currentTime > 0 && !videoPubli.ended)) return;
      const fuente = pantallaEstrecha.matches ? vertical : horizontal;
      const archivo = fuente.getAttribute("src");
      if (videoPubli.getAttribute("src") === archivo) return;
      videoPubli.dataset.formato = pantallaEstrecha.matches ? "movil" : "escritorio";
      videoPubli.poster = fuente.dataset.portada;
      videoPubli.src = archivo;
    }
    elegirFormato();
    pantallaEstrecha.addEventListener("change", elegirFormato);
    videoPubli.addEventListener("ended", elegirFormato);
  }
})();
