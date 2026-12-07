import { pool, withTransaction } from '../../../config/db.js';
import { buildPaginatedResponse, parsePagination } from '../../../utils/queryHelpers.js';
import {
  CATEGORIAS_RUTA,
  MODALIDADES_RUTA,
  TIPOS_RUTA,
  createValidationError,
  optionalIntArray,
  optionalPositiveInt,
  requireCategories,
  requireIntArray,
  requireIntRange,
  requirePositiveInt,
  requireText,
} from '../validators.js';

const RUTA_SORT_COLUMNS = {
  nombre_ruta: 'nombre_ruta',
  tipo_ruta: 'tipo_ruta',
  nivel_dificultad: 'nivel_dificultad',
  duracion_estimada: 'duracion_estimada',
  nombre_estado: 'nombre_estado',
  nombre_municipio_origen: 'nombre_municipio_origen',
  rating_promedio: 'rating_promedio',
  total_hitos: 'total_hitos',
  incidencias_activas: 'incidencias_activas',
};

export async function obtenerCatalogosModulo() {
  const [estadosRes, municipiosRes, hitosRes, guiasRes, comerciosRes] = await Promise.all([
    pool.query('SELECT id_estado, nombre_estado FROM estado ORDER BY nombre_estado ASC'),
    pool.query(
      `SELECT m.id_municipio, m.id_estado, e.nombre_estado, m.nombre_municipio
       FROM municipio m
       JOIN estado e ON e.id_estado = m.id_estado
       ORDER BY e.nombre_estado ASC, m.nombre_municipio ASC`
    ),
    pool.query(
      `SELECT ht.id_hito, ht.nombre_hito, ht.estado_operativo, ht.latitud::FLOAT8, ht.longitud::FLOAT8, ht.altitud::FLOAT8,
              p.id_parroquia, p.nombre_parroquia, m.id_municipio, m.nombre_municipio, e.id_estado, e.nombre_estado
       FROM hito_turistico ht
       JOIN parroquia p ON p.id_parroquia = ht.id_parroquia
       JOIN municipio m ON m.id_municipio = p.id_municipio
       JOIN estado e    ON e.id_estado = m.id_estado
       ORDER BY e.nombre_estado ASC, m.nombre_municipio ASC, ht.nombre_hito ASC`
    ),
    pool.query(
      `SELECT g.id_usuario, g.nro_rtn, g.cod_licencia, g.acreditacion_oficial,
              g.anos_trayectoria, g.idiomas_dominados, g.tarifa_hora::FLOAT8,
              g.id_municipio_zona, m.nombre_municipio, e.nombre_estado
       FROM guia g
       JOIN municipio m ON m.id_municipio = g.id_municipio_zona
       JOIN estado e    ON e.id_estado = m.id_estado
       ORDER BY g.acreditacion_oficial ASC`
    ),
    pool.query(
      `SELECT id_usuario, rif, razon_social, categoria_comercial
       FROM comercio
       ORDER BY razon_social ASC`
    ),
  ]);

  const viasCheck = await pool.query("SELECT to_regclass('public.via') AS rel");
  const viasRes = viasCheck.rows[0]?.rel
    ? await pool.query('SELECT nombre_via, tipo_infraestructura FROM via ORDER BY nombre_via ASC')
    : { rows: [] };

  return {
    estados: estadosRes.rows,
    municipios: municipiosRes.rows,
    hitos: hitosRes.rows,
    guias: guiasRes.rows,
    comercios: comerciosRes.rows,
    vias: viasRes.rows,
    categoriasRuta: CATEGORIAS_RUTA,
    modalidadesRuta: MODALIDADES_RUTA,
  };
}

