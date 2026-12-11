import {PDFDocument, StandardFonts, rgb} from "./vendor/pdf-lib-1.17.1.esm.min.js";
import {dinero, fechaDeMuestra} from "./planes-web.js?v=20261211secciones";
import {resumenDelDiseno} from "./envio-muestra.js?v=20261211secciones";

const ancho = 612;
const alto = 792;
const margen = 49;
const area = ancho - margen * 2;
const tinta = rgb(.08, .13, .17);
const tenue = rgb(.29, .34, .38);
const papel = rgb(.96, .97, .98);
const blanco = rgb(1, 1, 1);

function color(valor) {
  return rgb(...[1, 3, 5].map(i => parseInt(valor.slice(i, i + 2), 16) / 255));
}

function textoSobre(fondo) {
  const luminosidad = [fondo.red, fondo.green, fondo.blue]
    .map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)
    .reduce((suma, v, i) => suma + v * [.2126, .7152, .0722][i], 0);
  return luminosidad > .179 ? rgb(0, 0, 0) : blanco;
}

function partesDeLinea(texto, limite, medir) {
  return texto.split("\n").flatMap(linea => {
    const partes = [""];
    for (const palabra of linea.trim().split(/\s+/)) {
      const anterior = partes.at(-1);
      const intento = anterior ? anterior + " " + palabra : palabra;
      if (medir(intento) <= limite) {
        partes[partes.length - 1] = intento;
        continue;
      }
      if (anterior) partes.push("");
      for (const letra of palabra) {
        const fragmento = partes.at(-1);
        if (fragmento && medir(fragmento + letra) > limite) partes.push(letra);
        else partes[partes.length - 1] = fragmento + letra;
      }
    }
    return partes;
  });
}

async function maquetar(pdf, marca, titulo, compacto = false) {
  const tamanoCuerpo = compacto ? 10 : 12;
  const normal = await pdf.embedFont(StandardFonts.Helvetica);
  const negrita = await pdf.embedFont(StandardFonts.HelveticaBold);
  const fondo = color(marca.colores[0]);
  const acento = color(marca.colores[1]);
  const lienzo = document.createElement("canvas");
  const contexto = lienzo.getContext("2d");
  let pagina, y, numero = 0;

  function estiloCanvas(tamano, fuerte) {
    contexto.font = (fuerte ? "bold " : "") + tamano + "px Arial, sans-serif";
  }

  function medir(texto, tamano, fuerte) {
    try { return (fuerte ? negrita : normal).widthOfTextAtSize(texto, tamano); }
    catch {
      estiloCanvas(tamano, fuerte);
      return contexto.measureText(texto).width;
    }
  }

  async function dibujar(texto, x, nivel, tamano, fuerte = false, colorTexto = tinta) {
    if (!texto) return;
    const fuente = fuerte ? negrita : normal;
    try {
      fuente.encodeText(texto);
    } catch {
      const proporcion = 3;
      const anchoTexto = medir(texto, tamano, fuerte);
      lienzo.width = Math.ceil((anchoTexto + 4) * proporcion);
      lienzo.height = Math.ceil(tamano * 1.65 * proporcion);
      contexto.scale(proporcion, proporcion);
      estiloCanvas(tamano, fuerte);
      contexto.fillStyle = "rgb(" + [colorTexto.red, colorTexto.green, colorTexto.blue].map(v => Math.round(v * 255)).join(",") + ")";
      contexto.fillText(texto, 1, tamano * 1.18);
      const blob = await new Promise(resolve => lienzo.toBlob(resolve, "image/png"));
      const imagen = await pdf.embedPng(await blob.arrayBuffer());
      pagina.drawImage(imagen, {x:x - 1, y:nivel - tamano * .47,
        width:lienzo.width / proporcion, height:lienzo.height / proporcion});
      return;
    }
    pagina.drawText(texto, {x, y:nivel, size:tamano, font:fuente, color:colorTexto});
  }

  const lineas = (texto, limite = area, tamano = 12, fuerte = false) =>
    partesDeLinea(String(texto), limite, linea => medir(linea, tamano, fuerte));

  async function nuevaPagina() {
    pagina = pdf.addPage([ancho, alto]);
    numero++;
    pagina.drawRectangle({x:0, y:alto - 142, width:ancho, height:142, color:fondo});
    pagina.drawRectangle({x:0, y:alto - 146, width:ancho, height:4, color:acento});
    const encabezado = textoSobre(fondo);
    await dibujar("MUESTRA", margen, alto - 34, 10, true, encabezado);
    let lineaY = alto - 63;
    for (const linea of lineas(marca.nombre, area, 23, true)) {
      await dibujar(linea, margen, lineaY, 23, true, encabezado);
      lineaY -= 27;
    }
    await dibujar(titulo, margen, lineaY - 1, 14, false, encabezado);
    pagina.drawLine({start:{x:margen, y:38}, end:{x:ancho - margen, y:38}, thickness:.6, color:tenue});
    await dibujar("Publicola · Muestra", margen, 24, 9, false, tenue);
    await dibujar(String(numero), ancho - margen - 12, 24, 9, false, tenue);
    y = alto - 183;
  }

  async function parrafo(texto, {tamano = tamanoCuerpo, fuerte = false, separacion = compacto ? 8 : 12, colorTexto = tinta} = {}) {
    for (const linea of lineas(texto, area, tamano, fuerte)) {
      if (y < 61) await nuevaPagina();
      await dibujar(linea, margen, y, tamano, fuerte, colorTexto);
      y -= tamano * 1.45;
    }
    y -= separacion;
  }

  async function bloque(etiqueta, texto) {
    if (y < 102) await nuevaPagina();
    await parrafo(etiqueta, {tamano:10, fuerte:true, colorTexto:tenue, separacion:2});
    await parrafo(texto);
  }

  const columnas = [
    {titulo:"Artículo / unidad", x:margen + 9, ancho:198},
    {titulo:"Cant.", x:margen + 219},
    {titulo:"Precio unitario", x:margen + 269},
    {titulo:"Subtotal", x:margen + 395}
  ];

  async function cabeceraTabla() {
    pagina.drawRectangle({x:margen, y:y - 11, width:area, height:25, color:papel});
    for (const {titulo, x} of columnas) await dibujar(titulo, x, y - 2, 10, true);
    y -= 23;
  }

  async function tabla(pedido) {
    if (y < 146) await nuevaPagina();
    await cabeceraTabla();
    for (const item of pedido.renglones) {
      const nombres = lineas(item.nombre + " / " + item.unidad, columnas[0].ancho, 11);
      const altura = Math.max(nombres.length * 15 + 11, 28);
      if (y - altura < 66) {
        await nuevaPagina();
        await cabeceraTabla();
      }
      for (const [i, nombre] of nombres.entries()) await dibujar(nombre, columnas[0].x, y - i * 15, 11);
      const cantidades = [String(item.cantidad), dinero(item.precioFijo), dinero(item.subtotal)];
      for (const [i, valor] of cantidades.entries()) await dibujar(valor, columnas[i + 1].x, y, 11);
      y -= altura;
      pagina.drawLine({start:{x:margen, y:y + 13}, end:{x:ancho - margen, y:y + 13}, thickness:.45, color:tenue});
    }
    if (y < 94) await nuevaPagina();
    await dibujar("Total", columnas[2].x, y - 4, 13, true);
    await dibujar(dinero(pedido.total), columnas[3].x, y - 4, 13, true);
    y -= 40;
  }

  await nuevaPagina();
  return {bloque, parrafo, tabla};
}

