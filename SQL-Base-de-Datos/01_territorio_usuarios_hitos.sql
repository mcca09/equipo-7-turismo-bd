-- ============================================================================
-- PROYECTO: Plataforma de Rutas Turísticas y Culturales de Venezuela
--           (RutasVenezuela)
-- AUTORA:   Mariana Alejandra Cabrera Cisneros (Grupo 7 - UCAB)
-- MÓDULO:   Delimitación Territorial, Usuarios/Actores, Hitos Turísticos,
--           Credenciales Digitales y Bitácora de Auditoría
-- ENTIDADES: ESTADO, MUNICIPIO, PARROQUIA, USUARIO, VISITANTE, GUIA,
--            COMERCIO, INSTITUCION, HITO_TURISTICO, HITO_CATEGORIA,
--            CREDENCIAL_DIGITAL, AUDITORIA_TERRITORIO_HITOS
-- MOTOR:    PostgreSQL 19 (Modelo Relacional - Navathe)
-- ============================================================================

-- ============================================================================
-- SECCIÓN 1: SECUENCIAS Y CREACIÓN DE TABLAS (PKs Y FKs POR SECUENCIA)
--            Autora: Mariana Alejandra Cabrera Cisneros
-- ============================================================================

CREATE SEQUENCE seq_estado_id
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

CREATE SEQUENCE seq_municipio_id
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

CREATE SEQUENCE seq_parroquia_id
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

CREATE SEQUENCE seq_usuario_id
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

CREATE SEQUENCE seq_hito_id
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

CREATE SEQUENCE seq_credencial_cod
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

CREATE SEQUENCE seq_auditoria_id
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

CREATE TABLE estado (
    id_estado     INT         CONSTRAINT PK_estado PRIMARY KEY DEFAULT nextval('seq_estado_id'),
    nombre_estado VARCHAR(80) NOT NULL
        CONSTRAINT AK_estado UNIQUE
        CONSTRAINT DOM_estado__nombre_estado CHECK (length(trim(nombre_estado)) > 0)
);

CREATE TABLE municipio (
    id_municipio     INT         CONSTRAINT PK_municipio PRIMARY KEY DEFAULT nextval('seq_municipio_id'),
    id_estado        INT         NOT NULL,
    nombre_municipio VARCHAR(80) NOT NULL
        CONSTRAINT DOM_municipio__nombre_municipio CHECK (length(trim(nombre_municipio)) > 0),
    CONSTRAINT FK_municipio_estado FOREIGN KEY (id_estado) REFERENCES estado(id_estado),
    CONSTRAINT AK_municipio UNIQUE (id_estado, nombre_municipio)
);

CREATE TABLE parroquia (
    id_parroquia     INT         CONSTRAINT PK_parroquia PRIMARY KEY DEFAULT nextval('seq_parroquia_id'),
    id_municipio     INT         NOT NULL,
    nombre_parroquia VARCHAR(80) NOT NULL
        CONSTRAINT DOM_parroquia__nombre_parroquia CHECK (length(trim(nombre_parroquia)) > 0),
    CONSTRAINT FK_parroquia_municipio FOREIGN KEY (id_municipio) REFERENCES municipio(id_municipio),
    CONSTRAINT AK_parroquia UNIQUE (id_municipio, nombre_parroquia)
);

CREATE TABLE usuario (
    id_usuario   INT          CONSTRAINT PK_usuario PRIMARY KEY DEFAULT nextval('seq_usuario_id'),
    contrasena   VARCHAR(255) NOT NULL
        CONSTRAINT DOM_usuario__contrasena CHECK (length(trim(contrasena)) >= 8),
    tipo_usuario VARCHAR(20)  NOT NULL
        CONSTRAINT DOM_usuario__tipo_usuario CHECK (tipo_usuario IN ('Visitante', 'Guia', 'Comercio', 'Institucion'))
);

CREATE TABLE visitante (
    id_usuario                     INT          CONSTRAINT PK_visitante PRIMARY KEY,
    doc_tipo                       VARCHAR(15)  NOT NULL
        CONSTRAINT DOM_visitante__doc_tipo CHECK (doc_tipo IN ('cedula', 'pasaporte')),
    doc_numero                     VARCHAR(20)  NOT NULL,
    nombres                        VARCHAR(100) NOT NULL,
    apellidos                      VARCHAR(100) NOT NULL,
    pais_origen                    VARCHAR(80)  NOT NULL,
    idioma_nativo                  VARCHAR(50)  NOT NULL,
    telf_emergencia                VARCHAR(25)  NOT NULL,
    grupo_sanguineo                VARCHAR(10)
        CONSTRAINT DOM_visitante__grupo_sanguineo CHECK (
            grupo_sanguineo IS NULL
            OR grupo_sanguineo IN ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')
        ),
    especificaciones_accesibilidad TEXT,
    CONSTRAINT FK_visitante_usuario FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario),
    CONSTRAINT AK_visitante UNIQUE (doc_tipo, doc_numero),
    CONSTRAINT EXP_visitante_R_1 CHECK (
        length(trim(doc_numero)) > 0
        AND (
            (doc_tipo = 'cedula' AND doc_numero ~ '^[0-9]{6,10}$')
            OR (doc_tipo = 'pasaporte' AND doc_numero ~ '^[0-9]{5,20}$')
        )
    )
);

CREATE TABLE guia (
    id_usuario           INT            CONSTRAINT PK_guia PRIMARY KEY,
    nro_rtn              VARCHAR(30)    NOT NULL
        CONSTRAINT DOM_guia__nro_rtn CHECK (length(trim(nro_rtn)) > 0),
    cod_licencia         VARCHAR(30)    NOT NULL
        CONSTRAINT DOM_guia__cod_licencia CHECK (length(trim(cod_licencia)) > 0),
    acreditacion_oficial VARCHAR(100)   NOT NULL,
    anos_trayectoria     INT            NOT NULL
        CONSTRAINT DOM_guia__anos_trayectoria CHECK (anos_trayectoria >= 0),
    especialidades       TEXT           NOT NULL,
    idiomas_dominados    VARCHAR(150)   NOT NULL,
    tarifa_hora          NUMERIC(10, 2) NOT NULL
        CONSTRAINT DOM_guia__tarifa_hora CHECK (tarifa_hora > 0),
    id_municipio_zona    INT            NOT NULL,
    CONSTRAINT FK_guia_usuario FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario),
    CONSTRAINT FK_guia_municipio FOREIGN KEY (id_municipio_zona) REFERENCES municipio(id_municipio),
    CONSTRAINT AK_guia UNIQUE (nro_rtn, cod_licencia)
);

CREATE TABLE comercio (
    id_usuario            INT          CONSTRAINT PK_comercio PRIMARY KEY,
    rif                   VARCHAR(20)  NOT NULL
        CONSTRAINT AK_comercio_rif UNIQUE
        CONSTRAINT DOM_comercio__rif CHECK (length(trim(rif)) > 0),
    razon_social          VARCHAR(150) NOT NULL
        CONSTRAINT AK_comercio_razon_social UNIQUE
        CONSTRAINT DOM_comercio__razon_social CHECK (length(trim(razon_social)) > 0),
    categoria_comercial   VARCHAR(80)  NOT NULL,
    aforo                 INT          NOT NULL
        CONSTRAINT DOM_comercio__aforo CHECK (aforo > 0),
    nro_permiso_sanitario VARCHAR(50)  NOT NULL
        CONSTRAINT DOM_comercio__nro_permiso_sanitario CHECK (length(trim(nro_permiso_sanitario)) > 0),
    horario_atencion      VARCHAR(100) NOT NULL,
    cuenta_bancaria       VARCHAR(30)  NOT NULL,
    CONSTRAINT FK_comercio_usuario FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario)
);

CREATE TABLE institucion (
    id_usuario           INT          CONSTRAINT PK_institucion PRIMARY KEY,
    rif                  VARCHAR(20)  NOT NULL
        CONSTRAINT AK_institucion_rif UNIQUE
        CONSTRAINT DOM_institucion__rif CHECK (length(trim(rif)) > 0),
    denominacion_oficial VARCHAR(150) NOT NULL
        CONSTRAINT AK_institucion_denominacion_oficial UNIQUE
        CONSTRAINT DOM_institucion__denominacion_oficial CHECK (length(trim(denominacion_oficial)) > 0),
    nivel_territorial    VARCHAR(20)  NOT NULL
        CONSTRAINT DOM_institucion__nivel_territorial CHECK (nivel_territorial IN ('nacional', 'estatal', 'municipal')),
    funcionario_enlace   VARCHAR(120) NOT NULL,
    decreto_adscripcion  VARCHAR(120) NOT NULL,
    CONSTRAINT FK_institucion_usuario FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario)
);

