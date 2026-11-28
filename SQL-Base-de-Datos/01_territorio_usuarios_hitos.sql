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
-- SECCIÓN 1: CREACIÓN DE TABLAS 
-- ============================================================================

CREATE TABLE estado (
    nombre_estado VARCHAR(80) PRIMARY KEY
);

CREATE TABLE municipio (
    nombre_estado    VARCHAR(80) NOT NULL,
    nombre_municipio VARCHAR(80) NOT NULL,
    PRIMARY KEY (nombre_estado, nombre_municipio),
    FOREIGN KEY (nombre_estado) REFERENCES estado(nombre_estado)
        ON UPDATE CASCADE
);

CREATE TABLE parroquia (
    nombre_estado    VARCHAR(80) NOT NULL,
    nombre_municipio VARCHAR(80) NOT NULL,
    nombre_parroquia VARCHAR(80) NOT NULL,
    PRIMARY KEY (nombre_estado, nombre_municipio, nombre_parroquia),
    FOREIGN KEY (nombre_estado, nombre_municipio)
        REFERENCES municipio(nombre_estado, nombre_municipio)
        ON UPDATE CASCADE
);

CREATE TABLE usuario (
    id_usuario   INT          PRIMARY KEY,
    contrasena   VARCHAR(255) NOT NULL,
    tipo_usuario VARCHAR(20)  NOT NULL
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
        ON DELETE CASCADE
);

CREATE TABLE guia (
    nro_rtn              VARCHAR(30)    NOT NULL,
    cod_licencia         VARCHAR(30)    NOT NULL,
    acreditacion_oficial VARCHAR(100)   NOT NULL,
    anos_trayectoria     INT            NOT NULL,
    especialidades       TEXT           NOT NULL,
    idiomas_dominados    VARCHAR(150)   NOT NULL,
    tarifa_hora          NUMERIC(10, 2) NOT NULL,
    zona_asignada        VARCHAR(100)   NOT NULL,
    nombre_estado        VARCHAR(80)    NOT NULL,
    nombre_municipio     VARCHAR(80)    NOT NULL,
    id_usuario           INT            NOT NULL UNIQUE,
    PRIMARY KEY (nro_rtn, cod_licencia),
    FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario)
        ON DELETE CASCADE,
    FOREIGN KEY (nombre_estado, nombre_municipio)
        REFERENCES municipio(nombre_estado, nombre_municipio)
        ON UPDATE CASCADE
);

CREATE TABLE comercio (
    rif                   VARCHAR(20)  PRIMARY KEY,
    razon_social          VARCHAR(150) NOT NULL,
    categoria_comercial   VARCHAR(80)  NOT NULL,
    aforo                 INT          NOT NULL,
    nro_permiso_sanitario VARCHAR(50)  NOT NULL,
    horario_atencion      VARCHAR(100) NOT NULL,
    cuenta_bancaria       VARCHAR(30)  NOT NULL,
    id_usuario            INT          NOT NULL UNIQUE,
    FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario)
        ON DELETE CASCADE
);

CREATE TABLE institucion (
    rif                  VARCHAR(20)  PRIMARY KEY,
    denominacion_oficial VARCHAR(150) NOT NULL,
    nivel_territorial    VARCHAR(20)  NOT NULL,
    funcionario_enlace   VARCHAR(120) NOT NULL,
    decreto_adscripcion  VARCHAR(120) NOT NULL,
    id_usuario           INT          NOT NULL UNIQUE,
    FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario)
        ON DELETE CASCADE
);

CREATE TABLE hito_turistico (
    nombre_estado    VARCHAR(80)    NOT NULL,
    nombre_municipio VARCHAR(80)    NOT NULL,
    nombre_parroquia VARCHAR(80)    NOT NULL,
    nombre_hito      VARCHAR(120)   NOT NULL,
    estado_operativo VARCHAR(35)    NOT NULL,
    hora_apertura    TIME,
    hora_cierre      TIME,
    es_libre_acceso  BOOLEAN        NOT NULL,
    descripcion      TEXT           NOT NULL,
    latitud          NUMERIC(10, 7) NOT NULL,
    longitud         NUMERIC(10, 7) NOT NULL,
    altitud          NUMERIC(8, 2)  NOT NULL,
    PRIMARY KEY (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito),
    FOREIGN KEY (nombre_estado, nombre_municipio, nombre_parroquia)
        REFERENCES parroquia(nombre_estado, nombre_municipio, nombre_parroquia)
        ON UPDATE CASCADE
);

