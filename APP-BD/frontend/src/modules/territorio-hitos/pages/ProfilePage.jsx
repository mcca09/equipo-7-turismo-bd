import { useCallback, useEffect, useState } from 'react';
import DataTable from '../../../shared/components/DataTable.jsx';
import ModalSheet from '../../../shared/components/ModalSheet.jsx';
import NavIcon from '../../../shared/components/NavIcon.jsx';
import { useAuth } from '../../../shared/context/AuthContext.jsx';
import {
  DOC_TIPOS,
  formatDocTipoLabel,
  formatNivelLabel,
  formatRoleLabel,
  GRUPOS_SANGUINEOS,
  NIVELES_TERRITORIALES,
  PASSWORD_MIN_LENGTH,
  validateComercioForm,
  validateGuiaForm,
  validateInstitucionForm,
  validatePasswordForm,
  validateVisitanteForm,
} from '../../../shared/utils/validators.js';
import { territorioApi } from '../api/territorioApi.js';
import { usuariosApi } from '../api/usuariosApi.js';

const PROFILE_CARD_TITLES = {
  Visitante: 'Mi ficha personal',
  Guia: 'Mi ficha personal',
  Comercio: 'Ficha de mi comercio',
  Institucion: 'Ficha institucional',
};

function roleIcon(tipo) {
  if (tipo === 'Guia') return 'map';
  if (tipo === 'Comercio') return 'store';
  if (tipo === 'Institucion') return 'building';
  return 'user';
}

