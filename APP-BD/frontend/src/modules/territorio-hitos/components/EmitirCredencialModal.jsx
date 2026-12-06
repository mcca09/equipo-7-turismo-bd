import { useEffect, useState } from 'react';
import ModalSheet from '../../../shared/components/ModalSheet.jsx';
import NavIcon from '../../../shared/components/NavIcon.jsx';
import { useAuth } from '../../../shared/context/AuthContext.jsx';
import {
  getDefaultTomorrowDateTime,
  getMinLocalDateTime,
  normalizeVisitTimestamp,
  validateCredencialForm,
} from '../../../shared/utils/validators.js';
import { credencialesApi } from '../api/credencialesApi.js';

export default function EmitirCredencialModal({ preselectedHito = null, onClose, onCreated, notify }) {
  const { user } = useAuth();
  const isVisitante = user?.tipo_usuario === 'Visitante';

  const [visitantes, setVisitantes] = useState([]);
  const [hitosDisponibles, setHitosDisponibles] = useState([]);

  const preselectedId = preselectedHito?.id_hito ? String(preselectedHito.id_hito) : '';
  const preselectedUnavailable = preselectedHito && preselectedHito.estado_operativo !== 'Disponible';
  const preselectedFree = !preselectedUnavailable && Boolean(preselectedHito?.es_libre_acceso);

  const [form, setForm] = useState({
    id_visitante: isVisitante ? String(user.id_usuario) : '',
    id_hito: preselectedUnavailable ? '' : preselectedId,
    fecha_hora_visita: getDefaultTomorrowDateTime(),
    cant_beneficiarios: 2,
    monto_abonado: preselectedFree ? 0 : 100,
  });

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const minDateTime = getMinLocalDateTime();

  useEffect(() => {
    credencialesApi.catalogos().then((res) => {
      const disponibles = res.data.hitos.filter((h) => h.estado_operativo === 'Disponible');
      setVisitantes(res.data.visitantes);
      setHitosDisponibles(disponibles);
      setForm((prev) => {
        const nextHitoId = prev.id_hito || String(disponibles[0]?.id_hito || '');
        const hitoObj = disponibles.find((h) => String(h.id_hito) === nextHitoId);
        return {
          ...prev,
          id_visitante: isVisitante ? String(user.id_usuario) : (prev.id_visitante || String(res.data.visitantes[0]?.id_usuario || '')),
          id_hito: nextHitoId,
          monto_abonado: hitoObj?.es_libre_acceso ? 0 : prev.monto_abonado,
        };
      });
    }).catch((err) => setErrorMsg(err.message));
  }, [isVisitante, user?.id_usuario]);

  const handleHitoChange = (nextHitoId) => {
    const hitoObj = hitosDisponibles.find((h) => String(h.id_hito) === nextHitoId);
    setForm((prev) => ({
      ...prev,
      id_hito: nextHitoId,
      monto_abonado: hitoObj?.es_libre_acceso ? 0 : (Number(prev.monto_abonado) === 0 ? 100 : prev.monto_abonado),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!form.id_hito || (!isVisitante && !form.id_visitante)) {
      setErrorMsg('Selecciona un visitante y un hito turístico disponible.');
      return;
    }

    const validationErr = validateCredencialForm(form);
    if (validationErr) {
      setErrorMsg(validationErr);
      return;
    }

    const hitoSeleccionado = hitosDisponibles.find((h) => String(h.id_hito) === String(form.id_hito));
    if (!hitoSeleccionado || hitoSeleccionado.estado_operativo !== 'Disponible') {
      setErrorMsg('El destino seleccionado no está disponible para emitir credenciales.');
      return;
    }

    if (!hitoSeleccionado.es_libre_acceso && hitoSeleccionado.horario_visita) {
      const range = String(hitoSeleccionado.horario_visita).match(/(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})/);
      const timePart = String(form.fecha_hora_visita || '').slice(11, 16);
      if (range && timePart) {
        const toMins = (hhmm) => {
          const [hh, mm] = hhmm.split(':').map(Number);
          return hh * 60 + mm;
        };
        const visitMins = toMins(timePart);
        if (visitMins < toMins(range[1]) || visitMins > toMins(range[2])) {
          setErrorMsg(
            `La hora de visita (${timePart}) está fuera del horario autorizado de "${hitoSeleccionado.nombre_hito}" (${range[1]} - ${range[2]}).`
          );
          return;
        }
      }
    }

    setSaving(true);
    try {
      const res = await credencialesApi.emitir({
        id_visitante: isVisitante ? Number(user.id_usuario) : Number(form.id_visitante),
        id_hito: Number(form.id_hito),
        fecha_hora_visita: normalizeVisitTimestamp(form.fecha_hora_visita),
        cant_beneficiarios: Number(form.cant_beneficiarios),
        monto_abonado: Number(form.monto_abonado),
      });
      notify(`¡Listo! Se generó tu pase digital ${res.data.cod_verificacion}.`);
      onCreated(res.data);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalSheet
      title="Emitir credencial digital"
      subtitle="Reserva tu fecha de visita y genera un código QR único."
      onClose={onClose}
    >
      <form onSubmit={handleSubmit}>
        {preselectedUnavailable && (
          <div className="alert-error" style={{ marginBottom: '12px' }}>
            <NavIcon name="alert" size={18} />
            <span>
              "{preselectedHito.nombre_hito}" está en estado "{preselectedHito.estado_operativo}". Elige otro destino disponible para emitir el pase.
            </span>
          </div>
        )}

        {hitosDisponibles.length === 0 && (
          <div className="alert-error" style={{ marginBottom: '12px' }}>
            <NavIcon name="alert" size={18} />
            <span>
              No hay hitos turísticos con estado "Disponible" en este momento para emitir credenciales.
            </span>
          </div>
        )}

        {errorMsg && (
          <div className="alert-error" style={{ marginBottom: '12px' }}>
            <NavIcon name="alert" size={18} />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="form-group">
          <label className="form-label">Visitante titular</label>
          {isVisitante ? (
            <div className="card-soft" style={{ padding: '10px 13px', fontSize: '13.5px', fontWeight: 600 }}>
              {user.nombre_mostrar} ({user.identificador})
            </div>
          ) : (
            <select
              className="form-select"
              value={form.id_visitante}
              onChange={(e) => setForm({ ...form, id_visitante: e.target.value })}
            >
              {visitantes.map((v) => (
                <option key={v.id_usuario} value={v.id_usuario}>
                  {v.nombres} {v.apellidos} ({v.documento})
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="form-group">
          <label className="form-label">Destino turístico disponible</label>
          <select
            className="form-select"
            value={form.id_hito}
            onChange={(e) => handleHitoChange(e.target.value)}
            disabled={hitosDisponibles.length === 0}
          >
            {hitosDisponibles.length === 0 ? (
              <option value="">No hay hitos disponibles en este momento</option>
            ) : (
              hitosDisponibles.map((h) => (
                <option key={h.id_hito} value={String(h.id_hito)}>
                  {h.nombre_hito} ({h.nombre_municipio}, {h.nombre_estado}) · {h.es_libre_acceso ? 'Libre acceso' : h.horario_visita}
                </option>
              ))
            )}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Fecha y hora de visita</label>
          <input
            type="datetime-local"
            className="form-input"
            required
            min={minDateTime}
            value={form.fecha_hora_visita}
            onChange={(e) => setForm({ ...form, fecha_hora_visita: e.target.value })}
          />
          <p className="form-hint">Debe coincidir con el horario de atención del sitio.</p>
        </div>

        <div className="form-row-2">
          <div className="form-group">
            <label className="form-label">Personas incluidas</label>
            <input
              type="number"
              min="1"
              max="50"
              className="form-input"
              required
              value={form.cant_beneficiarios}
              onChange={(e) => setForm({ ...form, cant_beneficiarios: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Monto abonado (VES)</label>
            <input
              type="number"
              step="0.01"
              min="0"
              className="form-input"
              required
              value={form.monto_abonado}
              onChange={(e) => setForm({ ...form, monto_abonado: e.target.value })}
            />
          </div>
        </div>

        <div className="form-row-2">
          <button type="button" className="btn-outline" onClick={onClose}>Cancelar</button>
          <button type="submit" className="btn-primary" disabled={saving || hitosDisponibles.length === 0}>
            {saving ? 'Generando...' : 'Generar pase QR'}
          </button>
        </div>
      </form>
    </ModalSheet>
  );
}