CREATE TABLE hito_categoria (
    nombre_estado    VARCHAR(80)  NOT NULL,
    nombre_municipio VARCHAR(80)  NOT NULL,
    nombre_parroquia VARCHAR(80)  NOT NULL,
    nombre_hito      VARCHAR(120) NOT NULL,
    categoria        VARCHAR(30)  NOT NULL,
    PRIMARY KEY (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito, categoria),
    FOREIGN KEY (nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito)
        REFERENCES hito_turistico(nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito)
        ON UPDATE CASCADE
        ON DELETE CASCADE
);

CREATE TABLE credencial_digital (
    id_visitante       INT            NOT NULL,
    cod_verificacion   VARCHAR(40)    NOT NULL,
    fecha_hora_visita  TIMESTAMP      NOT NULL,
    monto_abonado      NUMERIC(10, 2) NOT NULL,
    cant_beneficiarios INT            NOT NULL,
    estado             VARCHAR(20)    NOT NULL,
    hito_estado        VARCHAR(80)    NOT NULL,
    hito_municipio     VARCHAR(80)    NOT NULL,
    hito_parroquia     VARCHAR(80)    NOT NULL,
    nombre_hito        VARCHAR(120)   NOT NULL,
    rif_comercio       VARCHAR(20),
    guia_nro_rtn       VARCHAR(30),
    guia_cod_licencia  VARCHAR(30),
    PRIMARY KEY (id_visitante, cod_verificacion),
    FOREIGN KEY (id_visitante)
        REFERENCES visitante(id_usuario)
        ON UPDATE CASCADE,
    FOREIGN KEY (hito_estado, hito_municipio, hito_parroquia, nombre_hito)
        REFERENCES hito_turistico(nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito)
        ON UPDATE CASCADE,
    FOREIGN KEY (rif_comercio)
        REFERENCES comercio(rif)
        ON UPDATE CASCADE,
    FOREIGN KEY (guia_nro_rtn, guia_cod_licencia)
        REFERENCES guia(nro_rtn, cod_licencia)
        ON UPDATE CASCADE
);

-- ============================================================================
-- SECCIÓN 2: SECUENCIAS Y RESTRICCIONES EXPLÍCITAS CON ALTER TABLE
--            (Módulo Mariana Alejandra Cabrera Cisneros)
-- ============================================================================

CREATE SEQUENCE seq_usuario_id
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER TABLE usuario
    ALTER COLUMN id_usuario SET DEFAULT nextval('seq_usuario_id');

ALTER SEQUENCE seq_usuario_id OWNED BY usuario.id_usuario;

CREATE SEQUENCE seq_credencial_cod
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER TABLE credencial_digital
    ALTER COLUMN cod_verificacion SET DEFAULT ('RV-' || LPAD(nextval('seq_credencial_cod')::TEXT, 6, '0'));

ALTER SEQUENCE seq_credencial_cod OWNED BY credencial_digital.cod_verificacion;

ALTER TABLE usuario
    ADD CONSTRAINT chk_usuario_contrasena_no_vacia
        CHECK (length(trim(contrasena)) > 0),
    ADD CONSTRAINT chk_usuario_tipo_valido
        CHECK (tipo_usuario IN ('Visitante', 'Guia', 'Comercio', 'Institucion'));

ALTER TABLE visitante
    ADD CONSTRAINT chk_visitante_cedula_o_pasaporte
        CHECK (
            (cedula IS NOT NULL AND pasaporte IS NULL)
            OR
            (cedula IS NULL AND pasaporte IS NOT NULL)
        ),
    ADD CONSTRAINT chk_visitante_cedula_no_vacia
        CHECK (cedula IS NULL OR length(trim(cedula)) > 0),
    ADD CONSTRAINT chk_visitante_pasaporte_no_vacio
        CHECK (pasaporte IS NULL OR length(trim(pasaporte)) > 0);

