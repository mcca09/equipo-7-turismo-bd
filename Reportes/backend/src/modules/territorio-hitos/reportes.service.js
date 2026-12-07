import { pool, withTransaction } from '../../config/db.js';
import { buildPaginatedResponse, parsePagination } from '../../utils/queryHelpers.js';

const REP01_SORT_COLUMNS = {
  nombre_parroquia: 'nombre_parroquia',
  nombre_municipio: 'nombre_municipio',
  nombre_estado: 'nombre_estado',
  total_visitantes: 'total_visitantes',
  total_guias: 'total_guias',
  total_comercios: 'total_comercios',
  total_instituciones: 'total_instituciones',
  total_general: 'total_general',
};

const REP02_SORT_COLUMNS = {
  nombre_hito: 'nombre_hito',
  nombre_parroquia: 'nombre_parroquia',
  nombre_municipio: 'nombre_municipio',
  nombre_estado: 'nombre_estado',
  categorias: 'categorias',
  estado_operativo: 'estado_operativo',
  horario_visita: 'horario_visita',
  total_credenciales_canjeadas: 'total_credenciales_canjeadas',
};

const ESTADOS_OPERATIVOS_HITO = [
  'Disponible',
  'En restauración',
  'Clausurado temporalmente',
  'Cerrado permanentemente',
];

const CATEGORIAS_HITO = [
  { value: 'hito_turistico', label: 'Hito Turístico' },
  { value: 'hito_cultural', label: 'Hito Cultural' },
  { value: 'hito_natural', label: 'Hito Natural' },
];

function normalizeFilter(value) {
  const clean = String(value || '').trim();
  if (!clean || clean === 'Todos' || clean === 'Todas' || clean === 'all') {
    return null;
  }
  return clean;
}

export function parseOptionalIntId(value, fieldName = 'id') {
  const clean = String(value ?? '').trim();
  if (!clean || clean === 'Todos' || clean === 'Todas' || clean === 'all') {
    return null;
  }
  if (!/^\d+$/.test(clean)) {
    const err = new Error(`El parámetro "${fieldName}" debe ser un entero positivo.`);
    err.statusCode = 400;
    throw err;
  }
  const num = Number(clean);
  if (!Number.isSafeInteger(num) || num < 1 || num > 2147483647) {
    const err = new Error(`El parámetro "${fieldName}" está fuera del rango permitido.`);
    err.statusCode = 400;
    throw err;
  }
  return num;
}

function sortRowsInMemory(rows, sortBy, sortDir, numericFields) {
  const dir = sortDir === 'DESC' ? -1 : 1;
  const isNumeric = numericFields.has(sortBy);

  return [...rows].sort((a, b) => {
    let cmp = 0;
    if (isNumeric) {
      cmp = Number(a[sortBy] || 0) - Number(b[sortBy] || 0);
    } else {
      cmp = String(a[sortBy] || '').localeCompare(String(b[sortBy] || ''), 'es', {
        sensitivity: 'base',
      });
    }
    if (cmp !== 0) return cmp * dir;
    return (
      String(a.nombre_estado || '').localeCompare(String(b.nombre_estado || ''), 'es') ||
      String(a.nombre_municipio || '').localeCompare(String(b.nombre_municipio || ''), 'es') ||
      String(a.nombre_parroquia || '').localeCompare(String(b.nombre_parroquia || ''), 'es')
    );
  });
}

async function fetchResumenGlobalActores() {
  const { rows } = await pool.query(
    `SELECT
       total_visitantes::INT,
       total_guias::INT,
       total_comercios::INT,
       total_instituciones::INT,
       total_usuarios::INT
     FROM vw_resumen_global_actores`
  );
  return (
    rows[0] || {
      total_visitantes: 0,
      total_guias: 0,
      total_comercios: 0,
      total_instituciones: 0,
      total_usuarios: 0,
    }
  );
}

/**
 * Catálogos territoriales por ID (con relaciones padre), estados operativos, categorías y resumen global.
 */
