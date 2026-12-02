-- ============================================================================
-- PROYECTO: Plataforma de Rutas Turísticas y Culturales de Venezuela
--           (RutasVenezuela)
-- MÓDULO:   Mariana Alejandra Cabrera Cisneros (Grupo 7)
-- ENTIDADES: ESTADO, MUNICIPIO, PARROQUIA, USUARIO, VISITANTE, GUIA,
--            COMERCIO, INSTITUCION, HITO_TURISTICO, HITO_CATEGORIA,
--            CREDENCIAL_DIGITAL
-- MOTOR:    PostgreSQL 19 (Modelo Relacional - Navathe)
-- ============================================================================

-- ============================================================================
-- SECCIÓN 1: SECUENCIAS Y CREACIÓN DE TABLAS (CON CHECKS Y UNIQUE INLINE)
-- ============================================================================

CREATE SEQUENCE seq_estado_id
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

CREATE SEQUENCE seq_credencial_cod
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

CREATE TABLE estado (
    id_estado     INT         PRIMARY KEY DEFAULT nextval('seq_estado_id'),
    nombre_estado VARCHAR(80) NOT NULL UNIQUE
);

CREATE TABLE municipio (
    nombre_estado    VARCHAR(80) NOT NULL,
    nombre_municipio VARCHAR(80) NOT NULL,
    PRIMARY KEY (nombre_estado, nombre_municipio),
    FOREIGN KEY (nombre_estado) REFERENCES estado(nombre_estado)
);

CREATE TABLE parroquia (
    nombre_estado    VARCHAR(80) NOT NULL,
    nombre_municipio VARCHAR(80) NOT NULL,
    nombre_parroquia VARCHAR(80) NOT NULL,
    PRIMARY KEY (nombre_estado, nombre_municipio, nombre_parroquia),
    FOREIGN KEY (nombre_estado, nombre_municipio)
        REFERENCES municipio(nombre_estado, nombre_municipio)
);

CREATE TABLE usuario (
    id_usuario   INT          PRIMARY KEY DEFAULT nextval('seq_usuario_id'),
    contrasena   VARCHAR(255) NOT NULL
        CONSTRAINT chk_usuario_contrasena_no_vacia CHECK (length(trim(contrasena)) > 0),
    tipo_usuario VARCHAR(20)  NOT NULL
        CONSTRAINT chk_usuario_tipo_valido CHECK (tipo_usuario IN ('Visitante', 'Guia', 'Comercio', 'Institucion'))
);

CREATE TABLE visitante (
    id_usuario                     INT          PRIMARY KEY,
    cedula                         VARCHAR(20)  UNIQUE,
    pasaporte                      VARCHAR(30)  UNIQUE,
    nombres                        VARCHAR(100) NOT NULL,
    apellidos                      VARCHAR(100) NOT NULL,
    pais_origen                    VARCHAR(80)  NOT NULL,
    idioma_nativo                  VARCHAR(50)  NOT NULL,
    telf_emergencia                VARCHAR(25)  NOT NULL,
    grupo_sanguineo                VARCHAR(10),
    especificaciones_accesibilidad TEXT,
    FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario)
);

CREATE TABLE guia (
    nro_rtn              VARCHAR(30)    NOT NULL,
    cod_licencia         VARCHAR(30)    NOT NULL,
    acreditacion_oficial VARCHAR(100)   NOT NULL,
    anos_trayectoria     INT            NOT NULL
        CONSTRAINT chk_guia_anos_trayectoria CHECK (anos_trayectoria >= 0),
    especialidades       TEXT           NOT NULL,
    idiomas_dominados    VARCHAR(150)   NOT NULL,
    tarifa_hora          NUMERIC(10, 2) NOT NULL
        CONSTRAINT chk_guia_tarifa_hora CHECK (tarifa_hora > 0),
    zona_asignada        VARCHAR(80)    NOT NULL,
    nombre_estado        VARCHAR(80)    NOT NULL,
    id_usuario           INT            NOT NULL UNIQUE,
    PRIMARY KEY (nro_rtn, cod_licencia),
    FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario),
    FOREIGN KEY (nombre_estado, zona_asignada)
        REFERENCES municipio(nombre_estado, nombre_municipio)
);

CREATE TABLE comercio (
    rif                   VARCHAR(20)  NOT NULL UNIQUE,
    razon_social          VARCHAR(150) NOT NULL UNIQUE,
    categoria_comercial   VARCHAR(80)  NOT NULL,
    aforo                 INT          NOT NULL
        CONSTRAINT chk_comercio_aforo CHECK (aforo > 0),
    nro_permiso_sanitario VARCHAR(50)  NOT NULL
        CONSTRAINT chk_comercio_permiso_sanitario CHECK (length(trim(nro_permiso_sanitario)) > 0),
    horario_atencion      VARCHAR(100) NOT NULL,
    cuenta_bancaria       VARCHAR(30)  NOT NULL,
    id_usuario            INT          NOT NULL UNIQUE,
    PRIMARY KEY (rif, razon_social),
    FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario)
);