ALTER TABLE guia
    ADD CONSTRAINT chk_guia_anos_trayectoria
        CHECK (anos_trayectoria >= 0),
    ADD CONSTRAINT chk_guia_tarifa_hora
        CHECK (tarifa_hora > 0);

ALTER TABLE comercio
    ADD CONSTRAINT uq_comercio_razon_social
        UNIQUE (razon_social),
    ADD CONSTRAINT chk_comercio_aforo
        CHECK (aforo > 0),
    ADD CONSTRAINT chk_comercio_permiso_sanitario
        CHECK (length(trim(nro_permiso_sanitario)) > 0);

ALTER TABLE institucion
    ADD CONSTRAINT uq_institucion_denominacion_oficial
        UNIQUE (denominacion_oficial),
    ADD CONSTRAINT chk_institucion_nivel_territorial
        CHECK (nivel_territorial IN ('nacional', 'estatal', 'municipal'));

ALTER TABLE hito_turistico
    ADD CONSTRAINT chk_hito_estado_operativo
        CHECK (estado_operativo IN (
            'Disponible',
            'En restauración',
            'Clausurado temporalmente',
            'Cerrado permanentemente'
        )),
    ADD CONSTRAINT chk_hito_latitud
        CHECK (latitud BETWEEN -90 AND 90),
    ADD CONSTRAINT chk_hito_longitud
        CHECK (longitud BETWEEN -180 AND 180),
    ADD CONSTRAINT chk_hito_horario_coherente
        CHECK (
            es_libre_acceso = TRUE
            OR (hora_apertura IS NOT NULL AND hora_cierre IS NOT NULL AND hora_cierre > hora_apertura)
        );

ALTER TABLE hito_categoria
    ADD CONSTRAINT chk_hito_categoria_dominio
        CHECK (categoria IN ('hito_turistico', 'hito_cultural', 'hito_natural'));

ALTER TABLE credencial_digital
    ADD CONSTRAINT chk_credencial_estado
        CHECK (estado IN ('emitido', 'canjeado', 'cancelado', 'vencido')),
    ADD CONSTRAINT chk_credencial_monto_abonado
        CHECK (monto_abonado >= 0),
    ADD CONSTRAINT chk_credencial_cant_beneficiarios
        CHECK (cant_beneficiarios >= 1),
    ADD CONSTRAINT chk_credencial_validador_exclusivo
        CHECK (
            estado <> 'canjeado'
            OR (
                (rif_comercio IS NOT NULL AND guia_nro_rtn IS NULL AND guia_cod_licencia IS NULL)
                OR
                (rif_comercio IS NULL AND guia_nro_rtn IS NOT NULL AND guia_cod_licencia IS NOT NULL)
            )
        );

-- ============================================================================
-- SECCIÓN 3: FUNCIONES Y TRIGGERS AUTOMATIZADOS (PL/pgSQL)
-- ============================================================================

-- 3.1. Regla 4.2.2: Todo Estado debe poseer al menos un Municipio asociado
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

-- 3.2. Regla 4.2.8: Especialización Total y Disjunta (d, t) de USUARIO
CREATE OR REPLACE FUNCTION fn_verificar_especializacion_total_usuario()
RETURNS TRIGGER AS $$
DECLARE
    v_total INT := 0;
    v_esperado VARCHAR(20);
BEGIN
    SELECT tipo_usuario INTO v_esperado
    FROM usuario
    WHERE id_usuario = NEW.id_usuario;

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

-- 3.3. Regla 4.2.24: Todo Hito Turístico debe tener entre 1 y 3 categorías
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

-- 3.4. Regla 4.2.27: Canje único de Credencial Digital dentro del horario oficial del Hito
CREATE OR REPLACE FUNCTION fn_validar_canje_credencial()
RETURNS TRIGGER AS $$
DECLARE
    v_estado_op     VARCHAR(35);
    v_libre_acceso  BOOLEAN;
    v_apertura      TIME;
    v_cierre        TIME;
    v_hora_visita   TIME;
