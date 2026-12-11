import { Request, Response, NextFunction } from 'express';
import { AuthRequest } from '../middlewares/auth';
import * as service from '../services/entrada.service';

export const listar = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { desde, hasta, codigo, usuarioCodigo } = req.query as Record<string, string | undefined>;
    const filtros = {
      desde: desde ? new Date(desde) : undefined,
      hasta: hasta ? new Date(hasta) : undefined,
      codigo: codigo || undefined,
      usuarioCodigo: usuarioCodigo || undefined,
    };
    res.json({ success: true, data: await service.listarEntradas(filtros) });
  } catch (err) { next(err); }
};

export const registrar = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const data = { ...req.body, usuarioCodigo: req.user!.codigo_usuario };
    res.status(201).json({ success: true, data: await service.registrarEntrada(data) });
  } catch (err) { next(err); }
};

export const editar = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);
    res.json({ success: true, data: await service.editarEntrada(id, req.body) });
  } catch (err) { next(err); }
};

export const eliminar = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);
    await service.eliminarEntrada(id);
    res.json({ success: true, message: 'Entrada eliminada' });
  } catch (err) { next(err); }
};