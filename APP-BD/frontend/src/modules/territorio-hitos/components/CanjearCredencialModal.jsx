import { useState } from 'react';
import ModalSheet from '../../../shared/components/ModalSheet.jsx';
import NavIcon from '../../../shared/components/NavIcon.jsx';
import { useAuth } from '../../../shared/context/AuthContext.jsx';
import { formatRoleLabel } from '../../../shared/utils/validators.js';
import { credencialesApi } from '../api/credencialesApi.js';

export default function CanjearCredencialModal({ credencial, onClose, onRedeemed, notify }) {
  const { user } = useAuth();
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSaving(true);
    try {
      const res = await credencialesApi.canjear(credencial.cod_verificacion, {});
      notify(`Pase ${credencial.cod_verificacion} canjeado con éxito.`);
      onRedeemed(res.data);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalSheet
      title={`Validar pase ${credencial.cod_verificacion}`}
      subtitle={`${credencial.nombre_hito} · ${credencial.hito_horario_visita}`}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit}>
        {errorMsg && (
          <div className="alert-error" style={{ marginBottom: '12px' }}>
            <NavIcon name="alert" size={18} />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="card-soft" style={{ marginBottom: '14px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <div className="eyebrow">Validación autenticada</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', fontWeight: 700 }}>
            <NavIcon name={user?.tipo_usuario === 'Comercio' ? 'store' : 'map'} size={18} />
            <span>{user?.nombre_mostrar}</span>
          </div>
          <div style={{ fontSize: '12.5px', color: 'var(--text-500)' }}>
            {formatRoleLabel(user?.tipo_usuario)} · {user?.identificador}
          </div>
        </div>

        <p style={{ fontSize: '13px', color: 'var(--text-700)', marginBottom: '16px', lineHeight: 1.5 }}>
          Al confirmar, esta credencial quedará registrada como <strong>canjeada</strong> a nombre de tu perfil autorizado y no podrá volver a utilizarse.
        </p>

        <div className="form-row-2">
          <button type="button" className="btn-outline" onClick={onClose}>Cancelar</button>
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? 'Validando...' : 'Confirmar canje'}
          </button>
        </div>
      </form>
    </ModalSheet>
  );
}