CREATE TABLE institucion (
    rif                  VARCHAR(20)  PRIMARY KEY,
    denominacion_oficial VARCHAR(150) NOT NULL UNIQUE,
    nivel_territorial    VARCHAR(20)  NOT NULL
        CONSTRAINT chk_institucion_nivel_territorial CHECK (nivel_territorial IN ('nacional', 'estatal', 'municipal')),
    funcionario_enlace   VARCHAR(120) NOT NULL,
    decreto_adscripcion  VARCHAR(120) NOT NULL,
    id_usuario           INT          NOT NULL UNIQUE,
    FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario)
);

CREATE TABLE hito_turistico (
    nombre_estado    VARCHAR(80)    NOT NULL,
    nombre_municipio VARCHAR(80)    NOT NULL,
    nombre_parroquia VARCHAR(80)    NOT NULL,
    nombre_hito      VARCHAR(120)   NOT NULL,
    estado_operativo VARCHAR(35)    NOT NULL
        CONSTRAINT chk_hito_estado_operativo CHECK (estado_operativo IN (
            'Disponible',
            'En restauración',
            'Clausurado temporalmente',
            'Cerrado permanentemente'
        )),
    horario_visita   VARCHAR(100),
    es_libre_acceso  BOOLEAN        NOT NULL,
    descripcion      TEXT           NOT NULL,
    latitud          NUMERIC(10, 7) NOT NULL
        CONSTRAINT chk_hito_latitud CHECK (latitud BETWEEN -90 AND 90),
    longitud         NUMERIC(10, 7) NOT NULL
        CONSTRAINT chk_hito_longitud CHECK (longitud BETWEEN -180 AND 180),
    altitud          NUMERIC(8, 2)  NOT NULL,
    PRIMARY KEY (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito),
    FOREIGN KEY (nombre_estado, nombre_municipio, nombre_parroquia)
        REFERENCES parroquia(nombre_estado, nombre_municipio, nombre_parroquia)
);

CREATE TABLE hito_categoria (
    nombre_estado    VARCHAR(80)  NOT NULL,
    nombre_municipio VARCHAR(80)  NOT NULL,
    nombre_parroquia VARCHAR(80)  NOT NULL,
    nombre_hito      VARCHAR(120) NOT NULL,
    categoria        VARCHAR(30)  NOT NULL
        CONSTRAINT chk_hito_categoria_dominio CHECK (categoria IN ('hito_turistico', 'hito_cultural', 'hito_natural')),
    PRIMARY KEY (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito, categoria),
    FOREIGN KEY (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito)
        REFERENCES hito_turistico(nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito)
);

CREATE TABLE credencial_digital (
    cod_verificacion   VARCHAR(40)    PRIMARY KEY DEFAULT ('RV-' || LPAD(nextval('seq_credencial_cod')::TEXT, 6, '0')),
    id_visitante       INT            NOT NULL,
    fecha_hora_visita  TIMESTAMP      NOT NULL,
    monto_abonado      NUMERIC(10, 2) NOT NULL
        CONSTRAINT chk_credencial_monto_abonado CHECK (monto_abonado >= 0),
    cant_beneficiarios INT            NOT NULL
        CONSTRAINT chk_credencial_cant_beneficiarios CHECK (cant_beneficiarios >= 1),
    estado             VARCHAR(20)    NOT NULL
        CONSTRAINT chk_credencial_estado CHECK (estado IN ('emitido', 'canjeado', 'cancelado', 'vencido')),
    hito_estado        VARCHAR(80)    NOT NULL,
    hito_municipio     VARCHAR(80)    NOT NULL,
    hito_parroquia     VARCHAR(80)    NOT NULL,
    nombre_hito        VARCHAR(120)   NOT NULL,
    rif_comercio       VARCHAR(20),
    guia_nro_rtn       VARCHAR(30),
    guia_cod_licencia  VARCHAR(30),
    FOREIGN KEY (id_visitante)
        REFERENCES visitante(id_usuario),
    FOREIGN KEY (hito_estado, hito_municipio, hito_parroquia, nombre_hito)
        REFERENCES hito_turistico(nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito),
    FOREIGN KEY (rif_comercio)
        REFERENCES comercio(rif),
    FOREIGN KEY (guia_nro_rtn, guia_cod_licencia)
        REFERENCES guia(nro_rtn, cod_licencia)
);

