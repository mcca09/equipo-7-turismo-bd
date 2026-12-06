import { useCallback, useEffect, useMemo, useState } from 'react';
import NavIcon from '../../../shared/components/NavIcon.jsx';
import ReportTable from '../../../shared/components/ReportTable.jsx';
import {
  downloadCsv,
  formatCategoryLabel,
  formatEmissionDate,
  formatNumber,
  getStatusClass,
} from '../../../shared/utils/formatters.js';
import { exportReportPdf } from '../../../shared/utils/pdfExport.js';
import { reportesApi } from '../api/reportesApi.js';
import HitoQuickModal from '../components/HitoQuickModal.jsx';

export default function ReporteHitosPage({ catalogos, notify, refreshTick = 0 }) {
  const [idEstado, setIdEstado] = useState('');
  const [idMunicipio, setIdMunicipio] = useState('');
  const [estadoOperativo, setEstadoOperativo] = useState('Todos');
  const [categoria, setCategoria] = useState('Todas');
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState('cursor');

  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
    sortBy: 'nombre_hito',
    sortDir: 'asc',
  });
  const [resumen, setResumen] = useState({
    total: 0,
    disponibles: 0,
    en_restauracion: 0,
    clausurados: 0,
    cerrados: 0,
    total_canjes: 0,
  });
  const [source, setSource] = useState('fn_cursor_hitos_por_municipio (REFCURSOR)');
  const [loading, setLoading] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [error, setError] = useState('');

  const [selectedHito, setSelectedHito] = useState(null);
  const [loadingHito, setLoadingHito] = useState(false);

  const estados = catalogos?.estados || [];
  const allMunicipios = catalogos?.municipios || [];

  const municipiosDisponibles = useMemo(() => {
    if (!idEstado) return allMunicipios;
    return allMunicipios.filter((m) => String(m.id_estado) === String(idEstado));
  }, [allMunicipios, idEstado]);

  const selectedEstadoObj = useMemo(
    () => estados.find((e) => String(e.id_estado) === String(idEstado)) || null,
    [estados, idEstado]
  );
  const selectedMunicipioObj = useMemo(
    () => allMunicipios.find((m) => String(m.id_municipio) === String(idMunicipio)) || null,
    [allMunicipios, idMunicipio]
  );

  const buildFilterParams = useCallback(
    (overrides = {}) => ({
      id_estado: overrides.id_estado ?? idEstado,
      id_municipio: overrides.id_municipio ?? idMunicipio,
      estado_operativo: overrides.estado_operativo ?? estadoOperativo,
      categoria: overrides.categoria ?? categoria,
      q: overrides.q ?? query,
      mode: overrides.mode ?? mode,
      sortBy: overrides.sortBy ?? meta.sortBy,
      sortDir: overrides.sortDir ?? meta.sortDir,
      page: overrides.page ?? meta.page,
      limit: overrides.limit ?? meta.limit,
    }),
    [
      idEstado,
      idMunicipio,
      estadoOperativo,
      categoria,
      query,
      mode,
      meta.sortBy,
      meta.sortDir,
      meta.page,
      meta.limit,
    ]
  );

  const fetchReport = useCallback(
    async (overrides = {}, showToast = false) => {
      setLoading(true);
      setError('');
      try {
        const res = await reportesApi.rep02(buildFilterParams(overrides));
        setRows(
          res.data.map((r) => ({
            ...r,
            _rowKey: String(r.id_hito),
          }))
        );
        setMeta(res.meta);
        if (res.resumenOperativo) setResumen(res.resumenOperativo);
        if (res.source) setSource(res.source);
        if (showToast) {
          notify(`REP-02 actualizado (${res.meta.total} hitos encontrados).`);
        }
      } catch (err) {
        setError(err.message);
        notify(err.message, 'error');
      } finally {
        setLoading(false);
      }
    },
    [buildFilterParams, notify]
  );

  useEffect(() => {
    fetchReport({ page: 1 });
  }, [idEstado, idMunicipio, estadoOperativo, categoria, query, mode, refreshTick]);

  const handleEstadoChange = (newIdEstado) => {
    setIdEstado(newIdEstado);
    setIdMunicipio('');
  };

  const handleMunicipioChange = (newIdMunicipio) => {
    setIdMunicipio(newIdMunicipio);
    if (newIdMunicipio) {
      const mun = allMunicipios.find((m) => String(m.id_municipio) === String(newIdMunicipio));
      if (mun && String(mun.id_estado) !== String(idEstado)) {
        setIdEstado(String(mun.id_estado));
      }
    }
  };

  const handleSort = (col) => {
    const nextDir = meta.sortBy === col && meta.sortDir === 'asc' ? 'desc' : 'asc';
    fetchReport({ sortBy: col, sortDir: nextDir, page: 1 });
  };

  const handleRowClick = async (row) => {
    setLoadingHito(true);
    setSelectedHito(null);
    try {
      const res = await reportesApi.rep02HitoDetalle(row.id_hito);
      setSelectedHito(res.data);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoadingHito(false);
    }
  };

  const subtitleText = `${selectedEstadoObj ? selectedEstadoObj.nombre_estado : 'Todos los Estados'} · ${
    selectedMunicipioObj
      ? `Municipio ${selectedMunicipioObj.nombre_municipio}`
      : 'Todos los Municipios'
  }`;

  const handleExportCsv = async () => {
    try {
      const res = await reportesApi.rep02Export(buildFilterParams());
      downloadCsv(
        'REP-02_Estado_Operativo_Hitos.csv',
        [
          'Estado',
          'Municipio',
          'Parroquia',
          'Nombre del Hito',
          'Categoría',
          'Estado Operativo',
          'Horario',
          'Credenciales Canjeadas',
        ],
        res.data.map((r) => [
          r.nombre_estado,
          r.nombre_municipio,
          r.nombre_parroquia,
          r.nombre_hito,
          formatCategoryLabel(r.categorias),
          r.estado_operativo,
          r.horario_visita,
          r.total_credenciales_canjeadas,
        ])
      );
      notify('Archivo CSV de REP-02 descargado.');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleExportPdf = async () => {
    setExportingPdf(true);
    try {
      const res = await reportesApi.rep02Export(buildFilterParams());
      const allRows = res.data || [];
      const opRes = res.resumenOperativo || resumen;
      const emissionDate = formatEmissionDate();

      exportReportPdf({
        filename: 'REP-02_Estado_Operativo_Hitos.pdf',
        reportCode: 'REP-02',
        title: 'Reporte de Hitos Turísticos',
        subtitle: subtitleText,
        emissionDate,
        filtersText: `${subtitleText} · Estado operativo: ${estadoOperativo} · Categoría: ${
          categoria === 'Todas' ? 'Todas' : formatCategoryLabel(categoria)
        }${query ? ` · Búsqueda: "${query}"` : ''}`,
        source: res.source || source,
        headerVariant: 'soft',
        kpis: [
          { label: 'Hitos en filtro', value: formatNumber(opRes.total), highlight: true },
          { label: 'Disponibles', value: formatNumber(opRes.disponibles) },
          { label: 'En restauración', value: formatNumber(opRes.en_restauracion) },
          {
            label: 'Clausurados / Cerrados',
            value: formatNumber((opRes.clausurados || 0) + (opRes.cerrados || 0)),
          },
          { label: 'Canjes verificados', value: formatNumber(opRes.total_canjes) },
        ],
        head: [['Nombre del Hito', 'Parroquia', 'Categoría', 'Estado Operativo', 'Horario', 'Canjes']],
        body: allRows.map((r) => [
          `${r.nombre_hito}\n(${r.nombre_municipio}, ${r.nombre_estado})`,
          r.nombre_parroquia,
          formatCategoryLabel(r.categorias),
          r.estado_operativo,
          r.horario_visita,
          formatNumber(r.total_credenciales_canjeadas),
        ]),
        foot: [
          [
            `Total de hitos: ${formatNumber(allRows.length)}`,
            '',
            '',
            `${formatNumber(opRes.disponibles)} disponibles`,
            '',
            formatNumber(opRes.total_canjes),
          ],
        ],
        columnStyles: {
          4: { cellWidth: 26 },
          5: { halign: 'right', fontStyle: 'bold', cellWidth: 16 },
        },
        footnote:
          'Horario en hora local de Venezuela (UTC-4). Se contabilizan credenciales digitales en estado canjeado. La columna de calificación promedio (Rating 1-5 del boceto) corresponde a la tabla evaluacion y se integra en develop.',
      });
      notify('PDF REP-02_Estado_Operativo_Hitos.pdf descargado.');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setExportingPdf(false);
    }
  };

  const columns = [
    {
      key: 'nombre_hito',
      label: 'Nombre del Hito',
      sortable: true,
      render: (r) => (
        <div>
          <strong style={{ color: 'var(--text-900)' }}>{r.nombre_hito}</strong>
          <div style={{ fontSize: '11.5px', color: 'var(--text-400)', marginTop: '1px' }}>
            {r.nombre_municipio}, {r.nombre_estado}
          </div>
        </div>
      ),
    },
    {
      key: 'nombre_parroquia',
      label: 'Parroquia',
      sortable: true,
    },
    {
      key: 'categorias',
      label: 'Categoría',
      sortable: true,
      render: (r) => formatCategoryLabel(r.categorias),
    },
    {
      key: 'estado_operativo',
      label: 'Estado Operativo',
      sortable: true,
      render: (r) => (
        <span className={`status-indicator ${getStatusClass(r.estado_operativo)}`}>
          <span className="status-square" />
          <span>{r.estado_operativo}</span>
        </span>
      ),
    },
    {
      key: 'horario_visita',
      label: 'Horario',
      sortable: true,
      render: (r) => (
        <span style={{ fontSize: '12.5px', whiteSpace: 'nowrap' }}>{r.horario_visita}</span>
      ),
    },
    {
      key: 'total_credenciales_canjeadas',
      label: 'Canjes',
      sortable: true,
      align: 'right',
      render: (r) => (
        <strong style={{ color: 'var(--text-900)' }}>
          {formatNumber(r.total_credenciales_canjeadas)}
        </strong>
      ),
    },
  ];

  return (
    <section className="report-sheet" aria-label="REP-02 Reporte de Hitos Turísticos">
      <div className="report-banner">
        <div className="report-banner-meta">
          <span className="report-banner-brand">
            <NavIcon name="pin" size={16} />
            <span>Rutas Venezuela</span>
          </span>
          <span className="report-banner-tag">REGISTRO TURÍSTICO</span>
        </div>
        <h1 className="report-banner-title">Reporte de Hitos Turísticos</h1>
        <p className="report-banner-subtitle">{subtitleText}</p>
      </div>

      <div className="report-body">
        <div className="filters-header">
          <span className="filters-title">Filtros de consulta</span>
          <span className="filters-emission">Emisión: {formatEmissionDate()}</span>
        </div>

        <div className="report-filter-grid no-print">
          <div>
            <label htmlFor="rep02-estado" className="form-label">
              Estado
            </label>
            <select
              id="rep02-estado"
              className="form-select"
              value={idEstado}
              onChange={(e) => handleEstadoChange(e.target.value)}
            >
              <option value="">Todos</option>
              {estados.map((e) => (
                <option key={e.id_estado} value={String(e.id_estado)}>
                  {e.nombre_estado}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="rep02-municipio" className="form-label">
              Municipio
            </label>
            <select
              id="rep02-municipio"
              className="form-select"
              value={idMunicipio}
              onChange={(e) => handleMunicipioChange(e.target.value)}
            >
              <option value="">Todos</option>
              {municipiosDisponibles.map((m) => (
                <option key={m.id_municipio} value={String(m.id_municipio)}>
                  {!idEstado ? `${m.nombre_municipio} (${m.nombre_estado})` : m.nombre_municipio}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="rep02-operativo" className="form-label">
              Estado Operativo
            </label>
            <select
              id="rep02-operativo"
              className="form-select"
              value={estadoOperativo}
              onChange={(e) => setEstadoOperativo(e.target.value)}
            >
              <option value="Todos">Todos</option>
              {(catalogos?.estadosOperativos || []).map((op) => (
                <option key={op} value={op}>
                  {op}
                </option>
              ))}
            </select>
          </div>

          <div>
            <button
              type="button"
              className="btn-primary"
              onClick={() => fetchReport({ page: 1 }, true)}
              disabled={loading}
            >
              Generar
            </button>
          </div>
        </div>

        <div className="kpi-strip">
          <div className="kpi-card highlight">
            <div className="kpi-label">Hitos en filtro</div>
            <div className="kpi-value">{formatNumber(resumen.total)}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Disponibles</div>
            <div className="kpi-value" style={{ color: 'var(--green-800)' }}>
              {formatNumber(resumen.disponibles)}
            </div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">En restauración</div>
            <div className="kpi-value" style={{ color: 'var(--amber-700)' }}>
              {formatNumber(resumen.en_restauracion)}
            </div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Clausurados / Cerrados</div>
            <div className="kpi-value" style={{ color: 'var(--red-600)' }}>
              {formatNumber((resumen.clausurados || 0) + (resumen.cerrados || 0))}
            </div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Credenciales canjeadas</div>
            <div className="kpi-value">{formatNumber(resumen.total_canjes)}</div>
          </div>
        </div>

        <div className="report-toolbar no-print">
          <div style={{ display: 'flex', gap: '8px', flex: 1, flexWrap: 'wrap', alignItems: 'center' }}>
            <div className="search-wrap">
              <span className="search-icon">
                <NavIcon name="search" size={15} />
              </span>
              <input
                type="text"
                className="form-input search-input"
                placeholder="Buscar hito, parroquia o categoría..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>

            <select
              className="form-select"
              style={{ width: 'auto', minWidth: '175px' }}
              value={categoria}
              onChange={(e) => setCategoria(e.target.value)}
              aria-label="Filtrar por categoría de hito"
            >
              <option value="Todas">Todas las categorías</option>
              {(catalogos?.categorias || []).map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="toolbar-actions">
            <button
              type="button"
              className={`btn-sm ${mode === 'cursor' ? 'active' : ''}`}
              onClick={() => setMode('cursor')}
              title="Consultar mediante cursor explícito REFCURSOR (fn_cursor_hitos_por_municipio)"
            >
              Cursor REFCURSOR
            </button>
            <button
              type="button"
              className={`btn-sm ${mode === 'function' ? 'active' : ''}`}
              onClick={() => setMode('function')}
              title="Consultar mediante fn_reporte_estado_hitos"
            >
              Función SQL
            </button>
            <button type="button" className="btn-outline" onClick={handleExportCsv}>
              <NavIcon name="download" size={15} />
              <span>CSV</span>
            </button>
            <button
              type="button"
              className="btn-outline"
              onClick={handleExportPdf}
              disabled={exportingPdf}
            >
              <NavIcon name="printer" size={15} />
              <span>{exportingPdf ? 'Generando PDF...' : 'Exportar PDF'}</span>
            </button>
          </div>
        </div>

        {error && <div className="alert-error">{error}</div>}

        <div className="section-head">
          <h2 className="section-title">Hitos turísticos registrados</h2>
          <span className="section-count">
            {meta.total} {meta.total === 1 ? 'registro' : 'registros'}
          </span>
        </div>

        <ReportTable
          columns={columns}
          rows={rows}
          meta={meta}
          headerVariant="soft"
          loading={loading}
          onSort={handleSort}
          onPageChange={(p) => fetchReport({ page: p })}
          onLimitChange={(l) => fetchReport({ limit: l, page: 1 })}
          onRowClick={handleRowClick}
        />

        <div className="report-footnote">
          <div>
            <p>
              Datos reales desde PostgreSQL (<code>rutas_venezuela</code>) · Haz clic en cualquier
              fila para abrir la ficha técnica del hito.
            </p>
            <p>
              Horario en hora local de Venezuela (UTC−4). Se contabilizan credenciales digitales en
              estado <code>canjeado</code> por hito turístico. La columna de calificación promedio
              (Rating 1–5 del boceto) corresponde a la tabla <code>evaluacion</code> y se integra en{' '}
              <code>develop</code>.
            </p>
          </div>
          <span className="source-pill">
            <NavIcon name="database" size={13} />
            <span>Origen: {source}</span>
          </span>
        </div>
      </div>

      <HitoQuickModal
        hito={selectedHito}
        loading={loadingHito}
        onClose={() => {
          setSelectedHito(null);
          setLoadingHito(false);
        }}
      />
    </section>
  );
}
