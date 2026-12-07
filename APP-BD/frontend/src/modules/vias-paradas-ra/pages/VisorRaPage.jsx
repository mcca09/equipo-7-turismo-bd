import { useCallback, useEffect, useState } from 'react';
import DataTable from '../../../shared/components/DataTable.jsx';
import ModalSheet from '../../../shared/components/ModalSheet.jsx';
import {
  consultarProximidadRa,
  createAnclaje,
  deleteAnclaje,
  listAnclajes,
} from '../api/viasParadasRaApi.js';

const EMPTY_ANCLAJE = {
  id_recurso_3d: '',
  nombre_estado: 'Distrito Capital',
  nombre_municipio: 'Libertador',
  nombre_parroquia: 'Catedral',
  nombre_hito: '',
  latitud: '10.5060000',
  longitud: '-66.9145000',
  altitud: '905.00',
  azimut: '45.00',
  inclinacion: '0.00',
  rotacion: '0.00',
  radio_activacion: '200.00',
  escala_visualizacion: '1.25',
};

export default function VisorRaPage() {
  const [anclajes, setAnclajes] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: 6, total: 0, totalPages: 1, sortBy: 'id_recurso_3d', sortDir: 'asc' });
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);

  // Simulador GPS 3D (REQ-VA-01)
  const [coords, setCoords] = useState({ lat: '10.5060', lon: '-66.9145', alt: '905.0' });
  const [detectados, setDetectados] = useState([]);
  const [buscandoRa, setBuscandoRa] = useState(false);
  const [raEjecutado, setRaEjecutado] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(EMPTY_ANCLAJE);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const fetchAnclajes = useCallback(async (overrides = {}) => {
    setLoading(true);
    setError('');
    try {
      const res = await listAnclajes({
        page: overrides.page ?? meta.page,
        limit: overrides.limit ?? meta.limit,
        sortBy: overrides.sortBy ?? meta.sortBy,
        sortDir: overrides.sortDir ?? meta.sortDir,
        search: overrides.search !== undefined ? overrides.search : search,
      });
      setAnclajes(res.data || []);
      if (res.meta) setMeta(res.meta);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [meta.page, meta.limit, meta.sortBy, meta.sortDir, search]);

  useEffect(() => {
    fetchAnclajes({ page: 1 });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSort = (col) => {
    const nextDir = meta.sortBy === col && meta.sortDir === 'asc' ? 'desc' : 'asc';
    fetchAnclajes({ sortBy: col, sortDir: nextDir, page: 1 });
  };

  const handleEscanearRa = async (e) => {
    e.preventDefault();
    setBuscandoRa(true);
    setError('');
    try {
      const res = await consultarProximidadRa(coords);
      setDetectados(res.data || []);
      setRaEjecutado(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBuscandoRa(false);
    }
  };

  const usarCoordenadasDeAnclaje = (row) => {
    setCoords({
      lat: String(row.latitud),
      lon: String(row.longitud),
      alt: String(row.altitud),
    });
  };

  const handleCreateAnclaje = async (e) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    try {
      const res = await createAnclaje({
        ...form,
        latitud: Number(form.latitud),
        longitud: Number(form.longitud),
        altitud: Number(form.altitud),
        azimut: Number(form.azimut),
        inclinacion: Number(form.inclinacion),
        rotacion: Number(form.rotacion),
        radio_activacion: Number(form.radio_activacion),
        escala_visualizacion: Number(form.escala_visualizacion),
      });
      setFeedback(`Anclaje 3D "${res.data?.id_recurso_3d || form.id_recurso_3d}" creado correctamente.`);
      setShowModal(false);
      setForm(EMPTY_ANCLAJE);
      fetchAnclajes();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm(`¿Eliminar el anclaje 3D "${id}"?`)) return;
    setError('');
    setFeedback('');
    try {
      await deleteAnclaje(id);
      setFeedback(`Anclaje "${id}" eliminado.`);
      fetchAnclajes();
    } catch (err) {
      setError(err.message);
    }
  };

  const columns = [
    { key: 'id_recurso_3d', label: 'Recurso 3D', sortable: true },
    { key: 'nombre_hito', label: 'Hito Asociado', sortable: true },
    { key: 'azimut', label: 'Azimut (°)', sortable: true, align: 'right' },
    { key: 'inclinacion', label: 'Inclinación (°)', align: 'right' },
    { key: 'radio_activacion', label: 'Radio (m)', sortable: true, align: 'right' },
    { key: 'escala_visualizacion', label: 'Escala', sortable: true, align: 'right' },
    {
      key: 'acciones',
      label: 'Acciones',
      align: 'right',
      render: (r) => (
        <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
          <button
            type="button"
            className="btn-secondary"
            style={{ padding: '4px 10px', fontSize: '12px' }}
            onClick={() => usarCoordenadasDeAnclaje(r)}
          >
            Probar GPS
          </button>
          <button
            type="button"
            className="btn-danger"
            style={{ padding: '4px 10px', fontSize: '12px' }}
            onClick={() => handleDelete(r.id_recurso_3d)}
          >
            Eliminar
          </button>
        </div>
      ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '20px', fontWeight: 700 }}>Visor de Realidad Aumentada 3D</h1>
          <p style={{ fontSize: '13px', color: 'var(--text-500)' }}>
            Motor de proximidad euclidiana 3D sobre anclajes geoespaciales activos (REQ-VA-01 · fn_obtener_anclajes_ra).
          </p>
        </div>
        <button type="button" className="btn-primary" onClick={() => setShowModal(true)}>
          + Nuevo Anclaje 3D
        </button>
      </div>

      {error && (
        <div style={{ padding: '10px 14px', borderRadius: '8px', background: '#fee2e2', color: '#991b1b', fontSize: '13px' }}>
          {error}
        </div>
      )}
      {feedback && (
        <div style={{ padding: '10px 14px', borderRadius: '8px', background: '#dcfce7', color: '#166534', fontSize: '13px' }}>
          {feedback}
        </div>
      )}

      {/* Panel Simulador de Proximidad 3D */}
      <form
        onSubmit={handleEscanearRa}
        style={{
          padding: '16px',
          borderRadius: '12px',
          border: '1px solid var(--border-200, #e5e7eb)',
          background: 'var(--surface-50, #f9fafb)',
          display: 'grid',
          gap: '12px',
        }}
      >
        <div style={{ fontWeight: 600, fontSize: '14px' }}>
          Simulador de Posición del Visitante (Latitud / Longitud / Altitud)
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '10px' }}>
          <input
            className="form-input"
            type="number"
            step="0.0000001"
            required
            placeholder="Latitud"
            value={coords.lat}
            onChange={(e) => setCoords({ ...coords, lat: e.target.value })}
          />
          <input
            className="form-input"
            type="number"
            step="0.0000001"
            required
            placeholder="Longitud"
            value={coords.lon}
            onChange={(e) => setCoords({ ...coords, lon: e.target.value })}
          />
          <input
            className="form-input"
            type="number"
            step="0.01"
            required
            placeholder="Altitud (msnm)"
            value={coords.alt}
            onChange={(e) => setCoords({ ...coords, alt: e.target.value })}
          />
          <button type="submit" className="btn-primary" disabled={buscandoRa}>
            {buscandoRa ? 'Calculando 3D...' : 'Escanear Anclajes 3D'}
          </button>
        </div>

        {raEjecutado && (
          <div style={{ display: 'grid', gap: '8px', marginTop: '4px' }}>
            <div style={{ fontSize: '13px', fontWeight: 600 }}>
              Anclajes detectados dentro del radio: {detectados.length}
            </div>
            {detectados.length === 0 ? (
              <p style={{ fontSize: '13px', color: 'var(--text-500)' }}>
                No hay modelos 3D activos dentro del radio para esas coordenadas. Haz clic en "Probar GPS" en cualquier fila inferior para cargar sus coordenadas.
              </p>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '10px' }}>
                {detectados.map((item) => (
                  <div
                    key={item.id_recurso_3d}
                    style={{
                      padding: '12px',
                      borderRadius: '10px',
                      background: '#ffffff',
                      border: '1px solid #d1d5db',
                      fontSize: '12.5px',
                    }}
                  >
                    <div style={{ fontWeight: 700, fontSize: '14px' }}>{item.id_recurso_3d}</div>
                    <div style={{ color: 'var(--text-500)', marginBottom: '6px' }}>{item.nombre_hito}</div>
                    <div>Distancia 3D: <strong>{Number(item.distancia_3d_metros).toFixed(2)} m</strong></div>
                    <div>Azimut: {item.azimut}° · Inclinación: {item.inclinacion}° · Rotación: {item.rotacion}°</div>
                    <div>Escala: {item.escala_visualizacion}x · Radio: {item.radio_activacion} m</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </form>

      <DataTable
        columns={columns}
        rows={anclajes.map((r) => ({ ...r, _rowKey: r.id_recurso_3d }))}
        meta={meta}
        loading={loading}
        searchValue={search}
        searchPlaceholder="Buscar por recurso 3D o nombre del hito..."
        onSearchChange={(val) => {
          setSearch(val);
          fetchAnclajes({ search: val, page: 1 });
        }}
        onSort={handleSort}
        onPageChange={(page) => fetchAnclajes({ page })}
        onLimitChange={(limit) => fetchAnclajes({ limit, page: 1 })}
      />

      {showModal && (
        <ModalSheet
          title="Registrar Anclaje Geoespacial 3D"
          subtitle="Validado por la Regla LPO 4.4.5 (azimut, inclinación, rotación, radio y escala)"
          onClose={() => setShowModal(false)}
        >
          <form onSubmit={handleCreateAnclaje} style={{ display: 'grid', gap: '10px' }}>
            <input
              className="form-input"
              placeholder="ID Recurso 3D (opcional; automático si se deja vacío)"
              value={form.id_recurso_3d}
              onChange={(e) => setForm({ ...form, id_recurso_3d: e.target.value })}
            />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <input className="form-input" required placeholder="Estado" value={form.nombre_estado} onChange={(e) => setForm({ ...form, nombre_estado: e.target.value })} />
              <input className="form-input" required placeholder="Municipio" value={form.nombre_municipio} onChange={(e) => setForm({ ...form, nombre_municipio: e.target.value })} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <input className="form-input" required placeholder="Parroquia" value={form.nombre_parroquia} onChange={(e) => setForm({ ...form, nombre_parroquia: e.target.value })} />
              <input className="form-input" required placeholder="Nombre exacto del Hito" value={form.nombre_hito} onChange={(e) => setForm({ ...form, nombre_hito: e.target.value })} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
              <input className="form-input" type="number" step="0.0000001" required placeholder="Latitud" value={form.latitud} onChange={(e) => setForm({ ...form, latitud: e.target.value })} />
              <input className="form-input" type="number" step="0.0000001" required placeholder="Longitud" value={form.longitud} onChange={(e) => setForm({ ...form, longitud: e.target.value })} />
              <input className="form-input" type="number" step="0.01" required placeholder="Altitud" value={form.altitud} onChange={(e) => setForm({ ...form, altitud: e.target.value })} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
              <input className="form-input" type="number" step="0.01" required placeholder="Azimut [0,360)" value={form.azimut} onChange={(e) => setForm({ ...form, azimut: e.target.value })} />
              <input className="form-input" type="number" step="0.01" required placeholder="Inclinación [-90,90]" value={form.inclinacion} onChange={(e) => setForm({ ...form, inclinacion: e.target.value })} />
              <input className="form-input" type="number" step="0.01" required placeholder="Rotación [-180,180]" value={form.rotacion} onChange={(e) => setForm({ ...form, rotacion: e.target.value })} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <input className="form-input" type="number" step="0.01" required placeholder="Radio activación (>0)" value={form.radio_activacion} onChange={(e) => setForm({ ...form, radio_activacion: e.target.value })} />
              <input className="form-input" type="number" step="0.01" required placeholder="Escala (>0)" value={form.escala_visualizacion} onChange={(e) => setForm({ ...form, escala_visualizacion: e.target.value })} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '6px' }}>
              <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>Cancelar</button>
              <button type="submit" className="btn-primary">Guardar Anclaje</button>
            </div>
          </form>
        </ModalSheet>
      )}
    </div>
  );
}