import { pool, withTransaction } from '../../../config/db.js';
import { buildPaginatedResponse, parsePagination } from '../../../utils/queryHelpers.js';
import {
  ESTADOS_PROMO,
  createValidationError,
  optionalPositiveInt,
  optionalText,
  requireIntArray,
  requirePositiveInt,
  requirePositiveNumber,
  requireText,
} from '../validators.js';

const PROMO_SORT_COLUMNS = {
  titulo: 'titulo',
  nombre_ruta: 'nombre_ruta',
  precio_total: 'precio_total',
  porcentaje_descuento: 'porcentaje_descuento',
  f_activacion: 'f_activacion',
  f_vencimiento: 'f_vencimiento',
  cupos_disponibles: 'cupos_disponibles',
  rating_promedio: 'rating_promedio',
  estado_vigencia: 'estado_vigencia',
};

export async function listarPromociones(query) {
  const { page, limit, offset, sortBy, sortColumn, sortDir } = parsePagination(
    query,
    PROMO_SORT_COLUMNS,
    'f_activacion'
  );

  const idEstado = optionalPositiveInt(query.id_estado, 'Estado');
  const idMunicipio = optionalPositiveInt(query.id_municipio, 'Municipio');
  const idRuta = optionalPositiveInt(query.id_ruta, 'Ruta');
  const vigencia = String(query.estado_vigencia || '').trim().toLowerCase();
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
  if (idRuta) {
    params.push(idRuta);
    conditions.push(`id_ruta = $${params.length}`);
  }
  if (vigencia && ESTADOS_PROMO.includes(vigencia)) {
    params.push(vigencia);
    conditions.push(`estado_vigencia = $${params.length}`);
  }
  if (q) {
    params.push(`%${q}%`);
    const idx = params.length;
    conditions.push(
      `(titulo ILIKE $${idx} OR COALESCE(codigo_promocional, '') ILIKE $${idx} OR nombre_ruta ILIKE $${idx} OR COALESCE(responsable_principal, '') ILIKE $${idx} OR COALESCE(hitos_incluidos, '') ILIKE $${idx})`
    );
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const countRes = await pool.query(`SELECT COUNT(*)::INT AS total FROM vw_experiencias_detalle ${where}`, params);
  const total = countRes.rows[0]?.total || 0;

  const dataRes = await pool.query(
    `SELECT *
     FROM vw_experiencias_detalle
     ${where}
     ORDER BY ${sortColumn} ${sortDir}, id_experiencia DESC
     LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, limit, offset]
  );

  return buildPaginatedResponse({ rows: dataRes.rows, total, page, limit, sortBy, sortDir });
}

export async function obtenerPromocionDetalle(idExperiencia) {
  const [promoRes, hitosRes] = await Promise.all([
    pool.query('SELECT * FROM vw_experiencias_detalle WHERE id_experiencia = $1', [idExperiencia]),
    pool.query(
      `SELECT ht.id_hito, ht.nombre_hito, ht.estado_operativo, p.nombre_parroquia
       FROM experiencia_hito eh
       JOIN hito_turistico ht ON ht.id_hito = eh.id_hito
       JOIN parroquia p ON p.id_parroquia = ht.id_parroquia
       WHERE eh.id_experiencia = $1
       ORDER BY ht.nombre_hito ASC`,
      [idExperiencia]
    ),
  ]);

  if (promoRes.rows.length === 0) return null;
  const promo = promoRes.rows[0];

  const evalRes = await pool.query(
    `SELECT * FROM vw_evaluaciones_detalle
     WHERE id_ruta = $1
        OR id_hito IN (SELECT id_hito FROM experiencia_hito WHERE id_experiencia = $2)
     ORDER BY fecha_emision DESC`,
    [promo.id_ruta, idExperiencia]
  );

  return {
    ...promo,
    hitos: hitosRes.rows,
    evaluaciones: evalRes.rows,
  };
}

export async function crearPromocion(payload, user) {
  const titulo = requireText(payload.titulo, 'Título de la experiencia', 140);
  const fActivacion = requireText(payload.f_activacion, 'Fecha de activación', 20);
  const fVencimiento = requireText(payload.f_vencimiento, 'Fecha de vencimiento', 20);
  const descripcion = requireText(payload.descripcion, 'Descripción', 1500);
  const precioTotal = requirePositiveNumber(payload.precio_total, 'Precio total');
  const cupoMin = requirePositiveInt(payload.cupo_min ?? 1, 'Cupo mínimo');
  const cupoMax = requirePositiveInt(payload.cupo_max, 'Cupo máximo');
  const descuento = Number(payload.porcentaje_descuento ?? 0);
  if (!Number.isFinite(descuento) || descuento < 0 || descuento > 100) {
    throw createValidationError('El porcentaje de descuento debe ubicarse entre 0 y 100.');
  }
  const codigoPromocional = optionalText(payload.codigo_promocional, 40);
  const idRuta = requirePositiveInt(payload.id_ruta, 'Ruta asociada');
  const hitosIds = requireIntArray(payload.hitos_ids, 'Hitos incluidos');

  let idComercio = optionalPositiveInt(payload.id_comercio, 'Comercio aliado');
  let idGuia = optionalPositiveInt(payload.id_guia, 'Guía certificado');

  if (user.tipo_usuario === 'Comercio' && !idComercio) {
    idComercio = user.id_usuario;
  }
  if (user.tipo_usuario === 'Guia' && !idGuia) {
    idGuia = user.id_usuario;
  }
  if (!idComercio && !idGuia) {
    throw createValidationError('La experiencia debe contar con al menos un comercio aliado o un guía certificado.');
  }

  const idExp = await withTransaction(async (client) => {
    const res = await client.query(
      `CALL sp_crear_experiencia_promocional($1::VARCHAR, $2::DATE, $3::DATE, $4::TEXT, $5::NUMERIC, $6::INT, $7::INT, $8::NUMERIC, $9::VARCHAR, $10::INT, $11::INT, $12::INT, $13::INT[], NULL)`,
      [
        titulo,
        fActivacion,
        fVencimiento,
        descripcion,
        precioTotal,
        cupoMin,
        cupoMax,
        descuento,
        codigoPromocional,
        idRuta,
        idComercio,
        idGuia,
        hitosIds,
      ]
    );
    return res.rows[0]?.p_id_experiencia;
  });

  return obtenerPromocionDetalle(idExp);
}

export async function actualizarPromocion(idExperiencia, payload, user) {
  const existing = await pool.query('SELECT * FROM experiencia_promocional WHERE id_experiencia = $1', [idExperiencia]);
  if (existing.rows.length === 0) return null;
  const current = existing.rows[0];

  if (
    user.tipo_usuario !== 'Institucion' &&
    current.id_comercio !== user.id_usuario &&
    current.id_guia !== user.id_usuario
  ) {
    throw createValidationError('Solo el comercio o guía responsable puede modificar esta experiencia.', 403);
  }

  const descripcion = payload.descripcion !== undefined ? requireText(payload.descripcion, 'Descripción', 1500) : current.descripcion;
  const precioTotal = payload.precio_total !== undefined ? requirePositiveNumber(payload.precio_total, 'Precio total') : current.precio_total;
  const cupoMax = payload.cupo_max !== undefined ? requirePositiveInt(payload.cupo_max, 'Cupo máximo') : current.cupo_max;
  const fVencimiento = payload.f_vencimiento !== undefined ? requireText(payload.f_vencimiento, 'Fecha de vencimiento', 20) : current.f_vencimiento;
  const estado = payload.estado && ESTADOS_PROMO.includes(payload.estado) ? payload.estado : current.estado;

  await pool.query(
    `UPDATE experiencia_promocional
     SET descripcion = $1, precio_total = $2, cupo_max = $3, f_vencimiento = $4::DATE, estado = $5
     WHERE id_experiencia = $6`,
    [descripcion, precioTotal, cupoMax, fVencimiento, estado, idExperiencia]
  );

  return obtenerPromocionDetalle(idExperiencia);
}

export async function canjearPromocion(idExperiencia, payload) {
  const cantidad = requirePositiveInt(payload.cant_personas ?? 1, 'Cantidad de personas');
  const codigo = optionalText(payload.codigo_promocional, 40);

  await withTransaction(async (client) => {
    await client.query('CALL sp_canjear_promocion($1::INT, $2::INT, $3::VARCHAR)', [
      idExperiencia,
      cantidad,
      codigo,
    ]);
  });

  return obtenerPromocionDetalle(idExperiencia);
}

export async function cancelarPromocion(idExperiencia, user) {
  const existing = await pool.query('SELECT * FROM experiencia_promocional WHERE id_experiencia = $1', [idExperiencia]);
  if (existing.rows.length === 0) return null;
  const current = existing.rows[0];

  if (
    user.tipo_usuario !== 'Institucion' &&
    current.id_comercio !== user.id_usuario &&
    current.id_guia !== user.id_usuario
  ) {
    throw createValidationError('Solo el responsable o una institución puede cancelar esta promoción.', 403);
  }

  await pool.query(
    `UPDATE experiencia_promocional SET estado = 'cancelada' WHERE id_experiencia = $1`,
    [idExperiencia]
  );

  return obtenerPromocionDetalle(idExperiencia);
}

export async function vencerPromocionesExpiradas() {
  const res = await pool.query('CALL sp_vencer_promociones_con_cursor(0)');
  return { total_vencidas: Number(res.rows[0]?.p_total_vencidas || 0) };
}

export async function obtenerPasaporteVisitante(idVisitante) {
  const { rows } = await pool.query('SELECT * FROM fn_pasaporte_patrimonial($1::INT)', [idVisitante]);
  return rows[0] || null;
}
