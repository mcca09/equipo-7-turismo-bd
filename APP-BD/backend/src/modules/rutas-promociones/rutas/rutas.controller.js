import { handlePgError } from '../../../utils/pgErrors.js';
import { requirePositiveInt } from '../validators.js';
import * as service from './rutas.service.js';

export async function getCatalogos(_req, res) {
  try {
    const data = await service.obtenerCatalogosModulo();
    res.json({ ok: true, data });
  } catch (err) {
    handlePgError(res, err);
  }
}

export async function getRutas(req, res) {
  try {
    const result = await service.listarRutas(req.query);
    res.json(result);
  } catch (err) {
    handlePgError(res, err);
  }
}

export async function getRecomendadas(req, res) {
  try {
    const rows = await service.recomendarRutas(req.query);
    res.json({ ok: true, data: rows });
  } catch (err) {
    handlePgError(res, err);
  }
}

export async function getRutaDetalle(req, res) {
  try {
    const idRuta = requirePositiveInt(req.params.id_ruta, 'Identificador de ruta');
    const ruta = await service.obtenerRutaDetalle(idRuta);
    if (!ruta) return res.status(404).json({ ok: false, error: 'Ruta turística no encontrada.' });
    res.json({ ok: true, data: ruta });
  } catch (err) {
    handlePgError(res, err);
  }
}

export async function postRuta(req, res) {
  try {
    const created = await service.crearRuta(req.body, req.user);
    res.status(201).json({ ok: true, data: created });
  } catch (err) {
    handlePgError(res, err);
  }
}

export async function putRuta(req, res) {
  try {
    const idRuta = requirePositiveInt(req.params.id_ruta, 'Identificador de ruta');
    const updated = await service.actualizarRuta(idRuta, req.body, req.user);
    if (!updated) return res.status(404).json({ ok: false, error: 'Ruta turística no encontrada.' });
    res.json({ ok: true, data: updated });
  } catch (err) {
    handlePgError(res, err);
  }
}

export async function deleteRuta(req, res) {
  try {
    const idRuta = requirePositiveInt(req.params.id_ruta, 'Identificador de ruta');
    const result = await service.eliminarRuta(idRuta, req.user);
    if (!result) return res.status(404).json({ ok: false, error: 'Ruta turística no encontrada.' });
    res.json({ ok: true, data: result });
  } catch (err) {
    handlePgError(res, err);
  }
}