-- ============================================================================
-- SECCIÓN 2: FUNCIONES, TRIGGERS, PROCEDIMIENTOS Y VISTAS (PL/pgSQL)
-- ============================================================================

-- 2.1. Regla 4.2.2: Todo Estado debe poseer al menos un Municipio asociado
CREATE OR REPLACE FUNCTION fn_verificar_estado_tiene_municipio()
RETURNS TRIGGER AS $$
DECLARE
    v_estado VARCHAR(80);
    v_count  INT;
BEGIN
    v_estado := COALESCE(NEW.nombre_estado, OLD.nombre_estado);

    IF EXISTS (SELECT 1 FROM estado WHERE nombre_estado = v_estado) THEN
        SELECT COUNT(*) INTO v_count
        FROM municipio
        WHERE nombre_estado = v_estado;

        IF v_count < 1 THEN
            RAISE EXCEPTION 'El estado "%" debe tener al menos un municipio asociado (Regla 4.2.2).', v_estado;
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

-- 2.2. Regla 4.2.8: Especialización Total y Disjunta (d, t) de USUARIO
CREATE OR REPLACE FUNCTION fn_verificar_especializacion_total_usuario()
RETURNS TRIGGER AS $$
DECLARE
    v_total INT := 0;
BEGIN
    SELECT
        (SELECT COUNT(*) FROM visitante   WHERE id_usuario = NEW.id_usuario) +
        (SELECT COUNT(*) FROM guia        WHERE id_usuario = NEW.id_usuario) +
        (SELECT COUNT(*) FROM comercio    WHERE id_usuario = NEW.id_usuario) +
        (SELECT COUNT(*) FROM institucion WHERE id_usuario = NEW.id_usuario)
    INTO v_total;

    IF v_total <> 1 THEN
        RAISE EXCEPTION 'El usuario % debe pertenecer a exactamente una subclase (Regla 4.2.8). Encontradas: %.', NEW.id_usuario, v_total;
    END IF;

    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE CONSTRAINT TRIGGER trg_usuario_especializacion_total
AFTER INSERT OR UPDATE ON usuario
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW
EXECUTE FUNCTION fn_verificar_especializacion_total_usuario();

CREATE OR REPLACE FUNCTION fn_verificar_disjuncion_subclase_usuario()
RETURNS TRIGGER AS $$
DECLARE
    v_tipo_usuario VARCHAR(20);
    v_subclase_esperada VARCHAR(20) := TG_ARGV[0];
    v_otra_subclase INT := 0;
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

-- 2.3. Regla 4.2.24: Todo Hito Turístico debe tener entre 1 y 3 categorías
CREATE OR REPLACE FUNCTION fn_verificar_hito_tiene_categoria()
RETURNS TRIGGER AS $$
DECLARE
    v_estado    VARCHAR(80);
    v_municipio VARCHAR(80);
    v_parroquia VARCHAR(80);
    v_hito      VARCHAR(120);
    v_count     INT;
BEGIN
    v_estado    := COALESCE(NEW.nombre_estado,    OLD.nombre_estado);
    v_municipio := COALESCE(NEW.nombre_municipio, OLD.nombre_municipio);
    v_parroquia := COALESCE(NEW.nombre_parroquia, OLD.nombre_parroquia);
    v_hito      := COALESCE(NEW.nombre_hito,      OLD.nombre_hito);

    IF EXISTS (
        SELECT 1 FROM hito_turistico
        WHERE nombre_estado = v_estado
          AND nombre_municipio = v_municipio
          AND nombre_parroquia = v_parroquia
          AND nombre_hito = v_hito
    ) THEN
        SELECT COUNT(*) INTO v_count
        FROM hito_categoria
        WHERE nombre_estado = v_estado
          AND nombre_municipio = v_municipio
          AND nombre_parroquia = v_parroquia
          AND nombre_hito = v_hito;

        IF v_count < 1 OR v_count > 3 THEN
            RAISE EXCEPTION 'El hito "%" debe poseer entre 1 y 3 categorías asignadas (Regla 4.2.24). Actuales: %.',
                v_hito, v_count;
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

-- 2.4. Reglas 4.2.27 y 4.2.28: Validación de Credencial Digital (canje único, horario y validador exclusivo)
CREATE OR REPLACE FUNCTION fn_validar_canje_credencial()
RETURNS TRIGGER AS $$
DECLARE
    v_estado_op      VARCHAR(35);
    v_libre_acceso   BOOLEAN;
    v_horario_visita VARCHAR(100);
    v_horas          TEXT[];
    v_hora_visita    TIME;
