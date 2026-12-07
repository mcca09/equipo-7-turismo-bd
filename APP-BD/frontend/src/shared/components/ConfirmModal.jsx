import ModalSheet from './ModalSheet.jsx';
import NavIcon from './NavIcon.jsx';

export default function ConfirmModal({
  title,
  message,
  confirmLabel = 'Confirmar',
  danger = true,
  loading = false,
  onConfirm,
  onClose,
}) {
  return (
    <ModalSheet title={title} onClose={onClose}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div className={danger ? 'alert-error' : 'card-soft'} style={{ alignItems: 'center' }}>
          <NavIcon name={danger ? 'alert' : 'shield'} size={18} />
          <span style={{ fontSize: '13.5px', lineHeight: 1.45 }}>{message}</span>
        </div>

        <div className="form-row-2">
          <button type="button" className="btn-outline" onClick={onClose} disabled={loading}>
            Cancelar
          </button>
          <button
            type="button"
            className={danger ? 'btn-danger-sm' : 'btn-primary'}
            style={danger ? { width: '100%', padding: '11px 16px', fontSize: '14px' } : undefined}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? 'Procesando...' : confirmLabel}
          </button>
        </div>
      </div>
    </ModalSheet>
  );
}
