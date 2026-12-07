import { Router } from 'express';
import { requireAuth, requireRoles } from '../../../utils/auth.js';
import * as ctrl from './promociones.controller.js';

const router = Router();

router.get('/pasaporte', requireAuth, requireRoles('Visitante'), ctrl.getPasaporte);
router.get('/', requireAuth, ctrl.getPromociones);
router.get('/:id_experiencia', requireAuth, ctrl.getPromocionDetalle);
router.post('/', requireAuth, requireRoles('Comercio', 'Guia'), ctrl.postPromocion);
router.put('/:id_experiencia', requireAuth, requireRoles('Comercio', 'Guia', 'Institucion'), ctrl.putPromocion);
router.post('/:id_experiencia/canjear', requireAuth, requireRoles('Visitante'), ctrl.postCanjear);
router.post('/vencer', requireAuth, requireRoles('Institucion', 'Comercio', 'Guia'), ctrl.postVencerExpiradas);
router.delete('/:id_experiencia', requireAuth, requireRoles('Comercio', 'Guia', 'Institucion'), ctrl.deletePromocion);

export default router;