CREATE TABLE hito_turistico (
    id_hito          INT            CONSTRAINT PK_hito_turistico PRIMARY KEY DEFAULT nextval('seq_hito_id'),
    id_parroquia     INT            NOT NULL,
    nombre_hito      VARCHAR(120)   NOT NULL
        CONSTRAINT DOM_hito_turistico__nombre_hito CHECK (length(trim(nombre_hito)) > 0),
    estado_operativo VARCHAR(35)    NOT NULL
        CONSTRAINT DOM_hito_turistico__estado_operativo CHECK (estado_operativo IN (
            'Disponible',
            'En restauración',
            'Clausurado temporalmente',
            'Cerrado permanentemente'
        )),
    horario_visita   VARCHAR(100),
    es_libre_acceso  BOOLEAN        NOT NULL,
    descripcion      TEXT           NOT NULL,
    latitud          NUMERIC(10, 7) NOT NULL
        CONSTRAINT DOM_hito_turistico__latitud CHECK (latitud BETWEEN -90 AND 90),
    longitud         NUMERIC(10, 7) NOT NULL
        CONSTRAINT DOM_hito_turistico__longitud CHECK (longitud BETWEEN -180 AND 180),
    altitud          NUMERIC(8, 2)  NOT NULL,
    CONSTRAINT FK_hito_turistico_parroquia FOREIGN KEY (id_parroquia) REFERENCES parroquia(id_parroquia),
    CONSTRAINT AK_hito_turistico UNIQUE (id_parroquia, nombre_hito)
);

CREATE TABLE hito_categoria (
    id_hito   INT         NOT NULL,
    categoria VARCHAR(30) NOT NULL
        CONSTRAINT DOM_hito_categoria__categoria CHECK (categoria IN ('hito_turistico', 'hito_cultural', 'hito_natural')),
    CONSTRAINT PK_hito_categoria PRIMARY KEY (id_hito, categoria),
    CONSTRAINT FK_hito_categoria_hito_turistico FOREIGN KEY (id_hito) REFERENCES hito_turistico(id_hito)
);

CREATE TABLE credencial_digital (
    cod_verificacion   VARCHAR(40)    CONSTRAINT PK_credencial_digital PRIMARY KEY DEFAULT ('RV-' || LPAD(nextval('seq_credencial_cod')::TEXT, 6, '0')),
    id_visitante       INT            NOT NULL,
    id_hito            INT            NOT NULL,
    id_comercio        INT,
    id_guia            INT,
    fecha_hora_visita  TIMESTAMP      NOT NULL,
    monto_abonado      NUMERIC(10, 2) NOT NULL
        CONSTRAINT DOM_credencial_digital__monto_abonado CHECK (monto_abonado >= 0),
    cant_beneficiarios INT            NOT NULL
        CONSTRAINT DOM_credencial_digital__cant_beneficiarios CHECK (cant_beneficiarios >= 1),
    estado             VARCHAR(20)    NOT NULL
        CONSTRAINT DOM_credencial_digital__estado CHECK (estado IN ('emitido', 'canjeado', 'cancelado', 'vencido')),
    CONSTRAINT FK_credencial_digital_visitante FOREIGN KEY (id_visitante) REFERENCES visitante(id_usuario),
    CONSTRAINT FK_credencial_digital_hito_turistico FOREIGN KEY (id_hito) REFERENCES hito_turistico(id_hito),
    CONSTRAINT FK_credencial_digital_comercio FOREIGN KEY (id_comercio) REFERENCES comercio(id_usuario),
    CONSTRAINT FK_credencial_digital_guia FOREIGN KEY (id_guia) REFERENCES guia(id_usuario)
);

CREATE TABLE auditoria_territorio_hitos (
    id_auditoria     BIGINT      CONSTRAINT PK_auditoria_territorio_hitos PRIMARY KEY DEFAULT nextval('seq_auditoria_id'),
    tabla_afectada   VARCHAR(60) NOT NULL,
    operacion        VARCHAR(10) NOT NULL
        CONSTRAINT DOM_auditoria_territorio_hitos__operacion CHECK (operacion IN ('INSERT', 'UPDATE', 'DELETE')),
    clave_registro   TEXT,
    usuario_bd       VARCHAR(80) NOT NULL DEFAULT SESSION_USER,
    fecha_hora       TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    datos_anteriores JSONB,
    datos_nuevos     JSONB
);

-- Propiedad explícita de todas las secuencias (pg_depend)
ALTER SEQUENCE seq_estado_id      OWNED BY estado.id_estado;
ALTER SEQUENCE seq_municipio_id   OWNED BY municipio.id_municipio;
ALTER SEQUENCE seq_parroquia_id   OWNED BY parroquia.id_parroquia;
ALTER SEQUENCE seq_usuario_id     OWNED BY usuario.id_usuario;
ALTER SEQUENCE seq_hito_id        OWNED BY hito_turistico.id_hito;
ALTER SEQUENCE seq_credencial_cod OWNED BY credencial_digital.cod_verificacion;
ALTER SEQUENCE seq_auditoria_id   OWNED BY auditoria_territorio_hitos.id_auditoria;

-- ============================================================================
-- SECCIÓN 2: FUNCIONES, TRIGGERS, PROCEDIMIENTOS Y REPORTES (PL/pgSQL)
--            Autora: Mariana Alejandra Cabrera Cisneros
-- ============================================================================

-- 2.1. Regla 4.2.2: Todo Estado debe poseer al menos un Municipio asociado
CREATE OR REPLACE FUNCTION fn_verificar_estado_tiene_municipio()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_id_estado estado.id_estado%TYPE;
    v_count     INT;
BEGIN
    v_id_estado := COALESCE(NEW.id_estado, OLD.id_estado);

    IF EXISTS (SELECT 1 FROM estado WHERE id_estado = v_id_estado) THEN
        SELECT COUNT(*) INTO v_count
        FROM municipio
        WHERE id_estado = v_id_estado;

        IF v_count < 1 THEN
            RAISE EXCEPTION 'El estado (id_estado=%) debe tener al menos un municipio asociado (Regla 4.2.2).', v_id_estado;
        END IF;
    END IF;

    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE CONSTRAINT TRIGGER trg_estado_min_municipio
AFTER INSERT OR UPDATE ON estado
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW
EXECUTE FUNCTION fn_verificar_estado_tiene_municipio();

CREATE CONSTRAINT TRIGGER trg_municipio_no_dejar_estado_vacio
AFTER DELETE OR UPDATE ON municipio
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW
EXECUTE FUNCTION fn_verificar_estado_tiene_municipio();

-- 2.1b. Regla: Todo Municipio debe poseer al menos una Parroquia asociada
CREATE OR REPLACE FUNCTION fn_verificar_municipio_tiene_parroquia()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_id_municipio municipio.id_municipio%TYPE;
    v_count        INT;
BEGIN
    v_id_municipio := COALESCE(NEW.id_municipio, OLD.id_municipio);

    IF EXISTS (SELECT 1 FROM municipio WHERE id_municipio = v_id_municipio) THEN
        SELECT COUNT(*) INTO v_count
        FROM parroquia
        WHERE id_municipio = v_id_municipio;

        IF v_count < 1 THEN
            RAISE EXCEPTION 'El municipio (id_municipio=%) debe tener al menos una parroquia asociada.', v_id_municipio;
        END IF;
    END IF;

    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE CONSTRAINT TRIGGER trg_municipio_min_parroquia
AFTER INSERT OR UPDATE ON municipio
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW
EXECUTE FUNCTION fn_verificar_municipio_tiene_parroquia();

CREATE CONSTRAINT TRIGGER trg_parroquia_no_dejar_municipio_vacio
AFTER DELETE OR UPDATE OF id_municipio ON parroquia
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW
EXECUTE FUNCTION fn_verificar_municipio_tiene_parroquia();

-- 2.2. Regla 4.2.8: Especialización Total y Disjunta (d, t) de USUARIO
CREATE OR REPLACE FUNCTION fn_verificar_especializacion_total_usuario()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_id    usuario.id_usuario%TYPE;
    v_total INT := 0;
BEGIN
    v_id := COALESCE(NEW.id_usuario, OLD.id_usuario);

    SELECT
        (CASE WHEN v.id_usuario IS NOT NULL THEN 1 ELSE 0 END) +
        (CASE WHEN g.id_usuario IS NOT NULL THEN 1 ELSE 0 END) +
        (CASE WHEN c.id_usuario IS NOT NULL THEN 1 ELSE 0 END) +
        (CASE WHEN i.id_usuario IS NOT NULL THEN 1 ELSE 0 END)
    INTO v_total
    FROM usuario u
    LEFT JOIN visitante v   ON v.id_usuario = u.id_usuario
    LEFT JOIN guia g        ON g.id_usuario = u.id_usuario
    LEFT JOIN comercio c    ON c.id_usuario = u.id_usuario
    LEFT JOIN institucion i ON i.id_usuario = u.id_usuario
    WHERE u.id_usuario = v_id;

    IF FOUND AND v_total <> 1 THEN
        RAISE EXCEPTION 'El usuario % debe pertenecer a exactamente una subclase (Regla 4.2.8). Encontradas: %.', v_id, v_total;
    END IF;

    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE CONSTRAINT TRIGGER trg_usuario_especializacion_total
AFTER INSERT OR UPDATE ON usuario
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW
EXECUTE FUNCTION fn_verificar_especializacion_total_usuario();

CREATE CONSTRAINT TRIGGER trg_visitante_no_dejar_usuario_huerfano
AFTER DELETE ON visitante
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW
EXECUTE FUNCTION fn_verificar_especializacion_total_usuario();

CREATE CONSTRAINT TRIGGER trg_guia_no_dejar_usuario_huerfano
AFTER DELETE ON guia
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW
EXECUTE FUNCTION fn_verificar_especializacion_total_usuario();

