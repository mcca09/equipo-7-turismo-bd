import { pool } from '../../../config/db.js';
import { buildPaginatedResponse, parsePagination } from '../../../utils/queryHelpers.js';

const ALLOWED_SORT = {
  id_recurso_3d: 'id_recurso_3d',
  nombre_hito: 'nombre_hito',
  azimut: 'azimut',
  radio_activacion: 'radio_activacion',
  escala_visualizacion: 'escala_visualizacion',
};

export async function listAnclajes(query) {
  const { page, limit, offset, sortBy, sortColumn, sortDir } = parsePagination(
    query,
    ALLOWED_SORT,
    'id_recurso_3d'
  );

  const conditions = [];
  const params = [];

  if (query.search) {
    params.push(`%${query.search.trim()}%`);
    conditions.push(
      `(id_recurso_3d ILIKE $${params.length} OR nombre_hito ILIKE $${params.length})`
    );
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const countSql = `SELECT COUNT(*)::INT AS total FROM vw_anclajes_geoespaciales_detalle ${whereClause}`;
  const dataSql = `
    SELECT *
    FROM vw_anclajes_geoespaciales_detalle
    ${whereClause}
    ORDER BY ${sortColumn} ${sortDir}
    LIMIT $${params.length + 1} OFFSET $${params.length + 2}
  `;

  const [countRes, dataRes] = await Promise.all([
    pool.query(countSql, params),
    pool.query(dataSql, [...params, limit, offset]),
  ]);

  return buildPaginatedResponse({
    rows: dataRes.rows,
    total: countRes.rows[0].total,
    page,
    limit,
    sortBy,
    sortDir,
  });
}

/**
 * Motor de proximidad RA 3D (REQ-VA-01):
 * Invoca fn_obtener_anclajes_ra(lat, lon, alt) en PostgreSQL.
 */
export async function obtenerAnclajesProximos({ lat, lon, alt = 0 }) {
  const latNum = Number(lat);
  const lonNum = Number(lon);
  const altNum = Number(alt);

  if (Number.isNaN(latNum) || Number.isNaN(lonNum) || Number.isNaN(altNum)) {
    const err = new Error('Los parámetros lat, lon y alt deben ser numéricos válidos.');
    err.statusCode = 400;
    throw err;
  }

  const { rows } = await pool.query(
    'SELECT * FROM fn_obtener_anclajes_ra($1::NUMERIC, $2::NUMERIC, $3::NUMERIC)',
    [latNum, lonNum, altNum]
  );

  return rows;
}

export async function createAnclaje(payload) {
  const {
    id_recurso_3d,
    nombre_estado,
    nombre_municipio,
    nombre_parroquia,
    nombre_hito,
    latitud,
    longitud,
    altitud = 0,
    azimut = 0,
    inclinacion = 0,
    rotacion = 0,
    radio_activacion = 100,
    escala_visualizacion = 1,
  } = payload;

  const { rows } = await pool.query(
    `INSERT INTO anclaje_geoespacial (
      id_recurso_3d, nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito,
      latitud, longitud, altitud, azimut, inclinacion, rotacion,
      radio_activacion, escala_visualizacion
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
    RETURNING *`,
    [
      id_recurso_3d,
      nombre_estado,
      nombre_municipio,
      nombre_parroquia,
      nombre_hito,
      latitud,
      longitud,
      altitud,
      azimut,
      inclinacion,
      rotacion,
      radio_activacion,
      escala_visualizacion,
    ]
  );

  return rows[0];
}

export async function updateAnclaje(idRecurso3d, payload) {
  const {
    latitud,
    longitud,
    altitud,
    azimut,
    inclinacion,
    rotacion,
    radio_activacion,
    escala_visualizacion,
  } = payload;

  const { rows } = await pool.query(
    `UPDATE anclaje_geoespacial
     SET latitud              = COALESCE($2, latitud),
         longitud             = COALESCE($3, longitud),
         altitud              = COALESCE($4, altitud),
         azimut               = COALESCE($5, azimut),
         inclinacion          = COALESCE($6, inclinacion),
         rotacion             = COALESCE($7, rotacion),
         radio_activacion     = COALESCE($8, radio_activacion),
         escala_visualizacion = COALESCE($9, escala_visualizacion)
     WHERE id_recurso_3d = $1
     RETURNING *`,
    [
      idRecurso3d,
      latitud ?? null,
      longitud ?? null,
      altitud ?? null,
      azimut ?? null,
      inclinacion ?? null,
      rotacion ?? null,
      radio_activacion ?? null,
      escala_visualizacion ?? null,
    ]
  );

  if (!rows.length) {
    const err = new Error(`No existe el anclaje 3D "${idRecurso3d}".`);
    err.statusCode = 404;
    throw err;
  }

  return rows[0];
}

export async function deleteAnclaje(idRecurso3d) {
  const { rows } = await pool.query(
    'DELETE FROM anclaje_geoespacial WHERE id_recurso_3d = $1 RETURNING id_recurso_3d',
    [idRecurso3d]
  );

  if (!rows.length) {
    const err = new Error(`No existe el anclaje 3D "${idRecurso3d}".`);
    err.statusCode = 404;
    throw err;
  }

  return rows[0];
}