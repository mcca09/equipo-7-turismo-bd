import { pool, withTransaction } from '../../../config/db.js';
import { buildPaginatedResponse, parsePagination } from '../../../utils/queryHelpers.js';
import {
  validateComercioPayload,
  validateGuiaPayload,
  validateInstitucionPayload,
  validatePasswordInput,
  validateVisitantePayload,
} from '../validators.js';

const SORT_COLUMNS = {
  id_usuario: 'id_usuario',
  tipo_usuario: 'tipo_usuario',
  identificador: 'identificador',
  nombre_mostrar: 'nombre_mostrar',
  denominacion_oficial: 'denominacion_oficial',
};

const SUBCLASS_TABLES = {
  Visitante: {
    table: 'visitante',
    cols: [
      'id_usuario',
      'doc_tipo',
      'doc_numero',
      'nombres',
      'apellidos',
      'pais_origen',
      'idioma_nativo',
      'telf_emergencia',
      'grupo_sanguineo',
      'especificaciones_accesibilidad',
    ],
  },
  Guia: {
    table: 'guia',
    cols: [
      'id_usuario',
      'nro_rtn',
      'cod_licencia',
      'acreditacion_oficial',
      'anos_trayectoria',
      'especialidades',
      'idiomas_dominados',
      'tarifa_hora',
      'id_municipio_zona',
    ],
  },
  Comercio: {
    table: 'comercio',
    cols: [
      'id_usuario',
      'rif',
      'razon_social',
      'categoria_comercial',
      'aforo',
      'nro_permiso_sanitario',
      'horario_atencion',
      'cuenta_bancaria',
    ],
  },
  Institucion: {
    table: 'institucion',
    cols: [
      'id_usuario',
      'rif',
      'denominacion_oficial',
      'nivel_territorial',
      'funcionario_enlace',
      'decreto_adscripcion',
    ],
  },
};

function parsePositiveInt4(value) {
  const raw = String(value ?? '').trim();
  if (!/^\d+$/.test(raw)) return null;
  const parsed = Number(raw);
  if (!Number.isSafeInteger(parsed) || parsed < 1 || parsed > 2147483647) return null;
  return parsed;
}

async function obtenerDetallePorId(idUsuario) {
  const baseRes = await pool.query(
    'SELECT id_usuario, tipo_usuario FROM usuario WHERE id_usuario = $1',
    [idUsuario]
  );
  if (baseRes.rowCount === 0) return null;

  const user = baseRes.rows[0];
  let detalle = {};

  if (user.tipo_usuario === 'Guia') {
    const subRes = await pool.query(
      `SELECT g.id_usuario,
              g.nro_rtn,
              g.cod_licencia,
              g.acreditacion_oficial,
              g.anos_trayectoria,
              g.especialidades,
              g.idiomas_dominados,
              g.tarifa_hora,
              g.id_municipio_zona,
              m.id_estado,
              m.nombre_municipio AS zona_asignada,
              e.nombre_estado AS nombre_estado_zona
       FROM guia g
       JOIN municipio m ON m.id_municipio = g.id_municipio_zona
       JOIN estado e ON e.id_estado = m.id_estado
       WHERE g.id_usuario = $1`,
      [idUsuario]
    );
    detalle = subRes.rows[0] || {};
  } else {
    const meta = SUBCLASS_TABLES[user.tipo_usuario];
    const subRes = await pool.query(
      `SELECT ${meta.cols.join(', ')} FROM ${meta.table} WHERE id_usuario = $1`,
      [idUsuario]
    );
    detalle = subRes.rows[0] || {};
  }

  const viewRes = await pool.query(
    'SELECT * FROM vw_perfil_usuarios WHERE id_usuario = $1',
    [idUsuario]
  );

  return {
    ...viewRes.rows[0],
    detalle,
  };
}

