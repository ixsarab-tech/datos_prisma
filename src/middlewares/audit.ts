import { Response, NextFunction } from 'express';
import { AuthRequest } from './auth';
import { prisma } from '../config/db';

// ═════════════════════════════════════════════
// Fetchers por recurso — devuelven el estado actual
// ═════════════════════════════════════════════
const FETCHERS: Record<string, (id: string) => Promise<any>> = {
  Entrada: async (id) =>
    prisma.entrada.findUnique({ where: { id: Number(id) } }),

  Salida: async (id) =>
    prisma.salida.findUnique({ where: { id: Number(id) } }),

  Producto: async (codigo) =>
    prisma.producto.findUnique({ where: { codigo } }),

  Usuario: async (codigo) =>
    prisma.usuario.findUnique({
      where: { codigo_usuario: codigo },
      select: {
        codigo_usuario: true,
        nombre: true,
        rol: true,
        createdAt: true,
        updatedAt: true,
        // clave_usuario EXCLUIDA (nunca auditar contraseñas)
      },
    }),
};

// ═════════════════════════════════════════════
// Acciones que deben capturar oldValues
// ═════════════════════════════════════════════
const ACCIONES_CON_OLDVALUES = [
  'UPDATE_PRODUCTO', 'DELETE_PRODUCTO',
  'UPDATE_ENTRADA',  'DELETE_ENTRADA',
  'UPDATE_SALIDA',   'DELETE_SALIDA',
  'UPDATE_ROL',      'RESET_CLAVE',    'DELETE_USUARIO',
];

// ═════════════════════════════════════════════
// Sanitizar: Decimal → number, Date → ISO, excluir sensibles
// ═════════════════════════════════════════════
function sanitizeForAudit(obj: any): any {
  if (obj === null || obj === undefined) return null;
  try {
    const clone = JSON.parse(JSON.stringify(obj));
    if (clone && typeof clone === 'object') {
      delete clone.clave_usuario;
      delete clone.nuevaClave;
    }
    return clone;
  } catch {
    return null;
  }
}

// ═════════════════════════════════════════════
// Middleware de auditoría
// ═════════════════════════════════════════════
export const audit = (action: string, resource: string) => {
  return async (req: AuthRequest, res: Response, next: NextFunction) => {
    // Capturar oldValues ANTES de la operación (solo para UPDATE/DELETE)
    let oldValues: any = null;

    if (ACCIONES_CON_OLDVALUES.includes(action)) {
      const fetcher = FETCHERS[resource];
      const id = req.params.id || req.params.codigo;

      if (fetcher && id) {
        try {
          const record = await fetcher(id);
          if (record) {
            oldValues = sanitizeForAudit(record);
          }
        } catch (e) {
          console.warn(`[AUDIT] No se pudo capturar oldValues para ${resource}/${id}:`, e);
        }
      }
    }

    const originalJson = res.json.bind(res);
    const bodyToAudit = sanitizeForAudit(req.body);
    const paramsToAudit = { ...req.params };

    res.json = (body: any) => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        prisma.auditLog
          .create({
            data: {
              actorId: req.user?.codigo_usuario,
              action,
              resource,
              targetId:
                paramsToAudit.id ||
                body?.data?.codigo ||
                body?.codigo ||
                body?.id ||
                null,
              oldValues:  oldValues   || undefined,
              newValues:  bodyToAudit || undefined,
              ip: req.ip,
              userAgent: req.get('user-agent') || null,
            },
          })
          .catch((e: unknown) => console.error('[AUDIT] Error al guardar:', e));
      }
      return originalJson(body);
    };

    next();
  };
};