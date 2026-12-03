import NavIcon from './NavIcon.jsx';

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'RV';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export default function PhoneShell({
  currentScreen,
  onNavigate,
  wideMode = false,
  onToggleWide,
  bottomTabs = [],
  user,
  children,
}) {
  const isMobileFrame = !wideMode;

  return (
    <div className={`app-shell ${isMobileFrame ? 'mobile-preview' : 'wide-mode'}`}>
      <header className="topbar no-print">
        <div className="topbar-inner">
          <button type="button" className="brand-btn" onClick={() => onNavigate(user ? 'hitos' : 'login')}>
            <span className="brand-mark">
              <NavIcon name="compass" size={20} />
            </span>
            <div>
              <div className="brand-name">Rutas Venezuela</div>
              <div className="brand-tagline">Turismo, territorio y pases digitales</div>
            </div>
          </button>

          {bottomTabs.length > 0 && (
            <nav className="desktop-nav" aria-label="Navegación principal">
              {bottomTabs.map((tab) => {
                const isActive =
                  currentScreen === tab.id ||
                  (tab.id === 'hitos' && currentScreen === 'hito-detalle') ||
                  (tab.id === 'credenciales' && currentScreen === 'credencial-qr') ||
                  (tab.id === 'profile' && (currentScreen === 'login' || currentScreen === 'register'));
                return (
                  <button
                    key={tab.id}
                    type="button"
                    className={`desktop-nav-btn ${isActive ? 'active' : ''}`}
                    onClick={() => onNavigate(tab.id)}
                  >
                    <NavIcon name={tab.icon} size={18} />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </nav>
          )}

          <div className="topbar-actions">
            {onToggleWide && (
              <button
                type="button"
                className="layout-toggle-btn"
                onClick={onToggleWide}
                title={wideMode ? 'Volver al diseño celular' : 'Expandir a pantalla amplia'}
              >
                <NavIcon name={wideMode ? 'smartphone' : 'monitor'} size={16} />
                <span>{wideMode ? 'Celular' : 'Ampliar'}</span>
              </button>
            )}

            {user ? (
              <button
                type="button"
                className="user-chip"
                onClick={() => onNavigate('profile')}
                title="Ver mi perfil"
              >
                <span className="user-avatar-sm">{getInitials(user.nombre_mostrar)}</span>
                <span>{user.nombre_mostrar?.split(' ')[0]}</span>
              </button>
            ) : currentScreen === 'register' ? (
              <button
                type="button"
                className="btn-sm solid"
                onClick={() => onNavigate('login')}
              >
                <NavIcon name="user" size={15} />
                <span>Ingresar</span>
              </button>
            ) : (
              <button
                type="button"
                className="btn-sm solid"
                onClick={() => onNavigate('register')}
              >
                <NavIcon name="plus" size={15} />
                <span>Crear cuenta</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="app-stage">
        <div className="app-container">
          {isMobileFrame && <div className="phone-earpiece no-print" aria-hidden="true" />}

          <div className="screen-viewport">{children}</div>

          {bottomTabs.length > 0 && (
            <nav className="mobile-bottom-nav no-print" aria-label="Navegación móvil">
              {bottomTabs.map((tab) => {
                const isActive =
                  currentScreen === tab.id ||
                  (tab.id === 'hitos' && currentScreen === 'hito-detalle') ||
                  (tab.id === 'credenciales' && currentScreen === 'credencial-qr') ||
                  (tab.id === 'profile' && (currentScreen === 'login' || currentScreen === 'register'));
                return (
                  <button
                    key={tab.id}
                    type="button"
                    className={`nav-tab ${isActive ? 'active' : ''}`}
                    onClick={() => onNavigate(tab.id)}
                  >
                    <span className="nav-tab-icon">
                      <NavIcon name={tab.icon} size={22} />
                    </span>
                    <span className="nav-tab-label">{tab.label}</span>
                  </button>
                );
              })}
            </nav>
          )}

          {isMobileFrame && <div className="phone-home-pill no-print" aria-hidden="true" />}
        </div>
      </main>
    </div>
  );
}