CREATE CONSTRAINT TRIGGER trg_comercio_no_dejar_usuario_huerfano
AFTER DELETE ON comercio
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW
EXECUTE FUNCTION fn_verificar_especializacion_total_usuario();

CREATE CONSTRAINT TRIGGER trg_institucion_no_dejar_usuario_huerfano
AFTER DELETE ON institucion
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW
EXECUTE FUNCTION fn_verificar_especializacion_total_usuario();

CREATE OR REPLACE FUNCTION fn_verificar_disjuncion_subclase_usuario()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_tipo_usuario      usuario.tipo_usuario%TYPE;
    v_subclase_esperada usuario.tipo_usuario%TYPE := TG_ARGV[0];
    v_otra_subclase     INT := 0;
BEGIN
    SELECT tipo_usuario INTO v_tipo_usuario
    FROM usuario
    WHERE id_usuario = NEW.id_usuario;

    IF v_tipo_usuario IS NULL THEN
        RAISE EXCEPTION 'No existe el usuario con id_usuario = %.', NEW.id_usuario;
    END IF;

    IF v_tipo_usuario <> v_subclase_esperada THEN
        RAISE EXCEPTION 'El usuario % tiene tipo_usuario "%" y no puede registrarse en la subclase "%".',
            NEW.id_usuario, v_tipo_usuario, v_subclase_esperada;
    END IF;

    IF v_subclase_esperada <> 'Visitante' AND EXISTS (SELECT 1 FROM visitante WHERE id_usuario = NEW.id_usuario) THEN
        v_otra_subclase := v_otra_subclase + 1;
    END IF;
    IF v_subclase_esperada <> 'Guia' AND EXISTS (SELECT 1 FROM guia WHERE id_usuario = NEW.id_usuario) THEN
        v_otra_subclase := v_otra_subclase + 1;
    END IF;
    IF v_subclase_esperada <> 'Comercio' AND EXISTS (SELECT 1 FROM comercio WHERE id_usuario = NEW.id_usuario) THEN
        v_otra_subclase := v_otra_subclase + 1;
    END IF;
    IF v_subclase_esperada <> 'Institucion' AND EXISTS (SELECT 1 FROM institucion WHERE id_usuario = NEW.id_usuario) THEN
        v_otra_subclase := v_otra_subclase + 1;
    END IF;

    IF v_otra_subclase > 0 THEN
        RAISE EXCEPTION 'Violación de disjunción (Regla 4.2.8): el usuario % ya pertenece a otra subclase.', NEW.id_usuario;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_visitante_disjunto
BEFORE INSERT OR UPDATE OF id_usuario ON visitante
FOR EACH ROW EXECUTE FUNCTION fn_verificar_disjuncion_subclase_usuario('Visitante');

CREATE TRIGGER trg_guia_disjunto
BEFORE INSERT OR UPDATE OF id_usuario ON guia
FOR EACH ROW EXECUTE FUNCTION fn_verificar_disjuncion_subclase_usuario('Guia');

CREATE TRIGGER trg_comercio_disjunto
BEFORE INSERT OR UPDATE OF id_usuario ON comercio
FOR EACH ROW EXECUTE FUNCTION fn_verificar_disjuncion_subclase_usuario('Comercio');

CREATE TRIGGER trg_institucion_disjunto
BEFORE INSERT OR UPDATE OF id_usuario ON institucion
FOR EACH ROW EXECUTE FUNCTION fn_verificar_disjuncion_subclase_usuario('Institucion');

-- 2.2b. Normalización y validación de documento de identidad del Visitante (doc_tipo / doc_numero)
CREATE OR REPLACE FUNCTION fn_validar_documento_visitante()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    NEW.doc_tipo   := lower(trim(COALESCE(NEW.doc_tipo, '')));
    NEW.doc_numero := trim(COALESCE(NEW.doc_numero, ''));

    IF NEW.doc_tipo NOT IN ('cedula', 'pasaporte') THEN
        RAISE EXCEPTION 'Tipo de documento inválido ("%"). Debe ser "cedula" o "pasaporte".', NEW.doc_tipo;
    END IF;

    IF NEW.doc_tipo = 'cedula' THEN
        IF NEW.doc_numero !~ '^[0-9]{6,10}$' THEN
            RAISE EXCEPTION 'Número de cédula inválido ("%"). Debe contener entre 6 y 10 dígitos numéricos.', NEW.doc_numero;
        END IF;
    ELSE
        IF NEW.doc_numero !~ '^[0-9]{5,20}$' THEN
            RAISE EXCEPTION 'Número de pasaporte inválido ("%"). Debe contener entre 5 y 20 dígitos numéricos.', NEW.doc_numero;
        END IF;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_validar_documento_visitante
BEFORE INSERT OR UPDATE OF doc_tipo, doc_numero ON visitante
FOR EACH ROW
EXECUTE FUNCTION fn_validar_documento_visitante();

-- 2.3. Regla 4.2.24: Todo Hito Turístico debe tener entre 1 y 3 categorías
CREATE OR REPLACE FUNCTION fn_verificar_hito_tiene_categoria()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_id_hito hito_turistico.id_hito%TYPE;
    v_count   INT;
BEGIN
    v_id_hito := COALESCE(NEW.id_hito, OLD.id_hito);

    IF EXISTS (SELECT 1 FROM hito_turistico WHERE id_hito = v_id_hito) THEN
        SELECT COUNT(*) INTO v_count
        FROM hito_categoria
        WHERE id_hito = v_id_hito;

        IF v_count < 1 OR v_count > 3 THEN
            RAISE EXCEPTION 'El hito (id_hito=%) debe poseer entre 1 y 3 categorías asignadas (Regla 4.2.24). Actuales: %.',
                v_id_hito, v_count;
        END IF;
    END IF;

    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE CONSTRAINT TRIGGER trg_hito_min_categoria
AFTER INSERT OR UPDATE ON hito_turistico
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW
EXECUTE FUNCTION fn_verificar_hito_tiene_categoria();

CREATE CONSTRAINT TRIGGER trg_hito_categoria_conteo
AFTER INSERT OR DELETE OR UPDATE ON hito_categoria
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW
EXECUTE FUNCTION fn_verificar_hito_tiene_categoria();

-- 2.3b. Regla REQ-CRUD-08: Impedir cierre permanente o eliminación de Hito con credenciales emitidas activas
CREATE OR REPLACE FUNCTION fn_validar_eliminacion_hito()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_activas INT;
BEGIN
    IF TG_OP = 'DELETE'
       OR (TG_OP = 'UPDATE' AND NEW.estado_operativo = 'Cerrado permanentemente' AND OLD.estado_operativo <> 'Cerrado permanentemente') THEN
        SELECT COUNT(*) INTO v_activas
        FROM credencial_digital
        WHERE id_hito = OLD.id_hito
          AND estado = 'emitido';

        IF v_activas > 0 THEN
            RAISE EXCEPTION 'No se puede cerrar permanentemente ni eliminar el hito "%" (id_hito=%) porque posee % credencial(es) activa(s) en estado "emitido" (REQ-CRUD-08).',
                OLD.nombre_hito, OLD.id_hito, v_activas;
        END IF;
    END IF;

    IF TG_OP = 'DELETE' THEN
        RETURN OLD;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_validar_eliminacion_hito
BEFORE UPDATE OF estado_operativo OR DELETE ON hito_turistico
FOR EACH ROW
EXECUTE FUNCTION fn_validar_eliminacion_hito();

-- 2.4. Reglas 4.2.27, 4.2.28 y REQ-CRUD-20: Validación integral de Credencial Digital
CREATE OR REPLACE FUNCTION fn_validar_canje_credencial()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_estado_op      hito_turistico.estado_operativo%TYPE;
    v_libre_acceso   hito_turistico.es_libre_acceso%TYPE;
    v_horario_visita hito_turistico.horario_visita%TYPE;
    v_nombre_hito    hito_turistico.nombre_hito%TYPE;
    v_horas          TEXT[];
    v_hora_visita    TIME;
    v_apertura       TIME;
    v_cierre         TIME;
