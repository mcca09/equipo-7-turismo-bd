import { Router } from 'express';
import territorioHitosReportes from './territorio-hitos/index.js';

const apiRouter = Router();

// Módulo de Reportes de Mariana Alejandra Cabrera Cisneros (REP-01 y REP-02)
apiRouter.use('/territorio-hitos', territorioHitosReportes);

import rutasPromocionesReportes from './rutas-promociones/index.js';
apiRouter.use('/rutas-promociones', rutasPromocionesReportes);

export default apiRouter;
