import { Router } from 'express';
import * as ctrl from './paradas.controller.js';

const router = Router();

router.get('/', ctrl.list);
router.get('/hitos-cercanos', ctrl.listHitosCercanos);
router.get('/:cod_terminal', ctrl.getByCodigo);
router.post('/', ctrl.create);
router.put('/:cod_terminal', ctrl.update);
router.delete('/:cod_terminal', ctrl.remove);
router.post('/:cod_terminal/hitos', ctrl.asociarHito);
router.delete('/:cod_terminal/hitos', ctrl.desasociarHito);

export default router;