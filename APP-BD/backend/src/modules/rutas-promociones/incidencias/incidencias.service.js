import { pool, withTransaction } from '../../../config/db.js';
import { buildPaginatedResponse, parsePagination } from '../../../utils/queryHelpers.js';
import {
  ESTADOS_INCIDENCIA,
  SEVERIDADES,
  createValidationError,
  optionalPositiveInt,
  optionalText,
  requirePositiveInt,
  requireText,
} from '../validators.js';

const INC_SORT_COLUMNS = {
  nro_reporte: 'nro_reporte',
  f_deteccion: 'f_deteccion',
  f_resolucion: 'f_resolucion',
  estado_operativo: 'estado_operativo',
  nivel_severidad: 'nivel_severidad',
  elemento_afectado: 'elemento_afectado',
};

export async function listarIncidencias(query) {
  const { page, limit, offset, sortBy, sortColumn, sortDir } = parsePagination(
    query,
    INC_SORT_COLUMNS,
    'f_deteccion'
  );

  const idEstado = optionalPositiveInt(query.id_estado, 'Estado');
  const idMunicipio = optionalPositiveInt(query.id_municipio, 'Municipio');
  const estadoOp = String(query.estado_operativo || '').trim().toLowerCase();
  const severidad = String(query.nivel_severidad || '').trim().toLowerCase();
  const q = String(query.q || '').trim();

  const params = [];
  const conditions = [];

  if (idEstado) {
    params.push(idEstado);
    conditions.push(`id_estado = $${params.length}`);
  }
  if (idMunicipio) {
    params.push(idMunicipio);
    conditions.push(`id_municipio = $${params.length}`);
  }
  if (estadoOp && ESTADOS_INCIDENCIA.includes(estadoOp)) {
    params.push(estadoOp);
    conditions.push(`estado_operativo = $${params.length}`);
  }
  if (severidad && SEVERIDADES.includes(severidad)) {
    params.push(severidad);
    conditions.push(`nivel_severidad = $${params.length}`);
  }
  if (q) {
    params.push(`%${q}%`);
    const idx = params.length;
    conditions.push(
      `(nro_reporte ILIKE $${idx} OR narrativa ILIKE $${idx} OR elemento_afectado ILIKE $${idx} OR COALESCE(nombre_emisor, '') ILIKE $${idx} OR COALESCE(rutas_impactadas, '') ILIKE $${idx})`
    );
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const countRes = await pool.query(`SELECT COUNT(*)::INT AS total FROM vw_incidencias_detalle ${where}`, params);
  const total = countRes.rows[0]?.total || 0;

  const dataRes = await pool.query(
    `SELECT *
     FROM vw_incidencias_detalle
     ${where}
     ORDER BY ${sortColumn} ${sortDir}, nro_reporte DESC
     LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, limit, offset]
  );

  return buildPaginatedResponse({ rows: dataRes.rows, total, page, limit, sortBy, sortDir });
}

export async function obtenerIncidenciaDetalle(nroReporte) {
  const { rows } = await pool.query('SELECT * FROM vw_incidencias_detalle WHERE nro_reporte = $1', [nroReporte]);
  return rows[0] || null;
}

export async function reportarIncidencia(payload, user) {
  const tipoElemento = String(payload.tipo_elemento || 'hito').toLowerCase();
  const idHito = tipoElemento === 'hito' ? requirePositiveInt(payload.id_hito, 'Hito turístico afectado') : null;
  const nombreVia = tipoElemento === 'via' ? requireText(payload.nombre_via_afectada, 'Nombre de vía afectada', 120) : null;
  const tramoVia = tipoElemento === 'via' ? optionalText(payload.tramo_via, 150) : null;

  const fResolucion = requireText(payload.f_resolucion, 'Fecha estimada de resolución', 40);
  const narrativa = requireText(payload.narrativa, 'Descripción de la incidencia', 1500);
  const severidad = String(payload.nivel_severidad || '').trim().toLowerCase();
  if (!SEVERIDADES.includes(severidad)) {
    throw createValidationError('Nivel de severidad inválido (debe ser bajo, medio o crítico).');
  }

  const nroReporte = await withTransaction(async (client) => {
    const res = await client.query(
      `CALL sp_reportar_incidencia($1::INT, $2::INT, $3::VARCHAR, $4::VARCHAR, $5::TIMESTAMP, $6::TEXT, $7::VARCHAR, NULL)`,
      [user.id_usuario, idHito, nombreVia, tramoVia, fResolucion, narrativa, severidad]
    );
    return res.rows[0]?.p_nro_reporte;
  });

  return obtenerIncidenciaDetalle(nroReporte);
}

export async function validarIncidencia(nroReporte, payload, user) {
  const nuevoEstado = String(payload.estado_operativo || '').trim().toLowerCase();
  if (!['activo', 'resuelto'].includes(nuevoEstado)) {
    throw createValidationError('El estado oficial debe ser activo o resuelto.');
  }

  const nuevaSeveridadRaw = String(payload.nivel_severidad || '').trim().toLowerCase();
  const nuevaSeveridad = nuevaSeveridadRaw
    ? (SEVERIDADES.includes(nuevaSeveridadRaw) ? nuevaSeveridadRaw : (() => { throw createValidationError('Severidad inválida.'); })())
    : null;

  const nuevaFecha = optionalText(payload.f_resolucion, 40);
  const prorroga = optionalText(payload.prorroga_justificada, 500);

  await withTransaction(async (client) => {
    await client.query(
      `CALL sp_validar_incidencia($1::VARCHAR, $2::INT, $3::VARCHAR, $4::VARCHAR, $5::TIMESTAMP, $6::TEXT)`,
      [nroReporte, user.id_usuario, nuevoEstado, nuevaSeveridad, nuevaFecha, prorroga]
    );
  });

  return obtenerIncidenciaDetalle(nroReporte);
}

export async function activarProtocoloSos(payload, user) {
  const idRuta = requirePositiveInt(payload.id_ruta, 'Ruta activa');
  const { rows } = await pool.query('SELECT * FROM fn_despacho_sos_ruta($1::INT, $2::INT)', [
    user.id_usuario,
    idRuta,
  ]);
  if (rows.length === 0) {
    throw createValidationError('No se pudo generar el despacho SOS para esta ruta y visitante.', 404);
  }
  return {
    ...rows[0],
    mensaje_emergencia: optionalText(payload.mensaje, 400) || 'Alerta SOS activada desde ruta en curso',
    fecha_alerta: new Date().toISOString(),
  };
}
