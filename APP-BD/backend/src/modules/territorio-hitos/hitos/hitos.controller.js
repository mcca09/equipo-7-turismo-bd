import { handlePgError } from '../../../utils/pgErrors.js';
import * as service from './hitos.service.js';

export async function getHitos(req, res) {
  try {
    const result = await service.listarHitos(req.query);
    res.json(result);
  } catch (err) {
    handlePgError(res, err);
  }
}

export async function getHitoDetalle(req, res) {
  try {
    const rawId = String(req.params.id_hito ?? req.query.id_hito ?? '').trim();
    if (!/^\d+$/.test(rawId)) {
      return res.status(400).json({ ok: false, error: 'Identificador de hito inválido.' });
    }
    const id = Number(rawId);
    if (!Number.isSafeInteger(id) || id < 1 || id > 2147483647) {
      return res.status(400).json({ ok: false, error: 'El identificador de hito está fuera de rango.' });
    }
    const hito = await service.obtenerHitoDetalle(id);
    if (!hito) return res.status(404).json({ ok: false, error: 'Hito turístico no encontrado.' });
    res.json({ ok: true, data: hito });
  } catch (err) {
    handlePgError(res, err);
  }
}

export async function postHito(req, res) {
  try {
    const created = await service.registrarHito(req.body);
    res.status(201).json({ ok: true, data: created });
  } catch (err) {
    handlePgError(res, err);
  }
}

export async function putHito(req, res) {
  try {
    const rawId = String(req.params.id_hito ?? req.body?.id_hito ?? '').trim();
    if (!/^\d+$/.test(rawId)) {
      return res.status(400).json({ ok: false, error: 'Identificador de hito inválido.' });
    }
    const id = Number(rawId);
    if (!Number.isSafeInteger(id) || id < 1 || id > 2147483647) {
      return res.status(400).json({ ok: false, error: 'El identificador de hito está fuera de rango.' });
    }
    const updated = await service.actualizarHito(id, req.body);
    if (!updated) return res.status(404).json({ ok: false, error: 'Hito turístico no encontrado.' });
    res.json({ ok: true, data: updated });
  } catch (err) {
    handlePgError(res, err);
  }
}

export async function deleteHito(req, res) {
  try {
    const rawId = String(req.params.id_hito ?? req.body?.id_hito ?? '').trim();
    if (!/^\d+$/.test(rawId)) {
      return res.status(400).json({ ok: false, error: 'Identificador de hito inválido.' });
    }
    const id = Number(rawId);
    if (!Number.isSafeInteger(id) || id < 1 || id > 2147483647) {
      return res.status(400).json({ ok: false, error: 'El identificador de hito está fuera de rango.' });
    }
    const mode = req.query.mode || req.body?.mode || 'logico';
    const result = await service.eliminarHito(id, mode);
    if (!result) return res.status(404).json({ ok: false, error: 'Hito turístico no encontrado.' });
    res.json({ ok: true, data: result });
  } catch (err) {
    handlePgError(res, err);
  }
}
