import { useEffect, useState } from 'react';
import NavIcon from '../../../shared/components/NavIcon.jsx';
import { useAuth } from '../../../shared/context/AuthContext.jsx';
import {
  DOC_TIPOS,
  formatRoleLabel,
  GRUPOS_SANGUINEOS,
  PASSWORD_MIN_LENGTH,
  validateComercioForm,
  validateGuiaForm,
  validatePasswordForm,
  validateVisitanteForm,
} from '../../../shared/utils/validators.js';
import { territorioApi } from '../api/territorioApi.js';
import { usuariosApi } from '../api/usuariosApi.js';

const PERFILES = [
  { id: 'Visitante', label: 'Visitante', hint: 'Viajero o turista', icon: 'user' },
  { id: 'Guia', label: 'Guía', hint: 'Guía certificado', icon: 'map' },
  { id: 'Comercio', label: 'Comercio', hint: 'Negocio aliado', icon: 'store' },
];

export default function RegisterPage({ onNavigate, notify }) {
  const { loginUser } = useAuth();
  const [tipo, setTipo] = useState('Visitante');
  const activePerfilLabel = PERFILES.find((p) => p.id === tipo)?.label || formatRoleLabel(tipo);
  const [estados, setEstados] = useState([]);
  const [municipios, setMunicipios] = useState([]);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [form, setForm] = useState({
    contrasena: '',
    confirm_contrasena: '',
    // Visitante
    doc_tipo: 'cedula',
    doc_numero: '',
    nombres: '',
    apellidos: '',
    pais_origen: 'Venezuela',
    idioma_nativo: 'Español',
    telf_emergencia: '',
    grupo_sanguineo: 'O+',
    especificaciones_accesibilidad: '',
    // Guía
    nro_rtn: '',
    cod_licencia: '',
    acreditacion_oficial: '',
    anos_trayectoria: 1,
    especialidades: '',
    idiomas_dominados: 'Español',
    tarifa_hora: '35.00',
    id_estado: '',
    id_municipio_zona: '',
    // Comercio
    rif: '',
    razon_social: '',
    categoria_comercial: 'Gastronomía',
    aforo: 20,
    nro_permiso_sanitario: '',
    horario_atencion: '08:00 - 18:00',
    cuenta_bancaria: '',
  });

  useEffect(() => {
    territorioApi.getEstados().then((res) => {
      setEstados(res.data);
      if (res.data.length > 0) {
        setForm((prev) => ({ ...prev, id_estado: String(res.data[0].id_estado) }));
      }
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!form.id_estado) return;
    territorioApi.getMunicipios(form.id_estado).then((res) => {
      setMunicipios(res.data);
      setForm((prev) => ({
        ...prev,
        id_municipio_zona: res.data[0]?.id_municipio ? String(res.data[0].id_municipio) : '',
      }));
    }).catch(() => {});
  }, [form.id_estado]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    let validationError = null;
    if (tipo === 'Visitante') validationError = validateVisitanteForm(form);
    else if (tipo === 'Guia') validationError = validateGuiaForm(form, { requireKeys: true });
    else validationError = validateComercioForm(form, { requireKeys: true });

    if (!validationError) {
      validationError = validatePasswordForm(form.contrasena, {
        required: true,
        confirmPassword: form.confirm_contrasena,
      });
    }

    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    setSaving(true);
    try {
      let res;
      if (tipo === 'Visitante') {
        res = await usuariosApi.registrarVisitante({
          ...form,
          doc_tipo: form.doc_tipo,
          doc_numero: form.doc_numero.trim(),
        });
      } else if (tipo === 'Guia') {
        res = await usuariosApi.registrarGuia({
          ...form,
          id_municipio_zona: Number(form.id_municipio_zona),
        });
      } else {
        res = await usuariosApi.registrarComercio({
          ...form,
          rif: form.rif.trim().toUpperCase(),
        });
      }

      loginUser(res.data, res.token);
      notify(`¡Cuenta creada con éxito! Bienvenido/a, ${res.data.nombre_mostrar}`);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card" style={{ maxWidth: '640px' }}>
        <div className="auth-body">
          <div className="segmented-control" style={{ marginBottom: '16px' }}>
            <button type="button" className="segment-btn" onClick={() => onNavigate('login')}>
              Iniciar sesión
            </button>
            <button type="button" className="segment-btn active">
              Crear cuenta
            </button>
          </div>

          <div style={{ marginBottom: '18px' }}>
            <h1 style={{ fontSize: '21px', fontWeight: 800, color: 'var(--text-900)' }}>Crear cuenta</h1>
            <p style={{ fontSize: '13px', color: 'var(--text-500)' }}>
              Elige el tipo de perfil con el que participarás en Rutas Venezuela.
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(95px, 1fr))', gap: '8px', marginBottom: '10px' }}>
            {PERFILES.map((p) => {
              const active = tipo === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => { setTipo(p.id); setErrorMsg(''); }}
                  style={{
                    border: `1.5px solid ${active ? 'var(--green-800)' : 'var(--border-200)'}`,
                    background: active ? 'var(--green-50)' : 'var(--white)',
                    color: active ? 'var(--green-900)' : 'var(--text-700)',
                    borderRadius: '14px',
                    padding: '11px 10px',
                    cursor: 'pointer',
                    textAlign: 'left',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '4px',
                  }}
                >
                  <NavIcon name={p.icon} size={18} />
                  <span style={{ fontSize: '13.5px', fontWeight: 700 }}>{p.label}</span>
                  <span style={{ fontSize: '11px', color: 'var(--text-500)' }}>{p.hint}</span>
                </button>
              );
            })}
          </div>
          <p className="form-hint" style={{ marginBottom: '14px' }}>
            Las cuentas de Institución (con permisos administrativos) se registran desde el perfil de una institución autorizada.
          </p>

          {errorMsg && (
            <div className="alert-error" style={{ marginBottom: '14px' }}>
              <NavIcon name="alert" size={18} />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>

            {tipo === 'Visitante' && (
              <>
                <div className="form-section-title">Identificación y datos personales</div>
                <div className="form-row-2">
                  <div className="form-group">
                    <label className="form-label">Tipo de documento</label>
                    <select
                      className="form-select"
                      value={form.doc_tipo}
                      onChange={(e) => setForm({ ...form, doc_tipo: e.target.value })}
                    >
                      {DOC_TIPOS.map((d) => (
                        <option key={d.value} value={d.value}>{d.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Número de documento (solo números)</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={form.doc_tipo === 'pasaporte' ? 20 : 10}
                      className="form-input"
                      required
                      value={form.doc_numero}
                      onChange={(e) => setForm({ ...form, doc_numero: e.target.value })}
                      placeholder={form.doc_tipo === 'pasaporte' ? 'Ej. 994021801 (5 a 20 dígitos)' : 'Ej. 25100200'}
                    />
                  </div>
                </div>

                <div className="form-row-2">
                  <div className="form-group">
                    <label className="form-label">Nombres</label>
                    <input type="text" className="form-input" required value={form.nombres} onChange={(e) => setForm({ ...form, nombres: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Apellidos</label>
                    <input type="text" className="form-input" required value={form.apellidos} onChange={(e) => setForm({ ...form, apellidos: e.target.value })} />
                  </div>
                </div>

                <div className="form-row-2">
                  <div className="form-group">
                    <label className="form-label">País de origen</label>
                    <input type="text" className="form-input" required value={form.pais_origen} onChange={(e) => setForm({ ...form, pais_origen: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Idioma nativo</label>
                    <input type="text" className="form-input" required value={form.idioma_nativo} onChange={(e) => setForm({ ...form, idioma_nativo: e.target.value })} />
                  </div>
                </div>

                <div className="form-section-title">Asistencia y accesibilidad</div>
                <div className="form-row-2">
                  <div className="form-group">
                    <label className="form-label">Teléfono de emergencia</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={form.telf_emergencia}
                      onChange={(e) => setForm({ ...form, telf_emergencia: e.target.value })}
                      placeholder="+58 412 000 0000"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Grupo sanguíneo</label>
                    <select className="form-select" value={form.grupo_sanguineo} onChange={(e) => setForm({ ...form, grupo_sanguineo: e.target.value })}>
                      {GRUPOS_SANGUINEOS.map((g) => <option key={g} value={g}>{g}</option>)}
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Requerimientos de accesibilidad (opcional)</label>
                  <input type="text" className="form-input" value={form.especificaciones_accesibilidad} onChange={(e) => setForm({ ...form, especificaciones_accesibilidad: e.target.value })} placeholder="Ej. Movilidad reducida, rampa o guía auditiva" />
                </div>
              </>
            )}

            {tipo === 'Guia' && (
              <>
                <div className="form-section-title">Acreditación profesional</div>
                <div className="form-row-2">
                  <div className="form-group">
                    <label className="form-label">Registro Turístico Nacional (RTN)</label>
                    <input type="text" className="form-input" required value={form.nro_rtn} onChange={(e) => setForm({ ...form, nro_rtn: e.target.value })} placeholder="Ej. RTN-5501" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Código de licencia</label>
                    <input type="text" className="form-input" required value={form.cod_licencia} onChange={(e) => setForm({ ...form, cod_licencia: e.target.value })} placeholder="Ej. LIC-9901" />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Acreditación oficial / nombre</label>
                  <input type="text" className="form-input" required value={form.acreditacion_oficial} onChange={(e) => setForm({ ...form, acreditacion_oficial: e.target.value })} placeholder="Ej. Guía MINTUR - Carlos Pérez" />
                </div>
                <div className="form-row-2">
                  <div className="form-group">
                    <label className="form-label">Años de trayectoria</label>
                    <input type="number" min="0" className="form-input" required value={form.anos_trayectoria} onChange={(e) => setForm({ ...form, anos_trayectoria: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Tarifa por hora (VES)</label>
                    <input type="number" step="0.01" min="0.01" className="form-input" required value={form.tarifa_hora} onChange={(e) => setForm({ ...form, tarifa_hora: e.target.value })} />
                  </div>
                </div>
                <div className="form-section-title">Zona de cobertura</div>
                <div className="form-row-2">
                  <div className="form-group">
                    <label className="form-label">Estado</label>
                    <select className="form-select" value={form.id_estado} onChange={(e) => setForm({ ...form, id_estado: e.target.value })}>
                      {estados.map((e) => <option key={e.id_estado} value={String(e.id_estado)}>{e.nombre_estado}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Municipio asignado</label>
                    <select className="form-select" value={form.id_municipio_zona} onChange={(e) => setForm({ ...form, id_municipio_zona: e.target.value })}>
                      {municipios.map((m) => <option key={m.id_municipio} value={String(m.id_municipio)}>{m.nombre_municipio}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Especialidades</label>
                  <input type="text" className="form-input" required value={form.especialidades} onChange={(e) => setForm({ ...form, especialidades: e.target.value })} placeholder="Patrimonio histórico, Senderismo" />
                </div>
                <div className="form-group">
                  <label className="form-label">Idiomas que domina</label>
                  <input type="text" className="form-input" required value={form.idiomas_dominados} onChange={(e) => setForm({ ...form, idiomas_dominados: e.target.value })} />
                </div>
              </>
            )}

            {tipo === 'Comercio' && (
              <>
                <div className="form-section-title">Datos del establecimiento</div>
                <div className="form-row-2">
                  <div className="form-group">
                    <label className="form-label">RIF comercial</label>
                    <input type="text" className="form-input" required value={form.rif} onChange={(e) => setForm({ ...form, rif: e.target.value })} placeholder="Ej. J-50112233-0" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Nombre o razón social</label>
                    <input type="text" className="form-input" required value={form.razon_social} onChange={(e) => setForm({ ...form, razon_social: e.target.value })} />
                  </div>
                </div>
                <div className="form-row-2">
                  <div className="form-group">
                    <label className="form-label">Categoría comercial</label>
                    <input type="text" className="form-input" required value={form.categoria_comercial} onChange={(e) => setForm({ ...form, categoria_comercial: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Capacidad / Aforo</label>
                    <input type="number" min="1" className="form-input" required value={form.aforo} onChange={(e) => setForm({ ...form, aforo: e.target.value })} />
                  </div>
                </div>
                <div className="form-row-2">
                  <div className="form-group">
                    <label className="form-label">Permiso sanitario</label>
                    <input type="text" className="form-input" required value={form.nro_permiso_sanitario} onChange={(e) => setForm({ ...form, nro_permiso_sanitario: e.target.value })} placeholder="Ej. PS-2026-100" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Horario de atención</label>
                    <input type="text" className="form-input" required value={form.horario_atencion} onChange={(e) => setForm({ ...form, horario_atencion: e.target.value })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Cuenta bancaria</label>
                  <input type="text" className="form-input" required value={form.cuenta_bancaria} onChange={(e) => setForm({ ...form, cuenta_bancaria: e.target.value })} placeholder="0102-0000-00-0000000000" />
                </div>
              </>
            )}

            <div className="form-section-title">Seguridad de acceso</div>
            <div className="form-row-2">
              <div className="form-group">
                <label className="form-label">Contraseña (mín. {PASSWORD_MIN_LENGTH} caracteres)</label>
                <input
                  type="password"
                  className="form-input"
                  required
                  minLength={PASSWORD_MIN_LENGTH}
                  value={form.contrasena}
                  onChange={(e) => setForm({ ...form, contrasena: e.target.value })}
                  placeholder={`Mínimo ${PASSWORD_MIN_LENGTH} caracteres`}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Confirmar contraseña</label>
                <input
                  type="password"
                  className="form-input"
                  required
                  minLength={PASSWORD_MIN_LENGTH}
                  value={form.confirm_contrasena}
                  onChange={(e) => setForm({ ...form, confirm_contrasena: e.target.value })}
                  placeholder="Repite la contraseña"
                />
              </div>
            </div>

            <button type="submit" className="btn-primary" style={{ marginTop: '6px' }} disabled={saving}>
              {saving ? 'Creando cuenta...' : `Crear cuenta de ${activePerfilLabel}`}
            </button>
          </form>

          <div style={{ marginTop: '18px', textAlign: 'center', fontSize: '13.5px', color: 'var(--text-500)' }}>
            ¿Ya tienes una cuenta?{' '}
            <button
              type="button"
              onClick={() => onNavigate('login')}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--green-800)',
                fontWeight: 700,
                cursor: 'pointer',
                textDecoration: 'underline',
              }}
            >
              Inicia sesión aquí
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
