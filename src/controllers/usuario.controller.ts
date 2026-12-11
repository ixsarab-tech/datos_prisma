import { Request, Response, NextFunction } from 'express';
import * as service from '../services/usuario.service';

export const listar = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    res.json({ success: true, data: await service.listarUsuarios() });
  } catch (err) { next(err); }
};

export const cambiarRol = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { rol } = req.body;
    const data = await service.cambiarRol(String(req.params.codigo), rol);
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

export const resetearClave = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { nuevaClave } = req.body;
    const data = await service.resetearClave(String(req.params.codigo), nuevaClave);
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

export const eliminar = async (req: Request, res: Response, next: NextFunction) => {
  try {
    await service.eliminarUsuario(String(req.params.codigo));
    res.json({ success: true, message: 'Usuario eliminado' });
  } catch (err) { next(err); }
};

export const listarLista = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    res.json({ success: true, data: await service.listarLista() });
  } catch (err) { next(err); }
};