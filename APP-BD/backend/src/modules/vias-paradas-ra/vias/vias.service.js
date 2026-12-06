import { pool } from '../../../config/db.js';
import { buildPaginatedResponse, parsePagination } from '../../../utils/queryHelpers.js';

const ALLOWED_SORT = {
  nombre_via: 'v.nombre_via',
  tipo_infraestructura: 'v.tipo_infraestructura',
  condicion_terreno: 'v.condicion_terreno',
  total_paradas: 'total_paradas',
};

export async function listVias(query) {
  const { page, limit, offset, sortBy, sortColumn, sortDir } = parsePagination(
    query,
    ALLOWED_SORT,
    'nombre_via'
  );

  const conditions = [];
  const params = [];

  if (query.search) {
    params.push(`%${query.search.trim()}%`);
    conditions.push(
      `(v.nombre_via ILIKE $${params.length} OR v.tipo_infraestructura ILIKE $${params.length} OR v.modos_permitidos ILIKE $${params.length})`
    );
  }

  if (query.tipo_infraestructura) {
    params.push(query.tipo_infraestructura.trim());
    conditions.push(`v.tipo_infraestructura = $${params.length}`);
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const countSql = `SELECT COUNT(*)::INT AS total FROM via v ${whereClause}`;
  const dataSql = `
    SELECT
      v.nombre_via,
      v.tipo_infraestructura,
      v.modos_permitidos,
      v.condicion_terreno,
      v.tridim_desnivel,
      v.tridim_escalinata,
      v.tridim_puente,
      COUNT(p.cod_terminal)::INT AS total_paradas
    FROM via v
    LEFT JOIN parada_transporte p ON p.nombre_via = v.nombre_via
    ${whereClause}
    GROUP BY v.nombre_via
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

export async function getViaByNombre(nombreVia) {
  const [viaRes, paradasRes] = await Promise.all([
    pool.query('SELECT * FROM via WHERE nombre_via = $1', [nombreVia]),
    pool.query(
      'SELECT cod_terminal, nombre, modalidad, estado_operativo, tarifa_basica FROM parada_transporte WHERE nombre_via = $1 ORDER BY cod_terminal',
      [nombreVia]
    ),
  ]);

  if (!viaRes.rows.length) {
    const err = new Error(`No existe la vía "${nombreVia}".`);
    err.statusCode = 404;
    throw err;
  }

  return { ...viaRes.rows[0], paradas: paradasRes.rows };
}

export async function createVia(payload) {
  const {
    nombre_via,
    tipo_infraestructura,
    modos_permitidos,
    condicion_terreno,
    tridim_desnivel = false,
    tridim_escalinata = false,
    tridim_puente = false,
  } = payload;

  const { rows } = await pool.query(
    `INSERT INTO via (
      nombre_via, tipo_infraestructura, modos_permitidos, condicion_terreno,
      tridim_desnivel, tridim_escalinata, tridim_puente
    ) VALUES ($1, $2, $3, $4, $5, $6, $7)
    RETURNING *`,
    [
      nombre_via,
      tipo_infraestructura,
      modos_permitidos,
      condicion_terreno,
      Boolean(tridim_desnivel),
      Boolean(tridim_escalinata),
      Boolean(tridim_puente),
    ]
  );

  return rows[0];
}

export async function updateVia(nombreVia, payload) {
  const {
    tipo_infraestructura,
    modos_permitidos,
    condicion_terreno,
    tridim_desnivel,
    tridim_escalinata,
    tridim_puente,
  } = payload;

  const { rows } = await pool.query(
    `UPDATE via
     SET tipo_infraestructura = COALESCE($2, tipo_infraestructura),
         modos_permitidos     = COALESCE($3, modos_permitidos),
         condicion_terreno    = COALESCE($4, condicion_terreno),
         tridim_desnivel      = COALESCE($5, tridim_desnivel),
         tridim_escalinata    = COALESCE($6, tridim_escalinata),
         tridim_puente        = COALESCE($7, tridim_puente)
     WHERE nombre_via = $1
     RETURNING *`,
    [
      nombreVia,
      tipo_infraestructura ?? null,
      modos_permitidos ?? null,
      condicion_terreno ?? null,
      tridim_desnivel ?? null,
      tridim_escalinata ?? null,
      tridim_puente ?? null,
    ]
  );

  if (!rows.length) {
    const err = new Error(`No existe la vía "${nombreVia}".`);
    err.statusCode = 404;
    throw err;
  }

  return rows[0];
}

export async function deleteVia(nombreVia) {
  const { rows } = await pool.query(
    'DELETE FROM via WHERE nombre_via = $1 RETURNING nombre_via',
    [nombreVia]
  );

  if (!rows.length) {
    const err = new Error(`No existe la vía "${nombreVia}".`);
    err.statusCode = 404;
    throw err;
  }

  return rows[0];
}