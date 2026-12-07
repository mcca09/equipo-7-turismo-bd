-- ============================================================================
-- PROYECTO: Plataforma de Rutas Turísticas y Culturales de Venezuela
--           (RutasVenezuela)
-- MÓDULO:   José Daniel Tadeo Flores Russo (Grupo 7)
-- ENTIDADES: VIA, PARADA_TRANSPORTE, HITO_CERCANA_PARADA,
--            ANCLAJE_GEOESPACIAL, ITINERARIO, ITINERARIO_VISITA_HITO
-- REQUISITOS: REQ-CRUD-09 a REQ-CRUD-12, REQ-VA-01, soporte a REQ-VA-03
-- REGLAS LPO: 4.4.3, 4.4.4, 4.4.5 (Reglas cruzadas 4.4.1 y 4.4.2 van en 04)
-- MOTOR:    PostgreSQL 19 (Modelo Relacional - Navathe)
-- DEPENDENCIAS PREVIAS: 01_territorio_usuarios_hitos.sql
-- ============================================================================

-- ============================================================================
-- SECCIÓN 1: SECUENCIAS Y CREACIÓN DE TABLAS (CON CHECKS Y UNIQUE INLINE)
-- ============================================================================

CREATE SEQUENCE seq_parada_cod
    START WITH 1 INCREMENT BY 1 NO MINVALUE NO MAXVALUE CACHE 1;

CREATE SEQUENCE seq_anclaje_id
    START WITH 1 INCREMENT BY 1 NO MINVALUE NO MAXVALUE CACHE 1;

CREATE SEQUENCE seq_itinerario_cod
    START WITH 1 INCREMENT BY 1 NO MINVALUE NO MAXVALUE CACHE 1;

-- 1.1. Entidad Fuerte: VIA (REQ-CRUD-09 a 12)
CREATE TABLE via (
    nombre_via           VARCHAR(120) PRIMARY KEY
                         CONSTRAINT chk_via_nombre_no_vacio
                         CHECK (length(trim(nombre_via)) > 0),
    tipo_infraestructura VARCHAR(60)  NOT NULL
                         CONSTRAINT chk_via_tipo_no_vacio
                         CHECK (length(trim(tipo_infraestructura)) > 0),
    modos_permitidos     VARCHAR(150) NOT NULL
                         CONSTRAINT chk_via_modos_no_vacios
                         CHECK (length(trim(modos_permitidos)) > 0),
    condicion_terreno    VARCHAR(60)  NOT NULL
                         CONSTRAINT chk_via_condicion_no_vacia
                         CHECK (length(trim(condicion_terreno)) > 0),
    tridim_desnivel      BOOLEAN      NOT NULL DEFAULT FALSE,
    tridim_escalinata    BOOLEAN      NOT NULL DEFAULT FALSE,
    tridim_puente        BOOLEAN      NOT NULL DEFAULT FALSE
);

-- 1.2. Entidad Fuerte: PARADA_TRANSPORTE (REQ-CRUD-09 a 12, Regla 4.4.3)
CREATE TABLE parada_transporte (
    cod_terminal              VARCHAR(40)    PRIMARY KEY
                              DEFAULT ('PT-' || LPAD(nextval('seq_parada_cod')::TEXT, 6, '0')),
    nombre                    VARCHAR(120)   NOT NULL
                              CONSTRAINT chk_parada_nombre_no_vacio
                              CHECK (length(trim(nombre)) > 0),
    modalidad                 VARCHAR(50)    NOT NULL
                              CONSTRAINT chk_parada_modalidad_no_vacia
                              CHECK (length(trim(modalidad)) > 0),
    tarifa_basica             NUMERIC(10, 2) NOT NULL
                              CONSTRAINT chk_parada_tarifa_basica
                              CHECK (tarifa_basica >= 0),
    latitud                   NUMERIC(10, 7) NOT NULL
                              CONSTRAINT chk_parada_latitud
                              CHECK (latitud BETWEEN -90 AND 90),
    longitud                  NUMERIC(10, 7) NOT NULL
                              CONSTRAINT chk_parada_longitud
                              CHECK (longitud BETWEEN -180 AND 180),
    altitud                   NUMERIC(8, 2)  NOT NULL,
    hora_apertura             TIME           NOT NULL,
    hora_cierre               TIME           NOT NULL,
    frecuencia_paso           INT            NOT NULL
                              CONSTRAINT chk_parada_frecuencia_paso
                              CHECK (frecuencia_paso > 0),
    capacidad_aforo           INT            NOT NULL
                              CONSTRAINT chk_parada_capacidad_aforo
                              CHECK (capacidad_aforo > 0),
    adecuacion_discapacidad   BOOLEAN        NOT NULL DEFAULT FALSE,
    estado_operativo          VARCHAR(30)    NOT NULL DEFAULT 'Activa'
                              CONSTRAINT chk_parada_estado_operativo
                              CHECK (estado_operativo IN (
                                  'Activa',
                                  'En Mantenimiento',
                                  'Fuera de servicio'
                              )),
    tiene_techo               BOOLEAN        NOT NULL DEFAULT FALSE,
    tiene_iluminacion         BOOLEAN        NOT NULL DEFAULT FALSE,
    estacionamiento_vehiculos BOOLEAN        NOT NULL DEFAULT FALSE,
    resguardo_bicicletas      BOOLEAN        NOT NULL DEFAULT FALSE,
    pasaje_punto_venta        BOOLEAN        NOT NULL DEFAULT FALSE,
    pasaje_taquilla_fisica    BOOLEAN        NOT NULL DEFAULT FALSE,
    vig_punto_control         BOOLEAN        NOT NULL DEFAULT FALSE,
    vig_presencia_permanente  BOOLEAN        NOT NULL DEFAULT FALSE,
    nombre_via                VARCHAR(120)   NOT NULL,
    FOREIGN KEY (nombre_via) REFERENCES via(nombre_via)
);

