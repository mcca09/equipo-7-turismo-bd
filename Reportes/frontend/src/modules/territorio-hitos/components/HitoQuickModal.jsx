import NavIcon from '../../../shared/components/NavIcon.jsx';
import { formatCategoryLabel, getStatusClass } from '../../../shared/utils/formatters.js';

export default function HitoQuickModal({ hito, loading, onClose }) {
  if (!hito && !loading) return null;

  return (
    <div className="modal-backdrop no-print" onClick={onClose}>
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-label="Ficha Técnica de Hito Turístico"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: '12px',
            marginBottom: '12px',
          }}
        >
          <div>
            <div className="eyebrow" style={{ color: 'var(--green-800)', marginBottom: '4px' }}>
              Ficha Técnica de Hito Turístico
            </div>
            <h2 style={{ fontSize: '20px', fontWeight: 800, color: 'var(--text-900)' }}>
              {loading ? 'Cargando hito...' : hito?.nombre_hito}
            </h2>
            {!loading && hito && (
              <p style={{ fontSize: '12.5px', color: 'var(--text-500)', marginTop: '3px' }}>
                Parroquia {hito.nombre_parroquia} · Municipio {hito.nombre_municipio}, {hito.nombre_estado}
              </p>
            )}
          </div>
          <button
            type="button"
            className="btn-sm"
            style={{ padding: '6px 8px' }}
            onClick={onClose}
            aria-label="Cerrar ficha"
          >
            <NavIcon name="close" size={16} />
          </button>
        </div>

        {loading ? (
          <p style={{ fontSize: '13.5px', color: 'var(--text-500)', padding: '16px 0' }}>
            Consultando vw_ficha_tecnica_hitos en PostgreSQL...
          </p>
        ) : (
          hito && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
                <span className={`status-indicator ${getStatusClass(hito.estado_operativo)}`}>
                  <span className="status-square" />
                  <span>{hito.estado_operativo}</span>
                </span>
                <span style={{ color: 'var(--text-400)' }}>·</span>
                <span style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--green-800)' }}>
                  {formatCategoryLabel(hito.categorias)}
                </span>
              </div>

              <p style={{ fontSize: '13.5px', color: 'var(--text-700)', lineHeight: 1.55 }}>
                {hito.descripcion}
              </p>

              <div className="coords-box">
                <div>
                  <div style={{ fontSize: '11px', color: 'var(--text-500)' }}>Latitud</div>
                  <div style={{ fontSize: '14px', fontWeight: 700 }}>{hito.latitud}</div>
                </div>
                <div>
                  <div style={{ fontSize: '11px', color: 'var(--text-500)' }}>Longitud</div>
                  <div style={{ fontSize: '14px', fontWeight: 700 }}>{hito.longitud}</div>
                </div>
                <div>
                  <div style={{ fontSize: '11px', color: 'var(--text-500)' }}>Altitud</div>
                  <div style={{ fontSize: '14px', fontWeight: 700 }}>
                    {hito.altitud} <span style={{ whiteSpace: 'nowrap' }}>m s. n. m.</span>
                  </div>
                </div>
              </div>

              <div className="kpi-strip">
                <div className="kpi-card">
                  <div className="kpi-label">Horario autorizado</div>
                  <div style={{ fontSize: '14px', fontWeight: 700, marginTop: '3px' }}>
                    {hito.horario_visita}
                  </div>
                </div>
                <div className="kpi-card highlight">
                  <div className="kpi-label">Credenciales</div>
                  <div style={{ fontSize: '14px', fontWeight: 700, marginTop: '3px' }}>
                    {hito.total_credenciales_emitidas} emitidas · {hito.total_credenciales_canjeadas} canjeadas
                  </div>
                </div>
              </div>

              <button type="button" className="btn-primary" onClick={onClose}>
                Cerrar ficha
              </button>
            </div>
          )
        )}
      </div>
    </div>
  );
}
