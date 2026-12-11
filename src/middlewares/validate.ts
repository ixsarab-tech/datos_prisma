import { Request, Response, NextFunction } from 'express';
import { ZodError, ZodTypeAny } from 'zod';

export const validate =
  (schema: ZodTypeAny) =>
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = await schema.parseAsync({
        body: req.body,
        query: req.query,
        params: req.params,
      });

      // ✨ Aquí está el fix: asignamos los valores parseados (transformados)
      if (parsed && typeof parsed === 'object') {
        if ('body' in parsed) req.body = (parsed as any).body;
        if ('query' in parsed) req.query = (parsed as any).query;
        if ('params' in parsed) req.params = (parsed as any).params;
      }

      next();
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({
          error: 'Error de validación',
          details: error.issues.map((e) => ({
            campo: e.path.join('.'),
            mensaje: e.message,
          })),
        });
      }
      next(error);
    }
  };