BEGIN
    IF NEW.id_comercio IS NOT NULL AND NEW.id_guia IS NOT NULL THEN
        RAISE EXCEPTION 'La credencial "%" no puede tener simultáneamente un comercio y un guía validador (Regla 4.2.28).',
            NEW.cod_verificacion;
    END IF;

    IF TG_OP = 'UPDATE' AND OLD.estado = 'canjeado' THEN
        IF NEW.estado <> 'canjeado' THEN
            RAISE EXCEPTION 'No se puede revertir ni anular la credencial "%" porque ya fue canjeada (Regla 4.2.27).',
                OLD.cod_verificacion;
        END IF;

        RAISE EXCEPTION 'La credencial "%" ya fue canjeada previamente y no puede reutilizarse ni modificarse (Regla 4.2.27).',
            NEW.cod_verificacion;
    END IF;

    IF TG_OP = 'UPDATE' AND NEW.estado IN ('cancelado', 'vencido') AND OLD.estado <> 'emitido' THEN
        RAISE EXCEPTION 'Solo se pueden cancelar o vencer credenciales en estado "emitido" (estado actual de "%": "%").',
            OLD.cod_verificacion, OLD.estado;
    END IF;

    IF TG_OP = 'UPDATE' AND OLD.estado IN ('cancelado', 'vencido') AND NEW.estado = 'canjeado' THEN
        RAISE EXCEPTION 'No se puede canjear la credencial "%" porque su estado actual es "%".',
            NEW.cod_verificacion, OLD.estado;
    END IF;

    IF NEW.estado = 'canjeado' THEN
        IF NEW.id_comercio IS NULL AND NEW.id_guia IS NULL THEN
            RAISE EXCEPTION 'Una credencial canjeada debe tener exactamente un validador (id_comercio o id_guia) (Regla 4.2.28).';
        END IF;
    END IF;

    IF TG_OP = 'INSERT' OR NEW.estado IN ('emitido', 'canjeado') THEN
        SELECT estado_operativo, es_libre_acceso, horario_visita, nombre_hito
        INTO v_estado_op, v_libre_acceso, v_horario_visita, v_nombre_hito
        FROM hito_turistico
        WHERE id_hito = NEW.id_hito;

        IF v_estado_op <> 'Disponible' THEN
            RAISE EXCEPTION 'No se puede % la credencial: el hito "%" está en estado "%".',
                CASE WHEN NEW.estado = 'canjeado' THEN 'canjear' ELSE 'emitir' END,
                v_nombre_hito, v_estado_op;
        END IF;

        IF NOT v_libre_acceso THEN
            v_horas := regexp_match(v_horario_visita, '(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})');
            IF v_horas IS NULL THEN
                RAISE EXCEPTION 'El hito "%" no posee un rango horario válido (HH:MM - HH:MM) para validar la visita (Regla 4.2.27).',
                    v_nombre_hito;
            END IF;

            v_apertura    := v_horas[1]::TIME;
            v_cierre      := v_horas[2]::TIME;
            v_hora_visita := NEW.fecha_hora_visita::TIME;

            IF v_hora_visita < v_apertura OR v_hora_visita > v_cierre THEN
                RAISE EXCEPTION 'La hora de visita (%) está fuera del horario autorizado del hito (% - %) (Regla 4.2.27).',
                    v_hora_visita, v_apertura, v_cierre;
            END IF;
        END IF;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_validar_canje_credencial
BEFORE INSERT OR UPDATE ON credencial_digital
FOR EACH ROW
EXECUTE FUNCTION fn_validar_canje_credencial();

-- 2.4b. Validación de horario obligatorio y formato válido cuando el hito no es de libre acceso
CREATE OR REPLACE FUNCTION fn_validar_horario_hito()
RETURNS TRIGGER AS $$
DECLARE
    v_horas    TEXT[];
    v_apertura TIME;
    v_cierre   TIME;
BEGIN
    IF NEW.es_libre_acceso = FALSE THEN
        IF NEW.horario_visita IS NULL OR length(trim(NEW.horario_visita)) = 0 THEN
            RAISE EXCEPTION 'El hito "%" no es de libre acceso y debe tener un horario_visita definido.', NEW.nombre_hito;
        END IF;

        v_horas := regexp_match(NEW.horario_visita, '(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})');
        IF v_horas IS NULL THEN
            RAISE EXCEPTION 'El horario_visita "%" del hito "%" debe incluir un rango válido (ej. 09:00 - 17:00).',
                NEW.horario_visita, NEW.nombre_hito;
        END IF;

        v_apertura := v_horas[1]::TIME;
        v_cierre   := v_horas[2]::TIME;

        IF v_apertura >= v_cierre THEN
            RAISE EXCEPTION 'En el hito "%", la hora de apertura (%) debe ser menor que la hora de cierre (%).',
                NEW.nombre_hito, v_apertura, v_cierre;
        END IF;
    ELSE
        IF NEW.horario_visita IS NOT NULL AND length(trim(NEW.horario_visita)) > 0 THEN
            RAISE EXCEPTION 'El hito "%" es de libre acceso y no debe tener horario_visita definido.', NEW.nombre_hito;
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_validar_horario_hito
BEFORE INSERT OR UPDATE ON hito_turistico
FOR EACH ROW
EXECUTE FUNCTION fn_validar_horario_hito();

-- 2.4c. Auditoría automática (Punto 12): registra INSERT, UPDATE y DELETE en todas las tablas del módulo
CREATE OR REPLACE FUNCTION fn_auditar_cambios()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_old   JSONB := NULL;
    v_new   JSONB := NULL;
    v_clave TEXT  := NULL;
BEGIN
    IF TG_OP IN ('UPDATE', 'DELETE') THEN
        v_old := to_jsonb(OLD);
        IF TG_TABLE_NAME = 'usuario' THEN
            v_old := v_old - 'contrasena';
        END IF;
    END IF;

    IF TG_OP IN ('INSERT', 'UPDATE') THEN
        v_new := to_jsonb(NEW);
        IF TG_TABLE_NAME = 'usuario' THEN
            v_new := v_new - 'contrasena';
        END IF;
    END IF;

    CASE TG_TABLE_NAME
        WHEN 'estado' THEN
            v_clave := COALESCE(v_new->>'id_estado', v_old->>'id_estado');
        WHEN 'municipio' THEN
            v_clave := COALESCE(v_new->>'id_municipio', v_old->>'id_municipio');
        WHEN 'parroquia' THEN
            v_clave := COALESCE(v_new->>'id_parroquia', v_old->>'id_parroquia');
        WHEN 'usuario', 'visitante', 'guia', 'comercio', 'institucion' THEN
            v_clave := COALESCE(v_new->>'id_usuario', v_old->>'id_usuario');
        WHEN 'hito_turistico' THEN
            v_clave := COALESCE(v_new->>'id_hito', v_old->>'id_hito');
        WHEN 'hito_categoria' THEN
            v_clave := COALESCE(v_new->>'id_hito', v_old->>'id_hito') || ':' || COALESCE(v_new->>'categoria', v_old->>'categoria');
        WHEN 'credencial_digital' THEN
            v_clave := COALESCE(v_new->>'cod_verificacion', v_old->>'cod_verificacion');
        ELSE
            v_clave := NULL;
    END CASE;

    INSERT INTO auditoria_territorio_hitos (
        tabla_afectada, operacion, clave_registro, usuario_bd, datos_anteriores, datos_nuevos
    ) VALUES (
        TG_TABLE_NAME, TG_OP, v_clave, SESSION_USER, v_old, v_new
    );

    IF TG_OP = 'DELETE' THEN
        RETURN OLD;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_auditoria_estado
AFTER INSERT OR UPDATE OR DELETE ON estado
FOR EACH ROW EXECUTE FUNCTION fn_auditar_cambios();

CREATE TRIGGER trg_auditoria_municipio
AFTER INSERT OR UPDATE OR DELETE ON municipio
FOR EACH ROW EXECUTE FUNCTION fn_auditar_cambios();

CREATE TRIGGER trg_auditoria_parroquia
AFTER INSERT OR UPDATE OR DELETE ON parroquia
FOR EACH ROW EXECUTE FUNCTION fn_auditar_cambios();

CREATE TRIGGER trg_auditoria_usuario
AFTER INSERT OR UPDATE OR DELETE ON usuario
FOR EACH ROW EXECUTE FUNCTION fn_auditar_cambios();

CREATE TRIGGER trg_auditoria_visitante
AFTER INSERT OR UPDATE OR DELETE ON visitante
FOR EACH ROW EXECUTE FUNCTION fn_auditar_cambios();

CREATE TRIGGER trg_auditoria_guia
AFTER INSERT OR UPDATE OR DELETE ON guia
FOR EACH ROW EXECUTE FUNCTION fn_auditar_cambios();

CREATE TRIGGER trg_auditoria_comercio
AFTER INSERT OR UPDATE OR DELETE ON comercio
FOR EACH ROW EXECUTE FUNCTION fn_auditar_cambios();

CREATE TRIGGER trg_auditoria_institucion
AFTER INSERT OR UPDATE OR DELETE ON institucion
FOR EACH ROW EXECUTE FUNCTION fn_auditar_cambios();

CREATE TRIGGER trg_auditoria_hito_turistico
AFTER INSERT OR UPDATE OR DELETE ON hito_turistico
FOR EACH ROW EXECUTE FUNCTION fn_auditar_cambios();

CREATE TRIGGER trg_auditoria_hito_categoria
AFTER INSERT OR UPDATE OR DELETE ON hito_categoria
FOR EACH ROW EXECUTE FUNCTION fn_auditar_cambios();

CREATE TRIGGER trg_auditoria_credencial_digital
AFTER INSERT OR UPDATE OR DELETE ON credencial_digital
FOR EACH ROW EXECUTE FUNCTION fn_auditar_cambios();

-- 2.5. Procedimiento almacenado para canjear una Credencial Digital (REQ-CRUD-19)
CREATE OR REPLACE PROCEDURE sp_canjear_credencial(
    p_cod_verificacion VARCHAR(40),
    p_id_comercio      INT DEFAULT NULL,
    p_id_guia          INT DEFAULT NULL
)
LANGUAGE plpgsql AS $$
BEGIN
    UPDATE credencial_digital
    SET estado      = 'canjeado',
        id_comercio = p_id_comercio,
        id_guia     = p_id_guia
    WHERE cod_verificacion = p_cod_verificacion;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'No existe la credencial "%".', p_cod_verificacion;
    END IF;
