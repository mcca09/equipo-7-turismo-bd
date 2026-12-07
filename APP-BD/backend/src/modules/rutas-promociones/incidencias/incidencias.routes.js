import { Router } from 'express';
import { requireAuth, requireRoles } from '../../../utils/auth.js';
import * as ctrl from './incidencias.controller.js';

const router = Router();

router.get('/', requireAuth, ctrl.getIncidencias);
router.post('/sos', requireAuth, requireRoles('Visitante'), ctrl.postSos);
router.get('/:nro_reporte', requireAuth, ctrl.getIncidenciaDetalle);
router.post('/', requireAuth, ctrl.postIncidencia);
router.put('/:nro_reporte/validar', requireAuth, requireRoles('Institucion'), ctrl.putValidarIncidencia);

export default router;
