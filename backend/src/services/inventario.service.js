"use strict";
import { AppDataSource } from "../config/configDb.js";
import InventarioSchema from "../entity/inventario.entity.js";
import MovimientoInventarioSchema from "../entity/movimientoInventario.entity.js";

// Se añade status solo para distinguir 404/409 de errores de servidor.
const fallo = (status, message, details = {}) => ({ status, message, details });

function errorServidor(operacion, error) {
  console.error(`Error en inventario (${operacion}):`, error);
  return [null, fallo(500, "Error interno del servidor")];
}

function aCentavos(valor) {
  const [entero, decimal = ""] = String(valor).split(".");
  return Number(entero) * 100 + Number((decimal + "00").slice(0,2));
}

export async function listarInventarioService(categoria) {
  try {
    const articulos = await AppDataSource.getRepository(InventarioSchema).find({
      where: categoria ? { categoria } : {},
      order: { categoria: "ASC", nombre: "ASC" },
    });
    return [articulos, null];
  } catch (error) {
    return errorServidor("listar", error);
  }
}

export async function obtenerItemInventarioService(id) {
  try {
    const item = await AppDataSource.getRepository(InventarioSchema).findOneBy({ inventarioId: id });
    return item ? [item, null] : [null, fallo(404, "Artículo no encontrado")];
  } catch (error) {
    return errorServidor("obtener", error);
  }
}

export async function crearItemInventarioService(datos, usuarioId) {
  const { stockInicial, ...campos } = datos;
  try {
    // El stock inicial también se indica, en la misma transacción que la creación.
    const item = await AppDataSource.transaction(async (manager) => {
      const inventario = manager.getRepository(InventarioSchema);
      const guardado = await inventario.save(inventario.create({ ...campos, stock: stockInicial }));
      const movimiento = manager.getRepository(MovimientoInventarioSchema);
      await movimiento.save(movimiento.create({
        inventario: { inventarioId: guardado.inventarioId },
        usuario: { usuarioId },
        tipo: "entrada",
        cantidad: stockInicial,
        motivo: "Stock inicial",
      }));
      return guardado;
    });
    return [item, null];
  } catch (error) {
    return errorServidor("crear", error);
  }
}

export async function editarItemInventarioService(id, datos) {
  try {
    const inventario = AppDataSource.getRepository(InventarioSchema);
    // UPDATE parcial: un guardado de entidad completa podría reescribir el stock
    // concurrentemente modificado por otro usuario.
    const resultado = await inventario.update({ inventarioId: id }, datos);
    if (!resultado.affected) return [null, fallo(404, "Artículo no encontrado")];
    const item = await inventario.findOneBy({ inventarioId: id });
    return [item, null];
  } catch (error) {
    return errorServidor("editar", error);
  }
}

export async function registrarMovimientoInventarioService(id, datos, usuarioId) {
  const { tipo, cantidad, motivo, confirmarBajoStock = false } = datos;

  try {
    return await AppDataSource.transaction(async (manager) => {

      // Bloquear el artículo durante la operación.
      const filas = await manager.query(
        `SELECT "stock", "stockMinimo", "unidad"
         FROM "Inventario"
         WHERE "inventarioId" = $1
         FOR UPDATE`,
        [id]
      );

      if (filas.length === 0) {
        return [null, fallo(404, "Artículo no encontrado")];
      }

      const articulo = filas[0];

      const stockCentavos = aCentavos(articulo.stock);
      const minimoCentavos = aCentavos(articulo.stockMinimo);
      const cantidadCentavos = aCentavos(cantidad);
      console.log("DEBUG MOVIMIENTO INVENTARIO:", {
        id,
        tipo,
        cantidad,
        stockActual: articulo.stock,
        stockCentavos,
        cantidadCentavos,
      });
      const MAX_STOCK_CENTAVOS = 999999999999; // 9,999,999,999.99

      // Reglas específicas para las entradas.
      if (tipo === "entrada") {
        const stockResultanteCentavos =
          stockCentavos + cantidadCentavos;

        if (stockResultanteCentavos > MAX_STOCK_CENTAVOS) {
          return [
            null,
            fallo(
              409,
              "El movimiento supera el límite permitido de existencias.",
              {
                codigo: "STOCK_MAXIMO_SUPERADO",
                stockActual: articulo.stock,
                cantidadSolicitada: cantidad,
                stockMaximo: "9999999999.99",
              }
            ),
          ];
        }
      }

      // Reglas específicas para las salidas.
      if (tipo === "salida") {

        // No permitir retirar más de lo disponible.
        if (cantidadCentavos > stockCentavos) {
          return [
            null,
            fallo(
              409,
              `No se cuenta con stock suficiente para realizar la salida. Disponible: ${articulo.stock} ${articulo.unidad}.`,
              {
                codigo: "STOCK_INSUFICIENTE",
                stockActual: articulo.stock,
                stockMinimo: articulo.stockMinimo,
              }
            ),
          ];
        }

        const restanteCentavos =
          stockCentavos - cantidadCentavos;

        // Solicitar confirmación si queda stock mínimo,
        // bajo el mínimo o se agota completamente.
        if (
          restanteCentavos <= minimoCentavos &&
          !confirmarBajoStock
        ) {
          const mensaje = restanteCentavos === 0
            ? "Esta salida dejará el artículo sin stock. ¿Deseas continuar?"
            : restanteCentavos === minimoCentavos
              ? "Esta salida dejará el artículo exactamente en su stock mínimo. ¿Deseas continuar?"
              : "Esta salida dejará el artículo por debajo de su stock mínimo. ¿Deseas continuar?";

          return [
            null,
            fallo(409, mensaje, {
              codigo: "CONFIRMACION_REQUERIDA",
              stockActual: articulo.stock,
              stockMinimo: articulo.stockMinimo,
              stockRestante: (
                restanteCentavos / 100
              ).toFixed(2),
            }),
          ];
        }
      }

      // Actualizar existencias dentro de la transacción.
      const delta = tipo === "salida"
        ? `-${cantidad}`
        : String(cantidad);

      const [filasActualizadas, filasAfectadas] =
        await manager.query(
          `UPDATE "Inventario"
          SET "stock" = "stock" + $1::numeric,
              "actualizadoEn" = NOW()
          WHERE "inventarioId" = $2
            AND "stock" + $1::numeric
                BETWEEN 0 AND 9999999999.99
          RETURNING "stock"`,
          [delta, id]
        );

      // Verificar que se actualizó exactamente un artículo.
      if (
        filasAfectadas !== 1 ||
        filasActualizadas.length !== 1
      ) {
        return [
          null,
          fallo(
            409,
            "El movimiento supera el límite permitido de existencias"
          ),
        ];
      }

      // Guardar el historial del movimiento.
      const repository =
        manager.getRepository(MovimientoInventarioSchema);

      const movimiento = await repository.save(
        repository.create({
          inventario: { inventarioId: id },
          usuario: { usuarioId },
          tipo,
          cantidad,
          motivo,
        })
      );

      return [
        {
          movimiento,
          stockActual: filasActualizadas[0].stock,
        },
        null,
      ];
    });

  } catch (error) {
    return errorServidor("registrar movimiento", error);
  }
}