END;
$$;

-- 2.6. Función y Vista Reporte REP-01: Consolidado Demográfico de Usuarios y Actores por Parroquia (Mariana Cabrera)
-- Nota de diseño sin doble conteo:
--   * Filtros por ID (p_id_estado, p_id_municipio, p_id_parroquia) para evitar ambigüedades por homónimos.
--   * total_visitantes: visitantes distintos que han reservado credenciales en hitos de la parroquia.
--   * total_guias: guías asignados al municipio (atribuidos una sola vez por municipio en su primera parroquia
--     mediante ROW_NUMBER() OVER (PARTITION BY m.id_municipio ORDER BY p.id_parroquia) = 1).
--   * total_comercios: comercios distintos validadores en la parroquia.
--   * total_instituciones: 0 por fila parroquial, dado que en el ERE `institucion` no posee FK a `parroquia`
--     (solo `nivel_territorial`); los totales globales reales están en `vw_resumen_global_actores`.
CREATE OR REPLACE FUNCTION fn_reporte_usuarios_por_parroquia(
    p_id_estado    INT DEFAULT NULL,
    p_id_municipio INT DEFAULT NULL,
    p_id_parroquia INT DEFAULT NULL
)
RETURNS TABLE (
    id_estado           INT,
    nombre_estado       VARCHAR(80),
    id_municipio        INT,
    nombre_municipio    VARCHAR(80),
    id_parroquia        INT,
    nombre_parroquia    VARCHAR(80),
    total_visitantes    BIGINT,
    total_guias         BIGINT,
    total_comercios     BIGINT,
    total_instituciones BIGINT,
    total_general       BIGINT
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        e.id_estado,
        e.nombre_estado,
        m.id_municipio,
        m.nombre_municipio,
        p.id_parroquia,
        p.nombre_parroquia,
        COUNT(DISTINCT cd.id_visitante) AS total_visitantes,
        CASE
            WHEN ROW_NUMBER() OVER (
                PARTITION BY m.id_municipio
                ORDER BY p.id_parroquia
            ) = 1
            THEN COUNT(DISTINCT g.id_usuario)
            ELSE 0::BIGINT
        END AS total_guias,
        COUNT(DISTINCT cd.id_comercio) AS total_comercios,
        0::BIGINT AS total_instituciones,
        (
            COUNT(DISTINCT cd.id_visitante)
            + CASE
                WHEN ROW_NUMBER() OVER (
                    PARTITION BY m.id_municipio
                    ORDER BY p.id_parroquia
                ) = 1
                THEN COUNT(DISTINCT g.id_usuario)
                ELSE 0::BIGINT
            END
            + COUNT(DISTINCT cd.id_comercio)
        ) AS total_general
    FROM parroquia p
    NATURAL JOIN municipio m
    NATURAL JOIN estado e
    LEFT JOIN hito_turistico ht  ON ht.id_parroquia     = p.id_parroquia
    LEFT JOIN credencial_digital cd ON cd.id_hito       = ht.id_hito
    LEFT JOIN guia g             ON g.id_municipio_zona = m.id_municipio
    WHERE (p_id_estado    IS NULL OR e.id_estado    = p_id_estado)
      AND (p_id_municipio IS NULL OR m.id_municipio = p_id_municipio)
      AND (p_id_parroquia IS NULL OR p.id_parroquia = p_id_parroquia)
    GROUP BY
        e.id_estado, e.nombre_estado,
        m.id_municipio, m.nombre_municipio,
        p.id_parroquia, p.nombre_parroquia
    ORDER BY e.nombre_estado, m.nombre_municipio, p.nombre_parroquia;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE VIEW vw_reporte_usuarios_por_parroquia AS
SELECT * FROM fn_reporte_usuarios_por_parroquia(NULL, NULL, NULL);

-- 2.7. Función y Vista Reporte REP-02: Observatorio de Estado Operativo de Hitos Turísticos por Municipio (Mariana Cabrera)
CREATE OR REPLACE FUNCTION fn_reporte_estado_hitos(
    p_id_estado        INT         DEFAULT NULL,
    p_id_municipio     INT         DEFAULT NULL,
    p_estado_operativo VARCHAR(35) DEFAULT NULL
)
RETURNS TABLE (
    id_hito                      INT,
    id_estado                    INT,
    nombre_estado                VARCHAR(80),
    id_municipio                 INT,
    nombre_municipio             VARCHAR(80),
    id_parroquia                 INT,
    nombre_parroquia             VARCHAR(80),
    nombre_hito                  VARCHAR(120),
    categorias                   TEXT,
    estado_operativo             VARCHAR(35),
    horario_visita               TEXT,
    total_credenciales_canjeadas BIGINT
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        h.id_hito,
        e.id_estado,
        e.nombre_estado,
        m.id_municipio,
        m.nombre_municipio,
        p.id_parroquia,
        p.nombre_parroquia,
        h.nombre_hito,
        STRING_AGG(DISTINCT hc.categoria, ', ' ORDER BY hc.categoria),
        h.estado_operativo,
        CASE
            WHEN h.es_libre_acceso THEN 'Libre acceso'
            ELSE COALESCE(h.horario_visita::TEXT, 'Sin horario')
        END,
        COUNT(DISTINCT cd.cod_verificacion)
    FROM hito_turistico h
    NATURAL JOIN parroquia p
    NATURAL JOIN municipio m
    NATURAL JOIN estado e
    LEFT JOIN hito_categoria hc     ON hc.id_hito = h.id_hito
    LEFT JOIN credencial_digital cd ON cd.id_hito = h.id_hito AND cd.estado = 'canjeado'
    WHERE (p_id_estado        IS NULL OR e.id_estado        = p_id_estado)
      AND (p_id_municipio     IS NULL OR m.id_municipio     = p_id_municipio)
      AND (p_estado_operativo IS NULL OR h.estado_operativo = p_estado_operativo)
    GROUP BY
        h.id_hito, e.id_estado, e.nombre_estado, m.id_municipio, m.nombre_municipio,
        p.id_parroquia, p.nombre_parroquia, h.nombre_hito, h.estado_operativo,
        h.es_libre_acceso, h.horario_visita
    ORDER BY e.nombre_estado, m.nombre_municipio, p.nombre_parroquia, h.nombre_hito;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE VIEW vw_reporte_estado_hitos AS
SELECT * FROM fn_reporte_estado_hitos(NULL, NULL, NULL);

-- 2.8. Automatización REQ-CRUD-18: Generación automática de código y estado inicial en Credencial Digital
CREATE OR REPLACE FUNCTION fn_preparar_emision_credencial()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.cod_verificacion IS NULL OR length(trim(NEW.cod_verificacion)) = 0 THEN
        NEW.cod_verificacion := 'RV-' || LPAD(nextval('seq_credencial_cod')::TEXT, 6, '0');
    END IF;

    IF TG_OP = 'INSERT' THEN
        NEW.estado := 'emitido';
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_preparar_emision_credencial
BEFORE INSERT ON credencial_digital
FOR EACH ROW
EXECUTE FUNCTION fn_preparar_emision_credencial();

-- 2.9. Automatización REQ-CRUD-20: Vencimiento automático de credenciales expiradas
CREATE OR REPLACE PROCEDURE sp_vencer_credenciales_expiradas()
LANGUAGE plpgsql AS $$
BEGIN
    UPDATE credencial_digital
    SET estado = 'vencido'
    WHERE estado = 'emitido'
      AND fecha_hora_visita < NOW();
END;
$$;

-- 2.10. Procedimientos atómicos de registro de Usuarios y Hitos (Gestión de Usuarios y REQ-CRUD-05)
CREATE OR REPLACE PROCEDURE sp_registrar_visitante(
    p_contrasena                     VARCHAR(255),
    p_doc_tipo                       VARCHAR(15),
    p_doc_numero                     VARCHAR(20),
    p_nombres                        VARCHAR(100),
    p_apellidos                      VARCHAR(100),
    p_pais_origen                    VARCHAR(80),
    p_idioma_nativo                  VARCHAR(50),
    p_telf_emergencia                VARCHAR(25),
    p_grupo_sanguineo                VARCHAR(10)  DEFAULT NULL,
    p_especificaciones_accesibilidad TEXT         DEFAULT NULL,
    INOUT p_id_usuario               INT          DEFAULT NULL
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    INSERT INTO usuario (contrasena, tipo_usuario)
    VALUES (p_contrasena, 'Visitante')
    RETURNING id_usuario INTO p_id_usuario;

    INSERT INTO visitante (
        id_usuario, doc_tipo, doc_numero, nombres, apellidos,
        pais_origen, idioma_nativo, telf_emergencia,
        grupo_sanguineo, especificaciones_accesibilidad
    ) VALUES (
        p_id_usuario, p_doc_tipo, p_doc_numero, p_nombres, p_apellidos,
        p_pais_origen, p_idioma_nativo, p_telf_emergencia,
        p_grupo_sanguineo, p_especificaciones_accesibilidad
    );
END;
$$;

CREATE OR REPLACE PROCEDURE sp_registrar_guia(
    p_contrasena           VARCHAR(255),
    p_nro_rtn              VARCHAR(30),
    p_cod_licencia         VARCHAR(30),
    p_acreditacion_oficial VARCHAR(100),
    p_anos_trayectoria     INT,
    p_especialidades       TEXT,
    p_idiomas_dominados    VARCHAR(150),
    p_tarifa_hora          NUMERIC(10, 2),
    p_id_municipio_zona    INT,
    INOUT p_id_usuario     INT DEFAULT NULL
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    INSERT INTO usuario (contrasena, tipo_usuario)
    VALUES (p_contrasena, 'Guia')
    RETURNING id_usuario INTO p_id_usuario;

    INSERT INTO guia (
        id_usuario, nro_rtn, cod_licencia, acreditacion_oficial, anos_trayectoria,
        especialidades, idiomas_dominados, tarifa_hora, id_municipio_zona
    ) VALUES (
        p_id_usuario, p_nro_rtn, p_cod_licencia, p_acreditacion_oficial, p_anos_trayectoria,
        p_especialidades, p_idiomas_dominados, p_tarifa_hora, p_id_municipio_zona
    );
END;
$$;

CREATE OR REPLACE PROCEDURE sp_registrar_comercio(
    p_contrasena            VARCHAR(255),
    p_rif                   VARCHAR(20),
    p_razon_social          VARCHAR(150),
    p_categoria_comercial   VARCHAR(80),
    p_aforo                 INT,
    p_nro_permiso_sanitario VARCHAR(50),
    p_horario_atencion      VARCHAR(100),
    p_cuenta_bancaria       VARCHAR(30),
    INOUT p_id_usuario      INT DEFAULT NULL
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    INSERT INTO usuario (contrasena, tipo_usuario)
    VALUES (p_contrasena, 'Comercio')
    RETURNING id_usuario INTO p_id_usuario;

    INSERT INTO comercio (
        id_usuario, rif, razon_social, categoria_comercial, aforo,
        nro_permiso_sanitario, horario_atencion, cuenta_bancaria
    ) VALUES (
        p_id_usuario, p_rif, p_razon_social, p_categoria_comercial, p_aforo,
        p_nro_permiso_sanitario, p_horario_atencion, p_cuenta_bancaria
    );
END;
$$;

CREATE OR REPLACE PROCEDURE sp_registrar_institucion(
    p_contrasena           VARCHAR(255),
    p_rif                  VARCHAR(20),
    p_denominacion_oficial VARCHAR(150),
    p_nivel_territorial    VARCHAR(20),
    p_funcionario_enlace   VARCHAR(120),
    p_decreto_adscripcion  VARCHAR(120),
    INOUT p_id_usuario     INT DEFAULT NULL
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    INSERT INTO usuario (contrasena, tipo_usuario)
    VALUES (p_contrasena, 'Institucion')
    RETURNING id_usuario INTO p_id_usuario;

    INSERT INTO institucion (
        id_usuario, rif, denominacion_oficial, nivel_territorial,
        funcionario_enlace, decreto_adscripcion
    ) VALUES (
        p_id_usuario, p_rif, p_denominacion_oficial, p_nivel_territorial,
        p_funcionario_enlace, p_decreto_adscripcion
    );
END;
$$;

CREATE OR REPLACE PROCEDURE sp_registrar_hito(
    p_id_parroquia     INT,
    p_nombre_hito      VARCHAR(120),
    p_estado_operativo VARCHAR(35),
    p_horario_visita   VARCHAR(100),
    p_es_libre_acceso  BOOLEAN,
    p_descripcion      TEXT,
    p_latitud          NUMERIC(10, 7),
    p_longitud         NUMERIC(10, 7),
    p_altitud          NUMERIC(8, 2),
    p_categorias       VARCHAR(30)[],
    INOUT p_id_hito    INT DEFAULT NULL
)
LANGUAGE plpgsql AS $$
DECLARE
    v_cat hito_categoria.categoria%TYPE;
BEGIN
    IF p_categorias IS NULL
       OR COALESCE(array_length(p_categorias, 1), 0) < 1
       OR array_length(p_categorias, 1) > 3 THEN
        RAISE EXCEPTION 'El hito "%" debe tener entre 1 y 3 categorías (Regla 4.2.24).', p_nombre_hito;
    END IF;

    INSERT INTO hito_turistico (
        id_parroquia, nombre_hito, estado_operativo, horario_visita,
        es_libre_acceso, descripcion, latitud, longitud, altitud
    ) VALUES (
        p_id_parroquia, p_nombre_hito, p_estado_operativo, p_horario_visita,
        p_es_libre_acceso, p_descripcion, p_latitud, p_longitud, p_altitud
    )
    RETURNING id_hito INTO p_id_hito;

    FOREACH v_cat IN ARRAY p_categorias LOOP
        INSERT INTO hito_categoria (id_hito, categoria)
        VALUES (p_id_hito, v_cat);
    END LOOP;
END;
$$;

-- ============================================================================
-- SECCIÓN 3: VISTAS DEL MÓDULO — Autora: Mariana Alejandra Cabrera Cisneros
-- ============================================================================

-- 3.1. Vista de Cobertura Territorial Jerárquica (REQ-CRUD-02)
CREATE OR REPLACE VIEW vw_cobertura_territorial AS
SELECT
    e.id_estado,
    e.nombre_estado,
    m.id_municipio,
    m.nombre_municipio,
    p.id_parroquia,
    p.nombre_parroquia,
    COUNT(DISTINCT h.id_hito)    AS total_hitos_parroquia,
    COUNT(DISTINCT g.id_usuario) AS total_guias_municipio
FROM estado e
NATURAL JOIN municipio m
LEFT JOIN parroquia p
  ON p.id_municipio = m.id_municipio
LEFT JOIN hito_turistico h
  ON h.id_parroquia = p.id_parroquia
LEFT JOIN guia g
  ON g.id_municipio_zona = m.id_municipio
GROUP BY
    e.id_estado, e.nombre_estado,
    m.id_municipio, m.nombre_municipio,
    p.id_parroquia, p.nombre_parroquia;

-- 3.2. Vista Unificada de Perfiles de Usuario sin exponer contraseña (Gestión de Usuarios)
CREATE OR REPLACE VIEW vw_perfil_usuarios AS
SELECT
    u.id_usuario,
    u.tipo_usuario,
    v.doc_tipo,
    v.doc_numero,
    CASE WHEN v.id_usuario IS NOT NULL THEN v.doc_tipo || ': ' || v.doc_numero ELSE NULL END AS documento_identidad,
    i.denominacion_oficial,
    g.id_municipio_zona,
    m.nombre_municipio AS zona_asignada,
    eg.nombre_estado   AS nombre_estado_zona,
    COALESCE(
        v.doc_tipo || ': ' || v.doc_numero,
        g.nro_rtn || ' / ' || g.cod_licencia,
        c.rif,
        i.rif
    ) AS identificador,
    COALESCE(
        v.nombres || ' ' || v.apellidos,
        g.acreditacion_oficial,
        c.razon_social,
        i.denominacion_oficial
    ) AS nombre_mostrar,
    CASE u.tipo_usuario
        WHEN 'Visitante'   THEN 'País: ' || v.pais_origen || ' | Idioma: ' || v.idioma_nativo
        WHEN 'Guia'        THEN 'Zona: ' || m.nombre_municipio || ', ' || eg.nombre_estado || ' | Tarifa: ' || g.tarifa_hora
        WHEN 'Comercio'    THEN 'Categoría: ' || c.categoria_comercial || ' | Aforo: ' || c.aforo
        WHEN 'Institucion' THEN 'Nivel: ' || i.nivel_territorial || ' | Enlace: ' || i.funcionario_enlace
    END AS detalle_perfil
FROM usuario u
LEFT JOIN visitante v   ON v.id_usuario = u.id_usuario
LEFT JOIN guia g        ON g.id_usuario = u.id_usuario
LEFT JOIN municipio m   ON m.id_municipio = g.id_municipio_zona
LEFT JOIN estado eg     ON eg.id_estado = m.id_estado
LEFT JOIN comercio c    ON c.id_usuario = u.id_usuario
LEFT JOIN institucion i ON i.id_usuario = u.id_usuario;

-- 3.3. Vista Ficha Técnica Integral de Hitos Turísticos (REQ-CRUD-06)
CREATE OR REPLACE VIEW vw_ficha_tecnica_hitos AS
SELECT
    h.id_hito,
    e.id_estado,
    e.nombre_estado,
    m.id_municipio,
    m.nombre_municipio,
    p.id_parroquia,
    p.nombre_parroquia,
    h.nombre_hito,
    STRING_AGG(DISTINCT hc.categoria, ', ' ORDER BY hc.categoria) AS categorias,
    h.estado_operativo,
    h.es_libre_acceso,
    CASE
        WHEN h.es_libre_acceso THEN 'Libre acceso'
        ELSE COALESCE(h.horario_visita::TEXT, 'Sin horario')
    END AS horario_visita,
    h.descripcion,
    h.latitud,
    h.longitud,
    h.altitud,
    COUNT(DISTINCT cd.cod_verificacion) AS total_credenciales_emitidas,
    COUNT(DISTINCT CASE WHEN cd.estado = 'canjeado' THEN cd.cod_verificacion END) AS total_credenciales_canjeadas
FROM hito_turistico h
NATURAL JOIN parroquia p
NATURAL JOIN municipio m
NATURAL JOIN estado e
LEFT JOIN hito_categoria hc     ON hc.id_hito = h.id_hito
LEFT JOIN credencial_digital cd ON cd.id_hito = h.id_hito
GROUP BY
    h.id_hito, e.id_estado, e.nombre_estado, m.id_municipio, m.nombre_municipio,
    p.id_parroquia, p.nombre_parroquia, h.nombre_hito, h.estado_operativo,
    h.es_libre_acceso, h.horario_visita, h.descripcion, h.latitud, h.longitud, h.altitud;

-- 3.4. Vista Detallada de Credenciales Digitales y Validadores (REQ-CRUD-18 a 20)
CREATE OR REPLACE VIEW vw_credenciales_digitales_detalle AS
SELECT
    cd.cod_verificacion,
    cd.estado,
    cd.fecha_hora_visita,
    cd.monto_abonado,
    cd.cant_beneficiarios,
    cd.id_visitante,
    v.nombres || ' ' || v.apellidos AS visitante_nombre,
    v.doc_tipo || ': ' || v.doc_numero AS visitante_documento,
    cd.id_hito,
    e.nombre_estado    AS hito_estado,
    m.nombre_municipio AS hito_municipio,
    p.nombre_parroquia AS hito_parroquia,
    h.nombre_hito,
    h.estado_operativo AS hito_estado_operativo,
    CASE
        WHEN h.es_libre_acceso THEN 'Libre acceso'
        ELSE COALESCE(h.horario_visita::TEXT, 'Sin horario')
    END AS hito_horario_visita,
    cd.id_comercio,
    cd.id_guia,
    CASE
        WHEN cd.id_comercio IS NOT NULL THEN 'Comercio'
        WHEN cd.id_guia     IS NOT NULL THEN 'Guia'
        ELSE 'Sin validar'
    END AS tipo_validador,
    COALESCE(
        c.razon_social,
        g.nro_rtn || ' / ' || g.cod_licencia,
        'Pendiente'
    ) AS validador_nombre
FROM credencial_digital cd
NATURAL JOIN hito_turistico h
NATURAL JOIN parroquia p
NATURAL JOIN municipio m
NATURAL JOIN estado e
JOIN visitante v      ON v.id_usuario   = cd.id_visitante
LEFT JOIN comercio c  ON c.id_usuario   = cd.id_comercio
LEFT JOIN guia g      ON g.id_usuario   = cd.id_guia;

-- 3.5. Vista de Resumen Global de Actores (conteos reales sin duplicación territorial)
CREATE OR REPLACE VIEW vw_resumen_global_actores AS
SELECT
    COUNT(v.id_usuario) AS total_visitantes,
    COUNT(g.id_usuario) AS total_guias,
    COUNT(c.id_usuario) AS total_comercios,
    COUNT(i.id_usuario) AS total_instituciones,
    COUNT(u.id_usuario) AS total_usuarios
FROM usuario u
LEFT JOIN visitante v   ON v.id_usuario = u.id_usuario
LEFT JOIN guia g        ON g.id_usuario = u.id_usuario
LEFT JOIN comercio c    ON c.id_usuario = u.id_usuario
LEFT JOIN institucion i ON i.id_usuario = u.id_usuario;

-- 3.6. Vista de Bitácora de Auditoría (ordenada del evento más reciente al más antiguo)
CREATE OR REPLACE VIEW vw_auditoria_territorio_hitos AS
SELECT
    id_auditoria,
    tabla_afectada,
    operacion,
    clave_registro,
    usuario_bd,
    fecha_hora,
    datos_anteriores,
    datos_nuevos
FROM auditoria_territorio_hitos
ORDER BY id_auditoria DESC;

-- ============================================================================
-- SECCIÓN 4: ÍNDICES (Punteros B-Tree para Búsqueda, Claves y FKs)
--            Autora: Mariana Alejandra Cabrera Cisneros
-- ============================================================================

CREATE INDEX idx_municipio_id_estado
    ON municipio (id_estado);

CREATE INDEX idx_municipio_nombre
    ON municipio (nombre_municipio);

CREATE INDEX idx_parroquia_id_municipio
    ON parroquia (id_municipio);

CREATE INDEX idx_parroquia_nombre
    ON parroquia (nombre_parroquia);

CREATE INDEX idx_usuario_tipo
    ON usuario (tipo_usuario);

CREATE INDEX idx_visitante_documento
    ON visitante (doc_tipo, doc_numero);

CREATE INDEX idx_visitante_nombres_apellidos
    ON visitante (apellidos, nombres);

CREATE INDEX idx_guia_municipio_zona
    ON guia (id_municipio_zona);

CREATE INDEX idx_institucion_denominacion_oficial
    ON institucion (denominacion_oficial);

CREATE INDEX idx_hito_id_parroquia
    ON hito_turistico (id_parroquia);

CREATE INDEX idx_hito_estado_operativo
    ON hito_turistico (estado_operativo);

CREATE INDEX idx_hito_coordenadas
    ON hito_turistico (latitud, longitud, altitud);

CREATE INDEX idx_hito_categoria_cat
    ON hito_categoria (categoria);

CREATE INDEX idx_credencial_visitante_estado
    ON credencial_digital (id_visitante, estado);

CREATE INDEX idx_credencial_hito_estado
    ON credencial_digital (id_hito, estado);

CREATE INDEX idx_credencial_id_comercio
    ON credencial_digital (id_comercio);

CREATE INDEX idx_credencial_id_guia
    ON credencial_digital (id_guia);

CREATE INDEX idx_credencial_fecha_visita
    ON credencial_digital (fecha_hora_visita);

CREATE INDEX idx_auditoria_tabla_fecha
    ON auditoria_territorio_hitos (tabla_afectada, fecha_hora);

-- ============================================================================
-- SECCIÓN 5: CURSORES EXPLÍCITOS / PUNTEROS PL/pgSQL (CURSOR y REFCURSOR)
--            Autora: Mariana Alejandra Cabrera Cisneros
-- Nota de diseño (eficiencia):
--   * Las consultas web de reportes (REP-01 y REP-02) usan las funciones
--     set-based fn_reporte_usuarios_por_parroquia y fn_reporte_estado_hitos
--     por eficiencia en filtros, ordenamiento y paginación en SQL.
--   * Se conservan aquí los cursores para procesamiento fila a fila con
--     bloqueo transaccional (FOR UPDATE / WHERE CURRENT OF) y lectura por
--     lotes mediante REFCURSOR en PL/pgSQL.
-- ============================================================================

-- 5.1. Cursor REFCURSOR para Reporte REP-01 (Usuarios por Parroquia filtrando por ID)
CREATE OR REPLACE FUNCTION fn_cursor_usuarios_por_parroquia(
    p_id_estado    INT       DEFAULT NULL,
    p_id_municipio INT       DEFAULT NULL,
    p_id_parroquia INT       DEFAULT NULL,
    p_cursor       REFCURSOR DEFAULT 'cur_rep_usuarios'
)
RETURNS REFCURSOR AS $$
BEGIN
    OPEN p_cursor FOR
        SELECT *
        FROM fn_reporte_usuarios_por_parroquia(p_id_estado, p_id_municipio, p_id_parroquia);
    RETURN p_cursor;
END;
$$ LANGUAGE plpgsql;

-- 5.2. Cursor REFCURSOR para Reporte REP-02 (Estado Operativo de Hitos por Municipio filtrando por ID)
CREATE OR REPLACE FUNCTION fn_cursor_hitos_por_municipio(
    p_id_estado        INT         DEFAULT NULL,
    p_id_municipio     INT         DEFAULT NULL,
    p_estado_operativo VARCHAR(35) DEFAULT NULL,
    p_cursor           REFCURSOR   DEFAULT 'cur_rep_hitos'
)
RETURNS REFCURSOR AS $$
BEGIN
    OPEN p_cursor FOR
        SELECT *
        FROM fn_reporte_estado_hitos(p_id_estado, p_id_municipio, p_estado_operativo);
    RETURN p_cursor;
END;
$$ LANGUAGE plpgsql;

-- 5.3. Cursor REFCURSOR para Credenciales Digitales de un Visitante (REQ-CRUD-18)
CREATE OR REPLACE FUNCTION fn_cursor_credenciales_visitante(
    p_id_visitante INT,
    p_estado       VARCHAR(20) DEFAULT NULL,
    p_cursor       REFCURSOR   DEFAULT 'cur_credenciales_visitante'
)
RETURNS REFCURSOR AS $$
BEGIN
    OPEN p_cursor FOR
        SELECT *
        FROM vw_credenciales_digitales_detalle
        WHERE id_visitante = p_id_visitante
          AND (p_estado IS NULL OR estado = p_estado)
        ORDER BY fecha_hora_visita DESC;
    RETURN p_cursor;
END;
$$ LANGUAGE plpgsql;

-- 5.4. Procedimiento con CURSOR explícito FOR UPDATE para vencer credenciales expiradas (REQ-CRUD-20)
CREATE OR REPLACE PROCEDURE sp_vencer_credenciales_con_cursor(
    INOUT p_total_vencidas INT DEFAULT 0
)
LANGUAGE plpgsql AS $$
DECLARE
    cur_expiradas CURSOR FOR
        SELECT cod_verificacion
        FROM credencial_digital
        WHERE estado = 'emitido'
          AND fecha_hora_visita < NOW()
        FOR UPDATE;
    v_cod credencial_digital.cod_verificacion%TYPE;
BEGIN
    p_total_vencidas := 0;
    OPEN cur_expiradas;
    LOOP
        FETCH cur_expiradas INTO v_cod;
        EXIT WHEN NOT FOUND;

        UPDATE credencial_digital
        SET estado = 'vencido'
        WHERE CURRENT OF cur_expiradas;

        p_total_vencidas := p_total_vencidas + 1;
    END LOOP;
    CLOSE cur_expiradas;
END;
$$;

-- ============================================================================
-- SECCIÓN 6: SEGURIDAD LÓGICA (ROLES, CUENTAS Y PRIVILEGIOS MÍNIMOS)
--            Autora: Mariana Alejandra Cabrera Cisneros
-- ============================================================================

DO $$
BEGIN
    -- Roles de negocio (NOLOGIN)
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'rol_visitante') THEN
        CREATE ROLE rol_visitante NOLOGIN;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'rol_guia') THEN
        CREATE ROLE rol_guia NOLOGIN;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'rol_comercio') THEN
        CREATE ROLE rol_comercio NOLOGIN;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'rol_institucion') THEN
        CREATE ROLE rol_institucion NOLOGIN;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'rol_admin_territorio') THEN
        CREATE ROLE rol_admin_territorio NOLOGIN;
    END IF;

    -- Cuentas de conexión (LOGIN)
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'usr_app_rutas') THEN
        CREATE ROLE usr_app_rutas LOGIN PASSWORD 'RutasApp2026*';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'usr_visitante_demo') THEN
        CREATE ROLE usr_visitante_demo LOGIN PASSWORD 'Visitante2026*';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'usr_guia_demo') THEN
        CREATE ROLE usr_guia_demo LOGIN PASSWORD 'Guia2026*';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'usr_comercio_demo') THEN
        CREATE ROLE usr_comercio_demo LOGIN PASSWORD 'Comercio2026*';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'usr_institucion_demo') THEN
        CREATE ROLE usr_institucion_demo LOGIN PASSWORD 'Institucion2026*';
    END IF;
