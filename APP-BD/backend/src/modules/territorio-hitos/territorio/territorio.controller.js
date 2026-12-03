import { handlePgError } from '../../../utils/pgErrors.js';
import * as service from './territorio.service.js';

export async function getCobertura(req, res) {
  try {
    const result = await service.listarCobertura(req.query);
    res.json(result);
  } catch (err) {
    handlePgError(res, err);
  }
}

export async function getEstados(req, res) {
  try {
    const rows = await service.listarEstados();
    res.json({ ok: true, data: rows });
  } catch (err) {
    handlePgError(res, err);
  }
}

export async function getMunicipios(req, res) {
  try {
    const rows = await service.listarMunicipios({
      id_estado: req.query.id_estado,
      estado: req.query.estado,
    });
    res.json({ ok: true, data: rows });
  } catch (err) {
    handlePgError(res, err);
  }
}

export async function getParroquias(req, res) {
  try {
    const rows = await service.listarParroquias({
      id_municipio: req.query.id_municipio,
      id_estado: req.query.id_estado,
      estado: req.query.estado,
      municipio: req.query.municipio,
    });
    res.json({ ok: true, data: rows });
  } catch (err) {
    handlePgError(res, err);
  }
}

export async function postEstado(req, res) {
  try {
    const created = await service.crearEstado(req.body);
    res.status(201).json({ ok: true, data: created });
  } catch (err) {
    handlePgError(res, err);
  }
}

export async function postMunicipio(req, res) {
  try {
    const created = await service.crearMunicipio(req.body);
    res.status(201).json({ ok: true, data: created });
  } catch (err) {
    handlePgError(res, err);
  }
}

export async function postParroquia(req, res) {
  try {
    const created = await service.crearParroquia(req.body);
    res.status(201).json({ ok: true, data: created });
  } catch (err) {
    handlePgError(res, err);
  }
}

export async function putMunicipio(req, res) {
  try {
    const id_municipio = req.params.id_municipio ?? req.body?.id_municipio;
    const updated = await service.actualizarMunicipio({
      id_municipio,
      nuevo_nombre: req.body?.nuevo_nombre,
    });
    if (!updated) return res.status(404).json({ ok: false, error: 'Municipio no encontrado.' });
    res.json({ ok: true, data: updated });
  } catch (err) {
    handlePgError(res, err);
  }
}

export async function putParroquia(req, res) {
  try {
    const id_parroquia = req.params.id_parroquia ?? req.body?.id_parroquia;
    const updated = await service.actualizarParroquia({
      id_parroquia,
      nuevo_nombre: req.body?.nuevo_nombre,
    });
    if (!updated) return res.status(404).json({ ok: false, error: 'Parroquia no encontrada.' });
    res.json({ ok: true, data: updated });
  } catch (err) {
    handlePgError(res, err);
  }
}

export async function deleteParroquia(req, res) {
  try {
    const id_parroquia = req.params.id_parroquia ?? req.body?.id_parroquia;
    const deleted = await service.eliminarParroquia({ id_parroquia });
    if (!deleted) return res.status(404).json({ ok: false, error: 'Parroquia no encontrada.' });
    res.json({ ok: true, message: 'Parroquia eliminada correctamente.' });
  } catch (err) {
    handlePgError(res, err);
  }
}

export async function deleteMunicipio(req, res) {
  try {
    const id_municipio = req.params.id_municipio ?? req.body?.id_municipio;
    const deleted = await service.eliminarMunicipio({ id_municipio });
    if (!deleted) return res.status(404).json({ ok: false, error: 'Municipio no encontrado.' });
    res.json({ ok: true, message: 'Municipio eliminado correctamente.' });
  } catch (err) {
    handlePgError(res, err);
  }
}
