import { Router } from 'express';
import viasRoutes from './vias/vias.routes.js';
import paradasRoutes from './paradas/paradas.routes.js';
import raRoutes from './ra/ra.routes.js';
import itinerariosRoutes from './itinerarios/itinerarios.routes.js';

const router = Router();

router.use('/vias', viasRoutes);
router.use('/paradas', paradasRoutes);
router.use('/ra', raRoutes);
router.use('/itinerarios', itinerariosRoutes);

export default router;