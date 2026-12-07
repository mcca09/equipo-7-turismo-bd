import { Router } from 'express';
import * as ctrl from './itinerarios.controller.js';

const router = Router();

router.get('/', ctrl.list);
router.post('/cancelar-vencidos', ctrl.cancelarVencidos);
router.get('/:cod_itinerario', ctrl.getByCodigo);
router.post('/', ctrl.create);
router.patch('/:cod_itinerario/estado', ctrl.updateEstado);
router.post('/:cod_itinerario/hitos', ctrl.agregarHito);
router.delete('/:cod_itinerario/hitos', ctrl.quitarHito);
router.delete('/:cod_itinerario', ctrl.remove);

export default router;