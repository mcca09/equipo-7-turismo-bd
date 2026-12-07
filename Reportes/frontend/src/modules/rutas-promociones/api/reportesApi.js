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

export const reportesKevinApi = {
  rep03: (params) => apiRequest(`${BASE}/rep-03${buildQuery(params)}`),
  rep03Export: (params) => apiRequest(`${BASE}/rep-03/export${buildQuery(params)}`),
  rep04: (params) => apiRequest(`${BASE}/rep-04${buildQuery(params)}`),
  rep04Export: (params) => apiRequest(`${BASE}/rep-04/export${buildQuery(params)}`),
};
