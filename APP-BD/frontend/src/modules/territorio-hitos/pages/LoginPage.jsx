import { useState } from 'react';
import NavIcon from '../../../shared/components/NavIcon.jsx';
import { useAuth } from '../../../shared/context/AuthContext.jsx';
import { usuariosApi } from '../api/usuariosApi.js';

const DEMO_ACCOUNTS = [
  { label: 'Visitante', id: 'cedula: 18450921', icon: 'user' },
  { label: 'Visitante extranjero', id: 'pasaporte: 994021801', icon: 'compass' },
  { label: 'Guía', id: 'RTN-4892', icon: 'map' },
  { label: 'Comercio', id: 'J-30112233-4', icon: 'store' },
  { label: 'Institución', id: 'G-20001122-3', icon: 'building' },
];

export default function LoginPage({ onNavigate, notify }) {
  const { loginUser } = useAuth();
  const [splitDocMode, setSplitDocMode] = useState(false);
  const [identificador, setIdentificador] = useState('');
  const [docTipo, setDocTipo] = useState('cedula');
  const [docNumero, setDocNumero] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (splitDocMode) {
      if (!docNumero.trim() || !contrasena) {
        setErrorMsg('Ingresa tu número de documento y contraseña.');
        return;
      }
    } else if (!identificador.trim() || !contrasena) {
      setErrorMsg('Ingresa tu identificador y contraseña.');
      return;
    }

    setLoading(true);
    try {
      const payload = splitDocMode
        ? { doc_tipo: docTipo, doc_numero: docNumero.trim(), contrasena }
        : { identificador: identificador.trim(), contrasena };
      const res = await usuariosApi.login(payload);
      loginUser(res.data, res.token);
      notify(`¡Bienvenido/a, ${res.data.nombre_mostrar}!`);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <div className="auth-hero">
          <span className="auth-hero-badge">
            <NavIcon name="compass" size={28} />
          </span>
          <div>
            <h1 style={{ fontSize: '22px', fontWeight: 800, lineHeight: 1.15 }}>Bienvenido a Rutas Venezuela</h1>
            <p style={{ fontSize: '13.5px', opacity: 0.88, marginTop: '4px' }}>
              Descubre sitios turísticos, planifica visitas y lleva tus pases digitales contigo.
            </p>
          </div>
        </div>

        <div className="auth-body">
          <div className="segmented-control" style={{ marginBottom: '16px' }}>
            <button type="button" className="segment-btn active">
              Iniciar sesión
            </button>
            <button type="button" className="segment-btn" onClick={() => onNavigate('register')}>
              Crear cuenta
            </button>
          </div>

          <h2 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '4px' }}>Inicia sesión en tu cuenta</h2>
          <p style={{ fontSize: '13px', color: 'var(--text-500)', marginBottom: '14px' }}>
            Usa tu documento (cédula o pasaporte), RTN, RIF o denominación oficial registrada.
          </p>

          {errorMsg && (
            <div className="alert-error" style={{ marginBottom: '14px' }}>
              <NavIcon name="alert" size={18} />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '5px' }}>
                <label className="form-label" style={{ marginBottom: 0 }}>
                  {splitDocMode ? 'Documento (Tipo y número)' : 'Identificador o denominación'}
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setSplitDocMode((v) => !v);
                    setErrorMsg('');
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--green-800)',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    textDecoration: 'underline',
                    padding: 0,
                  }}
                >
                  {splitDocMode ? 'Usar campo único' : 'Ingresar tipo y número por separado'}
                </button>
              </div>

              {splitDocMode ? (
                <div style={{ display: 'grid', gridTemplateColumns: '132px 1fr', gap: '8px' }}>
                  <select
                    className="form-select"
                    value={docTipo}
                    onChange={(e) => setDocTipo(e.target.value)}
                    aria-label="Tipo de documento"
                  >
                    <option value="cedula">Cédula</option>
                    <option value="pasaporte">Pasaporte</option>
                  </select>
                  <input
                    type="text"
                    inputMode="numeric"
                    className="form-input"
                    required
                    value={docNumero}
                    onChange={(e) => setDocNumero(e.target.value)}
                    placeholder={docTipo === 'pasaporte' ? 'Ej. 994021801 (solo números)' : 'Ej. 18450921'}
                  />
                </div>
              ) : (
                <div className="input-with-icon">
                  <span className="input-icon-left">
                    <NavIcon name="user" size={17} />
                  </span>
                  <input
                    type="text"
                    className="form-input padded-left"
                    required
                    value={identificador}
                    onChange={(e) => setIdentificador(e.target.value)}
                    placeholder="Ej. cedula: 18450921, RTN-4892, J-30112233-4 o IPC"
                  />
                </div>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">Contraseña</label>
              <div className="input-with-icon">
                <span className="input-icon-left">
                  <NavIcon name="shield" size={17} />
                </span>
                <input
                  type={showPass ? 'text' : 'password'}
                  className="form-input padded-left"
                  style={{ paddingRight: '42px' }}
                  value={contrasena}
                  onChange={(e) => setContrasena(e.target.value)}
                  placeholder="Ingresa tu contraseña"
                />
                <button
                  type="button"
                  className="input-action-right"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label={showPass ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                >
                  <NavIcon name={showPass ? 'eyeOff' : 'eye'} size={18} />
                </button>
              </div>
            </div>

            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Ingresando...' : 'Iniciar sesión'}
            </button>
          </form>

          <div style={{ marginTop: '20px', paddingTop: '16px', borderTop: '1px solid var(--border-100)' }}>
            <div className="eyebrow" style={{ marginBottom: '9px' }}>
              Accesos rápidos para probar (clave: Clave2026*)
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px' }}>
              {DEMO_ACCOUNTS.map((acc) => {
                const selected = !splitDocMode && identificador === acc.id;
                return (
                  <button
                    key={acc.id}
                    type="button"
                    className={`filter-chip ${selected ? 'active' : ''}`}
                    onClick={() => {
                      setSplitDocMode(false);
                      setIdentificador(acc.id);
                      const m = acc.id.match(/^(cedula|pasaporte)\s*[:\-]\s*(.+)$/i);
                      if (m) {
                        setDocTipo(m[1].toLowerCase());
                        setDocNumero(m[2].trim());
                      }
                      setContrasena('Clave2026*');
                    }}
                  >
                    <NavIcon name={acc.icon} size={14} />
                    <span>{acc.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{ marginTop: '18px', textAlign: 'center', fontSize: '13.5px', color: 'var(--text-500)' }}>
            ¿Aún no tienes cuenta?{' '}
            <button
              type="button"
              onClick={() => onNavigate('register')}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--green-800)',
                fontWeight: 700,
                cursor: 'pointer',
                textDecoration: 'underline',
              }}
            >
              Crear una cuenta nueva
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
