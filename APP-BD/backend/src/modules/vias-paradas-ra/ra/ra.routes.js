import { Router } from 'express';
import * as ctrl from './ra.controller.js';

const router = Router();

router.get('/anclajes', ctrl.list);
router.get('/proximidad', ctrl.proximidad);
router.post('/anclajes', ctrl.create);
router.put('/anclajes/:id_recurso_3d', ctrl.update);
router.delete('/anclajes/:id_recurso_3d', ctrl.remove);

export default router;