export function nombreArchivo(titulo, nombre, referencia = "") {
  const empresa = nombre.normalize("NFC").replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "") || "empresa";
  return [titulo, "Muestra", empresa, referencia].filter(Boolean).join("-") + ".pdf";
}

export async function agregarResumenDelDiseno(pdf, marca) {
  const documento = await maquetar(pdf, marca, "Diseño web elegido");
  for (const [etiqueta, valor] of resumenDelDiseno(marca)) await documento.bloque(etiqueta, valor);
  await documento.parrafo("6 meses de alojamiento y 3 meses de mantenimiento incluidos", {fuerte:true});
  await documento.parrafo("Desde la publicación. Hasta 2 ajustes menores al mes, con 30 minutos de edición en total. Los ajustes y los minutos no se acumulan.");
}

export async function generarDocumento(tipo, marca, datos) {
  const titulos = {
    presentacion:["Presentación comercial", "Presentacion-comercial"],
    comprobante:["Comprobante de solicitud", "Comprobante-de-solicitud"],
    borrador:["Borrador de cotización", "Borrador-de-cotizacion"]
  };
  const [titulo, archivo] = titulos[tipo];
  const pdf = await PDFDocument.create();
  pdf.setTitle(titulo + " · Muestra · " + marca.nombre);
  pdf.setAuthor(marca.nombre);
  const documento = await maquetar(pdf, marca, titulo, tipo === "presentacion");

  if (tipo === "presentacion") {
    await documento.bloque("Actividad", marca.actividad);
    await documento.parrafo(marca.introduccion);
    await documento.bloque(marca.tipo === "propiedad" ? "Propiedades" : marca.esCatalogo ? "Productos" : "Servicios",
      marca.oferta.join("\n") || "Consulta la disponibilidad con el equipo.");
    await documento.bloque("Zona de cobertura", marca.cobertura);
    await documento.bloque("Contacto", [["Dirección", marca.direccion], ["Teléfono", marca.telefono], ["Correo", marca.correo]]
      .filter(([, valor]) => valor).map(([campo, valor]) => campo + " · " + valor).join("\n"));
  } else {
    await documento.bloque("Referencia y fecha", datos.referencia + " · " + fechaDeMuestra(datos.fecha));
    if (tipo === "comprobante") {
      await documento.bloque("Contacto indicado", datos.contacto || "Sin contacto indicado");
      await documento.bloque("Resumen de la solicitud", datos.resumen);
      await documento.parrafo("Comprobante de una solicitud de muestra.", {colorTexto:tenue});
    } else {
      await documento.bloque("Vigencia de muestra", "Hasta el " + fechaDeMuestra(datos.vencimiento));
      await documento.tabla(datos.pedido);
      await documento.parrafo("Borrador para revisión del vendedor antes de emitir la cotización definitiva.", {colorTexto:tenue});
    }
  }
  return new File([await pdf.save()], nombreArchivo(archivo, marca.nombre, datos?.referencia), {type:"application/pdf"});
}
