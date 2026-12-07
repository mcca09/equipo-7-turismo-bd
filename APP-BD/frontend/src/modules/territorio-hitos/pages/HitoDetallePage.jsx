import { useEffect, useState } from 'react';
import ConfirmModal from '../../../shared/components/ConfirmModal.jsx';
import NavIcon from '../../../shared/components/NavIcon.jsx';
import { useAuth } from '../../../shared/context/AuthContext.jsx';
import { formatCategoryLabel } from '../../../shared/utils/validators.js';
import { hitosApi } from '../api/hitosApi.js';
import EmitirCredencialModal from '../components/EmitirCredencialModal.jsx';
import HitoFormModal from '../components/HitoFormModal.jsx';

function statusPillClass(estado) {
  if (estado === 'Disponible') return 'pill-green';
  if (estado === 'En restauración') return 'pill-amber';
  if (estado === 'Clausurado temporalmente') return 'pill-red';
  return 'pill-gray';
}

export default function HitoDetallePage({ selectedHito, onSelectHito, onNavigate, onSelectCredencial, notify }) {
  const { user } = useAuth();
  const isInstitucion = user?.tipo_usuario === 'Institucion';
  const canEmitir = user?.tipo_usuario === 'Visitante' || isInstitucion;

  const [hito, setHito] = useState(selectedHito);
  const [showEdit, setShowEdit] = useState(false);
  const [showEmitir, setShowEmitir] = useState(false);
  const [confirmMode, setConfirmMode] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (selectedHito?.id_hito) {
      hitosApi.detalle(selectedHito.id_hito).then((res) => setHito(res.data)).catch(() => setHito(selectedHito));
    } else {
      hitosApi.listar({ limit: 1, page: 1 }).then((res) => {
        if (res.data[0]?.id_hito) {
          hitosApi.detalle(res.data[0].id_hito).then((det) => {
            setHito(det.data);
            onSelectHito(det.data);
          });
        }
      }).catch(() => {});
    }
  }, [selectedHito?.id_hito]);

  if (!hito) {
    return (
      <div className="page-pad">
        <div className="card" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-500)' }}>
          Cargando información del destino...
        </div>
      </div>
    );
  }

  const executeDelete = async () => {
    if (!confirmMode) return;
    setDeleting(true);
    try {
      await hitosApi.eliminar(hito.id_hito, confirmMode);
      notify(confirmMode === 'logico' ? 'El destino fue marcado como cerrado.' : 'Destino eliminado correctamente.');
      setConfirmMode(null);
      onSelectHito(null);
      onNavigate('hitos');
    } catch (err) {
      notify(err.message, 'error');
      setConfirmMode(null);
    } finally {
      setDeleting(false);
    }
  };

  const hitoDisponible = hito.estado_operativo === 'Disponible';
  const hitoCerrado = hito.estado_operativo === 'Cerrado permanentemente';

  return (
    <div className="page-pad">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
        <button type="button" className="btn-sm" onClick={() => onNavigate('hitos')}>
          <NavIcon name="back" size={16} />
          <span>Volver al catálogo</span>
        </button>

        {isInstitucion && (
          <button type="button" className="btn-sm" onClick={() => setShowEdit(true)}>
            <NavIcon name="edit" size={15} />
            <span>Editar información</span>
          </button>
        )}
      </div>

      <div
        className="card"
        style={{
          background: 'linear-gradient(135deg, var(--green-900) 0%, var(--green-700) 100%)',
          color: '#fff',
          border: 'none',
          padding: '20px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '12px' }}>
          <span className="pill" style={{ background: 'rgba(255,255,255,0.16)', color: '#fff' }}>
            {formatCategoryLabel(hito.categorias)}
          </span>
          <span className={`pill ${statusPillClass(hito.estado_operativo)}`}>{hito.estado_operativo}</span>
        </div>

        <h1 style={{ fontSize: '22px', fontWeight: 800, lineHeight: 1.2 }}>{hito.nombre_hito}</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '6px', fontSize: '13px', color: 'rgba(255,255,255,0.85)' }}>
          <NavIcon name="pin" size={15} />
          <span>{hito.nombre_parroquia}, Municipio {hito.nombre_municipio}, Estado {hito.nombre_estado}</span>
        </div>

        <p style={{ fontSize: '14px', lineHeight: 1.6, color: 'rgba(255,255,255,0.94)', marginTop: '12px' }}>
          {hito.descripcion}
        </p>
      </div>

      <div className="stats-strip">
        <div className="stat-card">
          <span className="stat-icon"><NavIcon name="clock" size={19} /></span>
          <div>
            <div className="stat-value" style={{ fontSize: '15.5px' }}>{hito.horario_visita}</div>
            <div className="stat-label">Horario de visita</div>
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-icon"><NavIcon name="mountain" size={19} /></span>
          <div>
            <div className="stat-value" style={{ fontSize: '15.5px' }}>
              {hito.altitud} <span style={{ whiteSpace: 'nowrap' }}>m s. n. m.</span>
            </div>
            <div className="stat-label">Altitud</div>
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-icon"><NavIcon name="ticket" size={19} /></span>
          <div>
            <div className="stat-value" style={{ fontSize: '15.5px' }}>
              {hito.total_credenciales_emitidas} emitidas · {hito.total_credenciales_canjeadas} canjeadas
            </div>
            <div className="stat-label">Credenciales registradas</div>
          </div>
        </div>
      </div>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <NavIcon name="compass" size={18} />
            <h2 style={{ fontSize: '15.5px', fontWeight: 700 }}>Ubicación geográfica</h2>
          </div>
          <span className="pill pill-green">Coordenadas</span>
        </div>

        <div className="coords-box">
          <div>
            <div className="coord-label">Latitud</div>
            <div className="coord-val">{hito.latitud}</div>
          </div>
          <div>
            <div className="coord-label">Longitud</div>
            <div className="coord-val">{hito.longitud}</div>
          </div>
          <div>
            <div className="coord-label">Altitud</div>
            <div className="coord-val">{hito.altitud} m</div>
          </div>
        </div>
      </div>

      {canEmitir && (
        <button
          type="button"
          className="btn-primary"
          disabled={!hitoDisponible}
          onClick={() => setShowEmitir(true)}
        >
          <NavIcon name="ticket" size={18} />
          <span>
            {hitoDisponible
              ? 'Emitir credencial digital'
              : `No disponible para emitir (${hito.estado_operativo})`}
          </span>
        </button>
      )}

      {isInstitucion && (
        <div className="card" style={{ background: '#fcfdfd' }}>
          <div className="eyebrow" style={{ marginBottom: '8px' }}>Administración del destino</div>
          <div className={hitoCerrado ? '' : 'form-row-2'}>
            {!hitoCerrado && (
              <button type="button" className="btn-outline" onClick={() => setConfirmMode('logico')}>
                <span>Cerrar permanentemente</span>
              </button>
            )}
            <button
              type="button"
              className="btn-danger-sm"
              style={{ padding: '10px 14px', fontSize: '13.5px', width: hitoCerrado ? '100%' : 'auto' }}
              onClick={() => setConfirmMode('fisico')}
            >
              <NavIcon name="trash" size={15} />
              <span>Eliminar registro</span>
            </button>
          </div>
        </div>
      )}

      {showEdit && (
        <HitoFormModal
          initialHito={hito}
          onClose={() => setShowEdit(false)}
          notify={notify}
          onSaved={(updated) => {
            setShowEdit(false);
            setHito(updated);
            onSelectHito(updated);
          }}
        />
      )}

      {showEmitir && (
        <EmitirCredencialModal
          preselectedHito={hito}
          onClose={() => setShowEmitir(false)}
          notify={notify}
          onCreated={(cred) => {
            setShowEmitir(false);
            onSelectCredencial(cred);
            onNavigate('credencial-qr');
          }}
        />
      )}

      {confirmMode && (
        <ConfirmModal
          title={confirmMode === 'logico' ? 'Cerrar hito permanentemente' : 'Eliminar hito turístico'}
          message={
            confirmMode === 'logico'
              ? `¿Confirmas cambiar el estado de "${hito.nombre_hito}" a "Cerrado permanentemente"? No se permitirá si aún posee credenciales emitidas activas.`
              : Number(hito.total_credenciales_emitidas || 0) > 0
                ? `"${hito.nombre_hito}" tiene ${hito.total_credenciales_emitidas} credencial(es) vinculada(s) en la base de datos. Solo puedes eliminarlo físicamente si no tiene historial ni pases emitidos; en caso contrario usa "Cerrar permanentemente".`
                : `¿Confirmas eliminar definitivamente "${hito.nombre_hito}"? Solo procede si no posee credenciales activas ni historial de pases.`
          }
          confirmLabel={confirmMode === 'logico' ? 'Sí, cerrar destino' : 'Sí, eliminar'}
          loading={deleting}
          onConfirm={executeDelete}
          onClose={() => setConfirmMode(null)}
        />
      )}
    </div>
  );
}
