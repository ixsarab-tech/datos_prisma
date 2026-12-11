import { Response, NextFunction } from 'express';
import { AuthRequest } from './auth';

type Rol = 'ADMIN' | 'VENDEDOR' | 'AUDITOR';

export const authorize = (...rolesPermitidos: Rol[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    const rol = req.user?.rol as Rol | undefined;
    if (!rol || !rolesPermitidos.includes(rol)) {
      return res.status(403).json({
        error: 'No tienes permisos para esta acción',
        rolActual: rol || 'desconocido',
        rolesPermitidos,
      });
    }
    next();
  };
};