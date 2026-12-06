import { useCallback, useEffect, useMemo, useState } from 'react';
import NavIcon from '../../../shared/components/NavIcon.jsx';
import ReportTable from '../../../shared/components/ReportTable.jsx';
import {
  downloadCsv,
  formatEmissionDate,
  formatNumber,
} from '../../../shared/utils/formatters.js';
import { exportReportPdf } from '../../../shared/utils/pdfExport.js';
import { reportesApi } from '../api/reportesApi.js';

export default function ReporteUsuariosPage({ catalogos, notify, refreshTick = 0 }) {
  const [idEstado, setIdEstado] = useState('');
  const [idMunicipio, setIdMunicipio] = useState('');
  const [idParroquia, setIdParroquia] = useState('');
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState('cursor');

  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
    sortBy: 'nombre_parroquia',
    sortDir: 'asc',
  });
  const [totalesFiltro, setTotalesFiltro] = useState({
    total_visitantes: 0,
    total_guias: 0,
    total_comercios: 0,
    total_instituciones: 0,
    total_general: 0,
  });
  const [resumenGlobal, setResumenGlobal] = useState(
    catalogos?.resumenGlobal || {
      total_visitantes: 0,
      total_guias: 0,
      total_comercios: 0,
      total_instituciones: 0,
      total_usuarios: 0,
    }
  );
  const [source, setSource] = useState('fn_cursor_usuarios_por_parroquia (REFCURSOR)');
  const [loading, setLoading] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [error, setError] = useState('');

  const estados = catalogos?.estados || [];
  const allMunicipios = catalogos?.municipios || [];
  const allParroquias = catalogos?.parroquias || [];

  const municipiosDisponibles = useMemo(() => {
    if (!idEstado) return allMunicipios;
    return allMunicipios.filter((m) => String(m.id_estado) === String(idEstado));
  }, [allMunicipios, idEstado]);

  const parroquiasDisponibles = useMemo(() => {
    return allParroquias.filter((p) => {
      if (idEstado && String(p.id_estado) !== String(idEstado)) return false;
      if (idMunicipio && String(p.id_municipio) !== String(idMunicipio)) return false;
      return true;
    });
  }, [allParroquias, idEstado, idMunicipio]);

  const selectedEstadoObj = useMemo(
    () => estados.find((e) => String(e.id_estado) === String(idEstado)) || null,
    [estados, idEstado]
  );
  const selectedMunicipioObj = useMemo(
    () => allMunicipios.find((m) => String(m.id_municipio) === String(idMunicipio)) || null,
    [allMunicipios, idMunicipio]
  );
  const selectedParroquiaObj = useMemo(
    () => allParroquias.find((p) => String(p.id_parroquia) === String(idParroquia)) || null,
    [allParroquias, idParroquia]
  );

  const buildFilterParams = useCallback(
    (overrides = {}) => ({
      id_estado: overrides.id_estado ?? idEstado,
      id_municipio: overrides.id_municipio ?? idMunicipio,
      id_parroquia: overrides.id_parroquia ?? idParroquia,
      q: overrides.q ?? query,
      mode: overrides.mode ?? mode,
      sortBy: overrides.sortBy ?? meta.sortBy,
      sortDir: overrides.sortDir ?? meta.sortDir,
      page: overrides.page ?? meta.page,
      limit: overrides.limit ?? meta.limit,
    }),
    [idEstado, idMunicipio, idParroquia, query, mode, meta.sortBy, meta.sortDir, meta.page, meta.limit]
  );

  const fetchReport = useCallback(
    async (overrides = {}, showToast = false) => {
      setLoading(true);
      setError('');
      try {
        const res = await reportesApi.rep01(buildFilterParams(overrides));
        setRows(
          res.data.map((r) => ({
            ...r,
            _rowKey: String(r.id_parroquia),
          }))
        );
        setMeta(res.meta);
        if (res.totalesFiltro) setTotalesFiltro(res.totalesFiltro);
        if (res.resumenGlobal) setResumenGlobal(res.resumenGlobal);
        if (res.source) setSource(res.source);
        if (showToast) {
          notify(`REP-01 actualizado (${res.meta.total} parroquias encontradas).`);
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
  }, [idEstado, idMunicipio, idParroquia, query, mode, refreshTick]);

  const handleEstadoChange = (newIdEstado) => {
    setIdEstado(newIdEstado);
    setIdMunicipio('');
    setIdParroquia('');
  };

  const handleMunicipioChange = (newIdMunicipio) => {
    setIdMunicipio(newIdMunicipio);
    setIdParroquia('');
    if (newIdMunicipio) {
      const mun = allMunicipios.find((m) => String(m.id_municipio) === String(newIdMunicipio));
      if (mun && String(mun.id_estado) !== String(idEstado)) {
        setIdEstado(String(mun.id_estado));
      }
    }
  };

  const handleParroquiaChange = (newIdParroquia) => {
    setIdParroquia(newIdParroquia);
    if (newIdParroquia) {
      const par = allParroquias.find((p) => String(p.id_parroquia) === String(newIdParroquia));
      if (par) {
        if (String(par.id_estado) !== String(idEstado)) {
          setIdEstado(String(par.id_estado));
        }
        if (String(par.id_municipio) !== String(idMunicipio)) {
          setIdMunicipio(String(par.id_municipio));
        }
      }
    }
  };

  const handleSort = (col) => {
    const nextDir = meta.sortBy === col && meta.sortDir === 'asc' ? 'desc' : 'asc';
    fetchReport({ sortBy: col, sortDir: nextDir, page: 1 });
  };

  const subtitleText = useMemo(() => {
    const parts = [];
    parts.push(selectedEstadoObj ? selectedEstadoObj.nombre_estado : 'Todos los Estados');
    parts.push(
      selectedMunicipioObj ? `Municipio ${selectedMunicipioObj.nombre_municipio}` : 'Todos los Municipios'
    );
    if (selectedParroquiaObj) parts.push(`Parroquia ${selectedParroquiaObj.nombre_parroquia}`);
    return parts.join(' · ');
  }, [selectedEstadoObj, selectedMunicipioObj, selectedParroquiaObj]);

  const handleExportCsv = async () => {
    try {
      const res = await reportesApi.rep01Export(buildFilterParams());
      downloadCsv(
        'REP-01_Usuarios_por_Parroquia.csv',
        ['Estado', 'Municipio', 'Parroquia', 'Visitantes', 'Guías', 'Comercios', 'Instituciones', 'Total'],
        res.data.map((r) => [
          r.nombre_estado,
          r.nombre_municipio,
          r.nombre_parroquia,
          r.total_visitantes,
          r.total_guias,
          r.total_comercios,
          r.total_instituciones,
          r.total_general,
        ])
      );
      notify('Archivo CSV de REP-01 descargado.');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleExportPdf = async () => {
    setExportingPdf(true);
    try {
      const res = await reportesApi.rep01Export(buildFilterParams());
      const allRows = res.data || [];
      const tot = res.totalesFiltro || totalesFiltro;
      const glob = res.resumenGlobal || resumenGlobal;
      const emissionDate = formatEmissionDate();

      exportReportPdf({
        filename: 'REP-01_Usuarios_por_Parroquia.pdf',
        reportCode: 'REP-01',
        title: 'Reporte de Usuarios por Parroquia',
        subtitle: subtitleText,
        emissionDate,
        filtersText: `${subtitleText}${query ? ` · Búsqueda: "${query}"` : ''}`,
        source: res.source || source,
        headerVariant: 'dark',
        kpis: [
          { label: 'Visitantes (Global BD)', value: formatNumber(glob.total_visitantes) },
          { label: 'Guías (Global)', value: formatNumber(glob.total_guias) },
          { label: 'Comercios (Global)', value: formatNumber(glob.total_comercios) },
          { label: 'Instituciones', value: formatNumber(glob.total_instituciones) },
          { label: 'Total Usuarios (Global)', value: formatNumber(glob.total_usuarios), highlight: true },
        ],
        head: [['Parroquia', 'Visitantes', 'Guías', 'Comercios', 'Instituciones', 'Total']],
        body: allRows.map((r) => [
          `${r.nombre_parroquia} (${r.nombre_municipio}, ${r.nombre_estado})`,
          formatNumber(r.total_visitantes),
          formatNumber(r.total_guias),
          formatNumber(r.total_comercios),
          formatNumber(r.total_instituciones),
          formatNumber(r.total_general),
        ]),
        foot: [
          [
            `Total acumulado (${allRows.length} parroquias)`,
            formatNumber(tot.total_visitantes),
            formatNumber(tot.total_guias),
            formatNumber(tot.total_comercios),
            formatNumber(tot.total_instituciones),
            formatNumber(tot.total_general),
          ],
        ],
        columnStyles: {
          1: { halign: 'right' },
          2: { halign: 'right' },
          3: { halign: 'right' },
          4: { halign: 'right' },
          5: { halign: 'right', fontStyle: 'bold' },
        },
        footnote:
          'Visitantes y Comercios por parroquia contabilizan actividad registrada en credenciales digitales por parroquia; los KPIs superiores muestran el total único global de vw_resumen_global_actores. Instituciones opera por nivel_territorial sin FK a parroquia.',
      });
      notify('PDF REP-01_Usuarios_por_Parroquia.pdf descargado.');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setExportingPdf(false);
    }
  };

  const columns = [
    {
      key: 'nombre_parroquia',
      label: 'Parroquia',
      sortable: true,
      render: (r) => (
        <div>
          <span style={{ fontWeight: 700, color: 'var(--text-900)' }}>{r.nombre_parroquia}</span>
          <span style={{ fontSize: '11.5px', color: 'var(--text-400)', marginLeft: '6px' }}>
            ({r.nombre_municipio}, {r.nombre_estado})
          </span>
        </div>
      ),
    },
    {
      key: 'total_visitantes',
      label: 'Visitantes',
      sortable: true,
      align: 'right',
      render: (r) => formatNumber(r.total_visitantes),
    },
    {
      key: 'total_guias',
      label: 'Guías',
      sortable: true,
      align: 'right',
      render: (r) => formatNumber(r.total_guias),
    },
    {
      key: 'total_comercios',
      label: 'Comercios',
      sortable: true,
      align: 'right',
      render: (r) => formatNumber(r.total_comercios),
    },
    {
      key: 'total_instituciones',
      label: 'Instituciones',
      sortable: true,
      align: 'right',
      render: (r) => formatNumber(r.total_instituciones),
    },
    {
      key: 'total_general',
      label: 'Total',
      sortable: true,
      align: 'right',
      render: (r) => (
        <strong style={{ color: 'var(--green-800)', fontWeight: 800 }}>
          {formatNumber(r.total_general)}
        </strong>
      ),
    },
  ];

  return (
    <section className="report-sheet" aria-label="REP-01 Reporte de Usuarios por Parroquia">
      <div className="report-banner">
        <div className="report-banner-meta">
          <span className="report-banner-brand">
            <NavIcon name="pin" size={16} />
            <span>RUTAS VENEZUELA</span>
          </span>
          <span className="report-banner-tag">
            REP-01 · CONSOLIDADO DEMOGRÁFICO · EMISIÓN: {formatEmissionDate()}
          </span>
        </div>
        <h1 className="report-banner-title">Reporte de Usuarios por Parroquia</h1>
        <p className="report-banner-subtitle">{subtitleText}</p>
      </div>

      <div className="report-body">
        <div className="report-filter-grid no-print">
          <div>
            <label htmlFor="rep01-estado" className="form-label">
              Estado
            </label>
            <select
              id="rep01-estado"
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
            <label htmlFor="rep01-municipio" className="form-label">
              Municipio
            </label>
            <select
              id="rep01-municipio"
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
            <label htmlFor="rep01-parroquia" className="form-label">
              Parroquia
            </label>
            <select
              id="rep01-parroquia"
              className="form-select"
              value={idParroquia}
              onChange={(e) => handleParroquiaChange(e.target.value)}
            >
              <option value="">Todas</option>
              {parroquiasDisponibles.map((p) => (
                <option key={p.id_parroquia} value={String(p.id_parroquia)}>
                  {!idMunicipio
                    ? `${p.nombre_parroquia} (${p.nombre_municipio}${!idEstado ? `, ${p.nombre_estado}` : ''})`
                    : p.nombre_parroquia}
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
          <div className="kpi-card">
            <div className="kpi-label">Visitantes (Global BD)</div>
            <div className="kpi-value">{formatNumber(resumenGlobal.total_visitantes)}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Guías Certificados (Global)</div>
            <div className="kpi-value">{formatNumber(resumenGlobal.total_guias)}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Comercios Aliados (Global)</div>
            <div className="kpi-value">{formatNumber(resumenGlobal.total_comercios)}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Instituciones Adscritas</div>
            <div className="kpi-value">{formatNumber(resumenGlobal.total_instituciones)}</div>
          </div>
          <div className="kpi-card highlight">
            <div className="kpi-label">Total Usuarios (Global)</div>
            <div className="kpi-value">{formatNumber(resumenGlobal.total_usuarios)}</div>
          </div>
        </div>

        <div className="report-toolbar no-print">
          <div className="search-wrap">
            <span className="search-icon">
              <NavIcon name="search" size={15} />
            </span>
            <input
              type="text"
              className="form-input search-input"
              placeholder="Buscar parroquia, municipio o estado..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <div className="toolbar-actions">
            <button
              type="button"
              className={`btn-sm ${mode === 'cursor' ? 'active' : ''}`}
              onClick={() => setMode('cursor')}
              title="Consultar mediante cursor explícito REFCURSOR (fn_cursor_usuarios_por_parroquia)"
            >
              Cursor REFCURSOR
            </button>
            <button
              type="button"
              className={`btn-sm ${mode === 'function' ? 'active' : ''}`}
              onClick={() => setMode('function')}
              title="Consultar mediante fn_reporte_usuarios_por_parroquia"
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
          <h2 className="section-title">Usuarios registrados</h2>
          <span className="section-count">
            {meta.total} {meta.total === 1 ? 'parroquia' : 'parroquias'}
          </span>
        </div>

        <ReportTable
          columns={columns}
          rows={rows}
          meta={meta}
          headerVariant="dark"
          loading={loading}
          onSort={handleSort}
          onPageChange={(p) => fetchReport({ page: p })}
          onLimitChange={(l) => fetchReport({ limit: l, page: 1 })}
          footerRow={
            <tr>
              <td>Total acumulado del filtro ({meta.total} parroquias)</td>
              <td style={{ textAlign: 'right' }}>{formatNumber(totalesFiltro.total_visitantes)}</td>
              <td style={{ textAlign: 'right' }}>{formatNumber(totalesFiltro.total_guias)}</td>
              <td style={{ textAlign: 'right' }}>{formatNumber(totalesFiltro.total_comercios)}</td>
              <td style={{ textAlign: 'right' }}>
                {formatNumber(totalesFiltro.total_instituciones)}
              </td>
              <td style={{ textAlign: 'right' }}>{formatNumber(totalesFiltro.total_general)}</td>
            </tr>
          }
        />

        <div className="report-footnote">
          <div>
            <p>
              Las columnas <strong>Visitantes</strong> y <strong>Comercios</strong> por parroquia
              cuentan actividad registrada en credenciales digitales por parroquia, mientras que los
              KPIs superiores muestran el total único global de{' '}
              <code>vw_resumen_global_actores</code>.
            </p>
            <p>
              En el modelo ERE, <code>institucion</code> opera por <code>nivel_territorial</code>{' '}
              sin clave foránea parroquial (total global:{' '}
              {formatNumber(resumenGlobal.total_instituciones)}).
            </p>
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
