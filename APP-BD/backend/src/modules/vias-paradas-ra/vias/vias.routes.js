import { Router } from 'express';
import { requireAuth } from '../../../utils/auth.js';
import * as ctrl from './vias.controller.js';

const router = Router();

router.get('/', requireAuth, ctrl.list);
router.get('/:nombre_via', requireAuth, ctrl.getByNombre);
router.post('/', requireAuth, ctrl.create);
router.put('/:nombre_via', requireAuth, ctrl.update);
router.delete('/:nombre_via', requireAuth, ctrl.remove);

export default router;