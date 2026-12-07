import { Router } from 'express';
import { requireAuth, requireRoles } from '../../../utils/auth.js';
import * as ctrl from './rutas.controller.js';

const router = Router();

router.get('/catalogos', requireAuth, ctrl.getCatalogos);
router.get('/recomendar', requireAuth, ctrl.getRecomendadas);
router.get('/', requireAuth, ctrl.getRutas);
router.get('/:id_ruta', requireAuth, ctrl.getRutaDetalle);
router.post('/', requireAuth, requireRoles('Visitante', 'Guia', 'Institucion'), ctrl.postRuta);
router.put('/:id_ruta', requireAuth, requireRoles('Visitante', 'Guia', 'Institucion'), ctrl.putRuta);
router.delete('/:id_ruta', requireAuth, requireRoles('Visitante', 'Guia', 'Institucion'), ctrl.deleteRuta);

export default router;