END $$;

GRANT rol_admin_territorio TO usr_app_rutas;
GRANT rol_visitante        TO usr_visitante_demo;
GRANT rol_guia             TO usr_guia_demo;
GRANT rol_comercio         TO usr_comercio_demo;
GRANT rol_institucion      TO usr_institucion_demo;

-- Principio de menor privilegio: revocar acceso público por defecto
REVOKE ALL ON SCHEMA public FROM PUBLIC;
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM PUBLIC;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM PUBLIC;
REVOKE ALL ON ALL PROCEDURES IN SCHEMA public FROM PUBLIC;

-- Acceso al esquema public para los roles del negocio
GRANT USAGE ON SCHEMA public TO
    rol_visitante, rol_guia, rol_comercio, rol_institucion, rol_admin_territorio;

-- 6.1. Privilegios de rol_visitante
GRANT SELECT ON
    estado, municipio, parroquia, hito_turistico, hito_categoria,
    guia, comercio, institucion,
    vw_cobertura_territorial, vw_ficha_tecnica_hitos,
    vw_credenciales_digitales_detalle, vw_perfil_usuarios
TO rol_visitante;

GRANT SELECT, INSERT, UPDATE ON visitante, credencial_digital TO rol_visitante;
GRANT USAGE, SELECT ON SEQUENCE seq_usuario_id, seq_credencial_cod TO rol_visitante;
GRANT EXECUTE ON PROCEDURE sp_registrar_visitante(VARCHAR, VARCHAR, VARCHAR, VARCHAR, VARCHAR, VARCHAR, VARCHAR, VARCHAR, VARCHAR, TEXT, INT) TO rol_visitante;
GRANT EXECUTE ON FUNCTION fn_cursor_credenciales_visitante(INT, VARCHAR, REFCURSOR) TO rol_visitante;