BEGIN
    IF NEW.rif_comercio IS NOT NULL AND (NEW.guia_nro_rtn IS NOT NULL OR NEW.guia_cod_licencia IS NOT NULL) THEN
        RAISE EXCEPTION 'La credencial "%" no puede tener simultáneamente un comercio y un guía validador (Regla 4.2.28).',
            NEW.cod_verificacion;
    END IF;

    IF (NEW.guia_nro_rtn IS NULL) <> (NEW.guia_cod_licencia IS NULL) THEN
        RAISE EXCEPTION 'Para validar con un guía se deben indicar tanto nro_rtn como cod_licencia (Regla 4.2.28).';
    END IF;

    IF TG_OP = 'UPDATE' AND OLD.estado = 'canjeado' AND NEW.estado = 'canjeado' THEN
        RAISE EXCEPTION 'La credencial "%" ya fue canjeada previamente y no puede reutilizarse (Regla 4.2.27).',
            NEW.cod_verificacion;
    END IF;

    IF TG_OP = 'UPDATE' AND OLD.estado IN ('cancelado', 'vencido') AND NEW.estado = 'canjeado' THEN
        RAISE EXCEPTION 'No se puede canjear la credencial "%" porque su estado actual es "%".',
            NEW.cod_verificacion, OLD.estado;
    END IF;

    IF NEW.estado = 'canjeado' THEN
        IF NEW.rif_comercio IS NULL AND NEW.guia_nro_rtn IS NULL THEN
            RAISE EXCEPTION 'Una credencial canjeada debe tener exactamente un validador (comercio o guía) (Regla 4.2.28).';
        END IF;

        SELECT estado_operativo, es_libre_acceso, horario_visita
        INTO v_estado_op, v_libre_acceso, v_horario_visita
        FROM hito_turistico
        WHERE nombre_estado = NEW.hito_estado
          AND nombre_municipio = NEW.hito_municipio
          AND nombre_parroquia = NEW.hito_parroquia
          AND nombre_hito = NEW.nombre_hito;

        IF v_estado_op <> 'Disponible' THEN
            RAISE EXCEPTION 'No se puede canjear la credencial: el hito "%" está en estado "%".',
                NEW.nombre_hito, v_estado_op;
        END IF;

        IF NOT v_libre_acceso THEN
            v_horas := regexp_match(v_horario_visita, '(\d{2}:\d{2})\s*-\s*(\d{2}:\d{2})');
            IF v_horas IS NOT NULL THEN
                v_hora_visita := NEW.fecha_hora_visita::TIME;
                IF v_hora_visita < v_horas[1]::TIME OR v_hora_visita > v_horas[2]::TIME THEN
                    RAISE EXCEPTION 'La hora de visita (%) está fuera del horario autorizado del hito (% - %) (Regla 4.2.27).',
                        v_hora_visita, v_horas[1], v_horas[2];
                END IF;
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

-- 2.4b. Regla 4.2.11: Documento exclusivo del Visitante (cédula o pasaporte)
CREATE OR REPLACE FUNCTION fn_validar_documento_visitante()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.cedula IS NOT NULL AND length(trim(NEW.cedula)) = 0 THEN
        RAISE EXCEPTION 'La cédula del visitante no puede estar vacía.';
    END IF;
    IF NEW.pasaporte IS NOT NULL AND length(trim(NEW.pasaporte)) = 0 THEN
        RAISE EXCEPTION 'El pasaporte del visitante no puede estar vacío.';
    END IF;
    IF NOT (
        (NEW.cedula IS NOT NULL AND NEW.pasaporte IS NULL)
        OR
        (NEW.cedula IS NULL AND NEW.pasaporte IS NOT NULL)
    ) THEN
        RAISE EXCEPTION 'El visitante debe registrar exclusivamente cédula o pasaporte, pero no ambos ni ninguno (Regla 4.2.11).';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_validar_documento_visitante
BEFORE INSERT OR UPDATE ON visitante
FOR EACH ROW
EXECUTE FUNCTION fn_validar_documento_visitante();

-- 2.4c. Validación de horario obligatorio cuando el hito no es de libre acceso
CREATE OR REPLACE FUNCTION fn_validar_horario_hito()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.es_libre_acceso = FALSE AND (NEW.horario_visita IS NULL OR length(trim(NEW.horario_visita)) = 0) THEN
        RAISE EXCEPTION 'El hito "%" no es de libre acceso y debe tener un horario_visita definido.', NEW.nombre_hito;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_validar_horario_hito
BEFORE INSERT OR UPDATE ON hito_turistico
FOR EACH ROW
EXECUTE FUNCTION fn_validar_horario_hito();

