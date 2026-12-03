import { Router } from 'express';
import { requireAuth, requireRoles } from '../../../utils/auth.js';
import * as ctrl from './hitos.controller.js';

const router = Router();

router.get('/', requireAuth, ctrl.getHitos);
router.get('/:id_hito', requireAuth, ctrl.getHitoDetalle);
router.post('/', requireAuth, requireRoles('Institucion'), ctrl.postHito);
router.put('/:id_hito', requireAuth, requireRoles('Institucion'), ctrl.putHito);
router.put('/', requireAuth, requireRoles('Institucion'), ctrl.putHito);
router.delete('/:id_hito', requireAuth, requireRoles('Institucion'), ctrl.deleteHito);
router.delete('/', requireAuth, requireRoles('Institucion'), ctrl.deleteHito);

export default router;
