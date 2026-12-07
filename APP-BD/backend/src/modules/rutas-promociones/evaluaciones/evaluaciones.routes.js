import { Router } from 'express';
import { requireAuth, requireRoles } from '../../../utils/auth.js';
import * as ctrl from './evaluaciones.controller.js';

const router = Router();

router.get('/', requireAuth, ctrl.getEvaluaciones);
router.post('/', requireAuth, requireRoles('Visitante'), ctrl.postEvaluacion);

export default router;
