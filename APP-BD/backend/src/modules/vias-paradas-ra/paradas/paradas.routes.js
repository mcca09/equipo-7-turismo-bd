import { Router } from 'express';
import { requireAuth } from '../../../utils/auth.js';
import * as ctrl from './paradas.controller.js';

const router = Router();

router.get('/', requireAuth, ctrl.list);
router.get('/hitos-cercanos', requireAuth, ctrl.listHitosCercanos);
router.get('/:cod_terminal', requireAuth, ctrl.getByCodigo);
router.post('/', requireAuth, ctrl.create);
router.put('/:cod_terminal', requireAuth, ctrl.update);
router.delete('/:cod_terminal', requireAuth, ctrl.remove);
router.post('/:cod_terminal/hitos', requireAuth, ctrl.asociarHito);
router.delete('/:cod_terminal/hitos', requireAuth, ctrl.desasociarHito);

export default router;