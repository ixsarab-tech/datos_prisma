import { prisma } from '../config/db';

export const listarProductos = () =>
  prisma.producto.findMany({ orderBy: { nombre_producto: 'asc' } });

export const obtenerProducto = (codigo: string) =>
  prisma.producto.findUnique({ where: { codigo } });

export const crearProducto = (data: {
  codigo: string;
  nombre_producto: string;
  precio_unitario: number;
  fecha: Date;
}) =>
  prisma.producto.create({
    data: {
      codigo:          data.codigo,
      nombre_producto: data.nombre_producto,
      precio_unitario: data.precio_unitario,
      fecha:           data.fecha,
      cantidad_inicial: 0,   // ✅ siempre 0
      entrada_producto: 0,
      salida_producto:  0,
      inven_actual:     0,   // ✅ arranca sin stock
    },
  });

export const actualizarProducto = (
  codigo: string,
  data: { nombre_producto?: string; precio_unitario?: number }
) => prisma.producto.update({ where: { codigo }, data });


export const eliminarProducto = async (codigo: string) => {
  const producto = await prisma.producto.findUnique({ where: { codigo } });
  if (!producto) {
    throw Object.assign(new Error('Producto no encontrado'), { status: 404 });
  }

  // Regla de negocio: no permitir eliminar si hay movimientos registrados
  const [numEntradas, numSalidas] = await Promise.all([
    prisma.entrada.count({ where: { codigo } }),
    prisma.salida.count({ where: { codigo } }),
  ]);

  if (numEntradas > 0 || numSalidas > 0) {
    throw Object.assign(
      new Error(
        `No se puede eliminar: el producto tiene ${numEntradas} entrada(s) y ${numSalidas} salida(s) registradas`
      ),
      { status: 400 }
    );
  }

  return prisma.producto.delete({ where: { codigo } });
};