import { handlePgError } from '../../../utils/pgErrors.js';
import * as paradasService from './paradas.service.js';

export async function list(req, res) {
  try {
    const result = await paradasService.listParadas(req.query);
    res.json(result);
  } catch (error) {
    handlePgError(res, error, 'Error listando las paradas de transporte.');
  }
}

export async function getByCodigo(req, res) {
  try {
    const data = await paradasService.getParadaByCodigo(req.params.cod_terminal);
    res.json({ ok: true, data });
  } catch (error) {
    handlePgError(res, error, 'Error consultando la parada.');
  }
}

export async function create(req, res) {
  try {
    const data = await paradasService.createViaYParada(req.body);
    res.status(201).json({ ok: true, data });
  } catch (error) {
    handlePgError(res, error, 'Error registrando la vía y parada.');
  }
}

export async function update(req, res) {
  try {
    const data = await paradasService.updateParada(req.params.cod_terminal, req.body);
    res.json({ ok: true, data });
  } catch (error) {
    handlePgError(res, error, 'Error actualizando la parada.');
  }
}

export async function remove(req, res) {
  try {
    const data = await paradasService.deleteParada(req.params.cod_terminal);
    res.json({ ok: true, data });
  } catch (error) {
    handlePgError(res, error, 'Error eliminando la parada.');
  }
}

export async function listHitosCercanos(req, res) {
  try {
    const data = await paradasService.listHitosCercanos(req.query);
    res.json({ ok: true, data });
  } catch (error) {
    handlePgError(res, error, 'Error listando hitos cercanos a paradas.');
  }
}

export async function asociarHito(req, res) {
  try {
    const data = await paradasService.asociarHitoAParada(req.params.cod_terminal, req.body);
    res.status(201).json({ ok: true, data });
  } catch (error) {
    handlePgError(res, error, 'Error asociando el hito a la parada.');
  }
}

export async function desasociarHito(req, res) {
  try {
    const data = await paradasService.desasociarHitoDeParada(req.params.cod_terminal, req.body);
    res.json({ ok: true, data });
  } catch (error) {
    handlePgError(res, error, 'Error desasociando el hito de la parada.');
  }
}