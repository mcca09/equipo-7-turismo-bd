import { useCallback, useEffect, useMemo, useState } from 'react';
import NavIcon from '../../../shared/components/NavIcon.jsx';
import ReportTable from '../../../shared/components/ReportTable.jsx';
import { downloadCsv, formatEmissionDate, formatNumber } from '../../../shared/utils/formatters.js';
import { reportesKevinApi } from '../api/reportesApi.js';
import { exportKevinReportPdf } from '../utils/pdfExport.js';

function formatDur(min) {
  const n = Number(min || 0);
  const h = Math.floor(n / 60);
  const m = n % 60;
  return h > 0 ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m`;
}

export default function ReporteRutasIncidenciasPage({ catalogos, notify, refreshTick = 0 }) {
  const [idEstado, setIdEstado] = useState('');
  const [idMunicipio, setIdMunicipio] = useState('');
  const [severidad, setSeveridad] = useState('Todos');
  const [tipoRuta, setTipoRuta] = useState('Todas');
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState('cursor');

  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 10, totalPages: 1, sortBy: 'nombre_ruta', sortDir: 'asc' });
  const [resumen, setResumen] = useState({ total: 0, criticas: 0, activas: 0, preliminares: 0, resueltas: 0 });
  const [source, setSource] = useState('fn_cursor_reporte_rutas_incidencias (REFCURSOR)');
  const [loading, setLoading] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [error, setError] = useState('');

  const estados = catalogos?.estados || [];
  const allMunicipios = catalogos?.municipios || [];

  const municipiosDisponibles = useMemo(() => {
    if (!idEstado) return allMunicipios;
    return allMunicipios.filter((m) => String(m.id_estado) === String(idEstado));
  }, [allMunicipios, idEstado]);

  const selectedEstado = useMemo(() => estados.find((e) => String(e.id_estado) === String(idEstado)) || null, [estados, idEstado]);
  const selectedMunicipio = useMemo(() => allMunicipios.find((m) => String(m.id_municipio) === String(idMunicipio)) || null, [allMunicipios, idMunicipio]);

  const buildParams = useCallback(
    (overrides = {}) => ({
      id_estado: overrides.id_estado ?? idEstado,
      id_municipio: overrides.id_municipio ?? idMunicipio,
      severidad: overrides.severidad ?? severidad,
      tipo_ruta: overrides.tipo_ruta ?? tipoRuta,
      q: overrides.q ?? query,
      mode: overrides.mode ?? mode,
      sortBy: overrides.sortBy ?? meta.sortBy,
      sortDir: overrides.sortDir ?? meta.sortDir,
      page: overrides.page ?? meta.page,
      limit: overrides.limit ?? meta.limit,
    }),
    [idEstado, idMunicipio, severidad, tipoRuta, query, mode, meta.sortBy, meta.sortDir, meta.page, meta.limit]
  );

  const fetchReport = useCallback(
    async (overrides = {}, showToast = false) => {
      setLoading(true);
      setError('');
      try {
        const res = await reportesKevinApi.rep04(buildParams(overrides));
        setRows(res.data.map((r, i) => ({ ...r, _rowKey: `${r.id_ruta}-${r.nro_reporte || i}` })));
        setMeta(res.meta);
        if (res.resumenOperativo) setResumen(res.resumenOperativo);
        if (res.source) setSource(res.source);
        if (showToast) notify(`REP-04 actualizado (${res.meta.total} registros).`);
      } catch (err) {
        setError(err.message);
        notify(err.message, 'error');
      } finally {
        setLoading(false);
      }
    },
    [buildParams, notify]
  );

  useEffect(() => {
    fetchReport({ page: 1 });
  }, [idEstado, idMunicipio, severidad, tipoRuta, query, mode, refreshTick]);

  const subtitleText = `${selectedEstado ? selectedEstado.nombre_estado : 'Todos los Estados'} · ${
    selectedMunicipio ? `Municipio ${selectedMunicipio.nombre_municipio}` : 'Todos los Municipios'
  }`;

  const handleExportCsv = async () => {
    try {
      const res = await reportesKevinApi.rep04Export(buildParams());
      downloadCsv(
        'REP-04_Rutas_Incidencias_Viales.csv',
        ['Ruta', 'Tipo', 'Estado', 'Municipio', 'Dificultad', 'Duración (min)', 'Hitos', 'Guía Adscrito', 'Incidencia ID', 'Elemento Afectado', 'Severidad', 'Estado Oficial'],
        res.data.map((r) => [
          r.nombre_ruta,
          r.tipo_ruta,
          r.nombre_estado,
          r.nombre_municipio,
          r.dificultad_etiqueta,
          r.duracion_estimada,
          r.total_hitos,
          r.guia_adscrito,
          r.nro_reporte || 'Sin reporte',
          r.elemento_afectado,
          r.nivel_severidad,
          r.estado_oficial,
        ])
      );
      notify('Archivo CSV de REP-04 descargado.');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleExportPdf = async () => {
    setExportingPdf(true);
    try {
      const res = await reportesKevinApi.rep04Export(buildParams());
      const allRows = res.data || [];
      const resOp = res.resumenOperativo || resumen;
      exportKevinReportPdf({
        filename: 'REP-04_Rutas_Incidencias_Viales.pdf',
        reportCode: 'REP-04',
        title: 'Reporte de Rutas e Incidencias Viales',
        subtitle: subtitleText,
        emissionDate: formatEmissionDate(),
        filtersText: `${subtitleText} · Severidad: ${severidad} · Tipo: ${tipoRuta}${query ? ` · Búsqueda: "${query}"` : ''}`,
        source: res.source || source,
        kpis: [
          { label: 'Registros', value: formatNumber(resOp.total), highlight: true },
          { label: 'Críticas', value: formatNumber(resOp.criticas) },
          { label: 'Activas', value: formatNumber(resOp.activas) },
          { label: 'Preliminares', value: formatNumber(resOp.preliminares) },
          { label: 'Resueltas', value: formatNumber(resOp.resueltas) },
        ],
        head: [['Ruta (Tipo)', 'Dificultad / Duración', 'Hitos / Guía Adscrito', 'Incidencia (ID)', 'Elemento Afectado', 'Estado Oficial']],
        body: allRows.map((r) => [
          `${r.nombre_ruta}\n(${r.tipo_ruta})`,
          `${r.dificultad_etiqueta} - ${formatDur(r.duracion_estimada)}`,
          `${r.total_hitos} Hitos\n(${r.guia_adscrito})`,
          r.nro_reporte ? `#${r.nro_reporte}` : 'Sin alerta',
          `${r.elemento_afectado}${r.nivel_severidad !== 'ninguna' ? ` (${r.nivel_severidad})` : ''}`,
          r.estado_oficial,
        ]),
        footnote: 'Horario en hora local de Venezuela (UTC-4). Las incidencias activas críticas bloquean automáticamente recomendaciones y transbordos adyacentes.',
      });
      notify('PDF REP-04_Rutas_Incidencias_Viales.pdf descargado.');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setExportingPdf(false);
    }
  };

  const columns = [
    {
      key: 'nombre_ruta',
      label: 'Ruta (Tipo)',
      sortable: true,
      render: (r) => (
        <div>
          <strong style={{ color: 'var(--text-900)' }}>{r.nombre_ruta} ({r.tipo_ruta})</strong>
          <div style={{ fontSize: '11.5px', color: 'var(--text-400)' }}>
            {r.nombre_municipio}, {r.nombre_estado}
          </div>
        </div>
      ),
    },
    {
      key: 'duracion_estimada',
      label: 'Dificultad / Duración',
      sortable: true,
      render: (r) => `${r.dificultad_etiqueta} - ${formatDur(r.duracion_estimada)}`,
    },
    {
      key: 'total_hitos',
      label: 'Hitos / Guía Adscrito',
      sortable: true,
      render: (r) => (
        <div>
          <strong>{r.total_hitos} Hitos</strong>
          <div style={{ fontSize: '11.5px', color: 'var(--text-500)' }}>{r.guia_adscrito}</div>
        </div>
      ),
    },
    {
      key: 'nro_reporte',
      label: 'Incidencia (ID)',
      sortable: true,
      render: (r) => (
        <strong style={{ color: r.nro_reporte ? 'var(--green-800)' : 'var(--text-400)' }}>
          {r.nro_reporte ? `#${r.nro_reporte}` : 'Sin reporte'}
        </strong>
      ),
    },
    {
      key: 'nivel_severidad',
      label: 'Elemento Afectado',
      sortable: true,
      render: (r) => (
        <div>
          <span>{r.elemento_afectado}</span>
          {r.nivel_severidad !== 'ninguna' && (
            <div style={{ fontSize: '11px', fontWeight: 700, color: r.nivel_severidad === 'crítico' ? 'var(--red-600)' : 'var(--amber-700)', textTransform: 'capitalize' }}>
              ({r.nivel_severidad})
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'estado_oficial',
      label: 'Estado Oficial',
      sortable: true,
      render: (r) => (
        <strong style={{ textTransform: 'capitalize', color: r.estado_oficial === 'activo' ? 'var(--red-600)' : r.estado_oficial === 'preliminar' ? 'var(--amber-700)' : 'var(--green-800)' }}>
          {r.estado_oficial}
        </strong>
      ),
    },
  ];

  return (
    <section className="report-sheet" aria-label="REP-04 Reporte de Rutas e Incidencias Viales">
      <div className="report-banner">
        <div className="report-banner-meta">
          <span className="report-banner-brand">
            <NavIcon name="pin" size={16} />
            <span>Rutas Venezuela</span>
          </span>
          <span className="report-banner-tag">MONITOREO OPERATIVO · REP-04</span>
        </div>
        <h1 className="report-banner-title">Reporte de Rutas e Incidencias Viales</h1>
        <p className="report-banner-subtitle">{subtitleText}</p>
      </div>

      <div className="report-body">
        <div className="filters-header">
          <span className="filters-title">Filtros de consulta</span>
          <span className="filters-emission">Emisión: {formatEmissionDate()}</span>
        </div>

        <div className="report-filter-grid no-print">
          <div>
            <label htmlFor="rep04-estado" className="form-label">Estado</label>
            <select
              id="rep04-estado"
              className="form-select"
              value={idEstado}
              onChange={(e) => { setIdEstado(e.target.value); setIdMunicipio(''); }}
            >
              <option value="">Todos</option>
              {estados.map((e) => <option key={e.id_estado} value={String(e.id_estado)}>{e.nombre_estado}</option>)}
            </select>
          </div>

          <div>
            <label htmlFor="rep04-municipio" className="form-label">Municipio</label>
            <select
              id="rep04-municipio"
              className="form-select"
              value={idMunicipio}
              onChange={(e) => setIdMunicipio(e.target.value)}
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
            <label htmlFor="rep04-severidad" className="form-label">Severidad Incidencia</label>
            <select
              id="rep04-severidad"
              className="form-select"
              value={severidad}
              onChange={(e) => setSeveridad(e.target.value)}
            >
              <option value="Todos">Todos</option>
              <option value="crítico">Crítico</option>
              <option value="medio">Medio</option>
              <option value="bajo">Bajo</option>
            </select>
          </div>

          <div>
            <button type="button" className="btn-primary" onClick={() => fetchReport({ page: 1 }, true)} disabled={loading}>
              Generar
            </button>
          </div>
        </div>

        <div className="kpi-strip">
          <div className="kpi-card highlight">
            <div className="kpi-label">Registros</div>
            <div className="kpi-value">{formatNumber(resumen.total)}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Críticas</div>
            <div className="kpi-value" style={{ color: 'var(--red-600)' }}>{formatNumber(resumen.criticas)}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Activas</div>
            <div className="kpi-value" style={{ color: 'var(--amber-700)' }}>{formatNumber(resumen.activas)}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Preliminares</div>
            <div className="kpi-value">{formatNumber(resumen.preliminares)}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Resueltas</div>
            <div className="kpi-value" style={{ color: 'var(--green-800)' }}>{formatNumber(resumen.resueltas)}</div>
          </div>
        </div>

        <div className="report-toolbar no-print">
          <div style={{ display: 'flex', gap: '8px', flex: 1, flexWrap: 'wrap', alignItems: 'center' }}>
            <div className="search-wrap">
              <span className="search-icon"><NavIcon name="search" size={15} /></span>
              <input
                type="text"
                className="form-input search-input"
                placeholder="Buscar ruta, guía, reporte o elemento..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <select
              className="form-select"
              style={{ width: 'auto', minWidth: '150px' }}
              value={tipoRuta}
              onChange={(e) => setTipoRuta(e.target.value)}
            >
              <option value="Todas">Fijas y Dinámicas</option>
              <option value="Fija">Solo Fijas</option>
              <option value="Dinámica">Solo Dinámicas</option>
            </select>
          </div>
          <div className="toolbar-actions">
            <button type="button" className={`btn-sm ${mode === 'cursor' ? 'active' : ''}`} onClick={() => setMode('cursor')}>
              Cursor REFCURSOR
            </button>
            <button type="button" className={`btn-sm ${mode === 'function' ? 'active' : ''}`} onClick={() => setMode('function')}>
              Función SQL
            </button>
            <button type="button" className="btn-outline" onClick={handleExportCsv}>
              <NavIcon name="download" size={15} />
              <span>CSV</span>
            </button>
            <button type="button" className="btn-outline" onClick={handleExportPdf} disabled={exportingPdf}>
              <NavIcon name="printer" size={15} />
              <span>{exportingPdf ? 'Generando...' : 'Exportar PDF'}</span>
            </button>
          </div>
        </div>

        {error && <div className="alert-error">{error}</div>}

        <div className="section-head">
          <h2 className="section-title">Rutas e incidencias viales registradas</h2>
          <span className="section-count">{meta.total} {meta.total === 1 ? 'registro' : 'registros'}</span>
        </div>

        <ReportTable
          columns={columns}
          rows={rows}
          meta={meta}
          headerVariant="soft"
          loading={loading}
          onSort={(col) => fetchReport({ sortBy: col, sortDir: meta.sortBy === col && meta.sortDir === 'asc' ? 'desc' : 'asc', page: 1 })}
          onPageChange={(p) => fetchReport({ page: p })}
          onLimitChange={(l) => fetchReport({ limit: l, page: 1 })}
        />

        <div className="report-footnote">
          <div>
            <p>Datos reales desde PostgreSQL (<code>rutas_venezuela</code>) · Módulo Kevin Monasterio.</p>
            <p>Horario en hora local de Venezuela (UTC−4). Estado oficial validado por instituciones competentes.</p>
          </div>
          <span className="source-pill">
            <NavIcon name="database" size={13} />
            <span>Origen: {source}</span>
          </span>
        </div>
      </div>
    </section>
  );
}
