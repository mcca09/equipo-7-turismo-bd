import { Router } from 'express';
import * as controller from './reportes.controller.js';

const router = Router();

router.get('/catalogos', controller.getCatalogos);
router.get('/rep-01', controller.getReporteUsuarios);
router.get('/rep-01/export', controller.exportReporteUsuarios);
router.get('/rep-02', controller.getReporteHitos);
router.get('/rep-02/export', controller.exportReporteHitos);
router.get('/rep-02/hito', controller.getDetalleHito);
router.get('/rep-02/hito/:id_hito', controller.getDetalleHito);

export default router;