-- 1.3. Interrelación N:M: HITO_CERCANA_PARADA (Asociación Hito-Parada)
CREATE TABLE hito_cercana_parada (
    id_hito          INT           NOT NULL,
    cod_terminal     VARCHAR(40)   NOT NULL,
    distancia_metros NUMERIC(8, 2) CONSTRAINT chk_hito_parada_distancia
                                   CHECK (distancia_metros IS NULL OR distancia_metros >= 0),
    PRIMARY KEY (id_hito, cod_terminal),
    FOREIGN KEY (id_hito)
        REFERENCES hito_turistico(id_hito),
    FOREIGN KEY (cod_terminal)
        REFERENCES parada_transporte(cod_terminal)
);

-- 1.4. Entidad Débil: ANCLAJE_GEOESPACIAL (REQ-VA-01, Regla 4.4.5)
CREATE TABLE anclaje_geoespacial (
    id_recurso_3d        VARCHAR(40)    NOT NULL
                         DEFAULT ('AR-' || LPAD(nextval('seq_anclaje_id')::TEXT, 6, '0')),
    id_hito              INT            NOT NULL,
    latitud              NUMERIC(10, 7) NOT NULL
                         CONSTRAINT chk_anclaje_latitud
                         CHECK (latitud BETWEEN -90 AND 90),
    longitud             NUMERIC(10, 7) NOT NULL
                         CONSTRAINT chk_anclaje_longitud
                         CHECK (longitud BETWEEN -180 AND 180),
    altitud              NUMERIC(8, 2)  NOT NULL,
    azimut               NUMERIC(6, 2)  NOT NULL
                         CONSTRAINT chk_anclaje_azimut
                         CHECK (azimut >= 0 AND azimut < 360),
    inclinacion          NUMERIC(5, 2)  NOT NULL
                         CONSTRAINT chk_anclaje_inclinacion
                         CHECK (inclinacion BETWEEN -90 AND 90),
    rotacion             NUMERIC(6, 2)  NOT NULL
                         CONSTRAINT chk_anclaje_rotacion
                         CHECK (rotacion BETWEEN -180 AND 180),
    radio_activacion     NUMERIC(8, 2)  NOT NULL
                         CONSTRAINT chk_anclaje_radio_activacion
                         CHECK (radio_activacion > 0),
    escala_visualizacion NUMERIC(6, 2)  NOT NULL
                         CONSTRAINT chk_anclaje_escala_visualizacion
                         CHECK (escala_visualizacion > 0),
    PRIMARY KEY (id_recurso_3d, id_hito),
    UNIQUE (id_recurso_3d),
    FOREIGN KEY (id_hito)
        REFERENCES hito_turistico(id_hito)
);

-- 1.5. Entidad Débil: ITINERARIO (Regla 4.4.4)
CREATE TABLE itinerario (
    cod_itinerario   VARCHAR(40) NOT NULL
                     DEFAULT ('IT-' || LPAD(nextval('seq_itinerario_cod')::TEXT, 6, '0')),
    id_visitante     INT         NOT NULL,
    f_hora_inicio    TIMESTAMP   NOT NULL,
    f_hora_fin       TIMESTAMP   NOT NULL,
    estado_recorrido VARCHAR(20) NOT NULL DEFAULT 'En proceso'
                     CONSTRAINT chk_itinerario_estado_recorrido
                     CHECK (estado_recorrido IN ('Completado', 'En proceso', 'Cancelado')),
    CONSTRAINT chk_itinerario_intervalo_temporal
        CHECK (f_hora_fin > f_hora_inicio),
    PRIMARY KEY (cod_itinerario, id_visitante),
    FOREIGN KEY (id_visitante) REFERENCES visitante(id_usuario)
);

