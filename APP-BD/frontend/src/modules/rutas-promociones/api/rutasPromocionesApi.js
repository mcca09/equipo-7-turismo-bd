import { apiRequest } from '../../../shared/api/httpClient.js';

const BASE = '/api/rutas-promociones';

function buildQuery(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v).trim() !== '') {
      qs.set(k, String(v));
    }
  });
  const s = qs.toString();
  return s ? `?${s}` : '';
}

export const rutasPromocionesApi = {
  catalogos: () => apiRequest(`${BASE}/rutas/catalogos`),

  listarRutas: (params) => apiRequest(`${BASE}/rutas${buildQuery(params)}`),
  detalleRuta: (id) => apiRequest(`${BASE}/rutas/${id}`),
  recomendarRutas: (params) => apiRequest(`${BASE}/rutas/recomendar${buildQuery(params)}`),
  crearRuta: (body) => apiRequest(`${BASE}/rutas`, { method: 'POST', body: JSON.stringify(body) }),
  actualizarRuta: (id, body) => apiRequest(`${BASE}/rutas/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  eliminarRuta: (id) => apiRequest(`${BASE}/rutas/${id}`, { method: 'DELETE' }),

  listarPromociones: (params) => apiRequest(`${BASE}/promociones${buildQuery(params)}`),
  detallePromocion: (id) => apiRequest(`${BASE}/promociones/${id}`),
  crearPromocion: (body) => apiRequest(`${BASE}/promociones`, { method: 'POST', body: JSON.stringify(body) }),
  actualizarPromocion: (id, body) => apiRequest(`${BASE}/promociones/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  canjearPromocion: (id, body) => apiRequest(`${BASE}/promociones/${id}/canjear`, { method: 'POST', body: JSON.stringify(body) }),
  cancelarPromocion: (id) => apiRequest(`${BASE}/promociones/${id}`, { method: 'DELETE' }),
  vencerPromociones: () => apiRequest(`${BASE}/promociones/vencer`, { method: 'POST' }),
  pasaporte: () => apiRequest(`${BASE}/promociones/pasaporte`),

  listarIncidencias: (params) => apiRequest(`${BASE}/incidencias${buildQuery(params)}`),
  detalleIncidencia: (nro) => apiRequest(`${BASE}/incidencias/${encodeURIComponent(nro)}`),
  reportarIncidencia: (body) => apiRequest(`${BASE}/incidencias`, { method: 'POST', body: JSON.stringify(body) }),
  validarIncidencia: (nro, body) => apiRequest(`${BASE}/incidencias/${encodeURIComponent(nro)}/validar`, { method: 'PUT', body: JSON.stringify(body) }),
  activarSos: (body) => apiRequest(`${BASE}/incidencias/sos`, { method: 'POST', body: JSON.stringify(body) }),

  listarEvaluaciones: (params) => apiRequest(`${BASE}/evaluaciones${buildQuery(params)}`),
  emitirEvaluacion: (body) => apiRequest(`${BASE}/evaluaciones`, { method: 'POST', body: JSON.stringify(body) }),
};
