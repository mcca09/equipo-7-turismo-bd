import { useEffect, useState } from 'react';
import ModalSheet from '../../../shared/components/ModalSheet.jsx';
import NavIcon from '../../../shared/components/NavIcon.jsx';
import { CATEGORIAS_HITO, ESTADOS_OPERATIVOS_HITO, validateHitoForm } from '../../../shared/utils/validators.js';
import { hitosApi } from '../api/hitosApi.js';
import { territorioApi } from '../api/territorioApi.js';

export default function HitoFormModal({ initialHito = null, onClose, onSaved, notify }) {
  const isEdit = Boolean(initialHito);

  const [estados, setEstados] = useState([]);
  const [municipios, setMunicipios] = useState([]);
  const [parroquias, setParroquias] = useState([]);

  const [form, setForm] = useState({
    id_estado: initialHito?.id_estado ? String(initialHito.id_estado) : '',
    id_municipio: initialHito?.id_municipio ? String(initialHito.id_municipio) : '',
    id_parroquia: initialHito?.id_parroquia ? String(initialHito.id_parroquia) : '',
    nombre_hito: initialHito?.nombre_hito || '',
    estado_operativo: initialHito?.estado_operativo || 'Disponible',
    es_libre_acceso: Boolean(initialHito?.es_libre_acceso),
    horario_visita: initialHito?.es_libre_acceso ? '' : (initialHito?.horario_visita || '09:00 - 17:00'),
    descripcion: initialHito?.descripcion || '',
    latitud: initialHito?.latitud ?? '10.5061',
    longitud: initialHito?.longitud ?? '-66.9146',
    altitud: initialHito?.altitud ?? '905',
    categorias: initialHito?.categorias_array || ['hito_turistico'],
  });

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (isEdit) return;
    territorioApi.getEstados().then((res) => {
      setEstados(res.data);
      if (res.data.length > 0 && !form.id_estado) {
        setForm((prev) => ({ ...prev, id_estado: String(res.data[0].id_estado) }));
      }
    }).catch((err) => setErrorMsg(err.message));
  }, [isEdit]);

  useEffect(() => {
    if (isEdit || !form.id_estado) return;
    territorioApi.getMunicipios(form.id_estado).then((res) => {
      setMunicipios(res.data);
      const firstMun = res.data[0]?.id_municipio ? String(res.data[0].id_municipio) : '';
      setForm((prev) => ({
        ...prev,
        id_municipio: firstMun,
        id_parroquia: firstMun ? prev.id_parroquia : '',
      }));
      if (!firstMun) setParroquias([]);
    }).catch(() => {});
  }, [isEdit, form.id_estado]);

  useEffect(() => {
    if (isEdit || !form.id_estado || !form.id_municipio) {
      if (!isEdit && !form.id_municipio) setParroquias([]);
      return;
    }
    territorioApi.getParroquias(form.id_municipio, form.id_estado).then((res) => {
      setParroquias(res.data);
      setForm((prev) => ({
        ...prev,
        id_parroquia: res.data[0]?.id_parroquia ? String(res.data[0].id_parroquia) : '',
      }));
    }).catch(() => {});
  }, [isEdit, form.id_estado, form.id_municipio]);

  const toggleCategoria = (val) => {
    setForm((prev) => {
      const exists = prev.categorias.includes(val);
      const next = exists ? prev.categorias.filter((c) => c !== val) : [...prev.categorias, val];
      return { ...prev, categorias: next };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!isEdit && !form.id_parroquia) {
      setErrorMsg('Selecciona un estado, municipio y parroquia válidos.');
      return;
    }
    const payload = {
      ...form,
      horario_visita: form.es_libre_acceso ? '' : form.horario_visita,
    };
    const validationErr = validateHitoForm(payload);
    if (validationErr) {
      setErrorMsg(validationErr);
      return;
    }
    setSaving(true);
    try {
      const res = isEdit
        ? await hitosApi.actualizar(initialHito.id_hito, payload)
        : await hitosApi.crear({ ...payload, id_parroquia: Number(payload.id_parroquia) });
      notify(isEdit ? 'Información del hito actualizada.' : '¡Nuevo hito turístico registrado!');
      onSaved(res.data);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalSheet
      title={isEdit ? `Editar ${initialHito.nombre_hito}` : 'Nuevo hito turístico'}
      subtitle={isEdit ? `${initialHito.nombre_parroquia}, ${initialHito.nombre_estado}` : 'Completa la ubicación y características del lugar.'}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit}>
        {errorMsg && (
          <div className="alert-error" style={{ marginBottom: '12px' }}>
            <NavIcon name="alert" size={18} />
            <span>{errorMsg}</span>
          </div>
        )}

        {!isEdit && (
          <>
            <div className="form-row-3">
              <div className="form-group">
                <label className="form-label">Estado</label>
                <select
                  className="form-select"
                  value={form.id_estado}
                  onChange={(e) => setForm({ ...form, id_estado: e.target.value })}
                >
                  {estados.map((e) => (
                    <option key={e.id_estado} value={String(e.id_estado)}>{e.nombre_estado}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Municipio</label>
                <select
                  className="form-select"
                  value={form.id_municipio}
                  onChange={(e) => setForm({ ...form, id_municipio: e.target.value })}
                >
                  {municipios.map((m) => (
                    <option key={m.id_municipio} value={String(m.id_municipio)}>{m.nombre_municipio}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Parroquia</label>
                <select
                  className="form-select"
                  value={form.id_parroquia}
                  onChange={(e) => setForm({ ...form, id_parroquia: e.target.value })}
                >
                  {parroquias.map((p) => (
                    <option key={p.id_parroquia} value={String(p.id_parroquia)}>{p.nombre_parroquia}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Nombre del lugar</label>
              <input
                type="text"
                className="form-input"
                required
                value={form.nombre_hito}
                onChange={(e) => setForm({ ...form, nombre_hito: e.target.value })}
                placeholder="Ej. Castillo San Antonio de la Eminencia"
              />
            </div>
          </>
        )}

        <div className="form-row-2">
          <div className="form-group">
            <label className="form-label">Disponibilidad</label>
            <select
              className="form-select"
              value={form.estado_operativo}
              onChange={(e) => setForm({ ...form, estado_operativo: e.target.value })}
            >
              {ESTADOS_OPERATIVOS_HITO.map((op) => (
                <option key={op} value={op}>{op}</option>
              ))}
            </select>
          </div>
          <div className="form-group" style={{ display: 'flex', alignItems: 'flex-end', paddingBottom: '8px' }}>
            <label className="check-item">
              <input
                type="checkbox"
                checked={form.es_libre_acceso}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setForm((prev) => ({
                    ...prev,
                    es_libre_acceso: checked,
                    horario_visita: checked ? '' : (prev.horario_visita || '09:00 - 17:00'),
                  }));
                }}
              />
              <span>Es de libre acceso</span>
            </label>
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">
            Horario de visita {form.es_libre_acceso ? '(deshabilitado en libre acceso)' : ''}
          </label>
          <input
            type="text"
            className="form-input"
            required={!form.es_libre_acceso}
            disabled={form.es_libre_acceso}
            value={form.es_libre_acceso ? '' : form.horario_visita}
            onChange={(e) => setForm({ ...form, horario_visita: e.target.value })}
            placeholder={form.es_libre_acceso ? 'Sin horario (libre acceso)' : 'Ej. 09:00 - 17:00'}
            style={form.es_libre_acceso ? { background: '#f1f5f9', color: '#64748b', cursor: 'not-allowed' } : undefined}
          />
        </div>

        <div className="form-group">
          <label className="form-label">Categorías del sitio (elige entre 1 y 3)</label>
          <div className="checkbox-grid">
            {CATEGORIAS_HITO.map((cat) => (
              <label key={cat.value} className="check-item">
                <input
                  type="checkbox"
                  checked={form.categorias.includes(cat.value)}
                  onChange={() => toggleCategoria(cat.value)}
                />
                <span>{cat.label}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="form-row-3">
          <div className="form-group">
            <label className="form-label">Latitud</label>
            <input
              type="number"
              step="0.0000001"
              min="-90"
              max="90"
              className="form-input"
              required
              value={form.latitud}
              onChange={(e) => setForm({ ...form, latitud: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Longitud</label>
            <input
              type="number"
              step="0.0000001"
              min="-180"
              max="180"
              className="form-input"
              required
              value={form.longitud}
              onChange={(e) => setForm({ ...form, longitud: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Altitud (m)</label>
            <input
              type="number"
              step="0.01"
              min="-50"
              max="5500"
              className="form-input"
              required
              value={form.altitud}
              onChange={(e) => setForm({ ...form, altitud: e.target.value })}
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Descripción</label>
          <textarea
            rows={3}
            className="form-textarea"
            required
            value={form.descripcion}
            onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
            placeholder="Cuéntales a los visitantes qué hace especial a este lugar..."
          />
        </div>

        <div className="form-row-2">
          <button type="button" className="btn-outline" onClick={onClose}>Cancelar</button>
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? 'Guardando...' : (isEdit ? 'Guardar cambios' : 'Registrar hito')}
          </button>
        </div>
      </form>
    </ModalSheet>
  );
}
