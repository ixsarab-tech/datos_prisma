import { Request, Response, NextFunction } from 'express';
import * as service from '../services/producto.service';

export const listar = async (
  _req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const data = await service.listarProductos();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

export const obtener = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const p = await service.obtenerProducto(String(req.params.codigo));
    if (!p) {
      return res.status(404).json({ error: 'Producto no encontrado' });
    }
    res.json({ success: true, data: p });
  } catch (err) {
    next(err);
  }
};

export const crear = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const data = await service.crearProducto(req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

export const actualizar = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const data = await service.actualizarProducto(
      String(req.params.codigo),
      req.body
    );
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

export const eliminar = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    await service.eliminarProducto(String(req.params.codigo));
    res.json({ success: true, message: 'Producto eliminado' });
  } catch (err) {
    next(err);
  }
};