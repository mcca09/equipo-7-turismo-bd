import { useCallback, useEffect, useState } from 'react';
import DataTable from '../../../shared/components/DataTable.jsx';
import ModalSheet from '../../../shared/components/ModalSheet.jsx';
import NavIcon from '../../../shared/components/NavIcon.jsx';
import { useAuth } from '../../../shared/context/AuthContext.jsx';
import { rutasPromocionesApi } from '../api/rutasPromocionesApi.js';

function fmtDateTime(val) {
  if (!val) return '—';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val).slice(0, 16);
  return d.toLocaleString('es-VE', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
}

function getSevPill(sev) {
  if (sev === 'crítico') return 'pill-red';
  if (sev === 'medio') return 'pill-amber';
  return 'pill-green';
}

function getEstadoPill(est) {
  if (est === 'activo') return 'pill-amber';
  if (est === 'resuelto') return 'pill-green';
  return 'pill-gray';
}

export default function IncidenciasPage({ notify }) {
  const { user } = useAuth();
  const [catalogos, setCatalogos] = useState({ hitos: [] });
  const [rutasList, setRutasList] = useState([]);

  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 6, totalPages: 1, sortBy: 'f_deteccion', sortDir: 'desc' });
  const [loading, setLoading] = useState(false);

  const [q, setQ] = useState('');
  const [filtroEstadoOp, setFiltroEstadoOp] = useState('');
  const [filtroSeveridad, setFiltroSeveridad] = useState('');

  const [selectedInc, setSelectedInc] = useState(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showSosModal, setShowSosModal] = useState(false);

  const [reportForm, setReportForm] = useState({
    tipo_elemento: 'hito',
    id_hito: '',
    nombre_via_afectada: '',
    tramo_via: '',
    f_resolucion: new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 16),
    nivel_severidad: 'medio',
    narrativa: '',
  });

  const [valForm, setValForm] = useState({
    estado_operativo: 'activo',
    nivel_severidad: 'medio',
    f_resolucion: '',
    prorroga_justificada: '',
  });

  const [sosForm, setSosForm] = useState({ id_ruta: '', mensaje: '' });
  const [sosResult, setSosResult] = useState(null);

  const [modalError, setModalError] = useState('');
  const [saving, setSaving] = useState(false);

  const loadBase = useCallback(async () => {
    try {
      const [catRes, rutasRes] = await Promise.all([
        rutasPromocionesApi.catalogos(),
        rutasPromocionesApi.listarRutas({ limit: 50 }),
      ]);
      setCatalogos(catRes.data || { hitos: [] });
      setRutasList(rutasRes.data || []);
    } catch (err) {
      notify(err.message, 'error');
    }
  }, [notify]);

  const loadIncidencias = useCallback(
    async (overrides = {}) => {
      setLoading(true);
      try {
        const res = await rutasPromocionesApi.listarIncidencias({
          q: overrides.q ?? q,
          estado_operativo: overrides.estado_operativo ?? filtroEstadoOp,
          nivel_severidad: overrides.nivel_severidad ?? filtroSeveridad,
          page: overrides.page ?? meta.page,
          limit: overrides.limit ?? meta.limit,
          sortBy: overrides.sortBy ?? meta.sortBy,
          sortDir: overrides.sortDir ?? meta.sortDir,
        });
        setRows(res.data.map((r) => ({ ...r, _rowKey: r.nro_reporte })));
        setMeta(res.meta);
      } catch (err) {
        notify(err.message, 'error');
      } finally {
        setLoading(false);
      }
    },
    [q, filtroEstadoOp, filtroSeveridad, meta.page, meta.limit, meta.sortBy, meta.sortDir, notify]
  );

  useEffect(() => {
    loadBase();
  }, [loadBase]);

  useEffect(() => {
    loadIncidencias({ page: 1 });
  }, [q, filtroEstadoOp, filtroSeveridad]);

  const openDetail = async (row) => {
    try {
      const res = await rutasPromocionesApi.detalleIncidencia(row.nro_reporte);
      const inc = res.data;
      setSelectedInc(inc);
      setModalError('');
      setValForm({
        estado_operativo: inc.estado_operativo === 'preliminar' ? 'activo' : 'resuelto',
        nivel_severidad: inc.nivel_severidad,
        f_resolucion: inc.f_resolucion ? new Date(inc.f_resolucion).toISOString().slice(0, 16) : '',
        prorroga_justificada: '',
      });
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleReportSubmit = async (e) => {
    e.preventDefault();
    setModalError('');
    setSaving(true);
    try {
      await rutasPromocionesApi.reportarIncidencia({
        ...reportForm,
        id_hito: reportForm.tipo_elemento === 'hito' ? Number(reportForm.id_hito) : null,
      });
      notify(
        user?.tipo_usuario === 'Institucion'
          ? 'Incidencia registrada y confirmada en estado activo.'
          : 'Incidencia registrada en estado preliminar (pendiente de validación institucional).'
      );
      setShowReportModal(false);
      setReportForm((p) => ({ ...p, narrativa: '', nombre_via_afectada: '', tramo_via: '' }));
      loadIncidencias({ page: 1 });
    } catch (err) {
      setModalError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleValidarSubmit = async (e) => {
    e.preventDefault();
    if (!selectedInc) return;
    setModalError('');
    setSaving(true);
    try {
      const res = await rutasPromocionesApi.validarIncidencia(selectedInc.nro_reporte, valForm);
      setSelectedInc(res.data);
      notify(`Incidencia ${selectedInc.nro_reporte} actualizada a "${res.data.estado_operativo}".`);
      loadIncidencias({ page: meta.page });
    } catch (err) {
      setModalError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSosSubmit = async (e) => {
    e.preventDefault();
    setModalError('');
    setSaving(true);
    try {
      const res = await rutasPromocionesApi.activarSos({
        id_ruta: Number(sosForm.id_ruta),
        mensaje: sosForm.mensaje,
      });
      setSosResult(res.data);
      notify('Alerta SOS despachada a la autoridad competente y guía adscrito.');
    } catch (err) {
      setModalError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      key: 'nro_reporte',
      label: 'Reporte',
      sortable: true,
      render: (r) => (
        <div>
          <strong>#{r.nro_reporte}</strong>
          <div style={{ fontSize: '11.5px', color: 'var(--text-500)' }}>{r.elemento_afectado}</div>
        </div>
      ),
    },
    {
      key: 'nivel_severidad',
      label: 'Severidad',
      sortable: true,
      render: (r) => <span className={`pill ${getSevPill(r.nivel_severidad)}`}>{r.nivel_severidad}</span>,
    },
    {
      key: 'estado_operativo',
      label: 'Estado Oficial',
      sortable: true,
      render: (r) => <span className={`pill ${getEstadoPill(r.estado_operativo)}`}>{r.estado_operativo}</span>,
    },
    {
      key: 'f_resolucion',
      label: 'Resolución Est.',
      sortable: true,
      render: (r) => fmtDateTime(r.f_resolucion),
    },
  ];

  return (
    <div>
      <section className="page-hero">
        <div className="hero-top-row">
          <div>
            <div className="hero-kicker">RUTAS VENEZUELA · CONTROL Y SEGURIDAD VIAL</div>
            <h1 className="hero-title">Reporte de Incidencias en Ruta</h1>
            <p className="hero-subtitle">
              Alertas operativas sobre hitos y tramos viales con validación y cierre institucional.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button type="button" className="btn-accent" onClick={() => { setModalError(''); setShowReportModal(true); }}>
              <NavIcon name="alert" size={16} />
              <span>Reportar</span>
            </button>
            {user?.tipo_usuario === 'Visitante' && (
              <button
                type="button"
                className="btn-danger-sm"
                style={{ fontWeight: 700 }}
                onClick={() => { setModalError(''); setSosResult(null); setShowSosModal(true); }}
              >
                <NavIcon name="heart" size={15} />
                <span>SOS</span>
              </button>
            )}
          </div>
        </div>
      </section>

      <div className="page-pad">
        <div className="card">
          <DataTable
            columns={columns}
            rows={rows}
            meta={meta}
            loading={loading}
            searchValue={q}
            onSearchChange={setQ}
            searchPlaceholder="Buscar código, hito, tramo vial o narrativa..."
            onSort={(col) =>
              loadIncidencias({ sortBy: col, sortDir: meta.sortBy === col && meta.sortDir === 'asc' ? 'desc' : 'asc', page: 1 })
            }
            onPageChange={(p) => loadIncidencias({ page: p })}
            onLimitChange={(l) => loadIncidencias({ limit: l, page: 1 })}
            onRowClick={openDetail}
            extraToolbar={
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <select className="form-select" style={{ width: 'auto' }} value={filtroEstadoOp} onChange={(e) => setFiltroEstadoOp(e.target.value)}>
                  <option value="">Todos los estados</option>
                  <option value="preliminar">Preliminar</option>
                  <option value="activo">Activo</option>
                  <option value="resuelto">Resuelto</option>
                </select>
                <select className="form-select" style={{ width: 'auto' }} value={filtroSeveridad} onChange={(e) => setFiltroSeveridad(e.target.value)}>
                  <option value="">Todas las severidades</option>
                  <option value="crítico">Crítico</option>
                  <option value="medio">Medio</option>
                  <option value="bajo">Bajo</option>
                </select>
              </div>
            }
          />
        </div>
      </div>

      {selectedInc && (
        <ModalSheet
          title={`Reporte #${selectedInc.nro_reporte}`}
          subtitle="Ficha Técnica de Incidencia"
          onClose={() => setSelectedInc(null)}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div className="rp-badge-row">
              <span className={`pill ${getSevPill(selectedInc.nivel_severidad)}`}>Severidad: {selectedInc.nivel_severidad}</span>
              <span className={`pill ${getEstadoPill(selectedInc.estado_operativo)}`}>Estado: {selectedInc.estado_operativo}</span>
            </div>

            <div className="card-soft">
              <div className="eyebrow">Elemento Afectado</div>
              <div style={{ fontWeight: 700, marginTop: '2px' }}>{selectedInc.elemento_afectado}</div>
              {selectedInc.rutas_impactadas && (
                <div style={{ fontSize: '12.5px', color: 'var(--text-700)', marginTop: '4px' }}>
                  Rutas impactadas: <strong>{selectedInc.rutas_impactadas}</strong>
                </div>
              )}
              {selectedInc.estado_operativo === 'activo' && selectedInc.nivel_severidad === 'crítico' && (
                <div className="pill pill-amber" style={{ marginTop: '8px' }}>
                  Alerta de restricción operativa y bloqueo de transbordo adyacente
                </div>
              )}
            </div>

            <div className="rp-meta-trio">
              <div className="rp-meta-box">
                <div className="rp-meta-label">Detección</div>
                <div className="rp-meta-val" style={{ fontSize: '12.5px' }}>{fmtDateTime(selectedInc.f_deteccion)}</div>
              </div>
              <div className="rp-meta-box">
                <div className="rp-meta-label">Resolución Est.</div>
                <div className="rp-meta-val" style={{ fontSize: '12.5px' }}>{fmtDateTime(selectedInc.f_resolucion)}</div>
              </div>
              <div className="rp-meta-box">
                <div className="rp-meta-label">Emisor</div>
                <div className="rp-meta-val" style={{ fontSize: '12px' }}>{selectedInc.tipo_emisor}</div>
              </div>
            </div>

            <div className="rp-review-card">
              <div className="eyebrow">Narrativa del Evento</div>
              <div style={{ fontSize: '13.5px', color: 'var(--text-900)' }}>"{selectedInc.narrativa}"</div>
              <div style={{ fontSize: '12px', color: 'var(--text-500)' }}>
                Reportado por: <strong>{selectedInc.nombre_emisor}</strong>
              </div>
            </div>

            <div className="rp-validation-panel">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontSize: '13px' }}>Validación Oficial y Vigencia</strong>
                <span className="pill pill-amber">Autoridad</span>
              </div>
              <div className="rp-validation-item">
                {selectedInc.institucion_validadora ? (
                  <>
                    <strong>Confirmado por:</strong> {selectedInc.institucion_validadora} ({selectedInc.institucion_rif})
                  </>
                ) : (
                  <span>Pendiente de verificación por funcionario de una Institución competente.</span>
                )}
              </div>
              {selectedInc.prorroga_justificada && (
                <div className="rp-validation-item">
                  <strong>Prórroga justificada:</strong> {selectedInc.prorroga_justificada}
                </div>
              )}
            </div>

            {user?.tipo_usuario === 'Institucion' && selectedInc.estado_operativo !== 'resuelto' && (
              <form onSubmit={handleValidarSubmit} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <strong>Acción Institucional</strong>
                {modalError && <div className="alert-error">{modalError}</div>}
                <div className="form-row-2">
                  <div>
                    <label className="form-label">Nuevo Estado</label>
                    <select className="form-select" value={valForm.estado_operativo} onChange={(e) => setValForm((p) => ({ ...p, estado_operativo: e.target.value }))}>
                      <option value="activo">Confirmar / Mantener Activo</option>
                      <option value="resuelto">Ejecutar Cierre Formal (Resuelto)</option>
                    </select>
                  </div>
                  <div>
                    <label className="form-label">Ratificar Severidad</label>
                    <select className="form-select" value={valForm.nivel_severidad} onChange={(e) => setValForm((p) => ({ ...p, nivel_severidad: e.target.value }))}>
                      <option value="bajo">Bajo</option>
                      <option value="medio">Medio</option>
                      <option value="crítico">Crítico</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="form-label">Fecha Estimada de Resolución</label>
                  <input type="datetime-local" className="form-input" value={valForm.f_resolucion} onChange={(e) => setValForm((p) => ({ ...p, f_resolucion: e.target.value }))} />
                </div>
                <div>
                  <label className="form-label">Justificación de Prórroga (si extiende fecha)</label>
                  <input className="form-input" value={valForm.prorroga_justificada} onChange={(e) => setValForm((p) => ({ ...p, prorroga_justificada: e.target.value }))} placeholder="Motivo técnico de la prórroga..." />
                </div>
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? 'Validando...' : valForm.estado_operativo === 'resuelto' ? 'Validar Cierre Formal (Autoridad)' : 'Confirmar Incidencia Oficial'}
                </button>
              </form>
            )}
          </div>
        </ModalSheet>
      )}

      {showReportModal && (
        <ModalSheet title="Reportar Incidencia en Ruta" onClose={() => setShowReportModal(false)}>
          <form onSubmit={handleReportSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {modalError && <div className="alert-error">{modalError}</div>}
            <div className="segmented-control">
              <button type="button" className={`segment-btn ${reportForm.tipo_elemento === 'hito' ? 'active' : ''}`} onClick={() => setReportForm((p) => ({ ...p, tipo_elemento: 'hito' }))}>
                Hito Turístico
              </button>
              <button type="button" className={`segment-btn ${reportForm.tipo_elemento === 'via' ? 'active' : ''}`} onClick={() => setReportForm((p) => ({ ...p, tipo_elemento: 'via' }))}>
                Tramo de Vía
              </button>
            </div>

            {reportForm.tipo_elemento === 'hito' ? (
              <div>
                <label className="form-label">Hito Afectado</label>
                <select className="form-select" value={reportForm.id_hito} onChange={(e) => setReportForm((p) => ({ ...p, id_hito: e.target.value }))} required>
                  <option value="">Seleccionar hito...</option>
                  {catalogos.hitos.map((h) => <option key={h.id_hito} value={h.id_hito}>{h.nombre_hito} ({h.nombre_municipio})</option>)}
                </select>
              </div>
            ) : (
              <div className="form-row-2">
                <div>
                  <label className="form-label">Nombre de la Vía</label>
                  <input
                    className="form-input"
                    list="rp-vias-list"
                    value={reportForm.nombre_via_afectada}
                    onChange={(e) => setReportForm((p) => ({ ...p, nombre_via_afectada: e.target.value }))}
                    placeholder="Ej. Av. Bolívar (Caracas)"
                    required
                  />
                  <datalist id="rp-vias-list">
                    {(catalogos.vias || []).map((v) => (
                      <option key={v.nombre_via} value={v.nombre_via} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="form-label">Tramo Específico</label>
                  <input className="form-input" value={reportForm.tramo_via} onChange={(e) => setReportForm((p) => ({ ...p, tramo_via: e.target.value }))} placeholder="Ej. Sector Santa Catalina" />
                </div>
              </div>
            )}

            <div>
              <label className="form-label">Nivel de Severidad</label>
              <div className="rp-sev-grid">
                {['bajo', 'medio', 'crítico'].map((s) => (
                  <button
                    key={s}
                    type="button"
                    className={`rp-sev-btn ${reportForm.nivel_severidad === s ? `active ${s}` : ''}`}
                    onClick={() => setReportForm((p) => ({ ...p, nivel_severidad: s }))}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="form-label">Fecha Estimada de Resolución</label>
              <input type="datetime-local" className="form-input" value={reportForm.f_resolucion} onChange={(e) => setReportForm((p) => ({ ...p, f_resolucion: e.target.value }))} required />
            </div>

            <div>
              <label className="form-label">Narrativa de la Novedad Operativa</label>
              <textarea rows="3" className="form-textarea" value={reportForm.narrativa} onChange={(e) => setReportForm((p) => ({ ...p, narrativa: e.target.value }))} required />
            </div>

            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Registrando...' : 'Registrar Incidencia'}
            </button>
          </form>
        </ModalSheet>
      )}

      {showSosModal && (
        <ModalSheet title="Protocolo SOS y Despacho Médico" subtitle="Cruce de coordenadas 3D con ficha médica vital" onClose={() => setShowSosModal(false)}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {modalError && <div className="alert-error">{modalError}</div>}
            {!sosResult ? (
              <form onSubmit={handleSosSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div>
                  <label className="form-label">Ruta en Curso</label>
                  <select className="form-select" value={sosForm.id_ruta} onChange={(e) => setSosForm((p) => ({ ...p, id_ruta: e.target.value }))} required>
                    <option value="">Seleccionar ruta activa...</option>
                    {rutasList.map((r) => <option key={r.id_ruta} value={r.id_ruta}>{r.nombre_ruta}</option>)}
                  </select>
                </div>
                <div>
                  <label className="form-label">Detalle de la Emergencia</label>
                  <textarea rows="2" className="form-textarea" value={sosForm.mensaje} onChange={(e) => setSosForm((p) => ({ ...p, mensaje: e.target.value }))} placeholder="Indique situación o asistencia requerida..." />
                </div>
                <button type="submit" className="btn-primary" style={{ background: 'var(--red-600)' }} disabled={saving}>
                  {saving ? 'Enviando alerta...' : 'Activar Alerta SOS Prioritaria'}
                </button>
              </form>
            ) : (
              <div className="rp-sos-card">
                <strong style={{ color: 'var(--red-600)' }}>DESPACHO SOS GENERADO</strong>
                <div><strong>Visitante:</strong> {sosResult.nombre_visitante}</div>
                <div><strong>Grupo Sanguíneo:</strong> {sosResult.grupo_sanguineo || 'No indicado'} · <strong>Tel. Emergencia:</strong> {sosResult.telf_emergencia}</div>
                <div><strong>Accesibilidad:</strong> {sosResult.especificaciones_accesibilidad || 'Ninguna'}</div>
                <div><strong>Último Hito 3D:</strong> {sosResult.ultimo_hito} ({sosResult.latitud}, {sosResult.longitud}, {sosResult.altitud}m)</div>
                <div><strong>Guía Notificado:</strong> {sosResult.guia_contacto}</div>
                <div><strong>Autoridad / Enlace:</strong> {sosResult.institucion_responsable} ({sosResult.funcionario_enlace})</div>
              </div>
            )}
          </div>
        </ModalSheet>
      )}
    </div>
  );
}
