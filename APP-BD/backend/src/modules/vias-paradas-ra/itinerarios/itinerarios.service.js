import { pool, withTransaction } from '../../../config/db.js';
import { buildPaginatedResponse, parsePagination } from '../../../utils/queryHelpers.js';

const ALLOWED_SORT = {
  cod_itinerario: 'cod_itinerario',
  visitante_nombre: 'visitante_nombre',
  estado_recorrido: 'estado_recorrido',
  total_hitos_visitados: 'total_hitos_visitados',
};

export async function listItinerarios(query) {
  const { page, limit, offset, sortBy, sortColumn, sortDir } = parsePagination(
    query,
    ALLOWED_SORT,
    'cod_itinerario'
  );

  const conditions = [];
  const params = [];

  if (query.search) {
    params.push(`%${query.search.trim()}%`);
    conditions.push(
      `(cod_itinerario ILIKE $${params.length} OR visitante_nombre ILIKE $${params.length})`
    );
  }

  if (query.estado_recorrido) {
    params.push(query.estado_recorrido.trim());
    conditions.push(`estado_recorrido = $${params.length}`);
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const countSql = `SELECT COUNT(*)::INT AS total FROM vw_itinerarios_visitante_detalle ${whereClause}`;
  const dataSql = `
    SELECT *
    FROM vw_itinerarios_visitante_detalle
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

export async function getItinerarioByCodigo(codItinerario) {
  const [itinRes, hitosRes] = await Promise.all([
    pool.query(
      'SELECT * FROM vw_itinerarios_visitante_detalle WHERE cod_itinerario = $1',
      [codItinerario]
    ),
    pool.query(
      `SELECT cod_itinerario, id_visitante, nombre_estado, nombre_municipio,
              nombre_parroquia, nombre_hito, orden_visita
       FROM itinerario_visita_hito
       WHERE cod_itinerario = $1
       ORDER BY orden_visita ASC`,
      [codItinerario]
    ),
  ]);

  if (!itinRes.rows.length) {
    const err = new Error(`No existe el itinerario "${codItinerario}".`);
    err.statusCode = 404;
    throw err;
  }

  return { ...itinRes.rows[0], hitos: hitosRes.rows };
}

export async function createItinerario(payload) {
  const {
    cod_itinerario = null,
    id_visitante,
    f_hora_inicio,
    f_hora_fin,
    estado_recorrido = 'En proceso',
    hitos = [],
  } = payload;

  const codCreado = await withTransaction(async (client) => {
    const insertSql = cod_itinerario
      ? `INSERT INTO itinerario (cod_itinerario, id_visitante, f_hora_inicio, f_hora_fin, estado_recorrido)
         VALUES ($1, $2, $3, $4, $5) RETURNING cod_itinerario`
      : `INSERT INTO itinerario (id_visitante, f_hora_inicio, f_hora_fin, estado_recorrido)
         VALUES ($1, $2, $3, $4) RETURNING cod_itinerario`;

    const insertParams = cod_itinerario
      ? [cod_itinerario, id_visitante, f_hora_inicio, f_hora_fin, estado_recorrido]
      : [id_visitante, f_hora_inicio, f_hora_fin, estado_recorrido];

    const { rows } = await client.query(insertSql, insertParams);
    const codigo = rows[0].cod_itinerario;

    for (let i = 0; i < hitos.length; i += 1) {
      const h = hitos[i];
      await client.query(
        `INSERT INTO itinerario_visita_hito (
          cod_itinerario, id_visitante,
          nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito,
          orden_visita
        ) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          codigo,
          id_visitante,
          h.nombre_estado,
          h.nombre_municipio,
          h.nombre_parroquia,
          h.nombre_hito,
          h.orden_visita ?? i + 1,
        ]
      );
    }

    return codigo;
  });

  return getItinerarioByCodigo(codCreado);
}

export async function updateEstadoItinerario(codItinerario, estadoRecorrido) {
  const { rows } = await pool.query(
    `UPDATE itinerario
     SET estado_recorrido = $2
     WHERE cod_itinerario = $1
     RETURNING *`,
    [codItinerario, estadoRecorrido]
  );

  if (!rows.length) {
    const err = new Error(`No existe el itinerario "${codItinerario}".`);
    err.statusCode = 404;
    throw err;
  }

  return getItinerarioByCodigo(codItinerario);
}

export async function agregarHitoAItinerario(codItinerario, payload) {
  const {
    id_visitante,
    nombre_estado,
    nombre_municipio,
    nombre_parroquia,
    nombre_hito,
    orden_visita,
  } = payload;

  const { rows } = await pool.query(
    `INSERT INTO itinerario_visita_hito (
      cod_itinerario, id_visitante,
      nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito,
      orden_visita
    ) VALUES ($1, $2, $3, $4, $5, $6, $7)
    RETURNING *`,
    [
      codItinerario,
      id_visitante,
      nombre_estado,
      nombre_municipio,
      nombre_parroquia,
      nombre_hito,
      orden_visita,
    ]
  );

  return rows[0];
}

export async function quitarHitoDeItinerario(codItinerario, payload) {
  const { nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito } = payload;

  const { rows } = await pool.query(
    `DELETE FROM itinerario_visita_hito
     WHERE cod_itinerario = $1
       AND nombre_estado = $2
       AND nombre_municipio = $3
       AND nombre_parroquia = $4
       AND nombre_hito = $5
     RETURNING *`,
    [codItinerario, nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito]
  );

  if (!rows.length) {
    const err = new Error('No se encontró ese hito dentro del itinerario.');
    err.statusCode = 404;
    throw err;
  }

  return rows[0];
}

/**
 * Ejecuta el procedimiento con cursor explícito FOR UPDATE
 * para cancelar automáticamente itinerarios vencidos.
 */
export async function cancelarItinerariosVencidos() {
  const res = await pool.query('CALL sp_cancelar_itinerarios_vencidos_con_cursor($1::INT)', [0]);
  const totalCancelados = Object.values(res.rows[0] || {})[0] ?? 0;
  return { total_cancelados: Number(totalCancelados) };
}

export async function deleteItinerario(codItinerario) {
  const { rows } = await pool.query(
    'DELETE FROM itinerario WHERE cod_itinerario = $1 RETURNING cod_itinerario',
    [codItinerario]
  );

  if (!rows.length) {
    const err = new Error(`No existe el itinerario "${codItinerario}".`);
    err.statusCode = 404;
    throw err;
  }

  return rows[0];
}