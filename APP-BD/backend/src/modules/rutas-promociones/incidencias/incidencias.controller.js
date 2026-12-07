import { handlePgError } from '../../../utils/pgErrors.js';
import * as service from './incidencias.service.js';

export async function getIncidencias(req, res) {
  try {
    const result = await service.listarIncidencias(req.query);
    res.json(result);
  } catch (err) {
    handlePgError(res, err);
  }
}

export async function getIncidenciaDetalle(req, res) {
  try {
    const item = await service.obtenerIncidenciaDetalle(String(req.params.nro_reporte || '').trim());
    if (!item) return res.status(404).json({ ok: false, error: 'Incidencia no encontrada.' });
    res.json({ ok: true, data: item });
  } catch (err) {
    handlePgError(res, err);
  }
}

export async function postIncidencia(req, res) {
  try {
    const created = await service.reportarIncidencia(req.body, req.user);
    res.status(201).json({ ok: true, data: created });
  } catch (err) {
    handlePgError(res, err);
  }
}

export async function putValidarIncidencia(req, res) {
  try {
    const updated = await service.validarIncidencia(
      String(req.params.nro_reporte || '').trim(),
      req.body,
      req.user
    );
    if (!updated) return res.status(404).json({ ok: false, error: 'Incidencia no encontrada.' });
    res.json({ ok: true, data: updated });
  } catch (err) {
    handlePgError(res, err);
  }
}

export async function postSos(req, res) {
  try {
    const data = await service.activarProtocoloSos(req.body, req.user);
    res.status(201).json({ ok: true, data });
  } catch (err) {
    handlePgError(res, err);
  }
}
