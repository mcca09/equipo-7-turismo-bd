import crypto from 'node:crypto';
import { pool } from '../config/db.js';

const TOKEN_TTL_SECONDS = 60 * 60 * 12; // 12 horas

function getAuthSecret() {
  return process.env.AUTH_SECRET || process.env.JWT_SECRET || 'rutas_venezuela_dev_hmac_fallback_secret';
}

function toBase64Url(input) {
  return Buffer.from(input).toString('base64url');
}

function fromBase64Url(input) {
  return Buffer.from(input, 'base64url').toString('utf8');
}

/**
 * Firma un token compacto estilo JWT (HS256) usando node:crypto nativo.
 */
export function signAuthToken(user) {
  const now = Math.floor(Date.now() / 1000);
  const header = toBase64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = toBase64Url(
    JSON.stringify({
      sub: Number(user.id_usuario),
      tipo_usuario: user.tipo_usuario,
      identificador: user.identificador,
      iat: now,
      exp: now + TOKEN_TTL_SECONDS,
    })
  );
  const signingInput = `${header}.${payload}`;
  const signature = crypto
    .createHmac('sha256', getAuthSecret())
    .update(signingInput)
    .digest('base64url');

  return `${signingInput}.${signature}`;
}

export function verifyAuthToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const [header, payload, signature] = parts;
  const signingInput = `${header}.${payload}`;
  const expectedSig = crypto
    .createHmac('sha256', getAuthSecret())
    .update(signingInput)
    .digest('base64url');

  const sigBuf = Buffer.from(signature);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const decoded = JSON.parse(fromBase64Url(payload));
    const now = Math.floor(Date.now() / 1000);
    if (!decoded?.sub || !decoded?.exp || decoded.exp < now) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

async function resolveAuthenticatedUser(tokenPayload) {
  const idUsuario = Number(tokenPayload?.sub);
  if (!Number.isSafeInteger(idUsuario) || idUsuario < 1 || idUsuario > 2147483647) {
    return null;
  }

  const { rows } = await pool.query(
    `SELECT u.id_usuario,
            u.tipo_usuario,
            v.doc_tipo AS visitante_doc_tipo,
            v.doc_numero AS visitante_doc_numero,
            c.rif AS comercio_rif,
            g.nro_rtn AS guia_nro_rtn,
            g.cod_licencia AS guia_cod_licencia,
            i.rif AS institucion_rif
     FROM usuario u
     LEFT JOIN visitante v ON v.id_usuario = u.id_usuario
     LEFT JOIN comercio c ON c.id_usuario = u.id_usuario
     LEFT JOIN guia g ON g.id_usuario = u.id_usuario
     LEFT JOIN institucion i ON i.id_usuario = u.id_usuario
     WHERE u.id_usuario = $1`,
    [idUsuario]
  );

  if (rows.length === 0) return null;
  return rows[0];
}

function extractBearerToken(req) {
  const header = req.headers?.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  return header.slice(7).trim() || null;
}

/**
 * Adjunta req.user si hay un Bearer token válido, sin bloquear rutas públicas.
 */
export async function optionalAuth(req, _res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) return next();
    const decoded = verifyAuthToken(token);
    if (!decoded) return next();
    const user = await resolveAuthenticatedUser(decoded);
    if (user) req.user = user;
    return next();
  } catch (err) {
    return next(err);
  }
}

/**
 * Exige un token Bearer válido y verifica que el usuario exista en PostgreSQL.
 */
export async function requireAuth(req, res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      return res.status(401).json({
        ok: false,
        error: 'Debes iniciar sesión para realizar esta operación.',
      });
    }

    const decoded = verifyAuthToken(token);
    if (!decoded) {
      return res.status(401).json({
        ok: false,
        error: 'Tu sesión es inválida o expiró. Inicia sesión nuevamente.',
      });
    }

    const user = await resolveAuthenticatedUser(decoded);
    if (!user) {
      return res.status(401).json({
        ok: false,
        error: 'Usuario de sesión no encontrado en la base de datos.',
      });
    }

    req.user = user;
    return next();
  } catch (err) {
    return next(err);
  }
}

/**
 * Middleware RBAC que restringe el endpoint a los tipos de usuario indicados.
 */
export function requireRoles(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        ok: false,
        error: 'Debes iniciar sesión para realizar esta operación.',
      });
    }
    if (!roles.includes(req.user.tipo_usuario)) {
      return res.status(403).json({
        ok: false,
        error: `Acceso denegado: esta acción requiere perfil ${roles.join(' o ')}.`,
      });
    }
    return next();
  };
}
