import { Router } from 'express';
import { loginController, registerController } from '../controllers/auth.controller';
import { validate } from '../middlewares/validate';
import { loginSchema, registerSchema } from '../schemas/auth.schema';
import { authenticate } from '../middlewares/auth';
import { authorize } from '../middlewares/authorize';
import { audit } from '../middlewares/audit';

const router = Router();

router.post('/login', validate(loginSchema), loginController);
router.post(
  '/register',
  authenticate,
  authorize('ADMIN'),
  validate(registerSchema),
  audit('CREATE_USUARIO', 'Usuario'),
  registerController
);

export default router;