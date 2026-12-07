import { handlePgError } from '../../../utils/pgErrors.js';
import * as service from './credenciales.service.js';

export async function getCredenciales(req, res) {
  try {
    const query = { ...req.query };
    if (req.user.tipo_usuario === 'Visitante') {
      query.id_visitante = req.user.id_usuario;
    }
    const result = await service.listarCredenciales(query, req.user);
    res.json(result);
  } catch (err) {
    handlePgError(res, err);
  }
}

export async function getCredencialesCursor(req, res) {
  try {
    const rawId = String(req.params.idVisitante || '').trim();
    if (!/^\d+$/.test(rawId)) {
      return res.status(400).json({ ok: false, error: 'Identificador de visitante inválido.' });
    }
    const idVisitante = Number(rawId);
    if (!Number.isSafeInteger(idVisitante) || idVisitante < 1 || idVisitante > 2147483647) {
      return res.status(400).json({ ok: false, error: 'El identificador numérico está fuera de rango.' });
    }

    if (req.user.tipo_usuario === 'Visitante' && idVisitante !== Number(req.user.id_usuario)) {
      return res.status(403).json({
        ok: false,
        error: 'Acceso denegado: solo puedes consultar tus propias credenciales.',
      });
    }

    const rows = await service.listarCredencialesPorCursor(idVisitante, req.query.estado);
    res.json({ ok: true, data: rows, source: 'fn_cursor_credenciales_visitante' });
  } catch (err) {
    handlePgError(res, err);
  }
}

export async function getCatalogos(req, res) {
  try {
    const data = await service.listarCatalogosCredencial(req.user);
    res.json({ ok: true, data });
  } catch (err) {
    handlePgError(res, err);
  }
}

export async function getCredencialByCodigo(req, res) {
  try {
    const cred = await service.obtenerDetalleCredencial(req.params.cod);
    if (!cred) return res.status(404).json({ ok: false, error: 'Credencial no encontrada.' });

    if (req.user.tipo_usuario === 'Visitante' && Number(cred.id_visitante) !== Number(req.user.id_usuario)) {
      return res.status(403).json({
        ok: false,
        error: 'Acceso denegado: no puedes consultar credenciales de otro visitante.',
      });
    }

    if (req.user.tipo_usuario === 'Comercio') {
      const allowed =
        cred.estado === 'emitido' ||
        (cred.estado === 'canjeado' && Number(cred.id_comercio) === Number(req.user.id_usuario));
      if (!allowed) {
        return res.status(403).json({
          ok: false,
          error: 'Acceso denegado: solo puedes ver pases pendientes por validar o canjeados por tu comercio.',
        });
      }
    }

    if (req.user.tipo_usuario === 'Guia') {
      const allowed =
        cred.estado === 'emitido' ||
        (cred.estado === 'canjeado' && Number(cred.id_guia) === Number(req.user.id_usuario));
      if (!allowed) {
        return res.status(403).json({
          ok: false,
          error: 'Acceso denegado: solo puedes ver pases pendientes por validar o canjeados por tu perfil.',
        });
      }
    }

    res.json({ ok: true, data: cred });
  } catch (err) {
    handlePgError(res, err);
  }
}

export async function postCredencial(req, res) {
  try {
    const payload = { ...req.body };
    if (req.user.tipo_usuario === 'Visitante') {
      payload.id_visitante = req.user.id_usuario;
    }
    const created = await service.emitirCredencial(payload);
    res.status(201).json({ ok: true, data: created });
  } catch (err) {
    handlePgError(res, err);
  }
}

export async function postCanjearCredencial(req, res) {
  try {
    const idUsuario = Number(req.user.id_usuario);
    const validatorPayload =
      req.user.tipo_usuario === 'Comercio'
        ? { tipo_validador: 'Comercio', id_comercio: idUsuario, id_guia: null }
        : { tipo_validador: 'Guia', id_comercio: null, id_guia: idUsuario };

    const updated = await service.canjearCredencial(req.params.cod, validatorPayload);
    res.json({ ok: true, data: updated });
  } catch (err) {
    handlePgError(res, err);
  }
}

export async function patchCancelarCredencial(req, res) {
  try {
    const current = await service.obtenerDetalleCredencial(req.params.cod);
    if (!current) return res.status(404).json({ ok: false, error: 'Credencial no encontrada.' });

    if (req.user.tipo_usuario === 'Visitante' && Number(current.id_visitante) !== Number(req.user.id_usuario)) {
      return res.status(403).json({
        ok: false,
        error: 'Acceso denegado: solo puedes anular tus propias credenciales.',
      });
    }

    const updated = await service.cancelarCredencial(req.params.cod);
    res.json({ ok: true, data: updated });
  } catch (err) {
    handlePgError(res, err);
  }
}

export async function postVencerExpiradas(req, res) {
  try {
    const result = await service.vencerExpiradasConCursor();
    res.json({ ok: true, data: result });
  } catch (err) {
    handlePgError(res, err);
  }
}
