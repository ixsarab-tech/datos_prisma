import { Router } from 'express';
import { authenticate } from '../middlewares/auth';
import { authorize } from '../middlewares/authorize';
import { audit } from '../middlewares/audit';
import * as controller from '../controllers/usuario.controller';

const router = Router();
router.use(authenticate);

// Endpoint accesible a TODOS los roles (para filtros de entradas/salidas)
router.get('/lista', controller.listarLista);

// El resto solo ADMIN
router.use(authorize('ADMIN'));

router.get('/', controller.listar);
router.patch('/:codigo/rol', audit('UPDATE_ROL', 'Usuario'), controller.cambiarRol);
router.patch('/:codigo/clave', audit('RESET_CLAVE', 'Usuario'), controller.resetearClave);
router.delete('/:codigo', audit('DELETE_USUARIO', 'Usuario'), controller.eliminar);

export default router;