-- 1.6. Interrelación N:M: ITINERARIO_VISITA_HITO (Registro de Hitos en Itinerario)
CREATE TABLE itinerario_visita_hito (
    cod_itinerario      VARCHAR(40) NOT NULL,
    id_visitante        INT         NOT NULL,
    id_hito             INT         NOT NULL,
    orden_visita        INT         NOT NULL
                        CONSTRAINT chk_itin_visita_orden
                        CHECK (orden_visita >= 1),
    fecha_hora_registro TIMESTAMP   NOT NULL DEFAULT NOW(),
    PRIMARY KEY (cod_itinerario, id_visitante, id_hito),
    UNIQUE (cod_itinerario, id_visitante, orden_visita),
    FOREIGN KEY (cod_itinerario, id_visitante)
        REFERENCES itinerario(cod_itinerario, id_visitante),
    FOREIGN KEY (id_hito)
        REFERENCES hito_turistico(id_hito)
);

-- ============================================================================
-- SECCIÓN 2: TRIGGERS, FUNCIONES Y PROCEDIMIENTOS ALMACENADOS (PL/pgSQL)
-- ============================================================================

-- 2.1. Automatización de código en PARADA_TRANSPORTE (REQ-CRUD-09)
CREATE OR REPLACE FUNCTION fn_preparar_cod_parada()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.cod_terminal IS NULL OR length(trim(NEW.cod_terminal)) = 0 THEN
        NEW.cod_terminal := 'PT-' || LPAD(nextval('seq_parada_cod')::TEXT, 6, '0');
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_preparar_cod_parada
BEFORE INSERT ON parada_transporte
FOR EACH ROW EXECUTE FUNCTION fn_preparar_cod_parada();

-- 2.2. Automatización de identificador en ANCLAJE_GEOESPACIAL (REQ-VA-01)
CREATE OR REPLACE FUNCTION fn_preparar_id_anclaje()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.id_recurso_3d IS NULL OR length(trim(NEW.id_recurso_3d)) = 0 THEN
        NEW.id_recurso_3d := 'AR-' || LPAD(nextval('seq_anclaje_id')::TEXT, 6, '0');
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_preparar_id_anclaje
BEFORE INSERT ON anclaje_geoespacial
FOR EACH ROW EXECUTE FUNCTION fn_preparar_id_anclaje();

-- 2.3. Automatización y validación de transiciones de estado en ITINERARIO (Regla 4.4.4)
CREATE OR REPLACE FUNCTION fn_preparar_y_validar_itinerario()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        IF NEW.cod_itinerario IS NULL OR length(trim(NEW.cod_itinerario)) = 0 THEN
            NEW.cod_itinerario := 'IT-' || LPAD(nextval('seq_itinerario_cod')::TEXT, 6, '0');
        END IF;
    ELSIF TG_OP = 'UPDATE' THEN
        IF OLD.estado_recorrido IN ('Completado', 'Cancelado')
           AND NEW.estado_recorrido <> OLD.estado_recorrido THEN
            RAISE EXCEPTION
                'El itinerario "%" ya se encuentra en estado "%" y no puede cambiar a "%".',
                OLD.cod_itinerario, OLD.estado_recorrido, NEW.estado_recorrido;
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_preparar_y_validar_itinerario
BEFORE INSERT OR UPDATE ON itinerario
FOR EACH ROW EXECUTE FUNCTION fn_preparar_y_validar_itinerario();

-- 2.4. Validación de inclusión de hito en ITINERARIO_VISITA_HITO
CREATE OR REPLACE FUNCTION fn_validar_hito_en_itinerario()
RETURNS TRIGGER AS $$
DECLARE
    v_estado_hito VARCHAR(35);
    v_nombre_hito VARCHAR(120);
    v_estado_itin VARCHAR(20);
BEGIN
    SELECT estado_operativo, nombre_hito
    INTO v_estado_hito, v_nombre_hito
    FROM hito_turistico
    WHERE id_hito = NEW.id_hito;

    IF v_estado_hito = 'Cerrado permanentemente' THEN
        RAISE EXCEPTION
            'No se puede agregar el hito "%" al itinerario porque está Cerrado permanentemente.',
            v_nombre_hito;
    END IF;

    SELECT estado_recorrido INTO v_estado_itin
    FROM itinerario
    WHERE cod_itinerario = NEW.cod_itinerario
      AND id_visitante   = NEW.id_visitante;

    IF v_estado_itin = 'Cancelado' THEN
        RAISE EXCEPTION
            'No se pueden registrar visitas de hitos en el itinerario cancelado "%".',
            NEW.cod_itinerario;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_validar_hito_en_itinerario
BEFORE INSERT OR UPDATE ON itinerario_visita_hito
FOR EACH ROW EXECUTE FUNCTION fn_validar_hito_en_itinerario();

