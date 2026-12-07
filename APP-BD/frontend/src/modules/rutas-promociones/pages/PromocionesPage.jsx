import { useCallback, useEffect, useState } from 'react';
import DataTable from '../../../shared/components/DataTable.jsx';
import ModalSheet from '../../../shared/components/ModalSheet.jsx';
import NavIcon from '../../../shared/components/NavIcon.jsx';
import { useAuth } from '../../../shared/context/AuthContext.jsx';
import { rutasPromocionesApi } from '../api/rutasPromocionesApi.js';

function fmtDate(val) {
  if (!val) return '—';
  return String(val).slice(0, 10);
}

export default function PromocionesPage({ notify }) {
  const { user } = useAuth();
  const [tab, setTab] = useState('promos');
  const [catalogos, setCatalogos] = useState({ hitos: [], guias: [], comercios: [] });
  const [rutasList, setRutasList] = useState([]);

  const [promos, setPromos] = useState([]);
  const [promoMeta, setPromoMeta] = useState({ total: 0, page: 1, limit: 6, totalPages: 1, sortBy: 'f_activacion', sortDir: 'desc' });
  const [qPromo, setQPromo] = useState('');
  const [filtroVigencia, setFiltroVigencia] = useState('');
  const [loadingPromos, setLoadingPromos] = useState(false);

  const [selectedPromo, setSelectedPromo] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showCanjeModal, setShowCanjeModal] = useState(false);
  const [canjeForm, setCanjeForm] = useState({ cant_personas: 1, codigo_promocional: '' });
  const [promoForm, setPromoForm] = useState({
    titulo: '',
    f_activacion: new Date().toISOString().slice(0, 10),
    f_vencimiento: '',
    descripcion: '',
    precio_total: 100,
    cupo_min: 1,
    cupo_max: 12,
    porcentaje_descuento: 15,
    codigo_promocional: '',
    id_ruta: '',
    id_comercio: '',
    id_guia: '',
    hitos_ids: [],
  });

  const [evals, setEvals] = useState([]);
  const [evalMeta, setEvalMeta] = useState({ total: 0, page: 1, limit: 6, totalPages: 1, sortBy: 'fecha_emision', sortDir: 'desc' });
  const [qEval, setQEval] = useState('');
  const [loadingEvals, setLoadingEvals] = useState(false);
  const [showEvalModal, setShowEvalModal] = useState(false);
  const [evalForm, setEvalForm] = useState({
    tipo: 'ruta',
    id_ruta: '',
    id_hito: '',
    calificacion_estrellas: 5,
    indice_seguridad: 5,
    opinion: '',
  });

  const [pasaporte, setPasaporte] = useState(null);
  const [modalError, setModalError] = useState('');
  const [saving, setSaving] = useState(false);

  const loadBase = useCallback(async () => {
    try {
      const [catRes, rutasRes] = await Promise.all([
        rutasPromocionesApi.catalogos(),
        rutasPromocionesApi.listarRutas({ limit: 50 }),
      ]);
      setCatalogos(catRes.data || { hitos: [], guias: [], comercios: [] });
      setRutasList(rutasRes.data || []);
    } catch (err) {
      notify(err.message, 'error');
    }
  }, [notify]);

  const loadPromos = useCallback(
    async (overrides = {}) => {
      setLoadingPromos(true);
      try {
        const res = await rutasPromocionesApi.listarPromociones({
          q: overrides.q ?? qPromo,
          estado_vigencia: overrides.estado_vigencia ?? filtroVigencia,
          page: overrides.page ?? promoMeta.page,
          limit: overrides.limit ?? promoMeta.limit,
          sortBy: overrides.sortBy ?? promoMeta.sortBy,
          sortDir: overrides.sortDir ?? promoMeta.sortDir,
        });
        setPromos(res.data.map((r) => ({ ...r, _rowKey: String(r.id_experiencia) })));
        setPromoMeta(res.meta);
      } catch (err) {
        notify(err.message, 'error');
      } finally {
        setLoadingPromos(false);
      }
    },
    [qPromo, filtroVigencia, promoMeta.page, promoMeta.limit, promoMeta.sortBy, promoMeta.sortDir, notify]
  );

  const loadEvals = useCallback(
    async (overrides = {}) => {
      setLoadingEvals(true);
      try {
        const res = await rutasPromocionesApi.listarEvaluaciones({
          q: overrides.q ?? qEval,
          page: overrides.page ?? evalMeta.page,
          limit: overrides.limit ?? evalMeta.limit,
          sortBy: overrides.sortBy ?? evalMeta.sortBy,
          sortDir: overrides.sortDir ?? evalMeta.sortDir,
        });
        setEvals(res.data.map((r) => ({ ...r, _rowKey: r.cod_resena })));
        setEvalMeta(res.meta);
      } catch (err) {
        notify(err.message, 'error');
      } finally {
        setLoadingEvals(false);
      }
    },
    [qEval, evalMeta.page, evalMeta.limit, evalMeta.sortBy, evalMeta.sortDir, notify]
  );

  const loadPasaporte = useCallback(async () => {
    if (user?.tipo_usuario !== 'Visitante') return;
    try {
      const res = await rutasPromocionesApi.pasaporte();
      setPasaporte(res.data);
    } catch (err) {
      notify(err.message, 'error');
    }
  }, [user?.tipo_usuario, notify]);

  useEffect(() => {
    loadBase();
  }, [loadBase]);

  useEffect(() => {
    loadPromos({ page: 1 });
  }, [qPromo, filtroVigencia]);

  useEffect(() => {
    if (tab === 'evaluaciones') loadEvals({ page: 1 });
    if (tab === 'pasaporte') loadPasaporte();
  }, [tab, qEval]);

  const openPromoDetail = async (row) => {
    try {
      const res = await rutasPromocionesApi.detallePromocion(row.id_experiencia);
      setSelectedPromo(res.data);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const togglePromoHito = (idHito) => {
    setPromoForm((prev) => {
      const exists = prev.hitos_ids.includes(idHito);
      return {
        ...prev,
        hitos_ids: exists ? prev.hitos_ids.filter((h) => h !== idHito) : [...prev.hitos_ids, idHito],
      };
    });
  };

  const handleCrearPromo = async (e) => {
    e.preventDefault();
    setModalError('');
    setSaving(true);
    try {
      await rutasPromocionesApi.crearPromocion({
        ...promoForm,
        precio_total: Number(promoForm.precio_total),
        cupo_min: Number(promoForm.cupo_min),
        cupo_max: Number(promoForm.cupo_max),
        porcentaje_descuento: Number(promoForm.porcentaje_descuento),
        id_ruta: Number(promoForm.id_ruta),
        id_comercio: promoForm.id_comercio ? Number(promoForm.id_comercio) : null,
        id_guia: promoForm.id_guia ? Number(promoForm.id_guia) : null,
      });
      notify('Experiencia promocional registrada.');
      setShowCreateModal(false);
      loadPromos({ page: 1 });
    } catch (err) {
      setModalError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleCanjear = async (e) => {
    e.preventDefault();
    if (!selectedPromo) return;
    setModalError('');
    setSaving(true);
    try {
      const res = await rutasPromocionesApi.canjearPromocion(selectedPromo.id_experiencia, {
        cant_personas: Number(canjeForm.cant_personas),
        codigo_promocional: canjeForm.codigo_promocional,
      });
      setSelectedPromo(res.data);
      setShowCanjeModal(false);
      notify('Promoción canjeada exitosamente.');
      loadPromos({ page: promoMeta.page });
    } catch (err) {
      setModalError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleCancelarPromo = async (idExp) => {
    try {
      const res = await rutasPromocionesApi.cancelarPromocion(idExp);
      setSelectedPromo(res.data);
      notify('Experiencia marcada como cancelada.');
      loadPromos({ page: promoMeta.page });
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleVencerCursor = async () => {
    try {
      const res = await rutasPromocionesApi.vencerPromociones();
      notify(`Cursor ejecutado: ${res.data.total_vencidas} promociones expiradas actualizadas.`);
      loadPromos({ page: 1 });
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleEmitirEval = async (e) => {
    e.preventDefault();
    setModalError('');
    setSaving(true);
    try {
      await rutasPromocionesApi.emitirEvaluacion({
        id_ruta: evalForm.tipo === 'ruta' ? Number(evalForm.id_ruta) : null,
        id_hito: evalForm.tipo === 'hito' ? Number(evalForm.id_hito) : null,
        calificacion_estrellas: Number(evalForm.calificacion_estrellas),
        indice_seguridad: Number(evalForm.indice_seguridad),
        opinion: evalForm.opinion,
      });
      notify('Evaluación verificada registrada.');
      setShowEvalModal(false);
      setEvalForm({ tipo: 'ruta', id_ruta: '', id_hito: '', calificacion_estrellas: 5, indice_seguridad: 5, opinion: '' });
      loadEvals({ page: 1 });
      if (selectedPromo) openPromoDetail(selectedPromo);
    } catch (err) {
      setModalError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const canCreatePromo = ['Comercio', 'Guia'].includes(user?.tipo_usuario);
  const canVencer = ['Institucion', 'Comercio', 'Guia'].includes(user?.tipo_usuario);

  const promoColumns = [
    {
      key: 'titulo',
      label: 'Experiencia',
      sortable: true,
      render: (r) => (
        <div>
          <strong style={{ color: 'var(--text-900)' }}>{r.titulo}</strong>
          <div style={{ fontSize: '11.5px', color: 'var(--text-500)' }}>
            {r.nombre_ruta} {r.codigo_promocional ? `· ${r.codigo_promocional}` : ''}
          </div>
        </div>
      ),
    },
    {
      key: 'precio_total',
      label: 'Precio / Desc.',
      sortable: true,
      render: (r) => `${Number(r.precio_total).toFixed(2)} VES (-${Number(r.porcentaje_descuento).toFixed(0)}%)`,
    },
    {
      key: 'cupos_disponibles',
      label: 'Cupos',
      sortable: true,
      align: 'center',
      render: (r) => `${r.cupos_ocupados}/${r.cupo_max}`,
    },
    {
      key: 'estado_vigencia',
      label: 'Estado',
      sortable: true,
      render: (r) => (
        <span className={`pill ${r.estado_vigencia === 'vigente' ? 'pill-green' : r.estado_vigencia === 'vencida' ? 'pill-amber' : 'pill-red'}`}>
          {r.estado_vigencia}
        </span>
      ),
    },
    {
      key: 'rating_promedio',
      label: 'Rating',
      sortable: true,
      align: 'right',
      render: (r) => <span className="rp-stars">{Number(r.rating_promedio) > 0 ? `★ ${Number(r.rating_promedio).toFixed(1)}` : '—'}</span>,
    },
  ];

  const evalColumns = [
    {
      key: 'elemento_evaluado',
      label: 'Destino',
      sortable: true,
      render: (r) => (
        <div>
          <strong>{r.elemento_evaluado}</strong>
          <div style={{ fontSize: '11.5px', color: 'var(--text-500)' }}>{r.tipo_evaluado} · {r.cod_resena}</div>
        </div>
      ),
    },
    { key: 'nombre_visitante', label: 'Visitante', sortable: true },
    {
      key: 'calificacion_estrellas',
      label: 'Estrellas',
      sortable: true,
      align: 'center',
      render: (r) => <span className="rp-stars">★ {r.calificacion_estrellas}/5</span>,
    },
    {
      key: 'indice_seguridad',
      label: 'Seguridad',
      sortable: true,
      align: 'center',
      render: (r) => <span className="pill pill-green">{r.indice_seguridad}/5</span>,
    },
  ];

  return (
    <div>
      <section className="page-hero">
        <div className="hero-top-row">
          <div>
            <div className="hero-kicker">RUTAS VENEZUELA · VENTAS Y BOLETERÍA</div>
            <h1 className="hero-title">Promociones y Evaluaciones</h1>
            <p className="hero-subtitle">
              Experiencias turísticas promocionales, canje con cupos y reseñas verificadas.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {canCreatePromo && (
              <button type="button" className="btn-accent" onClick={() => { setModalError(''); setShowCreateModal(true); }}>
                <NavIcon name="plus" size={16} />
                <span>Nueva Promo</span>
              </button>
            )}
            {user?.tipo_usuario === 'Visitante' && (
              <button type="button" className="btn-accent" onClick={() => { setModalError(''); setShowEvalModal(true); }}>
                <NavIcon name="edit" size={16} />
                <span>Emitir Reseña</span>
              </button>
            )}
          </div>
        </div>
      </section>

      <div className="page-pad">
        <div className="segmented-control">
          <button type="button" className={`segment-btn ${tab === 'promos' ? 'active' : ''}`} onClick={() => setTab('promos')}>
            <NavIcon name="store" size={15} />
            <span>Experiencias</span>
          </button>
          <button type="button" className={`segment-btn ${tab === 'evaluaciones' ? 'active' : ''}`} onClick={() => setTab('evaluaciones')}>
            <NavIcon name="shield" size={15} />
            <span>Evaluaciones</span>
          </button>
          {user?.tipo_usuario === 'Visitante' && (
            <button type="button" className={`segment-btn ${tab === 'pasaporte' ? 'active' : ''}`} onClick={() => setTab('pasaporte')}>
              <NavIcon name="ticket" size={15} />
              <span>Pasaporte</span>
            </button>
          )}
        </div>

        {tab === 'promos' && (
          <>
            {promos.length > 0 && (
              <div className="cards-grid">
                {promos.slice(0, 2).map((p) => (
                  <div key={p.id_experiencia} className="feature-card" onClick={() => openPromoDetail(p)}>
                    <div className="rp-promo-banner">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                        <span className="pill" style={{ background: 'var(--gold-100)', color: 'var(--green-950)' }}>
                          {Number(p.porcentaje_descuento).toFixed(0)}% Descuento
                        </span>
                        <span className={`pill ${p.estado_vigencia === 'vigente' ? 'pill-green' : 'pill-amber'}`}>
                          {p.estado_vigencia}
                        </span>
                      </div>
                      <div>
                        <div style={{ fontSize: '15.5px', fontWeight: 800 }}>{p.titulo}</div>
                        <div style={{ fontSize: '12px', opacity: 0.88 }}>{p.nombre_ruta} · {p.responsable_principal}</div>
                      </div>
                      {p.codigo_promocional && <span className="rp-code-pill">Código: {p.codigo_promocional}</span>}
                    </div>

                    <div className="rp-meta-trio">
                      <div className="rp-meta-box">
                        <div className="rp-meta-label">Precio Total</div>
                        <div className="rp-meta-val">{Number(p.precio_total).toFixed(0)} VES</div>
                      </div>
                      <div className="rp-meta-box">
                        <div className="rp-meta-label">Cupos Disp.</div>
                        <div className="rp-meta-val">{p.cupos_disponibles} / {p.cupo_max}</div>
                      </div>
                      <div className="rp-meta-box">
                        <div className="rp-meta-label">Rating / Seg.</div>
                        <div className="rp-meta-val">
                          {Number(p.rating_promedio) > 0 ? `${Number(p.rating_promedio).toFixed(1)} ★` : '—'}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="card">
              <DataTable
                columns={promoColumns}
                rows={promos}
                meta={promoMeta}
                loading={loadingPromos}
                searchValue={qPromo}
                onSearchChange={setQPromo}
                searchPlaceholder="Buscar experiencia, código, ruta o comercio..."
                onSort={(col) =>
                  loadPromos({ sortBy: col, sortDir: promoMeta.sortBy === col && promoMeta.sortDir === 'asc' ? 'desc' : 'asc', page: 1 })
                }
                onPageChange={(p) => loadPromos({ page: p })}
                onLimitChange={(l) => loadPromos({ limit: l, page: 1 })}
                onRowClick={openPromoDetail}
                extraToolbar={
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <select className="form-select" style={{ width: 'auto' }} value={filtroVigencia} onChange={(e) => setFiltroVigencia(e.target.value)}>
                      <option value="">Todas las vigencias</option>
                      <option value="vigente">Vigentes</option>
                      <option value="vencida">Vencidas</option>
                      <option value="cancelada">Canceladas</option>
                    </select>
                    {canVencer && (
                      <button type="button" className="btn-sm" onClick={handleVencerCursor}>
                        <NavIcon name="refresh" size={14} />
                        <span>Vencer expiradas</span>
                      </button>
                    )}
                  </div>
                }
              />
            </div>
          </>
        )}

        {tab === 'evaluaciones' && (
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <DataTable
              columns={evalColumns}
              rows={evals}
              meta={evalMeta}
              loading={loadingEvals}
              searchValue={qEval}
              onSearchChange={setQEval}
              searchPlaceholder="Buscar reseña, visitante o destino..."
              onSort={(col) =>
                loadEvals({ sortBy: col, sortDir: evalMeta.sortBy === col && evalMeta.sortDir === 'asc' ? 'desc' : 'asc', page: 1 })
              }
              onPageChange={(p) => loadEvals({ page: p })}
              onLimitChange={(l) => loadEvals({ limit: l, page: 1 })}
            />
            {evals.slice(0, 4).map((ev) => (
              <div key={ev.cod_resena} className="rp-review-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                  <strong>{ev.nombre_visitante}</strong>
                  <span className="pill pill-green">Recorrido Verificado</span>
                </div>
                <div style={{ fontSize: '12px', color: 'var(--text-500)' }}>
                  {ev.cod_resena} · {ev.tipo_evaluado}: {ev.elemento_evaluado} · ★ {ev.calificacion_estrellas}/5 · Seguridad {ev.indice_seguridad}/5
                </div>
                <div style={{ fontSize: '13px', color: 'var(--text-700)', fontStyle: 'italic' }}>
                  "{ev.opinion}"
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'pasaporte' && user?.tipo_usuario === 'Visitante' && (
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div className="rp-promo-banner">
              <div style={{ fontSize: '11.5px', fontWeight: 700, opacity: 0.85 }}>PASAPORTE PATRIMONIAL GAMIFICADO</div>
              <div style={{ fontSize: '20px', fontWeight: 800 }}>{pasaporte?.nivel_explorador || 'Turista Inicial'}</div>
              <div style={{ fontSize: '13px' }}>{pasaporte?.nombre_visitante || user.nombre_mostrar}</div>
            </div>
            <div className="rp-meta-trio">
              <div className="rp-meta-box">
                <div className="rp-meta-label">Puntos</div>
                <div className="rp-meta-val">{pasaporte?.puntos_patrimoniales ?? 0}</div>
              </div>
              <div className="rp-meta-box">
                <div className="rp-meta-label">Visitas / Reseñas</div>
                <div className="rp-meta-val">{pasaporte?.recorridos_verificados ?? 0} / {pasaporte?.resenas_verificadas ?? 0}</div>
              </div>
              <div className="rp-meta-box">
                <div className="rp-meta-label">Descuento Nivel</div>
                <div className="rp-meta-val">{Number(pasaporte?.descuento_desbloqueado || 0).toFixed(0)}%</div>
              </div>
            </div>
            <div className="rp-lpo-box">
              <NavIcon name="ticket" size={16} />
              <div>
                <strong>Códigos promocionales desbloqueados:</strong>{' '}
                <span>{pasaporte?.codigos_disponibles || 'Sin códigos disponibles'}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {selectedPromo && (
        <ModalSheet
          title={selectedPromo.titulo}
          subtitle={`${selectedPromo.nombre_ruta} · ${selectedPromo.nombre_municipio}, ${selectedPromo.nombre_estado}`}
          onClose={() => setSelectedPromo(null)}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <p style={{ fontSize: '13.5px', color: 'var(--text-700)' }}>{selectedPromo.descripcion}</p>

            <div className="rp-meta-trio">
              <div className="rp-meta-box">
                <div className="rp-meta-label">Precio Total</div>
                <div className="rp-meta-val">{Number(selectedPromo.precio_total).toFixed(2)} VES</div>
              </div>
              <div className="rp-meta-box">
                <div className="rp-meta-label">Cupo Máximo</div>
                <div className="rp-meta-val">{selectedPromo.cupo_max}</div>
                <div className="rp-meta-sub">{selectedPromo.cupos_disponibles} disp.</div>
              </div>
              <div className="rp-meta-box">
                <div className="rp-meta-label">Descuento</div>
                <div className="rp-meta-val">{Number(selectedPromo.porcentaje_descuento).toFixed(0)}%</div>
              </div>
            </div>

            <div className="form-row-2">
              <div className="rp-meta-box">
                <div className="rp-meta-label">Activación</div>
                <div className="rp-meta-val">{fmtDate(selectedPromo.f_activacion)}</div>
              </div>
              <div className="rp-meta-box">
                <div className="rp-meta-label">Vencimiento</div>
                <div className="rp-meta-val">{fmtDate(selectedPromo.f_vencimiento)}</div>
              </div>
            </div>

            <div className="rp-lpo-box">
              <NavIcon name="check" size={16} />
              <div>
                <strong>Regla Comercial Validada:</strong> Vencimiento ({fmtDate(selectedPromo.f_vencimiento)}) &gt; Activación ({fmtDate(selectedPromo.f_activacion)}) · Cupo mínimo ≥ {selectedPromo.cupo_min}.
                {selectedPromo.comercio_razon_social && ` · Aliado: ${selectedPromo.comercio_razon_social} (${selectedPromo.comercio_rif})`}
                {selectedPromo.guia_nombre && ` · Guía: ${selectedPromo.guia_nombre} (${selectedPromo.guia_rtn})`}
              </div>
            </div>

            {selectedPromo.hitos?.length > 0 && (
              <div>
                <div className="form-section-title">Hitos Incluidos en el Paquete</div>
                <div className="rp-badge-row">
                  {selectedPromo.hitos.map((h) => (
                    <span key={h.id_hito} className="pill pill-gray">{h.nombre_hito}</span>
                  ))}
                </div>
              </div>
            )}

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {user?.tipo_usuario === 'Visitante' && selectedPromo.estado_vigencia === 'vigente' && (
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => {
                    setModalError('');
                    setCanjeForm({ cant_personas: 1, codigo_promocional: selectedPromo.codigo_promocional || '' });
                    setShowCanjeModal(true);
                  }}
                >
                  Adquirir Pase / Canjear Promoción
                </button>
              )}
              {(user?.tipo_usuario === 'Institucion' ||
                selectedPromo.id_comercio === user?.id_usuario ||
                selectedPromo.id_guia === user?.id_usuario) &&
                selectedPromo.estado !== 'cancelada' && (
                  <button type="button" className="btn-danger-sm" onClick={() => handleCancelarPromo(selectedPromo.id_experiencia)}>
                    Cancelar Promoción
                  </button>
                )}
            </div>
          </div>
        </ModalSheet>
      )}

      {showCanjeModal && selectedPromo && (
        <ModalSheet title="Canjear Experiencia Promocional" subtitle={selectedPromo.titulo} onClose={() => setShowCanjeModal(false)}>
          <form onSubmit={handleCanjear} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {modalError && <div className="alert-error">{modalError}</div>}
            <div>
              <label className="form-label">Cantidad de Personas</label>
              <input
                type="number"
                min="1"
                max={selectedPromo.cupos_disponibles}
                className="form-input"
                value={canjeForm.cant_personas}
                onChange={(e) => setCanjeForm((p) => ({ ...p, cant_personas: e.target.value }))}
                required
              />
            </div>
            {selectedPromo.codigo_promocional && (
              <div>
                <label className="form-label">Código Promocional</label>
                <input
                  className="form-input"
                  value={canjeForm.codigo_promocional}
                  onChange={(e) => setCanjeForm((p) => ({ ...p, codigo_promocional: e.target.value }))}
                  required
                />
              </div>
            )}
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Procesando...' : 'Confirmar Canje'}
            </button>
          </form>
        </ModalSheet>
      )}

      {showCreateModal && (
        <ModalSheet title="Nueva Experiencia Promocional" onClose={() => setShowCreateModal(false)}>
          <form onSubmit={handleCrearPromo} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {modalError && <div className="alert-error">{modalError}</div>}
            <div>
              <label className="form-label">Título</label>
              <input className="form-input" value={promoForm.titulo} onChange={(e) => setPromoForm((p) => ({ ...p, titulo: e.target.value }))} required />
            </div>
            <div className="form-row-2">
              <div>
                <label className="form-label">Fecha Activación</label>
                <input type="date" className="form-input" value={promoForm.f_activacion} onChange={(e) => setPromoForm((p) => ({ ...p, f_activacion: e.target.value }))} required />
              </div>
              <div>
                <label className="form-label">Fecha Vencimiento</label>
                <input type="date" className="form-input" value={promoForm.f_vencimiento} onChange={(e) => setPromoForm((p) => ({ ...p, f_vencimiento: e.target.value }))} required />
              </div>
            </div>
            <div>
              <label className="form-label">Ruta Asociada</label>
              <select className="form-select" value={promoForm.id_ruta} onChange={(e) => setPromoForm((p) => ({ ...p, id_ruta: e.target.value }))} required>
                <option value="">Seleccionar ruta...</option>
                {rutasList.map((r) => <option key={r.id_ruta} value={r.id_ruta}>{r.nombre_ruta}</option>)}
              </select>
            </div>
            <div className="form-row-3">
              <div>
                <label className="form-label">Precio (VES)</label>
                <input type="number" step="0.01" min="1" className="form-input" value={promoForm.precio_total} onChange={(e) => setPromoForm((p) => ({ ...p, precio_total: e.target.value }))} required />
              </div>
              <div>
                <label className="form-label">Cupo Mín.</label>
                <input type="number" min="1" className="form-input" value={promoForm.cupo_min} onChange={(e) => setPromoForm((p) => ({ ...p, cupo_min: e.target.value }))} required />
              </div>
              <div>
                <label className="form-label">Cupo Máx.</label>
                <input type="number" min="1" className="form-input" value={promoForm.cupo_max} onChange={(e) => setPromoForm((p) => ({ ...p, cupo_max: e.target.value }))} required />
              </div>
            </div>
            <div className="form-row-2">
              <div>
                <label className="form-label">Descuento (%)</label>
                <input type="number" min="0" max="100" className="form-input" value={promoForm.porcentaje_descuento} onChange={(e) => setPromoForm((p) => ({ ...p, porcentaje_descuento: e.target.value }))} />
              </div>
              <div>
                <label className="form-label">Código Promocional (Opcional)</label>
                <input className="form-input" value={promoForm.codigo_promocional} onChange={(e) => setPromoForm((p) => ({ ...p, codigo_promocional: e.target.value }))} placeholder="Ej. PARIA2026" />
              </div>
            </div>
            <div>
              <label className="form-label">Descripción</label>
              <textarea rows="2" className="form-textarea" value={promoForm.descripcion} onChange={(e) => setPromoForm((p) => ({ ...p, descripcion: e.target.value }))} required />
            </div>
            <div>
              <label className="form-label">Hitos Incluidos (mínimo 1)</label>
              <div style={{ maxHeight: '130px', overflowY: 'auto', border: '1px solid var(--border-200)', borderRadius: '10px', padding: '8px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {catalogos.hitos.map((h) => (
                  <label key={h.id_hito} className="check-item">
                    <input type="checkbox" checked={promoForm.hitos_ids.includes(h.id_hito)} onChange={() => togglePromoHito(h.id_hito)} />
                    <span>{h.nombre_hito} ({h.nombre_municipio})</span>
                  </label>
                ))}
              </div>
            </div>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Guardando...' : 'Publicar Experiencia'}
            </button>
          </form>
        </ModalSheet>
      )}

      {showEvalModal && (
        <ModalSheet title="Emitir Evaluación Verificada" subtitle="Requiere recorrido o credencial canjeada previa" onClose={() => setShowEvalModal(false)}>
          <form onSubmit={handleEmitirEval} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {modalError && <div className="alert-error">{modalError}</div>}
            <div className="segmented-control">
              <button type="button" className={`segment-btn ${evalForm.tipo === 'ruta' ? 'active' : ''}`} onClick={() => setEvalForm((p) => ({ ...p, tipo: 'ruta' }))}>
                Evaluar Ruta
              </button>
              <button type="button" className={`segment-btn ${evalForm.tipo === 'hito' ? 'active' : ''}`} onClick={() => setEvalForm((p) => ({ ...p, tipo: 'hito' }))}>
                Evaluar Hito
              </button>
            </div>
            {evalForm.tipo === 'ruta' ? (
              <div>
                <label className="form-label">Ruta Recorrida</label>
                <select className="form-select" value={evalForm.id_ruta} onChange={(e) => setEvalForm((p) => ({ ...p, id_ruta: e.target.value }))} required>
                  <option value="">Seleccionar ruta...</option>
                  {rutasList.map((r) => <option key={r.id_ruta} value={r.id_ruta}>{r.nombre_ruta}</option>)}
                </select>
              </div>
            ) : (
              <div>
                <label className="form-label">Hito Visitado</label>
                <select className="form-select" value={evalForm.id_hito} onChange={(e) => setEvalForm((p) => ({ ...p, id_hito: e.target.value }))} required>
                  <option value="">Seleccionar hito...</option>
                  {catalogos.hitos.map((h) => <option key={h.id_hito} value={h.id_hito}>{h.nombre_hito}</option>)}
                </select>
              </div>
            )}
            <div className="form-row-2">
              <div>
                <label className="form-label">Calificación (1-5)</label>
                <input type="number" min="1" max="5" className="form-input" value={evalForm.calificacion_estrellas} onChange={(e) => setEvalForm((p) => ({ ...p, calificacion_estrellas: e.target.value }))} required />
              </div>
              <div>
                <label className="form-label">Índice Seguridad (1-5)</label>
                <input type="number" min="1" max="5" className="form-input" value={evalForm.indice_seguridad} onChange={(e) => setEvalForm((p) => ({ ...p, indice_seguridad: e.target.value }))} required />
              </div>
            </div>
            <div>
              <label className="form-label">Opinión Detallada</label>
              <textarea rows="3" className="form-textarea" value={evalForm.opinion} onChange={(e) => setEvalForm((p) => ({ ...p, opinion: e.target.value }))} required />
            </div>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Validando recorrido...' : 'Publicar Evaluación'}
            </button>
          </form>
        </ModalSheet>
      )}
    </div>
  );
}