-- 6.2. Privilegios de rol_guia
GRANT SELECT ON
    estado, municipio, parroquia, hito_turistico, hito_categoria,
    visitante, comercio, institucion,
    vw_cobertura_territorial, vw_ficha_tecnica_hitos,
    vw_credenciales_digitales_detalle, vw_perfil_usuarios
TO rol_guia;

GRANT SELECT, UPDATE ON guia, credencial_digital TO rol_guia;
GRANT USAGE, SELECT ON SEQUENCE seq_usuario_id TO rol_guia;
GRANT EXECUTE ON PROCEDURE sp_registrar_guia(VARCHAR, VARCHAR, VARCHAR, VARCHAR, INT, TEXT, VARCHAR, NUMERIC, INT, INT) TO rol_guia;
GRANT EXECUTE ON PROCEDURE sp_canjear_credencial(VARCHAR, INT, INT) TO rol_guia;

-- 6.3. Privilegios de rol_comercio
GRANT SELECT ON
    estado, municipio, parroquia, hito_turistico, hito_categoria,
    visitante, guia, institucion,
    vw_cobertura_territorial, vw_ficha_tecnica_hitos,
    vw_credenciales_digitales_detalle, vw_perfil_usuarios
TO rol_comercio;

GRANT SELECT, UPDATE ON comercio, credencial_digital TO rol_comercio;
GRANT USAGE, SELECT ON SEQUENCE seq_usuario_id TO rol_comercio;
GRANT EXECUTE ON PROCEDURE sp_registrar_comercio(VARCHAR, VARCHAR, VARCHAR, VARCHAR, INT, VARCHAR, VARCHAR, VARCHAR, INT) TO rol_comercio;
GRANT EXECUTE ON PROCEDURE sp_canjear_credencial(VARCHAR, INT, INT) TO rol_comercio;