-- 2.5. Función auxiliar de distancia euclidiana 3D en metros (solo tipos decimales primitivos)
CREATE OR REPLACE FUNCTION fn_calcular_distancia_3d_metros(
    p_lat1 NUMERIC,
    p_lon1 NUMERIC,
    p_alt1 NUMERIC,
    p_lat2 NUMERIC,
    p_lon2 NUMERIC,
    p_alt2 NUMERIC
) RETURNS NUMERIC(12, 2) AS $$
DECLARE
    v_dx DOUBLE PRECISION;
    v_dy DOUBLE PRECISION;
    v_dz DOUBLE PRECISION;
BEGIN
    v_dy := (p_lat2 - p_lat1)::DOUBLE PRECISION * 111320.0;
    v_dx := (p_lon2 - p_lon1)::DOUBLE PRECISION * 111320.0 * cos(radians(p_lat1::DOUBLE PRECISION));
    v_dz := (p_alt2 - p_alt1)::DOUBLE PRECISION;

    RETURN ROUND(sqrt(v_dx * v_dx + v_dy * v_dy + v_dz * v_dz)::NUMERIC, 2)::NUMERIC(12, 2);
END;
$$ LANGUAGE plpgsql IMMUTABLE STRICT;

-- 2.6. Motor de Realidad Aumentada Geoespacial (REQ-VA-01)
CREATE OR REPLACE FUNCTION fn_obtener_anclajes_ra(
    p_latitud  NUMERIC(10, 7),
    p_longitud NUMERIC(10, 7),
    p_altitud  NUMERIC(8, 2)
) RETURNS TABLE (
    id_recurso_3d        VARCHAR(40),
    nombre_estado        VARCHAR(80),
    nombre_municipio     VARCHAR(80),
    nombre_parroquia     VARCHAR(80),
    nombre_hito          VARCHAR(120),
    hito_estado_operativo VARCHAR(35),
    hito_descripcion     TEXT,
    latitud              NUMERIC(10, 7),
    longitud             NUMERIC(10, 7),
    altitud              NUMERIC(8, 2),
    azimut               NUMERIC(6, 2),
    inclinacion          NUMERIC(5, 2),
    rotacion             NUMERIC(6, 2),
    radio_activacion     NUMERIC(8, 2),
    escala_visualizacion NUMERIC(6, 2),
    distancia_3d_metros  NUMERIC(12, 2)
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        a.id_recurso_3d,
        e.nombre_estado,
        m.nombre_municipio,
        p.nombre_parroquia,
        h.nombre_hito,
        h.estado_operativo,
        h.descripcion,
        a.latitud,
        a.longitud,
        a.altitud,
        a.azimut,
        a.inclinacion,
        a.rotacion,
        a.radio_activacion,
        a.escala_visualizacion,
        fn_calcular_distancia_3d_metros(
            p_latitud, p_longitud, p_altitud,
            a.latitud, a.longitud, a.altitud
        ) AS distancia_3d_metros
    FROM anclaje_geoespacial a
    JOIN hito_turistico h ON h.id_hito = a.id_hito
    JOIN parroquia p      ON p.id_parroquia = h.id_parroquia
    JOIN municipio m      ON m.id_municipio = p.id_municipio
    JOIN estado e         ON e.id_estado = m.id_estado
    WHERE h.estado_operativo <> 'Cerrado permanentemente'
      AND fn_calcular_distancia_3d_metros(
              p_latitud, p_longitud, p_altitud,
              a.latitud, a.longitud, a.altitud
          ) <= a.radio_activacion
    ORDER BY distancia_3d_metros ASC, a.id_recurso_3d ASC;
END;
$$ LANGUAGE plpgsql;

-- 2.7. Procedimiento atómico para registrar Vía (si no existe) y Parada (REQ-CRUD-09)
CREATE OR REPLACE PROCEDURE sp_registrar_via_y_parada(
    p_nombre_via                VARCHAR(120),
    p_tipo_infraestructura      VARCHAR(60),
    p_modos_permitidos          VARCHAR(150),
    p_condicion_terreno         VARCHAR(60),
    p_tridim_desnivel           BOOLEAN,
    p_tridim_escalinata         BOOLEAN,
    p_tridim_puente             BOOLEAN,
    p_nombre_parada             VARCHAR(120),
    p_modalidad                 VARCHAR(50),
    p_tarifa_basica             NUMERIC(10, 2),
    p_latitud                   NUMERIC(10, 7),
    p_longitud                  NUMERIC(10, 7),
    p_altitud                   NUMERIC(8, 2),
    p_hora_apertura             TIME,
    p_hora_cierre               TIME,
    p_frecuencia_paso           INT,
    p_capacidad_aforo           INT,
    p_adecuacion_discapacidad   BOOLEAN,
    p_estado_operativo          VARCHAR(30) DEFAULT 'Activa',
    p_tiene_techo               BOOLEAN     DEFAULT FALSE,
    p_tiene_iluminacion         BOOLEAN     DEFAULT FALSE,
    p_estacionamiento_vehiculos BOOLEAN     DEFAULT FALSE,
    p_resguardo_bicicletas      BOOLEAN     DEFAULT FALSE,
    p_pasaje_punto_venta        BOOLEAN     DEFAULT FALSE,
    p_pasaje_taquilla_fisica    BOOLEAN     DEFAULT FALSE,
    p_vig_punto_control         BOOLEAN     DEFAULT FALSE,
    p_vig_presencia_permanente  BOOLEAN     DEFAULT FALSE,
    INOUT p_cod_terminal        VARCHAR(40) DEFAULT NULL
) LANGUAGE plpgsql AS $$
BEGIN
    INSERT INTO via (
        nombre_via, tipo_infraestructura, modos_permitidos, condicion_terreno,
        tridim_desnivel, tridim_escalinata, tridim_puente
    ) VALUES (
        p_nombre_via, p_tipo_infraestructura, p_modos_permitidos, p_condicion_terreno,
        p_tridim_desnivel, p_tridim_escalinata, p_tridim_puente
    )
    ON CONFLICT (nombre_via) DO NOTHING;

    INSERT INTO parada_transporte (
        cod_terminal, nombre, modalidad, tarifa_basica,
        latitud, longitud, altitud, hora_apertura, hora_cierre,
        frecuencia_paso, capacidad_aforo, adecuacion_discapacidad,
        estado_operativo, tiene_techo, tiene_iluminacion,
        estacionamiento_vehiculos, resguardo_bicicletas,
        pasaje_punto_venta, pasaje_taquilla_fisica,
        vig_punto_control, vig_presencia_permanente, nombre_via
    ) VALUES (
        p_cod_terminal, p_nombre_parada, p_modalidad, p_tarifa_basica,
        p_latitud, p_longitud, p_altitud, p_hora_apertura, p_hora_cierre,
        p_frecuencia_paso, p_capacidad_aforo, p_adecuacion_discapacidad,
        p_estado_operativo, p_tiene_techo, p_tiene_iluminacion,
        p_estacionamiento_vehiculos, p_resguardo_bicicletas,
        p_pasaje_punto_venta, p_pasaje_taquilla_fisica,
        p_vig_punto_control, p_vig_presencia_permanente, p_nombre_via
    )
    RETURNING cod_terminal INTO p_cod_terminal;
END;
$$;

-- 2.8. Procedimiento para actualizar operatividad y equipamiento de Parada (REQ-CRUD-11)
CREATE OR REPLACE PROCEDURE sp_actualizar_parada(
    p_cod_terminal              VARCHAR(40),
    p_estado_operativo          VARCHAR(30),
    p_capacidad_aforo           INT,
    p_frecuencia_paso           INT,
    p_tarifa_basica             NUMERIC(10, 2),
    p_adecuacion_discapacidad   BOOLEAN,
    p_tiene_techo               BOOLEAN,
    p_tiene_iluminacion         BOOLEAN,
    p_estacionamiento_vehiculos BOOLEAN,
    p_resguardo_bicicletas      BOOLEAN
) LANGUAGE plpgsql AS $$
BEGIN
    UPDATE parada_transporte
    SET estado_operativo          = p_estado_operativo,
        capacidad_aforo           = p_capacidad_aforo,
        frecuencia_paso           = p_frecuencia_paso,
        tarifa_basica             = p_tarifa_basica,
        adecuacion_discapacidad   = p_adecuacion_discapacidad,
        tiene_techo               = p_tiene_techo,
        tiene_iluminacion         = p_tiene_iluminacion,
        estacionamiento_vehiculos = p_estacionamiento_vehiculos,
        resguardo_bicicletas      = p_resguardo_bicicletas
    WHERE cod_terminal = p_cod_terminal;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'No existe la parada de transporte "%".', p_cod_terminal;
    END IF;
END;
$$;

-- 2.9. Procedimiento para eliminación controlada de Parada (REQ-CRUD-12)
-- Nota: La validación contra rutas activas se complementa mediante trigger en 04_relaciones_cruzadas.sql
CREATE OR REPLACE PROCEDURE sp_eliminar_parada(
    p_cod_terminal VARCHAR(40)
) LANGUAGE plpgsql AS $$
BEGIN
    DELETE FROM hito_cercana_parada
    WHERE cod_terminal = p_cod_terminal;

    DELETE FROM parada_transporte
    WHERE cod_terminal = p_cod_terminal;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'No existe la parada de transporte "%".', p_cod_terminal;
    END IF;
END;
$$;

-- 2.10. Procedimientos para gestión de Itinerarios del Visitante
CREATE OR REPLACE PROCEDURE sp_registrar_itinerario(
    p_id_visitante     INT,
    p_f_hora_inicio    TIMESTAMP,
    p_f_hora_fin       TIMESTAMP,
    p_estado_recorrido VARCHAR(20) DEFAULT 'En proceso',
    INOUT p_cod_itinerario VARCHAR(40) DEFAULT NULL
) LANGUAGE plpgsql AS $$
BEGIN
    INSERT INTO itinerario (
        cod_itinerario, id_visitante, f_hora_inicio, f_hora_fin, estado_recorrido
    ) VALUES (
        p_cod_itinerario, p_id_visitante, p_f_hora_inicio, p_f_hora_fin, p_estado_recorrido
    )
    RETURNING cod_itinerario INTO p_cod_itinerario;
END;
$$;

CREATE OR REPLACE PROCEDURE sp_agregar_hito_a_itinerario(
    p_cod_itinerario VARCHAR(40),
    p_id_visitante   INT,
    p_id_hito        INT,
    p_orden_visita   INT DEFAULT NULL
) LANGUAGE plpgsql AS $$
DECLARE
    v_orden INT;
BEGIN
    IF p_orden_visita IS NULL THEN
        SELECT COALESCE(MAX(orden_visita), 0) + 1
        INTO v_orden
        FROM itinerario_visita_hito
        WHERE cod_itinerario = p_cod_itinerario
          AND id_visitante   = p_id_visitante;
    ELSE
        v_orden := p_orden_visita;
    END IF;

    INSERT INTO itinerario_visita_hito (
        cod_itinerario, id_visitante, id_hito, orden_visita
    ) VALUES (
        p_cod_itinerario, p_id_visitante, p_id_hito, v_orden
    );
END;
$$;

-- ============================================================================
-- SECCIÓN 3: VISTAS DEL MÓDULO (José Daniel Tadeo Flores Russo)
-- ============================================================================

-- 3.1. Vista de Operatividad de Paradas e Infraestructura Vial (REQ-CRUD-10)
CREATE OR REPLACE VIEW vw_vias_paradas_detalle AS
SELECT
    p.cod_terminal,
    p.nombre                  AS nombre_parada,
    p.modalidad,
    p.estado_operativo,
    p.tarifa_basica,
    p.hora_apertura,
    p.hora_cierre,
    p.frecuencia_paso,
    p.capacidad_aforo,
    p.adecuacion_discapacidad,
    p.latitud,
    p.longitud,
    p.altitud,
    p.tiene_techo,
    p.tiene_iluminacion,
    p.estacionamiento_vehiculos,
    p.resguardo_bicicletas,
    p.pasaje_punto_venta,
    p.pasaje_taquilla_fisica,
    p.vig_punto_control,
    p.vig_presencia_permanente,
    v.nombre_via,
    v.tipo_infraestructura,
    v.modos_permitidos,
    v.condicion_terreno,
    v.tridim_desnivel,
    v.tridim_escalinata,
    v.tridim_puente,
    (SELECT COUNT(*)
     FROM hito_cercana_parada hcp
     WHERE hcp.cod_terminal = p.cod_terminal) AS total_hitos_cercanos
FROM parada_transporte p
JOIN via v ON v.nombre_via = p.nombre_via;

-- 3.2. Vista de Asociación Hitos Turísticos y Paradas Cercanas
CREATE OR REPLACE VIEW vw_hitos_paradas_cercanas AS
SELECT
    hcp.id_hito,
    e.nombre_estado,
    m.nombre_municipio,
    pa.nombre_parroquia,
    h.nombre_hito,
    h.estado_operativo AS hito_estado_operativo,
    hcp.cod_terminal,
    p.nombre           AS nombre_parada,
    p.modalidad,
    p.estado_operativo AS parada_estado_operativo,
    p.adecuacion_discapacidad,
    p.nombre_via,
    hcp.distancia_metros
FROM hito_cercana_parada hcp
JOIN hito_turistico h ON h.id_hito = hcp.id_hito
JOIN parroquia pa     ON pa.id_parroquia = h.id_parroquia
JOIN municipio m      ON m.id_municipio = pa.id_municipio
JOIN estado e         ON e.id_estado = m.id_estado
JOIN parada_transporte p
  ON p.cod_terminal = hcp.cod_terminal;

-- 3.3. Vista de Anclajes Geoespaciales 3D y Hitos Asociados (REQ-VA-01)
CREATE OR REPLACE VIEW vw_anclajes_geoespaciales_detalle AS
SELECT
    a.id_recurso_3d,
    a.id_hito,
    e.nombre_estado,
    m.nombre_municipio,
    pa.nombre_parroquia,
    h.nombre_hito,
    h.estado_operativo AS hito_estado_operativo,
    h.es_libre_acceso,
    a.latitud,
    a.longitud,
    a.altitud,
    a.azimut,
    a.inclinacion,
    a.rotacion,
    a.radio_activacion,
    a.escala_visualizacion
FROM anclaje_geoespacial a
JOIN hito_turistico h ON h.id_hito = a.id_hito
JOIN parroquia pa     ON pa.id_parroquia = h.id_parroquia
JOIN municipio m      ON m.id_municipio = pa.id_municipio
JOIN estado e         ON e.id_estado = m.id_estado;

-- 3.4. Vista Detallada de Itinerarios y Secuencia de Hitos Visitados
CREATE OR REPLACE VIEW vw_itinerarios_visitante_detalle AS
SELECT
    i.cod_itinerario,
    i.id_visitante,
    v.nombres || ' ' || v.apellidos    AS visitante_nombre,
    v.doc_tipo || ': ' || v.doc_numero AS visitante_documento,
    i.f_hora_inicio,
    i.f_hora_fin,
    i.estado_recorrido,
    COUNT(ivh.id_hito)                 AS total_hitos_visitados,
    COALESCE(
        STRING_AGG(
            ivh.orden_visita || '. ' || h.nombre_hito,
            ' -> ' ORDER BY ivh.orden_visita
        ),
        'Sin hitos registrados'
    )                                  AS secuencia_hitos
FROM itinerario i
JOIN visitante v
  ON v.id_usuario = i.id_visitante
LEFT JOIN itinerario_visita_hito ivh
  ON ivh.cod_itinerario = i.cod_itinerario
 AND ivh.id_visitante   = i.id_visitante
LEFT JOIN hito_turistico h
  ON h.id_hito = ivh.id_hito
GROUP BY
    i.cod_itinerario,
    i.id_visitante,
    v.nombres,
    v.apellidos,
    v.doc_tipo,
    v.doc_numero,
    i.f_hora_inicio,
    i.f_hora_fin,
    i.estado_recorrido;

-- ============================================================================
-- SECCIÓN 4: ÍNDICES (Punteros B-Tree para Búsqueda, Filtros y Paginado)
-- ============================================================================

CREATE INDEX idx_via_tipo_infraestructura
    ON via (tipo_infraestructura);

CREATE INDEX idx_parada_via_estado
    ON parada_transporte (nombre_via, estado_operativo);

CREATE INDEX idx_parada_modalidad_discapacidad
    ON parada_transporte (modalidad, adecuacion_discapacidad);

CREATE INDEX idx_parada_coordenadas
    ON parada_transporte (latitud, longitud, altitud);

CREATE INDEX idx_hito_cercana_parada_terminal
    ON hito_cercana_parada (cod_terminal);

CREATE INDEX idx_anclaje_hito
    ON anclaje_geoespacial (id_hito);

CREATE INDEX idx_anclaje_coordenadas
    ON anclaje_geoespacial (latitud, longitud, altitud);

CREATE INDEX idx_itinerario_visitante_estado
    ON itinerario (id_visitante, estado_recorrido);

CREATE INDEX idx_itinerario_fechas
    ON itinerario (f_hora_inicio, f_hora_fin);

CREATE INDEX idx_itinerario_visita_hito_hito
    ON itinerario_visita_hito (id_hito);

-- ============================================================================
-- SECCIÓN 5: CURSORES EXPLÍCITOS / PUNTEROS PL/pgSQL (CURSOR y REFCURSOR)
-- ============================================================================

-- 5.1. Cursor REFCURSOR para Operatividad de Paradas con Filtros (REQ-CRUD-10)
CREATE OR REPLACE FUNCTION fn_cursor_paradas_operatividad(
    p_nombre_via      VARCHAR(120) DEFAULT NULL,
    p_estado_operativo VARCHAR(30) DEFAULT NULL,
    p_solo_accesibles BOOLEAN      DEFAULT FALSE,
    p_cursor          REFCURSOR    DEFAULT 'cur_paradas_operatividad'
) RETURNS REFCURSOR AS $$
BEGIN
    OPEN p_cursor FOR
        SELECT *
        FROM vw_vias_paradas_detalle
        WHERE (p_nombre_via IS NULL OR nombre_via = p_nombre_via)
          AND (p_estado_operativo IS NULL OR estado_operativo = p_estado_operativo)
          AND (NOT p_solo_accesibles OR adecuacion_discapacidad = TRUE)
        ORDER BY nombre_via, nombre_parada;
    RETURN p_cursor;
END;
$$ LANGUAGE plpgsql;

-- 5.2. Cursor REFCURSOR para Anclajes RA Activos en Radio 3D (REQ-VA-01)
CREATE OR REPLACE FUNCTION fn_cursor_anclajes_ra(
    p_latitud  NUMERIC(10, 7),
    p_longitud NUMERIC(10, 7),
    p_altitud  NUMERIC(8, 2),
    p_cursor   REFCURSOR DEFAULT 'cur_anclajes_ra'
) RETURNS REFCURSOR AS $$
BEGIN
    OPEN p_cursor FOR
        SELECT *
        FROM fn_obtener_anclajes_ra(p_latitud, p_longitud, p_altitud);
    RETURN p_cursor;
END;
$$ LANGUAGE plpgsql;

-- 5.3. Cursor REFCURSOR para Itinerarios de un Visitante
CREATE OR REPLACE FUNCTION fn_cursor_itinerarios_visitante(
    p_id_visitante INT,
    p_estado       VARCHAR(20) DEFAULT NULL,
    p_cursor       REFCURSOR   DEFAULT 'cur_itinerarios_visitante'
) RETURNS REFCURSOR AS $$
BEGIN
    OPEN p_cursor FOR
        SELECT *
        FROM vw_itinerarios_visitante_detalle
        WHERE id_visitante = p_id_visitante
          AND (p_estado IS NULL OR estado_recorrido = p_estado)
        ORDER BY f_hora_inicio DESC;
    RETURN p_cursor;
END;
$$ LANGUAGE plpgsql;

-- 5.4. Procedimiento con CURSOR explícito FOR UPDATE para cancelar itinerarios vencidos
CREATE OR REPLACE PROCEDURE sp_cancelar_itinerarios_vencidos_con_cursor(
    INOUT p_total_cancelados INT DEFAULT 0
) LANGUAGE plpgsql AS $$
DECLARE
    cur_vencidos CURSOR FOR
        SELECT cod_itinerario, id_visitante
        FROM itinerario
        WHERE estado_recorrido = 'En proceso'
          AND f_hora_fin < NOW()
        FOR UPDATE;
    v_cod VARCHAR(40);
    v_vis INT;
BEGIN
    p_total_cancelados := 0;
    OPEN cur_vencidos;
    LOOP
        FETCH cur_vencidos INTO v_cod, v_vis;
        EXIT WHEN NOT FOUND;

        UPDATE itinerario
        SET estado_recorrido = 'Cancelado'
        WHERE CURRENT OF cur_vencidos;

        p_total_cancelados := p_total_cancelados + 1;
    END LOOP;
    CLOSE cur_vencidos;
END;
$$;

-- ============================================================================
-- SECCIÓN 6: SEGURIDAD LÓGICA (PERMISOS SOBRE TABLAS, VISTAS Y SECUENCIAS)
-- ============================================================================

REVOKE ALL ON
    via, parada_transporte, hito_cercana_parada,
    anclaje_geoespacial, itinerario, itinerario_visita_hito
FROM PUBLIC;

GRANT SELECT ON
    via, parada_transporte, hito_cercana_parada,
    anclaje_geoespacial, itinerario, itinerario_visita_hito,
    vw_vias_paradas_detalle, vw_hitos_paradas_cercanas,
    vw_anclajes_geoespaciales_detalle, vw_itinerarios_visitante_detalle
TO rol_visitante, rol_guia, rol_comercio, rol_institucion;

GRANT INSERT, UPDATE, DELETE ON itinerario, itinerario_visita_hito TO rol_visitante;
GRANT USAGE, SELECT ON SEQUENCE seq_itinerario_cod TO rol_visitante;

GRANT EXECUTE ON FUNCTION
    fn_calcular_distancia_3d_metros(NUMERIC, NUMERIC, NUMERIC, NUMERIC, NUMERIC, NUMERIC),
    fn_obtener_anclajes_ra(NUMERIC, NUMERIC, NUMERIC),
    fn_cursor_paradas_operatividad(VARCHAR, VARCHAR, BOOLEAN, REFCURSOR),
    fn_cursor_anclajes_ra(NUMERIC, NUMERIC, NUMERIC, REFCURSOR),
    fn_cursor_itinerarios_visitante(INT, VARCHAR, REFCURSOR)
TO rol_visitante, rol_guia, rol_comercio, rol_institucion, rol_admin_territorio;

GRANT EXECUTE ON PROCEDURE
    sp_registrar_itinerario(INT, TIMESTAMP, TIMESTAMP, VARCHAR, VARCHAR),
    sp_agregar_hito_a_itinerario(VARCHAR, INT, INT, INT)
TO rol_visitante, rol_admin_territorio;

GRANT SELECT, INSERT, UPDATE, DELETE ON
    via, parada_transporte, hito_cercana_parada,
    anclaje_geoespacial, itinerario, itinerario_visita_hito
TO rol_admin_territorio;

GRANT SELECT ON
    vw_vias_paradas_detalle, vw_hitos_paradas_cercanas,
    vw_anclajes_geoespaciales_detalle, vw_itinerarios_visitante_detalle
TO rol_admin_territorio;

GRANT USAGE, SELECT, UPDATE ON SEQUENCE
    seq_parada_cod, seq_anclaje_id, seq_itinerario_cod
TO rol_admin_territorio;

GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO rol_admin_territorio;
GRANT EXECUTE ON ALL PROCEDURES IN SCHEMA public TO rol_admin_territorio;