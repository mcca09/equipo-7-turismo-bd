import { apiRequest } from '../../../shared/api/httpClient.js';

const BASE = '/api/territorio-hitos/territorio';

export const territorioApi = {
  getCobertura(params = {}) {
    const qs = new URLSearchParams(params).toString();
    return apiRequest(`${BASE}/cobertura?${qs}`);
  },
  getEstados() {
    return apiRequest(`${BASE}/estados`);
  },
  getMunicipios(idEstado = '') {
    const qs = idEstado ? `?id_estado=${encodeURIComponent(idEstado)}` : '';
    return apiRequest(`${BASE}/municipios${qs}`);
  },
  getParroquias(idMunicipio = '', idEstado = '') {
    const sp = new URLSearchParams();
    if (idMunicipio) sp.set('id_municipio', String(idMunicipio));
    if (idEstado) sp.set('id_estado', String(idEstado));
    const qs = sp.toString();
    return apiRequest(`${BASE}/parroquias${qs ? `?${qs}` : ''}`);
  },
  crearEstado(body) {
    return apiRequest(`${BASE}/estados`, { method: 'POST', body: JSON.stringify(body) });
  },
  crearMunicipio(body) {
    return apiRequest(`${BASE}/municipios`, { method: 'POST', body: JSON.stringify(body) });
  },
  crearParroquia(body) {
    return apiRequest(`${BASE}/parroquias`, { method: 'POST', body: JSON.stringify(body) });
  },
  renombrarMunicipio(idMunicipio, nuevoNombre) {
    return apiRequest(`${BASE}/municipios/${encodeURIComponent(idMunicipio)}`, {
      method: 'PUT',
      body: JSON.stringify({ nuevo_nombre: nuevoNombre }),
    });
  },
  renombrarParroquia(idParroquia, nuevoNombre) {
    return apiRequest(`${BASE}/parroquias/${encodeURIComponent(idParroquia)}`, {
      method: 'PUT',
      body: JSON.stringify({ nuevo_nombre: nuevoNombre }),
    });
  },
  eliminarMunicipio(idMunicipio) {
    return apiRequest(`${BASE}/municipios/${encodeURIComponent(idMunicipio)}`, {
      method: 'DELETE',
    });
  },
  eliminarParroquia(idParroquia) {
    return apiRequest(`${BASE}/parroquias/${encodeURIComponent(idParroquia)}`, {
      method: 'DELETE',
    });
  },
};
