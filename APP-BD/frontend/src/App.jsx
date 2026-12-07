import { useCallback, useEffect, useRef, useState } from 'react';
import { ALL_SCREENS, BOTTOM_TABS } from './modules/registry.js';
import PhoneShell from './shared/components/PhoneShell.jsx';
import Toast from './shared/components/Toast.jsx';
import { AuthProvider, useAuth } from './shared/context/AuthContext.jsx';

const PUBLIC_SCREENS = new Set(['login', 'register']);

function AppContent() {
  const { user } = useAuth();
  const [currentScreen, setCurrentScreen] = useState(() => (user ? 'hitos' : 'login'));
  const [prevScreen, setPrevScreen] = useState(() => (user ? 'hitos' : 'login'));
  const [wideMode, setWideMode] = useState(false);
  const [selectedHito, setSelectedHito] = useState(null);
  const [selectedCredencial, setSelectedCredencial] = useState(null);
  const [toast, setToast] = useState(null);
  const timerRef = useRef(null);
  const prevUserIdRef = useRef(user?.id_usuario ?? null);

  const notify = useCallback((message, type = 'success') => {
    setToast({ message, type });
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setToast(null), 3600);
  }, []);

  useEffect(() => {
    const currentId = user?.id_usuario ?? null;
    const prevId = prevUserIdRef.current;

    if (!currentId) {
      setSelectedHito(null);
      setSelectedCredencial(null);
      if (prevId !== null || !PUBLIC_SCREENS.has(currentScreen)) {
        setCurrentScreen('login');
        setPrevScreen('login');
      }
    } else if (prevId !== currentId || PUBLIC_SCREENS.has(currentScreen)) {
      setCurrentScreen('hitos');
      setPrevScreen('hitos');
    }

    prevUserIdRef.current = currentId;
  }, [user?.id_usuario, currentScreen]);

  useEffect(() => {
    const onExpired = (ev) => {
      setSelectedHito(null);
      setSelectedCredencial(null);
      setCurrentScreen('login');
      setPrevScreen('login');
      notify(ev?.detail?.message || 'Tu sesión expiró o no es válida. Inicia sesión nuevamente.', 'error');
    };
    window.addEventListener('rutas-auth-expired', onExpired);
    return () => window.removeEventListener('rutas-auth-expired', onExpired);
  }, []);

  const navigate = (target) => {
    if (!target) return;
    if (!user && !PUBLIC_SCREENS.has(target)) {
      setCurrentScreen('login');
      return;
    }
    if (user && PUBLIC_SCREENS.has(target)) {
      if (PUBLIC_SCREENS.has(currentScreen)) setCurrentScreen('hitos');
      return;
    }
    if (target === currentScreen) return;
    setPrevScreen(currentScreen);
    setCurrentScreen(target);
  };

  const effectiveScreenId = !user
    ? (PUBLIC_SCREENS.has(currentScreen) ? currentScreen : 'login')
    : (PUBLIC_SCREENS.has(currentScreen) ? 'hitos' : currentScreen);
  const activeConfig =
    ALL_SCREENS.find((s) => s.id === effectiveScreenId) ||
    ALL_SCREENS.find((s) => s.id === 'login') ||
    ALL_SCREENS[0];
  const ActiveComponent = activeConfig.component;

  return (
    <>
      <PhoneShell
        currentScreen={activeConfig.id}
        onNavigate={navigate}
        wideMode={wideMode}
        onToggleWide={() => setWideMode((v) => !v)}
        bottomTabs={user ? BOTTOM_TABS : []}
        user={user}
      >
        <ActiveComponent
          onNavigate={navigate}
          prevScreen={prevScreen}
          selectedHito={selectedHito}
          onSelectHito={setSelectedHito}
          selectedCredencial={selectedCredencial}
          onSelectCredencial={setSelectedCredencial}
          notify={notify}
        />
      </PhoneShell>
      <Toast toast={toast} />
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
