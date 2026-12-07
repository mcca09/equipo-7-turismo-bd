import { pool, withTransaction } from '../../../config/db.js';
import { buildPaginatedResponse, parsePagination } from '../../../utils/queryHelpers.js';

const SORT_COLUMNS = {
  id_estado: 'id_estado',
  nombre_estado: 'nombre_estado',
  id_municipio: 'id_municipio',
  nombre_municipio: 'nombre_municipio',
  id_parroquia: 'id_parroquia',
  nombre_parroquia: 'nombre_parroquia',
  total_hitos_parroquia: 'total_hitos_parroquia',
  total_guias_municipio: 'total_guias_municipio',
};

function parsePositiveInt(val) {
  if (val === undefined || val === null || val === '') return null;
  const str = String(val).trim();
  if (!/^\d+$/.test(str)) return null;
  const num = Number(str);
  return Number.isSafeInteger(num) && num >= 1 && num <= 2147483647 ? num : null;
}

export async function listarCobertura(query) {
  const { page, limit, offset, sortBy, sortColumn, sortDir } = parsePagination(
    query,
    SORT_COLUMNS,
    'nombre_estado'
  );

  const conditions = [];
  const params = [];

  const idEstado = parsePositiveInt(query.id_estado);
  const idMunicipio = parsePositiveInt(query.id_municipio);

  if (idEstado) {
    params.push(idEstado);
    conditions.push(`id_estado = $${params.length}`);
  } else if (query.estado) {
    params.push(query.estado);
    conditions.push(`nombre_estado = $${params.length}`);
  }

  if (idMunicipio) {
    params.push(idMunicipio);
    conditions.push(`id_municipio = $${params.length}`);
  } else if (query.municipio) {
    params.push(query.municipio);
    conditions.push(`nombre_municipio = $${params.length}`);
  }

  if (query.q) {
    params.push(`%${String(query.q).trim()}%`);
    const idx = params.length;
    conditions.push(
      `(nombre_estado ILIKE $${idx} OR nombre_municipio ILIKE $${idx} OR COALESCE(nombre_parroquia, '') ILIKE $${idx})`
    );
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const countSql = `SELECT COUNT(*)::INT AS total FROM vw_cobertura_territorial ${whereClause}`;
  const countRes = await pool.query(countSql, params);
  const total = countRes.rows[0]?.total || 0;

  const dataParams = [...params, limit, offset];
  const dataSql = `
    SELECT *
    FROM vw_cobertura_territorial
    ${whereClause}
    ORDER BY ${sortColumn} ${sortDir}, nombre_estado ASC, nombre_municipio ASC, nombre_parroquia ASC NULLS LAST
    LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}
  `;
  const dataRes = await pool.query(dataSql, dataParams);

  return buildPaginatedResponse({ rows: dataRes.rows, total, page, limit, sortBy, sortDir });
}

export async function listarEstados() {
  const { rows } = await pool.query(`
    SELECT e.id_estado, e.nombre_estado, COUNT(m.id_municipio)::INT AS total_municipios
    FROM estado e
    LEFT JOIN municipio m ON m.id_estado = e.id_estado
    GROUP BY e.id_estado, e.nombre_estado
    ORDER BY e.nombre_estado ASC
  `);
  return rows;
}

export async function listarMunicipios({ id_estado, estado } = {}) {
  const params = [];
  const conditions = [];

  const idEstNum = parsePositiveInt(id_estado);
  if (idEstNum) {
    params.push(idEstNum);
    conditions.push(`m.id_estado = $${params.length}`);
  } else if (estado) {
    params.push(String(estado).trim());
    conditions.push(`e.nombre_estado = $${params.length}`);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const { rows } = await pool.query(
    `SELECT m.id_municipio,
            m.id_estado,
            e.nombre_estado,
            m.nombre_municipio,
            COUNT(p.id_parroquia)::INT AS total_parroquias
     FROM municipio m
     JOIN estado e ON e.id_estado = m.id_estado
     LEFT JOIN parroquia p ON p.id_municipio = m.id_municipio
     ${where}
     GROUP BY m.id_municipio, m.id_estado, e.nombre_estado, m.nombre_municipio
     ORDER BY e.nombre_estado ASC, m.nombre_municipio ASC`,
    params
  );
  return rows;
}

export async function listarParroquias({ id_municipio, id_estado, estado, municipio } = {}) {
  const conditions = [];
  const params = [];

  const idMunNum = parsePositiveInt(id_municipio);
  const idEstNum = parsePositiveInt(id_estado);

  if (idMunNum) {
    params.push(idMunNum);
    conditions.push(`p.id_municipio = $${params.length}`);
  } else {
    if (idEstNum) {
      params.push(idEstNum);
      conditions.push(`m.id_estado = $${params.length}`);
    } else if (estado) {
      params.push(String(estado).trim());
      conditions.push(`e.nombre_estado = $${params.length}`);
    }
    if (municipio) {
      params.push(String(municipio).trim());
      conditions.push(`m.nombre_municipio = $${params.length}`);
    }
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const { rows } = await pool.query(
    `SELECT p.id_parroquia,
            p.id_municipio,
            m.id_estado,
            e.nombre_estado,
            m.nombre_municipio,
            p.nombre_parroquia
     FROM parroquia p
     JOIN municipio m ON m.id_municipio = p.id_municipio
     JOIN estado e ON e.id_estado = m.id_estado
     ${where}
     ORDER BY e.nombre_estado ASC, m.nombre_municipio ASC, p.nombre_parroquia ASC`,
    params
  );
  return rows;
}

/**
 * Crea un Estado junto a su Municipio inicial y su Parroquia inicial obligatoria
 * dentro de la misma transacción para cumplir trg_estado_min_municipio y trg_municipio_min_parroquia.
 */
export async function crearEstado({ nombre_estado, nombre_municipio_inicial, nombre_parroquia_inicial }) {
  const estadoClean = String(nombre_estado || '').trim();
  const munClean = String(nombre_municipio_inicial || '').trim();
  const parClean = String(nombre_parroquia_inicial || '').trim();

  if (!estadoClean || !munClean || !parClean) {
    const err = new Error(
      'Debes indicar el nombre del estado, un municipio inicial y una parroquia inicial (Regla 4.2.2 y mínimo 1 parroquia por municipio).'
    );
    err.code = 'P0001';
    throw err;
  }

  return withTransaction(async (client) => {
    const estRes = await client.query(
      'INSERT INTO estado (nombre_estado) VALUES ($1) RETURNING *',
      [estadoClean]
    );
    const idEstado = estRes.rows[0].id_estado;

    const munRes = await client.query(
      'INSERT INTO municipio (id_estado, nombre_municipio) VALUES ($1, $2) RETURNING *',
      [idEstado, munClean]
    );
    const idMunicipio = munRes.rows[0].id_municipio;

    const parRes = await client.query(
      'INSERT INTO parroquia (id_municipio, nombre_parroquia) VALUES ($1, $2) RETURNING *',
      [idMunicipio, parClean]
    );

    return { estado: estRes.rows[0], municipio: munRes.rows[0], parroquia: parRes.rows[0] };
  });
}

export async function crearMunicipio({ id_estado, nombre_municipio, nombre_parroquia_inicial }) {
  const idEstado = parsePositiveInt(id_estado);
  const nombreClean = String(nombre_municipio || '').trim();
  const parClean = String(nombre_parroquia_inicial || '').trim();
  if (!idEstado || !nombreClean || !parClean) {
    const err = new Error('Debes indicar un estado válido, el nombre del municipio y su parroquia inicial.');
    err.code = 'P0001';
    throw err;
  }

  return withTransaction(async (client) => {
    const munRes = await client.query(
      'INSERT INTO municipio (id_estado, nombre_municipio) VALUES ($1, $2) RETURNING *',
      [idEstado, nombreClean]
    );
    const municipio = munRes.rows[0];

    const parRes = await client.query(
      'INSERT INTO parroquia (id_municipio, nombre_parroquia) VALUES ($1, $2) RETURNING *',
      [municipio.id_municipio, parClean]
    );

    return { ...municipio, parroquia: parRes.rows[0] };
  });
}

export async function crearParroquia({ id_municipio, nombre_parroquia }) {
  const idMunicipio = parsePositiveInt(id_municipio);
  const nombreClean = String(nombre_parroquia || '').trim();
  if (!idMunicipio || !nombreClean) {
    const err = new Error('Debes indicar un municipio válido y el nombre de la parroquia.');
    err.code = 'P0001';
    throw err;
  }
  const { rows } = await pool.query(
    'INSERT INTO parroquia (id_municipio, nombre_parroquia) VALUES ($1, $2) RETURNING *',
    [idMunicipio, nombreClean]
  );
  return rows[0];
}

/**
 * REQ-CRUD-03: Actualiza el nombre de un Municipio usando su PK id_municipio.
 */
export async function actualizarMunicipio({ id_municipio, nuevo_nombre }) {
  const idMun = parsePositiveInt(id_municipio);
  const nuevo = String(nuevo_nombre || '').trim();
  if (!idMun || !nuevo) {
    const err = new Error('Debes indicar un id_municipio válido y el nuevo nombre.');
    err.code = 'P0001';
    throw err;
  }

  const { rows } = await pool.query(
    'UPDATE municipio SET nombre_municipio = $1 WHERE id_municipio = $2 RETURNING *',
    [nuevo, idMun]
  );
  return rows[0] || null;
}

/**
 * REQ-CRUD-03: Actualiza el nombre de una Parroquia usando su PK id_parroquia.
 */
export async function actualizarParroquia({ id_parroquia, nuevo_nombre }) {
  const idPar = parsePositiveInt(id_parroquia);
  const nuevo = String(nuevo_nombre || '').trim();
  if (!idPar || !nuevo) {
    const err = new Error('Debes indicar un id_parroquia válido y el nuevo nombre.');
    err.code = 'P0001';
    throw err;
  }

  const { rows } = await pool.query(
    'UPDATE parroquia SET nombre_parroquia = $1 WHERE id_parroquia = $2 RETURNING *',
    [nuevo, idPar]
  );
  return rows[0] || null;
}

export async function eliminarParroquia({ id_parroquia }) {
  const idPar = parsePositiveInt(id_parroquia);
  if (!idPar) {
    const err = new Error('Debes indicar un id_parroquia válido.');
    err.code = 'P0001';
    throw err;
  }

  return withTransaction(async (client) => {
    const parRes = await client.query(
      'SELECT id_parroquia, id_municipio, nombre_parroquia FROM parroquia WHERE id_parroquia = $1',
      [idPar]
    );
    if (parRes.rowCount === 0) return false;

    const par = parRes.rows[0];
    const parCountRes = await client.query(
      'SELECT COUNT(*)::INT AS total FROM parroquia WHERE id_municipio = $1',
      [par.id_municipio]
    );
    const hitosRes = await client.query(
      'SELECT COUNT(*)::INT AS total FROM hito_turistico WHERE id_parroquia = $1',
      [idPar]
    );

    if ((parCountRes.rows[0]?.total || 0) <= 1) {
      const err = new Error(
        `No se puede eliminar la parroquia "${par.nombre_parroquia}" porque todo municipio debe mantener al menos una parroquia asociada.`
      );
      err.code = 'P0001';
      throw err;
    }

    const totalHitos = hitosRes.rows[0]?.total || 0;
    if (totalHitos > 0) {
      const err = new Error(
        `No se puede eliminar la parroquia "${par.nombre_parroquia}" porque tiene ${totalHitos} hito(s) turístico(s) asociado(s).`
      );
      err.statusCode = 409;
      err.pgCode = '23503';
      throw err;
    }

    const { rowCount } = await client.query(
      'DELETE FROM parroquia WHERE id_parroquia = $1',
      [idPar]
    );
    return rowCount > 0;
  });
}

export async function eliminarMunicipio({ id_municipio }) {
  const idMun = parsePositiveInt(id_municipio);
  if (!idMun) {
    const err = new Error('Debes indicar un id_municipio válido.');
    err.code = 'P0001';
    throw err;
  }

  return withTransaction(async (client) => {
    const munRes = await client.query(
      'SELECT id_municipio, id_estado, nombre_municipio FROM municipio WHERE id_municipio = $1',
      [idMun]
    );
    if (munRes.rowCount === 0) return false;

    const mun = munRes.rows[0];
    const estCountRes = await client.query(
      'SELECT COUNT(*)::INT AS total FROM municipio WHERE id_estado = $1',
      [mun.id_estado]
    );
    const hitoCountRes = await client.query(
      `SELECT COUNT(*)::INT AS total
       FROM hito_turistico h
       JOIN parroquia p ON p.id_parroquia = h.id_parroquia
       WHERE p.id_municipio = $1`,
      [idMun]
    );
    const guiaCountRes = await client.query(
      'SELECT COUNT(*)::INT AS total FROM guia WHERE id_municipio_zona = $1',
      [idMun]
    );

    if ((estCountRes.rows[0]?.total || 0) <= 1) {
      const err = new Error(
        `No se puede eliminar el municipio "${mun.nombre_municipio}" porque un estado debe mantener al menos un municipio asociado (Regla 4.2.2).`
      );
      err.code = 'P0001';
      throw err;
    }

    const totalHitos = hitoCountRes.rows[0]?.total || 0;
    if (totalHitos > 0) {
      const err = new Error(
        `No se puede eliminar el municipio "${mun.nombre_municipio}" porque sus parroquias tienen ${totalHitos} hito(s) turístico(s) asociado(s).`
      );
      err.statusCode = 409;
      err.pgCode = '23503';
      throw err;
    }

    const totalGuias = guiaCountRes.rows[0]?.total || 0;
    if (totalGuias > 0) {
      const err = new Error(
        `No se puede eliminar el municipio "${mun.nombre_municipio}" porque está asignado como zona operativa de ${totalGuias} guía(s) turístico(s).`
      );
      err.statusCode = 409;
      err.pgCode = '23503';
      throw err;
    }

    await client.query('DELETE FROM parroquia WHERE id_municipio = $1', [idMun]);

    const { rowCount } = await client.query(
      'DELETE FROM municipio WHERE id_municipio = $1',
      [idMun]
    );
    return rowCount > 0;
  });
}
