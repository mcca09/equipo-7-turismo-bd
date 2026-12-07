import { apiRequest } from '../../../shared/api/httpClient.js';

const BASE = '/api/territorio-hitos';

function toQueryString(params) {
  const sp = new URLSearchParams();
  Object.entries(params || {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      sp.set(k, String(v));
    }
  });
  const qs = sp.toString();
  return qs ? `?${qs}` : '';
}

export const reportesApi = {
  health: () => apiRequest('/api/health'),
  catalogos: () => apiRequest(`${BASE}/catalogos`),
  rep01: (params) => apiRequest(`${BASE}/rep-01${toQueryString(params)}`),
  rep01Export: (params) => apiRequest(`${BASE}/rep-01/export${toQueryString(params)}`),
  rep02: (params) => apiRequest(`${BASE}/rep-02${toQueryString(params)}`),
  rep02Export: (params) => apiRequest(`${BASE}/rep-02/export${toQueryString(params)}`),
  rep02HitoDetalle: (idHito) =>
    apiRequest(`${BASE}/rep-02/hito${toQueryString({ id_hito: idHito })}`),
};
