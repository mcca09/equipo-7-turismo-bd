import { Router } from 'express';
import territorioHitosModule from './territorio-hitos/index.js';

const apiRouter = Router();

// Módulo de Mariana Alejandra Cabrera Cisneros (Territorio, Usuarios, Hitos y Credenciales)
apiRouter.use('/territorio-hitos', territorioHitosModule);

// ============================================================================
// ESPACIOS RESERVADOS PARA LOS DEMÁS INTEGRANTES DEL EQUIPO 7
// (Ver CONTEXTO_COMPANEROS_EQUIPO_7.txt para conectar sin conflictos de merge)
// ============================================================================
// import viasParadasRaModule from './vias-paradas-ra/index.js';
// apiRouter.use('/vias-paradas-ra', viasParadasRaModule);
//
// import rutasPromocionesModule from './rutas-promociones/index.js';
// apiRouter.use('/rutas-promociones', rutasPromocionesModule);

export default apiRouter;
