import { z } from 'zod';

export const entradaSchema = z.object({
  body: z.object({
    codigo: z.string().length(10, 'Código de 10 caracteres'),
    nombre_producto: z.string().max(80),
    cantidad_entrada: z.number().int().positive(),
    precio_unitario: z.number().positive(),
    fecha: z.coerce.date(),
  }),
});

export const entradaUpdateSchema = z.object({
  body: z.object({
    cantidad_entrada: z.number().int().positive().optional(),
    precio_unitario:  z.number().positive().optional(),
    fecha:            z.coerce.date().optional(),
  }),
});