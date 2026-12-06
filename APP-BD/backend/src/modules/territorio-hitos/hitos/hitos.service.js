import { pool, withTransaction } from '../../../config/db.js';
import { buildPaginatedResponse, parsePagination } from '../../../utils/queryHelpers.js';
import { validateHitoPayload } from '../validators.js';

const SORT_COLUMNS = {
  id_hito: 'id_hito',
  nombre_hito: 'nombre_hito',
  nombre_estado: 'nombre_estado',
  nombre_municipio: 'nombre_municipio',
  nombre_parroquia: 'nombre_parroquia',
  estado_operativo: 'estado_operativo',
  altitud: 'altitud',
  total_credenciales_emitidas: 'total_credenciales_emitidas',
};

function parsePositiveInt(val) {
  if (val === undefined || val === null || val === '') return null;
  const str = String(val).trim();
  if (!/^\d+$/.test(str)) return null;
  const num = Number(str);
  return Number.isSafeInteger(num) && num >= 1 && num <= 2147483647 ? num : null;
}

export async function listarHitos(query) {
  const { page, limit, offset, sortBy, sortColumn, sortDir } = parsePagination(
    query,
    SORT_COLUMNS,
    'nombre_hito'
  );

  const conditions = [];
  const params = [];

  const idEstado = parsePositiveInt(query.id_estado);
  const idMunicipio = parsePositiveInt(query.id_municipio);
  const idParroquia = parsePositiveInt(query.id_parroquia);

  if (idEstado) {
    params.push(idEstado);
    conditions.push(`id_estado = $${params.length}`);
  } else if (query.estado && query.estado !== 'Todos') {
    params.push(query.estado);
    conditions.push(`nombre_estado = $${params.length}`);
  }

  if (idMunicipio) {
    params.push(idMunicipio);
    conditions.push(`id_municipio = $${params.length}`);
  } else if (query.municipio && query.municipio !== 'Todos') {
    params.push(query.municipio);
    conditions.push(`nombre_municipio = $${params.length}`);
  }

  if (idParroquia) {
    params.push(idParroquia);
    conditions.push(`id_parroquia = $${params.length}`);
  } else if (query.parroquia && query.parroquia !== 'Todas') {
    params.push(query.parroquia);
    conditions.push(`nombre_parroquia = $${params.length}`);
  }

  if (query.estado_operativo && query.estado_operativo !== 'Todos') {
    params.push(query.estado_operativo);
    conditions.push(`estado_operativo = $${params.length}`);
  }

  if (query.categoria && query.categoria !== 'Todas') {
    params.push(query.categoria);
    const catIdx = params.length;
    conditions.push(
      `EXISTS (
        SELECT 1 FROM hito_categoria hc
        WHERE hc.id_hito = vw_ficha_tecnica_hitos.id_hito
          AND hc.categoria = $${catIdx}
      )`
    );
  }

  if (query.q) {
    params.push(`%${String(query.q).trim()}%`);
    const qIdx = params.length;
    conditions.push(
      `(nombre_hito ILIKE $${qIdx} OR descripcion ILIKE $${qIdx} OR nombre_parroquia ILIKE $${qIdx} OR nombre_municipio ILIKE $${qIdx} OR nombre_estado ILIKE $${qIdx} OR categorias ILIKE $${qIdx})`
    );
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const countRes = await pool.query(
    `SELECT COUNT(*)::INT AS total FROM vw_ficha_tecnica_hitos ${whereClause}`,
    params
  );
  const total = countRes.rows[0]?.total || 0;

  const dataParams = [...params, limit, offset];
  const dataRes = await pool.query(
    `SELECT * FROM vw_ficha_tecnica_hitos
     ${whereClause}
     ORDER BY ${sortColumn} ${sortDir}, nombre_estado ASC, nombre_municipio ASC, nombre_hito ASC
     LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
    dataParams
  );

  return buildPaginatedResponse({ rows: dataRes.rows, total, page, limit, sortBy, sortDir });
}

export async function obtenerHitoDetalle(idHito) {
  const id = parsePositiveInt(idHito);
  if (!id) return null;

  const { rows } = await pool.query(
    'SELECT * FROM vw_ficha_tecnica_hitos WHERE id_hito = $1',
    [id]
  );
  if (rows.length === 0) return null;

  const catRes = await pool.query(
    `SELECT categoria FROM hito_categoria
     WHERE id_hito = $1
     ORDER BY categoria ASC`,
    [id]
  );

  return {
    ...rows[0],
    categorias_array: catRes.rows.map((r) => r.categoria),
  };
}

export async function registrarHito(body) {
  const valid = validateHitoPayload(body, { requireCategorias: true });

  const { rows } = await pool.query(
    `CALL sp_registrar_hito($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::varchar(30)[], NULL)`,
    [
      valid.id_parroquia,
      valid.nombre_hito,
      valid.estado_operativo,
      valid.horario_visita,
      valid.es_libre_acceso,
      valid.descripcion,
      valid.latitud,
      valid.longitud,
      valid.altitud,
      valid.categorias,
    ]
  );

  return obtenerHitoDetalle(rows[0].p_id_hito);
}

export async function actualizarHito(idHito, body) {
  const id = parsePositiveInt(idHito);
  if (!id) return null;

  const actual = await obtenerHitoDetalle(id);
  if (!actual) return null;

  const valid = validateHitoPayload(
    {
      id_parroquia: body.id_parroquia !== undefined ? body.id_parroquia : actual.id_parroquia,
      nombre_hito: body.nombre_hito !== undefined ? body.nombre_hito : actual.nombre_hito,
      estado_operativo: body.estado_operativo !== undefined ? body.estado_operativo : actual.estado_operativo,
      es_libre_acceso: body.es_libre_acceso !== undefined ? body.es_libre_acceso : actual.es_libre_acceso,
      horario_visita: body.horario_visita !== undefined ? body.horario_visita : actual.horario_visita,
      descripcion: body.descripcion !== undefined ? body.descripcion : actual.descripcion,
      latitud: body.latitud !== undefined ? body.latitud : actual.latitud,
      longitud: body.longitud !== undefined ? body.longitud : actual.longitud,
      altitud: body.altitud !== undefined ? body.altitud : actual.altitud,
      categorias: body.categorias,
    },
    { requireCategorias: Array.isArray(body.categorias) }
  );

  await withTransaction(async (client) => {
    await client.query(
      `UPDATE hito_turistico
       SET id_parroquia = $1,
           nombre_hito = $2,
           estado_operativo = $3,
           horario_visita = $4,
           es_libre_acceso = $5,
           descripcion = $6,
           latitud = $7,
           longitud = $8,
           altitud = $9
       WHERE id_hito = $10`,
      [
        valid.id_parroquia,
        valid.nombre_hito,
        valid.estado_operativo,
        valid.horario_visita,
        valid.es_libre_acceso,
        valid.descripcion,
        valid.latitud,
        valid.longitud,
        valid.altitud,
        id,
      ]
    );

    if (valid.categorias) {
      await client.query('DELETE FROM hito_categoria WHERE id_hito = $1', [id]);
      for (const cat of valid.categorias) {
        await client.query(
          'INSERT INTO hito_categoria (id_hito, categoria) VALUES ($1, $2)',
          [id, cat]
        );
      }
    }
  });

  return obtenerHitoDetalle(id);
}

/**
 * REQ-CRUD-08: Borrado lógico o físico de Hito por id_hito.
 */
export async function eliminarHito(idHito, mode = 'logico') {
  const id = parsePositiveInt(idHito);
  if (!id) return null;

  const cleanMode = String(mode || 'logico').trim().toLowerCase();
  if (cleanMode !== 'logico' && cleanMode !== 'fisico') {
    const err = new Error('Modo de eliminación inválido. Usa "logico" o "fisico".');
    err.statusCode = 400;
    throw err;
  }

  const actual = await obtenerHitoDetalle(id);
  if (!actual) return null;

  return withTransaction(async (client) => {
    const activasRes = await client.query(
      `SELECT COUNT(*)::INT AS activas
       FROM credencial_digital
       WHERE id_hito = $1
         AND estado = 'emitido'`,
      [id]
    );

    if ((activasRes.rows[0]?.activas || 0) > 0) {
      const err = new Error(
        `No se puede desactivar/eliminar "${actual.nombre_hito}" porque posee credenciales digitales activas en estado "emitido" (REQ-CRUD-08).`
      );
      err.code = 'P0001';
      throw err;
    }

    if (cleanMode === 'fisico') {
      const histRes = await client.query(
        `SELECT COUNT(*)::INT AS total
         FROM credencial_digital
         WHERE id_hito = $1`,
        [id]
      );
      const totalCreds = histRes.rows[0]?.total || 0;
      if (totalCreds > 0) {
        const err = new Error(
          `No se puede eliminar físicamente "${actual.nombre_hito}" porque posee ${totalCreds} credencial(es) digital(es) en su historial (canjeadas, vencidas o canceladas). Usa el cierre lógico permanente.`
        );
        err.statusCode = 409;
        err.pgCode = '23503';
        throw err;
      }

      await client.query('DELETE FROM hito_categoria WHERE id_hito = $1', [id]);
      const delRes = await client.query('DELETE FROM hito_turistico WHERE id_hito = $1', [id]);
      return { deleted: delRes.rowCount > 0, mode: 'fisico' };
    }

    const updRes = await client.query(
      `UPDATE hito_turistico
       SET estado_operativo = 'Cerrado permanentemente'
       WHERE id_hito = $1
       RETURNING *`,
      [id]
    );

    return updRes.rowCount > 0 ? { deleted: true, mode: 'logico', hito: updRes.rows[0] } : null;
  });
}
