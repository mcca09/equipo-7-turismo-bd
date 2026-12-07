import { pool, withTransaction } from '../../config/db.js';
import { buildPaginatedResponse, parsePagination } from '../../utils/queryHelpers.js';

const REP03_SORT_COLUMNS = {
  titulo: 'titulo',
  nombre_ruta: 'nombre_ruta',
  responsable_principal: 'responsable_principal',
  f_activacion: 'f_activacion',
  f_vencimiento: 'f_vencimiento',
  precio_total: 'precio_total',
  cupos_ocupados: 'cupos_ocupados',
  rating_promedio: 'rating_promedio',
};

const REP04_SORT_COLUMNS = {
  nombre_ruta: 'nombre_ruta',
  tipo_ruta: 'tipo_ruta',
  duracion_estimada: 'duracion_estimada',
  total_hitos: 'total_hitos',
  nro_reporte: 'nro_reporte',
  nivel_severidad: 'nivel_severidad',
  estado_oficial: 'estado_oficial',
};

function parseOptionalIntId(value, label) {
  const clean = String(value ?? '').trim();
  if (!clean || ['todos', 'todas', 'all'].includes(clean.toLowerCase())) return null;
  if (!/^\d+$/.test(clean)) {
    const err = new Error(`El parámetro "${label}" debe ser un entero positivo.`);
    err.statusCode = 400;
    throw err;
  }
  const num = Number(clean);
  if (!Number.isSafeInteger(num) || num < 1 || num > 2147483647) {
    const err = new Error(`El parámetro "${label}" está fuera de rango.`);
    err.statusCode = 400;
    throw err;
  }
  return num;
}

function normalizeFilter(value) {
  const clean = String(value ?? '').trim();
  if (!clean || ['todos', 'todas', 'all'].includes(clean.toLowerCase())) return null;
  return clean;
}

function sortRows(rows, sortBy, sortDir, numericCols) {
  const dir = sortDir === 'DESC' ? -1 : 1;
  const isNum = numericCols.has(sortBy);
  return [...rows].sort((a, b) => {
    const cmp = isNum
      ? Number(a[sortBy] || 0) - Number(b[sortBy] || 0)
      : String(a[sortBy] || '').localeCompare(String(b[sortBy] || ''), 'es', { sensitivity: 'base' });
    return cmp * dir;
  });
}

export async function consultarReportePromociones(query, { exportAll = false } = {}) {
  const idEstado = parseOptionalIntId(query.id_estado, 'id_estado');
  const idMunicipio = parseOptionalIntId(query.id_municipio, 'id_municipio');
  const vigencia = normalizeFilter(query.vigencia);
  const q = String(query.q || '').trim().toLowerCase();
  const mode = String(query.mode || 'cursor').toLowerCase() === 'function' ? 'function' : 'cursor';

  const { page, limit, offset, sortBy, sortDir } = parsePagination(
    query,
    REP03_SORT_COLUMNS,
    'titulo',
    10
  );

  let rawRows = [];
  if (mode === 'cursor') {
    rawRows = await withTransaction(async (client) => {
      await client.query(
        `SELECT fn_cursor_reporte_promociones($1::INT, $2::INT, $3::VARCHAR, 'cur_rep_promociones')`,
        [idEstado, idMunicipio, vigencia]
      );
      const res = await client.query('FETCH ALL FROM "cur_rep_promociones"');
      await client.query('CLOSE "cur_rep_promociones"');
      return res.rows;
    });
  } else {
    const res = await pool.query(
      'SELECT * FROM fn_reporte_promociones($1::INT, $2::INT, $3::VARCHAR)',
      [idEstado, idMunicipio, vigencia]
    );
    rawRows = res.rows;
  }

  const normalized = rawRows.map((r) => ({
    id_experiencia: Number(r.id_experiencia),
    titulo: r.titulo || '',
    codigo_promocional: r.codigo_promocional || null,
    id_ruta: Number(r.id_ruta),
    nombre_ruta: r.nombre_ruta || '',
    id_estado: Number(r.id_estado),
    nombre_estado: r.nombre_estado || '',
    id_municipio: Number(r.id_municipio),
    nombre_municipio: r.nombre_municipio || '',
    responsable_principal: r.responsable_principal || '',
    f_activacion: r.f_activacion,
    f_vencimiento: r.f_vencimiento,
    estado_vigencia: r.estado_vigencia || 'vigente',
    precio_total: Number(r.precio_total || 0),
    porcentaje_descuento: Number(r.porcentaje_descuento || 0),
    cupo_max: Number(r.cupo_max || 0),
    cupos_ocupados: Number(r.cupos_ocupados || 0),
    cupos_disponibles: Number(r.cupos_disponibles || 0),
    porcentaje_ocupacion: Number(r.porcentaje_ocupacion || 0),
    rating_promedio: Number(r.rating_promedio || 0),
    seguridad_promedio: Number(r.seguridad_promedio || 0),
    total_resenas: Number(r.total_resenas || 0),
    hitos_incluidos: r.hitos_incluidos || '',
  }));

  const filtered = q
    ? normalized.filter(
        (r) =>
          r.titulo.toLowerCase().includes(q) ||
          String(r.codigo_promocional || '').toLowerCase().includes(q) ||
          r.nombre_ruta.toLowerCase().includes(q) ||
          r.responsable_principal.toLowerCase().includes(q) ||
          r.nombre_municipio.toLowerCase().includes(q) ||
          r.nombre_estado.toLowerCase().includes(q)
      )
    : normalized;

  const conRating = filtered.filter((r) => r.rating_promedio > 0);
  const resumenComercial = {
    total: filtered.length,
    vigentes: filtered.filter((r) => r.estado_vigencia === 'vigente').length,
    vencidas: filtered.filter((r) => r.estado_vigencia === 'vencida').length,
    cupos_ocupados: filtered.reduce((acc, r) => acc + r.cupos_ocupados, 0),
    cupos_totales: filtered.reduce((acc, r) => acc + r.cupo_max, 0),
    rating_global:
      conRating.length > 0
        ? Number((conRating.reduce((a, r) => a + r.rating_promedio, 0) / conRating.length).toFixed(2))
        : 0,
  };

  const sorted = sortRows(
    filtered,
    sortBy,
    sortDir,
    new Set(['precio_total', 'cupos_ocupados', 'rating_promedio'])
  );
  const paged = exportAll ? sorted : sorted.slice(offset, offset + limit);

  return buildPaginatedResponse({
    rows: paged,
    total: sorted.length,
    page: exportAll ? 1 : page,
    limit: exportAll ? Math.max(sorted.length, 1) : limit,
    sortBy,
    sortDir,
    extra: {
      resumenComercial,
      source:
        mode === 'cursor'
          ? 'fn_cursor_reporte_promociones (REFCURSOR)'
          : 'fn_reporte_promociones',
    },
  });
}