export async function autenticarUsuario({ identificador, doc_tipo, doc_numero, contrasena }) {
  const docTipoRaw = String(doc_tipo || '').trim().toLowerCase();
  const docNumeroRaw = String(doc_numero || '').trim();
  if (docTipoRaw && !['cedula', 'pasaporte'].includes(docTipoRaw)) {
    const err = new Error('El tipo de documento debe ser "cedula" o "pasaporte".');
    err.statusCode = 400;
    throw err;
  }

  const combinedDoc = docTipoRaw && docNumeroRaw ? `${docTipoRaw}: ${docNumeroRaw}` : '';
  const idClean = String(identificador || combinedDoc || '').trim();
  const slashClean = idClean.replace(/\s*\/\s*/g, '/');
  const passClean = String(contrasena || '');

  if (!idClean || !passClean) {
    const err = new Error(
      'Debes ingresar tu identificador (ej. cedula: 18450921, pasaporte: IT9940218, RTN, RIF, denominación o ID) y contraseña.'
    );
    err.statusCode = 400;
    throw err;
  }

  let docTipoParsed = docTipoRaw;
  let docNumeroParsed = docNumeroRaw;
  if (!docTipoParsed || !docNumeroParsed) {
    const docMatch = idClean.match(/^(cedula|pasaporte)\s*[:\-\s]\s*([A-Za-z0-9-]+)$/i);
    if (docMatch) {
      docTipoParsed = docMatch[1].toLowerCase();
      docNumeroParsed = docMatch[2].trim();
    }
  }

  const numericId = parsePositiveInt4(idClean) ?? -1;

  const { rows } = await pool.query(
    `SELECT DISTINCT u.id_usuario, u.contrasena
     FROM usuario u
     LEFT JOIN visitante v   ON v.id_usuario = u.id_usuario
     LEFT JOIN guia g        ON g.id_usuario = u.id_usuario
     LEFT JOIN comercio c    ON c.id_usuario = u.id_usuario
     LEFT JOIN institucion i ON i.id_usuario = u.id_usuario
     WHERE u.id_usuario = $1
        OR (
          $4 <> '' AND $5 <> ''
          AND LOWER(COALESCE(v.doc_tipo, '')) = $4
          AND LOWER(COALESCE(v.doc_numero, '')) = LOWER($5)
        )
        OR LOWER(COALESCE(v.doc_tipo, '') || ': ' || COALESCE(v.doc_numero, '')) = LOWER($2)
        OR LOWER(COALESCE(v.doc_tipo, '') || '-' || COALESCE(v.doc_numero, '')) = LOWER($2)
        OR ($4 = '' AND LOWER(COALESCE(v.doc_numero, '')) = LOWER($2))
        OR LOWER(COALESCE(g.nro_rtn, '')) = LOWER($2)
        OR LOWER(COALESCE(g.cod_licencia, '')) = LOWER($2)
        OR LOWER(COALESCE(g.nro_rtn, '') || '/' || COALESCE(g.cod_licencia, '')) = LOWER($3)
        OR LOWER(COALESCE(c.rif, '')) = LOWER($2)
        OR LOWER(COALESCE(i.rif, '')) = LOWER($2)
        OR LOWER(COALESCE(i.denominacion_oficial, '')) = LOWER($2)`,
    [numericId, idClean, slashClean, docTipoParsed, docNumeroParsed]
  );

  if (rows.length === 0) {
    const err = new Error('Usuario no encontrado con ese identificador.');
    err.statusCode = 401;
    throw err;
  }

  const matchingRows = rows.filter((r) => r.contrasena === passClean);
  if (matchingRows.length === 0) {
    const err = new Error('Contraseña incorrecta.');
    err.statusCode = 401;
    throw err;
  }

  if (matchingRows.length > 1) {
    const err = new Error(
      'Identificador ambiguo: especifica el tipo de documento (ej. "cedula: 18450921"), "nro_rtn/cod_licencia" o tu ID.'
    );
    err.statusCode = 409;
    throw err;
  }

  return obtenerDetallePorId(matchingRows[0].id_usuario);
}

