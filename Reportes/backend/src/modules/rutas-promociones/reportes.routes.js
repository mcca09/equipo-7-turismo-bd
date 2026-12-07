import { Router } from 'express';
import * as ctrl from './reportes.controller.js';

const router = Router();

router.get('/rep-03', ctrl.getRep03);
router.get('/rep-03/export', ctrl.getRep03Export);
router.get('/rep-04', ctrl.getRep04);
router.get('/rep-04/export', ctrl.getRep04Export);

export default router;
