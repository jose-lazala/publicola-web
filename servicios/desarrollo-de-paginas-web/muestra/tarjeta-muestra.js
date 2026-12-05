function formatoVcard(texto) {
  return texto.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

export function conectarTarjeta(root, obtenerMarca) {
  const q = selector => root.querySelector(selector);
  const dialogo = q("[data-card-dialog]");
  const descargar = q("[data-download-vcard]");
  let url;

  q("[data-business-card]").addEventListener("click", async () => {
    const marca = obtenerMarca();
    const nombre = formatoVcard(marca.nombre);
    const direccion = formatoVcard(marca.direccion);
    const datos = [
      "BEGIN:VCARD",
      "VERSION:3.0",
      "N:" + nombre + ";;;;",
      "FN:" + nombre,
      "ORG:" + nombre,
      marca.telefono && "TEL;TYPE=WORK:" + formatoVcard(marca.telefono),
      marca.correo && "EMAIL;TYPE=WORK:" + formatoVcard(marca.correo),
      direccion && "ADR;TYPE=WORK:;;" + direccion + ";;;;",
      "NOTE:Tarjeta de contacto de muestra",
      "END:VCARD",
      ""
    ].filter((linea, index, filas) => linea || index === filas.length - 1).join("\r\n");
    url = URL.createObjectURL(new Blob([datos], {type:"text/vcard;charset=utf-8"}));
    descargar.href = url;
    descargar.download = "Tarjeta-digital-Muestra.vcf";
    q("[data-card-info]").textContent = [marca.telefono, marca.correo, marca.direccion].filter(Boolean).join("\n");
    const contenedor = q("[data-business-qr]");
    contenedor.replaceChildren();
    dialogo.showModal();
    const turno = url;
    try {
      const {qrcode} = await import("./vendor/qrcode-generator-2.0.4.js");
      if (turno !== url) return;
      qrcode.stringToBytes = texto => Array.from(new TextEncoder().encode(texto));
      const codigo = qrcode(0, "M");
      codigo.addData(datos, "Byte");
      codigo.make();
      const img = new Image();
      img.src = codigo.createDataURL(5, 20);
      img.width = codigo.getModuleCount() * 5 + 40;
      img.height = img.width;
      img.alt = "Código QR de muestra para guardar el contacto de " + marca.nombre;
      contenedor.replaceChildren(img);
    } catch {
      if (turno === url) contenedor.textContent = "Puedes descargar la tarjeta de contacto.";
    }
  });

  dialogo.addEventListener("close", () => {
    if (url) URL.revokeObjectURL(url);
    url = null;
  });
}
