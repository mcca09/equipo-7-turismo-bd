import { apiRequest } from '../../../shared/api/httpClient.js';

const BASE = '/api/territorio-hitos/credenciales';

export const credencialesApi = {
  listar(params = {}) {
    const qs = new URLSearchParams(params).toString();
    return apiRequest(`${BASE}?${qs}`);
  },
  listarPorCursor(idVisitante, estado = '') {
    const qs = estado ? `?estado=${encodeURIComponent(estado)}` : '';
    return apiRequest(`${BASE}/cursor/${idVisitante}${qs}`);
  },
  catalogos() {
    return apiRequest(`${BASE}/catalogos`);
  },
  detalle(cod) {
    return apiRequest(`${BASE}/${encodeURIComponent(cod)}`);
  },
  emitir(body) {
    return apiRequest(BASE, { method: 'POST', body: JSON.stringify(body) });
  },
  canjear(cod, body) {
    return apiRequest(`${BASE}/${encodeURIComponent(cod)}/canjear`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  cancelar(cod) {
    return apiRequest(`${BASE}/${encodeURIComponent(cod)}/cancelar`, {
      method: 'PATCH',
    });
  },
  vencerExpiradas() {
    return apiRequest(`${BASE}/vencer-expiradas`, { method: 'POST' });
  },
};
