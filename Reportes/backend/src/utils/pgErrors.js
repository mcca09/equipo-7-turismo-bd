/**
 * Traduce errores de PostgreSQL a códigos HTTP y mensajes legibles para el módulo de reportes.
 */
export function handlePgError(res, error, fallbackMessage = 'Error consultando la base de datos.') {
  if (error?.statusCode) {
    return res.status(error.statusCode).json({
      ok: false,
      error: error.message || fallbackMessage,
      pgCode: error.pgCode || error.code || null,
    });
  }

  const code = error?.code;
  const message = error?.message || fallbackMessage;

  if (code === '42501') {
    return res.status(403).json({
      ok: false,
      error: 'Permisos insuficientes en PostgreSQL para consultar el reporte solicitado.',
      pgCode: code,
    });
  }
  if (code === '22P02' || code === '22007') {
    return res.status(400).json({
      ok: false,
      error: 'Formato inválido en uno de los parámetros de consulta.',
      pgCode: code,
    });
  }

  console.error('[PostgreSQL Reportes Error]', error);
  return res.status(500).json({ ok: false, error: message, pgCode: code || 'INTERNAL' });
}
