import 'dotenv/config';
import path from 'path'; 
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import pinoHttp from 'pino-http';
import { logger } from './utils/logger';
import { errorHandler } from './middlewares/error';

import authRoutes from './routes/auth.routes';
import productoRoutes from './routes/producto.routes';
import entradaRoutes from './routes/entrada.routes';
import salidaRoutes from './routes/salida.routes';
import reporteRoutes from './routes/reporte.routes';

import usuarioRoutes from './routes/usuario.routes';
import auditoriaRoutes from './routes/auditoria.routes';
const app = express();

app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
app.use(express.json({ limit: '10kb' }));
// ✨ NUEVO: sirve archivos estáticos desde public/
app.use(express.static(path.join(__dirname, '..', 'public')));

app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    message: 'Demasiadas peticiones, intente más tarde',
  })
);

app.use(pinoHttp({ logger }));

app.get('/health', (_req, res) => res.json({ status: 'ok', ts: new Date() }));

app.use('/api/auth', authRoutes);
app.use('/api/productos', productoRoutes);
app.use('/api/entradas', entradaRoutes);
app.use('/api/salidas', salidaRoutes);
app.use('/api/reportes', reporteRoutes);
app.use('/api/usuarios', usuarioRoutes);
app.use('/api/auditoria', auditoriaRoutes);


app.use((_req, res) => res.status(404).json({ error: 'Ruta no encontrada' }));
app.use(errorHandler);

export default app;