export const CATEGORIAS_HITO = [
  { value: 'hito_turistico', label: 'Hito Turístico' },
  { value: 'hito_cultural', label: 'Hito Cultural' },
  { value: 'hito_natural', label: 'Hito Natural' },
];

export const ESTADOS_OPERATIVOS_HITO = [
  'Disponible',
  'En restauración',
  'Clausurado temporalmente',
  'Cerrado permanentemente',
];

export const NIVELES_TERRITORIALES = ['nacional', 'estatal', 'municipal'];

export const GRUPOS_SANGUINEOS = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'];

export const DOC_TIPOS = [
  { value: 'cedula', label: 'Cédula' },
  { value: 'pasaporte', label: 'Pasaporte' },
];

const ROLE_LABELS = {
  Visitante: 'Visitante',
  Guia: 'Guía',
  Comercio: 'Comercio',
  Institucion: 'Institución',
};

const NIVEL_LABELS = {
  nacional: 'Nacional',
  estatal: 'Estatal',
  municipal: 'Municipal',
};

export function formatRoleLabel(role) {
  return ROLE_LABELS[role] || role || '';
}

export function formatNivelLabel(nivel) {
  return NIVEL_LABELS[nivel] || (nivel ? `${nivel.charAt(0).toUpperCase()}${nivel.slice(1)}` : '');
}

export function formatDocTipoLabel(docTipo) {
  const clean = String(docTipo || '').trim().toLowerCase();
  if (clean === 'cedula') return 'Cédula';
  if (clean === 'pasaporte') return 'Pasaporte';
  return docTipo || '';
}

export function formatCategoryLabel(catString) {
  if (!catString) return 'Sin categoría';
  return String(catString)
    .split(',')
    .map((c) => c.trim())
    .map((c) => {
      const found = CATEGORIAS_HITO.find((item) => item.value === c);
      return found ? found.label : c;
    })
    .join(', ');
}

export function formatDateTimeVE(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleString('es-VE', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

export function formatLocalDateTimeInput(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}T${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

export function getMinLocalDateTime() {
  return formatLocalDateTimeInput(new Date());
}

export function getDefaultTomorrowDateTime() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(10, 0, 0, 0);
  return formatLocalDateTimeInput(d);
}

export function normalizeVisitTimestamp(value) {
  const raw = String(value ?? '').trim().replace(' ', 'T');
  const match = raw.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})(?::(\d{2}))?$/);
  if (match) {
    return `${match[1]} ${match[2]}:${match[3] || '00'}`;
  }
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
}

export const PASSWORD_MIN_LENGTH = 8;

export function validatePasswordForm(password, { required = true, confirmPassword } = {}) {
  const raw = password === undefined || password === null ? '' : String(password);
  if (!raw.trim()) {
    return required ? `La contraseña debe tener al menos ${PASSWORD_MIN_LENGTH} caracteres.` : null;
  }
  if (raw.length < PASSWORD_MIN_LENGTH) {
    return required
      ? `La contraseña debe tener al menos ${PASSWORD_MIN_LENGTH} caracteres.`
      : `La nueva contraseña debe tener al menos ${PASSWORD_MIN_LENGTH} caracteres.`;
  }
  if (confirmPassword !== undefined && raw !== String(confirmPassword ?? '')) {
    return 'Las contraseñas no coinciden.';
  }
  return null;
}

export function validateVisitanteForm(data) {
  const docTipo = String(data.doc_tipo || '').trim().toLowerCase();
  const docNumero = String(data.doc_numero || '').trim();
  if (!['cedula', 'pasaporte'].includes(docTipo)) {
    return 'Selecciona un tipo de documento válido (Cédula o Pasaporte).';
  }
  if (docTipo === 'pasaporte') {
    if (!/^[0-9]{5,20}$/.test(docNumero)) {
      return 'El número de pasaporte debe contener solo dígitos numéricos (entre 5 y 20 cifras, sin letras ni guiones).';
    }
  } else if (!/^[0-9]{6,10}$/.test(docNumero)) {
    return 'Para Cédula, el número de documento debe contener solo entre 6 y 10 dígitos numéricos.';
  }
  if (!String(data.nombres || '').trim()) return 'El campo "Nombres" es obligatorio.';
  if (!String(data.apellidos || '').trim()) return 'El campo "Apellidos" es obligatorio.';
  if (!String(data.pais_origen || '').trim()) return 'El campo "País de origen" es obligatorio.';
  if (!String(data.idioma_nativo || '').trim()) return 'El campo "Idioma nativo" es obligatorio.';
  if (!/^\+?[\d\s()-]{7,20}$/.test(String(data.telf_emergencia || '').trim())) {
    return 'Ingresa un teléfono de emergencia válido (7 a 20 caracteres).';
  }
  return null;
}

