"use strict";
import PDFDocument from "pdfkit";
import { AppDataSource } from "../config/configDb.js";
import SolicitudAdopcionSchema from "../entity/solicitudAdopcion.entity.js";
import HistorialMascotaSchema from "../entity/historialMascota.entity.js";
import { ESTADOS_SOLICITUD, ROLES_AUTORIZADORES } from "../config/estadosSolicitud.js";

const NOMBRE_REFUGIO = "Huellas sin Hogar";
const COLORES = {
  terracota: "#C65A34",
  texto: "#352E2A",
  textoSecundario: "#5E524B",
  valor: "#1F2937",
  fila: "#FAF7F2",
  borde: "#E5DDD5",
  estadoFondo: "#E6F2EC",
  estadoTexto: "#486C5D",
};

// las fuentes estándar del PDF no incluyen la flecha de los cambios de estado
const limpiar = (texto) => String(texto ?? "").replaceAll("→", "a");

const formatearFecha = (fecha) => {
  if (!fecha) return "—";
  if (fecha instanceof Date) return fecha.toLocaleDateString("es-CL");
  return String(fecha).slice(0, 10).split("-").reverse().join("/");
};

function asegurarEspacio(doc, alto) {
  if (doc.y + alto > doc.page.height - doc.page.margins.bottom) {
    doc.addPage();
  }
}

function dibujarEncabezado(doc) {
  doc.save();
  doc.rect(0, 0, doc.page.width, 96).fill(COLORES.terracota);
  doc.restore();

  doc
    .font("Helvetica-Bold")
    .fontSize(18)
    .fillColor("#FFFFFF")
    .text(NOMBRE_REFUGIO, doc.page.margins.left, 29);
  doc
    .font("Helvetica")
    .fontSize(10)
    .fillColor("#FFFFFF")
    .text("Cuidado y adopción responsable", doc.page.margins.left, 57);
  doc.y = 119;
}

function seccion(doc, titulo) {
  doc.font("Helvetica-Bold").fontSize(11).fillColor(COLORES.terracota);
  doc.moveDown(0.7);
  asegurarEspacio(doc, 28);
  doc.text(titulo);

  const y = doc.y + 2;
  doc
    .moveTo(doc.page.margins.left, y)
    .lineTo(doc.page.width - doc.page.margins.right, y)
    .strokeColor(COLORES.borde)
    .lineWidth(0.5)
    .stroke();
  doc.y = y + 10;
}

function linea(doc, etiqueta, valor, indice) {
  const x = doc.page.margins.left;
  const ancho = doc.page.width - doc.page.margins.left - doc.page.margins.right;
  const anchoEtiqueta = 145;
  const anchoValor = ancho - anchoEtiqueta - 24;
  const textoValor = limpiar(valor) || "—";

  doc.font("Helvetica-Bold").fontSize(9);
  const altoEtiqueta = doc.heightOfString(etiqueta, { width: anchoEtiqueta - 12 });
  doc.font("Helvetica").fontSize(10);
  const altoValor = doc.heightOfString(textoValor, { width: anchoValor });
  const alto = Math.max(altoEtiqueta, altoValor, 12) + 12;

  asegurarEspacio(doc, alto);
  const y = doc.y;
  if (indice % 2 === 0) {
    doc.save();
    doc.roundedRect(x, y, ancho, alto, 3).fill(COLORES.fila);
    doc.restore();
  }

  doc
    .font("Helvetica-Bold")
    .fontSize(9)
    .fillColor(COLORES.textoSecundario)
    .text(etiqueta, x + 12, y + 6, { width: anchoEtiqueta - 12 });
  doc
    .font("Helvetica")
    .fontSize(10)
    .fillColor(COLORES.valor)
    .text(textoValor, x + anchoEtiqueta, y + 6, { width: anchoValor });
  doc.y = y + alto + 3;
}

function eventoLinea(doc, evento, incluirNotas, indice) {
  const x = doc.page.margins.left;
  const ancho = doc.page.width - doc.page.margins.left - doc.page.margins.right;
  const anchoTexto = ancho - 24;
  const titulo = `${formatearFecha(evento.historialMascota_fecha)} · ${limpiar(evento.historialMascota_tipoEvento)}`;
  const descripcion = incluirNotas ? limpiar(evento.historialMascota_descripcion) : "";
  const autor = incluirNotas && evento.historialAdopcion_registradoPorUsuario
    ? `Registrado por ${limpiar(evento.historialAdopcion_registradoPorUsuario.usuarioNombre)} (${evento.historialAdopcion_registradoPorUsuario.rol})`
    : "";

  doc.font("Helvetica-Bold").fontSize(10);
  const altoTitulo = doc.heightOfString(titulo, { width: anchoTexto });
  let altoDescripcion = 0;
  if (descripcion) {
    doc.font("Helvetica").fontSize(10);
    altoDescripcion = doc.heightOfString(descripcion, { width: anchoTexto });
  }
  let altoAutor = 0;
  if (autor) {
    doc.font("Helvetica-Oblique").fontSize(9);
    altoAutor = doc.heightOfString(autor, { width: anchoTexto });
  }
  const alto = altoTitulo + altoDescripcion + altoAutor + 18;

  asegurarEspacio(doc, alto);
  const y = doc.y;
  if (indice % 2 === 0) {
    doc.save();
    doc.roundedRect(x, y, ancho, alto, 3).fill(COLORES.fila);
    doc.restore();
  }

  let textoY = y + 7;
  doc
    .font("Helvetica-Bold")
    .fontSize(10)
    .fillColor(COLORES.terracota)
    .text(titulo, x + 12, textoY, { width: anchoTexto });
  textoY += altoTitulo + 3;
  if (descripcion) {
    doc
      .font("Helvetica")
      .fontSize(10)
      .fillColor(COLORES.valor)
      .text(descripcion, x + 12, textoY, { width: anchoTexto });
    textoY += altoDescripcion + 3;
  }
  if (autor) {
    doc
      .font("Helvetica-Oblique")
      .fontSize(9)
      .fillColor(COLORES.textoSecundario)
      .text(autor, x + 12, textoY, { width: anchoTexto });
  }
  doc.y = y + alto + 3;
}

