import { handlePgError } from '../../../utils/pgErrors.js';
import * as service from './evaluaciones.service.js';

export async function getEvaluaciones(req, res) {
  try {
    const result = await service.listarEvaluaciones(req.query);
    res.json(result);
  } catch (err) {
    handlePgError(res, err);
  }
}

export async function postEvaluacion(req, res) {
  try {
    const created = await service.emitirEvaluacion(req.body, req.user);
    res.status(201).json({ ok: true, data: created });
  } catch (err) {
    handlePgError(res, err);
  }
}
