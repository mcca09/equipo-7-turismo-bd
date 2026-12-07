import { handlePgError } from '../../../utils/pgErrors.js';
import * as itinerariosService from './itinerarios.service.js';

export async function list(req, res) {
  try {
    const result = await itinerariosService.listItinerarios(req.query);
    res.json(result);
  } catch (error) {
    handlePgError(res, error, 'Error listando los itinerarios.');
  }
}

export async function getByCodigo(req, res) {
  try {
    const data = await itinerariosService.getItinerarioByCodigo(req.params.cod_itinerario);
    res.json({ ok: true, data });
  } catch (error) {
    handlePgError(res, error, 'Error consultando el itinerario.');
  }
}

export async function create(req, res) {
  try {
    const data = await itinerariosService.createItinerario(req.body);
    res.status(201).json({ ok: true, data });
  } catch (error) {
    handlePgError(res, error, 'Error creando el itinerario.');
  }
}

export async function updateEstado(req, res) {
  try {
    const data = await itinerariosService.updateEstadoItinerario(
      req.params.cod_itinerario,
      req.body.estado_recorrido
    );
    res.json({ ok: true, data });
  } catch (error) {
    handlePgError(res, error, 'Error actualizando el estado del itinerario.');
  }
}

export async function agregarHito(req, res) {
  try {
    const data = await itinerariosService.agregarHitoAItinerario(
      req.params.cod_itinerario,
      req.body
    );
    res.status(201).json({ ok: true, data });
  } catch (error) {
    handlePgError(res, error, 'Error agregando hito al itinerario.');
  }
}

export async function quitarHito(req, res) {
  try {
    const data = await itinerariosService.quitarHitoDeItinerario(
      req.params.cod_itinerario,
      req.body
    );
    res.json({ ok: true, data });
  } catch (error) {
    handlePgError(res, error, 'Error quitando hito del itinerario.');
  }
}

export async function cancelarVencidos(_req, res) {
  try {
    const data = await itinerariosService.cancelarItinerariosVencidos();
    res.json({ ok: true, data });
  } catch (error) {
    handlePgError(res, error, 'Error cancelando itinerarios vencidos.');
  }
}

export async function remove(req, res) {
  try {
    const data = await itinerariosService.deleteItinerario(req.params.cod_itinerario);
    res.json({ ok: true, data });
  } catch (error) {
    handlePgError(res, error, 'Error eliminando el itinerario.');
  }
}