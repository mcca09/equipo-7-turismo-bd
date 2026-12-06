import { Router } from 'express';
import * as ctrl from './vias.controller.js';

const router = Router();

router.get('/', ctrl.list);
router.get('/:nombre_via', ctrl.getByNombre);
router.post('/', ctrl.create);
router.put('/:nombre_via', ctrl.update);
router.delete('/:nombre_via', ctrl.remove);

export default router;