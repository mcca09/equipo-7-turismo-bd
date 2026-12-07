import { useCallback, useEffect, useState } from 'react';
import ConfirmModal from '../../../shared/components/ConfirmModal.jsx';
import DataTable from '../../../shared/components/DataTable.jsx';
import ModalSheet from '../../../shared/components/ModalSheet.jsx';
import NavIcon from '../../../shared/components/NavIcon.jsx';
import { useAuth } from '../../../shared/context/AuthContext.jsx';
import { territorioApi } from '../api/territorioApi.js';

export default function TerritorioPage({ notify }) {
  const { user } = useAuth();
  const isInstitucion = user?.tipo_usuario === 'Institucion';

  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 6, totalPages: 1, sortBy: 'nombre_estado', sortDir: 'asc' });
  const [query, setQuery] = useState('');
  const [estados, setEstados] = useState([]);
  const [municipios, setMunicipios] = useState([]);
  const [modalMunicipios, setModalMunicipios] = useState([]);
  const [estadoFiltro, setEstadoFiltro] = useState('');
  const [loading, setLoading] = useState(false);

  const [modalMode, setModalMode] = useState(null);
  const [form, setForm] = useState({
    id_estado: '',
    id_municipio: '',
    id_parroquia: '',
    nombre_estado: '',
    nombre_municipio_inicial: '',
    nombre_parroquia_inicial: '',
    nombre_municipio: '',
    nombre_parroquia: '',
    nombre_actual: '',
    nuevo_nombre: '',
  });
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const selectedEstadoObj = estados.find((e) => String(e.id_estado) === String(estadoFiltro));

  const loadCatalogs = useCallback(async () => {
    try {
      const [estRes, munRes] = await Promise.all([
        territorioApi.getEstados(),
        territorioApi.getMunicipios(estadoFiltro),
      ]);
      setEstados(estRes.data);
      setMunicipios(munRes.data);
    } catch (err) {
      notify(err.message, 'error');
    }
  }, [estadoFiltro, notify]);

  const loadTable = useCallback(async (opts = {}) => {
    setLoading(true);
    try {
      const res = await territorioApi.getCobertura({
        q: opts.q ?? query,
        id_estado: opts.id_estado ?? estadoFiltro,
        page: opts.page ?? meta.page,
        limit: opts.limit ?? meta.limit,
        sortBy: opts.sortBy ?? meta.sortBy,
        sortDir: opts.sortDir ?? meta.sortDir,
      });
      setRows(
        res.data.map((r, i) => ({
          ...r,
          _rowKey: `${r.id_estado}-${r.id_municipio}-${r.id_parroquia || i}`,
        }))
      );
      setMeta(res.meta);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [query, estadoFiltro, meta.page, meta.limit, meta.sortBy, meta.sortDir, notify]);

  useEffect(() => {
    loadCatalogs();
    loadTable({ page: 1 });
  }, [estadoFiltro, query]);

  const openModal = async (mode, row = null) => {
    setErrorMsg('');
    if (mode === 'estado') {
      setForm({ nombre_estado: '', nombre_municipio_inicial: '', nombre_parroquia_inicial: '' });
      setModalMode(mode);
      return;
    }

    if (mode === 'municipio') {
      const defaultEstId = estadoFiltro || (estados[0]?.id_estado ? String(estados[0].id_estado) : '');
      setForm({
        id_estado: defaultEstId,
        nombre_municipio: '',
        nombre_parroquia_inicial: '',
      });
      setModalMode(mode);
      return;
    }

    if (mode === 'parroquia') {
      const initialEstadoId = estadoFiltro || (estados[0]?.id_estado ? String(estados[0].id_estado) : '');
      setModalMode(mode);
      setForm({ id_estado: initialEstadoId, id_municipio: '', nombre_parroquia: '' });
      if (initialEstadoId) {
        try {
          const res = await territorioApi.getMunicipios(initialEstadoId);
          setModalMunicipios(res.data);
          setForm({
            id_estado: initialEstadoId,
            id_municipio: res.data[0]?.id_municipio ? String(res.data[0].id_municipio) : '',
            nombre_parroquia: '',
          });
        } catch (err) {
          setModalMunicipios([]);
          setErrorMsg(err.message);
        }
      } else {
        setModalMunicipios([]);
      }
      return;
    }

    if (mode === 'rename-mun' && row) {
      setForm({
        id_municipio: row.id_municipio,
        nombre_estado: row.nombre_estado,
        nombre_actual: row.nombre_municipio,
        nuevo_nombre: row.nombre_municipio,
      });
      setModalMode(mode);
      return;
    }

    if (mode === 'rename-par' && row) {
      setForm({
        id_parroquia: row.id_parroquia,
        nombre_estado: row.nombre_estado,
        nombre_municipio: row.nombre_municipio,
        nombre_actual: row.nombre_parroquia,
        nuevo_nombre: row.nombre_parroquia,
      });
      setModalMode(mode);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSaving(true);
    try {
      if (modalMode === 'estado') {
        await territorioApi.crearEstado(form);
        notify('Estado, municipio y parroquia inicial registrados correctamente.');
      } else if (modalMode === 'municipio') {
        await territorioApi.crearMunicipio({
          id_estado: Number(form.id_estado),
          nombre_municipio: form.nombre_municipio,
          nombre_parroquia_inicial: form.nombre_parroquia_inicial,
        });
        notify('Municipio y parroquia inicial agregados correctamente.');
      } else if (modalMode === 'parroquia') {
        await territorioApi.crearParroquia({
          id_municipio: Number(form.id_municipio),
          nombre_parroquia: form.nombre_parroquia,
        });
        notify('Parroquia agregada correctamente.');
      } else if (modalMode === 'rename-mun') {
        await territorioApi.renombrarMunicipio(form.id_municipio, form.nuevo_nombre);
        notify('Nombre del municipio actualizado.');
      } else if (modalMode === 'rename-par') {
        await territorioApi.renombrarParroquia(form.id_parroquia, form.nuevo_nombre);
        notify('Nombre de la parroquia actualizado.');
      }
      setModalMode(null);
      await loadCatalogs();
      await loadTable({ page: 1 });
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSaving(false);
    }
  };

  const executeDelete = async () => {
    if (!confirmDelete) return;
    setDeleting(true);
    try {
      if (confirmDelete.type === 'parroquia') {
        await territorioApi.eliminarParroquia(confirmDelete.row.id_parroquia);
        notify(`Parroquia "${confirmDelete.row.nombre_parroquia}" eliminada.`);
      } else {
        await territorioApi.eliminarMunicipio(confirmDelete.row.id_municipio);
        notify(`Municipio "${confirmDelete.row.nombre_municipio}" eliminado.`);
      }
      setConfirmDelete(null);
      await loadCatalogs();
      await loadTable({ page: 1 });
    } catch (err) {
      notify(err.message, 'error');
      setConfirmDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const baseColumns = [
    { key: 'nombre_estado', label: 'Estado', sortable: true },
    { key: 'nombre_municipio', label: 'Municipio', sortable: true },
    {
      key: 'nombre_parroquia',
      label: 'Parroquia',
      sortable: true,
      render: (r) => r.nombre_parroquia || <span style={{ color: 'var(--text-400)' }}>Sin parroquias aún</span>,
    },
    {
      key: 'total_hitos_parroquia',
      label: 'Hitos',
      sortable: true,
      align: 'right',
      render: (r) => <span className="pill pill-green">{r.total_hitos_parroquia ?? 0}</span>,
    },
  ];

  const columns = isInstitucion
    ? [
        ...baseColumns,
        {
          key: 'acciones',
          label: 'Opciones',
          render: (r) => (
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              <button type="button" className="btn-sm" onClick={() => openModal('rename-mun', r)} title="Renombrar municipio">
                <NavIcon name="edit" size={13} />
                <span>Municipio</span>
              </button>
              {r.id_parroquia ? (
                <>
                  <button type="button" className="btn-sm" onClick={() => openModal('rename-par', r)} title="Renombrar parroquia">
                    <NavIcon name="edit" size={13} />
                    <span>Parroquia</span>
                  </button>
                  <button
                    type="button"
                    className="btn-danger-sm"
                    onClick={() => setConfirmDelete({ type: 'parroquia', row: r })}
                    title="Eliminar parroquia"
                  >
                    <NavIcon name="trash" size={13} />
                  </button>
                </>
              ) : null}
              <button
                type="button"
                className="btn-danger-sm"
                onClick={() => setConfirmDelete({ type: 'municipio', row: r })}
                title="Eliminar municipio"
              >
                <NavIcon name="trash" size={13} />
                <span>Mun.</span>
              </button>
            </div>
          ),
        },
      ]
    : baseColumns;

  return (
    <div>
      <div className="page-hero">
        <div className="hero-top-row">
          <div>
            <div className="hero-kicker">Organización geográfica</div>
            <h1 className="hero-title">Territorio Nacional</h1>
            <p className="hero-subtitle">
              Consulta los estados, municipios y parroquias donde operan los destinos turísticos.
            </p>
          </div>
          {isInstitucion && (
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button type="button" className="btn-accent" onClick={() => openModal('estado')}>
                <NavIcon name="plus" size={16} />
                <span>Estado</span>
              </button>
              <button type="button" className="btn-sm" onClick={() => openModal('municipio')}>
                <NavIcon name="plus" size={15} />
                <span>Municipio</span>
              </button>
              <button type="button" className="btn-sm" onClick={() => openModal('parroquia')}>
                <NavIcon name="plus" size={15} />
                <span>Parroquia</span>
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="page-pad">
        <div className="stats-strip">
          <div className="stat-card">
            <span className="stat-icon"><NavIcon name="map" size={19} /></span>
            <div>
              <div className="stat-value">{estados.length}</div>
              <div className="stat-label">Estados activos</div>
            </div>
          </div>
          <div className="stat-card">
            <span className="stat-icon"><NavIcon name="pin" size={19} /></span>
            <div>
              <div className="stat-value">{municipios.length}</div>
              <div className="stat-label">
                {selectedEstadoObj ? `Municipios en ${selectedEstadoObj.nombre_estado}` : 'Municipios totales'}
              </div>
            </div>
          </div>
          <div className="stat-card">
            <span className="stat-icon"><NavIcon name="landmark" size={19} /></span>
            <div>
              <div className="stat-value">{meta.total}</div>
              <div className="stat-label">Zonas en cobertura</div>
            </div>
          </div>
        </div>

        <div className="card">
          <DataTable
            columns={columns}
            rows={rows}
            meta={meta}
            loading={loading}
            searchValue={query}
            onSearchChange={setQuery}
            searchPlaceholder="Buscar por estado, municipio o parroquia..."
            onSort={(col) =>
              loadTable({
                sortBy: col,
                sortDir: meta.sortBy === col && meta.sortDir === 'asc' ? 'desc' : 'asc',
                page: 1,
              })
            }
            onPageChange={(p) => loadTable({ page: p })}
            onLimitChange={(l) => loadTable({ limit: l, page: 1 })}
            extraToolbar={
              <select
                className="form-select"
                style={{ width: 'auto', padding: '9px 12px', fontSize: '13px' }}
                value={estadoFiltro}
                onChange={(e) => setEstadoFiltro(e.target.value)}
                aria-label="Filtrar por estado"
              >
                <option value="">Todos los estados</option>
                {estados.map((e) => (
                  <option key={e.id_estado} value={String(e.id_estado)}>
                    {e.nombre_estado} ({e.total_municipios} mun.)
                  </option>
                ))}
              </select>
            }
          />
        </div>
      </div>

      {modalMode && (
        <ModalSheet
          title={
            modalMode === 'estado'
              ? 'Nuevo estado'
              : modalMode === 'municipio'
              ? 'Nuevo municipio'
              : modalMode === 'parroquia'
              ? 'Nueva parroquia'
              : 'Cambiar nombre'
          }
          subtitle={
            modalMode === 'estado'
              ? 'Cada estado nuevo debe incluir al menos un municipio inicial.'
              : ''
          }
          onClose={() => setModalMode(null)}
        >
          <form onSubmit={handleSubmit}>
            {errorMsg && (
              <div className="alert-error" style={{ marginBottom: '12px' }}>
                <NavIcon name="alert" size={18} />
                <span>{errorMsg}</span>
              </div>
            )}

            {modalMode === 'estado' && (
              <>
                <div className="form-group">
                  <label className="form-label">Nombre del estado</label>
                  <input type="text" className="form-input" required value={form.nombre_estado} onChange={(e) => setForm({ ...form, nombre_estado: e.target.value })} placeholder="Ej. Falcón" />
                </div>
                <div className="form-group">
                  <label className="form-label">Municipio inicial (obligatorio)</label>
                  <input type="text" className="form-input" required value={form.nombre_municipio_inicial} onChange={(e) => setForm({ ...form, nombre_municipio_inicial: e.target.value })} placeholder="Ej. Miranda" />
                </div>
                <div className="form-group">
                  <label className="form-label">Parroquia inicial (obligatoria)</label>
                  <input type="text" className="form-input" required value={form.nombre_parroquia_inicial} onChange={(e) => setForm({ ...form, nombre_parroquia_inicial: e.target.value })} placeholder="Ej. Santa Ana" />
                </div>
              </>
            )}

            {modalMode === 'municipio' && (
              <>
                <div className="form-group">
                  <label className="form-label">Estado al que pertenece</label>
                  <select className="form-select" value={form.id_estado} onChange={(e) => setForm({ ...form, id_estado: e.target.value })}>
                    {estados.map((e) => <option key={e.id_estado} value={String(e.id_estado)}>{e.nombre_estado}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Nombre del municipio</label>
                  <input type="text" className="form-input" required value={form.nombre_municipio} onChange={(e) => setForm({ ...form, nombre_municipio: e.target.value })} placeholder="Ej. Guaicaipuro" />
                </div>
                <div className="form-group">
                  <label className="form-label">Parroquia inicial (obligatoria)</label>
                  <input type="text" className="form-input" required value={form.nombre_parroquia_inicial} onChange={(e) => setForm({ ...form, nombre_parroquia_inicial: e.target.value })} placeholder="Ej. Los Teques" />
                </div>
              </>
            )}

            {modalMode === 'parroquia' && (
              <>
                <div className="form-group">
                  <label className="form-label">Estado</label>
                  <select
                    className="form-select"
                    value={form.id_estado}
                    onChange={async (e) => {
                      const estId = e.target.value;
                      setForm({ ...form, id_estado: estId, id_municipio: '' });
                      try {
                        const res = await territorioApi.getMunicipios(estId);
                        setModalMunicipios(res.data);
                        setForm((prev) => ({
                          ...prev,
                          id_estado: estId,
                          id_municipio: res.data[0]?.id_municipio ? String(res.data[0].id_municipio) : '',
                        }));
                      } catch (err) {
                        setModalMunicipios([]);
                        setErrorMsg(err.message);
                      }
                    }}
                  >
                    {estados.map((e) => <option key={e.id_estado} value={String(e.id_estado)}>{e.nombre_estado}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Municipio</label>
                  <select
                    className="form-select"
                    required
                    value={form.id_municipio}
                    onChange={(e) => setForm({ ...form, id_municipio: e.target.value })}
                    disabled={modalMunicipios.length === 0}
                  >
                    {modalMunicipios.length === 0 ? (
                      <option value="">Sin municipios disponibles en este estado</option>
                    ) : (
                      modalMunicipios.map((m) => (
                        <option key={m.id_municipio} value={String(m.id_municipio)}>
                          {m.nombre_municipio}
                        </option>
                      ))
                    )}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Nombre de la parroquia</label>
                  <input type="text" className="form-input" required value={form.nombre_parroquia} onChange={(e) => setForm({ ...form, nombre_parroquia: e.target.value })} />
                </div>
              </>
            )}

            {(modalMode === 'rename-mun' || modalMode === 'rename-par') && (
              <>
                <p style={{ fontSize: '13px', color: 'var(--text-500)', marginBottom: '12px' }}>
                  Nombre actual: <strong>{form.nombre_actual}</strong> (
                  {modalMode === 'rename-par' ? `${form.nombre_municipio}, ${form.nombre_estado}` : form.nombre_estado})
                </p>
                <div className="form-group">
                  <label className="form-label">Nuevo nombre</label>
                  <input type="text" className="form-input" required value={form.nuevo_nombre} onChange={(e) => setForm({ ...form, nuevo_nombre: e.target.value })} />
                </div>
              </>
            )}

            <div className="form-row-2">
              <button type="button" className="btn-outline" onClick={() => setModalMode(null)}>Cancelar</button>
              <button
                type="submit"
                className="btn-primary"
                disabled={saving || (modalMode === 'parroquia' && !form.id_municipio)}
              >
                {saving ? 'Guardando...' : 'Guardar'}
              </button>
            </div>
          </form>
        </ModalSheet>
      )}

      {confirmDelete && (
        <ConfirmModal
          title={confirmDelete.type === 'parroquia' ? 'Eliminar parroquia' : 'Eliminar municipio'}
          message={
            confirmDelete.type === 'parroquia'
              ? Number(confirmDelete.row.total_hitos_parroquia || 0) > 0
                ? `La parroquia "${confirmDelete.row.nombre_parroquia}" tiene ${confirmDelete.row.total_hitos_parroquia} hito(s) turístico(s) asociado(s), por lo que la base de datos impedirá eliminarla hasta desvincularlos.`
                : `¿Seguro que deseas eliminar la parroquia "${confirmDelete.row.nombre_parroquia}"? Solo es posible si no tiene hitos asociados y no es la única parroquia del municipio.`
              : `¿Seguro que deseas eliminar el municipio "${confirmDelete.row.nombre_municipio}" junto con sus parroquias? Solo es posible si no tiene hitos turísticos ni guías asignados y no es el último municipio del estado.`
          }
          confirmLabel="Sí, eliminar"
          loading={deleting}
          onConfirm={executeDelete}
          onClose={() => setConfirmDelete(null)}
        />
      )}
    </div>
  );
}
