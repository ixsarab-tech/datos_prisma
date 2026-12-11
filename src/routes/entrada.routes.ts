import { Router } from 'express';
import { authenticate } from '../middlewares/auth';
import { authorize } from '../middlewares/authorize';
import { audit } from '../middlewares/audit';
import { validate } from '../middlewares/validate';
import { entradaSchema, entradaUpdateSchema } from '../schemas/entrada.schema';
import * as controller from '../controllers/entrada.controller';

const router = Router();
router.use(authenticate);

router.get('/', controller.listar);

router.post(
  '/',
  authorize('ADMIN', 'VENDEDOR'),
  validate(entradaSchema),
  audit('CREATE_ENTRADA', 'Entrada'),
  controller.registrar
);

router.patch(
  '/:id',
  authorize('ADMIN'),
  validate(entradaUpdateSchema),
  audit('UPDATE_ENTRADA', 'Entrada'),
  controller.editar
);

router.delete(
  '/:id',
  authorize('ADMIN'),
  audit('DELETE_ENTRADA', 'Entrada'),
  controller.eliminar
);

export default router;