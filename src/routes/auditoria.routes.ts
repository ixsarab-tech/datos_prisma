import { Router } from 'express';
import { authenticate } from '../middlewares/auth';
import { authorize } from '../middlewares/authorize';
import * as controller from '../controllers/auditoria.controller';

const router = Router();
router.use(authenticate);
router.use(authorize('ADMIN'));

router.get('/',        controller.listar);
router.get('/opciones', controller.opciones);

export default router;