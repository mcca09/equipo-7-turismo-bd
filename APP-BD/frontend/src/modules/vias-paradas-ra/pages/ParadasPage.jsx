import { useCallback, useEffect, useState } from 'react';
import DataTable from '../../../shared/components/DataTable.jsx';
import ModalSheet from '../../../shared/components/ModalSheet.jsx';
import {
  createParada,
  createVia,
  deleteParada,
  deleteVia,
  listHitosCercanos,
  listParadas,
  listVias,
  updateParada,
} from '../api/viasParadasRaApi.js';

const EMPTY_PARADA = {
  nombre_via: '',
  tipo_infraestructura: 'Avenida Urbana',
  modos_permitidos: 'Peatonal, Bus',
  condicion_terreno: 'Asfalto plano',
  nombre: '',
  modalidad: 'Bus Urbano',
  tarifa_basica: '15.00',
  latitud: '10.5000000',
  longitud: '-66.9000000',
  altitud: '900.00',
  hora_apertura: '06:00',
  hora_cierre: '21:00',
  frecuencia_paso: '10',
  capacidad_aforo: '150',
  estado_operativo: 'Activa',
  adecuacion_discapacidad: true,
  tiene_techo: true,
  tiene_iluminacion: true,
  vig_punto_control: false,
  vig_presencia_permanente: false,
};

const EMPTY_VIA = {
  nombre_via: '',
  tipo_infraestructura: 'Avenida Urbana',
  modos_permitidos: 'Peatonal, Bus',
  condicion_terreno: 'Asfalto plano',
  tridim_desnivel: false,
  tridim_escalinata: false,
  tridim_puente: false,
};

