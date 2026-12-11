import { z } from 'zod';

export const productoSchema = z.object({
  body: z.object({
    codigo: z.string().length(10, 'El código debe tener exactamente 10 caracteres'),
    nombre_producto: z.string().min(1).max(80),
    precio_unitario: z.number().positive('El precio debe ser mayor a 0'),
    fecha: z.coerce.date(),
  }),
});


export const productoUpdateSchema = z.object({
  body: z.object({
    nombre_producto: z.string().max(80).optional(),
    precio_unitario: z.number().positive().optional(),
    fecha: z.coerce.date().optional(),
  }),
});