export async function obtenerCatalogosReportes() {
  const [estadosRes, municipiosRes, parroquiasRes, resumenGlobal] = await Promise.all([
    pool.query('SELECT id_estado, nombre_estado FROM estado ORDER BY nombre_estado ASC'),
    pool.query(
      `SELECT m.id_municipio, m.id_estado, e.nombre_estado, m.nombre_municipio
       FROM municipio m
       JOIN estado e ON e.id_estado = m.id_estado
       ORDER BY e.nombre_estado ASC, m.nombre_municipio ASC`
    ),
    pool.query(
      `SELECT p.id_parroquia, p.id_municipio, m.id_estado, e.nombre_estado, m.nombre_municipio, p.nombre_parroquia
       FROM parroquia p
       JOIN municipio m ON m.id_municipio = p.id_municipio
       JOIN estado e ON e.id_estado = m.id_estado
       ORDER BY e.nombre_estado ASC, m.nombre_municipio ASC, p.nombre_parroquia ASC`
    ),
    fetchResumenGlobalActores(),
  ]);

  return {
    estados: estadosRes.rows,
    municipios: municipiosRes.rows,
    parroquias: parroquiasRes.rows,
    resumenGlobal,
    estadosOperativos: ESTADOS_OPERATIVOS_HITO,
    categorias: CATEGORIAS_HITO,
  };
}

/**
 * REP-01: Consolidado Demográfico de Usuarios y Actores por Parroquia.
 * Filtra por IDs (id_estado, id_municipio, id_parroquia) mediante fn_reporte_usuarios_por_parroquia
 * o mediante cursor explícito REFCURSOR (fn_cursor_usuarios_por_parroquia).
 */
