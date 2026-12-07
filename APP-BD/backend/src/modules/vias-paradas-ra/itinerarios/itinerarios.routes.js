import { Router } from 'express';
import { requireAuth } from '../../../utils/auth.js';
import * as ctrl from './itinerarios.controller.js';

const router = Router();

router.get('/', requireAuth, ctrl.list);
router.post('/cancelar-vencidos', requireAuth, ctrl.cancelarVencidos);
router.get('/:cod_itinerario', requireAuth, ctrl.getByCodigo);
router.post('/', requireAuth, ctrl.create);
router.patch('/:cod_itinerario/estado', requireAuth, ctrl.updateEstado);
router.post('/:cod_itinerario/hitos', requireAuth, ctrl.agregarHito);
router.delete('/:cod_itinerario/hitos', requireAuth, ctrl.quitarHito);
router.delete('/:cod_itinerario', requireAuth, ctrl.remove);

export default router;