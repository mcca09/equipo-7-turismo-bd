import { Router } from 'express';
import { requireAuth, requireRoles } from '../../../utils/auth.js';
import * as ctrl from './credenciales.controller.js';

const router = Router();

router.get('/', requireAuth, ctrl.getCredenciales);
router.get('/catalogos', requireAuth, ctrl.getCatalogos);
router.get('/cursor/:idVisitante', requireAuth, ctrl.getCredencialesCursor);
router.get('/:cod', requireAuth, ctrl.getCredencialByCodigo);

router.post('/', requireAuth, requireRoles('Visitante', 'Institucion'), ctrl.postCredencial);
router.post('/vencer-expiradas', requireAuth, requireRoles('Institucion'), ctrl.postVencerExpiradas);
router.post('/:cod/canjear', requireAuth, requireRoles('Comercio', 'Guia'), ctrl.postCanjearCredencial);
router.patch('/:cod/cancelar', requireAuth, requireRoles('Visitante', 'Institucion'), ctrl.patchCancelarCredencial);

export default router;