BEGIN
    IF TG_OP = 'UPDATE' AND OLD.estado = 'canjeado' AND NEW.estado = 'canjeado' THEN
        RAISE EXCEPTION 'La credencial "%" ya fue canjeada previamente y no puede reutilizarse (Regla 4.2.27).',
            NEW.cod_verificacion;
    END IF;

    IF TG_OP = 'UPDATE' AND OLD.estado IN ('cancelado', 'vencido') AND NEW.estado = 'canjeado' THEN
        RAISE EXCEPTION 'No se puede canjear la credencial "%" porque su estado actual es "%".',
            NEW.cod_verificacion, OLD.estado;
    END IF;

    IF NEW.estado = 'canjeado' THEN
        SELECT estado_operativo, es_libre_acceso, hora_apertura, hora_cierre
        INTO v_estado_op, v_libre_acceso, v_apertura, v_cierre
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

-- 3.5. Procedimiento almacenado para canjear una Credencial Digital (REQ-CRUD-19)
CREATE OR REPLACE PROCEDURE sp_canjear_credencial(
    p_id_visitante      INT,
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
    WHERE id_visitante = p_id_visitante
      AND cod_verificacion = p_cod_verificacion;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'No existe la credencial "%" para el visitante %.',
            p_cod_verificacion, p_id_visitante;
    END IF;
END;
$$;

-- 3.6. Función y Vista Reporte REP-01: Consolidado Demográfico de Usuarios y Actores por Parroquia (Mariana Cabrera)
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
               AND g.nombre_municipio = p.nombre_municipio) AS total_guias,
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

-- 3.7. Función y Vista Reporte REP-02: Observatorio de Estado Operativo de Hitos Turísticos por Municipio (Mariana Cabrera)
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
            ELSE TO_CHAR(h.hora_apertura, 'HH24:MI') || ' - ' || TO_CHAR(h.hora_cierre, 'HH24:MI')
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
        h.hora_apertura, h.hora_cierre
    ORDER BY h.nombre_estado, h.nombre_municipio, h.nombre_parroquia, h.nombre_hito;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE VIEW vw_reporte_estado_hitos AS
SELECT * FROM fn_reporte_estado_hitos(NULL, NULL, NULL);

-- 3.8. Automatización REQ-CRUD-18: Generación automática de código y estado inicial en Credencial Digital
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

-- 3.9. Automatización REQ-CRUD-20: Vencimiento automático de credenciales expiradas
CREATE OR REPLACE PROCEDURE sp_vencer_credenciales_expiradas()
LANGUAGE plpgsql AS $$
BEGIN
    UPDATE credencial_digital
    SET estado = 'vencido'
    WHERE estado = 'emitido'
      AND fecha_hora_visita < NOW();
END;
$$;

-- 3.10. Procedimientos atómicos de registro de Usuarios y Hitos (Gestión de Usuarios y REQ-CRUD-05)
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
    p_zona_asignada        VARCHAR(100),
    p_nombre_estado        VARCHAR(80),
    p_nombre_municipio     VARCHAR(80),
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
        nombre_estado, nombre_municipio, id_usuario
    ) VALUES (
        p_nro_rtn, p_cod_licencia, p_acreditacion_oficial, p_anos_trayectoria,
        p_especialidades, p_idiomas_dominados, p_tarifa_hora, p_zona_asignada,
        p_nombre_estado, p_nombre_municipio, p_id_usuario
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
    p_hora_apertura    TIME,
    p_hora_cierre      TIME,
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
        estado_operativo, hora_apertura, hora_cierre, es_libre_acceso,
        descripcion, latitud, longitud, altitud
    ) VALUES (
        p_nombre_estado, p_nombre_municipio, p_nombre_parroquia, p_nombre_hito,
        p_estado_operativo, p_hora_apertura, p_hora_cierre, p_es_libre_acceso,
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