export function validateGuiaForm(data, { requireKeys = true } = {}) {
  if (requireKeys) {
    if (!String(data.nro_rtn || '').trim()) return 'El Registro Turístico Nacional (RTN) es obligatorio.';
    if (!String(data.cod_licencia || '').trim()) return 'El código de licencia es obligatorio.';
  }
  if (!String(data.acreditacion_oficial || '').trim()) return 'La acreditación oficial es obligatoria.';
  const anos = Number(String(data.anos_trayectoria ?? '').trim());
  if (!Number.isInteger(anos) || anos < 0 || anos > 80) {
    return 'Los años de trayectoria deben ser un entero entre 0 y 80.';
  }
  const tarifa = Number(data.tarifa_hora);
  if (!Number.isFinite(tarifa) || tarifa <= 0) {
    return 'La tarifa por hora debe ser mayor que 0.';
  }
  if (!String(data.id_municipio_zona || '').trim()) return 'Selecciona un municipio para tu zona de cobertura.';
  if (!String(data.especialidades || '').trim()) return 'Indica al menos una especialidad.';
  if (!String(data.idiomas_dominados || '').trim()) return 'Indica los idiomas que dominas.';
  return null;
}

export function validateComercioForm(data, { requireKeys = true } = {}) {
  if (requireKeys) {
    if (!/^[JVEGP]-\d{8}-\d$/i.test(String(data.rif || '').trim())) {
      return 'El RIF comercial debe tener formato J-XXXXXXXX-X (ej. J-30112233-4).';
    }
    if (!String(data.razon_social || '').trim()) return 'La razón social es obligatoria.';
  }
  if (!String(data.categoria_comercial || '').trim()) return 'La categoría comercial es obligatoria.';
  const aforo = Number(String(data.aforo ?? '').trim());
  if (!Number.isInteger(aforo) || aforo < 1 || aforo > 100000) {
    return 'El aforo debe ser un entero entre 1 y 100000.';
  }
  if (!String(data.nro_permiso_sanitario || '').trim()) return 'El permiso sanitario es obligatorio.';
  if (!String(data.horario_atencion || '').trim()) return 'El horario de atención es obligatorio.';
  if (!/^\d{4}-?\d{4}-?\d{2}-?\d{10}$/.test(String(data.cuenta_bancaria || '').trim())) {
    return 'La cuenta bancaria debe tener 20 dígitos (ej. 0102-0000-00-0000000000).';
  }
  return null;
}

export function validateInstitucionForm(data, { requireKeys = true } = {}) {
  if (requireKeys) {
    if (!/^G-\d{8}-\d$/i.test(String(data.rif || '').trim())) {
      return 'El RIF institucional debe tener formato G-XXXXXXXX-X (ej. G-20001122-3).';
    }
    if (!String(data.denominacion_oficial || '').trim()) return 'La denominación oficial es obligatoria.';
  }
  if (!NIVELES_TERRITORIALES.includes(String(data.nivel_territorial || '').trim())) {
    return 'Selecciona un alcance territorial válido.';
  }
  if (!String(data.funcionario_enlace || '').trim()) return 'El funcionario de enlace es obligatorio.';
  if (!String(data.decreto_adscripcion || '').trim()) return 'El decreto de adscripción es obligatorio.';
  return null;
}

export function validateHitoForm(data) {
  if (!String(data.nombre_hito || '').trim()) return 'El nombre del hito es obligatorio.';
  if (!String(data.descripcion || '').trim()) return 'La descripción del hito es obligatoria.';
  if (!Array.isArray(data.categorias) || data.categorias.length < 1 || data.categorias.length > 3) {
    return 'Selecciona entre 1 y 3 categorías para el sitio.';
  }
  if (data.es_libre_acceso) {
    if (String(data.horario_visita || '').trim() !== '') {
      return 'Un hito de libre acceso no debe tener horario de visita asociado.';
    }
  } else {
    const match = String(data.horario_visita || '')
      .trim()
      .match(/^([01]?\d|2[0-3]):([0-5]\d)\s*-\s*([01]?\d|2[0-3]):([0-5]\d)$/);
    if (!match) return 'El horario debe tener formato HH:MM - HH:MM (ej. 09:00 - 17:00).';
    const openMins = Number(match[1]) * 60 + Number(match[2]);
    const closeMins = Number(match[3]) * 60 + Number(match[4]);
    if (closeMins <= openMins) return 'La hora de cierre debe ser mayor a la hora de apertura.';
  }
  const lat = Number(data.latitud);
  const lon = Number(data.longitud);
  const alt = Number(data.altitud);
  if (!Number.isFinite(lat) || lat < -90 || lat > 90) return 'La latitud debe estar entre -90 y 90.';
  if (!Number.isFinite(lon) || lon < -180 || lon > 180) return 'La longitud debe estar entre -180 y 180.';
  if (!Number.isFinite(alt) || alt < -50 || alt > 5500) return 'La altitud debe estar entre -50 y 5500 m.';
  return null;
}

export function validateCredencialForm(data) {
  const raw = String(data.fecha_hora_visita || '').trim();
  const parsed = new Date(raw.replace(' ', 'T'));
  if (!raw || Number.isNaN(parsed.getTime())) return 'Selecciona una fecha y hora de visita válida.';
  if (parsed.getTime() < Date.now() - 60_000) return 'La fecha y hora de visita no puede estar en el pasado.';
  const cant = Number(String(data.cant_beneficiarios ?? '').trim());
  if (!Number.isInteger(cant) || cant < 1 || cant > 50) {
    return 'La cantidad de personas debe ser un entero entre 1 y 50.';
  }
  const monto = Number(data.monto_abonado);
  if (!Number.isFinite(monto) || monto < 0) return 'El monto abonado debe ser mayor o igual a 0.';
  return null;
}
