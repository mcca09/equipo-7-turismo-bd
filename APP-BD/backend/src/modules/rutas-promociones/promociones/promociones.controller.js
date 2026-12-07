import { handlePgError } from '../../../utils/pgErrors.js';
import { requirePositiveInt } from '../validators.js';
import * as service from './promociones.service.js';

export async function getPromociones(req, res) {
  try {
    const result = await service.listarPromociones(req.query);
    res.json(result);
  } catch (err) {
    handlePgError(res, err);
  }
}

export async function getPasaporte(req, res) {
  try {
    const data = await service.obtenerPasaporteVisitante(req.user.id_usuario);
    res.json({ ok: true, data });
  } catch (err) {
    handlePgError(res, err);
  }
}

export async function getPromocionDetalle(req, res) {
  try {
    const id = requirePositiveInt(req.params.id_experiencia, 'Identificador de experiencia');
    const data = await service.obtenerPromocionDetalle(id);
    if (!data) return res.status(404).json({ ok: false, error: 'Experiencia promocional no encontrada.' });
    res.json({ ok: true, data });
  } catch (err) {
    handlePgError(res, err);
  }
}

export async function postPromocion(req, res) {
  try {
    const created = await service.crearPromocion(req.body, req.user);
    res.status(201).json({ ok: true, data: created });
  } catch (err) {
    handlePgError(res, err);
  }
}

export async function putPromocion(req, res) {
  try {
    const id = requirePositiveInt(req.params.id_experiencia, 'Identificador de experiencia');
    const updated = await service.actualizarPromocion(id, req.body, req.user);
    if (!updated) return res.status(404).json({ ok: false, error: 'Experiencia promocional no encontrada.' });
    res.json({ ok: true, data: updated });
  } catch (err) {
    handlePgError(res, err);
  }
}

export async function postCanjear(req, res) {
  try {
    const id = requirePositiveInt(req.params.id_experiencia, 'Identificador de experiencia');
    const updated = await service.canjearPromocion(id, req.body);
    res.json({ ok: true, data: updated });
  } catch (err) {
    handlePgError(res, err);
  }
}

export async function postVencerExpiradas(_req, res) {
  try {
    const data = await service.vencerPromocionesExpiradas();
    res.json({ ok: true, data });
  } catch (err) {
    handlePgError(res, err);
  }
}

export async function deletePromocion(req, res) {
  try {
    const id = requirePositiveInt(req.params.id_experiencia, 'Identificador de experiencia');
    const updated = await service.cancelarPromocion(id, req.user);
    if (!updated) return res.status(404).json({ ok: false, error: 'Experiencia promocional no encontrada.' });
    res.json({ ok: true, data: updated });
  } catch (err) {
    handlePgError(res, err);
  }
}
