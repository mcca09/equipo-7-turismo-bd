export const CATEGORIAS_RUTA = [
  'cultural',
  'historica',
  'natural',
  'gastronomica',
  'urbana',
  'patrimonial',
  'ecologica',
];

export const MODALIDADES_RUTA = [
  'A pie',
  'Bicicleta',
  'Transporte público',
  'Adaptado',
];

export const TIPOS_RUTA = ['Fija', 'Dinámica'];
export const SEVERIDADES = ['bajo', 'medio', 'crítico'];
export const ESTADOS_INCIDENCIA = ['preliminar', 'activo', 'resuelto'];
export const ESTADOS_PROMO = ['vigente', 'vencida', 'cancelada'];

export function createValidationError(message, statusCode = 400) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

export function requirePositiveInt(value, label) {
  const clean = String(value ?? '').trim();
  if (!/^\d+$/.test(clean)) {
    throw createValidationError(`${label} debe ser un entero positivo.`);
  }
  const num = Number(clean);
  if (!Number.isSafeInteger(num) || num < 1 || num > 2147483647) {
    throw createValidationError(`${label} está fuera del rango permitido.`);
  }
  return num;
}

export function optionalPositiveInt(value, label) {
  const clean = String(value ?? '').trim();
  if (!clean || clean === 'Todos' || clean === 'Todas' || clean === 'all') {
    return null;
  }
  return requirePositiveInt(clean, label);
}

export function requireText(value, label, maxLen = 255) {
  const clean = String(value ?? '').trim();
  if (!clean) {
    throw createValidationError(`${label} es obligatorio.`);
  }
  if (clean.length > maxLen) {
    throw createValidationError(`${label} excede el máximo de ${maxLen} caracteres.`);
  }
  return clean;
}

export function optionalText(value, maxLen = 255) {
  const clean = String(value ?? '').trim();
  if (!clean) return null;
  if (clean.length > maxLen) {
    throw createValidationError(`El texto excede el máximo de ${maxLen} caracteres.`);
  }
  return clean;
}

export function requirePositiveNumber(value, label) {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) {
    throw createValidationError(`${label} debe ser un número mayor a cero.`);
  }
  return num;
}

export function requireIntRange(value, min, max, label) {
  const num = Number(value);
  if (!Number.isInteger(num) || num < min || num > max) {
    throw createValidationError(`${label} debe ser un entero entre ${min} y ${max}.`);
  }
  return num;
}

export function requireIntArray(arr, label) {
  if (!Array.isArray(arr) || arr.length === 0) {
    throw createValidationError(`Debes seleccionar al menos un elemento en ${label}.`);
  }
  const unique = [];
  const seen = new Set();
  for (const item of arr) {
    const id = requirePositiveInt(item, label);
    if (!seen.has(id)) {
      seen.add(id);
      unique.push(id);
    }
  }
  return unique;
}

export function optionalIntArray(arr, label) {
  if (!Array.isArray(arr) || arr.length === 0) return [];
  return requireIntArray(arr, label);
}

export function requireCategories(arr) {
  if (!Array.isArray(arr) || arr.length === 0) {
    throw createValidationError('Debes seleccionar al menos una categoría para la ruta.');
  }
  const clean = [...new Set(arr.map((c) => String(c || '').trim().toLowerCase()).filter(Boolean))];
  if (clean.length === 0) {
    throw createValidationError('Debes seleccionar al menos una categoría válida.');
  }
  for (const cat of clean) {
    if (!CATEGORIAS_RUTA.includes(cat)) {
      throw createValidationError(`Categoría de ruta no permitida: ${cat}.`);
    }
  }
  return clean;
}
