import { useCallback, useEffect, useMemo, useState } from 'react';
import DataTable from '../../../shared/components/DataTable.jsx';
import ModalSheet from '../../../shared/components/ModalSheet.jsx';
import NavIcon from '../../../shared/components/NavIcon.jsx';
import { useAuth } from '../../../shared/context/AuthContext.jsx';
import { rutasPromocionesApi } from '../api/rutasPromocionesApi.js';

const MODALIDADES = ['A pie', 'Bicicleta', 'Transporte público', 'Adaptado'];
const CATEGORIAS = ['cultural', 'historica', 'natural', 'gastronomica', 'urbana', 'patrimonial', 'ecologica'];

function formatDuracion(min) {
  const n = Number(min || 0);
  const h = Math.floor(n / 60);
  const m = n % 60;
  if (h <= 0) return `${m}m`;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export default function RutasPage({ notify }) {
  const { user } = useAuth();
  const [tab, setTab] = useState('catalogo');
  const [catalogos, setCatalogos] = useState({ estados: [], municipios: [], hitos: [], guias: [] });

  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 6, totalPages: 1, sortBy: 'nombre_ruta', sortDir: 'asc' });
  const [loading, setLoading] = useState(false);

  const [q, setQ] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('');
  const [filtroTipo, setFiltroTipo] = useState('');
  const [filtroAccesible, setFiltroAccesible] = useState(false);

  const [selectedRuta, setSelectedRuta] = useState(null);
  const [editingId, setEditingId] = useState(null);

  const [form, setForm] = useState({
    nombre_ruta: '',
    id_estado: '',
    id_municipio_origen: '',
    tipo_ruta: user?.tipo_usuario === 'Visitante' ? 'Dinámica' : 'Fija',
    nivel_dificultad: 2,
    duracion_estimada: 120,
    mejor_horario_inicio: '08:30',
    modalidad_preferida: 'A pie',
    es_accesible: false,
    categorias: ['cultural'],
    hitos_ids: [],
    guias_ids: [],
  });
  const [hitoPicker, setHitoPicker] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const [recFilters, setRecFilters] = useState({ tiempo_max: 240, solo_accesible: false, categoria: '', id_estado: '' });
  const [recomendadas, setRecomendadas] = useState([]);
  const [loadingRec, setLoadingRec] = useState(false);

  const loadCatalogos = useCallback(async () => {
    try {
      const res = await rutasPromocionesApi.catalogos();
      setCatalogos(res.data || { estados: [], municipios: [], hitos: [], guias: [] });
    } catch (err) {
      notify(err.message, 'error');
    }
  }, [notify]);

  const loadRutas = useCallback(
    async (overrides = {}) => {
      setLoading(true);
      try {
        const res = await rutasPromocionesApi.listarRutas({
          q: overrides.q ?? q,
          id_estado: overrides.id_estado ?? filtroEstado,
          tipo_ruta: overrides.tipo_ruta ?? filtroTipo,
          solo_accesible: (overrides.solo_accesible ?? filtroAccesible) ? 'true' : '',
          page: overrides.page ?? meta.page,
          limit: overrides.limit ?? meta.limit,
          sortBy: overrides.sortBy ?? meta.sortBy,
          sortDir: overrides.sortDir ?? meta.sortDir,
        });
        setRows(res.data.map((r) => ({ ...r, _rowKey: String(r.id_ruta) })));
        setMeta(res.meta);
      } catch (err) {
        notify(err.message, 'error');
      } finally {
        setLoading(false);
      }
    },
    [q, filtroEstado, filtroTipo, filtroAccesible, meta.page, meta.limit, meta.sortBy, meta.sortDir, notify]
  );

  useEffect(() => {
    loadCatalogos();
  }, [loadCatalogos]);

  useEffect(() => {
    loadRutas({ page: 1 });
  }, [q, filtroEstado, filtroTipo, filtroAccesible]);

  const municipiosForm = useMemo(() => {
    if (!form.id_estado) return catalogos.municipios;
    return catalogos.municipios.filter((m) => String(m.id_estado) === String(form.id_estado));
  }, [catalogos.municipios, form.id_estado]);

  const hitosSeleccionados = useMemo(
    () => form.hitos_ids.map((id) => catalogos.hitos.find((h) => h.id_hito === id)).filter(Boolean),
    [form.hitos_ids, catalogos.hitos]
  );

  const hitosDisponiblesAgregar = useMemo(
    () => catalogos.hitos.filter((h) => !form.hitos_ids.includes(h.id_hito)),
    [catalogos.hitos, form.hitos_ids]
  );

  const openDetail = async (row) => {
    try {
      const res = await rutasPromocionesApi.detalleRuta(row.id_ruta);
      setSelectedRuta(res.data);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setFormError('');
    setHitoPicker('');
    setForm({
      nombre_ruta: '',
      id_estado: '',
      id_municipio_origen: '',
      tipo_ruta: user?.tipo_usuario === 'Visitante' ? 'Dinámica' : 'Fija',
      nivel_dificultad: 2,
      duracion_estimada: 120,
      mejor_horario_inicio: '08:30',
      modalidad_preferida: 'A pie',
      es_accesible: false,
      categorias: ['cultural'],
      hitos_ids: [],
      guias_ids: [],
    });
  };

  const startEdit = (ruta) => {
    setEditingId(ruta.id_ruta);
    setFormError('');
    setForm({
      nombre_ruta: ruta.nombre_ruta,
      id_estado: String(ruta.id_estado),
      id_municipio_origen: String(ruta.id_municipio_origen),
      tipo_ruta: ruta.tipo_ruta,
      nivel_dificultad: Number(ruta.nivel_dificultad),
      duracion_estimada: Number(ruta.duracion_estimada),
      mejor_horario_inicio: String(ruta.mejor_horario_inicio || '08:30').slice(0, 5),
      modalidad_preferida: ruta.modalidad_preferida || 'A pie',
      es_accesible: Boolean(ruta.es_accesible),
      categorias: ruta.categorias_lista?.length ? ruta.categorias_lista : ['cultural'],
      hitos_ids: (ruta.hitos || []).map((h) => h.id_hito),
      guias_ids: (ruta.guias || []).map((g) => g.id_usuario),
    });
    setSelectedRuta(null);
    setTab('creador');
  };

  const toggleCategory = (cat) => {
    setForm((prev) => {
      const exists = prev.categorias.includes(cat);
      const next = exists ? prev.categorias.filter((c) => c !== cat) : [...prev.categorias, cat];
      return { ...prev, categorias: next };
    });
  };

  const addHito = () => {
    const id = Number(hitoPicker);
    if (!id || form.hitos_ids.includes(id)) return;
    setForm((prev) => ({ ...prev, hitos_ids: [...prev.hitos_ids, id] }));
    setHitoPicker('');
  };

  const moveHito = (idx, delta) => {
    const target = idx + delta;
    if (target < 0 || target >= form.hitos_ids.length) return;
    const copy = [...form.hitos_ids];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    setForm((prev) => ({ ...prev, hitos_ids: copy }));
  };

  const removeHito = (id) => {
    setForm((prev) => ({ ...prev, hitos_ids: prev.hitos_ids.filter((x) => x !== id) }));
  };

  const toggleGuia = (idGuia) => {
    setForm((prev) => {
      const exists = prev.guias_ids.includes(idGuia);
      return {
        ...prev,
        guias_ids: exists ? prev.guias_ids.filter((g) => g !== idGuia) : [...prev.guias_ids, idGuia],
      };
    });
  };

  const handleSubmitRuta = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      const payload = {
        ...form,
        id_municipio_origen: Number(form.id_municipio_origen),
        nivel_dificultad: Number(form.nivel_dificultad),
        duracion_estimada: Number(form.duracion_estimada),
      };
      if (editingId) {
        await rutasPromocionesApi.actualizarRuta(editingId, payload);
        notify('Ruta turística actualizada correctamente.');
      } else {
        await rutasPromocionesApi.crearRuta(payload);
        notify('Ruta turística registrada en PostgreSQL.');
      }
      resetForm();
      setTab('catalogo');
      loadRutas({ page: 1 });
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRuta = async (ruta) => {
    try {
      await rutasPromocionesApi.eliminarRuta(ruta.id_ruta);
      notify(`Ruta "${ruta.nombre_ruta}" eliminada.`);
      setSelectedRuta(null);
      loadRutas({ page: 1 });
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const runRecomendador = async () => {
    setLoadingRec(true);
    try {
      const res = await rutasPromocionesApi.recomendarRutas({
        tiempo_max: recFilters.tiempo_max,
        solo_accesible: recFilters.solo_accesible ? 'true' : '',
        categoria: recFilters.categoria,
        id_estado: recFilters.id_estado,
      });
      setRecomendadas(res.data || []);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoadingRec(false);
    }
  };

  const canCreate = ['Visitante', 'Guia', 'Institucion'].includes(user?.tipo_usuario);

  const columns = [
    {
      key: 'nombre_ruta',
      label: 'Ruta',
      sortable: true,
      render: (r) => (
        <div>
          <strong style={{ color: 'var(--text-900)' }}>{r.nombre_ruta}</strong>
          <div style={{ fontSize: '11.5px', color: 'var(--text-500)' }}>
            {r.nombre_municipio_origen}, {r.nombre_estado}
          </div>
        </div>
      ),
    },
    {
      key: 'tipo_ruta',
      label: 'Tipo',
      sortable: true,
      render: (r) => (
        <span className={`pill ${r.tipo_ruta === 'Dinámica' ? 'pill-amber' : 'pill-green'}`}>
          {r.tipo_ruta}
        </span>
      ),
    },
    {
      key: 'duracion_estimada',
      label: 'Duración',
      sortable: true,
      render: (r) => `${formatDuracion(r.duracion_estimada)} · ${r.dificultad_etiqueta}`,
    },
    {
      key: 'total_hitos',
      label: 'Hitos',
      sortable: true,
      align: 'center',
    },
    {
      key: 'rating_promedio',
      label: 'Rating',
      sortable: true,
      align: 'right',
      render: (r) => (
        <span className="rp-stars">
          {Number(r.rating_promedio) > 0 ? `★ ${Number(r.rating_promedio).toFixed(1)}` : '—'}
        </span>
      ),
    },
  ];

  return (
    <div>
      <section className="page-hero">
        <div className="hero-top-row">
          <div>
            <div className="hero-kicker">RUTAS VENEZUELA · PLANIFICACIÓN TERRITORIAL</div>
            <h1 className="hero-title">Creador de Rutas Dinámicas</h1>
            <p className="hero-subtitle">
              Diseña itinerarios ordenados por secuencia de hitos, modalidad y guía certificado.
            </p>
          </div>
          {canCreate && (
            <button
              type="button"
              className="btn-accent"
              onClick={() => {
                resetForm();
                setTab('creador');
              }}
            >
              <NavIcon name="plus" size={16} />
              <span>Nueva ruta</span>
            </button>
          )}
        </div>
      </section>

      <div className="page-pad">
        <div className="segmented-control">
          <button type="button" className={`segment-btn ${tab === 'catalogo' ? 'active' : ''}`} onClick={() => setTab('catalogo')}>
            <NavIcon name="list" size={15} />
            <span>Catálogo</span>
          </button>
          {canCreate && (
            <button type="button" className={`segment-btn ${tab === 'creador' ? 'active' : ''}`} onClick={() => setTab('creador')}>
              <NavIcon name="route" size={15} />
              <span>{editingId ? 'Editar Ruta' : 'Creador'}</span>
            </button>
          )}
          <button
            type="button"
            className={`segment-btn ${tab === 'recomendador' ? 'active' : ''}`}
            onClick={() => {
              setTab('recomendador');
              runRecomendador();
            }}
          >
            <NavIcon name="compass" size={15} />
            <span>Recomendador</span>
          </button>
        </div>

        {tab === 'catalogo' && (
          <div className="card">
            <DataTable
              columns={columns}
              rows={rows}
              meta={meta}
              loading={loading}
              searchValue={q}
              onSearchChange={setQ}
              searchPlaceholder="Buscar ruta, municipio, categoría o hito..."
              onSort={(col) =>
                loadRutas({ sortBy: col, sortDir: meta.sortBy === col && meta.sortDir === 'asc' ? 'desc' : 'asc', page: 1 })
              }
              onPageChange={(p) => loadRutas({ page: p })}
              onLimitChange={(l) => loadRutas({ limit: l, page: 1 })}
              onRowClick={openDetail}
              extraToolbar={
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                  <select className="form-select" style={{ width: 'auto' }} value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)}>
                    <option value="">Todos los estados</option>
                    {catalogos.estados.map((e) => (
                      <option key={e.id_estado} value={e.id_estado}>{e.nombre_estado}</option>
                    ))}
                  </select>
                  <select className="form-select" style={{ width: 'auto' }} value={filtroTipo} onChange={(e) => setFiltroTipo(e.target.value)}>
                    <option value="">Fijas y Dinámicas</option>
                    <option value="Fija">Solo Fijas</option>
                    <option value="Dinámica">Solo Dinámicas</option>
                  </select>
                  <button
                    type="button"
                    className={`filter-chip ${filtroAccesible ? 'active' : ''}`}
                    onClick={() => setFiltroAccesible((v) => !v)}
                  >
                    <NavIcon name="accessibility" size={14} />
                    <span>Accesible</span>
                  </button>
                </div>
              }
            />
          </div>
        )}

        {tab === 'creador' && canCreate && (
          <form onSubmit={handleSubmitRuta} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {formError && <div className="alert-error">{formError}</div>}

            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="eyebrow">{editingId ? `Editando Ruta #${editingId}` : 'Datos del Itinerario'}</span>
                <span className={`pill ${form.tipo_ruta === 'Dinámica' ? 'pill-amber' : 'pill-green'}`}>
                  Ruta {form.tipo_ruta}
                </span>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Nombre de la Ruta</label>
                <input
                  className="form-input"
                  value={form.nombre_ruta}
                  onChange={(e) => setForm((p) => ({ ...p, nombre_ruta: e.target.value }))}
                  placeholder="Ej. Ruta del Cacao y Patrimonio"
                  required
                />
              </div>

              <div className="form-row-2">
                <div>
                  <label className="form-label">Estado de Origen</label>
                  <select
                    className="form-select"
                    value={form.id_estado}
                    disabled={Boolean(editingId)}
                    onChange={(e) => setForm((p) => ({ ...p, id_estado: e.target.value, id_municipio_origen: '' }))}
                    required
                  >
                    <option value="">Seleccionar estado...</option>
                    {catalogos.estados.map((e) => (
                      <option key={e.id_estado} value={e.id_estado}>{e.nombre_estado}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="form-label">Municipio de Origen</label>
                  <select
                    className="form-select"
                    value={form.id_municipio_origen}
                    disabled={Boolean(editingId)}
                    onChange={(e) => setForm((p) => ({ ...p, id_municipio_origen: e.target.value }))}
                    required
                  >
                    <option value="">Seleccionar municipio...</option>
                    {municipiosForm.map((m) => (
                      <option key={m.id_municipio} value={m.id_municipio}>{m.nombre_municipio}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-row-3">
                <div>
                  <label className="form-label">Duración (min)</label>
                  <input
                    type="number"
                    min="10"
                    className="form-input"
                    value={form.duracion_estimada}
                    onChange={(e) => setForm((p) => ({ ...p, duracion_estimada: e.target.value }))}
                    required
                  />
                </div>
                <div>
                  <label className="form-label">Mejor Inicio</label>
                  <input
                    type="time"
                    className="form-input"
                    value={form.mejor_horario_inicio}
                    onChange={(e) => setForm((p) => ({ ...p, mejor_horario_inicio: e.target.value }))}
                    required
                  />
                </div>
                <div>
                  <label className="form-label">Dificultad (1-5)</label>
                  <select
                    className="form-select"
                    value={form.nivel_dificultad}
                    onChange={(e) => setForm((p) => ({ ...p, nivel_dificultad: Number(e.target.value) }))}
                  >
                    <option value={1}>1 - Muy baja</option>
                    <option value={2}>2 - Baja</option>
                    <option value={3}>3 - Moderada</option>
                    <option value={4}>4 - Alta</option>
                    <option value={5}>5 - Extrema</option>
                  </select>
                </div>
              </div>

              {user?.tipo_usuario !== 'Visitante' && !editingId && (
                <div>
                  <label className="form-label">Tipo de Ruta</label>
                  <select
                    className="form-select"
                    value={form.tipo_ruta}
                    onChange={(e) => setForm((p) => ({ ...p, tipo_ruta: e.target.value }))}
                  >
                    <option value="Fija">Fija (Curada oficial)</option>
                    <option value="Dinámica">Dinámica (Personalizada)</option>
                  </select>
                </div>
              )}

              <div>
                <label className="form-label">Categorías Temáticas</label>
                <div className="rp-badge-row">
                  {CATEGORIAS.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      className={`filter-chip ${form.categorias.includes(cat) ? 'active' : ''}`}
                      onClick={() => toggleCategory(cat)}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong>Secuencia de Hitos</strong>
                <span className="pill pill-green">Orden Continuo · {hitosSeleccionados.length} Hitos</span>
              </div>

              <div className="rp-seq-list">
                {hitosSeleccionados.map((h, idx) => (
                  <div key={h.id_hito} className="rp-seq-item">
                    <span className="rp-seq-num">{idx + 1}</span>
                    <div className="rp-seq-body">
                      <div className={`rp-seq-tag ${idx === hitosSeleccionados.length - 1 && idx > 0 ? 'destino' : ''}`}>
                        {idx === 0 ? 'ORIGEN' : idx === hitosSeleccionados.length - 1 ? 'DESTINO' : 'INTERMEDIO'} · {h.altitud}m
                      </div>
                      <div className="rp-seq-name">{h.nombre_hito}</div>
                      <div className="rp-seq-sub">
                        Parroquia {h.nombre_parroquia} · Lat {Number(h.latitud).toFixed(2)}, Lon {Number(h.longitud).toFixed(2)}
                      </div>
                    </div>
                    <div className="rp-seq-actions">
                      <button type="button" className="btn-sm" onClick={() => moveHito(idx, -1)} disabled={idx === 0}>↑</button>
                      <button type="button" className="btn-sm" onClick={() => moveHito(idx, 1)} disabled={idx === hitosSeleccionados.length - 1}>↓</button>
                      <button type="button" className="btn-danger-sm" onClick={() => removeHito(h.id_hito)}>×</button>
                    </div>
                  </div>
                ))}
              </div>

              <div style={{ display: 'flex', gap: '8px' }}>
                <select className="form-select" value={hitoPicker} onChange={(e) => setHitoPicker(e.target.value)}>
                  <option value="">Seleccionar hito para agregar a la secuencia...</option>
                  {hitosDisponiblesAgregar.map((h) => (
                    <option key={h.id_hito} value={h.id_hito}>
                      {h.nombre_hito} ({h.nombre_municipio}, {h.nombre_estado})
                    </option>
                  ))}
                </select>
                <button type="button" className="btn-sm solid" onClick={addHito} disabled={!hitoPicker}>
                  + Agregar
                </button>
              </div>
            </div>

            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <strong>Modalidad de Desplazamiento y Accesibilidad</strong>
              <div className="rp-mode-grid">
                {MODALIDADES.map((mod) => (
                  <button
                    key={mod}
                    type="button"
                    className={`rp-mode-btn ${form.modalidad_preferida === mod ? 'active' : ''}`}
                    onClick={() => setForm((p) => ({ ...p, modalidad_preferida: mod, es_accesible: mod === 'Adaptado' ? true : p.es_accesible }))}
                  >
                    {mod}
                  </button>
                ))}
              </div>
              <label className="check-item">
                <input
                  type="checkbox"
                  checked={form.es_accesible}
                  onChange={(e) => setForm((p) => ({ ...p, es_accesible: e.target.checked }))}
                />
                <span>Adecuada para movilidad reducida / acceso inclusivo</span>
              </label>
            </div>

            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <strong>Guías Locales Adscritos</strong>
              {catalogos.guias.map((g) => (
                <label key={g.id_usuario} className="rp-seq-item" style={{ cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={form.guias_ids.includes(g.id_usuario)}
                    onChange={() => toggleGuia(g.id_usuario)}
                  />
                  <div className="rp-seq-body">
                    <div className="rp-seq-name">{g.acreditacion_oficial}</div>
                    <div className="rp-seq-sub">
                      {g.nro_rtn} · {g.cod_licencia} · {g.nombre_municipio} · {Number(g.tarifa_hora).toFixed(2)} VES/h
                    </div>
                  </div>
                </label>
              ))}
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? 'Guardando...' : editingId ? 'Actualizar Ruta' : `Guardar Ruta ${form.tipo_ruta}`}
              </button>
              {editingId && (
                <button type="button" className="btn-outline" onClick={resetForm}>
                  Cancelar
                </button>
              )}
            </div>
          </form>
        )}

        {tab === 'recomendador' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <strong>Recomendador Inteligente de Recorridos</strong>
              <div className="form-row-3">
                <div>
                  <label className="form-label">Tiempo disponible (min)</label>
                  <input
                    type="number"
                    min="30"
                    className="form-input"
                    value={recFilters.tiempo_max}
                    onChange={(e) => setRecFilters((p) => ({ ...p, tiempo_max: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="form-label">Categoría</label>
                  <select
                    className="form-select"
                    value={recFilters.categoria}
                    onChange={(e) => setRecFilters((p) => ({ ...p, categoria: e.target.value }))}
                  >
                    <option value="">Todas</option>
                    {CATEGORIAS.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="form-label">Estado</label>
                  <select
                    className="form-select"
                    value={recFilters.id_estado}
                    onChange={(e) => setRecFilters((p) => ({ ...p, id_estado: e.target.value }))}
                  >
                    <option value="">Todo el país</option>
                    {catalogos.estados.map((e) => <option key={e.id_estado} value={e.id_estado}>{e.nombre_estado}</option>)}
                  </select>
                </div>
              </div>
              <label className="check-item">
                <input
                  type="checkbox"
                  checked={recFilters.solo_accesible}
                  onChange={(e) => setRecFilters((p) => ({ ...p, solo_accesible: e.target.checked }))}
                />
                <span>Priorizar rutas adaptadas / accesibles (excluye incidencias críticas activas)</span>
              </label>
              <button type="button" className="btn-primary" onClick={runRecomendador} disabled={loadingRec}>
                {loadingRec ? 'Buscando itinerarios...' : 'Sugerir Rutas Óptimas'}
              </button>
            </div>

            <div className="cards-grid">
              {recomendadas.map((r) => (
                <div key={r.id_ruta} className="feature-card" onClick={() => openDetail(r)}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="pill pill-green">{r.tipo_ruta}</span>
                    <span className="rp-stars">★ {Number(r.rating_promedio || 0).toFixed(1)}</span>
                  </div>
                  <strong>{r.nombre_ruta}</strong>
                  <div style={{ fontSize: '12.5px', color: 'var(--text-500)' }}>
                    {r.nombre_municipio_origen}, {r.nombre_estado} · {formatDuracion(r.duracion_estimada)} · {r.dificultad_etiqueta}
                  </div>
                  <div className="rp-badge-row">
                    <span className="pill pill-gray">{r.modalidad_preferida}</span>
                    {r.es_accesible && <span className="pill pill-green">Accesible</span>}
                  </div>
                </div>
              ))}
              {!loadingRec && recomendadas.length === 0 && (
                <div className="card" style={{ color: 'var(--text-500)', textAlign: 'center' }}>
                  No hay rutas libres de incidencias críticas para esos parámetros.
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {selectedRuta && (
        <ModalSheet
          title={selectedRuta.nombre_ruta}
          subtitle={`${selectedRuta.nombre_estado} · Municipio ${selectedRuta.nombre_municipio_origen}`}
          onClose={() => setSelectedRuta(null)}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div className="rp-meta-trio">
              <div className="rp-meta-box">
                <div className="rp-meta-label">Duración Est.</div>
                <div className="rp-meta-val">{formatDuracion(selectedRuta.duracion_estimada)}</div>
              </div>
              <div className="rp-meta-box">
                <div className="rp-meta-label">Mejor Inicio</div>
                <div className="rp-meta-val">{String(selectedRuta.mejor_horario_inicio || '').slice(0, 5)}</div>
              </div>
              <div className="rp-meta-box">
                <div className="rp-meta-label">Dificultad</div>
                <div className="rp-meta-val">{selectedRuta.dificultad_etiqueta}</div>
              </div>
            </div>

            <div className="rp-origin-pill">
              <NavIcon name="pin" size={15} />
              <span>Modalidad: {selectedRuta.modalidad_preferida} · Categorías: {selectedRuta.categorias}</span>
            </div>

            <div>
              <div className="form-section-title">Secuencia de Hitos ({selectedRuta.hitos?.length || 0})</div>
              <div className="rp-seq-list">
                {(selectedRuta.hitos || []).map((h, i) => (
                  <div key={h.id_hito} className="rp-seq-item">
                    <span className="rp-seq-num">{h.orden_recorrido}</span>
                    <div className="rp-seq-body">
                      <div className="rp-seq-tag">
                        {i === 0 ? 'ORIGEN' : i === selectedRuta.hitos.length - 1 ? 'DESTINO' : 'INTERMEDIO'} · {h.estado_operativo}
                      </div>
                      <div className="rp-seq-name">{h.nombre_hito}</div>
                      <div className="rp-seq-sub">Parroquia {h.nombre_parroquia}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {selectedRuta.guias?.length > 0 && (
              <div>
                <div className="form-section-title">Guías Locales Adscritos</div>
                {selectedRuta.guias.map((g) => (
                  <div key={g.id_usuario} className="rp-seq-item" style={{ marginBottom: '6px' }}>
                    <div className="rp-seq-body">
                      <div className="rp-seq-name">{g.acreditacion_oficial}</div>
                      <div className="rp-seq-sub">{g.nro_rtn} · {g.idiomas_dominados} · {Number(g.tarifa_hora).toFixed(2)} VES/h</div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {(user?.tipo_usuario !== 'Comercio' &&
              (user?.tipo_usuario !== 'Visitante' ||
                (selectedRuta.tipo_ruta === 'Dinámica' && selectedRuta.id_usuario_creador === user?.id_usuario))) && (
              <div style={{ display: 'flex', gap: '8px', marginTop: '6px' }}>
                <button type="button" className="btn-outline" onClick={() => startEdit(selectedRuta)}>
                  <NavIcon name="edit" size={15} />
                  <span>Editar</span>
                </button>
                <button type="button" className="btn-danger-sm" onClick={() => handleDeleteRuta(selectedRuta)}>
                  <NavIcon name="trash" size={15} />
                  <span>Eliminar</span>
                </button>
              </div>
            )}
          </div>
        </ModalSheet>
      )}
    </div>
  );
}
