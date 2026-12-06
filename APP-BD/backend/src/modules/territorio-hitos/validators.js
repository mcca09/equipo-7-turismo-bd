export const DOC_TIPOS_VALIDOS = ['cedula', 'pasaporte'];
export const GRUPOS_SANGUINEOS_VALIDOS = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'];
export const NIVELES_TERRITORIALES_VALIDOS = ['nacional', 'estatal', 'municipal'];
export const ESTADOS_OPERATIVOS_VALIDOS = [
  'Disponible',
  'En restauración',
  'Clausurado temporalmente',
  'Cerrado permanentemente',
];
export const CATEGORIAS_HITO_VALIDAS = ['hito_turistico', 'hito_cultural', 'hito_natural'];

const TELEFONO_REGEX = /^\+?[\d\s()-]{7,20}$/;
const RIF_COMERCIO_REGEX = /^[JVEGP]-\d{8}-\d$/;
const RIF_INSTITUCION_REGEX = /^G-\d{8}-\d$/;
const CUENTA_BANCARIA_REGEX = /^\d{4}-?\d{4}-?\d{2}-?\d{10}$/;
const HORARIO_REGEX = /^([01]?\d|2[0-3]):([0-5]\d)\s*-\s*([01]?\d|2[0-3]):([0-5]\d)$/;

export function badRequestError(message) {
  const err = new Error(message);
  err.statusCode = 400;
  return err;
}

export function requireNonEmptyText(value, label) {
  const clean = String(value ?? '').trim();
  if (!clean) {
    throw badRequestError(`El campo "${label}" es obligatorio.`);
  }
  return clean;
}

export const PASSWORD_MIN_LENGTH = 8;

export function validatePasswordInput(value, { required = true } = {}) {
  const raw = value === undefined || value === null ? '' : String(value);
  if (!raw.trim()) {
    if (required) {
      throw badRequestError(`La contraseña debe tener al menos ${PASSWORD_MIN_LENGTH} caracteres.`);
    }
    return null;
  }
  if (raw.length < PASSWORD_MIN_LENGTH) {
    throw badRequestError(`La contraseña debe tener al menos ${PASSWORD_MIN_LENGTH} caracteres.`);
  }
  return raw;
}

export function parseIntInRange(value, min, max, label) {
  const raw = String(value ?? '').trim();
  if (!/^-?\d+$/.test(raw)) {
    throw badRequestError(`El campo "${label}" debe ser un número entero válido.`);
  }
  const parsed = Number(raw);
  if (!Number.isSafeInteger(parsed) || parsed < min || parsed > max) {
    throw badRequestError(`El campo "${label}" debe estar entre ${min} y ${max}.`);
  }
  return parsed;
}

export function parseFiniteNumberInRange(value, min, max, label, { allowMinEqual = true } = {}) {
  const raw = String(value ?? '').trim();
  if (!raw) {
    throw badRequestError(`El campo "${label}" es obligatorio y numérico.`);
  }
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) {
    throw badRequestError(`El campo "${label}" debe ser un número válido.`);
  }
  const tooLow = allowMinEqual ? parsed < min : parsed <= min;
  if (tooLow || (max !== null && parsed > max)) {
    const minDesc = allowMinEqual ? `>= ${min}` : `> ${min}`;
    const maxDesc = max !== null ? ` y <= ${max}` : '';
    throw badRequestError(`El campo "${label}" debe ser ${minDesc}${maxDesc}.`);
  }
  return parsed;
}

export function validateVisitantePayload(data) {
  const docTipo = String(data.doc_tipo ?? '').trim().toLowerCase();
  let docNumero = String(data.doc_numero ?? '').trim();

  if (!DOC_TIPOS_VALIDOS.includes(docTipo)) {
    throw badRequestError('El tipo de documento debe ser "cedula" o "pasaporte".');
  }
  if (docTipo === 'pasaporte') {
    if (!/^[0-9]{5,20}$/.test(docNumero)) {
      throw badRequestError('Para pasaporte, el número debe contener solo dígitos numéricos (entre 5 y 20 cifras, sin letras ni guiones).');
    }
  } else if (!/^[0-9]{6,10}$/.test(docNumero)) {
    throw badRequestError('Para cédula, el número de documento debe contener solo entre 6 y 10 dígitos numéricos.');
  }

  const nombres = requireNonEmptyText(data.nombres, 'Nombres');
  const apellidos = requireNonEmptyText(data.apellidos, 'Apellidos');
  const paisOrigen = requireNonEmptyText(data.pais_origen, 'País de origen');
  const idiomaNativo = requireNonEmptyText(data.idioma_nativo, 'Idioma nativo');
  const telfEmergencia = requireNonEmptyText(data.telf_emergencia, 'Teléfono de emergencia');

  if (!TELEFONO_REGEX.test(telfEmergencia)) {
    throw badRequestError('El teléfono de emergencia debe tener un formato válido (7 a 20 caracteres numéricos).');
  }

  let grupoSanguineo = null;
  if (data.grupo_sanguineo !== undefined && data.grupo_sanguineo !== null && String(data.grupo_sanguineo).trim()) {
    grupoSanguineo = String(data.grupo_sanguineo).trim();
    if (!GRUPOS_SANGUINEOS_VALIDOS.includes(grupoSanguineo)) {
      throw badRequestError('El grupo sanguíneo seleccionado no es válido.');
    }
  }

  const especificacionesAccesibilidad =
    data.especificaciones_accesibilidad && String(data.especificaciones_accesibilidad).trim()
      ? String(data.especificaciones_accesibilidad).trim()
      : null;

  return {
    doc_tipo: docTipo,
    doc_numero: docNumero,
    nombres,
    apellidos,
    pais_origen: paisOrigen,
    idioma_nativo: idiomaNativo,
    telf_emergencia: telfEmergencia,
    grupo_sanguineo: grupoSanguineo,
    especificaciones_accesibilidad: especificacionesAccesibilidad,
  };
}

