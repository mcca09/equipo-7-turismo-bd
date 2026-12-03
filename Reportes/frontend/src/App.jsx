import { useCallback, useEffect, useState } from 'react';
import { REPORT_SCREENS } from './modules/registry.js';
import { reportesApi } from './modules/territorio-hitos/api/reportesApi.js';
import NavIcon from './shared/components/NavIcon.jsx';
import Toast from './shared/components/Toast.jsx';

export default function App() {
  const [activeId, setActiveId] = useState('rep-01');
  const [catalogos, setCatalogos] = useState(null);
  const [dbStatus, setDbStatus] = useState({ ok: false, label: 'Conectando...' });
  const [refreshTick, setRefreshTick] = useState(0);
  const [toast, setToast] = useState(null);

  const notify = useCallback((message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const loadInit = useCallback(async () => {
    try {
      const [healthRes, catRes] = await Promise.all([
        reportesApi.health(),
        reportesApi.catalogos(),
      ]);
      setCatalogos(catRes.data);
      setDbStatus({
        ok: true,
        label: `${healthRes.db} (${healthRes.db_user})`,
      });
    } catch (err) {
      setDbStatus({ ok: false, label: 'Sin conexión a PostgreSQL' });
      notify(err.message, 'error');
    }
  }, [notify]);

  useEffect(() => {
    loadInit();
  }, [loadInit]);

  const handleRefreshAll = useCallback(async () => {
    await loadInit();
    setRefreshTick((prev) => prev + 1);
  }, [loadInit]);

  const activeScreen =
    REPORT_SCREENS.find((s) => s.id === activeId) || REPORT_SCREENS[0];
  const ActiveComponent = activeScreen.component;

  return (
    <div className="reports-shell">
      <header className="topbar no-print">
        <div className="topbar-inner">
          <div className="brand-box">
            <span className="brand-mark">
              <NavIcon name="pin" size={19} />
            </span>
            <div>
              <div className="brand-name">Rutas Venezuela</div>
              <div className="brand-sub">Reportes Estratégicos · Módulo Mariana Cabrera</div>
            </div>
          </div>

          <nav className="nav-tabs" aria-label="Reportes disponibles">
            {REPORT_SCREENS.map((screen) => (
              <button
                key={screen.id}
                type="button"
                className={`nav-pill-btn ${activeId === screen.id ? 'active' : ''}`}
                onClick={() => setActiveId(screen.id)}
              >
                <NavIcon name={screen.icon} size={16} />
                <span>{screen.title}</span>
              </button>
            ))}
          </nav>

          <div className="topbar-tools">
            <span className="db-badge" title="Conexión en tiempo real a PostgreSQL">
              <span className={`db-dot ${dbStatus.ok ? '' : 'err'}`} />
              <span>{dbStatus.label}</span>
            </span>
            <button
              type="button"
              className="btn-sm"
              onClick={handleRefreshAll}
              title="Refrescar catálogos y reporte activo desde PostgreSQL"
            >
              <NavIcon name="refresh" size={14} />
              <span>Refrescar</span>
            </button>
          </div>
        </div>
      </header>

      <main className="reports-stage">
        <ActiveComponent catalogos={catalogos} notify={notify} refreshTick={refreshTick} />
      </main>

      <Toast
        message={toast?.message}
        type={toast?.type}
        onClose={() => setToast(null)}
      />
    </div>
  );
}
