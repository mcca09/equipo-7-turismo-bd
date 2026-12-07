import { pool } from '../../../config/db.js';
import { buildPaginatedResponse, parsePagination } from '../../../utils/queryHelpers.js';
import { resolveHitoId } from '../utils.js';

const ALLOWED_SORT = {
  cod_terminal: 'cod_terminal',
  nombre_parada: 'nombre_parada',
  modalidad: 'modalidad',
  estado_operativo: 'estado_operativo',
  nombre_via: 'nombre_via',
  total_hitos_cercanos: 'total_hitos_cercanos',
};

export async function listParadas(query) {
  const { page, limit, offset, sortBy, sortColumn, sortDir } = parsePagination(
    query,
    ALLOWED_SORT,
    'cod_terminal'
  );

  const conditions = [];
  const params = [];

  if (query.search) {
    params.push(`%${query.search.trim()}%`);
    conditions.push(
      `(cod_terminal ILIKE $${params.length} OR nombre_parada ILIKE $${params.length} OR nombre_via ILIKE $${params.length} OR modalidad ILIKE $${params.length})`
    );
  }

  if (query.estado_operativo) {
    params.push(query.estado_operativo.trim());
    conditions.push(`estado_operativo = $${params.length}`);
  }

  if (query.modalidad) {
    params.push(query.modalidad.trim());
    conditions.push(`modalidad = $${params.length}`);
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const countSql = `SELECT COUNT(*)::INT AS total FROM vw_vias_paradas_detalle ${whereClause}`;
  const dataSql = `
    SELECT *
    FROM vw_vias_paradas_detalle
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

export async function getParadaByCodigo(codTerminal) {
  const [paradaRes, hitosRes] = await Promise.all([
    pool.query('SELECT * FROM parada_transporte WHERE cod_terminal = $1', [codTerminal]),
    pool.query(
      'SELECT * FROM vw_hitos_paradas_cercanas WHERE cod_terminal = $1 ORDER BY distancia_metros ASC',
      [codTerminal]
    ),
  ]);

  if (!paradaRes.rows.length) {
    const err = new Error(`No existe la parada "${codTerminal}".`);
    err.statusCode = 404;
    throw err;
  }

  return { ...paradaRes.rows[0], hitos_cercanos: hitosRes.rows };
}

export async function createViaYParada(payload) {
  const {
    nombre_via,
    tipo_infraestructura = 'Avenida Urbana',
    modos_permitidos = 'Peatonal, Bus',
    condicion_terreno = 'Asfalto plano',
    tridim_desnivel = false,
    tridim_escalinata = false,
    tridim_puente = false,
    nombre,
    modalidad,
    tarifa_basica = 0,
    latitud,
    longitud,
    altitud = 0,
    hora_apertura,
    hora_cierre,
    frecuencia_paso,
    capacidad_aforo,
    adecuacion_discapacidad = false,
    estado_operativo = 'Activa',
    tiene_techo = false,
    tiene_iluminacion = false,
    estacionamiento_vehiculos = false,
    resguardo_bicicletas = false,
    pasaje_punto_venta = false,
    pasaje_taquilla_fisica = false,
    vig_punto_control = false,
    vig_presencia_permanente = false,
  } = payload;

  const callRes = await pool.query(
    `CALL sp_registrar_via_y_parada(
      $1::VARCHAR, $2::VARCHAR, $3::VARCHAR, $4::VARCHAR,
      $5::BOOLEAN, $6::BOOLEAN, $7::BOOLEAN,
      $8::VARCHAR, $9::VARCHAR, $10::NUMERIC,
      $11::NUMERIC, $12::NUMERIC, $13::NUMERIC,
      $14::TIME, $15::TIME,
      $16::INT, $17::INT, $18::BOOLEAN,
      $19::VARCHAR,
      $20::BOOLEAN, $21::BOOLEAN, $22::BOOLEAN, $23::BOOLEAN,
      $24::BOOLEAN, $25::BOOLEAN, $26::BOOLEAN, $27::BOOLEAN,
      $28::VARCHAR
    )`,
    [
      nombre_via,
      tipo_infraestructura,
      modos_permitidos,
      condicion_terreno,
      Boolean(tridim_desnivel),
      Boolean(tridim_escalinata),
      Boolean(tridim_puente),
      nombre,
      modalidad,
      tarifa_basica,
      latitud,
      longitud,
      altitud,
      hora_apertura,
      hora_cierre,
      frecuencia_paso,
      capacidad_aforo,
      Boolean(adecuacion_discapacidad),
      estado_operativo,
      Boolean(tiene_techo),
      Boolean(tiene_iluminacion),
      Boolean(estacionamiento_vehiculos),
      Boolean(resguardo_bicicletas),
      Boolean(pasaje_punto_venta),
      Boolean(pasaje_taquilla_fisica),
      Boolean(vig_punto_control),
      Boolean(vig_presencia_permanente),
      null,
    ]
  );

  const codGenerado = Object.values(callRes.rows[0] || {})[0];
  return getParadaByCodigo(codGenerado);
}

export async function updateParada(codTerminal, payload) {
  const actual = await getParadaByCodigo(codTerminal);

  await pool.query(
    `CALL sp_actualizar_parada(
      $1::VARCHAR, $2::VARCHAR, $3::INT, $4::INT, $5::NUMERIC,
      $6::BOOLEAN, $7::BOOLEAN, $8::BOOLEAN, $9::BOOLEAN, $10::BOOLEAN
    )`,
    [
      codTerminal,
      payload.estado_operativo ?? actual.estado_operativo,
      payload.capacidad_aforo ?? actual.capacidad_aforo,
      payload.frecuencia_paso ?? actual.frecuencia_paso,
      payload.tarifa_basica ?? actual.tarifa_basica,
      payload.adecuacion_discapacidad ?? actual.adecuacion_discapacidad,
      payload.tiene_techo ?? actual.tiene_techo,
      payload.tiene_iluminacion ?? actual.tiene_iluminacion,
      payload.estacionamiento_vehiculos ?? actual.estacionamiento_vehiculos,
      payload.resguardo_bicicletas ?? actual.resguardo_bicicletas,
    ]
  );

  if (payload.vig_punto_control !== undefined || payload.vig_presencia_permanente !== undefined) {
    await pool.query(
      `UPDATE parada_transporte
       SET vig_punto_control = $2,
           vig_presencia_permanente = $3
       WHERE cod_terminal = $1`,
      [
        codTerminal,
        payload.vig_punto_control ?? actual.vig_punto_control,
        payload.vig_presencia_permanente ?? actual.vig_presencia_permanente,
      ]
    );
  }

  return getParadaByCodigo(codTerminal);
}

export async function deleteParada(codTerminal) {
  await pool.query('CALL sp_eliminar_parada($1::VARCHAR)', [codTerminal]);
  return { cod_terminal: codTerminal, eliminado: true };
}

export async function listHitosCercanos(query) {
  const conditions = [];
  const params = [];

  if (query.cod_terminal) {
    params.push(query.cod_terminal.trim());
    conditions.push(`cod_terminal = $${params.length}`);
  }
  if (query.nombre_hito) {
    params.push(`%${query.nombre_hito.trim()}%`);
    conditions.push(`nombre_hito ILIKE $${params.length}`);
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const { rows } = await pool.query(
    `SELECT * FROM vw_hitos_paradas_cercanas ${whereClause} ORDER BY distancia_metros ASC`,
    params
  );

  return rows;
}

export async function asociarHitoAParada(codTerminal, payload) {
  const idHito = await resolveHitoId(pool, payload);
  const { distancia_metros } = payload;

  const { rows } = await pool.query(
    `INSERT INTO hito_cercana_parada (
      id_hito, cod_terminal, distancia_metros
    ) VALUES ($1, $2, $3)
    RETURNING *`,
    [idHito, codTerminal, distancia_metros ?? null]
  );

  return rows[0];
}

export async function desasociarHitoDeParada(codTerminal, payload) {
  const idHito = await resolveHitoId(pool, payload);

  const { rows } = await pool.query(
    `DELETE FROM hito_cercana_parada
     WHERE cod_terminal = $1
       AND id_hito = $2
     RETURNING *`,
    [codTerminal, idHito]
  );

  if (!rows.length) {
    const err = new Error('No se encontró la asociación entre ese hito y la parada.');
    err.statusCode = 404;
    throw err;
  }

  return rows[0];
}