export async function consultarReporteUsuarios(query, { exportAll = false } = {}) {
  const idEstado = parseOptionalIntId(query.id_estado, 'id_estado');
  const idMunicipio = parseOptionalIntId(query.id_municipio, 'id_municipio');
  const idParroquia = parseOptionalIntId(query.id_parroquia, 'id_parroquia');
  const q = String(query.q || '').trim();
  const mode = String(query.mode || 'function').toLowerCase() === 'cursor' ? 'cursor' : 'function';

  const { page, limit, offset, sortBy, sortColumn, sortDir } = parsePagination(
    query,
    REP01_SORT_COLUMNS,
    'nombre_parroquia',
    10
  );

  const resumenGlobal = await fetchResumenGlobalActores();

  if (mode === 'cursor') {
    const rawRows = await withTransaction(async (client) => {
      await client.query(
        `SELECT fn_cursor_usuarios_por_parroquia($1::INT, $2::INT, $3::INT, 'cur_rep_usuarios')`,
        [idEstado, idMunicipio, idParroquia]
      );
      const fetchRes = await client.query('FETCH ALL FROM "cur_rep_usuarios"');
      await client.query('CLOSE "cur_rep_usuarios"');
      return fetchRes.rows;
    });

    const normalized = rawRows.map((r) => ({
      id_estado: Number(r.id_estado),
      nombre_estado: r.nombre_estado || '',
      id_municipio: Number(r.id_municipio),
      nombre_municipio: r.nombre_municipio || '',
      id_parroquia: Number(r.id_parroquia),
      nombre_parroquia: r.nombre_parroquia || '',
      total_visitantes: Number(r.total_visitantes || 0),
      total_guias: Number(r.total_guias || 0),
      total_comercios: Number(r.total_comercios || 0),
      total_instituciones: Number(r.total_instituciones || 0),
      total_general: Number(r.total_general || 0),
    }));

    const qLower = q.toLowerCase();
    const filtered = qLower
      ? normalized.filter(
          (r) =>
            r.nombre_parroquia.toLowerCase().includes(qLower) ||
            r.nombre_municipio.toLowerCase().includes(qLower) ||
            r.nombre_estado.toLowerCase().includes(qLower)
        )
      : normalized;

    const totalesFiltro = filtered.reduce(
      (acc, r) => ({
        total_visitantes: acc.total_visitantes + r.total_visitantes,
        total_guias: acc.total_guias + r.total_guias,
        total_comercios: acc.total_comercios + r.total_comercios,
        total_instituciones: acc.total_instituciones + r.total_instituciones,
        total_general: acc.total_general + r.total_general,
      }),
      {
        total_visitantes: 0,
        total_guias: 0,
        total_comercios: 0,
        total_instituciones: 0,
        total_general: 0,
      }
    );

    const sorted = sortRowsInMemory(
      filtered,
      sortBy,
      sortDir,
      new Set([
        'total_visitantes',
        'total_guias',
        'total_comercios',
        'total_instituciones',
        'total_general',
      ])
    );

    const pagedRows = exportAll ? sorted : sorted.slice(offset, offset + limit);
    return buildPaginatedResponse({
      rows: pagedRows,
      total: sorted.length,
      page: exportAll ? 1 : page,
      limit: exportAll ? Math.max(sorted.length, 1) : limit,
      sortBy,
      sortDir,
      extra: {
        totalesFiltro,
        resumenGlobal,
        source: 'fn_cursor_usuarios_por_parroquia (REFCURSOR)',
      },
    });
  }

  const baseParams = [idEstado, idMunicipio, idParroquia];
  const conditions = [];
  if (q) {
    baseParams.push(`%${q}%`);
    const idx = baseParams.length;
    conditions.push(
      `(nombre_parroquia ILIKE $${idx} OR nombre_municipio ILIKE $${idx} OR nombre_estado ILIKE $${idx})`
    );
  }
  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const aggRes = await pool.query(
    `SELECT
       COUNT(*)::INT AS total,
       COALESCE(SUM(total_visitantes), 0)::INT AS total_visitantes,
       COALESCE(SUM(total_guias), 0)::INT AS total_guias,
       COALESCE(SUM(total_comercios), 0)::INT AS total_comercios,
       COALESCE(SUM(total_instituciones), 0)::INT AS total_instituciones,
       COALESCE(SUM(total_general), 0)::INT AS total_general
     FROM fn_reporte_usuarios_por_parroquia($1::INT, $2::INT, $3::INT)
     ${whereClause}`,
    baseParams
  );

  const agg = aggRes.rows[0] || {};
  const total = agg.total || 0;
  const totalesFiltro = {
    total_visitantes: agg.total_visitantes || 0,
    total_guias: agg.total_guias || 0,
    total_comercios: agg.total_comercios || 0,
    total_instituciones: agg.total_instituciones || 0,
    total_general: agg.total_general || 0,
  };

  const dataParams = exportAll ? baseParams : [...baseParams, limit, offset];
  const limitClause = exportAll
    ? ''
    : `LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`;

  const dataRes = await pool.query(
    `SELECT
       id_estado::INT,
       nombre_estado,
       id_municipio::INT,
       nombre_municipio,
       id_parroquia::INT,
       nombre_parroquia,
       total_visitantes::INT,
       total_guias::INT,
       total_comercios::INT,
       total_instituciones::INT,
       total_general::INT
     FROM fn_reporte_usuarios_por_parroquia($1::INT, $2::INT, $3::INT)
     ${whereClause}
     ORDER BY ${sortColumn} ${sortDir}, nombre_estado ASC, nombre_municipio ASC, nombre_parroquia ASC
     ${limitClause}`,
    dataParams
  );

  return buildPaginatedResponse({
    rows: dataRes.rows,
    total,
    page: exportAll ? 1 : page,
    limit: exportAll ? Math.max(total, 1) : limit,
    sortBy,
    sortDir,
    extra: {
      totalesFiltro,
      resumenGlobal,
      source: 'fn_reporte_usuarios_por_parroquia',
    },
  });
}

/**
 * REP-02: Observatorio de Estado Operativo de Hitos Turísticos por Municipio.
 * Filtra por IDs (id_estado, id_municipio) mediante fn_reporte_estado_hitos
 * o cursor REFCURSOR fn_cursor_hitos_por_municipio.
 */
