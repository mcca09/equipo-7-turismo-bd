import { useCallback, useEffect, useMemo, useState } from 'react';
import NavIcon from '../../../shared/components/NavIcon.jsx';
import ReportTable from '../../../shared/components/ReportTable.jsx';
import { downloadCsv, formatEmissionDate, formatNumber } from '../../../shared/utils/formatters.js';
import { reportesKevinApi } from '../api/reportesApi.js';
import { exportKevinReportPdf } from '../utils/pdfExport.js';

function fmtShortDate(val) {
  if (!val) return '—';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val).slice(0, 10);
  return d.toLocaleDateString('es-VE', { day: '2-digit', month: 'short' });
}

export default function ReportePromocionesPage({ catalogos, notify, refreshTick = 0 }) {
  const [idEstado, setIdEstado] = useState('');
  const [idMunicipio, setIdMunicipio] = useState('');
  const [vigencia, setVigencia] = useState('Todas');
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState('cursor');

  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 10, totalPages: 1, sortBy: 'titulo', sortDir: 'asc' });
  const [resumen, setResumen] = useState({ total: 0, vigentes: 0, vencidas: 0, cupos_ocupados: 0, cupos_totales: 0, rating_global: 0 });
  const [source, setSource] = useState('fn_cursor_reporte_promociones (REFCURSOR)');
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
      vigencia: overrides.vigencia ?? vigencia,
      q: overrides.q ?? query,
      mode: overrides.mode ?? mode,
      sortBy: overrides.sortBy ?? meta.sortBy,
      sortDir: overrides.sortDir ?? meta.sortDir,
      page: overrides.page ?? meta.page,
      limit: overrides.limit ?? meta.limit,
    }),
    [idEstado, idMunicipio, vigencia, query, mode, meta.sortBy, meta.sortDir, meta.page, meta.limit]
  );

  const fetchReport = useCallback(
    async (overrides = {}, showToast = false) => {
      setLoading(true);
      setError('');
      try {
        const res = await reportesKevinApi.rep03(buildParams(overrides));
        setRows(res.data.map((r) => ({ ...r, _rowKey: String(r.id_experiencia) })));
        setMeta(res.meta);
        if (res.resumenComercial) setResumen(res.resumenComercial);
        if (res.source) setSource(res.source);
        if (showToast) notify(`REP-03 actualizado (${res.meta.total} experiencias).`);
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
  }, [idEstado, idMunicipio, vigencia, query, mode, refreshTick]);

  const subtitleText = `${selectedEstado ? selectedEstado.nombre_estado : 'Todos los Estados'} · ${
    selectedMunicipio ? `Municipio ${selectedMunicipio.nombre_municipio}` : 'Todos los Municipios'
  }`;

  const handleExportCsv = async () => {
    try {
      const res = await reportesKevinApi.rep03Export(buildParams());
      downloadCsv(
        'REP-03_Consolidado_Promociones.csv',
        ['Experiencia', 'Código', 'Ruta Asociada', 'Aliado / Guía', 'Activación', 'Vencimiento', 'Vigencia', 'Precio (VES)', 'Descuento (%)', 'Cupos Ocupados', 'Cupo Máx', 'Rating', 'Seguridad'],
        res.data.map((r) => [
          r.titulo,
          r.codigo_promocional || 'N/A',
          r.nombre_ruta,
          r.responsable_principal,
          String(r.f_activacion).slice(0, 10),
          String(r.f_vencimiento).slice(0, 10),
          r.estado_vigencia,
          r.precio_total,
          r.porcentaje_descuento,
          r.cupos_ocupados,
          r.cupo_max,
          r.rating_promedio,
          r.seguridad_promedio,
        ])
      );
      notify('Archivo CSV de REP-03 descargado.');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleExportPdf = async () => {
    setExportingPdf(true);
    try {
      const res = await reportesKevinApi.rep03Export(buildParams());
      const allRows = res.data || [];
      const resCom = res.resumenComercial || resumen;
      exportKevinReportPdf({
        filename: 'REP-03_Consolidado_Promociones.pdf',
        reportCode: 'REP-03',
        title: 'Reporte Consolidado de Promociones',
        subtitle: subtitleText,
        emissionDate: formatEmissionDate(),
        filtersText: `${subtitleText} · Vigencia: ${vigencia}${query ? ` · Búsqueda: "${query}"` : ''}`,
        source: res.source || source,
        kpis: [
          { label: 'Experiencias', value: formatNumber(resCom.total), highlight: true },
          { label: 'Vigentes', value: formatNumber(resCom.vigentes) },
          { label: 'Vencidas', value: formatNumber(resCom.vencidas) },
          { label: 'Cupos Ocupados', value: `${resCom.cupos_ocupados}/${resCom.cupos_totales}` },
          { label: 'Rating Promedio', value: resCom.rating_global ? `${resCom.rating_global}/5` : '—' },
        ],
        head: [['Experiencia (Código)', 'Ruta Asociada', 'Aliado / Guía', 'Vigencia', 'Precio (Desc) / Cupos', 'Rating / Seg']],
        body: allRows.map((r) => [
          `${r.titulo}${r.codigo_promocional ? `\n(${r.codigo_promocional})` : ''}`,
          r.nombre_ruta,
          r.responsable_principal,
          `${fmtShortDate(r.f_activacion)} - ${fmtShortDate(r.f_vencimiento)}`,
          `${r.precio_total} VES (-${r.porcentaje_descuento}%)\n${r.cupos_ocupados} de ${r.cupo_max}`,
          r.rating_promedio > 0 ? `${r.rating_promedio}/5\nSeg: ${r.seguridad_promedio}/5` : 'Sin reseñas',
        ]),
        footnote: 'Horario en hora local de Venezuela (UTC-4). Rating y seguridad expresados en escala de 1 a 5 sobre reseñas verificadas.',
      });
      notify('PDF REP-03_Consolidado_Promociones.pdf descargado.');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setExportingPdf(false);
    }
  };

  const columns = [
    {
      key: 'titulo',
      label: 'Experiencia (Código)',
      sortable: true,
      render: (r) => (
        <div>
          <strong style={{ color: 'var(--text-900)' }}>{r.titulo}</strong>
          <div style={{ fontSize: '11.5px', color: 'var(--text-400)' }}>
            {r.codigo_promocional ? `(${r.codigo_promocional})` : 'Sin código'} · {r.nombre_municipio}, {r.nombre_estado}
          </div>
        </div>
      ),
    },
    { key: 'nombre_ruta', label: 'Ruta Asociada', sortable: true },
    { key: 'responsable_principal', label: 'Aliado / Guía', sortable: true },
    {
      key: 'f_vencimiento',
      label: 'Vigencia',
      sortable: true,
      render: (r) => (
        <div>
          <strong style={{ color: r.estado_vigencia === 'vigente' ? 'var(--green-800)' : 'var(--amber-700)' }}>
            {fmtShortDate(r.f_activacion)} - {fmtShortDate(r.f_vencimiento)}
          </strong>
          <div style={{ fontSize: '11px', color: 'var(--text-400)', textTransform: 'capitalize' }}>{r.estado_vigencia}</div>
        </div>
      ),
    },
    {
      key: 'precio_total',
      label: 'Precio (Desc) / Cupos',
      sortable: true,
      render: (r) => (
        <div>
          <strong>{Number(r.precio_total).toFixed(0)} VES (-{Number(r.porcentaje_descuento).toFixed(0)}%)</strong>
          <div style={{ fontSize: '11.5px', color: 'var(--text-500)' }}>{r.cupos_ocupados} de {r.cupo_max} cupos</div>
        </div>
      ),
    },
    {
      key: 'rating_promedio',
      label: 'Rating / Seg',
      sortable: true,
      align: 'right',
      render: (r) => (
        <div>
          <strong>{r.rating_promedio > 0 ? `${r.rating_promedio.toFixed(1)}/5` : '—'}</strong>
          <div style={{ fontSize: '11px', color: 'var(--text-500)' }}>
            {r.seguridad_promedio >= 4 ? '(Seguro)' : r.seguridad_promedio > 0 ? `Seg. ${r.seguridad_promedio}/5` : 'Sin reseñas'}
          </div>
        </div>
      ),
    },
  ];

  return (
    <section className="report-sheet" aria-label="REP-03 Reporte Consolidado de Promociones">
      <div className="report-banner">
        <div className="report-banner-meta">
          <span className="report-banner-brand">
            <NavIcon name="pin" size={16} />
            <span>Rutas Venezuela</span>
          </span>
          <span className="report-banner-tag">CONSOLIDADO COMERCIAL · REP-03</span>
        </div>
        <h1 className="report-banner-title">Reporte Consolidado de Promociones</h1>
        <p className="report-banner-subtitle">{subtitleText}</p>
      </div>

      <div className="report-body">
        <div className="filters-header">
          <span className="filters-title">Filtros de consulta</span>
          <span className="filters-emission">Emisión: {formatEmissionDate()}</span>
        </div>

        <div className="report-filter-grid no-print">
          <div>
            <label htmlFor="rep03-estado" className="form-label">Estado</label>
            <select
              id="rep03-estado"
              className="form-select"
              value={idEstado}
              onChange={(e) => { setIdEstado(e.target.value); setIdMunicipio(''); }}
            >
              <option value="">Todos</option>
              {estados.map((e) => <option key={e.id_estado} value={String(e.id_estado)}>{e.nombre_estado}</option>)}
            </select>
          </div>

          <div>
            <label htmlFor="rep03-municipio" className="form-label">Municipio</label>
            <select
              id="rep03-municipio"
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
            <label htmlFor="rep03-vigencia" className="form-label">Vigencia</label>
            <select
              id="rep03-vigencia"
              className="form-select"
              value={vigencia}
              onChange={(e) => setVigencia(e.target.value)}
            >
              <option value="Todas">Todas</option>
              <option value="Vigentes">Vigentes</option>
              <option value="Vencidas">Vencidas</option>
              <option value="Canceladas">Canceladas</option>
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
            <div className="kpi-label">Experiencias</div>
            <div className="kpi-value">{formatNumber(resumen.total)}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Vigentes</div>
            <div className="kpi-value" style={{ color: 'var(--green-800)' }}>{formatNumber(resumen.vigentes)}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Vencidas</div>
            <div className="kpi-value" style={{ color: 'var(--amber-700)' }}>{formatNumber(resumen.vencidas)}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Cupos Ocupados</div>
            <div className="kpi-value">{resumen.cupos_ocupados} / {resumen.cupos_totales}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Rating Promedio</div>
            <div className="kpi-value">{resumen.rating_global ? `${resumen.rating_global}/5` : '—'}</div>
          </div>
        </div>

        <div className="report-toolbar no-print">
          <div className="search-wrap" style={{ flex: 1 }}>
            <span className="search-icon"><NavIcon name="search" size={15} /></span>
            <input
              type="text"
              className="form-input search-input"
              placeholder="Buscar experiencia, código, ruta o aliado..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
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
          <h2 className="section-title">Experiencias promocionales registradas</h2>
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
            <p>Horario en hora local de Venezuela (UTC−4). Rating expresado en una escala de 1 a 5 sobre reseñas verificadas.</p>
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