export async function consultarReporteRutasIncidencias(query, { exportAll = false } = {}) {
  const idEstado = parseOptionalIntId(query.id_estado, 'id_estado');
  const idMunicipio = parseOptionalIntId(query.id_municipio, 'id_municipio');
  const severidad = normalizeFilter(query.severidad);
  const tipoRuta = normalizeFilter(query.tipo_ruta);
  const q = String(query.q || '').trim().toLowerCase();
  const mode = String(query.mode || 'cursor').toLowerCase() === 'function' ? 'function' : 'cursor';

  const { page, limit, offset, sortBy, sortDir } = parsePagination(
    query,
    REP04_SORT_COLUMNS,
    'nombre_ruta',
    10
  );

  let rawRows = [];
  if (mode === 'cursor') {
    rawRows = await withTransaction(async (client) => {
      await client.query(
        `SELECT fn_cursor_reporte_rutas_incidencias($1::INT, $2::INT, $3::VARCHAR, $4::VARCHAR, 'cur_rep_rutas_inc')`,
        [idEstado, idMunicipio, severidad, tipoRuta]
      );
      const res = await client.query('FETCH ALL FROM "cur_rep_rutas_inc"');
      await client.query('CLOSE "cur_rep_rutas_inc"');
      return res.rows;
    });
  } else {
    const res = await pool.query(
      'SELECT * FROM fn_reporte_rutas_incidencias($1::INT, $2::INT, $3::VARCHAR, $4::VARCHAR)',
      [idEstado, idMunicipio, severidad, tipoRuta]
    );
    rawRows = res.rows;
  }

  const normalized = rawRows.map((r) => ({
    id_ruta: Number(r.id_ruta),
    nombre_ruta: r.nombre_ruta || '',
    tipo_ruta: r.tipo_ruta || '',
    nivel_dificultad: Number(r.nivel_dificultad || 0),
    dificultad_etiqueta: r.dificultad_etiqueta || '',
    duracion_estimada: Number(r.duracion_estimada || 0),
    mejor_horario_inicio: r.mejor_horario_inicio || '',
    id_estado: Number(r.id_estado),
    nombre_estado: r.nombre_estado || '',
    id_municipio: Number(r.id_municipio),
    nombre_municipio: r.nombre_municipio || '',
    total_hitos: Number(r.total_hitos || 0),
    guia_adscrito: r.guia_adscrito || 'Sin guía',
    rating_promedio: Number(r.rating_promedio || 0),
    seguridad_promedio: Number(r.seguridad_promedio || 0),
    nro_reporte: r.nro_reporte || null,
    elemento_afectado: r.elemento_afectado || 'Sin incidencias',
    nivel_severidad: r.nivel_severidad || 'ninguna',
    estado_oficial: r.estado_oficial || 'libre',
    institucion_validadora: r.institucion_validadora || null,
    f_deteccion: r.f_deteccion,
    f_resolucion: r.f_resolucion,
  }));

  const filtered = q
    ? normalized.filter(
        (r) =>
          r.nombre_ruta.toLowerCase().includes(q) ||
          r.guia_adscrito.toLowerCase().includes(q) ||
          String(r.nro_reporte || '').toLowerCase().includes(q) ||
          r.elemento_afectado.toLowerCase().includes(q) ||
          r.nombre_municipio.toLowerCase().includes(q) ||
          r.nombre_estado.toLowerCase().includes(q)
      )
    : normalized;

  const resumenOperativo = {
    total: filtered.length,
    criticas: filtered.filter((r) => r.nivel_severidad === 'crítico').length,
    activas: filtered.filter((r) => r.estado_oficial === 'activo').length,
    preliminares: filtered.filter((r) => r.estado_oficial === 'preliminar').length,
    resueltas: filtered.filter((r) => r.estado_oficial === 'resuelto').length,
  };

  const sorted = sortRows(
    filtered,
    sortBy,
    sortDir,
    new Set(['duracion_estimada', 'total_hitos'])
  );
  const paged = exportAll ? sorted : sorted.slice(offset, offset + limit);

  return buildPaginatedResponse({
    rows: paged,
    total: sorted.length,
    page: exportAll ? 1 : page,
    limit: exportAll ? Math.max(sorted.length, 1) : limit,
    sortBy,
    sortDir,
    extra: {
      resumenOperativo,
      source:
        mode === 'cursor'
          ? 'fn_cursor_reporte_rutas_incidencias (REFCURSOR)'
          : 'fn_reporte_rutas_incidencias',
    },
  });
}
