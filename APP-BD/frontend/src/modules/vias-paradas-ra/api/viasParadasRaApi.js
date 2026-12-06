import { apiRequest } from '../../../shared/api/httpClient.js';

const BASE = '/api/vias-paradas-ra';

function toQuery(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v).trim() !== '') {
      qs.set(k, String(v));
    }
  });
  const str = qs.toString();
  return str ? `?${str}` : '';
}

// --- VÍAS ---
export const listVias = (params) => apiRequest(`${BASE}/vias${toQuery(params)}`);
export const getVia = (nombreVia) => apiRequest(`${BASE}/vias/${encodeURIComponent(nombreVia)}`);
export const createVia = (body) =>
  apiRequest(`${BASE}/vias`, { method: 'POST', body: JSON.stringify(body) });
export const updateVia = (nombreVia, body) =>
  apiRequest(`${BASE}/vias/${encodeURIComponent(nombreVia)}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
export const deleteVia = (nombreVia) =>
  apiRequest(`${BASE}/vias/${encodeURIComponent(nombreVia)}`, { method: 'DELETE' });

// --- PARADAS Y HITOS CERCANOS ---
export const listParadas = (params) => apiRequest(`${BASE}/paradas${toQuery(params)}`);
export const getParada = (codTerminal) =>
  apiRequest(`${BASE}/paradas/${encodeURIComponent(codTerminal)}`);
export const createParada = (body) =>
  apiRequest(`${BASE}/paradas`, { method: 'POST', body: JSON.stringify(body) });
export const updateParada = (codTerminal, body) =>
  apiRequest(`${BASE}/paradas/${encodeURIComponent(codTerminal)}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
export const deleteParada = (codTerminal) =>
  apiRequest(`${BASE}/paradas/${encodeURIComponent(codTerminal)}`, { method: 'DELETE' });
export const listHitosCercanos = (params) =>
  apiRequest(`${BASE}/paradas/hitos-cercanos${toQuery(params)}`);
export const asociarHitoParada = (codTerminal, body) =>
  apiRequest(`${BASE}/paradas/${encodeURIComponent(codTerminal)}/hitos`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
export const desasociarHitoParada = (codTerminal, body) =>
  apiRequest(`${BASE}/paradas/${encodeURIComponent(codTerminal)}/hitos`, {
    method: 'DELETE',
    body: JSON.stringify(body),
  });

// --- REALIDAD AUMENTADA 3D (REQ-VA-01) ---
export const listAnclajes = (params) => apiRequest(`${BASE}/ra/anclajes${toQuery(params)}`);
export const consultarProximidadRa = (params) =>
  apiRequest(`${BASE}/ra/proximidad${toQuery(params)}`);
export const createAnclaje = (body) =>
  apiRequest(`${BASE}/ra/anclajes`, { method: 'POST', body: JSON.stringify(body) });
export const updateAnclaje = (idRecurso3d, body) =>
  apiRequest(`${BASE}/ra/anclajes/${encodeURIComponent(idRecurso3d)}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
export const deleteAnclaje = (idRecurso3d) =>
  apiRequest(`${BASE}/ra/anclajes/${encodeURIComponent(idRecurso3d)}`, { method: 'DELETE' });

// --- ITINERARIOS ---
export const listItinerarios = (params) => apiRequest(`${BASE}/itinerarios${toQuery(params)}`);
export const getItinerario = (codItinerario) =>
  apiRequest(`${BASE}/itinerarios/${encodeURIComponent(codItinerario)}`);
export const createItinerario = (body) =>
  apiRequest(`${BASE}/itinerarios`, { method: 'POST', body: JSON.stringify(body) });
export const updateEstadoItinerario = (codItinerario, estado_recorrido) =>
  apiRequest(`${BASE}/itinerarios/${encodeURIComponent(codItinerario)}/estado`, {
    method: 'PATCH',
    body: JSON.stringify({ estado_recorrido }),
  });
export const agregarHitoItinerario = (codItinerario, body) =>
  apiRequest(`${BASE}/itinerarios/${encodeURIComponent(codItinerario)}/hitos`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
export const quitarHitoItinerario = (codItinerario, body) =>
  apiRequest(`${BASE}/itinerarios/${encodeURIComponent(codItinerario)}/hitos`, {
    method: 'DELETE',
    body: JSON.stringify(body),
  });
export const cancelarItinerariosVencidos = () =>
  apiRequest(`${BASE}/itinerarios/cancelar-vencidos`, { method: 'POST' });
export const deleteItinerario = (codItinerario) =>
  apiRequest(`${BASE}/itinerarios/${encodeURIComponent(codItinerario)}`, { method: 'DELETE' });