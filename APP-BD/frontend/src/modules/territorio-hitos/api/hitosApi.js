import { apiRequest } from '../../../shared/api/httpClient.js';

const BASE = '/api/territorio-hitos/hitos';

export const hitosApi = {
  listar(params = {}) {
    const qs = new URLSearchParams(params).toString();
    return apiRequest(`${BASE}?${qs}`);
  },
  detalle(idHito) {
    return apiRequest(`${BASE}/${encodeURIComponent(idHito)}`);
  },
  crear(body) {
    return apiRequest(BASE, { method: 'POST', body: JSON.stringify(body) });
  },
  actualizar(idHito, body) {
    return apiRequest(`${BASE}/${encodeURIComponent(idHito)}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    });
  },
  eliminar(idHito, mode = 'logico') {
    return apiRequest(`${BASE}/${encodeURIComponent(idHito)}?mode=${encodeURIComponent(mode)}`, {
      method: 'DELETE',
    });
  },
};
