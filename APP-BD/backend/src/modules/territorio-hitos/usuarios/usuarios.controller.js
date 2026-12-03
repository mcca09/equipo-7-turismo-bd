import { signAuthToken } from '../../../utils/auth.js';
import { handlePgError } from '../../../utils/pgErrors.js';
import * as service from './usuarios.service.js';

export async function postLogin(req, res) {
  try {
    const user = await service.autenticarUsuario(req.body);
    const token = signAuthToken(user);
    res.json({ ok: true, data: user, token });
  } catch (err) {
    handlePgError(res, err);
  }
}

export async function getUsuarios(req, res) {
  try {
    const result = await service.listarUsuarios(req.query, req.user);
    res.json(result);
  } catch (err) {
    handlePgError(res, err);
  }
}

export async function getUsuarioById(req, res) {
  try {
    const rawId = String(req.params.id || '').trim();
    if (!/^\d+$/.test(rawId)) {
      return res.status(400).json({ ok: false, error: 'Identificador de usuario inválido.' });
    }
    const id = Number(rawId);
    if (!Number.isSafeInteger(id) || id < 1 || id > 2147483647) {
      return res.status(400).json({ ok: false, error: 'El identificador numérico está fuera de rango.' });
    }
    const user = await service.obtenerUsuario(id, req.user);
    if (!user) return res.status(404).json({ ok: false, error: 'Usuario no encontrado.' });
    res.json({ ok: true, data: user });
  } catch (err) {
    handlePgError(res, err);
  }
}

export async function postVisitante(req, res) {
  try {
    const user = await service.registrarVisitante(req.body);
    const token = signAuthToken(user);
    res.status(201).json({ ok: true, data: user, token });
  } catch (err) {
    handlePgError(res, err);
  }
}

export async function postGuia(req, res) {
  try {
    const user = await service.registrarGuia(req.body);
    const token = signAuthToken(user);
    res.status(201).json({ ok: true, data: user, token });
  } catch (err) {
    handlePgError(res, err);
  }
}

export async function postComercio(req, res) {
  try {
    const user = await service.registrarComercio(req.body);
    const token = signAuthToken(user);
    res.status(201).json({ ok: true, data: user, token });
  } catch (err) {
    handlePgError(res, err);
  }
}

export async function postInstitucion(req, res) {
  try {
    const user = await service.registrarInstitucion(req.body);
    const token = signAuthToken(user);
    res.status(201).json({ ok: true, data: user, token });
  } catch (err) {
    handlePgError(res, err);
  }
}

export async function putPerfil(req, res) {
  try {
    const rawId = String(req.params.id || '').trim();
    if (!/^\d+$/.test(rawId)) {
      return res.status(400).json({ ok: false, error: 'Identificador de usuario inválido.' });
    }
    const id = Number(rawId);
    if (!Number.isSafeInteger(id) || id < 1 || id > 2147483647) {
      return res.status(400).json({ ok: false, error: 'El identificador numérico está fuera de rango.' });
    }

    if (Number(req.user.id_usuario) !== id && req.user.tipo_usuario !== 'Institucion') {
      return res.status(403).json({
        ok: false,
        error: 'Acceso denegado: solo puedes modificar tu propio perfil.',
      });
    }

    const updated = await service.actualizarPerfil(id, req.body);
    if (!updated) return res.status(404).json({ ok: false, error: 'Usuario no encontrado.' });
    res.json({ ok: true, data: updated });
  } catch (err) {
    handlePgError(res, err);
  }
}
