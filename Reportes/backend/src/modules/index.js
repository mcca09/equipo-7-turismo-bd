import { Router } from 'express';
import territorioHitosReportes from './territorio-hitos/index.js';

const apiRouter = Router();

// Módulo de Reportes de Mariana Alejandra Cabrera Cisneros (REP-01 y REP-02)
apiRouter.use('/territorio-hitos', territorioHitosReportes);

// Espacio reservado para los reportes de los demás integrantes al integrar en develop:
// apiRouter.use('/rutas-promociones', rutasPromocionesReportes); // REP-03 y REP-04 (Kevin Monasterio)

export default apiRouter;
