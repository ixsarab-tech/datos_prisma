import { Request, Response, NextFunction } from 'express';
import * as service from '../services/reporte.service';

// ═════════════════════════════════════════════
// Reportes JSON
// ═════════════════════════════════════════════
export const dashboard = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    res.json({ success: true, data: await service.getDashboardData() });
  } catch (err) { next(err); }
};

export const inventario = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    res.json({ success: true, data: await service.inventarioActual() });
  } catch (err) { next(err); }
};

export const movimientos = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { desde, hasta } = req.query as { desde?: string; hasta?: string };
    if (!desde || !hasta) {
      return res.status(400).json({ error: 'Parámetros "desde" y "hasta" son requeridos' });
    }
    const data = await service.movimientosPorFecha(new Date(desde), new Date(hasta));
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

export const bajoStock = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const umbral = req.query.umbral ? Number(req.query.umbral) : 20;
    res.json({ success: true, data: await service.productosBajoStock(umbral) });
  } catch (err) { next(err); }
};

// ═════════════════════════════════════════════
// Utilidades
// ═════════════════════════════════════════════
function hoy(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getSeparador(req: Request): string {
  const sep = String(req.query.sep || ',').trim();
  return sep === ';' || sep === ',' || sep === '\t' ? sep : ',';
}

function enviarCSV(res: Response, csv: string, filename: string) {
  const contenido = csv.replace(/^\uFEFF/, '');
  const bom = Buffer.from([0xEF, 0xBB, 0xBF]);
  const body = Buffer.concat([bom, Buffer.from(contenido, 'utf8')]);

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${filename}"; filename*=UTF-8''${encodeURIComponent(filename)}`
  );
  res.setHeader('Content-Length', body.length);
  res.setHeader('Cache-Control', 'no-store');
  res.end(body);
}

function enviarXLSX(res: Response, buffer: any, filename: string) {
  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${filename}"; filename*=UTF-8''${encodeURIComponent(filename)}`
  );
  res.setHeader('Content-Length', buffer.length);
  res.setHeader('Cache-Control', 'no-store');
  res.end(Buffer.from(buffer));
}

// ═════════════════════════════════════════════
// Exportación CSV
// ═════════════════════════════════════════════
export const exportInventario = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const sep = getSeparador(req);
    const csv = await service.inventarioCSV(sep);
    enviarCSV(res, csv, `inventario_${hoy()}.csv`);
  } catch (err) { next(err); }
};

export const exportMovimientos = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { desde, hasta } = req.query as { desde?: string; hasta?: string };
    if (!desde || !hasta) {
      return res.status(400).json({ error: 'Parámetros "desde" y "hasta" son requeridos' });
    }
    const sep = getSeparador(req);
    const csv = await service.movimientosCSV(new Date(desde), new Date(hasta), sep);
    enviarCSV(res, csv, `movimientos_${desde}_a_${hasta}.csv`);
  } catch (err) { next(err); }
};

export const exportBajoStock = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const umbral = req.query.umbral ? Number(req.query.umbral) : 20;
    const sep = getSeparador(req);
    const csv = await service.bajoStockCSV(umbral, sep);
    enviarCSV(res, csv, `bajo_stock_umbral_${umbral}_${hoy()}.csv`);
  } catch (err) { next(err); }
};

// ═════════════════════════════════════════════
// Exportación XLSX
// ═════════════════════════════════════════════
export const exportInventarioXLSX = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const buffer = await service.inventarioXLSX();
    enviarXLSX(res, buffer, `inventario_${hoy()}.xlsx`);
  } catch (err) { next(err); }
};

export const exportMovimientosXLSX = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { desde, hasta } = req.query as { desde?: string; hasta?: string };
    if (!desde || !hasta) {
      return res.status(400).json({ error: 'Parámetros "desde" y "hasta" son requeridos' });
    }
    const buffer = await service.movimientosXLSX(new Date(desde), new Date(hasta));
    enviarXLSX(res, buffer, `movimientos_${desde}_a_${hasta}.xlsx`);
  } catch (err) { next(err); }
};

export const exportBajoStockXLSX = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const umbral = req.query.umbral ? Number(req.query.umbral) : 20;
    const buffer = await service.bajoStockXLSX(umbral);
    enviarXLSX(res, buffer, `bajo_stock_umbral_${umbral}_${hoy()}.xlsx`);
  } catch (err) { next(err); }
};

// ═════════════════════════════════════════════
// Endpoint de diagnóstico de encoding
// ═════════════════════════════════════════════
export const testEncoding = async (_req: Request, res: Response) => {
  const csv = [
    'sep=;',
    'Sistema de inventario',
    'Prueba de caracteres especiales: áéíóú ÁÉÍÓÚ ñ Ñ ü Ü ¿ ¡',
    '',
    'Campo;Valor',
    'Tilde;Sí funciona',
    'Eñe;Año, niño, mañana',
    'Signos;¿Qué? ¡Hola!',
  ].join('\r\n');

  enviarCSV(res, csv, `test_encoding_${hoy()}.csv`);
};