export function validateGuiaPayload(data, { requireKeys = true } = {}) {
  const nroRtn = requireKeys
    ? requireNonEmptyText(data.nro_rtn, 'Registro Turístico Nacional (RTN)')
    : String(data.nro_rtn ?? '').trim();
  const codLicencia = requireKeys
    ? requireNonEmptyText(data.cod_licencia, 'Código de licencia')
    : String(data.cod_licencia ?? '').trim();

  const acreditacionOficial = requireNonEmptyText(data.acreditacion_oficial, 'Acreditación oficial');
  const especialidades = requireNonEmptyText(data.especialidades, 'Especialidades');
  const idiomasDominados = requireNonEmptyText(data.idiomas_dominados, 'Idiomas dominados');
  const anosTrayectoria = parseIntInRange(data.anos_trayectoria, 0, 80, 'Años de trayectoria');
  const tarifaHora = parseFiniteNumberInRange(data.tarifa_hora, 0, null, 'Tarifa por hora', { allowMinEqual: false });
  const idMunicipioZona = parseIntInRange(data.id_municipio_zona, 1, 2147483647, 'Municipio asignado');

  return {
    nro_rtn: nroRtn,
    cod_licencia: codLicencia,
    acreditacion_oficial: acreditacionOficial,
    anos_trayectoria: anosTrayectoria,
    especialidades,
    idiomas_dominados: idiomasDominados,
    tarifa_hora: tarifaHora,
    id_municipio_zona: idMunicipioZona,
  };
}

export function validateComercioPayload(data, { requireKeys = true } = {}) {
  let rif = String(data.rif ?? '').trim().toUpperCase();
  if (requireKeys) {
    if (!RIF_COMERCIO_REGEX.test(rif)) {
      throw badRequestError('El RIF comercial debe tener formato válido (ej. J-30112233-4).');
    }
  }
  const razonSocial = requireKeys
    ? requireNonEmptyText(data.razon_social, 'Razón social')
    : String(data.razon_social ?? '').trim();

  const categoriaComercial = requireNonEmptyText(data.categoria_comercial, 'Categoría comercial');
  const aforo = parseIntInRange(data.aforo, 1, 100000, 'Aforo máximo');
  const nroPermisoSanitario = requireNonEmptyText(data.nro_permiso_sanitario, 'Permiso sanitario');
  const horarioAtencion = requireNonEmptyText(data.horario_atencion, 'Horario de atención');
  const cuentaBancaria = requireNonEmptyText(data.cuenta_bancaria, 'Cuenta bancaria');

  if (!CUENTA_BANCARIA_REGEX.test(cuentaBancaria)) {
    throw badRequestError('La cuenta bancaria debe tener 20 dígitos (ej. 0102-0000-00-0000000000).');
  }

  return {
    rif,
    razon_social: razonSocial,
    categoria_comercial: categoriaComercial,
    aforo,
    nro_permiso_sanitario: nroPermisoSanitario,
    horario_atencion: horarioAtencion,
    cuenta_bancaria: cuentaBancaria,
  };
}

export function validateInstitucionPayload(data, { requireKeys = true } = {}) {
  const rif = String(data.rif ?? '').trim().toUpperCase();
  if (requireKeys && !RIF_INSTITUCION_REGEX.test(rif)) {
    throw badRequestError('El RIF institucional debe tener formato G-XXXXXXXX-X (ej. G-20001122-3).');
  }

  const denominacionOficial = requireKeys
    ? requireNonEmptyText(data.denominacion_oficial, 'Denominación oficial')
    : String(data.denominacion_oficial ?? '').trim();

  const nivelTerritorial = requireNonEmptyText(data.nivel_territorial, 'Alcance territorial').toLowerCase();
  if (!NIVELES_TERRITORIALES_VALIDOS.includes(nivelTerritorial)) {
    throw badRequestError('El alcance territorial debe ser nacional, estatal o municipal.');
  }

  const funcionarioEnlace = requireNonEmptyText(data.funcionario_enlace, 'Funcionario enlace');
  const decretoAdscripcion = requireNonEmptyText(data.decreto_adscripcion, 'Decreto de adscripción');

  return {
    rif,
    denominacion_oficial: denominacionOficial,
    nivel_territorial: nivelTerritorial,
    funcionario_enlace: funcionarioEnlace,
    decreto_adscripcion: decretoAdscripcion,
  };
}