-- 2.5. Procedimiento almacenado para canjear una Credencial Digital (REQ-CRUD-19)
CREATE OR REPLACE PROCEDURE sp_canjear_credencial(
    p_cod_verificacion  VARCHAR(40),
    p_rif_comercio      VARCHAR(20) DEFAULT NULL,
    p_guia_nro_rtn      VARCHAR(30) DEFAULT NULL,
    p_guia_cod_licencia VARCHAR(30) DEFAULT NULL
)
LANGUAGE plpgsql AS $$
BEGIN
    UPDATE credencial_digital
    SET estado            = 'canjeado',
        rif_comercio      = p_rif_comercio,
        guia_nro_rtn      = p_guia_nro_rtn,
        guia_cod_licencia = p_guia_cod_licencia
    WHERE cod_verificacion = p_cod_verificacion;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'No existe la credencial "%".', p_cod_verificacion;
    END IF;
END;
$$;

-- 2.6. Función y Vista Reporte REP-01: Consolidado Demográfico de Usuarios y Actores por Parroquia (Mariana Cabrera)
CREATE OR REPLACE FUNCTION fn_reporte_usuarios_por_parroquia(
    p_estado    VARCHAR(80) DEFAULT NULL,
    p_municipio VARCHAR(80) DEFAULT NULL,
    p_parroquia VARCHAR(80) DEFAULT NULL
)
RETURNS TABLE (
    nombre_estado       VARCHAR(80),
    nombre_municipio    VARCHAR(80),
    nombre_parroquia    VARCHAR(80),
    total_visitantes    BIGINT,
    total_guias         BIGINT,
    total_comercios     BIGINT,
    total_instituciones BIGINT,
    total_general       BIGINT
) AS $$
BEGIN
    RETURN QUERY
    WITH conteos AS (
        SELECT
            p.nombre_estado,
            p.nombre_municipio,
            p.nombre_parroquia,
            (SELECT COUNT(DISTINCT cd.id_visitante)
             FROM credencial_digital cd
             WHERE cd.hito_estado = p.nombre_estado
               AND cd.hito_municipio = p.nombre_municipio
               AND cd.hito_parroquia = p.nombre_parroquia) AS total_visitantes,
            (SELECT COUNT(*)
             FROM guia g
             WHERE g.nombre_estado = p.nombre_estado
               AND g.zona_asignada = p.nombre_municipio) AS total_guias,
            (SELECT COUNT(DISTINCT cd.rif_comercio)
             FROM credencial_digital cd
             WHERE cd.hito_estado = p.nombre_estado
               AND cd.hito_municipio = p.nombre_municipio
               AND cd.hito_parroquia = p.nombre_parroquia
               AND cd.rif_comercio IS NOT NULL) AS total_comercios,
            (SELECT COUNT(*)
             FROM institucion i) AS total_instituciones
        FROM parroquia p
        WHERE (p_estado IS NULL OR p.nombre_estado = p_estado)
          AND (p_municipio IS NULL OR p.nombre_municipio = p_municipio)
          AND (p_parroquia IS NULL OR p.nombre_parroquia = p_parroquia)
    )
    SELECT
        c.nombre_estado,
        c.nombre_municipio,
        c.nombre_parroquia,
        c.total_visitantes,
        c.total_guias,
        c.total_comercios,
        c.total_instituciones,
        (c.total_visitantes + c.total_guias + c.total_comercios + c.total_instituciones) AS total_general
    FROM conteos c
    ORDER BY c.nombre_estado, c.nombre_municipio, c.nombre_parroquia;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE VIEW vw_reporte_usuarios_por_parroquia AS
SELECT * FROM fn_reporte_usuarios_por_parroquia(NULL, NULL, NULL);

