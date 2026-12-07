/**
 * Traduce errores nativos y excepciones de triggers/procedimientos de PostgreSQL
 * a códigos HTTP y mensajes legibles para el frontend.
 */
const FK_TABLE_LABELS = {
  parroquia: 'parroquias registradas en este municipio',
  municipio: 'municipios vinculados',
  hito_turistico: 'hitos turísticos asociados a esta ubicación',
  credencial_digital: 'credenciales digitales emitidas o históricas',
  guia: 'guías turísticos con esta zona operativa asignada',
  visitante: 'registros de visitantes vinculados',
  comercio: 'comercios vinculados',
  institucion: 'instituciones vinculadas',
  hito_categoria: 'categorías asignadas al hito',
};

function formatForeignKeyError(detail) {
  const text = String(detail || '');
  if (/is not present in table/i.test(text)) {
    return 'No se puede completar porque el registro padre seleccionado no existe en la base de datos.';
  }
  const match = text.match(/table "([^"]+)"/i);
  const tableKey = match?.[1]?.toLowerCase();
  if (tableKey && FK_TABLE_LABELS[tableKey]) {
    return `No se puede completar la operación porque existen ${FK_TABLE_LABELS[tableKey]}.`;
  }
  return 'No se puede completar por integridad referencial (existen registros vinculados o falta el registro padre).';
}

export function handlePgError(res, error, fallbackMessage = 'Error procesando la solicitud en PostgreSQL.') {
  if (error?.statusCode) {
    return res.status(error.statusCode).json({
      ok: false,
      error: error.message || fallbackMessage,
      pgCode: error.pgCode || error.code || null,
    });
  }

  const code = error?.code;
  const detail = error?.detail || '';
  const message = error?.message || fallbackMessage;

  if (code === 'P0001') {
    return res.status(400).json({ ok: false, error: message, pgCode: code });
  }
  if (code === '23505') {
    return res.status(409).json({
      ok: false,
      error: `Registro duplicado: ya existe un valor único con esos datos. ${detail}`.trim(),
      pgCode: code,
    });
  }
  if (code === '23503') {
    return res.status(409).json({
      ok: false,
      error: formatForeignKeyError(detail),
      pgCode: code,
    });
  }
  if (code === '23514') {
    return res.status(400).json({
      ok: false,
      error: `El valor no cumple con la restricción CHECK (${error?.constraint || 'dominio'}).`,
      pgCode: code,
    });
  }
  if (code === '23502') {
    return res.status(400).json({
      ok: false,
      error: `El campo obligatorio "${error?.column || 'requerido'}" no puede ser nulo.`,
      pgCode: code,
    });
  }
  if (code === '22001') {
    return res.status(400).json({
      ok: false,
      error: 'Uno de los textos ingresados supera la longitud máxima permitida.',
      pgCode: code,
    });
  }
  if (code === '22003') {
    return res.status(400).json({
      ok: false,
      error: 'El valor numérico ingresado está fuera del rango permitido.',
      pgCode: code,
    });
  }
  if (code === '22008') {
    return res.status(400).json({
      ok: false,
      error: 'La fecha u hora ingresada está fuera de rango o no es válida.',
      pgCode: code,
    });
  }
  if (code === '22P02' || code === '22007') {
    return res.status(400).json({
      ok: false,
      error: 'Formato inválido en número, coordenada o fecha/hora.',
      pgCode: code,
    });
  }

  console.error('[PostgreSQL Error]', error);
  return res.status(500).json({ ok: false, error: message, pgCode: code || 'INTERNAL' });
}
