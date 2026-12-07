import { useEffect, useState } from 'react';
import ConfirmModal from '../../../shared/components/ConfirmModal.jsx';
import NavIcon from '../../../shared/components/NavIcon.jsx';
import QrCodeSvg from '../../../shared/components/QrCodeSvg.jsx';
import { useAuth } from '../../../shared/context/AuthContext.jsx';
import { formatDateTimeVE, formatRoleLabel } from '../../../shared/utils/validators.js';
import { credencialesApi } from '../api/credencialesApi.js';
import CanjearCredencialModal from '../components/CanjearCredencialModal.jsx';

export default function CredencialQrPage({ selectedCredencial, onSelectCredencial, onNavigate, notify }) {
  const { user } = useAuth();
  const isInstitucion = user?.tipo_usuario === 'Institucion';
  const isValidator = user?.tipo_usuario === 'Comercio' || user?.tipo_usuario === 'Guia';

  const [cred, setCred] = useState(selectedCredencial);
  const [showCanjear, setShowCanjear] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    if (!user) {
      setCred(null);
      return;
    }
    if (selectedCredencial?.cod_verificacion) {
      credencialesApi.detalle(selectedCredencial.cod_verificacion).then((r) => setCred(r.data)).catch(() => {});
    } else {
      credencialesApi.listar({ limit: 1, page: 1 }).then((r) => {
        if (r.data[0]) {
          setCred(r.data[0]);
          onSelectCredencial(r.data[0]);
        }
      }).catch(() => {});
    }
  }, [user?.id_usuario, selectedCredencial?.cod_verificacion]);

  if (!user) return null;

  if (!cred) {
    return (
      <div className="page-pad">
        <div className="card" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-500)' }}>
          No hay ninguna credencial seleccionada o disponible todavía.
        </div>
      </div>
    );
  }

  const isOwnerVisitante =
    user.tipo_usuario === 'Visitante' && Number(cred.id_visitante) === Number(user.id_usuario);
  const canCancel = cred.estado === 'emitido' && (isInstitucion || isOwnerVisitante);

  const executeCancelar = async () => {
    setCancelling(true);
    try {
      const res = await credencialesApi.cancelar(cred.cod_verificacion);
      setCred(res.data);
      onSelectCredencial(res.data);
      setConfirmCancel(false);
      notify(`Pase ${cred.cod_verificacion} anulado.`);
    } catch (err) {
      notify(err.message, 'error');
      setConfirmCancel(false);
    } finally {
      setCancelling(false);
    }
  };

  const pillClass =
    cred.estado === 'emitido' ? 'pill-amber' : cred.estado === 'canjeado' ? 'pill-green' : cred.estado === 'cancelado' ? 'pill-red' : 'pill-gray';

  const statusText =
    cred.estado === 'emitido'
      ? 'Listo para presentar al llegar'
      : cred.estado === 'canjeado'
      ? 'Pase validado y canjeado'
      : cred.estado === 'cancelado'
      ? 'Pase anulado'
      : 'Pase vencido';

  return (
    <div className="page-pad">
      <div className="qr-ticket-wrap" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <div className="no-print" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
          <button type="button" className="btn-sm" onClick={() => onNavigate('credenciales')}>
            <NavIcon name="back" size={16} />
            <span>Volver a boletos</span>
          </button>
          <span className="eyebrow">Pase de acceso digital</span>
        </div>

        <div className="qr-ticket-card">
          <div style={{ textAlign: 'center' }}>
            <div className="eyebrow" style={{ color: 'var(--green-800)' }}>Rutas Venezuela</div>
            <h1 style={{ fontSize: '21px', fontWeight: 800, margin: '4px 0 10px' }}>
              {isOwnerVisitante ? 'Tu entrada digital' : 'Pase de acceso digital'}
            </h1>

            <div className={`pill ${pillClass}`} style={{ marginBottom: '16px' }}>
              <NavIcon name={cred.estado === 'canjeado' ? 'check' : 'clock'} size={14} />
              <span>{statusText}</span>
            </div>

            <div>
              <QrCodeSvg seedText={cred.cod_verificacion} size={172} />
            </div>

            <div style={{ fontSize: '20px', fontWeight: 800, letterSpacing: '1.5px', color: 'var(--green-900)', marginTop: '10px' }}>
              {cred.cod_verificacion}
            </div>
            <div style={{ fontSize: '12.5px', color: 'var(--text-500)', marginTop: '2px' }}>
              Muestra este código al guía o comercio autorizado al ingresar
            </div>
          </div>

          <div className="ticket-divider" />

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '13.5px' }}>
            <div>
              <div style={{ fontSize: '11.5px', color: 'var(--text-500)' }}>Destino turístico</div>
              <div style={{ fontSize: '17px', fontWeight: 700, color: 'var(--text-900)' }}>{cred.nombre_hito}</div>
              <div style={{ fontSize: '12.5px', color: 'var(--text-500)' }}>
                {cred.hito_parroquia}, {cred.hito_municipio} ({cred.hito_estado})
              </div>
            </div>

            <div className="form-row-2">
              <div>
                <div style={{ fontSize: '11.5px', color: 'var(--text-500)' }}>Visitante titular</div>
                <div style={{ fontWeight: 700 }}>{cred.visitante_nombre}</div>
                <div style={{ fontSize: '12px', color: 'var(--text-500)' }}>{cred.visitante_documento}</div>
              </div>
              <div>
                <div style={{ fontSize: '11.5px', color: 'var(--text-500)' }}>Fecha y hora programada</div>
                <div style={{ fontWeight: 700 }}>{formatDateTimeVE(cred.fecha_hora_visita)}</div>
              </div>
            </div>

            <div className="form-row-2">
              <div>
                <div style={{ fontSize: '11.5px', color: 'var(--text-500)' }}>Personas incluidas</div>
                <div style={{ fontWeight: 700 }}>{cred.cant_beneficiarios} persona(s)</div>
              </div>
              <div>
                <div style={{ fontSize: '11.5px', color: 'var(--text-500)' }}>Monto abonado</div>
                <div style={{ fontWeight: 800, color: 'var(--green-800)' }}>{Number(cred.monto_abonado).toFixed(2)} VES</div>
              </div>
            </div>

            <div className="card-soft" style={{ padding: '10px 12px' }}>
              <div style={{ fontSize: '11.5px', color: 'var(--text-500)' }}>
                Validación ({cred.tipo_validador ? formatRoleLabel(cred.tipo_validador) : 'Pendiente'})
              </div>
              <div style={{ fontWeight: 700, fontSize: '13.5px' }}>
                {cred.validador_nombre || 'Sin canjear todavía'}
              </div>
            </div>
          </div>
        </div>

        <div className="card no-print" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {cred.estado === 'emitido' && (isValidator || canCancel) && (
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              {isValidator && (
                <button type="button" className="btn-primary" style={{ flex: 1 }} onClick={() => setShowCanjear(true)}>
                  <NavIcon name="check" size={17} />
                  <span>Validar y canjear</span>
                </button>
              )}
              {canCancel && (
                <button type="button" className="btn-outline" style={{ flex: 1 }} onClick={() => setConfirmCancel(true)}>
                  <NavIcon name="close" size={17} />
                  <span>Anular pase</span>
                </button>
              )}
            </div>
          )}
          <button type="button" className="btn-outline" onClick={() => window.print()}>
            <NavIcon name="printer" size={17} />
            <span>Imprimir o guardar en PDF</span>
          </button>
        </div>
      </div>

      {showCanjear && (
        <CanjearCredencialModal
          credencial={cred}
          onClose={() => setShowCanjear(false)}
          notify={notify}
          onRedeemed={(updated) => {
            setShowCanjear(false);
            setCred(updated);
            onSelectCredencial(updated);
          }}
        />
      )}

      {confirmCancel && (
        <ConfirmModal
          title={`Anular pase ${cred.cod_verificacion}`}
          message={`¿Seguro que deseas anular esta credencial para "${cred.nombre_hito}"?`}
          confirmLabel="Sí, anular"
          loading={cancelling}
          onConfirm={executeCancelar}
          onClose={() => setConfirmCancel(false)}
        />
      )}
    </div>
  );
}
