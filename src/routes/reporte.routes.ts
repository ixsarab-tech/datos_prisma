import { Router } from 'express';
import { authenticate } from '../middlewares/auth';
import * as controller from '../controllers/reporte.controller';

const router = Router();
router.use(authenticate);

// Reportes JSON
router.get('/dashboard',    controller.dashboard);
router.get('/inventario',   controller.inventario);
router.get('/movimientos',  controller.movimientos);
router.get('/bajo-stock',   controller.bajoStock);

// Exportación CSV
router.get('/inventario.csv',  controller.exportInventario);
router.get('/movimientos.csv', controller.exportMovimientos);
router.get('/bajo-stock.csv',  controller.exportBajoStock);

// Exportación XLSX (Excel nativo)
router.get('/inventario.xlsx',  controller.exportInventarioXLSX);
router.get('/movimientos.xlsx', controller.exportMovimientosXLSX);
router.get('/bajo-stock.xlsx',  controller.exportBajoStockXLSX);

// Diagnóstico
router.get('/test-encoding', controller.testEncoding);

export default router;