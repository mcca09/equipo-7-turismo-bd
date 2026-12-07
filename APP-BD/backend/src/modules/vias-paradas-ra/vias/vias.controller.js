import { handlePgError } from '../../../utils/pgErrors.js';
import * as viasService from './vias.service.js';

export async function list(req, res) {
  try {
    const result = await viasService.listVias(req.query);
    res.json(result);
  } catch (error) {
    handlePgError(res, error, 'Error listando las vías.');
  }
}

export async function getByNombre(req, res) {
  try {
    const data = await viasService.getViaByNombre(req.params.nombre_via);
    res.json({ ok: true, data });
  } catch (error) {
    handlePgError(res, error, 'Error consultando la vía.');
  }
}

export async function create(req, res) {
  try {
    const data = await viasService.createVia(req.body);
    res.status(201).json({ ok: true, data });
  } catch (error) {
    handlePgError(res, error, 'Error registrando la vía.');
  }
}

export async function update(req, res) {
  try {
    const data = await viasService.updateVia(req.params.nombre_via, req.body);
    res.json({ ok: true, data });
  } catch (error) {
    handlePgError(res, error, 'Error actualizando la vía.');
  }
}

export async function remove(req, res) {
  try {
    const data = await viasService.deleteVia(req.params.nombre_via);
    res.json({ ok: true, data });
  } catch (error) {
    handlePgError(res, error, 'Error eliminando la vía.');
  }
}