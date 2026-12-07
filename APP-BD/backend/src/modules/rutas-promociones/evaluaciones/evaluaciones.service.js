import { pool, withTransaction } from '../../../config/db.js';
import { buildPaginatedResponse, parsePagination } from '../../../utils/queryHelpers.js';
import {
  createValidationError,
  optionalPositiveInt,
  requireIntRange,
  requireText,
} from '../validators.js';

const EVAL_SORT_COLUMNS = {
  fecha_emision: 'fecha_emision',
  calificacion_estrellas: 'calificacion_estrellas',
  indice_seguridad: 'indice_seguridad',
  nombre_visitante: 'nombre_visitante',
  elemento_evaluado: 'elemento_evaluado',
};

export async function listarEvaluaciones(query) {
  const { page, limit, offset, sortBy, sortColumn, sortDir } = parsePagination(
    query,
    EVAL_SORT_COLUMNS,
    'fecha_emision'
  );

  const idRuta = optionalPositiveInt(query.id_ruta, 'Ruta');
  const idHito = optionalPositiveInt(query.id_hito, 'Hito');
  const tipo = String(query.tipo_evaluado || '').trim();
  const q = String(query.q || '').trim();

  const params = [];
  const conditions = [];

  if (idRuta) {
    params.push(idRuta);
    conditions.push(`id_ruta = $${params.length}`);
  }
  if (idHito) {
    params.push(idHito);
    conditions.push(`id_hito = $${params.length}`);
  }
  if (tipo === 'Ruta' || tipo === 'Hito') {
    params.push(tipo);
    conditions.push(`tipo_evaluado = $${params.length}`);
  }
  if (q) {
    params.push(`%${q}%`);
    const idx = params.length;
    conditions.push(
      `(cod_resena ILIKE $${idx} OR nombre_visitante ILIKE $${idx} OR elemento_evaluado ILIKE $${idx} OR opinion ILIKE $${idx})`
    );
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const countRes = await pool.query(`SELECT COUNT(*)::INT AS total FROM vw_evaluaciones_detalle ${where}`, params);
  const total = countRes.rows[0]?.total || 0;

  const dataRes = await pool.query(
    `SELECT *
     FROM vw_evaluaciones_detalle
     ${where}
     ORDER BY ${sortColumn} ${sortDir}, cod_resena DESC
     LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, limit, offset]
  );

  return buildPaginatedResponse({ rows: dataRes.rows, total, page, limit, sortBy, sortDir });
}

export async function emitirEvaluacion(payload, user) {
  const idHito = optionalPositiveInt(payload.id_hito, 'Hito');
  const idRuta = optionalPositiveInt(payload.id_ruta, 'Ruta');

  if ((idHito && idRuta) || (!idHito && !idRuta)) {
    throw createValidationError('Debes evaluar exclusivamente un hito turístico o una ruta, pero no ambos.');
  }

  const calificacion = requireIntRange(payload.calificacion_estrellas, 1, 5, 'Calificación en estrellas');
  const seguridad = requireIntRange(payload.indice_seguridad, 1, 5, 'Índice de seguridad');
  const opinion = requireText(payload.opinion, 'Opinión', 1000);

  const codResena = await withTransaction(async (client) => {
    const res = await client.query(
      `CALL sp_emitir_evaluacion($1::INT, $2::INT, $3::INT, $4::INT, $5::INT, $6::TEXT, NULL)`,
      [user.id_usuario, idHito, idRuta, calificacion, seguridad, opinion]
    );
    return res.rows[0]?.p_cod_resena;
  });

  const { rows } = await pool.query('SELECT * FROM vw_evaluaciones_detalle WHERE cod_resena = $1', [codResena]);
  return rows[0] || { cod_resena: codResena };
}
