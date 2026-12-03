import { useCallback, useEffect, useState } from 'react';
import DataTable from '../../../shared/components/DataTable.jsx';
import NavIcon from '../../../shared/components/NavIcon.jsx';
import { useAuth } from '../../../shared/context/AuthContext.jsx';
import {
  CATEGORIAS_HITO,
  ESTADOS_OPERATIVOS_HITO,
  formatCategoryLabel,
} from '../../../shared/utils/validators.js';
import { hitosApi } from '../api/hitosApi.js';
import { territorioApi } from '../api/territorioApi.js';
import HitoFormModal from '../components/HitoFormModal.jsx';

function statusPillClass(estado) {
  if (estado === 'Disponible') return 'pill-green';
  if (estado === 'En restauración') return 'pill-amber';
  if (estado === 'Clausurado temporalmente') return 'pill-red';
  return 'pill-gray';
}

export default function HitosCatalogoPage({ onSelectHito, onNavigate, notify }) {
  const { user } = useAuth();
  const isInstitucion = user?.tipo_usuario === 'Institucion';
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 6, totalPages: 1, sortBy: 'nombre_hito', sortDir: 'asc' });
  const [viewMode, setViewMode] = useState('cards'); // 'cards' | 'table'
  const [query, setQuery] = useState('');
  const [estados, setEstados] = useState([]);
  const [estadoFiltro, setEstadoFiltro] = useState('Todos');
  const [estadoOpFiltro, setEstadoOpFiltro] = useState('Todos');
  const [catFiltro, setCatFiltro] = useState('Todas');
  const [loading, setLoading] = useState(false);
  const [showCreate, setShowCreate] = useState(false);

  useEffect(() => {
    territorioApi.getEstados().then((res) => setEstados(res.data)).catch(() => {});
  }, []);

  const loadHitos = useCallback(async (opts = {}) => {
    setLoading(true);
    try {
      const res = await hitosApi.listar({
        q: opts.q ?? query,
        id_estado: opts.id_estado ?? estadoFiltro,
        estado_operativo: opts.estado_operativo ?? estadoOpFiltro,
        categoria: opts.categoria ?? catFiltro,
        page: opts.page ?? meta.page,
        limit: opts.limit ?? meta.limit,
        sortBy: opts.sortBy ?? meta.sortBy,
        sortDir: opts.sortDir ?? meta.sortDir,
      });
      setRows(
        res.data.map((r) => ({
          ...r,
          _rowKey: String(r.id_hito),
        }))
      );
      setMeta(res.meta);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [query, estadoFiltro, estadoOpFiltro, catFiltro, meta.page, meta.limit, meta.sortBy, meta.sortDir, notify]);

  useEffect(() => {
    loadHitos({ page: 1 });
  }, [query, estadoFiltro, estadoOpFiltro, catFiltro]);

  const openHito = (row) => {
    onSelectHito(row);
    onNavigate('hito-detalle');
  };

  const columns = [
    {
      key: 'nombre_hito',
      label: 'Destino o Hito',
      sortable: true,
      render: (r) => (
        <div>
          <div style={{ fontWeight: 700, color: 'var(--text-900)' }}>{r.nombre_hito}</div>
          <div style={{ fontSize: '12px', color: 'var(--text-500)' }}>
            {r.nombre_parroquia}, {r.nombre_municipio} · {r.nombre_estado}
          </div>
        </div>
      ),
    },
    {
      key: 'categorias',
      label: 'Categorías',
      render: (r) => <span style={{ fontSize: '12.5px' }}>{formatCategoryLabel(r.categorias)}</span>,
    },
    {
      key: 'estado_operativo',
      label: 'Disponibilidad',
      sortable: true,
      render: (r) => <span className={`pill ${statusPillClass(r.estado_operativo)}`}>{r.estado_operativo}</span>,
    },
    { key: 'horario_visita', label: 'Horario' },
  ];

  return (
    <div>
      <div className="page-hero">
        <div className="hero-top-row">
          <div>
            <div className="hero-kicker">Explora Venezuela</div>
            <h1 className="hero-title">Catálogo de Hitos Turísticos</h1>
            <p className="hero-subtitle">
              Descubre monumentos históricos, reservas naturales y sitios culturales listos para visitar.
            </p>
          </div>
          {isInstitucion && (
            <button type="button" className="btn-accent" onClick={() => setShowCreate(true)}>
              <NavIcon name="plus" size={16} />
              <span>Agregar hito</span>
            </button>
          )}
        </div>
      </div>

      <div className="page-pad">
        {/* Barra amigable de búsqueda, filtros y vista */}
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
                placeholder="Buscar hito, ciudad o estado..."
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

          <div className="form-row-3">
            <select className="form-select" value={estadoFiltro} onChange={(e) => setEstadoFiltro(e.target.value)} aria-label="Filtrar por estado">
              <option value="Todos">Estados: Todos</option>
              {estados.map((e) => <option key={e.id_estado} value={String(e.id_estado)}>{e.nombre_estado}</option>)}
            </select>
            <select className="form-select" value={estadoOpFiltro} onChange={(e) => setEstadoOpFiltro(e.target.value)} aria-label="Filtrar por disponibilidad">
              <option value="Todos">Estatus: Todos</option>
              {ESTADOS_OPERATIVOS_HITO.map((op) => <option key={op} value={op}>{op}</option>)}
            </select>
            <select className="form-select" value={catFiltro} onChange={(e) => setCatFiltro(e.target.value)} aria-label="Filtrar por categoría">
              <option value="Todas">Categorías: Todas</option>
              {CATEGORIAS_HITO.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </div>

          {viewMode === 'cards' && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
              <span style={{ fontSize: '12.5px', color: 'var(--text-500)' }}>
                {meta.total} destino(s) encontrados
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '12.5px', color: 'var(--text-500)' }}>Ordenar por:</span>
                <select
                  className="form-select"
                  style={{ width: 'auto', padding: '6px 10px', fontSize: '12.5px' }}
                  value={`${meta.sortBy}:${meta.sortDir}`}
                  onChange={(e) => {
                    const [sortBy, sortDir] = e.target.value.split(':');
                    loadHitos({ sortBy, sortDir, page: 1 });
                  }}
                >
                  <option value="nombre_hito:asc">Nombre (A–Z)</option>
                  <option value="nombre_hito:desc">Nombre (Z–A)</option>
                  <option value="nombre_estado:asc">Estado</option>
                  <option value="altitud:desc">Mayor altitud</option>
                  <option value="total_credenciales_emitidas:desc">Más visitados</option>
                </select>
              </div>
            </div>
          )}
        </div>

        {viewMode === 'cards' ? (
          <>
            {loading ? (
              <div className="card" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-500)' }}>
                Cargando destinos...
              </div>
            ) : rows.length === 0 ? (
              <div className="card" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-500)' }}>
                No encontramos hitos con los filtros seleccionados.
              </div>
            ) : (
              <div className="cards-grid">
                {rows.map((h) => (
                  <article
                    key={h._rowKey}
                    className="feature-card"
                    onClick={() => openHito(h)}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                      <span className={`pill ${statusPillClass(h.estado_operativo)}`}>
                        {h.estado_operativo}
                      </span>
                      <span style={{ fontSize: '12px', color: 'var(--text-500)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <NavIcon name="mountain" size={14} />
                        <span>{h.altitud} m</span>
                      </span>
                    </div>

                    <div>
                      <h2 style={{ fontSize: '17px', fontWeight: 800, color: 'var(--text-900)', lineHeight: 1.25 }}>
                        {h.nombre_hito}
                      </h2>
                      <div style={{ fontSize: '12.5px', color: 'var(--text-500)', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <NavIcon name="pin" size={14} />
                        <span>{h.nombre_parroquia}, {h.nombre_municipio} · {h.nombre_estado}</span>
                      </div>
                    </div>

                    <p style={{ fontSize: '13px', color: 'var(--text-700)', lineHeight: 1.45, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      {h.descripcion}
                    </p>

                    <div style={{ marginTop: 'auto', paddingTop: '10px', borderTop: '1px solid var(--border-100)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--green-800)' }}>
                        {formatCategoryLabel(h.categorias)}
                      </span>
                      <span style={{ fontSize: '12px', color: 'var(--text-500)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <NavIcon name="clock" size={13} />
                        <span>{h.horario_visita}</span>
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            )}

            <div className="card" style={{ padding: '12px 16px' }}>
              <div className="dt-footer" style={{ marginTop: 0 }}>
                <span>
                  Mostrando <strong>{rows.length}</strong> de <strong>{meta.total}</strong> · Página {meta.page} de {meta.totalPages}
                </span>
                <div className="dt-pager">
                  <select
                    className="form-select"
                    style={{ width: 'auto', padding: '6px 10px', fontSize: '12.5px' }}
                    value={meta.limit}
                    onChange={(e) => loadHitos({ limit: Number(e.target.value), page: 1 })}
                  >
                    <option value={6}>6 por pág.</option>
                    <option value={10}>10 por pág.</option>
                    <option value={20}>20 por pág.</option>
                  </select>
                  <button
                    type="button"
                    className="btn-sm"
                    disabled={meta.page <= 1 || loading}
                    onClick={() => loadHitos({ page: meta.page - 1 })}
                  >
                    Anterior
                  </button>
                  <button
                    type="button"
                    className="btn-sm"
                    disabled={meta.page >= meta.totalPages || loading}
                    onClick={() => loadHitos({ page: meta.page + 1 })}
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
              onSort={(col) =>
                loadHitos({
                  sortBy: col,
                  sortDir: meta.sortBy === col && meta.sortDir === 'asc' ? 'desc' : 'asc',
                  page: 1,
                })
              }
              onPageChange={(p) => loadHitos({ page: p })}
              onLimitChange={(l) => loadHitos({ limit: l, page: 1 })}
              onRowClick={openHito}
            />
          </div>
        )}
      </div>

      {showCreate && (
        <HitoFormModal
          onClose={() => setShowCreate(false)}
          notify={notify}
          onSaved={(newHito) => {
            setShowCreate(false);
            loadHitos({ page: 1 });
            if (newHito) onSelectHito(newHito);
          }}
        />
      )}
    </div>
  );
}
