import { z } from 'zod';

export const loginSchema = z.object({
  body: z.object({
    codigo_usuario: z.string().length(10, 'Debe tener 10 caracteres'),
    clave_usuario: z.string().min(6, 'Mínimo 6 caracteres'),
  }),
});

export const registerSchema = z.object({
  body: z.object({
    codigo_usuario: z.string().length(10),
    nombre: z.string().min(1).max(80),
    clave_usuario: z.string().min(6).max(120),
    rol: z.enum(['ADMIN', 'VENDEDOR', 'AUDITOR']).optional(),
  }),
});

export const refreshSchema = z.object({
  body: z.object({
    refreshToken: z.string().min(1, 'Refresh token requerido'),
  }),
});

export const logoutSchema = z.object({
  body: z.object({
    refreshToken: z.string().optional(),
  }),
});