import { handlePgError } from '../../utils/pgErrors.js';
import * as reportesService from './reportes.service.js';

export async function getCatalogos(_req, res) {
  try {
    const data = await reportesService.obtenerCatalogosReportes();
    res.json({ ok: true, data });
  } catch (err) {
    handlePgError(res, err, 'Error cargando catálogos territoriales para reportes.');
  }
}

export async function getReporteUsuarios(req, res) {
  try {
    const result = await reportesService.consultarReporteUsuarios(req.query);
    res.json(result);
  } catch (err) {
    handlePgError(res, err, 'Error generando el reporte REP-01.');
  }
}

export async function exportReporteUsuarios(req, res) {
  try {
    const result = await reportesService.consultarReporteUsuarios(req.query, { exportAll: true });
    res.json(result);
  } catch (err) {
    handlePgError(res, err, 'Error exportando el reporte REP-01.');
  }
}

export async function getReporteHitos(req, res) {
  try {
    const result = await reportesService.consultarReporteHitos(req.query);
    res.json(result);
  } catch (err) {
    handlePgError(res, err, 'Error generando el reporte REP-02.');
  }
}

export async function exportReporteHitos(req, res) {
  try {
    const result = await reportesService.consultarReporteHitos(req.query, { exportAll: true });
    res.json(result);
  } catch (err) {
    handlePgError(res, err, 'Error exportando el reporte REP-02.');
  }
}

export async function getDetalleHito(req, res) {
  try {
    const idRaw = req.params.id_hito ?? req.query.id_hito;
    const idHito = reportesService.parseOptionalIntId(idRaw, 'id_hito');
    if (!idHito) {
      return res.status(400).json({
        ok: false,
        error: 'Debes indicar un id_hito válido para consultar el detalle.',
      });
    }
    const detail = await reportesService.obtenerDetalleHitoReporte(idHito);
    if (!detail) {
      return res.status(404).json({ ok: false, error: 'Hito turístico no encontrado.' });
    }
    res.json({ ok: true, data: detail });
  } catch (err) {
    handlePgError(res, err, 'Error consultando la ficha técnica del hito.');
  }
}
