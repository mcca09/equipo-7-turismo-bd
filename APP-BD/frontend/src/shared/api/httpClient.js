const SESSION_KEY = 'rutas_venezuela_session_v4';

export function getStoredToken() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.token || null;
  } catch {
    return null;
  }
}

export async function apiRequest(path, options = {}) {
  const token = getStoredToken();
  const authHeaders = token ? { Authorization: `Bearer ${token}` } : {};

  const res = await fetch(path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders,
      ...(options.headers || {}),
    },
  });

  const payload = await res.json().catch(() => ({ ok: false, error: 'Respuesta inválida del servidor.' }));
  if (res.status === 401 && !String(path).includes('/usuarios/login')) {
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {
      // ignore storage errors
    }
    window.dispatchEvent(
      new CustomEvent('rutas-auth-expired', {
        detail: { message: payload?.error || 'Tu sesión expiró o no es válida. Inicia sesión nuevamente.' },
      })
    );
  }

  if (!res.ok || payload.ok === false) {
    throw new Error(payload.error || `Error HTTP ${res.status}`);
  }
  return payload;
}
