import { apiRequest } from '../../../shared/api/httpClient.js';

const BASE = '/api/territorio-hitos/usuarios';

export const usuariosApi = {
  login(body) {
    return apiRequest(`${BASE}/login`, { method: 'POST', body: JSON.stringify(body) });
  },
  listar(params = {}) {
    const qs = new URLSearchParams(params).toString();
    return apiRequest(`${BASE}?${qs}`);
  },
  obtener(id) {
    return apiRequest(`${BASE}/${id}`);
  },
  registrarVisitante(body) {
    return apiRequest(`${BASE}/visitantes`, { method: 'POST', body: JSON.stringify(body) });
  },
  registrarGuia(body) {
    return apiRequest(`${BASE}/guias`, { method: 'POST', body: JSON.stringify(body) });
  },
  registrarComercio(body) {
    return apiRequest(`${BASE}/comercios`, { method: 'POST', body: JSON.stringify(body) });
  },
  registrarInstitucion(body) {
    return apiRequest(`${BASE}/instituciones`, { method: 'POST', body: JSON.stringify(body) });
  },
  actualizarPerfil(id, body) {
    return apiRequest(`${BASE}/${id}`, { method: 'PUT', body: JSON.stringify(body) });
  },
};