export default function ParadasPage() {
  const [tab, setTab] = useState('paradas');
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  // Estado tabla Paradas
  const [paradas, setParadas] = useState([]);
  const [paradasMeta, setParadasMeta] = useState({ page: 1, limit: 6, total: 0, totalPages: 1, sortBy: 'cod_terminal', sortDir: 'asc' });
  const [paradaSearch, setParadaSearch] = useState('');
  const [paradaEstado, setParadaEstado] = useState('');
  const [loadingParadas, setLoadingParadas] = useState(false);

  // Estado tabla Vías
  const [vias, setVias] = useState([]);
  const [viasMeta, setViasMeta] = useState({ page: 1, limit: 6, total: 0, totalPages: 1, sortBy: 'nombre_via', sortDir: 'asc' });
  const [viaSearch, setViaSearch] = useState('');
  const [loadingVias, setLoadingVias] = useState(false);

  // Estado Hitos Cercanos
  const [cercanos, setCercanos] = useState([]);
  const [loadingCercanos, setLoadingCercanos] = useState(false);

  // Modales
  const [showParadaModal, setShowParadaModal] = useState(false);
  const [editingParada, setEditingParada] = useState(null);
  const [paradaForm, setParadaForm] = useState(EMPTY_PARADA);

  const [showViaModal, setShowViaModal] = useState(false);
  const [viaForm, setViaForm] = useState(EMPTY_VIA);

  const fetchParadas = useCallback(async (overrides = {}) => {
    setLoadingParadas(true);
    setError('');
    try {
      const res = await listParadas({
        page: overrides.page ?? paradasMeta.page,
        limit: overrides.limit ?? paradasMeta.limit,
        sortBy: overrides.sortBy ?? paradasMeta.sortBy,
        sortDir: overrides.sortDir ?? paradasMeta.sortDir,
        search: overrides.search !== undefined ? overrides.search : paradaSearch,
        estado_operativo: overrides.estado_operativo !== undefined ? overrides.estado_operativo : paradaEstado,
      });
      setParadas(res.data || []);
      if (res.meta) setParadasMeta(res.meta);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingParadas(false);
    }
  }, [paradasMeta.page, paradasMeta.limit, paradasMeta.sortBy, paradasMeta.sortDir, paradaSearch, paradaEstado]);

  const fetchVias = useCallback(async (overrides = {}) => {
    setLoadingVias(true);
    setError('');
    try {
      const res = await listVias({
        page: overrides.page ?? viasMeta.page,
        limit: overrides.limit ?? viasMeta.limit,
        sortBy: overrides.sortBy ?? viasMeta.sortBy,
        sortDir: overrides.sortDir ?? viasMeta.sortDir,
        search: overrides.search !== undefined ? overrides.search : viaSearch,
      });
      setVias(res.data || []);
      if (res.meta) setViasMeta(res.meta);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingVias(false);
    }
  }, [viasMeta.page, viasMeta.limit, viasMeta.sortBy, viasMeta.sortDir, viaSearch]);

  const fetchCercanos = useCallback(async () => {
    setLoadingCercanos(true);
    setError('');
    try {
      const res = await listHitosCercanos();
      setCercanos(res.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingCercanos(false);
    }
  }, []);

  useEffect(() => {
    if (tab === 'paradas') fetchParadas({ page: 1 });
    if (tab === 'vias') fetchVias({ page: 1 });
    if (tab === 'cercanos') fetchCercanos();
  }, [tab]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSortParadas = (col) => {
    const nextDir = paradasMeta.sortBy === col && paradasMeta.sortDir === 'asc' ? 'desc' : 'asc';
    fetchParadas({ sortBy: col, sortDir: nextDir, page: 1 });
  };

  const handleSortVias = (col) => {
    const nextDir = viasMeta.sortBy === col && viasMeta.sortDir === 'asc' ? 'desc' : 'asc';
    fetchVias({ sortBy: col, sortDir: nextDir, page: 1 });
  };

  const openCreateParada = () => {
    setEditingParada(null);
    setParadaForm(EMPTY_PARADA);
    setShowParadaModal(true);
  };

  const openEditParada = (row) => {
    setEditingParada(row);
    setParadaForm({
      ...EMPTY_PARADA,
      nombre_via: row.nombre_via || '',
      nombre: row.nombre_parada || '',
      modalidad: row.modalidad || 'Bus Urbano',
      tarifa_basica: String(row.tarifa_basica ?? '0'),
      frecuencia_paso: String(row.frecuencia_paso ?? '10'),
      capacidad_aforo: String(row.capacidad_aforo ?? '100'),
      estado_operativo: row.estado_operativo || 'Activa',
      adecuacion_discapacidad: Boolean(row.adecuacion_discapacidad),
      tiene_techo: Boolean(row.tiene_techo),
      tiene_iluminacion: Boolean(row.tiene_iluminacion),
      vig_punto_control: Boolean(row.vig_punto_control),
      vig_presencia_permanente: Boolean(row.vig_presencia_permanente),
    });
    setShowParadaModal(true);
  };

  const handleSaveParada = async (e) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    try {
      if (editingParada) {
        await updateParada(editingParada.cod_terminal, {
          estado_operativo: paradaForm.estado_operativo,
          capacidad_aforo: Number(paradaForm.capacidad_aforo),
          frecuencia_paso: Number(paradaForm.frecuencia_paso),
          tarifa_basica: Number(paradaForm.tarifa_basica),
          adecuacion_discapacidad: paradaForm.adecuacion_discapacidad,
          tiene_techo: paradaForm.tiene_techo,
          tiene_iluminacion: paradaForm.tiene_iluminacion,
          vig_punto_control: paradaForm.vig_punto_control,
          vig_presencia_permanente: paradaForm.vig_presencia_permanente,
        });
        setFeedback(`Parada ${editingParada.cod_terminal} actualizada correctamente.`);
      } else {
        const res = await createParada({
          ...paradaForm,
          tarifa_basica: Number(paradaForm.tarifa_basica),
          latitud: Number(paradaForm.latitud),
          longitud: Number(paradaForm.longitud),
          altitud: Number(paradaForm.altitud),
          frecuencia_paso: Number(paradaForm.frecuencia_paso),
          capacidad_aforo: Number(paradaForm.capacidad_aforo),
        });
        setFeedback(`Parada ${res.data?.cod_terminal || ''} registrada mediante sp_registrar_via_y_parada.`);
      }
      setShowParadaModal(false);
      fetchParadas();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteParada = async (codTerminal) => {
    if (!window.confirm(`¿Eliminar la parada ${codTerminal}?`)) return;
    setError('');
    setFeedback('');
    try {
      await deleteParada(codTerminal);
      setFeedback(`Parada ${codTerminal} eliminada.`);
      fetchParadas();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSaveVia = async (e) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    try {
      await createVia(viaForm);
      setFeedback(`Vía "${viaForm.nombre_via}" registrada correctamente.`);
      setShowViaModal(false);
      setViaForm(EMPTY_VIA);
      fetchVias();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteVia = async (nombreVia) => {
    if (!window.confirm(`¿Eliminar la vía "${nombreVia}"?`)) return;
    setError('');
    setFeedback('');
    try {
      await deleteVia(nombreVia);
      setFeedback(`Vía "${nombreVia}" eliminada.`);
      fetchVias();
    } catch (err) {
      setError(err.message);
    }
  };

  const paradaColumns = [
    { key: 'cod_terminal', label: 'Código', sortable: true },
    { key: 'nombre_parada', label: 'Parada', sortable: true },
    { key: 'modalidad', label: 'Modalidad', sortable: true },
    { key: 'nombre_via', label: 'Vía', sortable: true },
    {
      key: 'estado_operativo',
      label: 'Estado',
      sortable: true,
      render: (r) => (
        <span
          style={{
            padding: '2px 8px',
            borderRadius: '999px',
            fontSize: '12px',
            fontWeight: 600,
            background: r.estado_operativo === 'Activa' ? '#dcfce7' : r.estado_operativo === 'En Mantenimiento' ? '#fef9c3' : '#fee2e2',
            color: r.estado_operativo === 'Activa' ? '#166534' : r.estado_operativo === 'En Mantenimiento' ? '#854d0e' : '#991b1b',
          }}
        >
          {r.estado_operativo}
        </span>
      ),
    },
    { key: 'total_hitos_cercanos', label: 'Hitos', sortable: true, align: 'center' },
    {
      key: 'acciones',
      label: 'Acciones',
      align: 'right',
      render: (r) => (
        <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }} onClick={(e) => e.stopPropagation()}>
          <button type="button" className="btn-secondary" style={{ padding: '4px 10px', fontSize: '12px' }} onClick={() => openEditParada(r)}>
            Editar
          </button>
          <button type="button" className="btn-danger" style={{ padding: '4px 10px', fontSize: '12px' }} onClick={() => handleDeleteParada(r.cod_terminal)}>
            Eliminar
          </button>
        </div>
      ),
    },
  ];

  const viaColumns = [
    { key: 'nombre_via', label: 'Nombre de la Vía', sortable: true },
    { key: 'tipo_infraestructura', label: 'Infraestructura', sortable: true },
    { key: 'modos_permitidos', label: 'Modos Permitidos' },
    { key: 'condicion_terreno', label: 'Terreno', sortable: true },
    {
      key: 'tridim',
      label: 'Topología 3D',
      render: (r) =>
        [r.tridim_desnivel && 'Desnivel', r.tridim_escalinata && 'Escalinata', r.tridim_puente && 'Puente']
          .filter(Boolean)
          .join(', ') || 'Plana',
    },
    { key: 'total_paradas', label: 'Paradas', sortable: true, align: 'center' },
    {
      key: 'acciones',
      label: 'Acciones',
      align: 'right',
      render: (r) => (
        <button type="button" className="btn-danger" style={{ padding: '4px 10px', fontSize: '12px' }} onClick={() => handleDeleteVia(r.nombre_via)}>
          Eliminar
        </button>
      ),
    },
  ];

  const cercanosColumns = [
    { key: 'nombre_hito', label: 'Hito Turístico' },
    { key: 'cod_terminal', label: 'Código Parada' },
    { key: 'nombre_parada', label: 'Parada Cercana' },
    { key: 'parada_estado_operativo', label: 'Estado Parada' },
    { key: 'distancia_metros', label: 'Distancia (m)', align: 'right' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '20px', fontWeight: 700 }}>Infraestructura Vial y Paradas de Transporte</h1>
          <p style={{ fontSize: '13px', color: 'var(--text-500)' }}>
            Gestión de vías, terminales, accesibilidad y cercanía con hitos patrimoniales (REQ-CRUD-09 a 12).
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button type="button" className="btn-secondary" onClick={() => setShowViaModal(true)}>
            + Nueva Vía
          </button>
          <button type="button" className="btn-primary" onClick={openCreateParada}>
            + Nueva Parada
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '8px', borderBottom: '1px solid var(--border-200, #e5e7eb)', paddingBottom: '8px' }}>
        {[
          { id: 'paradas', label: 'Paradas de Transporte' },
          { id: 'vias', label: 'Vías e Infraestructura' },
          { id: 'cercanos', label: 'Hitos Cercanos' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            className={tab === item.id ? 'btn-primary' : 'btn-secondary'}
            style={{ padding: '6px 14px', fontSize: '13px' }}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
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

      {tab === 'paradas' && (
        <DataTable
          columns={paradaColumns}
          rows={paradas.map((r) => ({ ...r, _rowKey: r.cod_terminal }))}
          meta={paradasMeta}
          loading={loadingParadas}
          searchValue={paradaSearch}
          searchPlaceholder="Buscar por código, parada, modalidad o vía..."
          onSearchChange={(val) => {
            setParadaSearch(val);
            fetchParadas({ search: val, page: 1 });
          }}
          onSort={handleSortParadas}
          onPageChange={(page) => fetchParadas({ page })}
          onLimitChange={(limit) => fetchParadas({ limit, page: 1 })}
          extraToolbar={
            <select
              className="form-select"
              style={{ width: 'auto' }}
              value={paradaEstado}
              onChange={(e) => {
                setParadaEstado(e.target.value);
                fetchParadas({ estado_operativo: e.target.value, page: 1 });
              }}
            >
              <option value="">Todos los estados</option>
              <option value="Activa">Activa</option>
              <option value="En Mantenimiento">En Mantenimiento</option>
              <option value="Fuera de servicio">Fuera de servicio</option>
            </select>
          }
        />
      )}

      {tab === 'vias' && (
        <DataTable
          columns={viaColumns}
          rows={vias.map((r) => ({ ...r, _rowKey: r.nombre_via }))}
          meta={viasMeta}
          loading={loadingVias}
          searchValue={viaSearch}
          searchPlaceholder="Buscar vía por nombre, tipo o modo..."
          onSearchChange={(val) => {
            setViaSearch(val);
            fetchVias({ search: val, page: 1 });
          }}
          onSort={handleSortVias}
          onPageChange={(page) => fetchVias({ page })}
          onLimitChange={(limit) => fetchVias({ limit, page: 1 })}
        />
      )}

      {tab === 'cercanos' && (
        <DataTable
          columns={cercanosColumns}
          rows={cercanos.map((r, i) => ({ ...r, _rowKey: `${r.cod_terminal}-${r.nombre_hito}-${i}` }))}
          meta={{ page: 1, limit: 50, total: cercanos.length, totalPages: 1 }}
          loading={loadingCercanos}
          emptyText="No hay asociaciones registradas entre hitos y paradas."
        />
      )}

      {showParadaModal && (
        <ModalSheet
          title={editingParada ? `Editar Parada ${editingParada.cod_terminal}` : 'Registrar Nueva Parada (vía + terminal)'}
          subtitle={editingParada ? 'Invoca sp_actualizar_parada en PostgreSQL' : 'Invoca sp_registrar_via_y_parada en PostgreSQL'}
          onClose={() => setShowParadaModal(false)}
        >
          <form onSubmit={handleSaveParada} style={{ display: 'grid', gap: '10px' }}>
            {!editingParada && (
              <>
                <input
                  className="form-input"
                  required
                  placeholder="Nombre de la vía (ej: Av. Bolívar (Caracas))"
                  value={paradaForm.nombre_via}
                  onChange={(e) => setParadaForm({ ...paradaForm, nombre_via: e.target.value })}
                />
                <input
                  className="form-input"
                  required
                  placeholder="Nombre de la parada"
                  value={paradaForm.nombre}
                  onChange={(e) => setParadaForm({ ...paradaForm, nombre: e.target.value })}
                />
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                  <input
                    className="form-input"
                    required
                    placeholder="Modalidad (Metro, Bus...)"
                    value={paradaForm.modalidad}
                    onChange={(e) => setParadaForm({ ...paradaForm, modalidad: e.target.value })}
                  />
                  <input
                    className="form-input"
                    type="number"
                    step="0.01"
                    required
                    placeholder="Tarifa básica"
                    value={paradaForm.tarifa_basica}
                    onChange={(e) => setParadaForm({ ...paradaForm, tarifa_basica: e.target.value })}
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
                  <input
                    className="form-input"
                    type="number"
                    step="0.0000001"
                    required
                    placeholder="Latitud"
                    value={paradaForm.latitud}
                    onChange={(e) => setParadaForm({ ...paradaForm, latitud: e.target.value })}
                  />
                  <input
                    className="form-input"
                    type="number"
                    step="0.0000001"
                    required
                    placeholder="Longitud"
                    value={paradaForm.longitud}
                    onChange={(e) => setParadaForm({ ...paradaForm, longitud: e.target.value })}
                  />
                  <input
                    className="form-input"
                    type="number"
                    step="0.01"
                    required
                    placeholder="Altitud (m)"
                    value={paradaForm.altitud}
                    onChange={(e) => setParadaForm({ ...paradaForm, altitud: e.target.value })}
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                  <input
                    className="form-input"
                    type="time"
                    required
                    value={paradaForm.hora_apertura}
                    onChange={(e) => setParadaForm({ ...paradaForm, hora_apertura: e.target.value })}
                  />
                  <input
                    className="form-input"
                    type="time"
                    required
                    value={paradaForm.hora_cierre}
                    onChange={(e) => setParadaForm({ ...paradaForm, hora_cierre: e.target.value })}
                  />
                </div>
              </>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
              <select
                className="form-select"
                value={paradaForm.estado_operativo}
                onChange={(e) => setParadaForm({ ...paradaForm, estado_operativo: e.target.value })}
              >
                <option value="Activa">Activa</option>
                <option value="En Mantenimiento">En Mantenimiento</option>
                <option value="Fuera de servicio">Fuera de servicio</option>
              </select>
              <input
                className="form-input"
                type="number"
                required
                placeholder="Frecuencia (min)"
                value={paradaForm.frecuencia_paso}
                onChange={(e) => setParadaForm({ ...paradaForm, frecuencia_paso: e.target.value })}
              />
              <input
                className="form-input"
                type="number"
                required
                placeholder="Aforo máx."
                value={paradaForm.capacidad_aforo}
                onChange={(e) => setParadaForm({ ...paradaForm, capacidad_aforo: e.target.value })}
              />
            </div>

            {editingParada && (
              <input
                className="form-input"
                type="number"
                step="0.01"
                required
                placeholder="Tarifa básica"
                value={paradaForm.tarifa_basica}
                onChange={(e) => setParadaForm({ ...paradaForm, tarifa_basica: e.target.value })}
              />
            )}

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', fontSize: '13px' }}>
              {[
                ['adecuacion_discapacidad', 'Accesible'],
                ['tiene_techo', 'Techo'],
                ['tiene_iluminacion', 'Iluminación'],
                ['vig_punto_control', 'Punto control'],
                ['vig_presencia_permanente', 'Vigilancia perm.'],
              ].map(([field, label]) => (
                <label key={field} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <input
                    type="checkbox"
                    checked={Boolean(paradaForm[field])}
                    onChange={(e) => setParadaForm({ ...paradaForm, [field]: e.target.checked })}
                  />
                  {label}
                </label>
              ))}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '6px' }}>
              <button type="button" className="btn-secondary" onClick={() => setShowParadaModal(false)}>
                Cancelar
              </button>
              <button type="submit" className="btn-primary">
                {editingParada ? 'Guardar Cambios' : 'Registrar Parada'}
              </button>
            </div>
          </form>
        </ModalSheet>
      )}

      {showViaModal && (
        <ModalSheet
          title="Registrar Nueva Vía"
          subtitle="Catálogo de infraestructura vial y topología 3D"
          onClose={() => setShowViaModal(false)}
        >
          <form onSubmit={handleSaveVia} style={{ display: 'grid', gap: '10px' }}>
            <input
              className="form-input"
              required
              placeholder="Nombre de la vía"
              value={viaForm.nombre_via}
              onChange={(e) => setViaForm({ ...viaForm, nombre_via: e.target.value })}
            />
            <input
              className="form-input"
              required
              placeholder="Tipo de infraestructura"
              value={viaForm.tipo_infraestructura}
              onChange={(e) => setViaForm({ ...viaForm, tipo_infraestructura: e.target.value })}
            />
            <input
              className="form-input"
              required
              placeholder="Modos permitidos (ej: Peatonal, Bicicleta, Bus)"
              value={viaForm.modos_permitidos}
              onChange={(e) => setViaForm({ ...viaForm, modos_permitidos: e.target.value })}
            />
            <input
              className="form-input"
              required
              placeholder="Condición del terreno"
              value={viaForm.condicion_terreno}
              onChange={(e) => setViaForm({ ...viaForm, condicion_terreno: e.target.value })}
            />
            <div style={{ display: 'flex', gap: '14px', fontSize: '13px' }}>
              {[
                ['tridim_desnivel', 'Desnivel'],
                ['tridim_escalinata', 'Escalinata'],
                ['tridim_puente', 'Puente'],
              ].map(([field, label]) => (
                <label key={field} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <input
                    type="checkbox"
                    checked={viaForm[field]}
                    onChange={(e) => setViaForm({ ...viaForm, [field]: e.target.checked })}
                  />
                  {label}
                </label>
              ))}
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '6px' }}>
              <button type="button" className="btn-secondary" onClick={() => setShowViaModal(false)}>
                Cancelar
              </button>
              <button type="submit" className="btn-primary">
                Guardar Vía
              </button>
            </div>
          </form>
        </ModalSheet>
      )}
    </div>
  );
}