export async function listarRutas(query) {
  const { page, limit, offset, sortBy, sortColumn, sortDir } = parsePagination(
    query,
    RUTA_SORT_COLUMNS,
    'nombre_ruta'
  );

  const idEstado = optionalPositiveInt(query.id_estado, 'Estado');
  const idMunicipio = optionalPositiveInt(query.id_municipio, 'Municipio');
  const tipoRuta = String(query.tipo_ruta || '').trim();
  const categoria = String(query.categoria || '').trim().toLowerCase();
  const soloAccesible = String(query.solo_accesible || '') === 'true';
  const duracionMax = optionalPositiveInt(query.duracion_max, 'Duración máxima');
  const q = String(query.q || '').trim();

  const params = [];
  const conditions = [];

  if (idEstado) {
    params.push(idEstado);
    conditions.push(`id_estado = $${params.length}`);
  }
  if (idMunicipio) {
    params.push(idMunicipio);
    conditions.push(`id_municipio_origen = $${params.length}`);
  }
  if (tipoRuta && TIPOS_RUTA.includes(tipoRuta)) {
    params.push(tipoRuta);
    conditions.push(`tipo_ruta = $${params.length}`);
  }
  if (categoria && CATEGORIAS_RUTA.includes(categoria)) {
    params.push(categoria);
    conditions.push(
      `EXISTS (SELECT 1 FROM ruta_categoria rc WHERE rc.id_ruta = vw_rutas_detalle.id_ruta AND rc.categoria = $${params.length})`
    );
  }
  if (soloAccesible) {
    conditions.push('es_accesible = TRUE');
  }
  if (duracionMax) {
    params.push(duracionMax);
    conditions.push(`duracion_estimada <= $${params.length}`);
  }
  if (q) {
    params.push(`%${q}%`);
    const idx = params.length;
    conditions.push(
      `(nombre_ruta ILIKE $${idx} OR nombre_estado ILIKE $${idx} OR nombre_municipio_origen ILIKE $${idx} OR COALESCE(categorias, '') ILIKE $${idx} OR COALESCE(secuencia_hitos, '') ILIKE $${idx})`
    );
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const countRes = await pool.query(`SELECT COUNT(*)::INT AS total FROM vw_rutas_detalle ${where}`, params);
  const total = countRes.rows[0]?.total || 0;

  const dataRes = await pool.query(
    `SELECT *
     FROM vw_rutas_detalle
     ${where}
     ORDER BY ${sortColumn} ${sortDir}, id_ruta ASC
     LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, limit, offset]
  );

  return buildPaginatedResponse({ rows: dataRes.rows, total, page, limit, sortBy, sortDir });
}

export async function obtenerRutaDetalle(idRuta) {
  const hasRutaViaRes = await pool.query("SELECT to_regclass('public.ruta_via') AS rel");
  const hasRutaVia = Boolean(hasRutaViaRes.rows[0]?.rel);
  const incQuery = hasRutaVia
    ? `SELECT DISTINCT vi.*
       FROM vw_incidencias_detalle vi
       WHERE vi.id_hito IN (SELECT drh.id_hito FROM detalle_ruta_hito drh WHERE drh.id_ruta = $1)
          OR vi.nombre_via_afectada IN (SELECT rv.nombre_via FROM ruta_via rv WHERE rv.id_ruta = $1)
       ORDER BY vi.f_deteccion DESC`
    : `SELECT DISTINCT vi.*
       FROM vw_incidencias_detalle vi
       JOIN detalle_ruta_hito drh ON drh.id_hito = vi.id_hito
       WHERE drh.id_ruta = $1
       ORDER BY vi.f_deteccion DESC`;

  const [rutaRes, hitosRes, guiasRes, catsRes, evalRes, incRes] = await Promise.all([
    pool.query('SELECT * FROM vw_rutas_detalle WHERE id_ruta = $1', [idRuta]),
    pool.query(
      `SELECT * FROM vw_detalle_ruta_hitos
       WHERE id_ruta = $1
       ORDER BY orden_recorrido ASC`,
      [idRuta]
    ),
    pool.query(
      `SELECT g.id_usuario, g.nro_rtn, g.cod_licencia, g.acreditacion_oficial,
              g.anos_trayectoria, g.idiomas_dominados, g.tarifa_hora::FLOAT8,
              m.nombre_municipio, e.nombre_estado
       FROM ruta_guia rg
       JOIN guia g      ON g.id_usuario = rg.id_guia
       JOIN municipio m ON m.id_municipio = g.id_municipio_zona
       JOIN estado e    ON e.id_estado = m.id_estado
       WHERE rg.id_ruta = $1
       ORDER BY g.acreditacion_oficial ASC`,
      [idRuta]
    ),
    pool.query('SELECT categoria FROM ruta_categoria WHERE id_ruta = $1 ORDER BY categoria ASC', [idRuta]),
    pool.query(
      `SELECT * FROM vw_evaluaciones_detalle
       WHERE id_ruta = $1
       ORDER BY fecha_emision DESC`,
      [idRuta]
    ),
    pool.query(incQuery, [idRuta]),
  ]);

  if (rutaRes.rows.length === 0) return null;

  return {
    ...rutaRes.rows[0],
    categorias_lista: catsRes.rows.map((c) => c.categoria),
    hitos: hitosRes.rows,
    guias: guiasRes.rows,
    evaluaciones: evalRes.rows,
    incidencias: incRes.rows,
  };
}

export async function recomendarRutas(query) {
  const tiempoMax = optionalPositiveInt(query.tiempo_max, 'Tiempo máximo');
  const soloAccesible = String(query.solo_accesible || '') === 'true';
  const categoriaRaw = String(query.categoria || '').trim().toLowerCase();
  const categoria = CATEGORIAS_RUTA.includes(categoriaRaw) ? categoriaRaw : null;
  const idEstado = optionalPositiveInt(query.id_estado, 'Estado');
  const idMunicipio = optionalPositiveInt(query.id_municipio, 'Municipio');

  const { rows } = await pool.query(
    `SELECT * FROM fn_recomendar_rutas($1::INT, $2::BOOLEAN, $3::VARCHAR, $4::INT, $5::INT)`,
    [tiempoMax, soloAccesible, categoria, idEstado, idMunicipio]
  );
  return rows;
}

export async function crearRuta(payload, user) {
  const idMunicipioOrigen = requirePositiveInt(payload.id_municipio_origen, 'Municipio de origen');
  const nombreRuta = requireText(payload.nombre_ruta, 'Nombre de la ruta', 120);
  const rawTipo = payload.tipo_ruta !== undefined && payload.tipo_ruta !== null ? String(payload.tipo_ruta).trim() : '';
  if (user.tipo_usuario === 'Visitante' && rawTipo === 'Fija') {
    throw createValidationError('Solo un Guía o una Institución pueden crear rutas fijas.', 403);
  }
  const tipoRuta = user.tipo_usuario === 'Visitante' ? 'Dinámica' : requireText(rawTipo || 'Fija', 'Tipo de ruta', 20);
  if (!TIPOS_RUTA.includes(tipoRuta)) {
    throw createValidationError('El tipo de ruta debe ser Fija o Dinámica.');
  }
  const nivelDificultad = requireIntRange(payload.nivel_dificultad, 1, 5, 'Nivel de dificultad');
  const duracionEstimada = requirePositiveInt(payload.duracion_estimada, 'Duración estimada (min)');
  const mejorHorario = requireText(payload.mejor_horario_inicio || '08:30', 'Mejor horario de inicio', 20);
  const modalidad = MODALIDADES_RUTA.includes(payload.modalidad_preferida) ? payload.modalidad_preferida : 'A pie';
  const esAccesible = Boolean(payload.es_accesible);
  const categorias = requireCategories(payload.categorias);
  const hitosIds = requireIntArray(payload.hitos_ids, 'Hitos de la ruta');
  const guiasIds = optionalIntArray(payload.guias_ids, 'Guías adscritos');

  const idRuta = await withTransaction(async (client) => {
    const res = await client.query(
      `CALL sp_crear_ruta_completa($1::INT, $2::INT, $3::VARCHAR, $4::VARCHAR, $5::INT, $6::INT, $7::TIME, $8::VARCHAR, $9::BOOLEAN, $10::VARCHAR[], $11::INT[], $12::INT[], NULL)`,
      [
        idMunicipioOrigen,
        user.id_usuario,
        nombreRuta,
        tipoRuta,
        nivelDificultad,
        duracionEstimada,
        mejorHorario,
        modalidad,
        esAccesible,
        categorias,
        hitosIds,
        guiasIds.length > 0 ? guiasIds : null,
      ]
    );
    return res.rows[0]?.p_id_ruta;
  });

  return obtenerRutaDetalle(idRuta);
}

export async function actualizarRuta(idRuta, payload, user) {
  const existing = await pool.query('SELECT * FROM ruta WHERE id_ruta = $1', [idRuta]);
  if (existing.rows.length === 0) return null;
  const current = existing.rows[0];

  if (user.tipo_usuario === 'Visitante' && (current.tipo_ruta !== 'Dinámica' || current.id_usuario_creador !== user.id_usuario)) {
    throw createValidationError('Solo puedes modificar tus propias rutas dinámicas.', 403);
  }

  const nombreRuta = payload.nombre_ruta !== undefined ? requireText(payload.nombre_ruta, 'Nombre de la ruta', 120) : current.nombre_ruta;
  const nivelDificultad = payload.nivel_dificultad !== undefined ? requireIntRange(payload.nivel_dificultad, 1, 5, 'Nivel de dificultad') : current.nivel_dificultad;
  const duracionEstimada = payload.duracion_estimada !== undefined ? requirePositiveInt(payload.duracion_estimada, 'Duración estimada (min)') : current.duracion_estimada;
  const mejorHorario = payload.mejor_horario_inicio !== undefined ? requireText(payload.mejor_horario_inicio, 'Mejor horario de inicio', 20) : current.mejor_horario_inicio;
  const modalidad = payload.modalidad_preferida !== undefined && MODALIDADES_RUTA.includes(payload.modalidad_preferida)
    ? payload.modalidad_preferida
    : current.modalidad_preferida;
  const esAccesible = payload.es_accesible !== undefined ? Boolean(payload.es_accesible) : current.es_accesible;
  const categorias = payload.categorias !== undefined ? requireCategories(payload.categorias) : null;
  const hitosIds = payload.hitos_ids !== undefined ? requireIntArray(payload.hitos_ids, 'Hitos de la ruta') : null;
  const guiasIds = payload.guias_ids !== undefined ? optionalIntArray(payload.guias_ids, 'Guías adscritos') : null;

  await withTransaction(async (client) => {
    await client.query(
      `UPDATE ruta
       SET nombre_ruta = $1, nivel_dificultad = $2, duracion_estimada = $3,
           mejor_horario_inicio = $4::TIME, modalidad_preferida = $5, es_accesible = $6
       WHERE id_ruta = $7`,
      [nombreRuta, nivelDificultad, duracionEstimada, mejorHorario, modalidad, esAccesible, idRuta]
    );

    if (categorias) {
      await client.query('DELETE FROM ruta_categoria WHERE id_ruta = $1', [idRuta]);
      for (const cat of categorias) {
        await client.query('INSERT INTO ruta_categoria (id_ruta, categoria) VALUES ($1, $2)', [idRuta, cat]);
      }
    }

    if (hitosIds) {
      await client.query('CALL sp_actualizar_secuencia_ruta($1::INT, $2::INT[])', [idRuta, hitosIds]);
    }

    if (guiasIds !== null) {
      await client.query('DELETE FROM ruta_guia WHERE id_ruta = $1', [idRuta]);
      for (const gId of guiasIds) {
        await client.query('INSERT INTO ruta_guia (id_ruta, id_guia) VALUES ($1, $2)', [idRuta, gId]);
      }
    }
  });

  return obtenerRutaDetalle(idRuta);
}

export async function eliminarRuta(idRuta, user) {
  const existing = await pool.query('SELECT * FROM ruta WHERE id_ruta = $1', [idRuta]);
  if (existing.rows.length === 0) return null;
  const current = existing.rows[0];

  if (user.tipo_usuario === 'Visitante' && (current.tipo_ruta !== 'Dinámica' || current.id_usuario_creador !== user.id_usuario)) {
    throw createValidationError('Solo puedes eliminar tus propias rutas dinámicas.', 403);
  }

  await withTransaction(async (client) => {
    const crossCheck = await client.query(
      "SELECT to_regclass('public.ruta_via') AS rv, to_regclass('public.ruta_parada') AS rp"
    );
    if (crossCheck.rows[0]?.rv) {
      await client.query('DELETE FROM ruta_via WHERE id_ruta = $1', [idRuta]);
    }
    if (crossCheck.rows[0]?.rp) {
      await client.query('DELETE FROM ruta_parada WHERE id_ruta = $1', [idRuta]);
    }
    await client.query('DELETE FROM ruta_guia WHERE id_ruta = $1', [idRuta]);
    await client.query('DELETE FROM detalle_ruta_hito WHERE id_ruta = $1', [idRuta]);
    await client.query('DELETE FROM ruta_categoria WHERE id_ruta = $1', [idRuta]);
    await client.query('DELETE FROM ruta WHERE id_ruta = $1', [idRuta]);
  });

  return { id_ruta: idRuta, eliminada: true };
}
