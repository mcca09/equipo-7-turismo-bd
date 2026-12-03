import { Router } from 'express';
import { requireAuth, requireRoles } from '../../../utils/auth.js';
import * as ctrl from './usuarios.controller.js';

const router = Router();

router.post('/login', ctrl.postLogin);
router.get('/', requireAuth, ctrl.getUsuarios);
router.get('/:id', requireAuth, ctrl.getUsuarioById);

router.post('/visitantes', ctrl.postVisitante);
router.post('/guias', ctrl.postGuia);
router.post('/comercios', ctrl.postComercio);
router.post('/instituciones', requireAuth, requireRoles('Institucion'), ctrl.postInstitucion);

router.put('/:id', requireAuth, ctrl.putPerfil);

export default router;