-- 6.4. Privilegios de rol_institucion
GRANT SELECT, INSERT, UPDATE, DELETE ON
    estado, municipio, parroquia, hito_turistico, hito_categoria
TO rol_institucion;

GRANT SELECT, UPDATE ON institucion TO rol_institucion;
GRANT UPDATE (estado) ON credencial_digital TO rol_institucion;
GRANT SELECT ON
    usuario, visitante, guia, comercio, credencial_digital,
    auditoria_territorio_hitos,
    vw_cobertura_territorial, vw_ficha_tecnica_hitos,
    vw_credenciales_digitales_detalle, vw_perfil_usuarios,
    vw_reporte_usuarios_por_parroquia, vw_reporte_estado_hitos,
    vw_resumen_global_actores, vw_auditoria_territorio_hitos
TO rol_institucion;

GRANT USAGE, SELECT ON SEQUENCE seq_estado_id, seq_municipio_id, seq_parroquia_id, seq_usuario_id, seq_hito_id TO rol_institucion;
GRANT EXECUTE ON PROCEDURE sp_registrar_institucion(VARCHAR, VARCHAR, VARCHAR, VARCHAR, VARCHAR, VARCHAR, INT) TO rol_institucion;
GRANT EXECUTE ON PROCEDURE sp_registrar_hito(INT, VARCHAR, VARCHAR, VARCHAR, BOOLEAN, TEXT, NUMERIC, NUMERIC, NUMERIC, VARCHAR[], INT) TO rol_institucion;
GRANT EXECUTE ON PROCEDURE sp_vencer_credenciales_con_cursor(INT) TO rol_institucion;
GRANT EXECUTE ON PROCEDURE sp_vencer_credenciales_expiradas() TO rol_institucion;
GRANT EXECUTE ON FUNCTION fn_reporte_usuarios_por_parroquia(INT, INT, INT) TO rol_institucion;
GRANT EXECUTE ON FUNCTION fn_reporte_estado_hitos(INT, INT, VARCHAR) TO rol_institucion;
GRANT EXECUTE ON FUNCTION fn_cursor_usuarios_por_parroquia(INT, INT, INT, REFCURSOR) TO rol_institucion;
GRANT EXECUTE ON FUNCTION fn_cursor_hitos_por_municipio(INT, INT, VARCHAR, REFCURSOR) TO rol_institucion;

-- 6.5. Privilegios de rol_admin_territorio (inmutabilidad estricta en bitácora de auditoría: solo SELECT)
GRANT SELECT, INSERT, UPDATE, DELETE ON
    estado, municipio, parroquia, usuario, visitante, guia,
    comercio, institucion, hito_turistico, hito_categoria, credencial_digital
TO rol_admin_territorio;

GRANT SELECT ON
    auditoria_territorio_hitos,
    vw_cobertura_territorial, vw_perfil_usuarios, vw_ficha_tecnica_hitos,
    vw_credenciales_digitales_detalle, vw_resumen_global_actores,
    vw_reporte_usuarios_por_parroquia, vw_reporte_estado_hitos,
    vw_auditoria_territorio_hitos
TO rol_admin_territorio;

GRANT USAGE, SELECT, UPDATE ON SEQUENCE
    seq_estado_id, seq_municipio_id, seq_parroquia_id,
    seq_usuario_id, seq_hito_id, seq_credencial_cod
TO rol_admin_territorio;

GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO rol_admin_territorio;
GRANT EXECUTE ON ALL PROCEDURES IN SCHEMA public TO rol_admin_territorio;