export async function listarMovimientosInventarioService(id) {
  try {
    const inventario = AppDataSource.getRepository(InventarioSchema);
    const existe = await inventario.exists({ where: { inventarioId: id } });
    if (!existe) return [null, fallo(404, "Artículo no encontrado")];
    const movimientos = await AppDataSource.getRepository(MovimientoInventarioSchema).find({
      where: { inventario: { inventarioId: id } },
      relations: { usuario: true },
      order: { fecha: "DESC", movimientoId: "DESC" },
      take: 100,
    });
    // Nunca exponer usuarioPassword ni otros datos privados de Usuario.
    return [movimientos.map((m) => ({
      movimientoId: m.movimientoId,
      tipo: m.tipo,
      cantidad: m.cantidad,
      motivo: m.motivo,
      fecha: m.fecha,
      responsable: m.usuario?.usuarioNombre ?? "Sin información",
    })), null];
  } catch (error) {
    return errorServidor("listar movimientos", error);
  }
}

export async function eliminarItemsInventarioService(ids) {
  try {
    const resultado = await AppDataSource.transaction(
      async (manager) => {

        // 1. Buscar y bloquear los artículos.
        const articulos = await manager.query(
          `SELECT "inventarioId", "nombre"
           FROM "Inventario"
           WHERE "inventarioId" = ANY($1::int[])
           ORDER BY "inventarioId"
           FOR UPDATE`,
          [ids]
        );

        // 2. Obtener los IDs encontrados.
        const encontrados = new Set(articulos.map((item) => Number(item.inventarioId)));

        // 3. Comprobar si falta algún artículo.
        const noEncontrados = ids.filter((id) => !encontrados.has(id));

        if (noEncontrados.length > 0) {
          return [null,fallo(404, "Uno o más artículos no existen. No se eliminó ninguno.", { idsNoEncontrados: noEncontrados, }),];
        }

        // 4. Eliminar TODOS los movimientos asociados.
        const movimientosBorrados = await manager.createQueryBuilder().delete().from(MovimientoInventarioSchema)
          .where('"inventarioId" IN (:...ids)', {
            ids,
          })
          .execute();

        // 5. Eliminar los artículos seleccionados.
        const articulosBorrados = await manager
          .createQueryBuilder()
          .delete()
          .from(InventarioSchema)
          .where('"inventarioId" IN (:...ids)', {
            ids,
          })
          .execute();

        // 6. Verificar que se eliminaron todos.
        if (articulosBorrados.affected !== ids.length) {
          throw new Error("No se eliminaron todos los artículos. " + "Se revierte la transacción.");
        }

        // 7. Devolver el resultado.
        return [{cantidadEliminada: ids.length, cantidadMovimientosEliminados: movimientosBorrados.affected ?? 0, idsEliminados: ids,},
          null,
        ];
      }
    );
    return resultado;
  } catch (error) {

    // Otra clave foránea impide el borrado.
    if (error?.driverError?.code === "23503" || error?.code === "23503") {
      return [null, fallo( 409, "El artículo tiene otra relación que impide eliminarlo. No se borró ningún registro."),];
    }

    return errorServidor("eliminar artículos e historial", error);
  }
}