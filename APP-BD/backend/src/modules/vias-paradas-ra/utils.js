/**
 * Resuelve `id_hito` a partir de `id_hito` explícito o de los atributos
 * territoriales (`nombre_hito`, `nombre_parroquia`, `nombre_municipio`, `nombre_estado`)
 * respecto al esquema normalizado de `01_territorio_usuarios_hitos.sql`.
 */
export async function resolveHitoId(db, payload = {}) {
  if (payload.id_hito !== undefined && payload.id_hito !== null && String(payload.id_hito).trim() !== '') {
    const id = Number(payload.id_hito);
    if (!Number.isInteger(id) || id < 1) {
      const err = new Error('El identificador "id_hito" debe ser un entero positivo.');
      err.statusCode = 400;
      throw err;
    }
    return id;
  }

  const nombreHito = String(payload.nombre_hito || '').trim();
  if (!nombreHito) {
    const err = new Error('Debe indicar "id_hito" o "nombre_hito" para asociar el hito turístico.');
    err.statusCode = 400;
    throw err;
  }

  const params = [nombreHito];
  const conditions = ['LOWER(TRIM(h.nombre_hito)) = LOWER($1)'];

  if (payload.nombre_parroquia && String(payload.nombre_parroquia).trim()) {
    params.push(String(payload.nombre_parroquia).trim());
    conditions.push(`LOWER(TRIM(p.nombre_parroquia)) = LOWER($${params.length})`);
  }
  if (payload.nombre_municipio && String(payload.nombre_municipio).trim()) {
    params.push(String(payload.nombre_municipio).trim());
    conditions.push(`LOWER(TRIM(m.nombre_municipio)) = LOWER($${params.length})`);
  }
  if (payload.nombre_estado && String(payload.nombre_estado).trim()) {
    params.push(String(payload.nombre_estado).trim());
    conditions.push(`LOWER(TRIM(e.nombre_estado)) = LOWER($${params.length})`);
  }

  const { rows } = await db.query(
    `SELECT h.id_hito
     FROM hito_turistico h
     JOIN parroquia p ON p.id_parroquia = h.id_parroquia
     JOIN municipio m ON m.id_municipio = p.id_municipio
     JOIN estado e    ON e.id_estado = m.id_estado
     WHERE ${conditions.join(' AND ')}
     ORDER BY h.id_hito ASC
     LIMIT 1`,
    params
  );

  if (!rows.length) {
    const err = new Error(`No se encontró el hito turístico "${nombreHito}" en la ubicación indicada.`);
    err.statusCode = 404;
    throw err;
  }

  return rows[0].id_hito;
}
