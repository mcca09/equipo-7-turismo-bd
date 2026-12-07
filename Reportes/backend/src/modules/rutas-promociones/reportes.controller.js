import { handlePgError } from '../../utils/pgErrors.js';
import * as service from './reportes.service.js';

export async function getRep03(req, res) {
  try {
    const result = await service.consultarReportePromociones(req.query, { exportAll: false });
    res.json(result);
  } catch (err) {
    handlePgError(res, err);
  }
}

export async function getRep03Export(req, res) {
  try {
    const result = await service.consultarReportePromociones(req.query, { exportAll: true });
    res.json(result);
  } catch (err) {
    handlePgError(res, err);
  }
}

export async function getRep04(req, res) {
  try {
    const result = await service.consultarReporteRutasIncidencias(req.query, { exportAll: false });
    res.json(result);
  } catch (err) {
    handlePgError(res, err);
  }
}

export async function getRep04Export(req, res) {
  try {
    const result = await service.consultarReporteRutasIncidencias(req.query, { exportAll: true });
    res.json(result);
  } catch (err) {
    handlePgError(res, err);
  }
}
