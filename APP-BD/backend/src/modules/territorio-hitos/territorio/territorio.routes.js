import { Router } from 'express';
import { requireAuth, requireRoles } from '../../../utils/auth.js';
import * as ctrl from './territorio.controller.js';

const router = Router();

router.get('/cobertura', requireAuth, ctrl.getCobertura);
router.get('/estados', ctrl.getEstados);
router.get('/municipios', ctrl.getMunicipios);
router.get('/parroquias', requireAuth, ctrl.getParroquias);

router.post('/estados', requireAuth, requireRoles('Institucion'), ctrl.postEstado);
router.post('/municipios', requireAuth, requireRoles('Institucion'), ctrl.postMunicipio);
router.post('/parroquias', requireAuth, requireRoles('Institucion'), ctrl.postParroquia);

router.put('/municipios/:id_municipio', requireAuth, requireRoles('Institucion'), ctrl.putMunicipio);
router.put('/municipios', requireAuth, requireRoles('Institucion'), ctrl.putMunicipio);
router.put('/parroquias/:id_parroquia', requireAuth, requireRoles('Institucion'), ctrl.putParroquia);
router.put('/parroquias', requireAuth, requireRoles('Institucion'), ctrl.putParroquia);

router.delete('/parroquias/:id_parroquia', requireAuth, requireRoles('Institucion'), ctrl.deleteParroquia);
router.delete('/parroquias', requireAuth, requireRoles('Institucion'), ctrl.deleteParroquia);
router.delete('/municipios/:id_municipio', requireAuth, requireRoles('Institucion'), ctrl.deleteMunicipio);
router.delete('/municipios', requireAuth, requireRoles('Institucion'), ctrl.deleteMunicipio);

export default router;