-- 2.7. Función y Vista Reporte REP-02: Observatorio de Estado Operativo de Hitos Turísticos por Municipio (Mariana Cabrera)
CREATE OR REPLACE FUNCTION fn_reporte_estado_hitos(
    p_estado           VARCHAR(80) DEFAULT NULL,
    p_municipio        VARCHAR(80) DEFAULT NULL,
    p_estado_operativo VARCHAR(35) DEFAULT NULL
)
RETURNS TABLE (
    nombre_estado                VARCHAR(80),
    nombre_municipio             VARCHAR(80),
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
        h.nombre_estado,
        h.nombre_municipio,
        h.nombre_parroquia,
        h.nombre_hito,
        COALESCE(STRING_AGG(DISTINCT hc.categoria, ', ' ORDER BY hc.categoria), 'Sin categoría'),
        h.estado_operativo,
        CASE
            WHEN h.es_libre_acceso THEN 'Libre acceso'
            ELSE COALESCE(h.horario_visita::TEXT, 'Sin horario')
        END,
        (SELECT COUNT(*)
         FROM credencial_digital cd
         WHERE cd.hito_estado = h.nombre_estado
           AND cd.hito_municipio = h.nombre_municipio
           AND cd.hito_parroquia = h.nombre_parroquia
           AND cd.nombre_hito = h.nombre_hito
           AND cd.estado = 'canjeado')
    FROM hito_turistico h
    LEFT JOIN hito_categoria hc
      ON hc.nombre_estado = h.nombre_estado
     AND hc.nombre_municipio = h.nombre_municipio
     AND hc.nombre_parroquia = h.nombre_parroquia
     AND hc.nombre_hito = h.nombre_hito
    WHERE (p_estado IS NULL OR h.nombre_estado = p_estado)
      AND (p_municipio IS NULL OR h.nombre_municipio = p_municipio)
      AND (p_estado_operativo IS NULL OR h.estado_operativo = p_estado_operativo)
    GROUP BY
        h.nombre_estado, h.nombre_municipio, h.nombre_parroquia,
        h.nombre_hito, h.estado_operativo, h.es_libre_acceso,
        h.horario_visita
    ORDER BY h.nombre_estado, h.nombre_municipio, h.nombre_parroquia, h.nombre_hito;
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
    p_cedula                         VARCHAR(20),
    p_pasaporte                      VARCHAR(30),
    p_nombres                        VARCHAR(100),
    p_apellidos                      VARCHAR(100),
    p_pais_origen                    VARCHAR(80),
    p_idioma_nativo                  VARCHAR(50),
    p_telf_emergencia                VARCHAR(25),
    p_grupo_sanguineo                VARCHAR(10)  DEFAULT NULL,
    p_especificaciones_accesibilidad TEXT         DEFAULT NULL,
    INOUT p_id_usuario               INT          DEFAULT NULL
)
LANGUAGE plpgsql AS $$
BEGIN
    INSERT INTO usuario (contrasena, tipo_usuario)
    VALUES (p_contrasena, 'Visitante')
    RETURNING id_usuario INTO p_id_usuario;

    INSERT INTO visitante (
        id_usuario, cedula, pasaporte, nombres, apellidos,
        pais_origen, idioma_nativo, telf_emergencia,
        grupo_sanguineo, especificaciones_accesibilidad
    ) VALUES (
        p_id_usuario, p_cedula, p_pasaporte, p_nombres, p_apellidos,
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
    p_zona_asignada        VARCHAR(80),
    p_nombre_estado        VARCHAR(80),
    INOUT p_id_usuario     INT DEFAULT NULL
)
LANGUAGE plpgsql AS $$
BEGIN
    INSERT INTO usuario (contrasena, tipo_usuario)
    VALUES (p_contrasena, 'Guia')
    RETURNING id_usuario INTO p_id_usuario;

    INSERT INTO guia (
        nro_rtn, cod_licencia, acreditacion_oficial, anos_trayectoria,
        especialidades, idiomas_dominados, tarifa_hora, zona_asignada,
        nombre_estado, id_usuario
    ) VALUES (
        p_nro_rtn, p_cod_licencia, p_acreditacion_oficial, p_anos_trayectoria,
        p_especialidades, p_idiomas_dominados, p_tarifa_hora, p_zona_asignada,
        p_nombre_estado, p_id_usuario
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
LANGUAGE plpgsql AS $$
BEGIN
    INSERT INTO usuario (contrasena, tipo_usuario)
    VALUES (p_contrasena, 'Comercio')
    RETURNING id_usuario INTO p_id_usuario;

    INSERT INTO comercio (
        rif, razon_social, categoria_comercial, aforo,
        nro_permiso_sanitario, horario_atencion, cuenta_bancaria, id_usuario
    ) VALUES (
        p_rif, p_razon_social, p_categoria_comercial, p_aforo,
        p_nro_permiso_sanitario, p_horario_atencion, p_cuenta_bancaria, p_id_usuario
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
LANGUAGE plpgsql AS $$
BEGIN
    INSERT INTO usuario (contrasena, tipo_usuario)
    VALUES (p_contrasena, 'Institucion')
    RETURNING id_usuario INTO p_id_usuario;

    INSERT INTO institucion (
        rif, denominacion_oficial, nivel_territorial,
        funcionario_enlace, decreto_adscripcion, id_usuario
    ) VALUES (
        p_rif, p_denominacion_oficial, p_nivel_territorial,
        p_funcionario_enlace, p_decreto_adscripcion, p_id_usuario
    );
END;
$$;

CREATE OR REPLACE PROCEDURE sp_registrar_hito(
    p_nombre_estado    VARCHAR(80),
    p_nombre_municipio VARCHAR(80),
    p_nombre_parroquia VARCHAR(80),
    p_nombre_hito      VARCHAR(120),
    p_estado_operativo VARCHAR(35),
    p_horario_visita   VARCHAR(100),
    p_es_libre_acceso  BOOLEAN,
    p_descripcion      TEXT,
    p_latitud          NUMERIC(10, 7),
    p_longitud         NUMERIC(10, 7),
    p_altitud          NUMERIC(8, 2),
    p_categorias       VARCHAR(30)[]
)
LANGUAGE plpgsql AS $$
DECLARE
    v_cat VARCHAR(30);
BEGIN
    INSERT INTO hito_turistico (
        nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito,
        estado_operativo, horario_visita, es_libre_acceso,
        descripcion, latitud, longitud, altitud
    ) VALUES (
        p_nombre_estado, p_nombre_municipio, p_nombre_parroquia, p_nombre_hito,
        p_estado_operativo, p_horario_visita, p_es_libre_acceso,
        p_descripcion, p_latitud, p_longitud, p_altitud
    );

    FOREACH v_cat IN ARRAY p_categorias LOOP
        INSERT INTO hito_categoria (
            nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito, categoria
        ) VALUES (
            p_nombre_estado, p_nombre_municipio, p_nombre_parroquia, p_nombre_hito, v_cat
        );
    END LOOP;
END;
$$;


-- ============================================================================
-- SECCIÓN 3: VISTAS DEL MÓDULO (Mariana Alejandra Cabrera Cisneros)
-- ============================================================================

-- 3.1. Vista de Cobertura Territorial Jerárquica (REQ-CRUD-02)
CREATE OR REPLACE VIEW vw_cobertura_territorial AS
SELECT
    e.id_estado,
    e.nombre_estado,
    m.nombre_municipio,
    p.nombre_parroquia,
    (SELECT COUNT(*)
     FROM hito_turistico h
     WHERE h.nombre_estado = p.nombre_estado
       AND h.nombre_municipio = p.nombre_municipio
       AND h.nombre_parroquia = p.nombre_parroquia) AS total_hitos_parroquia,
    (SELECT COUNT(*)
     FROM guia g
     WHERE g.nombre_estado = m.nombre_estado
       AND g.zona_asignada = m.nombre_municipio) AS total_guias_municipio
FROM estado e
JOIN municipio m
  ON m.nombre_estado = e.nombre_estado
LEFT JOIN parroquia p
  ON p.nombre_estado = m.nombre_estado
 AND p.nombre_municipio = m.nombre_municipio;

-- 3.2. Vista Unificada de Perfiles de Usuario sin exponer contraseña (Gestión de Usuarios)
CREATE OR REPLACE VIEW vw_perfil_usuarios AS
SELECT
    u.id_usuario,
    u.tipo_usuario,
    COALESCE(
        v.cedula,
        v.pasaporte,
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
        WHEN 'Guia'        THEN 'Zona: ' || g.zona_asignada || ', ' || g.nombre_estado || ' | Tarifa: ' || g.tarifa_hora
        WHEN 'Comercio'    THEN 'Categoría: ' || c.categoria_comercial || ' | Aforo: ' || c.aforo
        WHEN 'Institucion' THEN 'Nivel: ' || i.nivel_territorial || ' | Enlace: ' || i.funcionario_enlace
    END AS detalle_perfil
FROM usuario u
LEFT JOIN visitante v   ON v.id_usuario = u.id_usuario
LEFT JOIN guia g        ON g.id_usuario = u.id_usuario
LEFT JOIN comercio c    ON c.id_usuario = u.id_usuario
LEFT JOIN institucion i ON i.id_usuario = u.id_usuario;

-- 3.3. Vista Ficha Técnica Integral de Hitos Turísticos (REQ-CRUD-06)
CREATE OR REPLACE VIEW vw_ficha_tecnica_hitos AS
SELECT
    h.nombre_estado,
    h.nombre_municipio,
    h.nombre_parroquia,
    h.nombre_hito,
    COALESCE(STRING_AGG(DISTINCT hc.categoria, ', ' ORDER BY hc.categoria), 'Sin categoría') AS categorias,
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
    (SELECT COUNT(*)
     FROM credencial_digital cd
     WHERE cd.hito_estado = h.nombre_estado
       AND cd.hito_municipio = h.nombre_municipio
       AND cd.hito_parroquia = h.nombre_parroquia
       AND cd.nombre_hito = h.nombre_hito) AS total_credenciales_emitidas,
    (SELECT COUNT(*)
     FROM credencial_digital cd
     WHERE cd.hito_estado = h.nombre_estado
       AND cd.hito_municipio = h.nombre_municipio
       AND cd.hito_parroquia = h.nombre_parroquia
       AND cd.nombre_hito = h.nombre_hito
       AND cd.estado = 'canjeado') AS total_credenciales_canjeadas
FROM hito_turistico h
LEFT JOIN hito_categoria hc
  ON hc.nombre_estado = h.nombre_estado
 AND hc.nombre_municipio = h.nombre_municipio
 AND hc.nombre_parroquia = h.nombre_parroquia
 AND hc.nombre_hito = h.nombre_hito
GROUP BY
    h.nombre_estado, h.nombre_municipio, h.nombre_parroquia,
    h.nombre_hito, h.estado_operativo, h.es_libre_acceso,
    h.horario_visita, h.descripcion, h.latitud, h.longitud, h.altitud;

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
    COALESCE(v.cedula, v.pasaporte) AS visitante_documento,
    cd.hito_estado,
    cd.hito_municipio,
    cd.hito_parroquia,
    cd.nombre_hito,
    h.estado_operativo AS hito_estado_operativo,
    CASE
        WHEN h.es_libre_acceso THEN 'Libre acceso'
        ELSE COALESCE(h.horario_visita::TEXT, 'Sin horario')
    END AS hito_horario_visita,
    CASE
        WHEN cd.rif_comercio IS NOT NULL THEN 'Comercio'
        WHEN cd.guia_nro_rtn IS NOT NULL THEN 'Guia'
        ELSE 'Sin validar'
    END AS tipo_validador,
    COALESCE(
        c.razon_social,
        g.nro_rtn || ' / ' || g.cod_licencia,
        'Pendiente'
    ) AS validador_nombre
FROM credencial_digital cd
JOIN visitante v
  ON v.id_usuario = cd.id_visitante
JOIN hito_turistico h
  ON h.nombre_estado = cd.hito_estado
 AND h.nombre_municipio = cd.hito_municipio
 AND h.nombre_parroquia = cd.hito_parroquia
 AND h.nombre_hito = cd.nombre_hito
LEFT JOIN comercio c
  ON c.rif = cd.rif_comercio
LEFT JOIN guia g
  ON g.nro_rtn = cd.guia_nro_rtn
 AND g.cod_licencia = cd.guia_cod_licencia;

-- ============================================================================
-- SECCIÓN 4: ÍNDICES (Punteros B-Tree para Búsqueda, Filtros y Paginado)
-- ============================================================================

CREATE INDEX idx_municipio_nombre
    ON municipio (nombre_municipio);

CREATE INDEX idx_parroquia_nombre
    ON parroquia (nombre_parroquia);

CREATE INDEX idx_usuario_tipo
    ON usuario (tipo_usuario);

CREATE INDEX idx_visitante_nombres_apellidos
    ON visitante (apellidos, nombres);

CREATE INDEX idx_guia_zona
    ON guia (nombre_estado, zona_asignada);

CREATE INDEX idx_hito_estado_operativo
    ON hito_turistico (estado_operativo);

CREATE INDEX idx_hito_coordenadas
    ON hito_turistico (latitud, longitud, altitud);

CREATE INDEX idx_hito_categoria_cat
    ON hito_categoria (categoria);

CREATE INDEX idx_credencial_visitante_estado
    ON credencial_digital (id_visitante, estado);

CREATE INDEX idx_credencial_hito_estado
    ON credencial_digital (hito_estado, hito_municipio, hito_parroquia, nombre_hito, estado);

CREATE INDEX idx_credencial_fecha_visita
    ON credencial_digital (fecha_hora_visita);

-- ============================================================================
-- SECCIÓN 5: CURSORES EXPLÍCITOS / PUNTEROS PL/pgSQL (CURSOR y REFCURSOR)
-- ============================================================================

-- 5.1. Cursor REFCURSOR para Reporte REP-01 (Usuarios por Parroquia)
CREATE OR REPLACE FUNCTION fn_cursor_usuarios_por_parroquia(
    p_estado    VARCHAR(80) DEFAULT NULL,
    p_municipio VARCHAR(80) DEFAULT NULL,
    p_parroquia VARCHAR(80) DEFAULT NULL,
    p_cursor    REFCURSOR   DEFAULT 'cur_rep_usuarios'
)
RETURNS REFCURSOR AS $$
BEGIN
    OPEN p_cursor FOR
        SELECT *
        FROM fn_reporte_usuarios_por_parroquia(p_estado, p_municipio, p_parroquia);
    RETURN p_cursor;
END;
$$ LANGUAGE plpgsql;

-- 5.2. Cursor REFCURSOR para Reporte REP-02 (Estado Operativo de Hitos por Municipio)
CREATE OR REPLACE FUNCTION fn_cursor_hitos_por_municipio(
    p_estado           VARCHAR(80) DEFAULT NULL,
    p_municipio        VARCHAR(80) DEFAULT NULL,
    p_estado_operativo VARCHAR(35) DEFAULT NULL,
    p_cursor           REFCURSOR   DEFAULT 'cur_rep_hitos'
)
RETURNS REFCURSOR AS $$
BEGIN
    OPEN p_cursor FOR
        SELECT *
        FROM fn_reporte_estado_hitos(p_estado, p_municipio, p_estado_operativo);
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
    v_cod VARCHAR(40);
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
