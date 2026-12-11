import { Router } from 'express';
import { authenticate } from '../middlewares/auth';
import { authorize } from '../middlewares/authorize';
import { audit } from '../middlewares/audit';
import { validate } from '../middlewares/validate';
import { productoSchema, productoUpdateSchema } from '../schemas/producto.schema';
import * as controller from '../controllers/producto.controller';

const router = Router();
router.use(authenticate);

router.get('/', controller.listar);
router.get('/:codigo', controller.obtener);

router.post(
  '/',
  authorize('ADMIN'),
  validate(productoSchema),
  audit('CREATE_PRODUCTO', 'Producto'),
  controller.crear
);
router.patch(
  '/:codigo',
  authorize('ADMIN'),
  validate(productoUpdateSchema),
  audit('UPDATE_PRODUCTO', 'Producto'),
  controller.actualizar
);
router.delete(
  '/:codigo',
  authorize('ADMIN'),
  audit('DELETE_PRODUCTO', 'Producto'),
  controller.eliminar
);

export default router;