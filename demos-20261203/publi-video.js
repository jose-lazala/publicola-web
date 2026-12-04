(() => {
  "use strict";
  const videos = document.querySelectorAll("video[data-demo-publi], video[data-demo-workflow]");
  videos.forEach(video => {
    const vertical = video.querySelector("source[media]");
    const horizontal = video.querySelector("source:not([media])");
    const pantallaEstrecha = matchMedia(vertical.media);
    function elegirFormato() {
      if (!video.paused || (video.currentTime > 0 && !video.ended)) return;
      const fuente = pantallaEstrecha.matches ? vertical : horizontal;
      const archivo = fuente.getAttribute("src");
      if (video.getAttribute("src") === archivo) return;
      video.dataset.formato = pantallaEstrecha.matches ? "movil" : "escritorio";
      video.poster = fuente.dataset.portada;
      video.src = archivo;
    }
    elegirFormato();
    pantallaEstrecha.addEventListener("change", elegirFormato);
    video.addEventListener("ended", elegirFormato);
  });
})();
