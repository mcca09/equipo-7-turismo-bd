import { Router } from 'express';
import rutasRoutes from './rutas/rutas.routes.js';
import promocionesRoutes from './promociones/promociones.routes.js';
import incidenciasRoutes from './incidencias/incidencias.routes.js';
import evaluacionesRoutes from './evaluaciones/evaluaciones.routes.js';

const router = Router();

router.use('/rutas', rutasRoutes);
router.use('/promociones', promocionesRoutes);
router.use('/incidencias', incidenciasRoutes);
router.use('/evaluaciones', evaluacionesRoutes);

export default router;
