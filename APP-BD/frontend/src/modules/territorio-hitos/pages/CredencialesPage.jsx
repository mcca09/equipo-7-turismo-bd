import { useCallback, useEffect, useState } from 'react';
import ConfirmModal from '../../../shared/components/ConfirmModal.jsx';
import DataTable from '../../../shared/components/DataTable.jsx';
import NavIcon from '../../../shared/components/NavIcon.jsx';
import { useAuth } from '../../../shared/context/AuthContext.jsx';
import { formatDateTimeVE } from '../../../shared/utils/validators.js';
import { credencialesApi } from '../api/credencialesApi.js';
import CanjearCredencialModal from '../components/CanjearCredencialModal.jsx';
import EmitirCredencialModal from '../components/EmitirCredencialModal.jsx';

function estadoMeta(estado) {
  if (estado === 'emitido') return { cls: 'pill-amber', label: 'Por usar' };
  if (estado === 'canjeado') return { cls: 'pill-green', label: 'Canjeada' };
  if (estado === 'cancelado') return { cls: 'pill-red', label: 'Anulada' };
  return { cls: 'pill-gray', label: 'Vencida' };
}

export default function CredencialesPage({ onSelectCredencial, onNavigate, notify }) {
  const { user } = useAuth();
  const isInstitucion = user?.tipo_usuario === 'Institucion';
  const isVisitante = user?.tipo_usuario === 'Visitante';
  const isValidator = user?.tipo_usuario === 'Comercio' || user?.tipo_usuario === 'Guia';
  const canEmitir = isVisitante || isInstitucion;

  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 6, totalPages: 1, sortBy: 'fecha_hora_visita', sortDir: 'desc' });
  const [viewMode, setViewMode] = useState('cards');
  const [tabEstado, setTabEstado] = useState('Todos');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);

  const [cursorMode, setCursorMode] = useState(false);
  const [visitantesCatalogo, setVisitantesCatalogo] = useState([]);
  const [cursorVisitanteId, setCursorVisitanteId] = useState('');

  const [showEmitir, setShowEmitir] = useState(false);
  const [redeemTarget, setRedeemTarget] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    if (!isInstitucion) {
      setVisitantesCatalogo([]);
      setCursorVisitanteId('');
      return;
    }
    credencialesApi.catalogos().then((res) => {
      const lista = res.data?.visitantes || [];
      setVisitantesCatalogo(lista);
      if (lista.length > 0) {
        setCursorVisitanteId((prev) => prev || String(lista[0].id_usuario));
      }
    }).catch(() => {});
  }, [isInstitucion]);

  const loadCredenciales = useCallback(async (opts = {}) => {
    if (!user) {
      setRows([]);
      setCursorMode(false);
      return;
    }
    setCursorMode(false);
    setLoading(true);
    try {
      const res = await credencialesApi.listar({
        q: opts.q ?? query,
        estado: opts.estado ?? tabEstado,
        page: opts.page ?? meta.page,
        limit: opts.limit ?? meta.limit,
        sortBy: opts.sortBy ?? meta.sortBy,
        sortDir: opts.sortDir ?? meta.sortDir,
      });
      setRows(res.data.map((r) => ({ ...r, _rowKey: r.cod_verificacion })));
      setMeta(res.meta);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [user, query, tabEstado, meta.page, meta.limit, meta.sortBy, meta.sortDir, notify]);

  useEffect(() => {
    loadCredenciales({ page: 1 });
  }, [user?.id_usuario, query, tabEstado]);

  const handleVencerCursor = async () => {
    try {
      const res = await credencialesApi.vencerExpiradas();
      notify(`Actualizado: ${res.data.total_vencidas} pase(s) expirado(s) pasaron a estado vencido.`);
      loadCredenciales({ page: 1 });
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleConsultarCursorVisitante = async () => {
    if (!user || (!isVisitante && !isInstitucion)) return;
    const idVis = isVisitante ? Number(user.id_usuario) : Number(cursorVisitanteId);
    if (!idVis) {
      notify('Selecciona un visitante para consultar sus pases con cursor.', 'error');
      return;
    }
    setLoading(true);
    try {
      const res = await credencialesApi.listarPorCursor(idVis);
      setCursorMode(true);
      setRows(res.data.map((r) => ({ ...r, _rowKey: r.cod_verificacion })));
      setMeta((prev) => ({
        total: res.data.length,
        page: 1,
        limit: [5, 6, 10, 20].includes(prev.limit) ? prev.limit : 6,
        totalPages: 1,
        sortBy: 'fecha_hora_visita',
        sortDir: 'desc',
      }));
      notify(`Historial del visitante #${idVis}: ${res.data.length} pase(s)`);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const executeCancelar = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await credencialesApi.cancelar(cancelTarget.cod_verificacion);
      notify(`Pase ${cancelTarget.cod_verificacion} anulado.`);
      setCancelTarget(null);
      loadCredenciales();
    } catch (err) {
      notify(err.message, 'error');
      setCancelTarget(null);
    } finally {
      setCancelling(false);
    }
  };

  const canCancelRow = (r) =>
    r.estado === 'emitido' &&
    (isInstitucion || (isVisitante && Number(r.id_visitante) === Number(user?.id_usuario)));

  const openQr = (row) => {
    onSelectCredencial(row);
    onNavigate('credencial-qr');
  };

  const columns = [
    {
      key: 'cod_verificacion',
      label: 'Código',
      sortable: !cursorMode,
      render: (r) => (
        <div>
          <strong style={{ color: 'var(--green-900)' }}>{r.cod_verificacion}</strong>
          <div style={{ fontSize: '12px', color: 'var(--text-500)' }}>{r.visitante_nombre}</div>
        </div>
      ),
    },
    {
      key: 'nombre_hito',
      label: 'Destino y fecha',
      sortable: !cursorMode,
      render: (r) => (
        <div>
          <div style={{ fontWeight: 600 }}>{r.nombre_hito}</div>
          <div style={{ fontSize: '12px', color: 'var(--text-500)' }}>{formatDateTimeVE(r.fecha_hora_visita)}</div>
        </div>
      ),
    },
    {
      key: 'estado',
      label: 'Estado',
      sortable: !cursorMode,
      render: (r) => {
        const st = estadoMeta(r.estado);
        return <span className={`pill ${st.cls}`}>{st.label}</span>;
      },
    },
    {
      key: 'acciones',
      label: 'Acciones',
      render: (r) => (
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }} onClick={(e) => e.stopPropagation()}>
          <button type="button" className="btn-sm" onClick={() => openQr(r)}>
            <NavIcon name="qr" size={14} />
            <span>Ver QR</span>
          </button>
          {isValidator && r.estado === 'emitido' && (
            <button type="button" className="btn-sm solid" onClick={() => setRedeemTarget(r)}>
              Canjear
            </button>
          )}
          {canCancelRow(r) && (
            <button type="button" className="btn-danger-sm" onClick={() => setCancelTarget(r)}>
              Anular
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-hero">
        <div className="hero-top-row">
          <div>
            <div className="hero-kicker">Boletería Digital</div>
            <h1 className="hero-title">Credenciales y Pases QR</h1>
            <p className="hero-subtitle">
              {isVisitante
                ? 'Consulta, descarga o anula tus credenciales digitales de visita.'
                : isValidator
                ? 'Valida y canjea los códigos QR de los visitantes al ingresar.'
                : 'Emite nuevas credenciales, consulta el historial y administra vencimientos.'}
            </p>
          </div>
          {canEmitir && (
            <button type="button" className="btn-accent" onClick={() => setShowEmitir(true)}>
              <NavIcon name="plus" size={16} />
              <span>Emitir pase</span>
            </button>
          )}
        </div>
      </div>

      <div className="page-pad">
        {!user ? null : (
          <>
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
                <div className="dt-search-wrap" style={{ flex: 1 }}>
                  <span className="dt-search-icon">
                    <NavIcon name="search" size={16} />
                  </span>
                  <input
                    type="text"
                    className="form-input dt-search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Buscar por código RV-, hito o visitante..."
                  />
                </div>

                <div className="segmented-control" style={{ flex: '0 0 auto' }}>
                  <button
                    type="button"
                    className={`segment-btn ${viewMode === 'cards' ? 'active' : ''}`}
                    onClick={() => setViewMode('cards')}
                  >
                    <NavIcon name="grid" size={15} />
                    <span>Tarjetas</span>
                  </button>
                  <button
                    type="button"
                    className={`segment-btn ${viewMode === 'table' ? 'active' : ''}`}
                    onClick={() => setViewMode('table')}
                  >
                    <NavIcon name="list" size={15} />
                    <span>Tabla</span>
                  </button>
                </div>
              </div>

              <div className="segmented-control">
                {(isValidator
                  ? [
                      { id: 'Todos', label: 'Todos' },
                      { id: 'emitido', label: 'Por usar' },
                      { id: 'canjeado', label: 'Mis canjes' },
                    ]
                  : [
                      { id: 'Todos', label: 'Todos' },
                      { id: 'emitido', label: 'Por usar' },
                      { id: 'canjeado', label: 'Canjeados' },
                      { id: 'historial', label: 'Historial' },
                    ]
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className={`segment-btn ${tabEstado === t.id && !cursorMode ? 'active' : ''}`}
                    onClick={() => {
                      if (tabEstado === t.id && cursorMode) loadCredenciales({ page: 1 });
                      else setTabEstado(t.id);
                    }}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {(isInstitucion || isVisitante) && (
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                  {isInstitucion && (
                    <button type="button" className="btn-sm" onClick={handleVencerCursor}>
                      <NavIcon name="refresh" size={14} />
                      <span>Actualizar vencidos</span>
                    </button>
                  )}

                  {isVisitante && (
                    <button
                      type="button"
                      className="btn-sm"
                      onClick={() => loadCredenciales({ page: 1 })}
                    >
                      <NavIcon name="refresh" size={14} />
                      <span>Recargar mis pases</span>
                    </button>
                  )}

                  {isInstitucion && visitantesCatalogo.length > 0 && (
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
                      <select
                        className="form-select"
                        style={{ width: 'auto', padding: '6px 10px', fontSize: '12.5px' }}
                        value={cursorVisitanteId}
                        onChange={(e) => setCursorVisitanteId(e.target.value)}
                        aria-label="Visitante para consultar historial"
                      >
                        {visitantesCatalogo.map((v) => (
                          <option key={v.id_usuario} value={v.id_usuario}>
                            {v.nombres} {v.apellidos} ({v.documento})
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        className={`btn-sm ${cursorMode ? 'solid' : ''}`}
                        onClick={handleConsultarCursorVisitante}
                      >
                        <NavIcon name="user" size={14} />
                        <span>Consultar historial por visitante</span>
                      </button>
                    </div>
                  )}

                  {cursorMode && (
                    <button type="button" className="btn-sm" onClick={() => loadCredenciales({ page: 1 })}>
                      <NavIcon name="close" size={14} />
                      <span>Ver listado completo</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            {viewMode === 'cards' ? (
              <>
                {loading ? (
                  <div className="card" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-500)' }}>
                    Cargando credenciales...
                  </div>
                ) : rows.length === 0 ? (
                  <div className="card" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-500)' }}>
                    No hay credenciales registradas con ese filtro.
                  </div>
                ) : (
                  <div className="cards-grid">
                    {rows.map((r) => {
                      const st = estadoMeta(r.estado);
                      return (
                        <article key={r._rowKey} className="feature-card" onClick={() => openQr(r)}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontWeight: 800, fontSize: '15px', color: 'var(--green-900)', letterSpacing: '0.03em' }}>
                              {r.cod_verificacion}
                            </span>
                            <span className={`pill ${st.cls}`}>{st.label}</span>
                          </div>

                          <div>
                            <h2 style={{ fontSize: '16.5px', fontWeight: 700, color: 'var(--text-900)' }}>
                              {r.nombre_hito}
                            </h2>
                            <div style={{ fontSize: '12.5px', color: 'var(--text-500)', marginTop: '3px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                              <NavIcon name="user" size={13} />
                              <span>{r.visitante_nombre}</span>
                            </div>
                            <div style={{ fontSize: '12.5px', color: 'var(--text-500)', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                              <NavIcon name="clock" size={13} />
                              <span>{formatDateTimeVE(r.fecha_hora_visita)}</span>
                            </div>
                          </div>

                          <div
                            style={{ marginTop: 'auto', paddingTop: '10px', borderTop: '1px solid var(--border-100)', display: 'flex', gap: '6px', flexWrap: 'wrap' }}
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button type="button" className="btn-sm" onClick={() => openQr(r)}>
                              <NavIcon name="qr" size={14} />
                              <span>Abrir pase QR</span>
                            </button>
                            {isValidator && r.estado === 'emitido' && (
                              <button type="button" className="btn-sm solid" onClick={() => setRedeemTarget(r)}>
                                <NavIcon name="check" size={14} />
                                <span>Canjear</span>
                              </button>
                            )}
                            {canCancelRow(r) && (
                              <button type="button" className="btn-danger-sm" onClick={() => setCancelTarget(r)}>
                                Anular
                              </button>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}

                <div className="card" style={{ padding: '12px 16px' }}>
                  <div className="dt-footer" style={{ marginTop: 0 }}>
                    <span>
                      {cursorMode
                        ? `Historial por visitante: ${rows.length} registro(s)`
                        : (
                          <>
                            Mostrando <strong>{rows.length}</strong> de <strong>{meta.total}</strong> · Página {meta.page} de {meta.totalPages}
                          </>
                        )}
                    </span>
                    <div className="dt-pager">
                      <select
                        className="form-select"
                        style={{ width: 'auto', padding: '6px 10px', fontSize: '12.5px' }}
                        value={meta.limit}
                        disabled={cursorMode || loading}
                        onChange={(e) => loadCredenciales({ limit: Number(e.target.value), page: 1 })}
                        aria-label="Registros por página"
                      >
                        <option value={5}>5 por pág.</option>
                        <option value={6}>6 por pág.</option>
                        <option value={10}>10 por pág.</option>
                        <option value={20}>20 por pág.</option>
                      </select>
                      <button
                        type="button"
                        className="btn-sm"
                        disabled={cursorMode || meta.page <= 1 || loading}
                        onClick={() => loadCredenciales({ page: meta.page - 1 })}
                      >
                        Anterior
                      </button>
                      <button
                        type="button"
                        className="btn-sm"
                        disabled={cursorMode || meta.page >= meta.totalPages || loading}
                        onClick={() => loadCredenciales({ page: meta.page + 1 })}
                      >
                        Siguiente
                      </button>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="card">
                <DataTable
                  columns={columns}
                  rows={rows}
                  meta={meta}
                  loading={loading}
                  limitDisabled={cursorMode}
                  onSort={(col) => {
                    if (cursorMode) return;
                    loadCredenciales({
                      sortBy: col,
                      sortDir: meta.sortBy === col && meta.sortDir === 'asc' ? 'desc' : 'asc',
                      page: 1,
                    });
                  }}
                  onPageChange={(p) => !cursorMode && loadCredenciales({ page: p })}
                  onLimitChange={(l) => !cursorMode && loadCredenciales({ limit: l, page: 1 })}
                  onRowClick={openQr}
                />
              </div>
            )}
          </>
        )}
      </div>

      {showEmitir && (
        <EmitirCredencialModal
          onClose={() => setShowEmitir(false)}
          notify={notify}
          onCreated={(cred) => {
            setShowEmitir(false);
            onSelectCredencial(cred);
            onNavigate('credencial-qr');
          }}
        />
      )}

      {redeemTarget && (
        <CanjearCredencialModal
          credencial={redeemTarget}
          onClose={() => setRedeemTarget(null)}
          notify={notify}
          onRedeemed={() => {
            setRedeemTarget(null);
            loadCredenciales();
          }}
        />
      )}

      {cancelTarget && (
        <ConfirmModal
          title={`Anular pase ${cancelTarget.cod_verificacion}`}
          message={`¿Confirmas anular el pase digital para "${cancelTarget.nombre_hito}"? Una vez anulado no podrá usarse para ingresar.`}
          confirmLabel="Sí, anular pase"
          loading={cancelling}
          onConfirm={executeCancelar}
          onClose={() => setCancelTarget(null)}
        />
      )}
    </div>
  );
}
