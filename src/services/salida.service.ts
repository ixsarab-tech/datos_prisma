import { prisma } from '../config/db';

export interface FiltrosSalida {
  desde?: Date;
  hasta?: Date;
  codigo?: string;
  usuarioCodigo?: string;
}

export const registrarSalida = async (data: {
  codigo: string;
  nombre_producto: string;
  cantidad_salida: number;
  precio_unitario: number;
  fecha: Date;
  usuarioCodigo: string;
}) => {
  return prisma.$transaction(async (tx) => {
    const producto = await tx.producto.findUnique({ where: { codigo: data.codigo } });
    if (!producto) {
      throw Object.assign(new Error('Producto no encontrado'), { status: 404 });
    }
    if (producto.inven_actual < data.cantidad_salida) {
      throw Object.assign(
        new Error(`Stock insuficiente para "${producto.nombre_producto}". Disponible: ${producto.inven_actual} · Solicitado: ${data.cantidad_salida}`),
        { status: 400 }
      );
    }

    const salida = await tx.salida.create({ data });

    await tx.producto.update({
      where: { codigo: data.codigo },
      data: {
        salida_producto: { increment: data.cantidad_salida },
        inven_actual:    { decrement: data.cantidad_salida },
      },
    });

    return salida;
  });
};

export const listarSalidas = (filtros: FiltrosSalida = {}) => {
  const where: any = {};

  if (filtros.desde || filtros.hasta) {
    where.fecha = {};
    if (filtros.desde) where.fecha.gte = filtros.desde;
    if (filtros.hasta) where.fecha.lte = filtros.hasta;
  }
  if (filtros.codigo)        where.codigo = filtros.codigo;
  if (filtros.usuarioCodigo) where.usuarioCodigo = filtros.usuarioCodigo;

  return prisma.salida.findMany({
    where,
    orderBy: { fecha: 'desc' },
    include: {
      producto: { select: { nombre_producto: true } },
      usuario:  { select: { nombre: true } },
    },
  });
};

export const editarSalida = async (
  id: number,
  data: { cantidad_salida?: number; precio_unitario?: number; fecha?: Date }
) => {
  return prisma.$transaction(async (tx) => {
    const salida = await tx.salida.findUnique({ where: { id } });
    if (!salida) throw Object.assign(new Error('Salida no encontrada'), { status: 404 });

    const nuevaCantidad = data.cantidad_salida ?? salida.cantidad_salida;
    if (nuevaCantidad <= 0) {
      throw Object.assign(new Error('Cantidad debe ser mayor a 0'), { status: 400 });
    }

    const producto = await tx.producto.findUnique({ where: { codigo: salida.codigo } });
    if (!producto) throw Object.assign(new Error('Producto no encontrado'), { status: 404 });

    const diff = nuevaCantidad - salida.cantidad_salida;
    const nuevoStock = producto.inven_actual - diff;
    if (nuevoStock < 0) {
      throw Object.assign(
        new Error(`Stock insuficiente. Stock actual: ${producto.inven_actual}, ajuste requerido: ${diff}`),
        { status: 400 }
      );
    }

    const actualizada = await tx.salida.update({
      where: { id },
      data: {
        cantidad_salida: nuevaCantidad,
        precio_unitario: data.precio_unitario ?? salida.precio_unitario,
        fecha: data.fecha ?? salida.fecha,
      },
    });

    if (diff !== 0) {
      await tx.producto.update({
        where: { codigo: salida.codigo },
        data: {
          salida_producto: { increment: diff },
          inven_actual:    { decrement: diff },
        },
      });
    }

    return actualizada;
  });
};

export const eliminarSalida = async (id: number) => {
  return prisma.$transaction(async (tx) => {
    const salida = await tx.salida.findUnique({ where: { id } });
    if (!salida) throw Object.assign(new Error('Salida no encontrada'), { status: 404 });

    await tx.producto.update({
      where: { codigo: salida.codigo },
      data: {
        salida_producto: { decrement: salida.cantidad_salida },
        inven_actual:    { increment: salida.cantidad_salida },
      },
    });

    return tx.salida.delete({ where: { id } });
  });
};