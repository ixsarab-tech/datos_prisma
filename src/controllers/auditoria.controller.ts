import { Request, Response, NextFunction } from 'express';
import * as service from '../services/auditoria.service';

export const listar = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const {
      action, resource, actorId,
      desde, hasta,
      page, limit,
    } = req.query as Record<string, string | undefined>;

    const filtros = {
      action:   action   || undefined,
      resource: resource || undefined,
      actorId:  actorId  || undefined,
      desde:    desde ? new Date(desde) : undefined,
      hasta:    hasta ? new Date(hasta) : undefined,
      page:     page  ? parseInt(page, 10)  : 1,
      limit:    limit ? parseInt(limit, 10) : 20,
    };

    const resultado = await service.listarAuditoria(filtros);
    res.json({ success: true, ...resultado });
  } catch (err) { next(err); }
};

export const opciones = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const [acciones, recursos] = await Promise.all([
      service.obtenerAccionesDisponibles(),
      service.obtenerRecursosDisponibles(),
    ]);
    res.json({ success: true, data: { acciones, recursos } });
  } catch (err) { next(err); }
};