export async function consultarReporteHitos(query, { exportAll = false } = {}) {
  const idEstado = parseOptionalIntId(query.id_estado, 'id_estado');
  const idMunicipio = parseOptionalIntId(query.id_municipio, 'id_municipio');
  const estadoOperativo = normalizeFilter(query.estado_operativo);
  const categoria = normalizeFilter(query.categoria);
  const q = String(query.q || '').trim();
  const mode = String(query.mode || 'function').toLowerCase() === 'cursor' ? 'cursor' : 'function';

  const { page, limit, offset, sortBy, sortColumn, sortDir } = parsePagination(
    query,
    REP02_SORT_COLUMNS,
    'nombre_hito',
    10
  );

  if (mode === 'cursor') {
    const rawRows = await withTransaction(async (client) => {
      await client.query(
        `SELECT fn_cursor_hitos_por_municipio($1::INT, $2::INT, $3::VARCHAR, 'cur_rep_hitos')`,
        [idEstado, idMunicipio, estadoOperativo]
      );
      const fetchRes = await client.query('FETCH ALL FROM "cur_rep_hitos"');
      await client.query('CLOSE "cur_rep_hitos"');
      return fetchRes.rows;
    });

    const normalized = rawRows.map((r) => ({
      id_hito: Number(r.id_hito),
      id_estado: Number(r.id_estado),
      nombre_estado: r.nombre_estado || '',
      id_municipio: Number(r.id_municipio),
      nombre_municipio: r.nombre_municipio || '',
      id_parroquia: Number(r.id_parroquia),
      nombre_parroquia: r.nombre_parroquia || '',
      nombre_hito: r.nombre_hito || '',
      categorias: r.categorias || null,
      estado_operativo: r.estado_operativo || '',
      horario_visita: r.horario_visita || 'Sin horario',
      total_credenciales_canjeadas: Number(r.total_credenciales_canjeadas || 0),
    }));

    let filtered = normalized;
    if (categoria) {
      filtered = filtered.filter((r) =>
        String(r.categorias || '')
          .split(',')
          .map((item) => item.trim())
          .includes(categoria)
      );
    }
    if (q) {
      const qLower = q.toLowerCase();
      filtered = filtered.filter(
        (r) =>
          (r.nombre_hito || '').toLowerCase().includes(qLower) ||
          (r.nombre_parroquia || '').toLowerCase().includes(qLower) ||
          (r.nombre_municipio || '').toLowerCase().includes(qLower) ||
          (r.nombre_estado || '').toLowerCase().includes(qLower) ||
          (r.categorias || '').toLowerCase().includes(qLower) ||
          (r.estado_operativo || '').toLowerCase().includes(qLower)
      );
    }

    const resumenOperativo = filtered.reduce(
      (acc, r) => ({
        total: acc.total + 1,
        disponibles: acc.disponibles + (r.estado_operativo === 'Disponible' ? 1 : 0),
        en_restauracion: acc.en_restauracion + (r.estado_operativo === 'En restauración' ? 1 : 0),
        clausurados: acc.clausurados + (r.estado_operativo === 'Clausurado temporalmente' ? 1 : 0),
        cerrados: acc.cerrados + (r.estado_operativo === 'Cerrado permanentemente' ? 1 : 0),
        total_canjes: acc.total_canjes + r.total_credenciales_canjeadas,
      }),
      {
        total: 0,
        disponibles: 0,
        en_restauracion: 0,
        clausurados: 0,
        cerrados: 0,
        total_canjes: 0,
      }
    );

    const sorted = sortRowsInMemory(
      filtered,
      sortBy,
      sortDir,
      new Set(['total_credenciales_canjeadas'])
    );

    const pagedRows = exportAll ? sorted : sorted.slice(offset, offset + limit);
    return buildPaginatedResponse({
      rows: pagedRows,
      total: sorted.length,
      page: exportAll ? 1 : page,
      limit: exportAll ? Math.max(sorted.length, 1) : limit,
      sortBy,
      sortDir,
      extra: {
        resumenOperativo,
        source: 'fn_cursor_hitos_por_municipio (REFCURSOR)',
      },
    });
  }

  const baseParams = [idEstado, idMunicipio, estadoOperativo];
  const conditions = [];

  if (categoria) {
    baseParams.push(categoria);
    conditions.push(`$${baseParams.length} = ANY(string_to_array(categorias, ', '))`);
  }
  if (q) {
    baseParams.push(`%${q}%`);
    const idx = baseParams.length;
    conditions.push(
      `(nombre_hito ILIKE $${idx} OR nombre_parroquia ILIKE $${idx} OR nombre_municipio ILIKE $${idx} OR nombre_estado ILIKE $${idx} OR categorias ILIKE $${idx} OR estado_operativo ILIKE $${idx})`
    );
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const aggRes = await pool.query(
    `SELECT
       COUNT(*)::INT AS total,
       COUNT(*) FILTER (WHERE estado_operativo = 'Disponible')::INT AS disponibles,
       COUNT(*) FILTER (WHERE estado_operativo = 'En restauración')::INT AS en_restauracion,
       COUNT(*) FILTER (WHERE estado_operativo = 'Clausurado temporalmente')::INT AS clausurados,
       COUNT(*) FILTER (WHERE estado_operativo = 'Cerrado permanentemente')::INT AS cerrados,
       COALESCE(SUM(total_credenciales_canjeadas), 0)::INT AS total_canjes
     FROM fn_reporte_estado_hitos($1::INT, $2::INT, $3::VARCHAR)
     ${whereClause}`,
    baseParams
  );

  const agg = aggRes.rows[0] || {};
  const total = agg.total || 0;
  const resumenOperativo = {
    total,
    disponibles: agg.disponibles || 0,
    en_restauracion: agg.en_restauracion || 0,
    clausurados: agg.clausurados || 0,
    cerrados: agg.cerrados || 0,
    total_canjes: agg.total_canjes || 0,
  };

  const dataParams = exportAll ? baseParams : [...baseParams, limit, offset];
  const limitClause = exportAll
    ? ''
    : `LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`;

  const dataRes = await pool.query(
    `SELECT
       id_hito::INT,
       id_estado::INT,
       nombre_estado,
       id_municipio::INT,
       nombre_municipio,
       id_parroquia::INT,
       nombre_parroquia,
       nombre_hito,
       categorias,
       estado_operativo,
       horario_visita,
       total_credenciales_canjeadas::INT
     FROM fn_reporte_estado_hitos($1::INT, $2::INT, $3::VARCHAR)
     ${whereClause}
     ORDER BY ${sortColumn} ${sortDir}, nombre_estado ASC, nombre_municipio ASC, nombre_parroquia ASC, nombre_hito ASC
     ${limitClause}`,
    dataParams
  );

  return buildPaginatedResponse({
    rows: dataRes.rows,
    total,
    page: exportAll ? 1 : page,
    limit: exportAll ? Math.max(total, 1) : limit,
    sortBy,
    sortDir,
    extra: {
      resumenOperativo,
      source: 'fn_reporte_estado_hitos',
    },
  });
}

/**
 * Ficha técnica completa de un hito desde vw_ficha_tecnica_hitos consultando por id_hito.
 */
export async function obtenerDetalleHitoReporte(idHito) {
  const { rows } = await pool.query(
    `SELECT
       id_hito::INT,
       id_estado::INT,
       nombre_estado,
       id_municipio::INT,
       nombre_municipio,
       id_parroquia::INT,
       nombre_parroquia,
       nombre_hito,
       categorias,
       estado_operativo,
       es_libre_acceso,
       horario_visita,
       descripcion,
       latitud::FLOAT8,
       longitud::FLOAT8,
       altitud::FLOAT8,
       total_credenciales_emitidas::INT,
       total_credenciales_canjeadas::INT
     FROM vw_ficha_tecnica_hitos
     WHERE id_hito = $1::INT`,
    [idHito]
  );

  return rows[0] || null;
}