export default function ProfilePage({ notify }) {
  const { user, loginUser, logoutUser } = useAuth();
  const isInstitucion = user?.tipo_usuario === 'Institucion';

  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [editError, setEditError] = useState('');
  const [estados, setEstados] = useState([]);
  const [municipiosGuia, setMunicipiosGuia] = useState([]);
  const [saving, setSaving] = useState(false);

  const [enteOpen, setEnteOpen] = useState(false);
  const [enteError, setEnteError] = useState('');
  const [savingEnte, setSavingEnte] = useState(false);
  const [enteForm, setEnteForm] = useState({
    rif: '',
    denominacion_oficial: '',
    nivel_territorial: 'municipal',
    funcionario_enlace: '',
    decreto_adscripcion: '',
    contrasena: '',
    confirm_contrasena: '',
  });

  const [inspectProfile, setInspectProfile] = useState(null);
  const [loadingInspect, setLoadingInspect] = useState(false);

  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 5, totalPages: 1, sortBy: 'id_usuario', sortDir: 'asc' });
  const [query, setQuery] = useState('');
  const [tipoFiltro, setTipoFiltro] = useState('Todos');
  const [loadingList, setLoadingList] = useState(false);

  const loadDirectory = useCallback(async (opts = {}) => {
    setLoadingList(true);
    try {
      const res = await usuariosApi.listar({
        q: opts.q ?? query,
        tipo_usuario: opts.tipo ?? tipoFiltro,
        page: opts.page ?? meta.page,
        limit: opts.limit ?? meta.limit,
        sortBy: opts.sortBy ?? meta.sortBy,
        sortDir: opts.sortDir ?? meta.sortDir,
      });
      setRows(res.data.map((r) => ({ ...r, _rowKey: r.id_usuario })));
      setMeta(res.meta);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoadingList(false);
    }
  }, [query, tipoFiltro, meta.page, meta.limit, meta.sortBy, meta.sortDir, notify]);

  useEffect(() => {
    loadDirectory({ page: 1 });
  }, [tipoFiltro, query]);

  useEffect(() => {
    if (!editOpen || user?.tipo_usuario !== 'Guia') return;
    territorioApi.getEstados().then((res) => setEstados(res.data)).catch(() => {});
  }, [editOpen, user?.tipo_usuario]);

  useEffect(() => {
    if (!editOpen || user?.tipo_usuario !== 'Guia' || !editForm.id_estado) return;
    territorioApi.getMunicipios(editForm.id_estado).then((res) => {
      setMunicipiosGuia(res.data);
      const exists = res.data.some((m) => String(m.id_municipio) === String(editForm.id_municipio_zona));
      if (!exists && res.data[0]?.id_municipio) {
        setEditForm((prev) => ({ ...prev, id_municipio_zona: String(res.data[0].id_municipio) }));
      }
    }).catch(() => {});
  }, [editOpen, user?.tipo_usuario, editForm.id_estado]);

  const openEdit = () => {
    if (!user) return;
    setEditError('');
    setEditForm({
      ...(user.detalle || {}),
      doc_tipo: user.detalle?.doc_tipo || 'cedula',
      doc_numero: user.detalle?.doc_numero || '',
      id_estado: user.detalle?.id_estado ? String(user.detalle.id_estado) : '',
      id_municipio_zona: user.detalle?.id_municipio_zona ? String(user.detalle.id_municipio_zona) : '',
      contrasena: '',
    });
    setEditOpen(true);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setEditError('');

    let validationErr = null;
    if (user.tipo_usuario === 'Visitante') {
      validationErr = validateVisitanteForm(editForm);
    } else if (user.tipo_usuario === 'Guia') {
      validationErr = validateGuiaForm(editForm, { requireKeys: false });
    } else if (user.tipo_usuario === 'Comercio') {
      validationErr = validateComercioForm(editForm, { requireKeys: false });
    } else if (user.tipo_usuario === 'Institucion') {
      validationErr = validateInstitucionForm(editForm, { requireKeys: false });
    }

    if (!validationErr && editForm.contrasena) {
      validationErr = validatePasswordForm(editForm.contrasena, { required: false });
    }

    if (validationErr) {
      setEditError(validationErr);
      return;
    }

    setSaving(true);
    try {
      const payload =
        user.tipo_usuario === 'Guia'
          ? { ...editForm, id_municipio_zona: Number(editForm.id_municipio_zona) }
          : user.tipo_usuario === 'Visitante'
            ? {
                ...editForm,
                doc_tipo: editForm.doc_tipo || 'cedula',
                doc_numero: String(editForm.doc_numero || '').trim(),
              }
            : editForm;
      const res = await usuariosApi.actualizarPerfil(user.id_usuario, payload);
      loginUser(res.data);
      setEditOpen(false);
      notify('Tu información fue actualizada.');
      loadDirectory({ page: 1 });
    } catch (err) {
      setEditError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const openRegistrarEnte = () => {
    setEnteError('');
    setEnteForm({
      rif: '',
      denominacion_oficial: '',
      nivel_territorial: 'municipal',
      funcionario_enlace: '',
      decreto_adscripcion: '',
      contrasena: '',
      confirm_contrasena: '',
    });
    setEnteOpen(true);
  };

  const handleRegisterEnte = async (e) => {
    e.preventDefault();
    setEnteError('');
    let validationErr = validateInstitucionForm(enteForm, { requireKeys: true });
    if (!validationErr) {
      validationErr = validatePasswordForm(enteForm.contrasena, {
        required: true,
        confirmPassword: enteForm.confirm_contrasena,
      });
    }
    if (validationErr) {
      setEnteError(validationErr);
      return;
    }

    setSavingEnte(true);
    try {
      const res = await usuariosApi.registrarInstitucion({
        ...enteForm,
        rif: enteForm.rif.trim().toUpperCase(),
      });
      setEnteOpen(false);
      notify(`Ente "${res.data.nombre_mostrar}" registrado correctamente.`);
      loadDirectory({ page: 1 });
    } catch (err) {
      setEnteError(err.message);
    } finally {
      setSavingEnte(false);
    }
  };

  const handleInspectRow = async (row) => {
    if (!user) {
      setInspectProfile({ ...row, detalle: null });
      return;
    }
    setLoadingInspect(true);
    setInspectProfile({ ...row, detalle: null });
    try {
      const res = await usuariosApi.obtener(row.id_usuario);
      setInspectProfile(res.data);
    } catch {
      setInspectProfile({ ...row, detalle: null });
    } finally {
      setLoadingInspect(false);
    }
  };

  const handleSort = (col) => {
    const nextDir = meta.sortBy === col && meta.sortDir === 'asc' ? 'desc' : 'asc';
    loadDirectory({ sortBy: col, sortDir: nextDir, page: 1 });
  };

  const columns = [
    {
      key: 'nombre_mostrar',
      label: 'Usuario',
      sortable: true,
      render: (r) => (
        <div>
          <div style={{ fontWeight: 700, color: 'var(--text-900)' }}>{r.nombre_mostrar}</div>
          <div style={{ fontSize: '12px', color: 'var(--text-500)' }}>{r.identificador}</div>
        </div>
      ),
    },
    {
      key: 'tipo_usuario',
      label: 'Perfil',
      sortable: true,
      render: (r) => (
        <span className="pill pill-green">
          <NavIcon name={roleIcon(r.tipo_usuario)} size={13} />
          <span>{formatRoleLabel(r.tipo_usuario)}</span>
        </span>
      ),
    },
    {
      key: 'detalle_perfil',
      label: 'Resumen',
      render: (r) => <span style={{ fontSize: '12.5px', color: 'var(--text-700)' }}>{r.detalle_perfil}</span>,
    },
  ];

  if (!user) return null;

  return (
    <div>
      <div className="page-hero">
        <div className="hero-top-row">
          <div>
            <div className="hero-kicker">Cuenta y Comunidad</div>
            <h1 className="hero-title">{user.nombre_mostrar}</h1>
            <p className="hero-subtitle">
              {`${formatRoleLabel(user.tipo_usuario)} · Identificador ${user.identificador}`}
            </p>
          </div>
          {isInstitucion && (
            <button type="button" className="btn-accent" onClick={openRegistrarEnte}>
              <NavIcon name="plus" size={16} />
              <span>Registrar ente</span>
            </button>
          )}
        </div>
      </div>

      <div className="page-pad">
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span className="stat-icon">
                <NavIcon name={roleIcon(user.tipo_usuario)} size={20} />
              </span>
              <div>
                <h2 style={{ fontSize: '16px', fontWeight: 700 }}>
                  {PROFILE_CARD_TITLES[user.tipo_usuario] || 'Mi ficha'} ({formatRoleLabel(user.tipo_usuario)})
                </h2>
                <p style={{ fontSize: '12.5px', color: 'var(--text-500)' }}>{user.detalle_perfil}</p>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button type="button" className="btn-sm" onClick={openEdit}>
                <NavIcon name="edit" size={14} />
                <span>Editar datos</span>
              </button>
              <button
                type="button"
                className="btn-danger-sm"
                onClick={() => logoutUser()}
              >
                <NavIcon name="logout" size={14} />
                <span>Salir</span>
              </button>
            </div>
          </div>

          {user.tipo_usuario === 'Visitante' && (
            <div className="stats-strip" style={{ marginTop: '8px' }}>
              <div className="stat-card">
                <span className="stat-icon"><NavIcon name="heart" size={18} /></span>
                <div>
                  <div className="stat-value" style={{ fontSize: '16px' }}>{user.detalle?.grupo_sanguineo || 'N/A'}</div>
                  <div className="stat-label">Grupo sanguíneo</div>
                </div>
              </div>
              <div className="stat-card">
                <span className="stat-icon"><NavIcon name="shield" size={18} /></span>
                <div>
                  <div className="stat-value" style={{ fontSize: '15px' }}>{user.detalle?.telf_emergencia || 'No indicado'}</div>
                  <div className="stat-label">Contacto emergencia</div>
                </div>
              </div>
              {user.detalle?.especificaciones_accesibilidad && (
                <div className="stat-card">
                  <span className="stat-icon"><NavIcon name="accessibility" size={18} /></span>
                  <div>
                    <div className="stat-value" style={{ fontSize: '14px' }}>{user.detalle.especificaciones_accesibilidad}</div>
                    <div className="stat-label">Accesibilidad</div>
                  </div>
                </div>
              )}
            </div>
          )}

          {user.tipo_usuario === 'Guia' && (
            <div className="stats-strip" style={{ marginTop: '8px' }}>
              <div className="stat-card">
                <span className="stat-icon"><NavIcon name="shield" size={18} /></span>
                <div>
                  <div className="stat-value" style={{ fontSize: '15px' }}>
                    {user.detalle?.nro_rtn} / {user.detalle?.cod_licencia}
                  </div>
                  <div className="stat-label">RTN / Licencia</div>
                </div>
              </div>
              <div className="stat-card">
                <span className="stat-icon"><NavIcon name="map" size={18} /></span>
                <div>
                  <div className="stat-value" style={{ fontSize: '15px' }}>
                    {user.detalle?.zona_asignada}, {user.detalle?.nombre_estado_zona}
                  </div>
                  <div className="stat-label">Zona asignada</div>
                </div>
              </div>
              <div className="stat-card">
                <span className="stat-icon"><NavIcon name="ticket" size={18} /></span>
                <div>
                  <div className="stat-value" style={{ fontSize: '15px' }}>{user.detalle?.tarifa_hora} VES</div>
                  <div className="stat-label">Tarifa por hora</div>
                </div>
              </div>
            </div>
          )}

          {user.tipo_usuario === 'Comercio' && (
            <div className="stats-strip" style={{ marginTop: '8px' }}>
              <div className="stat-card">
                <span className="stat-icon"><NavIcon name="store" size={18} /></span>
                <div>
                  <div className="stat-value" style={{ fontSize: '15px' }}>{user.detalle?.categoria_comercial}</div>
                  <div className="stat-label">Categoría</div>
                </div>
              </div>
              <div className="stat-card">
                <span className="stat-icon"><NavIcon name="user" size={18} /></span>
                <div>
                  <div className="stat-value" style={{ fontSize: '15px' }}>{user.detalle?.aforo} personas</div>
                  <div className="stat-label">Aforo</div>
                </div>
              </div>
              <div className="stat-card">
                <span className="stat-icon"><NavIcon name="clock" size={18} /></span>
                <div>
                  <div className="stat-value" style={{ fontSize: '15px' }}>{user.detalle?.horario_atencion}</div>
                  <div className="stat-label">Horario</div>
                </div>
              </div>
            </div>
          )}

          {user.tipo_usuario === 'Institucion' && (
            <div className="stats-strip" style={{ marginTop: '8px' }}>
              <div className="stat-card">
                <span className="stat-icon"><NavIcon name="building" size={18} /></span>
                <div>
                  <div className="stat-value" style={{ fontSize: '15px' }}>{formatNivelLabel(user.detalle?.nivel_territorial)}</div>
                  <div className="stat-label">Alcance</div>
                </div>
              </div>
              <div className="stat-card">
                <span className="stat-icon"><NavIcon name="user" size={18} /></span>
                <div>
                  <div className="stat-value" style={{ fontSize: '15px' }}>{user.detalle?.funcionario_enlace}</div>
                  <div className="stat-label">Enlace</div>
                </div>
              </div>
              <div className="stat-card">
                <span className="stat-icon"><NavIcon name="file" size={18} /></span>
                <div>
                  <div className="stat-value" style={{ fontSize: '14px' }}>{user.detalle?.decreto_adscripcion}</div>
                  <div className="stat-label">Decreto</div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
            <div>
              <h2 style={{ fontSize: '16px', fontWeight: 700 }}>Directorio de participantes</h2>
              <p style={{ fontSize: '12.5px', color: 'var(--text-500)' }}>
                {isInstitucion
                  ? 'Consulta el directorio completo de visitantes, guías certificados, comercios e instituciones.'
                  : 'Consulta el directorio de guías certificados, comercios aliados e instituciones.'}
              </p>
            </div>
          </div>

          <DataTable
            columns={columns}
            rows={rows}
            meta={meta}
            loading={loadingList}
            searchValue={query}
            onSearchChange={setQuery}
            searchPlaceholder="Buscar por nombre, denominación, RIF o RTN..."
            onSort={handleSort}
            onPageChange={(p) => loadDirectory({ page: p })}
            onLimitChange={(l) => loadDirectory({ limit: l, page: 1 })}
            onRowClick={handleInspectRow}
            extraToolbar={
              <select
                className="form-select"
                style={{ width: 'auto', padding: '9px 12px', fontSize: '13px' }}
                value={tipoFiltro}
                onChange={(e) => setTipoFiltro(e.target.value)}
                aria-label="Filtrar por tipo de usuario"
              >
                <option value="Todos">Todos los perfiles</option>
                {isInstitucion && <option value="Visitante">Visitantes</option>}
                <option value="Guia">Guías</option>
                <option value="Comercio">Comercios</option>
                <option value="Institucion">Instituciones</option>
              </select>
            }
          />
          <p className="form-hint" style={{ marginTop: '8px' }}>
            Haz clic en cualquier participante para consultar su ficha en modo solo lectura.
          </p>
        </div>
      </div>

      {inspectProfile && (
        <ModalSheet
          title={inspectProfile.nombre_mostrar}
          subtitle={`${formatRoleLabel(inspectProfile.tipo_usuario)} · ${inspectProfile.identificador}`}
          onClose={() => setInspectProfile(null)}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div className="card-soft">
              <div className="eyebrow" style={{ marginBottom: '4px' }}>Información del perfil</div>
              <p style={{ fontSize: '13.5px', color: 'var(--text-700)', lineHeight: 1.5 }}>
                {inspectProfile.detalle_perfil}
              </p>
            </div>

            {loadingInspect ? (
              <p style={{ fontSize: '13px', color: 'var(--text-500)' }}>Cargando detalles...</p>
            ) : inspectProfile.detalle && (
              <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '13px' }}>
                {inspectProfile.tipo_usuario === 'Guia' && (
                  <>
                    <div><strong>RTN / Licencia:</strong> {inspectProfile.detalle.nro_rtn} / {inspectProfile.detalle.cod_licencia}</div>
                    <div><strong>Zona:</strong> {inspectProfile.detalle.zona_asignada}, {inspectProfile.detalle.nombre_estado_zona}</div>
                    <div><strong>Especialidades:</strong> {inspectProfile.detalle.especialidades}</div>
                    <div><strong>Idiomas:</strong> {inspectProfile.detalle.idiomas_dominados}</div>
                    <div><strong>Tarifa/h:</strong> {inspectProfile.detalle.tarifa_hora} VES</div>
                  </>
                )}
                {inspectProfile.tipo_usuario === 'Comercio' && (
                  <>
                    <div><strong>Categoría:</strong> {inspectProfile.detalle.categoria_comercial}</div>
                    <div><strong>Aforo:</strong> {inspectProfile.detalle.aforo} personas</div>
                    <div><strong>Horario:</strong> {inspectProfile.detalle.horario_atencion}</div>
                    <div><strong>Permiso sanitario:</strong> {inspectProfile.detalle.nro_permiso_sanitario}</div>
                  </>
                )}
                {inspectProfile.tipo_usuario === 'Institucion' && (
                  <>
                    <div><strong>Alcance:</strong> {formatNivelLabel(inspectProfile.detalle.nivel_territorial)}</div>
                    <div><strong>Contacto enlace:</strong> {inspectProfile.detalle.funcionario_enlace}</div>
                    <div><strong>Decreto:</strong> {inspectProfile.detalle.decreto_adscripcion}</div>
                  </>
                )}
                {inspectProfile.tipo_usuario === 'Visitante' && (
                  <>
                    <div>
                      <strong>Documento:</strong>{' '}
                      {formatDocTipoLabel(inspectProfile.detalle.doc_tipo)}: {inspectProfile.detalle.doc_numero}
                    </div>
                    <div><strong>País de origen:</strong> {inspectProfile.detalle.pais_origen}</div>
                    <div><strong>Idioma nativo:</strong> {inspectProfile.detalle.idioma_nativo}</div>
                    {inspectProfile.detalle.especificaciones_accesibilidad && (
                      <div><strong>Accesibilidad:</strong> {inspectProfile.detalle.especificaciones_accesibilidad}</div>
                    )}
                  </>
                )}
              </div>
            )}

            <button type="button" className="btn-primary" onClick={() => setInspectProfile(null)}>
              Cerrar vista
            </button>
          </div>
        </ModalSheet>
      )}

      {editOpen && user && (
        <ModalSheet title="Editar mis datos" subtitle={`Perfil ${formatRoleLabel(user.tipo_usuario)}`} onClose={() => setEditOpen(false)}>
          <form onSubmit={handleSaveEdit}>
            {editError && (
              <div className="alert-error" style={{ marginBottom: '12px' }}>
                <NavIcon name="alert" size={18} />
                <span>{editError}</span>
              </div>
            )}

            {user.tipo_usuario === 'Visitante' && (
              <>
                <div className="form-row-2">
                  <div className="form-group">
                    <label className="form-label">Tipo de documento</label>
                    <select
                      className="form-select"
                      required
                      value={editForm.doc_tipo || 'cedula'}
                      onChange={(e) => setEditForm({ ...editForm, doc_tipo: e.target.value })}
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
                      maxLength={editForm.doc_tipo === 'pasaporte' ? 20 : 10}
                      className="form-input"
                      required
                      value={editForm.doc_numero || ''}
                      onChange={(e) => setEditForm({ ...editForm, doc_numero: e.target.value })}
                      placeholder={editForm.doc_tipo === 'pasaporte' ? 'Ej. 994021801 (5 a 20 dígitos)' : 'Ej. 18450921'}
                    />
                  </div>
                </div>
                <div className="form-row-2">
                  <div className="form-group">
                    <label className="form-label">Nombres</label>
                    <input type="text" className="form-input" required value={editForm.nombres || ''} onChange={(e) => setEditForm({ ...editForm, nombres: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Apellidos</label>
                    <input type="text" className="form-input" required value={editForm.apellidos || ''} onChange={(e) => setEditForm({ ...editForm, apellidos: e.target.value })} />
                  </div>
                </div>
                <div className="form-row-2">
                  <div className="form-group">
                    <label className="form-label">País de origen</label>
                    <input type="text" className="form-input" required value={editForm.pais_origen || ''} onChange={(e) => setEditForm({ ...editForm, pais_origen: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Idioma nativo</label>
                    <input type="text" className="form-input" required value={editForm.idioma_nativo || ''} onChange={(e) => setEditForm({ ...editForm, idioma_nativo: e.target.value })} />
                  </div>
                </div>
                <div className="form-row-2">
                  <div className="form-group">
                    <label className="form-label">Teléfono de emergencia</label>
                    <input type="text" className="form-input" required value={editForm.telf_emergencia || ''} onChange={(e) => setEditForm({ ...editForm, telf_emergencia: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Grupo sanguíneo</label>
                    <select className="form-select" value={editForm.grupo_sanguineo || 'O+'} onChange={(e) => setEditForm({ ...editForm, grupo_sanguineo: e.target.value })}>
                      {GRUPOS_SANGUINEOS.map((g) => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Especificaciones de accesibilidad</label>
                  <input type="text" className="form-input" value={editForm.especificaciones_accesibilidad || ''} onChange={(e) => setEditForm({ ...editForm, especificaciones_accesibilidad: e.target.value })} />
                </div>
              </>
            )}

            {user.tipo_usuario === 'Guia' && (
              <>
                <div className="form-group">
                  <label className="form-label">Acreditación oficial</label>
                  <input type="text" className="form-input" required value={editForm.acreditacion_oficial || ''} onChange={(e) => setEditForm({ ...editForm, acreditacion_oficial: e.target.value })} />
                </div>
                <div className="form-row-2">
                  <div className="form-group">
                    <label className="form-label">Estado de zona</label>
                    <select className="form-select" required value={editForm.id_estado || ''} onChange={(e) => setEditForm({ ...editForm, id_estado: e.target.value })}>
                      {estados.map((est) => (
                        <option key={est.id_estado} value={String(est.id_estado)}>{est.nombre_estado}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Municipio asignado</label>
                    <select className="form-select" required value={editForm.id_municipio_zona || ''} onChange={(e) => setEditForm({ ...editForm, id_municipio_zona: e.target.value })}>
                      {municipiosGuia.map((m) => (
                        <option key={m.id_municipio} value={String(m.id_municipio)}>{m.nombre_municipio}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="form-row-2">
                  <div className="form-group">
                    <label className="form-label">Tarifa por hora (VES)</label>
                    <input type="number" step="0.01" min="0.01" className="form-input" required value={editForm.tarifa_hora || ''} onChange={(e) => setEditForm({ ...editForm, tarifa_hora: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Años de trayectoria</label>
                    <input type="number" min="0" max="80" className="form-input" required value={editForm.anos_trayectoria ?? 0} onChange={(e) => setEditForm({ ...editForm, anos_trayectoria: e.target.value })} />
                  </div>
                </div>
                <div className="form-row-2">
                  <div className="form-group">
                    <label className="form-label">Especialidades</label>
                    <input type="text" className="form-input" required value={editForm.especialidades || ''} onChange={(e) => setEditForm({ ...editForm, especialidades: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Idiomas dominados</label>
                    <input type="text" className="form-input" required value={editForm.idiomas_dominados || ''} onChange={(e) => setEditForm({ ...editForm, idiomas_dominados: e.target.value })} />
                  </div>
                </div>
              </>
            )}

            {user.tipo_usuario === 'Comercio' && (
              <>
                <div className="form-row-2">
                  <div className="form-group">
                    <label className="form-label">Categoría comercial</label>
                    <input type="text" className="form-input" required value={editForm.categoria_comercial || ''} onChange={(e) => setEditForm({ ...editForm, categoria_comercial: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Aforo máximo</label>
                    <input type="number" min="1" max="100000" className="form-input" required value={editForm.aforo ?? 1} onChange={(e) => setEditForm({ ...editForm, aforo: e.target.value })} />
                  </div>
                </div>
                <div className="form-row-2">
                  <div className="form-group">
                    <label className="form-label">Permiso sanitario</label>
                    <input type="text" className="form-input" required value={editForm.nro_permiso_sanitario || ''} onChange={(e) => setEditForm({ ...editForm, nro_permiso_sanitario: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Horario de atención</label>
                    <input type="text" className="form-input" required value={editForm.horario_atencion || ''} onChange={(e) => setEditForm({ ...editForm, horario_atencion: e.target.value })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Cuenta bancaria (20 dígitos)</label>
                  <input type="text" className="form-input" required value={editForm.cuenta_bancaria || ''} onChange={(e) => setEditForm({ ...editForm, cuenta_bancaria: e.target.value })} />
                </div>
              </>
            )}

            {user.tipo_usuario === 'Institucion' && (
              <>
                <div className="form-group">
                  <label className="form-label">Alcance territorial</label>
                  <select className="form-select" required value={editForm.nivel_territorial || 'municipal'} onChange={(e) => setEditForm({ ...editForm, nivel_territorial: e.target.value })}>
                    {NIVELES_TERRITORIALES.map((n) => <option key={n} value={n}>{formatNivelLabel(n)}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Persona contacto / enlace</label>
                  <input type="text" className="form-input" required value={editForm.funcionario_enlace || ''} onChange={(e) => setEditForm({ ...editForm, funcionario_enlace: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Decreto de adscripción</label>
                  <input type="text" className="form-input" required value={editForm.decreto_adscripcion || ''} onChange={(e) => setEditForm({ ...editForm, decreto_adscripcion: e.target.value })} />
                </div>
              </>
            )}

            <div className="form-group">
              <label className="form-label">Nueva contraseña (opcional, mín. {PASSWORD_MIN_LENGTH} caracteres)</label>
              <input
                type="password"
                className="form-input"
                minLength={PASSWORD_MIN_LENGTH}
                value={editForm.contrasena || ''}
                onChange={(e) => setEditForm({ ...editForm, contrasena: e.target.value })}
                placeholder={`Déjalo vacío para mantener tu clave actual (mín. ${PASSWORD_MIN_LENGTH} caracteres)`}
              />
            </div>

            <div className="form-row-2">
              <button type="button" className="btn-outline" onClick={() => setEditOpen(false)}>Cancelar</button>
              <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Guardando...' : 'Guardar cambios'}</button>
            </div>
          </form>
        </ModalSheet>
      )}

      {enteOpen && isInstitucion && (
        <ModalSheet title="Registrar ente institucional" subtitle="Solo instituciones autorizadas pueden dar de alta nuevos entes." onClose={() => setEnteOpen(false)}>
          <form onSubmit={handleRegisterEnte}>
            {enteError && (
              <div className="alert-error" style={{ marginBottom: '12px' }}>
                <NavIcon name="alert" size={18} />
                <span>{enteError}</span>
              </div>
            )}

            <div className="form-row-2">
              <div className="form-group">
                <label className="form-label">RIF institucional</label>
                <input type="text" className="form-input" required value={enteForm.rif} onChange={(e) => setEnteForm({ ...enteForm, rif: e.target.value })} placeholder="Ej. G-20009988-1" />
              </div>
              <div className="form-group">
                <label className="form-label">Alcance territorial</label>
                <select className="form-select" required value={enteForm.nivel_territorial} onChange={(e) => setEnteForm({ ...enteForm, nivel_territorial: e.target.value })}>
                  {NIVELES_TERRITORIALES.map((n) => <option key={n} value={n}>{formatNivelLabel(n)}</option>)}
                </select>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Denominación oficial</label>
              <input type="text" className="form-input" required value={enteForm.denominacion_oficial} onChange={(e) => setEnteForm({ ...enteForm, denominacion_oficial: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Persona contacto / enlace</label>
              <input type="text" className="form-input" required value={enteForm.funcionario_enlace} onChange={(e) => setEnteForm({ ...enteForm, funcionario_enlace: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Decreto de adscripción</label>
              <input type="text" className="form-input" required value={enteForm.decreto_adscripcion} onChange={(e) => setEnteForm({ ...enteForm, decreto_adscripcion: e.target.value })} />
            </div>
            <div className="form-row-2">
              <div className="form-group">
                <label className="form-label">Contraseña (mín. {PASSWORD_MIN_LENGTH})</label>
                <input
                  type="password"
                  className="form-input"
                  required
                  minLength={PASSWORD_MIN_LENGTH}
                  value={enteForm.contrasena}
                  onChange={(e) => setEnteForm({ ...enteForm, contrasena: e.target.value })}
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
                  value={enteForm.confirm_contrasena}
                  onChange={(e) => setEnteForm({ ...enteForm, confirm_contrasena: e.target.value })}
                />
              </div>
            </div>

            <div className="form-row-2">
              <button type="button" className="btn-outline" onClick={() => setEnteOpen(false)}>Cancelar</button>
              <button type="submit" className="btn-primary" disabled={savingEnte}>{savingEnte ? 'Registrando...' : 'Registrar ente'}</button>
            </div>
          </form>
        </ModalSheet>
      )}
    </div>
  );
}
