import { pool, withTransaction } from '../../../config/db.js';
import { buildPaginatedResponse, parsePagination } from '../../../utils/queryHelpers.js';
import { validateCredencialPayload } from '../validators.js';

const SORT_COLUMNS = {
  cod_verificacion: 'cod_verificacion',
  fecha_hora_visita: 'fecha_hora_visita',
  nombre_hito: 'nombre_hito',
  visitante_nombre: 'visitante_nombre',
  monto_abonado: 'monto_abonado',
  cant_beneficiarios: 'cant_beneficiarios',
  estado: 'estado',
};

export async function listarCredenciales(query, user = null) {
  const { page, limit, offset, sortBy, sortColumn, sortDir } = parsePagination(
    query,
    SORT_COLUMNS,
    'fecha_hora_visita'
  );

  const conditions = [];
  const params = [];

  if (user?.tipo_usuario === 'Comercio') {
    params.push(Number(user.id_usuario));
    conditions.push(`(estado = 'emitido' OR (estado = 'canjeado' AND id_comercio = $${params.length}))`);
  } else if (user?.tipo_usuario === 'Guia') {
    params.push(Number(user.id_usuario));
    conditions.push(`(estado = 'emitido' OR (estado = 'canjeado' AND id_guia = $${params.length}))`);
  }

  if (query.id_visitante) {
    params.push(parseInt(query.id_visitante, 10));
    conditions.push(`id_visitante = $${params.length}`);
  }
  if (query.estado && query.estado !== 'Todos') {
    if (query.estado === 'historial') {
      conditions.push(`estado IN ('canjeado', 'cancelado', 'vencido')`);
    } else {
      params.push(query.estado);
      conditions.push(`estado = $${params.length}`);
    }
  }
  if (query.q) {
    params.push(`%${String(query.q).trim()}%`);
    const qIdx = params.length;
    conditions.push(
      `(cod_verificacion ILIKE $${qIdx} OR nombre_hito ILIKE $${qIdx} OR visitante_nombre ILIKE $${qIdx} OR visitante_documento ILIKE $${qIdx} OR validador_nombre ILIKE $${qIdx})`
    );
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const countRes = await pool.query(
    `SELECT COUNT(*)::INT AS total FROM vw_credenciales_digitales_detalle ${whereClause}`,
    params
  );
  const total = countRes.rows[0]?.total || 0;

  const dataParams = [...params, limit, offset];
  const dataRes = await pool.query(
    `SELECT * FROM vw_credenciales_digitales_detalle
     ${whereClause}
     ORDER BY ${sortColumn} ${sortDir}, cod_verificacion DESC
     LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
    dataParams
  );

  return buildPaginatedResponse({ rows: dataRes.rows, total, page, limit, sortBy, sortDir });
}

/**
 * Consume explícitamente el cursor REFCURSOR `fn_cursor_credenciales_visitante` dentro de una transacción.
 */
export async function listarCredencialesPorCursor(idVisitante, estado = null) {
  return withTransaction(async (client) => {
    const cursorName = 'cur_cred_app';
    await client.query(
      'SELECT fn_cursor_credenciales_visitante($1, $2, $3)',
      [parseInt(idVisitante, 10), estado || null, cursorName]
    );
    const fetchRes = await client.query(`FETCH ALL FROM ${cursorName}`);
    await client.query(`CLOSE ${cursorName}`);
    return fetchRes.rows;
  });
}

export async function obtenerDetalleCredencial(codVerificacion) {
  const { rows } = await pool.query(
    'SELECT * FROM vw_credenciales_digitales_detalle WHERE cod_verificacion = $1',
    [codVerificacion]
  );
  return rows[0] || null;
}

export async function listarCatalogosCredencial(user = null) {
  const visitorsQuery =
    user?.tipo_usuario === 'Visitante'
      ? pool.query(
          `SELECT id_usuario, doc_tipo, doc_numero,
                  (doc_tipo || ': ' || doc_numero) AS documento,
                  nombres, apellidos
           FROM visitante WHERE id_usuario = $1`,
          [Number(user.id_usuario)]
        )
      : pool.query(
          `SELECT id_usuario, doc_tipo, doc_numero,
                  (doc_tipo || ': ' || doc_numero) AS documento,
                  nombres, apellidos
           FROM visitante ORDER BY apellidos ASC, nombres ASC`
        );

  const [visitantes, hitos, comercios, guias] = await Promise.all([
    visitorsQuery,
    pool.query(
      `SELECT h.id_hito, h.id_parroquia, p.id_municipio, m.id_estado,
              e.nombre_estado, m.nombre_municipio, p.nombre_parroquia,
              h.nombre_hito, h.estado_operativo, h.es_libre_acceso, h.horario_visita
       FROM hito_turistico h
       JOIN parroquia p ON p.id_parroquia = h.id_parroquia
       JOIN municipio m ON m.id_municipio = p.id_municipio
       JOIN estado e ON e.id_estado = m.id_estado
       ORDER BY h.nombre_hito ASC`
    ),
    pool.query(
      `SELECT id_usuario, rif, razon_social, categoria_comercial FROM comercio ORDER BY razon_social ASC`
    ),
    pool.query(
      `SELECT g.id_usuario, g.nro_rtn, g.cod_licencia, g.acreditacion_oficial,
              g.id_municipio_zona, m.nombre_municipio AS zona_asignada, e.nombre_estado AS nombre_estado_zona
       FROM guia g
       JOIN municipio m ON m.id_municipio = g.id_municipio_zona
       JOIN estado e ON e.id_estado = m.id_estado
       ORDER BY g.nro_rtn ASC`
    ),
  ]);

  return {
    visitantes: visitantes.rows,
    hitos: hitos.rows,
    comercios: comercios.rows,
    guias: guias.rows,
  };
}

/**
 * REQ-CRUD-18: Emite una nueva Credencial Digital usando id_hito e id_visitante.
 * El trigger `trg_preparar_emision_credencial` asigna automáticamente cod_verificacion ('RV-XXXXXX') y estado='emitido'.
 */
export async function emitirCredencial(body) {
  const valid = validateCredencialPayload(body);

  const hitoRes = await pool.query(
    'SELECT nombre_hito, estado_operativo FROM hito_turistico WHERE id_hito = $1',
    [valid.id_hito]
  );
  if (hitoRes.rowCount > 0 && hitoRes.rows[0].estado_operativo !== 'Disponible') {
    const err = new Error(
      `No se puede emitir la credencial: el hito "${hitoRes.rows[0].nombre_hito}" está en estado "${hitoRes.rows[0].estado_operativo}".`
    );
    err.code = 'P0001';
    throw err;
  }

  const { rows } = await pool.query(
    `INSERT INTO credencial_digital (
       id_visitante, id_hito, fecha_hora_visita, monto_abonado, cant_beneficiarios, estado
     ) VALUES ($1, $2, $3, $4, $5, 'emitido')
     RETURNING cod_verificacion`,
    [
      valid.id_visitante,
      valid.id_hito,
      valid.fecha_hora_visita,
      valid.monto_abonado,
      valid.cant_beneficiarios,
    ]
  );

  return obtenerDetalleCredencial(rows[0].cod_verificacion);
}

/**
 * REQ-CRUD-19: Canjea una credencial invocando `sp_canjear_credencial(cod_verificacion, id_comercio, id_guia)`.
 */
export async function canjearCredencial(codVerificacion, body) {
  const idComercio =
    body.tipo_validador === 'Comercio' && body.id_comercio != null
      ? Number(body.id_comercio)
      : null;
  const idGuia =
    body.tipo_validador === 'Guia' && body.id_guia != null
      ? Number(body.id_guia)
      : null;

  await pool.query(
    `CALL sp_canjear_credencial($1, $2, $3)`,
    [codVerificacion, idComercio, idGuia]
  );

  return obtenerDetalleCredencial(codVerificacion);
}

export async function cancelarCredencial(codVerificacion) {
  const current = await obtenerDetalleCredencial(codVerificacion);
  if (!current) return null;

  if (current.estado !== 'emitido') {
    const err = new Error(`Solo se pueden anular credenciales en estado "emitido" (estado actual: "${current.estado}").`);
    err.code = 'P0001';
    throw err;
  }

  await pool.query(
    `UPDATE credencial_digital SET estado = 'cancelado' WHERE cod_verificacion = $1`,
    [codVerificacion]
  );

  return obtenerDetalleCredencial(codVerificacion);
}

/**
 * REQ-CRUD-20: Ejecuta el procedimiento con CURSOR FOR UPDATE en PostgreSQL para vencer credenciales expiradas.
 */
export async function vencerExpiradasConCursor() {
  const { rows } = await pool.query('CALL sp_vencer_credenciales_con_cursor(NULL)');
  return { total_vencidas: rows[0]?.p_total_vencidas ?? 0 };
}