function construirPdf({ solicitud, eventos, incluirNotas }) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 50 });
    const partes = [];
    doc.on("data", (parte) => partes.push(parte));
    doc.on("end", () => resolve(Buffer.concat(partes)));
    doc.on("error", reject);

    const mascota = solicitud.solicitudAdopcion_mascotaAdoptada;
    const adoptante = solicitud.solicitudAdopcion_usuarioAdoptante;

    dibujarEncabezado(doc);

    const ancho = doc.page.width - doc.page.margins.left - doc.page.margins.right;
    doc
      .font("Helvetica-Bold")
      .fontSize(16)
      .fillColor(COLORES.texto)
      .text(incluirNotas ? "Informe del proceso de adopción" : "Comprobante de adopción", {
        width: ancho - 100,
      });
    doc
      .font("Helvetica")
      .fontSize(10)
      .fillColor(COLORES.textoSecundario)
      .text(`Solicitud #${solicitud.solicitudAdopcion_id}`);

    const estado = String(solicitud.solicitudAadopcion_estado || "Adoptada").toUpperCase();
    const xEstado = doc.page.width - doc.page.margins.right - 82;
    doc.save();
    doc.roundedRect(xEstado, 119, 82, 22, 6).fill(COLORES.estadoFondo);
    doc.restore();
    doc
      .font("Helvetica-Bold")
      .fontSize(9)
      .fillColor(COLORES.estadoTexto)
      .text(estado, xEstado, 126, { width: 82, align: "center" });

    doc.moveDown(0.5);
    let indiceFila = 0;
    seccion(doc, "Mascota");
    linea(doc, "Nombre", mascota?.mascota_nombreCompleto, indiceFila++);
    linea(doc, "Especie", mascota?.mascota_especie, indiceFila++);
    linea(doc, "Sexo", mascota?.mascota_sexo, indiceFila++);

    seccion(doc, "Adoptante");
    linea(doc, "Nombre", adoptante?.usuarioNombre, indiceFila++);
    linea(doc, "Correo", solicitud.solicitudAdopcion_correo, indiceFila++);
    linea(doc, "Teléfono", solicitud.solicitudAdopcion_telefono, indiceFila++);

    seccion(doc, "Proceso");
    linea(doc, "Fecha de la solicitud", formatearFecha(solicitud.solicitudAadopcion_fechaSolicitud), indiceFila++);
    linea(doc, "Adopción finalizada el", formatearFecha(solicitud.updatedAt), indiceFila++);

    seccion(doc, "Línea de tiempo");
    if (eventos.length === 0) {
      doc.font("Helvetica").fontSize(10).fillColor(COLORES.textoSecundario).text("No hay eventos registrados.");
    }

    eventos.forEach((evento, indice) => {
      // las notas internas y el autor solo van en la versión para el personal
      eventoLinea(doc, evento, incluirNotas, indice);
    });

    doc.moveDown();
    doc
      .font("Helvetica")
      .fontSize(8)
      .fillColor(COLORES.textoSecundario)
      .text(`Documento generado el ${new Date().toLocaleDateString("es-CL")}.`);

    doc.end();
  });
}

export async function generarComprobanteService(solicitudId, usuario) {
  try {
    const solicitudRepository = AppDataSource.getRepository(SolicitudAdopcionSchema);
    const solicitud = await solicitudRepository.findOne({
      where: { solicitudAdopcion_id: solicitudId },
      relations: {
        solicitudAdopcion_mascotaAdoptada: true,
        solicitudAdopcion_usuarioAdoptante: true,
      },
    });
    if (!solicitud) return [null, "La solicitud de adopción no existe."];

    const esPersonal = ROLES_AUTORIZADORES.includes(usuario.rol);
    const esDueno = solicitud.solicitudAdopcion_usuarioAdoptante?.usuarioId === usuario.usuarioId;

    // quien no es personal ni dueño de la solicitud no debe saber que existe
    if (!esPersonal && !esDueno) return [null, "La solicitud de adopción no existe."];

    if (solicitud.solicitudAadopcion_estado !== ESTADOS_SOLICITUD.ADOPTADA) {
      return [null, "El comprobante solo está disponible cuando la adopción está finalizada (estado Adoptada)."];
    }

    const historialRepository = AppDataSource.getRepository(HistorialMascotaSchema);
    const eventos = await historialRepository.find({
      where: { historialAdopcion_solicitudAdopcion: { solicitudAdopcion_id: solicitudId } },
      relations: { historialAdopcion_registradoPorUsuario: true },
      order: { historialMascota_fecha: "ASC", historialMascota_id: "ASC" },
    });

    const pdf = await construirPdf({ solicitud, eventos, incluirNotas: esPersonal });
    return [pdf, null];
  } catch (error) {
    console.error("Error al generar el comprobante de adopción:", error);
    return [null, "Error interno del servidor"];
  }
}