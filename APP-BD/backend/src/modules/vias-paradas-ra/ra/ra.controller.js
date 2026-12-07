import { handlePgError } from '../../../utils/pgErrors.js';
import * as raService from './ra.service.js';

export async function list(req, res) {
  try {
    const result = await raService.listAnclajes(req.query);
    res.json(result);
  } catch (error) {
    handlePgError(res, error, 'Error listando anclajes geoespaciales.');
  }
}

export async function proximidad(req, res) {
  try {
    const data = await raService.obtenerAnclajesProximos(req.query);
    res.json({ ok: true, total: data.length, data });
  } catch (error) {
    handlePgError(res, error, 'Error ejecutando el motor de proximidad RA 3D.');
  }
}

export async function create(req, res) {
  try {
    const data = await raService.createAnclaje(req.body);
    res.status(201).json({ ok: true, data });
  } catch (error) {
    handlePgError(res, error, 'Error registrando el anclaje geoespacial.');
  }
}

export async function update(req, res) {
  try {
    const data = await raService.updateAnclaje(req.params.id_recurso_3d, req.body);
    res.json({ ok: true, data });
  } catch (error) {
    handlePgError(res, error, 'Error actualizando el anclaje geoespacial.');
  }
}

export async function remove(req, res) {
  try {
    const data = await raService.deleteAnclaje(req.params.id_recurso_3d);
    res.json({ ok: true, data });
  } catch (error) {
    handlePgError(res, error, 'Error eliminando el anclaje geoespacial.');
  }
}