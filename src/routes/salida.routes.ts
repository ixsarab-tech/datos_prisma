import { Router } from 'express';
import { authenticate } from '../middlewares/auth';
import { authorize } from '../middlewares/authorize';
import { audit } from '../middlewares/audit';
import { validate } from '../middlewares/validate';
import { salidaSchema, salidaUpdateSchema } from '../schemas/salida.schema';
import * as controller from '../controllers/salida.controller';

const router = Router();
router.use(authenticate);

router.get('/', controller.listar);

router.post(
  '/',
  authorize('ADMIN', 'VENDEDOR'),
  validate(salidaSchema),
  audit('CREATE_SALIDA', 'Salida'),
  controller.registrar
);

router.patch(
  '/:id',
  authorize('ADMIN'),
  validate(salidaUpdateSchema),
  audit('UPDATE_SALIDA', 'Salida'),
  controller.editar
);

router.delete(
  '/:id',
  authorize('ADMIN'),
  audit('DELETE_SALIDA', 'Salida'),
  controller.eliminar
);

export default router;