export async function listarUsuarios(query, viewer = null) {
  const { page, limit, offset, sortBy, sortColumn, sortDir } = parsePagination(
    query,
    SORT_COLUMNS,
    'id_usuario'
  );

  const conditions = [];
  const params = [];

  if (viewer?.tipo_usuario !== 'Institucion') {
    conditions.push(`tipo_usuario <> 'Visitante'`);
  }

  if (query.tipo_usuario && query.tipo_usuario !== 'Todos') {
    params.push(query.tipo_usuario);
    conditions.push(`tipo_usuario = $${params.length}`);
  }
  if (query.q) {
    params.push(`%${String(query.q).trim()}%`);
    const idx = params.length;
    conditions.push(
      `(identificador ILIKE $${idx}
        OR COALESCE(documento_identidad, '') ILIKE $${idx}
        OR COALESCE(denominacion_oficial, '') ILIKE $${idx}
        OR nombre_mostrar ILIKE $${idx}
        OR detalle_perfil ILIKE $${idx}
        OR tipo_usuario ILIKE $${idx})`
    );
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const countRes = await pool.query(
    `SELECT COUNT(*)::INT AS total FROM vw_perfil_usuarios ${whereClause}`,
    params
  );
  const total = countRes.rows[0]?.total || 0;

  const dataParams = [...params, limit, offset];
  const dataRes = await pool.query(
    `SELECT * FROM vw_perfil_usuarios
     ${whereClause}
     ORDER BY ${sortColumn} ${sortDir}, id_usuario ASC
     LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
    dataParams
  );

  return buildPaginatedResponse({ rows: dataRes.rows, total, page, limit, sortBy, sortDir });
}

export async function obtenerUsuario(idUsuario, viewer = null) {
  const id = Number(idUsuario);
  if (!Number.isSafeInteger(id) || id < 1 || id > 2147483647) {
    return null;
  }

  const profile = await obtenerDetallePorId(id);
  if (!profile) return null;

  const canSeePrivate =
    viewer &&
    (Number(viewer.id_usuario) === Number(id) || viewer.tipo_usuario === 'Institucion');

  if (profile.tipo_usuario === 'Visitante' && !canSeePrivate) {
    const err = new Error('Acceso denegado: no puedes consultar la ficha privada de otro visitante.');
    err.statusCode = 403;
    throw err;
  }

  if (!canSeePrivate && profile.detalle) {
    const sanitized = { ...profile.detalle };
    delete sanitized.cuenta_bancaria;
    delete sanitized.telf_emergencia;
    delete sanitized.grupo_sanguineo;
    return { ...profile, detalle: sanitized };
  }

  return profile;
}

export async function registrarVisitante(body) {
  const contrasena = validatePasswordInput(body.contrasena, { required: true });
  const v = validateVisitantePayload(body);

  const { rows } = await pool.query(
    `CALL sp_registrar_visitante($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NULL)`,
    [
      contrasena,
      v.doc_tipo,
      v.doc_numero,
      v.nombres,
      v.apellidos,
      v.pais_origen,
      v.idioma_nativo,
      v.telf_emergencia,
      v.grupo_sanguineo,
      v.especificaciones_accesibilidad,
    ]
  );

  return obtenerDetallePorId(rows[0].p_id_usuario);
}

export async function registrarGuia(body) {
  const contrasena = validatePasswordInput(body.contrasena, { required: true });
  const g = validateGuiaPayload(body, { requireKeys: true });

  const { rows } = await pool.query(
    `CALL sp_registrar_guia($1, $2, $3, $4, $5, $6, $7, $8, $9, NULL)`,
    [
      contrasena,
      g.nro_rtn,
      g.cod_licencia,
      g.acreditacion_oficial,
      g.anos_trayectoria,
      g.especialidades,
      g.idiomas_dominados,
      g.tarifa_hora,
      g.id_municipio_zona,
    ]
  );

  return obtenerDetallePorId(rows[0].p_id_usuario);
}

export async function registrarComercio(body) {
  const contrasena = validatePasswordInput(body.contrasena, { required: true });
  const c = validateComercioPayload(body, { requireKeys: true });

  const { rows } = await pool.query(
    `CALL sp_registrar_comercio($1, $2, $3, $4, $5, $6, $7, $8, NULL)`,
    [
      contrasena,
      c.rif,
      c.razon_social,
      c.categoria_comercial,
      c.aforo,
      c.nro_permiso_sanitario,
      c.horario_atencion,
      c.cuenta_bancaria,
    ]
  );

  return obtenerDetallePorId(rows[0].p_id_usuario);
}

export async function registrarInstitucion(body) {
  const contrasena = validatePasswordInput(body.contrasena, { required: true });
  const inst = validateInstitucionPayload(body, { requireKeys: true });

  const { rows } = await pool.query(
    `CALL sp_registrar_institucion($1, $2, $3, $4, $5, $6, NULL)`,
    [
      contrasena,
      inst.rif,
      inst.denominacion_oficial,
      inst.nivel_territorial,
      inst.funcionario_enlace,
      inst.decreto_adscripcion,
    ]
  );

  return obtenerDetallePorId(rows[0].p_id_usuario);
}

export async function actualizarPerfil(idUsuario, body) {
  const current = await obtenerDetallePorId(idUsuario);
  if (!current) return null;

  const hasPasswordInput = body.contrasena !== undefined && body.contrasena !== null && String(body.contrasena) !== '';
  const nextPassword = hasPasswordInput ? validatePasswordInput(body.contrasena, { required: true }) : null;

  let visData = null;
  let guiaData = null;
  let comData = null;
  let instData = null;

  if (current.tipo_usuario === 'Visitante') {
    visData = validateVisitantePayload({
      doc_tipo: body.doc_tipo !== undefined ? body.doc_tipo : current.detalle.doc_tipo,
      doc_numero: body.doc_numero !== undefined ? body.doc_numero : current.detalle.doc_numero,
      nombres: body.nombres !== undefined ? body.nombres : current.detalle.nombres,
      apellidos: body.apellidos !== undefined ? body.apellidos : current.detalle.apellidos,
      pais_origen: body.pais_origen !== undefined ? body.pais_origen : current.detalle.pais_origen,
      idioma_nativo: body.idioma_nativo !== undefined ? body.idioma_nativo : current.detalle.idioma_nativo,
      telf_emergencia: body.telf_emergencia !== undefined ? body.telf_emergencia : current.detalle.telf_emergencia,
      grupo_sanguineo: body.grupo_sanguineo !== undefined ? body.grupo_sanguineo : current.detalle.grupo_sanguineo,
      especificaciones_accesibilidad:
        body.especificaciones_accesibilidad !== undefined
          ? body.especificaciones_accesibilidad
          : current.detalle.especificaciones_accesibilidad,
    });
  } else if (current.tipo_usuario === 'Guia') {
    guiaData = validateGuiaPayload(
      {
        nro_rtn: current.detalle.nro_rtn,
        cod_licencia: current.detalle.cod_licencia,
        acreditacion_oficial:
          body.acreditacion_oficial !== undefined ? body.acreditacion_oficial : current.detalle.acreditacion_oficial,
        anos_trayectoria:
          body.anos_trayectoria !== undefined ? body.anos_trayectoria : current.detalle.anos_trayectoria,
        especialidades: body.especialidades !== undefined ? body.especialidades : current.detalle.especialidades,
        idiomas_dominados:
          body.idiomas_dominados !== undefined ? body.idiomas_dominados : current.detalle.idiomas_dominados,
        tarifa_hora: body.tarifa_hora !== undefined ? body.tarifa_hora : current.detalle.tarifa_hora,
        id_municipio_zona:
          body.id_municipio_zona !== undefined ? body.id_municipio_zona : current.detalle.id_municipio_zona,
      },
      { requireKeys: false }
    );
  } else if (current.tipo_usuario === 'Comercio') {
    comData = validateComercioPayload(
      {
        rif: current.detalle.rif,
        razon_social: current.detalle.razon_social,
        categoria_comercial:
          body.categoria_comercial !== undefined ? body.categoria_comercial : current.detalle.categoria_comercial,
        aforo: body.aforo !== undefined ? body.aforo : current.detalle.aforo,
        nro_permiso_sanitario:
          body.nro_permiso_sanitario !== undefined ? body.nro_permiso_sanitario : current.detalle.nro_permiso_sanitario,
        horario_atencion:
          body.horario_atencion !== undefined ? body.horario_atencion : current.detalle.horario_atencion,
        cuenta_bancaria: body.cuenta_bancaria !== undefined ? body.cuenta_bancaria : current.detalle.cuenta_bancaria,
      },
      { requireKeys: false }
    );
  } else if (current.tipo_usuario === 'Institucion') {
    instData = validateInstitucionPayload(
      {
        rif: current.detalle.rif,
        denominacion_oficial: current.detalle.denominacion_oficial,
        nivel_territorial:
          body.nivel_territorial !== undefined ? body.nivel_territorial : current.detalle.nivel_territorial,
        funcionario_enlace:
          body.funcionario_enlace !== undefined ? body.funcionario_enlace : current.detalle.funcionario_enlace,
        decreto_adscripcion:
          body.decreto_adscripcion !== undefined ? body.decreto_adscripcion : current.detalle.decreto_adscripcion,
      },
      { requireKeys: false }
    );
  }

  await withTransaction(async (client) => {
    if (nextPassword !== null) {
      await client.query(
        'UPDATE usuario SET contrasena = $1 WHERE id_usuario = $2',
        [nextPassword, idUsuario]
      );
    }

    if (visData) {
      await client.query(
        `UPDATE visitante
         SET doc_tipo = $1,
             doc_numero = $2,
             nombres = $3,
             apellidos = $4,
             pais_origen = $5,
             idioma_nativo = $6,
             telf_emergencia = $7,
             grupo_sanguineo = $8,
             especificaciones_accesibilidad = $9
         WHERE id_usuario = $10`,
        [
          visData.doc_tipo,
          visData.doc_numero,
          visData.nombres,
          visData.apellidos,
          visData.pais_origen,
          visData.idioma_nativo,
          visData.telf_emergencia,
          visData.grupo_sanguineo,
          visData.especificaciones_accesibilidad,
          idUsuario,
        ]
      );
    } else if (guiaData) {
      await client.query(
        `UPDATE guia
         SET acreditacion_oficial = $1,
             anos_trayectoria = $2,
             especialidades = $3,
             idiomas_dominados = $4,
             tarifa_hora = $5,
             id_municipio_zona = $6
         WHERE id_usuario = $7`,
        [
          guiaData.acreditacion_oficial,
          guiaData.anos_trayectoria,
          guiaData.especialidades,
          guiaData.idiomas_dominados,
          guiaData.tarifa_hora,
          guiaData.id_municipio_zona,
          idUsuario,
        ]
      );
    } else if (comData) {
      await client.query(
        `UPDATE comercio
         SET categoria_comercial = $1,
             aforo = $2,
             nro_permiso_sanitario = $3,
             horario_atencion = $4,
             cuenta_bancaria = $5
         WHERE id_usuario = $6`,
        [
          comData.categoria_comercial,
          comData.aforo,
          comData.nro_permiso_sanitario,
          comData.horario_atencion,
          comData.cuenta_bancaria,
          idUsuario,
        ]
      );
    } else if (instData) {
      await client.query(
        `UPDATE institucion
         SET nivel_territorial = $1,
             funcionario_enlace = $2,
             decreto_adscripcion = $3
         WHERE id_usuario = $4`,
        [
          instData.nivel_territorial,
          instData.funcionario_enlace,
          instData.decreto_adscripcion,
          idUsuario,
        ]
      );
    }
  });

  return obtenerDetallePorId(idUsuario);
}
