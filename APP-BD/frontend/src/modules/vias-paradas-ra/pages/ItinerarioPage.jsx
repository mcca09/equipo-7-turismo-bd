import { useCallback, useEffect, useState } from 'react';
import DataTable from '../../../shared/components/DataTable.jsx';
import ModalSheet from '../../../shared/components/ModalSheet.jsx';
import { useAuth } from '../../../shared/context/AuthContext.jsx';
import {
  cancelarItinerariosVencidos,
  createItinerario,
  deleteItinerario,
  listItinerarios,
  updateEstadoItinerario,
} from '../api/viasParadasRaApi.js';

export default function ItinerarioPage() {
  const { user } = useAuth();
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: 6, total: 0, totalPages: 1, sortBy: 'cod_itinerario', sortDir: 'asc' });
  const [search, setSearch] = useState('');
  const [estadoFiltro, setEstadoFiltro] = useState('');
  const [loading, setLoading] = useState(false);

  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    id_visitante: String(user?.id_usuario || 1),
    f_hora_inicio: new Date().toISOString().slice(0, 16),
    f_hora_fin: new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 16),
    estado_recorrido: 'En proceso',
  });

  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const fetchItinerarios = useCallback(async (overrides = {}) => {
    setLoading(true);
    setError('');
    try {
      const res = await listItinerarios({
        page: overrides.page ?? meta.page,
        limit: overrides.limit ?? meta.limit,
        sortBy: overrides.sortBy ?? meta.sortBy,
        sortDir: overrides.sortDir ?? meta.sortDir,
        search: overrides.search !== undefined ? overrides.search : search,
        estado_recorrido: overrides.estado_recorrido !== undefined ? overrides.estado_recorrido : estadoFiltro,
      });
      setRows(res.data || []);
      if (res.meta) setMeta(res.meta);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [meta.page, meta.limit, meta.sortBy, meta.sortDir, search, estadoFiltro]);

  useEffect(() => {
    fetchItinerarios({ page: 1 });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSort = (col) => {
    const nextDir = meta.sortBy === col && meta.sortDir === 'asc' ? 'desc' : 'asc';
    fetchItinerarios({ sortBy: col, sortDir: nextDir, page: 1 });
  };

  const handleCancelarVencidos = async () => {
    setError('');
    setFeedback('');
    try {
      const res = await cancelarItinerariosVencidos();
      setFeedback(`Cursor FOR UPDATE ejecutado: ${res.data?.total_cancelados ?? 0} itinerario(s) vencido(s) cancelado(s).`);
      fetchItinerarios();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    try {
      const res = await createItinerario({
        id_visitante: Number(form.id_visitante),
        f_hora_inicio: form.f_hora_inicio,
        f_hora_fin: form.f_hora_fin,
        estado_recorrido: form.estado_recorrido,
      });
      setFeedback(`Itinerario ${res.data?.cod_itinerario || ''} creado correctamente.`);
      setShowCreate(false);
      fetchItinerarios();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCambiarEstado = async (cod, nuevoEstado) => {
    setError('');
    setFeedback('');
    try {
      await updateEstadoItinerario(cod, nuevoEstado);
      setFeedback(`Estado del itinerario ${cod} actualizado a "${nuevoEstado}".`);
      fetchItinerarios();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (cod) => {
    if (!window.confirm(`¿Eliminar el itinerario ${cod}?`)) return;
    setError('');
    setFeedback('');
    try {
      await deleteItinerario(cod);
      setFeedback(`Itinerario ${cod} eliminado.`);
      fetchItinerarios();
    } catch (err) {
      setError(err.message);
    }
  };

  const columns = [
    { key: 'cod_itinerario', label: 'Código', sortable: true },
    { key: 'visitante_nombre', label: 'Visitante', sortable: true },
    {
      key: 'estado_recorrido',
      label: 'Estado',
      sortable: true,
      render: (r) => (
        <span
          style={{
            padding: '2px 8px',
            borderRadius: '999px',
            fontSize: '12px',
            fontWeight: 600,
            background: r.estado_recorrido === 'Completado' ? '#dcfce7' : r.estado_recorrido === 'En proceso' ? '#dbeafe' : '#fee2e2',
            color: r.estado_recorrido === 'Completado' ? '#166534' : r.estado_recorrido === 'En proceso' ? '#1e40af' : '#991b1b',
          }}
        >
          {r.estado_recorrido}
        </span>
      ),
    },
    { key: 'total_hitos_visitados', label: 'Hitos', sortable: true, align: 'center' },
    { key: 'secuencia_hitos', label: 'Secuencia de Visita' },
    {
      key: 'acciones',
      label: 'Acciones',
      align: 'right',
      render: (r) => (
        <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
          {r.estado_recorrido === 'En proceso' && (
            <button
              type="button"
              className="btn-secondary"
              style={{ padding: '4px 10px', fontSize: '12px' }}
              onClick={() => handleCambiarEstado(r.cod_itinerario, 'Completado')}
            >
              Completar
            </button>
          )}
          <button
            type="button"
            className="btn-danger"
            style={{ padding: '4px 10px', fontSize: '12px' }}
            onClick={() => handleDelete(r.cod_itinerario)}
          >
            Eliminar
          </button>
        </div>
      ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '20px', fontWeight: 700 }}>Itinerarios de Visitantes</h1>
          <p style={{ fontSize: '13px', color: 'var(--text-500)' }}>
            Planificación de recorridos, secuencia de hitos y mantenimiento automático mediante cursor FOR UPDATE.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button type="button" className="btn-secondary" onClick={handleCancelarVencidos}>
            Cancelar Vencidos (Cursor)
          </button>
          <button type="button" className="btn-primary" onClick={() => setShowCreate(true)}>
            + Nuevo Itinerario
          </button>
        </div>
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

      <DataTable
        columns={columns}
        rows={rows.map((r) => ({ ...r, _rowKey: r.cod_itinerario }))}
        meta={meta}
        loading={loading}
        searchValue={search}
        searchPlaceholder="Buscar por código o visitante..."
        onSearchChange={(val) => {
          setSearch(val);
          fetchItinerarios({ search: val, page: 1 });
        }}
        onSort={handleSort}
        onPageChange={(page) => fetchItinerarios({ page })}
        onLimitChange={(limit) => fetchItinerarios({ limit, page: 1 })}
        extraToolbar={
          <select
            className="form-select"
            style={{ width: 'auto' }}
            value={estadoFiltro}
            onChange={(e) => {
              setEstadoFiltro(e.target.value);
              fetchItinerarios({ estado_recorrido: e.target.value, page: 1 });
            }}
          >
            <option value="">Todos los estados</option>
            <option value="En proceso">En proceso</option>
            <option value="Completado">Completado</option>
            <option value="Cancelado">Cancelado</option>
          </select>
        }
      />

      {showCreate && (
        <ModalSheet
          title="Crear Nuevo Itinerario"
          subtitle="Validado por Regla LPO 4.4.4 (f_hora_fin > f_hora_inicio)"
          onClose={() => setShowCreate(false)}
        >
          <form onSubmit={handleCreate} style={{ display: 'grid', gap: '10px' }}>
            <input
              className="form-input"
              type="number"
              required
              placeholder="ID del Visitante"
              value={form.id_visitante}
              onChange={(e) => setForm({ ...form, id_visitante: e.target.value })}
            />
            <label style={{ fontSize: '12.5px', color: 'var(--text-500)' }}>
              Inicio del recorrido
              <input
                className="form-input"
                type="datetime-local"
                required
                value={form.f_hora_inicio}
                onChange={(e) => setForm({ ...form, f_hora_inicio: e.target.value })}
              />
            </label>
            <label style={{ fontSize: '12.5px', color: 'var(--text-500)' }}>
              Fin estimado del recorrido
              <input
                className="form-input"
                type="datetime-local"
                required
                value={form.f_hora_fin}
                onChange={(e) => setForm({ ...form, f_hora_fin: e.target.value })}
              />
            </label>
            <select
              className="form-select"
              value={form.estado_recorrido}
              onChange={(e) => setForm({ ...form, estado_recorrido: e.target.value })}
            >
              <option value="En proceso">En proceso</option>
              <option value="Completado">Completado</option>
              <option value="Cancelado">Cancelado</option>
            </select>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '6px' }}>
              <button type="button" className="btn-secondary" onClick={() => setShowCreate(false)}>Cancelar</button>
              <button type="submit" className="btn-primary">Crear Itinerario</button>
            </div>
          </form>
        </ModalSheet>
      )}
    </div>
  );
}