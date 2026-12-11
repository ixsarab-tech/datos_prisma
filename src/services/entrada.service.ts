import { prisma } from '../config/db';

export interface FiltrosEntrada {
  desde?: Date;
  hasta?: Date;
  codigo?: string;
  usuarioCodigo?: string;
}

export const registrarEntrada = async (data: {
  codigo: string;
  nombre_producto: string;
  cantidad_entrada: number;
  precio_unitario: number;
  fecha: Date;
  usuarioCodigo: string;
}) => {
  return prisma.$transaction(async (tx) => {
    const entrada = await tx.entrada.create({ data });
    await tx.producto.update({
      where: { codigo: data.codigo },
      data: {
        entrada_producto: { increment: data.cantidad_entrada },
        inven_actual:     { increment: data.cantidad_entrada },
        precio_unitario: data.precio_unitario,
      },
    });
    return entrada;
  });
};

export const listarEntradas = (filtros: FiltrosEntrada = {}) => {
  const where: any = {};

  if (filtros.desde || filtros.hasta) {
    where.fecha = {};
    if (filtros.desde) where.fecha.gte = filtros.desde;
    if (filtros.hasta) where.fecha.lte = filtros.hasta;
  }
  if (filtros.codigo)        where.codigo = filtros.codigo;
  if (filtros.usuarioCodigo) where.usuarioCodigo = filtros.usuarioCodigo;

  return prisma.entrada.findMany({
    where,
    orderBy: { fecha: 'desc' },
    include: {
      producto: { select: { nombre_producto: true } },
      usuario:  { select: { nombre: true } },
    },
  });
};

export const editarEntrada = async (
  id: number,
  data: { cantidad_entrada?: number; precio_unitario?: number; fecha?: Date }
) => {
  return prisma.$transaction(async (tx) => {
    const entrada = await tx.entrada.findUnique({ where: { id } });
    if (!entrada) throw Object.assign(new Error('Entrada no encontrada'), { status: 404 });

    const nuevaCantidad = data.cantidad_entrada ?? entrada.cantidad_entrada;
    if (nuevaCantidad <= 0) {
      throw Object.assign(new Error('Cantidad debe ser mayor a 0'), { status: 400 });
    }

    const producto = await tx.producto.findUnique({ where: { codigo: entrada.codigo } });
    if (!producto) throw Object.assign(new Error('Producto no encontrado'), { status: 404 });

    const diff = nuevaCantidad - entrada.cantidad_entrada;
    const nuevoStock = producto.inven_actual + diff;
    if (nuevoStock < 0) {
      throw Object.assign(
        new Error(`Stock insuficiente. Stock actual: ${producto.inven_actual}, ajuste requerido: ${diff}`),
        { status: 400 }
      );
    }

    const actualizada = await tx.entrada.update({
      where: { id },
      data: {
        cantidad_entrada: nuevaCantidad,
        precio_unitario: data.precio_unitario ?? entrada.precio_unitario,
        fecha: data.fecha ?? entrada.fecha,
      },
    });

    if (diff !== 0) {
      await tx.producto.update({
        where: { codigo: entrada.codigo },
        data: {
          entrada_producto: { increment: diff },
          inven_actual:     { increment: diff },
        },
      });
    }

    return actualizada;
  });
};

export const eliminarEntrada = async (id: number) => {
  return prisma.$transaction(async (tx) => {
    const entrada = await tx.entrada.findUnique({ where: { id } });
    if (!entrada) throw Object.assign(new Error('Entrada no encontrada'), { status: 404 });

    const producto = await tx.producto.findUnique({ where: { codigo: entrada.codigo } });
    if (!producto) throw Object.assign(new Error('Producto no encontrado'), { status: 404 });

    if (producto.inven_actual - entrada.cantidad_entrada < 0) {
      throw Object.assign(
        new Error(`No se puede eliminar: stock quedaría negativo (actual: ${producto.inven_actual}, entrada: ${entrada.cantidad_entrada})`),
        { status: 400 }
      );
    }

    await tx.producto.update({
      where: { codigo: entrada.codigo },
      data: {
        entrada_producto: { decrement: entrada.cantidad_entrada },
        inven_actual:     { decrement: entrada.cantidad_entrada },
      },
    });

    return tx.entrada.delete({ where: { id } });
  });
};