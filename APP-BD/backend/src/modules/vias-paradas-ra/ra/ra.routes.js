import { Router } from 'express';
import { requireAuth } from '../../../utils/auth.js';
import * as ctrl from './ra.controller.js';

const router = Router();

router.get('/anclajes', requireAuth, ctrl.list);
router.get('/proximidad', requireAuth, ctrl.proximidad);
router.post('/anclajes', requireAuth, ctrl.create);
router.put('/anclajes/:id_recurso_3d', requireAuth, ctrl.update);
router.delete('/anclajes/:id_recurso_3d', requireAuth, ctrl.remove);

export default router;