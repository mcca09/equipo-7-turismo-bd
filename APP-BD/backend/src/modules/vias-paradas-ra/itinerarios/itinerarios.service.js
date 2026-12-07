import { pool, withTransaction } from '../../../config/db.js';
import { buildPaginatedResponse, parsePagination } from '../../../utils/queryHelpers.js';
import { resolveHitoId } from '../utils.js';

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
      `SELECT ivh.cod_itinerario, ivh.id_visitante, ivh.id_hito,
              e.nombre_estado, m.nombre_municipio, pa.nombre_parroquia, h.nombre_hito,
              ivh.orden_visita
       FROM itinerario_visita_hito ivh
       JOIN hito_turistico h ON h.id_hito = ivh.id_hito
       JOIN parroquia pa     ON pa.id_parroquia = h.id_parroquia
       JOIN municipio m      ON m.id_municipio = pa.id_municipio
       JOIN estado e         ON e.id_estado = m.id_estado
       WHERE ivh.cod_itinerario = $1
       ORDER BY ivh.orden_visita ASC`,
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
    id_ruta = null,
    f_hora_inicio,
    f_hora_fin,
    estado_recorrido = 'En proceso',
    hitos = [],
  } = payload;

  let parsedIdRuta = null;
  if (id_ruta !== undefined && id_ruta !== null && String(id_ruta).trim() !== '') {
    const raw = String(id_ruta).trim();
    if (!/^\d+$/.test(raw) || Number(raw) < 1 || Number(raw) > 2147483647) {
      const err = new Error('El identificador de ruta asociado debe ser un entero positivo.');
      err.statusCode = 400;
      throw err;
    }
    parsedIdRuta = Number(raw);
  }

  const codCreado = await withTransaction(async (client) => {
    let hasIdRutaCol = false;
    if (parsedIdRuta !== null) {
      const colCheck = await client.query(
        `SELECT 1 FROM information_schema.columns
         WHERE table_schema = 'public' AND table_name = 'itinerario' AND column_name = 'id_ruta'`
      );
      hasIdRutaCol = colCheck.rowCount > 0;
    }

    let insertSql;
    let insertParams;
    if (hasIdRutaCol) {
      insertSql = cod_itinerario
        ? `INSERT INTO itinerario (cod_itinerario, id_visitante, f_hora_inicio, f_hora_fin, estado_recorrido, id_ruta)
           VALUES ($1, $2, $3, $4, $5, $6) RETURNING cod_itinerario`
        : `INSERT INTO itinerario (id_visitante, f_hora_inicio, f_hora_fin, estado_recorrido, id_ruta)
           VALUES ($1, $2, $3, $4, $5) RETURNING cod_itinerario`;
      insertParams = cod_itinerario
        ? [cod_itinerario, id_visitante, f_hora_inicio, f_hora_fin, estado_recorrido, parsedIdRuta]
        : [id_visitante, f_hora_inicio, f_hora_fin, estado_recorrido, parsedIdRuta];
    } else {
      insertSql = cod_itinerario
        ? `INSERT INTO itinerario (cod_itinerario, id_visitante, f_hora_inicio, f_hora_fin, estado_recorrido)
           VALUES ($1, $2, $3, $4, $5) RETURNING cod_itinerario`
        : `INSERT INTO itinerario (id_visitante, f_hora_inicio, f_hora_fin, estado_recorrido)
           VALUES ($1, $2, $3, $4) RETURNING cod_itinerario`;
      insertParams = cod_itinerario
        ? [cod_itinerario, id_visitante, f_hora_inicio, f_hora_fin, estado_recorrido]
        : [id_visitante, f_hora_inicio, f_hora_fin, estado_recorrido];
    }

    const { rows } = await client.query(insertSql, insertParams);
    const codigo = rows[0].cod_itinerario;

    for (let i = 0; i < hitos.length; i += 1) {
      const h = hitos[i];
      const idHito = await resolveHitoId(client, h);
      await client.query(
        `INSERT INTO itinerario_visita_hito (
          cod_itinerario, id_visitante, id_hito, orden_visita
        ) VALUES ($1, $2, $3, $4)`,
        [
          codigo,
          id_visitante,
          idHito,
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
  const { id_visitante, orden_visita } = payload;
  const idHito = await resolveHitoId(pool, payload);

  const { rows } = await pool.query(
    `INSERT INTO itinerario_visita_hito (
      cod_itinerario, id_visitante, id_hito, orden_visita
    ) VALUES ($1, $2, $3, $4)
    RETURNING *`,
    [codItinerario, id_visitante, idHito, orden_visita]
  );

  return rows[0];
}

export async function quitarHitoDeItinerario(codItinerario, payload) {
  const idHito = await resolveHitoId(pool, payload);

  const { rows } = await pool.query(
    `DELETE FROM itinerario_visita_hito
     WHERE cod_itinerario = $1
       AND id_hito = $2
     RETURNING *`,
    [codItinerario, idHito]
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