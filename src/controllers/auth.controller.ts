import { Request, Response, NextFunction } from 'express';
import * as authService from '../services/auth.service';

export const loginController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { codigo_usuario, clave_usuario } = req.body;
    const result = await authService.login(codigo_usuario, clave_usuario);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
};

export const registerController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const usuario = await authService.register(req.body);
    res.status(201).json({ success: true, data: usuario });
  } catch (err) {
    next(err);
  }
};