export function validateHitoPayload(data, { requireCategorias = true } = {}) {
  const idParroquia = parseIntInRange(data.id_parroquia, 1, 2147483647, 'Parroquia');
  const nombreHito = requireNonEmptyText(data.nombre_hito, 'Nombre del hito');
  const descripcion = requireNonEmptyText(data.descripcion, 'Descripción');
  const estadoOperativo = requireNonEmptyText(data.estado_operativo, 'Disponibilidad');
  if (!ESTADOS_OPERATIVOS_VALIDOS.includes(estadoOperativo)) {
    throw badRequestError('El estado operativo seleccionado no es válido.');
  }

  const esLibre = Boolean(data.es_libre_acceso);
  let horarioVisita = null;
  if (esLibre) {
    if (data.horario_visita !== undefined && data.horario_visita !== null && String(data.horario_visita).trim() !== '') {
      throw badRequestError('Un hito de libre acceso no debe tener horario de visita asociado.');
    }
  } else {
    const rawHorario = requireNonEmptyText(data.horario_visita, 'Horario de visita');
    const match = rawHorario.match(HORARIO_REGEX);
    if (!match) {
      throw badRequestError('El horario de visita debe tener formato HH:MM - HH:MM (ej. 09:00 - 17:00).');
    }
    const openH = Number(match[1]);
    const openM = Number(match[2]);
    const closeH = Number(match[3]);
    const closeM = Number(match[4]);
    if (closeH * 60 + closeM <= openH * 60 + openM) {
      throw badRequestError('La hora de cierre debe ser estrictamente mayor a la hora de apertura.');
    }
    const pad = (n) => String(n).padStart(2, '0');
    horarioVisita = `${pad(openH)}:${pad(openM)} - ${pad(closeH)}:${pad(closeM)}`;
  }

  const latitud = parseFiniteNumberInRange(data.latitud, -90, 90, 'Latitud');
  const longitud = parseFiniteNumberInRange(data.longitud, -180, 180, 'Longitud');
  const altitud = parseFiniteNumberInRange(data.altitud, -50, 5500, 'Altitud (m)');

  let categorias = null;
  if (requireCategorias || Array.isArray(data.categorias)) {
    const rawCats = Array.isArray(data.categorias) ? data.categorias : [];
    const uniqueCats = [...new Set(rawCats.map((c) => String(c).trim()).filter(Boolean))];
    if (uniqueCats.length < 1 || uniqueCats.length > 3) {
      throw badRequestError('Debes seleccionar entre 1 y 3 categorías para el hito.');
    }
    for (const c of uniqueCats) {
      if (!CATEGORIAS_HITO_VALIDAS.includes(c)) {
        throw badRequestError(`La categoría "${c}" no es válida.`);
      }
    }
    categorias = uniqueCats;
  }

  return {
    id_parroquia: idParroquia,
    nombre_hito: nombreHito,
    estado_operativo: estadoOperativo,
    es_libre_acceso: esLibre,
    horario_visita: horarioVisita,
    descripcion,
    latitud,
    longitud,
    altitud,
    categorias,
  };
}

export function validateCredencialPayload(data) {
  const idVisitante = parseIntInRange(data.id_visitante, 1, 2147483647, 'Visitante');
  const idHito = parseIntInRange(data.id_hito, 1, 2147483647, 'Hito turístico');

  const rawDate = requireNonEmptyText(data.fecha_hora_visita, 'Fecha y hora de visita').replace(' ', 'T');
  const parsedDate = new Date(rawDate);
  if (Number.isNaN(parsedDate.getTime())) {
    throw badRequestError('La fecha y hora de visita no tiene un formato válido.');
  }
  if (parsedDate.getTime() < Date.now() - 60_000) {
    throw badRequestError('La fecha y hora de visita no puede estar en el pasado.');
  }

  const cantBeneficiarios = parseIntInRange(data.cant_beneficiarios, 1, 50, 'Personas incluidas');
  const montoAbonado = parseFiniteNumberInRange(data.monto_abonado ?? 0, 0, null, 'Monto abonado');

  const pad = (n) => String(n).padStart(2, '0');
  const wallMatch = rawDate.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})(?::(\d{2}))?$/);
  const normalizedTs = wallMatch
    ? `${wallMatch[1]} ${wallMatch[2]}:${wallMatch[3] || '00'}`
    : `${parsedDate.getFullYear()}-${pad(parsedDate.getMonth() + 1)}-${pad(parsedDate.getDate())} ${pad(parsedDate.getHours())}:${pad(parsedDate.getMinutes())}:${pad(parsedDate.getSeconds())}`;

  return {
    id_visitante: idVisitante,
    id_hito: idHito,
    fecha_hora_visita: normalizedTs,
    cant_beneficiarios: cantBeneficiarios,
    monto_abonado: montoAbonado,
  };
}
