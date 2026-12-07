import { Router } from 'express';
import territorioRoutes from './territorio/territorio.routes.js';
import usuariosRoutes from './usuarios/usuarios.routes.js';
import hitosRoutes from './hitos/hitos.routes.js';
import credencialesRoutes from './credenciales/credenciales.routes.js';

const router = Router();

router.use('/territorio', territorioRoutes);
router.use('/usuarios', usuariosRoutes);
router.use('/hitos', hitosRoutes);
router.use('/credenciales', credencialesRoutes);

export default router;
