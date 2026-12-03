import NavIcon from './NavIcon.jsx';

export default function ModalSheet({ title, subtitle = '', onClose, children }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="sheet-handle" />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', marginBottom: '14px' }}>
          <div>
            <h2 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-900)' }}>{title}</h2>
            {subtitle && (
              <p style={{ fontSize: '12.5px', color: 'var(--text-500)', marginTop: '2px' }}>{subtitle}</p>
            )}
          </div>
          <button type="button" className="icon-btn light" onClick={onClose} aria-label="Cerrar">
            <NavIcon name="close" size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
