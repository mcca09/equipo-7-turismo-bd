-- ============================================================================
-- PROYECTO: RutasVenezuela (Grupo 7 - UCAB)
-- AUTOR:    Kevin Eduardo Monasterio Tovar
-- MODULO:   Rutas, Experiencias Promocionales, Incidencias y Evaluaciones
-- ============================================================================

CREATE SEQUENCE seq_ruta_id
    START WITH 1 INCREMENT BY 1 NO MINVALUE NO MAXVALUE CACHE 1;

CREATE SEQUENCE seq_experiencia_id
    START WITH 1 INCREMENT BY 1 NO MINVALUE NO MAXVALUE CACHE 1;

CREATE SEQUENCE seq_evaluacion_cod
    START WITH 1 INCREMENT BY 1 NO MINVALUE NO MAXVALUE CACHE 1;

CREATE SEQUENCE seq_incidencia_cod
    START WITH 1 INCREMENT BY 1 NO MINVALUE NO MAXVALUE CACHE 1;

CREATE SEQUENCE seq_auditoria_rp_id
    START WITH 1 INCREMENT BY 1 NO MINVALUE NO MAXVALUE CACHE 1;

CREATE TABLE ruta (
    id_ruta              INT          CONSTRAINT PK_ruta PRIMARY KEY DEFAULT nextval('seq_ruta_id'),
    id_municipio_origen  INT          NOT NULL,
    id_usuario_creador   INT          NOT NULL,
    nombre_ruta          VARCHAR(120) NOT NULL
        CONSTRAINT DOM_ruta__nombre_ruta CHECK (length(trim(nombre_ruta)) > 0),
    tipo_ruta            VARCHAR(20)  NOT NULL
        CONSTRAINT DOM_ruta__tipo_ruta CHECK (tipo_ruta IN ('Fija', 'Dinámica')),
    nivel_dificultad     INT          NOT NULL
        CONSTRAINT DOM_ruta__nivel_dificultad CHECK (nivel_dificultad BETWEEN 1 AND 5),
    duracion_estimada    INT          NOT NULL
        CONSTRAINT DOM_ruta__duracion_estimada CHECK (duracion_estimada > 0),
    mejor_horario_inicio TIME         NOT NULL,
    modalidad_preferida  VARCHAR(30)  NOT NULL DEFAULT 'A pie'
        CONSTRAINT DOM_ruta__modalidad_preferida CHECK (
            modalidad_preferida IN ('A pie', 'Bicicleta', 'Transporte público', 'Adaptado')
        ),
    es_accesible         BOOLEAN      NOT NULL DEFAULT FALSE,
    CONSTRAINT FK_ruta_municipio FOREIGN KEY (id_municipio_origen) REFERENCES municipio(id_municipio),
    CONSTRAINT FK_ruta_usuario FOREIGN KEY (id_usuario_creador) REFERENCES usuario(id_usuario),
    CONSTRAINT AK_ruta UNIQUE (id_municipio_origen, nombre_ruta)
);

CREATE TABLE ruta_categoria (
    id_ruta   INT         NOT NULL,
    categoria VARCHAR(40) NOT NULL
        CONSTRAINT DOM_ruta_categoria__categoria CHECK (
            categoria IN ('cultural', 'historica', 'natural', 'gastronomica', 'urbana', 'patrimonial', 'ecologica')
        ),
    CONSTRAINT PK_ruta_categoria PRIMARY KEY (id_ruta, categoria),
    CONSTRAINT FK_ruta_categoria_ruta FOREIGN KEY (id_ruta) REFERENCES ruta(id_ruta)
);

CREATE TABLE detalle_ruta_hito (
    id_ruta         INT NOT NULL,
    id_hito         INT NOT NULL,
    orden_recorrido INT NOT NULL
        CONSTRAINT DOM_detalle_ruta_hito__orden_recorrido CHECK (orden_recorrido >= 1),
    CONSTRAINT PK_detalle_ruta_hito PRIMARY KEY (id_ruta, id_hito),
    CONSTRAINT AK_detalle_ruta_hito_orden UNIQUE (id_ruta, orden_recorrido),
    CONSTRAINT FK_detalle_ruta_hito_ruta FOREIGN KEY (id_ruta) REFERENCES ruta(id_ruta),
    CONSTRAINT FK_detalle_ruta_hito_hito FOREIGN KEY (id_hito) REFERENCES hito_turistico(id_hito)
);

CREATE TABLE ruta_guia (
    id_ruta INT NOT NULL,
    id_guia INT NOT NULL,
    CONSTRAINT PK_ruta_guia PRIMARY KEY (id_ruta, id_guia),
    CONSTRAINT FK_ruta_guia_ruta FOREIGN KEY (id_ruta) REFERENCES ruta(id_ruta),
    CONSTRAINT FK_ruta_guia_guia FOREIGN KEY (id_guia) REFERENCES guia(id_usuario)
);

CREATE TABLE experiencia_promocional (
    id_experiencia       INT            CONSTRAINT PK_experiencia_promocional PRIMARY KEY DEFAULT nextval('seq_experiencia_id'),
    titulo               VARCHAR(140)   NOT NULL
        CONSTRAINT DOM_experiencia_promocional__titulo CHECK (length(trim(titulo)) > 0),
    f_activacion         DATE           NOT NULL,
    f_vencimiento        DATE           NOT NULL,
    descripcion          TEXT           NOT NULL
        CONSTRAINT DOM_experiencia_promocional__descripcion CHECK (length(trim(descripcion)) > 0),
    precio_total         NUMERIC(10, 2) NOT NULL
        CONSTRAINT DOM_experiencia_promocional__precio_total CHECK (precio_total > 0),
    cupo_min             INT            NOT NULL
        CONSTRAINT DOM_experiencia_promocional__cupo_min CHECK (cupo_min >= 1),
    cupo_max             INT            NOT NULL
        CONSTRAINT DOM_experiencia_promocional__cupo_max CHECK (cupo_max >= 1),
    cupos_ocupados       INT            NOT NULL DEFAULT 0
        CONSTRAINT DOM_experiencia_promocional__cupos_ocupados CHECK (cupos_ocupados >= 0),
    porcentaje_descuento NUMERIC(5, 2)  NOT NULL DEFAULT 0
        CONSTRAINT DOM_experiencia_promocional__porcentaje_descuento CHECK (
            porcentaje_descuento >= 0 AND porcentaje_descuento <= 100
        ),
    codigo_promocional   VARCHAR(40)
        CONSTRAINT AK_experiencia_promocional_codigo UNIQUE
        CONSTRAINT DOM_experiencia_promocional__codigo_promocional CHECK (
            codigo_promocional IS NULL OR length(trim(codigo_promocional)) > 0
        ),
    estado               VARCHAR(20)    NOT NULL DEFAULT 'vigente'
        CONSTRAINT DOM_experiencia_promocional__estado CHECK (estado IN ('vigente', 'vencida', 'cancelada')),
    id_ruta              INT            NOT NULL,
    id_comercio          INT,
    id_guia              INT,
    CONSTRAINT AK_experiencia_promocional UNIQUE (titulo, f_activacion),
    CONSTRAINT FK_experiencia_promocional_ruta FOREIGN KEY (id_ruta) REFERENCES ruta(id_ruta),
    CONSTRAINT FK_experiencia_promocional_comercio FOREIGN KEY (id_comercio) REFERENCES comercio(id_usuario),
    CONSTRAINT FK_experiencia_promocional_guia FOREIGN KEY (id_guia) REFERENCES guia(id_usuario),
    CONSTRAINT EXP_experiencia_promocional_R_1 CHECK (f_vencimiento > f_activacion),
    CONSTRAINT EXP_experiencia_promocional_R_2 CHECK (cupo_max >= cupo_min AND cupos_ocupados <= cupo_max),
    CONSTRAINT EXP_experiencia_promocional_R_3 CHECK (id_comercio IS NOT NULL OR id_guia IS NOT NULL)
);

CREATE TABLE experiencia_hito (
    id_experiencia INT NOT NULL,
    id_hito        INT NOT NULL,
    CONSTRAINT PK_experiencia_hito PRIMARY KEY (id_experiencia, id_hito),
    CONSTRAINT FK_experiencia_hito_experiencia FOREIGN KEY (id_experiencia) REFERENCES experiencia_promocional(id_experiencia),
    CONSTRAINT FK_experiencia_hito_hito FOREIGN KEY (id_hito) REFERENCES hito_turistico(id_hito)
);

CREATE TABLE evaluacion (
    cod_resena             VARCHAR(40) CONSTRAINT PK_evaluacion PRIMARY KEY
        DEFAULT ('EV-' || LPAD(nextval('seq_evaluacion_cod')::TEXT, 6, '0')),
    id_visitante           INT         NOT NULL,
    id_hito                INT,
    id_ruta                INT,
    calificacion_estrellas INT         NOT NULL
        CONSTRAINT DOM_evaluacion__calificacion_estrellas CHECK (calificacion_estrellas BETWEEN 1 AND 5),
    indice_seguridad       INT         NOT NULL
        CONSTRAINT DOM_evaluacion__indice_seguridad CHECK (indice_seguridad BETWEEN 1 AND 5),
    fecha_emision          TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    opinion                TEXT        NOT NULL
        CONSTRAINT DOM_evaluacion__opinion CHECK (length(trim(opinion)) > 0),
    verificacion_recorrido BOOLEAN     NOT NULL DEFAULT FALSE,
    CONSTRAINT FK_evaluacion_visitante FOREIGN KEY (id_visitante) REFERENCES visitante(id_usuario),
    CONSTRAINT FK_evaluacion_hito FOREIGN KEY (id_hito) REFERENCES hito_turistico(id_hito),
    CONSTRAINT FK_evaluacion_ruta FOREIGN KEY (id_ruta) REFERENCES ruta(id_ruta),
    CONSTRAINT EXP_evaluacion_R_1 CHECK (
        (id_hito IS NOT NULL AND id_ruta IS NULL)
        OR (id_hito IS NULL AND id_ruta IS NOT NULL)
    )
);

CREATE TABLE incidencia (
    nro_reporte           VARCHAR(40)  CONSTRAINT PK_incidencia PRIMARY KEY
        DEFAULT ('INC-' || LPAD(nextval('seq_incidencia_cod')::TEXT, 6, '0')),
    id_usuario_reporta    INT          NOT NULL,
    id_institucion_valida INT,
    id_hito               INT,
    nombre_via_afectada   VARCHAR(120)
        CONSTRAINT DOM_incidencia__nombre_via_afectada CHECK (
            nombre_via_afectada IS NULL OR length(trim(nombre_via_afectada)) > 0
        ),
    tramo_via             VARCHAR(150)
        CONSTRAINT DOM_incidencia__tramo_via CHECK (
            tramo_via IS NULL OR length(trim(tramo_via)) > 0
        ),
    f_deteccion           TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    f_resolucion          TIMESTAMP    NOT NULL,
    prorroga_justificada  TEXT,
    narrativa             TEXT         NOT NULL
        CONSTRAINT DOM_incidencia__narrativa CHECK (length(trim(narrativa)) > 0),
    estado_operativo      VARCHAR(20)  NOT NULL DEFAULT 'preliminar'
        CONSTRAINT DOM_incidencia__estado_operativo CHECK (
            estado_operativo IN ('preliminar', 'activo', 'resuelto')
        ),
    nivel_severidad       VARCHAR(20)  NOT NULL
        CONSTRAINT DOM_incidencia__nivel_severidad CHECK (
            nivel_severidad IN ('bajo', 'medio', 'crítico')
        ),
    CONSTRAINT FK_incidencia_usuario FOREIGN KEY (id_usuario_reporta) REFERENCES usuario(id_usuario),
    CONSTRAINT FK_incidencia_institucion FOREIGN KEY (id_institucion_valida) REFERENCES institucion(id_usuario),
    CONSTRAINT FK_incidencia_hito FOREIGN KEY (id_hito) REFERENCES hito_turistico(id_hito),
    CONSTRAINT EXP_incidencia_R_1 CHECK (f_resolucion >= f_deteccion),
    CONSTRAINT EXP_incidencia_R_2 CHECK (
        (id_hito IS NOT NULL AND nombre_via_afectada IS NULL AND tramo_via IS NULL)
        OR (id_hito IS NULL AND nombre_via_afectada IS NOT NULL)
    ),
    CONSTRAINT EXP_incidencia_R_3 CHECK (
        (estado_operativo = 'preliminar' AND id_institucion_valida IS NULL)
        OR (estado_operativo IN ('activo', 'resuelto') AND id_institucion_valida IS NOT NULL)
    )
);

CREATE TABLE auditoria_rutas_promociones (
    id_auditoria     BIGINT      CONSTRAINT PK_auditoria_rutas_promociones PRIMARY KEY DEFAULT nextval('seq_auditoria_rp_id'),
    tabla_afectada   VARCHAR(60) NOT NULL,
    operacion        VARCHAR(10) NOT NULL
        CONSTRAINT DOM_auditoria_rutas_promociones__operacion CHECK (operacion IN ('INSERT', 'UPDATE', 'DELETE')),
    clave_registro   TEXT,
    usuario_bd       VARCHAR(80) NOT NULL DEFAULT SESSION_USER,
    fecha_hora       TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    datos_anteriores JSONB,
    datos_nuevos     JSONB
);

ALTER SEQUENCE seq_ruta_id         OWNED BY ruta.id_ruta;
ALTER SEQUENCE seq_experiencia_id  OWNED BY experiencia_promocional.id_experiencia;
ALTER SEQUENCE seq_evaluacion_cod  OWNED BY evaluacion.cod_resena;
ALTER SEQUENCE seq_incidencia_cod  OWNED BY incidencia.nro_reporte;
ALTER SEQUENCE seq_auditoria_rp_id OWNED BY auditoria_rutas_promociones.id_auditoria;

-- ============================================================================
-- SECCION 2: TRIGGERS Y REGLAS DE INTEGRIDAD (PL/pgSQL)
-- ============================================================================

CREATE OR REPLACE FUNCTION fn_verificar_ruta_completa()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_id_ruta ruta.id_ruta%TYPE;
    v_cats    INT;
    v_hitos   INT;
    v_max_ord INT;
    v_min_ord INT;
BEGIN
    v_id_ruta := COALESCE(NEW.id_ruta, OLD.id_ruta);

    IF EXISTS (SELECT 1 FROM ruta WHERE id_ruta = v_id_ruta) THEN
        SELECT COUNT(*) INTO v_cats
        FROM ruta_categoria
        WHERE id_ruta = v_id_ruta;

        IF v_cats < 1 THEN
            RAISE EXCEPTION 'La ruta (id_ruta=%) debe tener al menos una categoría asignada.', v_id_ruta;
        END IF;

        SELECT COUNT(*), COALESCE(MIN(orden_recorrido), 0), COALESCE(MAX(orden_recorrido), 0)
        INTO v_hitos, v_min_ord, v_max_ord
        FROM detalle_ruta_hito
        WHERE id_ruta = v_id_ruta;

        IF v_hitos < 1 THEN
            RAISE EXCEPTION 'La ruta (id_ruta=%) debe incluir al menos un hito turístico.', v_id_ruta;
        END IF;

        IF v_min_ord <> 1 OR v_max_ord <> v_hitos THEN
            RAISE EXCEPTION 'La secuencia orden_recorrido de la ruta (id_ruta=%) debe ser continua desde 1 hasta % (Regla 4.3.11).', v_id_ruta, v_hitos;
        END IF;
    END IF;

    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE CONSTRAINT TRIGGER trg_ruta_validar_completitud
AFTER INSERT OR UPDATE ON ruta
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW
EXECUTE FUNCTION fn_verificar_ruta_completa();

CREATE CONSTRAINT TRIGGER trg_ruta_categoria_minimo
AFTER DELETE OR UPDATE ON ruta_categoria
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW
EXECUTE FUNCTION fn_verificar_ruta_completa();

CREATE CONSTRAINT TRIGGER trg_detalle_ruta_hito_secuencia
AFTER INSERT OR UPDATE OR DELETE ON detalle_ruta_hito
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW
EXECUTE FUNCTION fn_verificar_ruta_completa();

CREATE OR REPLACE FUNCTION fn_verificar_tipo_creador_ruta()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_tipo usuario.tipo_usuario%TYPE;
BEGIN
    SELECT tipo_usuario INTO v_tipo
    FROM usuario
    WHERE id_usuario = NEW.id_usuario_creador;

    IF v_tipo IS NULL THEN
        RAISE EXCEPTION 'El usuario creador (id_usuario=%) no existe.', NEW.id_usuario_creador;
    END IF;

    IF NEW.tipo_ruta = 'Fija' AND v_tipo NOT IN ('Guia', 'Institucion') THEN
        RAISE EXCEPTION 'Solo un Guía o una Institución pueden crear rutas fijas.';
    END IF;

    IF NEW.tipo_ruta = 'Dinámica' AND v_tipo NOT IN ('Visitante', 'Guia', 'Institucion') THEN
        RAISE EXCEPTION 'El perfil % no puede crear rutas dinámicas.', v_tipo;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_ruta_validar_creador
BEFORE INSERT OR UPDATE OF tipo_ruta, id_usuario_creador ON ruta
FOR EACH ROW
EXECUTE FUNCTION fn_verificar_tipo_creador_ruta();

CREATE OR REPLACE FUNCTION fn_verificar_experiencia_tiene_hitos()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_id_exp experiencia_promocional.id_experiencia%TYPE;
    v_count  INT;
BEGIN
    v_id_exp := COALESCE(NEW.id_experiencia, OLD.id_experiencia);

    IF EXISTS (SELECT 1 FROM experiencia_promocional WHERE id_experiencia = v_id_exp) THEN
        SELECT COUNT(*) INTO v_count
        FROM experiencia_hito
        WHERE id_experiencia = v_id_exp;

        IF v_count < 1 THEN
            RAISE EXCEPTION 'La experiencia promocional (id_experiencia=%) debe asociarse al menos a un hito turístico.', v_id_exp;
        END IF;
    END IF;

    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE CONSTRAINT TRIGGER trg_experiencia_min_hitos
AFTER INSERT OR UPDATE ON experiencia_promocional
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW
EXECUTE FUNCTION fn_verificar_experiencia_tiene_hitos();

CREATE CONSTRAINT TRIGGER trg_experiencia_hito_minimo
AFTER DELETE OR UPDATE ON experiencia_hito
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW
EXECUTE FUNCTION fn_verificar_experiencia_tiene_hitos();

CREATE OR REPLACE FUNCTION fn_verificar_evaluacion_recorrido()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_verificado   BOOLEAN := FALSE;
    v_tiene_itin   BOOLEAN := FALSE;
    v_itin_ok      BOOLEAN := FALSE;
BEGIN
    IF NEW.id_hito IS NOT NULL THEN
        SELECT EXISTS (
            SELECT 1
            FROM credencial_digital cd
            WHERE cd.id_visitante = NEW.id_visitante
              AND cd.id_hito = NEW.id_hito
              AND cd.estado = 'canjeado'
        ) INTO v_verificado;
    ELSIF NEW.id_ruta IS NOT NULL THEN
        SELECT EXISTS (
            SELECT 1
            FROM credencial_digital cd
            JOIN detalle_ruta_hito drh ON drh.id_hito = cd.id_hito
            WHERE cd.id_visitante = NEW.id_visitante
              AND drh.id_ruta = NEW.id_ruta
              AND cd.estado = 'canjeado'
        ) INTO v_verificado;
    END IF;

    IF NOT v_verificado THEN
        SELECT to_regclass('public.itinerario') IS NOT NULL INTO v_tiene_itin;
        IF v_tiene_itin AND NEW.id_ruta IS NOT NULL THEN
            BEGIN
                EXECUTE
                    'SELECT EXISTS (
                        SELECT 1 FROM itinerario
                        WHERE id_visitante = $1 AND id_ruta = $2 AND estado_recorrido = ''Completado''
                    )'
                INTO v_itin_ok
                USING NEW.id_visitante, NEW.id_ruta;
                v_verificado := COALESCE(v_itin_ok, FALSE);
            EXCEPTION WHEN undefined_column THEN
                v_verificado := FALSE;
            END;
        END IF;
    END IF;

    IF NOT v_verificado THEN
        RAISE EXCEPTION 'El visitante (id_visitante=%) no posee recorrido verificado ni credencial canjeada para emitir esta evaluación (Regla 4.3.4).', NEW.id_visitante;
    END IF;

    NEW.verificacion_recorrido := TRUE;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_evaluacion_verificar_recorrido
BEFORE INSERT OR UPDATE ON evaluacion
FOR EACH ROW
EXECUTE FUNCTION fn_verificar_evaluacion_recorrido();

CREATE OR REPLACE FUNCTION fn_verificar_ciclo_incidencia()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_tipo_emisor usuario.tipo_usuario%TYPE;
BEGIN
    SELECT tipo_usuario INTO v_tipo_emisor
    FROM usuario
    WHERE id_usuario = NEW.id_usuario_reporta;

    IF TG_OP = 'INSERT' THEN
        IF v_tipo_emisor <> 'Institucion' AND NEW.estado_operativo <> 'preliminar' THEN
            RAISE EXCEPTION 'Los reportes de usuarios regulares deben registrarse en estado preliminar hasta ser confirmados por una institución (Regla 4.3.9).';
        END IF;
    END IF;

    IF TG_OP = 'UPDATE' THEN
        IF OLD.estado_operativo = 'resuelto' THEN
            RAISE EXCEPTION 'La incidencia % ya fue cerrada formalmente y no puede modificarse.', OLD.nro_reporte;
        END IF;

        IF NEW.estado_operativo = 'preliminar' AND OLD.estado_operativo <> 'preliminar' THEN
            RAISE EXCEPTION 'Una incidencia confirmada no puede regresar a estado preliminar.';
        END IF;

        IF NEW.f_resolucion > OLD.f_resolucion
           AND OLD.estado_operativo = 'activo'
           AND (NEW.prorroga_justificada IS NULL OR length(trim(NEW.prorroga_justificada)) = 0) THEN
            RAISE EXCEPTION 'Toda prórroga de fecha estimada de resolución requiere justificación institucional.';
        END IF;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_incidencia_ciclo_vida
BEFORE INSERT OR UPDATE ON incidencia
FOR EACH ROW
EXECUTE FUNCTION fn_verificar_ciclo_incidencia();

CREATE OR REPLACE FUNCTION fn_auditar_rutas_promociones()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_clave TEXT;
BEGIN
    IF TG_TABLE_NAME = 'ruta' THEN
        v_clave := COALESCE(NEW.id_ruta, OLD.id_ruta)::TEXT;
    ELSIF TG_TABLE_NAME = 'experiencia_promocional' THEN
        v_clave := COALESCE(NEW.id_experiencia, OLD.id_experiencia)::TEXT;
    ELSIF TG_TABLE_NAME = 'incidencia' THEN
        v_clave := COALESCE(NEW.nro_reporte, OLD.nro_reporte);
    ELSIF TG_TABLE_NAME = 'evaluacion' THEN
        v_clave := COALESCE(NEW.cod_resena, OLD.cod_resena);
    END IF;

    INSERT INTO auditoria_rutas_promociones (
        tabla_afectada, operacion, clave_registro, datos_anteriores, datos_nuevos
    ) VALUES (
        TG_TABLE_NAME,
        TG_OP,
        v_clave,
        CASE WHEN TG_OP IN ('UPDATE', 'DELETE') THEN to_jsonb(OLD) ELSE NULL END,
        CASE WHEN TG_OP IN ('INSERT', 'UPDATE') THEN to_jsonb(NEW) ELSE NULL END
    );

    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_aud_ruta
AFTER INSERT OR UPDATE OR DELETE ON ruta
FOR EACH ROW EXECUTE FUNCTION fn_auditar_rutas_promociones();

CREATE TRIGGER trg_aud_experiencia_promocional
AFTER INSERT OR UPDATE OR DELETE ON experiencia_promocional
FOR EACH ROW EXECUTE FUNCTION fn_auditar_rutas_promociones();

CREATE TRIGGER trg_aud_incidencia
AFTER INSERT OR UPDATE OR DELETE ON incidencia
FOR EACH ROW EXECUTE FUNCTION fn_auditar_rutas_promociones();

CREATE TRIGGER trg_aud_evaluacion
AFTER INSERT OR UPDATE OR DELETE ON evaluacion
FOR EACH ROW EXECUTE FUNCTION fn_auditar_rutas_promociones();

-- ============================================================================
-- SECCION 3: PROCEDIMIENTOS Y FUNCIONES DE NEGOCIO (PL/pgSQL)
-- ============================================================================

CREATE OR REPLACE PROCEDURE sp_crear_ruta_completa(
    p_id_municipio_origen ruta.id_municipio_origen%TYPE,
    p_id_usuario_creador  ruta.id_usuario_creador%TYPE,
    p_nombre_ruta         ruta.nombre_ruta%TYPE,
    p_tipo_ruta           ruta.tipo_ruta%TYPE,
    p_nivel_dificultad    ruta.nivel_dificultad%TYPE,
    p_duracion_estimada   ruta.duracion_estimada%TYPE,
    p_mejor_horario       ruta.mejor_horario_inicio%TYPE,
    p_modalidad_preferida ruta.modalidad_preferida%TYPE,
    p_es_accesible        ruta.es_accesible%TYPE,
    p_categorias          VARCHAR(40)[],
    p_hitos_ids           INT[],
    p_guias_ids           INT[] DEFAULT NULL,
    INOUT p_id_ruta       INT DEFAULT NULL
)
LANGUAGE plpgsql AS $$
DECLARE
    v_cat  ruta_categoria.categoria%TYPE;
    v_idx  INT;
    v_hito hito_turistico.id_hito%TYPE;
    v_guia guia.id_usuario%TYPE;
BEGIN
    IF p_categorias IS NULL OR array_length(p_categorias, 1) IS NULL THEN
        RAISE EXCEPTION 'Debe indicar al menos una categoría para la ruta.';
    END IF;
    IF p_hitos_ids IS NULL OR array_length(p_hitos_ids, 1) IS NULL THEN
        RAISE EXCEPTION 'Debe indicar al menos un hito para conformar la ruta.';
    END IF;

    INSERT INTO ruta (
        id_municipio_origen, id_usuario_creador, nombre_ruta, tipo_ruta,
        nivel_dificultad, duracion_estimada, mejor_horario_inicio,
        modalidad_preferida, es_accesible
    ) VALUES (
        p_id_municipio_origen, p_id_usuario_creador, trim(p_nombre_ruta), p_tipo_ruta,
        p_nivel_dificultad, p_duracion_estimada, p_mejor_horario,
        COALESCE(p_modalidad_preferida, 'A pie'), COALESCE(p_es_accesible, FALSE)
    ) RETURNING id_ruta INTO p_id_ruta;

    FOREACH v_cat IN ARRAY p_categorias LOOP
        INSERT INTO ruta_categoria (id_ruta, categoria)
        VALUES (p_id_ruta, v_cat)
        ON CONFLICT DO NOTHING;
    END LOOP;

    FOR v_idx IN 1..array_length(p_hitos_ids, 1) LOOP
        v_hito := p_hitos_ids[v_idx];
        INSERT INTO detalle_ruta_hito (id_ruta, id_hito, orden_recorrido)
        VALUES (p_id_ruta, v_hito, v_idx);
    END LOOP;

    IF p_guias_ids IS NOT NULL AND array_length(p_guias_ids, 1) IS NOT NULL THEN
        FOREACH v_guia IN ARRAY p_guias_ids LOOP
            INSERT INTO ruta_guia (id_ruta, id_guia)
            VALUES (p_id_ruta, v_guia)
            ON CONFLICT DO NOTHING;
        END LOOP;
    END IF;
END;
$$;

CREATE OR REPLACE PROCEDURE sp_actualizar_secuencia_ruta(
    p_id_ruta   ruta.id_ruta%TYPE,
    p_hitos_ids INT[]
)
LANGUAGE plpgsql AS $$
DECLARE
    v_idx INT;
BEGIN
    IF p_hitos_ids IS NULL OR array_length(p_hitos_ids, 1) IS NULL THEN
        RAISE EXCEPTION 'La secuencia de hitos no puede quedar vacía.';
    END IF;

    DELETE FROM detalle_ruta_hito WHERE id_ruta = p_id_ruta;

    FOR v_idx IN 1..array_length(p_hitos_ids, 1) LOOP
        INSERT INTO detalle_ruta_hito (id_ruta, id_hito, orden_recorrido)
        VALUES (p_id_ruta, p_hitos_ids[v_idx], v_idx);
    END LOOP;
END;
$$;

CREATE OR REPLACE PROCEDURE sp_crear_experiencia_promocional(
    p_titulo               experiencia_promocional.titulo%TYPE,
    p_f_activacion         experiencia_promocional.f_activacion%TYPE,
    p_f_vencimiento        experiencia_promocional.f_vencimiento%TYPE,
    p_descripcion          experiencia_promocional.descripcion%TYPE,
    p_precio_total         experiencia_promocional.precio_total%TYPE,
    p_cupo_min             experiencia_promocional.cupo_min%TYPE,
    p_cupo_max             experiencia_promocional.cupo_max%TYPE,
    p_porcentaje_descuento experiencia_promocional.porcentaje_descuento%TYPE,
    p_codigo_promocional   experiencia_promocional.codigo_promocional%TYPE,
    p_id_ruta              experiencia_promocional.id_ruta%TYPE,
    p_id_comercio          experiencia_promocional.id_comercio%TYPE,
    p_id_guia              experiencia_promocional.id_guia%TYPE,
    p_hitos_ids            INT[],
    INOUT p_id_experiencia INT DEFAULT NULL
)
LANGUAGE plpgsql AS $$
DECLARE
    v_hito hito_turistico.id_hito%TYPE;
BEGIN
    IF p_hitos_ids IS NULL OR array_length(p_hitos_ids, 1) IS NULL THEN
        RAISE EXCEPTION 'Debe asociar al menos un hito turístico a la experiencia promocional.';
    END IF;

    INSERT INTO experiencia_promocional (
        titulo, f_activacion, f_vencimiento, descripcion, precio_total,
        cupo_min, cupo_max, porcentaje_descuento, codigo_promocional,
        id_ruta, id_comercio, id_guia
    ) VALUES (
        trim(p_titulo), p_f_activacion, p_f_vencimiento, trim(p_descripcion), p_precio_total,
        p_cupo_min, p_cupo_max, COALESCE(p_porcentaje_descuento, 0),
        NULLIF(upper(trim(COALESCE(p_codigo_promocional, ''))), ''),
        p_id_ruta, p_id_comercio, p_id_guia
    ) RETURNING id_experiencia INTO p_id_experiencia;

    FOREACH v_hito IN ARRAY p_hitos_ids LOOP
        INSERT INTO experiencia_hito (id_experiencia, id_hito)
        VALUES (p_id_experiencia, v_hito)
        ON CONFLICT DO NOTHING;
    END LOOP;
END;
$$;

CREATE OR REPLACE PROCEDURE sp_canjear_promocion(
    p_id_experiencia  experiencia_promocional.id_experiencia%TYPE,
    p_cant_personas   INT DEFAULT 1,
    p_codigo_ingresado VARCHAR(40) DEFAULT NULL
)
LANGUAGE plpgsql AS $$
DECLARE
    v_exp experiencia_promocional%ROWTYPE;
BEGIN
    IF p_cant_personas IS NULL OR p_cant_personas < 1 THEN
        RAISE EXCEPTION 'La cantidad de participantes debe ser al menos 1.';
    END IF;

    SELECT * INTO v_exp
    FROM experiencia_promocional
    WHERE id_experiencia = p_id_experiencia
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'La experiencia promocional % no existe.', p_id_experiencia;
    END IF;

    IF v_exp.estado <> 'vigente' OR CURRENT_DATE > v_exp.f_vencimiento THEN
        RAISE EXCEPTION 'La experiencia promocional no se encuentra vigente para canje.';
    END IF;

    IF v_exp.codigo_promocional IS NOT NULL
       AND upper(trim(COALESCE(p_codigo_ingresado, ''))) <> upper(v_exp.codigo_promocional) THEN
        RAISE EXCEPTION 'El código promocional ingresado no es válido para esta experiencia.';
    END IF;

    IF (v_exp.cupos_ocupados + p_cant_personas) > v_exp.cupo_max THEN
        RAISE EXCEPTION 'Cupo insuficiente: quedan % cupos disponibles.', (v_exp.cupo_max - v_exp.cupos_ocupados);
    END IF;

    UPDATE experiencia_promocional
    SET cupos_ocupados = cupos_ocupados + p_cant_personas
    WHERE id_experiencia = p_id_experiencia;
END;
$$;

CREATE OR REPLACE PROCEDURE sp_vencer_promociones_con_cursor(
    INOUT p_total_vencidas INT DEFAULT 0
)
LANGUAGE plpgsql AS $$
DECLARE
    cur_vencidas CURSOR FOR
        SELECT id_experiencia
        FROM experiencia_promocional
        WHERE estado = 'vigente'
          AND f_vencimiento < CURRENT_DATE
        FOR UPDATE;
    v_id experiencia_promocional.id_experiencia%TYPE;
BEGIN
    p_total_vencidas := 0;
    OPEN cur_vencidas;
    LOOP
        FETCH cur_vencidas INTO v_id;
        EXIT WHEN NOT FOUND;

        UPDATE experiencia_promocional
        SET estado = 'vencida'
        WHERE CURRENT OF cur_vencidas;

        p_total_vencidas := p_total_vencidas + 1;
    END LOOP;
    CLOSE cur_vencidas;
END;
$$;

CREATE OR REPLACE PROCEDURE sp_reportar_incidencia(
    p_id_usuario_reporta  incidencia.id_usuario_reporta%TYPE,
    p_id_hito             incidencia.id_hito%TYPE,
    p_nombre_via_afectada incidencia.nombre_via_afectada%TYPE,
    p_tramo_via           incidencia.tramo_via%TYPE,
    p_f_resolucion        incidencia.f_resolucion%TYPE,
    p_narrativa           incidencia.narrativa%TYPE,
    p_nivel_severidad     incidencia.nivel_severidad%TYPE,
    INOUT p_nro_reporte   VARCHAR(40) DEFAULT NULL
)
LANGUAGE plpgsql AS $$
DECLARE
    v_tipo     usuario.tipo_usuario%TYPE;
    v_estado   incidencia.estado_operativo%TYPE := 'preliminar';
    v_inst_id  incidencia.id_institucion_valida%TYPE := NULL;
BEGIN
    SELECT tipo_usuario INTO v_tipo
    FROM usuario
    WHERE id_usuario = p_id_usuario_reporta;

    IF v_tipo IS NULL THEN
        RAISE EXCEPTION 'Usuario emisor no encontrado.';
    END IF;

    IF v_tipo = 'Institucion' THEN
        v_estado := 'activo';
        v_inst_id := p_id_usuario_reporta;
    END IF;

    INSERT INTO incidencia (
        id_usuario_reporta, id_institucion_valida, id_hito,
        nombre_via_afectada, tramo_via, f_resolucion,
        narrativa, estado_operativo, nivel_severidad
    ) VALUES (
        p_id_usuario_reporta, v_inst_id, p_id_hito,
        NULLIF(trim(COALESCE(p_nombre_via_afectada, '')), ''),
        NULLIF(trim(COALESCE(p_tramo_via, '')), ''),
        p_f_resolucion, trim(p_narrativa), v_estado, p_nivel_severidad
    ) RETURNING nro_reporte INTO p_nro_reporte;
END;
$$;

CREATE OR REPLACE PROCEDURE sp_validar_incidencia(
    p_nro_reporte         incidencia.nro_reporte%TYPE,
    p_id_institucion      institucion.id_usuario%TYPE,
    p_nuevo_estado        incidencia.estado_operativo%TYPE,
    p_nueva_severidad     incidencia.nivel_severidad%TYPE DEFAULT NULL,
    p_nueva_f_resolucion  incidencia.f_resolucion%TYPE DEFAULT NULL,
    p_prorroga            incidencia.prorroga_justificada%TYPE DEFAULT NULL
)
LANGUAGE plpgsql AS $$
DECLARE
    v_inc incidencia%ROWTYPE;
BEGIN
    IF NOT EXISTS (SELECT 1 FROM institucion WHERE id_usuario = p_id_institucion) THEN
        RAISE EXCEPTION 'Solo una autoridad institucional registrada puede validar, prorrogar o cerrar incidencias.';
    END IF;

    SELECT * INTO v_inc
    FROM incidencia
    WHERE nro_reporte = p_nro_reporte
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'La incidencia % no existe.', p_nro_reporte;
    END IF;

    UPDATE incidencia
    SET estado_operativo      = p_nuevo_estado,
        id_institucion_valida = p_id_institucion,
        nivel_severidad       = COALESCE(p_nueva_severidad, nivel_severidad),
        f_resolucion          = COALESCE(p_nueva_f_resolucion, f_resolucion),
        prorroga_justificada  = COALESCE(NULLIF(trim(COALESCE(p_prorroga, '')), ''), prorroga_justificada)
    WHERE nro_reporte = p_nro_reporte;
END;
$$;

CREATE OR REPLACE PROCEDURE sp_emitir_evaluacion(
    p_id_visitante           evaluacion.id_visitante%TYPE,
    p_id_hito                evaluacion.id_hito%TYPE,
    p_id_ruta                evaluacion.id_ruta%TYPE,
    p_calificacion_estrellas evaluacion.calificacion_estrellas%TYPE,
    p_indice_seguridad       evaluacion.indice_seguridad%TYPE,
    p_opinion                evaluacion.opinion%TYPE,
    INOUT p_cod_resena       VARCHAR(40) DEFAULT NULL
)
LANGUAGE plpgsql AS $$
BEGIN
    INSERT INTO evaluacion (
        id_visitante, id_hito, id_ruta,
        calificacion_estrellas, indice_seguridad, opinion, verificacion_recorrido
    ) VALUES (
        p_id_visitante, p_id_hito, p_id_ruta,
        p_calificacion_estrellas, p_indice_seguridad, trim(p_opinion), TRUE
    ) RETURNING cod_resena INTO p_cod_resena;
END;
$$;

-- ============================================================================
-- SECCION 4: VISTAS, VALOR AGREGADO Y REPORTES (REP-03 Y REP-04)
-- ============================================================================

CREATE OR REPLACE VIEW vw_rutas_detalle AS
SELECT
    r.id_ruta,
    r.nombre_ruta,
    r.tipo_ruta,
    r.nivel_dificultad,
    CASE r.nivel_dificultad
        WHEN 1 THEN 'Muy baja'
        WHEN 2 THEN 'Baja'
        WHEN 3 THEN 'Moderada'
        WHEN 4 THEN 'Alta'
        ELSE 'Extrema'
    END AS dificultad_etiqueta,
    r.duracion_estimada,
    r.mejor_horario_inicio,
    r.modalidad_preferida,
    r.es_accesible,
    r.id_usuario_creador,
    u.tipo_usuario AS tipo_creador,
    e.id_estado,
    e.nombre_estado,
    m.id_municipio AS id_municipio_origen,
    m.nombre_municipio AS nombre_municipio_origen,
    (
        SELECT string_agg(rc.categoria, ', ' ORDER BY rc.categoria)
        FROM ruta_categoria rc
        WHERE rc.id_ruta = r.id_ruta
    ) AS categorias,
    (
        SELECT COUNT(*)::INT
        FROM detalle_ruta_hito drh
        WHERE drh.id_ruta = r.id_ruta
    ) AS total_hitos,
    (
        SELECT string_agg(
            drh.orden_recorrido::TEXT || '. ' || ht.nombre_hito,
            ' -> ' ORDER BY drh.orden_recorrido
        )
        FROM detalle_ruta_hito drh
        JOIN hito_turistico ht ON ht.id_hito = drh.id_hito
        WHERE drh.id_ruta = r.id_ruta
    ) AS secuencia_hitos,
    (
        SELECT string_agg(g.acreditacion_oficial || ' (' || g.nro_rtn || ')', ', ' ORDER BY g.nro_rtn)
        FROM ruta_guia rg
        JOIN guia g ON g.id_usuario = rg.id_guia
        WHERE rg.id_ruta = r.id_ruta
    ) AS guias_adscritos,
    COALESCE((
        SELECT ROUND(AVG(ev.calificacion_estrellas)::NUMERIC, 2)
        FROM evaluacion ev
        WHERE ev.id_ruta = r.id_ruta
    ), 0.00) AS rating_promedio,
    COALESCE((
        SELECT ROUND(AVG(ev.indice_seguridad)::NUMERIC, 2)
        FROM evaluacion ev
        WHERE ev.id_ruta = r.id_ruta
    ), 0.00) AS seguridad_promedio,
    (
        SELECT COUNT(*)::INT
        FROM evaluacion ev
        WHERE ev.id_ruta = r.id_ruta
    ) AS total_evaluaciones,
    (
        SELECT COUNT(DISTINCT inc.nro_reporte)::INT
        FROM incidencia inc
        JOIN detalle_ruta_hito drh ON drh.id_hito = inc.id_hito
        WHERE drh.id_ruta = r.id_ruta
          AND inc.estado_operativo IN ('activo', 'preliminar')
    ) AS incidencias_activas
FROM ruta r
JOIN municipio m ON m.id_municipio = r.id_municipio_origen
JOIN estado e    ON e.id_estado = m.id_estado
JOIN usuario u   ON u.id_usuario = r.id_usuario_creador;

CREATE OR REPLACE VIEW vw_detalle_ruta_hitos AS
SELECT
    drh.id_ruta,
    r.nombre_ruta,
    drh.orden_recorrido,
    ht.id_hito,
    ht.nombre_hito,
    ht.estado_operativo,
    ht.horario_visita,
    ht.es_libre_acceso,
    ht.latitud,
    ht.longitud,
    ht.altitud,
    p.id_parroquia,
    p.nombre_parroquia,
    m.id_municipio,
    m.nombre_municipio,
    e.id_estado,
    e.nombre_estado
FROM detalle_ruta_hito drh
JOIN ruta r            ON r.id_ruta = drh.id_ruta
JOIN hito_turistico ht ON ht.id_hito = drh.id_hito
JOIN parroquia p       ON p.id_parroquia = ht.id_parroquia
JOIN municipio m       ON m.id_municipio = p.id_municipio
JOIN estado e          ON e.id_estado = m.id_estado;

CREATE OR REPLACE VIEW vw_experiencias_detalle AS
SELECT
    ep.id_experiencia,
    ep.titulo,
    ep.f_activacion,
    ep.f_vencimiento,
    ep.descripcion,
    ep.precio_total,
    ep.cupo_min,
    ep.cupo_max,
    ep.cupos_ocupados,
    (ep.cupo_max - ep.cupos_ocupados) AS cupos_disponibles,
    ROUND((ep.cupos_ocupados::NUMERIC / NULLIF(ep.cupo_max, 0)) * 100, 1) AS porcentaje_ocupacion,
    ep.porcentaje_descuento,
    ep.codigo_promocional,
    CASE
        WHEN ep.estado = 'cancelada' THEN 'cancelada'
        WHEN ep.estado = 'vencida' OR ep.f_vencimiento < CURRENT_DATE THEN 'vencida'
        ELSE 'vigente'
    END AS estado_vigencia,
    ep.estado,
    r.id_ruta,
    r.nombre_ruta,
    r.tipo_ruta,
    e.id_estado,
    e.nombre_estado,
    m.id_municipio,
    m.nombre_municipio,
    ep.id_comercio,
    c.razon_social AS comercio_razon_social,
    c.rif AS comercio_rif,
    ep.id_guia,
    g.acreditacion_oficial AS guia_nombre,
    g.nro_rtn AS guia_rtn,
    g.cod_licencia AS guia_licencia,
    COALESCE(c.razon_social, g.acreditacion_oficial) AS responsable_principal,
    (
        SELECT string_agg(ht.nombre_hito, ', ' ORDER BY ht.nombre_hito)
        FROM experiencia_hito eh
        JOIN hito_turistico ht ON ht.id_hito = eh.id_hito
        WHERE eh.id_experiencia = ep.id_experiencia
    ) AS hitos_incluidos,
    COALESCE((
        SELECT ROUND(AVG(ev.calificacion_estrellas)::NUMERIC, 2)
        FROM evaluacion ev
        WHERE ev.id_ruta = ep.id_ruta
           OR ev.id_hito IN (SELECT eh.id_hito FROM experiencia_hito eh WHERE eh.id_experiencia = ep.id_experiencia)
    ), 0.00) AS rating_promedio,
    COALESCE((
        SELECT ROUND(AVG(ev.indice_seguridad)::NUMERIC, 2)
        FROM evaluacion ev
        WHERE ev.id_ruta = ep.id_ruta
           OR ev.id_hito IN (SELECT eh.id_hito FROM experiencia_hito eh WHERE eh.id_experiencia = ep.id_experiencia)
    ), 0.00) AS seguridad_promedio,
    (
        SELECT COUNT(*)::INT
        FROM evaluacion ev
        WHERE ev.id_ruta = ep.id_ruta
           OR ev.id_hito IN (SELECT eh.id_hito FROM experiencia_hito eh WHERE eh.id_experiencia = ep.id_experiencia)
    ) AS total_resenas
FROM experiencia_promocional ep
JOIN ruta r          ON r.id_ruta = ep.id_ruta
JOIN municipio m     ON m.id_municipio = r.id_municipio_origen
JOIN estado e        ON e.id_estado = m.id_estado
LEFT JOIN comercio c ON c.id_usuario = ep.id_comercio
LEFT JOIN guia g     ON g.id_usuario = ep.id_guia;

CREATE OR REPLACE VIEW vw_incidencias_detalle AS
SELECT
    inc.nro_reporte,
    inc.f_deteccion,
    inc.f_resolucion,
    inc.prorroga_justificada,
    inc.narrativa,
    inc.estado_operativo,
    inc.nivel_severidad,
    inc.id_usuario_reporta,
    u.tipo_usuario AS tipo_emisor,
    COALESCE(
        v.nombres || ' ' || v.apellidos,
        g.acreditacion_oficial,
        c.razon_social,
        ie.denominacion_oficial
    ) AS nombre_emisor,
    inc.id_institucion_valida,
    iv.denominacion_oficial AS institucion_validadora,
    iv.rif AS institucion_rif,
    iv.funcionario_enlace AS institucion_enlace,
    inc.id_hito,
    ht.nombre_hito,
    inc.nombre_via_afectada,
    inc.tramo_via,
    CASE
        WHEN inc.id_hito IS NOT NULL THEN 'Hito: ' || ht.nombre_hito
        ELSE 'Vía: ' || inc.nombre_via_afectada || COALESCE(' (' || inc.tramo_via || ')', '')
    END AS elemento_afectado,
    e.id_estado,
    e.nombre_estado,
    m.id_municipio,
    m.nombre_municipio,
    p.nombre_parroquia,
    (
        SELECT string_agg(r.nombre_ruta, ', ' ORDER BY r.nombre_ruta)
        FROM detalle_ruta_hito drh
        JOIN ruta r ON r.id_ruta = drh.id_ruta
        WHERE drh.id_hito = inc.id_hito
    ) AS rutas_impactadas
FROM incidencia inc
JOIN usuario u            ON u.id_usuario = inc.id_usuario_reporta
LEFT JOIN visitante v     ON v.id_usuario = u.id_usuario
LEFT JOIN guia g          ON g.id_usuario = u.id_usuario
LEFT JOIN comercio c      ON c.id_usuario = u.id_usuario
LEFT JOIN institucion ie  ON ie.id_usuario = u.id_usuario
LEFT JOIN institucion iv  ON iv.id_usuario = inc.id_institucion_valida
LEFT JOIN hito_turistico ht ON ht.id_hito = inc.id_hito
LEFT JOIN parroquia p     ON p.id_parroquia = ht.id_parroquia
LEFT JOIN municipio m     ON m.id_municipio = p.id_municipio
LEFT JOIN estado e        ON e.id_estado = m.id_estado;

CREATE OR REPLACE VIEW vw_evaluaciones_detalle AS
SELECT
    ev.cod_resena,
    ev.id_visitante,
    v.nombres || ' ' || v.apellidos AS nombre_visitante,
    v.doc_tipo,
    v.doc_numero,
    ev.id_hito,
    ht.nombre_hito,
    ev.id_ruta,
    r.nombre_ruta,
    CASE
        WHEN ev.id_ruta IS NOT NULL THEN 'Ruta'
        ELSE 'Hito'
    END AS tipo_evaluado,
    COALESCE(r.nombre_ruta, ht.nombre_hito) AS elemento_evaluado,
    ev.calificacion_estrellas,
    ev.indice_seguridad,
    ev.fecha_emision,
    ev.opinion,
    ev.verificacion_recorrido
FROM evaluacion ev
JOIN visitante v            ON v.id_usuario = ev.id_visitante
LEFT JOIN hito_turistico ht ON ht.id_hito = ev.id_hito
LEFT JOIN ruta r            ON r.id_ruta = ev.id_ruta;

CREATE OR REPLACE VIEW vw_reporte_consolidado_promociones AS
SELECT
    id_experiencia,
    titulo,
    codigo_promocional,
    id_ruta,
    nombre_ruta,
    id_estado,
    nombre_estado,
    id_municipio,
    nombre_municipio,
    responsable_principal,
    comercio_razon_social,
    comercio_rif,
    guia_nombre,
    guia_rtn,
    f_activacion,
    f_vencimiento,
    estado_vigencia,
    precio_total,
    porcentaje_descuento,
    cupo_min,
    cupo_max,
    cupos_ocupados,
    cupos_disponibles,
    porcentaje_ocupacion,
    rating_promedio,
    seguridad_promedio,
    total_resenas,
    hitos_incluidos
FROM vw_experiencias_detalle;

CREATE OR REPLACE VIEW vw_reporte_rutas_incidencias AS
SELECT
    r.id_ruta,
    r.nombre_ruta,
    r.tipo_ruta,
    r.nivel_dificultad,
    CASE r.nivel_dificultad
        WHEN 1 THEN 'Muy baja'
        WHEN 2 THEN 'Baja'
        WHEN 3 THEN 'Moderada'
        WHEN 4 THEN 'Alta'
        ELSE 'Extrema'
    END AS dificultad_etiqueta,
    r.duracion_estimada,
    r.mejor_horario_inicio,
    e.id_estado,
    e.nombre_estado,
    m.id_municipio,
    m.nombre_municipio,
    (
        SELECT COUNT(*)::INT
        FROM detalle_ruta_hito drh
        WHERE drh.id_ruta = r.id_ruta
    ) AS total_hitos,
    COALESCE((
        SELECT string_agg(g.acreditacion_oficial, ', ' ORDER BY g.nro_rtn)
        FROM ruta_guia rg
        JOIN guia g ON g.id_usuario = rg.id_guia
        WHERE rg.id_ruta = r.id_ruta
    ), 'Sin guía') AS guia_adscrito,
    COALESCE((
        SELECT ROUND(AVG(ev.calificacion_estrellas)::NUMERIC, 2)
        FROM evaluacion ev
        WHERE ev.id_ruta = r.id_ruta
    ), 0.00) AS rating_promedio,
    COALESCE((
        SELECT ROUND(AVG(ev.indice_seguridad)::NUMERIC, 2)
        FROM evaluacion ev
        WHERE ev.id_ruta = r.id_ruta
    ), 0.00) AS seguridad_promedio,
    inc.nro_reporte,
    CASE
        WHEN inc.nro_reporte IS NULL THEN 'Sin incidencias'
        WHEN inc.id_hito IS NOT NULL THEN 'Hito: ' || ht.nombre_hito
        ELSE 'Vía: ' || inc.nombre_via_afectada || COALESCE(' (' || inc.tramo_via || ')', '')
    END AS elemento_afectado,
    COALESCE(inc.nivel_severidad, 'ninguna') AS nivel_severidad,
    COALESCE(inc.estado_operativo, 'libre') AS estado_oficial,
    iv.denominacion_oficial AS institucion_validadora,
    inc.f_deteccion,
    inc.f_resolucion
FROM ruta r
JOIN municipio m ON m.id_municipio = r.id_municipio_origen
JOIN estado e    ON e.id_estado = m.id_estado
LEFT JOIN (
    SELECT DISTINCT drh.id_ruta, i.nro_reporte
    FROM detalle_ruta_hito drh
    JOIN incidencia i ON i.id_hito = drh.id_hito
) ri ON ri.id_ruta = r.id_ruta
LEFT JOIN incidencia inc      ON inc.nro_reporte = ri.nro_reporte
LEFT JOIN hito_turistico ht   ON ht.id_hito = inc.id_hito
LEFT JOIN institucion iv      ON iv.id_usuario = inc.id_institucion_valida;

CREATE OR REPLACE VIEW vw_auditoria_rutas_promociones AS
SELECT
    id_auditoria,
    tabla_afectada,
    operacion,
    clave_registro,
    usuario_bd,
    fecha_hora
FROM auditoria_rutas_promociones
ORDER BY fecha_hora DESC;

CREATE OR REPLACE FUNCTION fn_recomendar_rutas(
    p_tiempo_max_min INT DEFAULT NULL,
    p_solo_accesible BOOLEAN DEFAULT FALSE,
    p_categoria      VARCHAR(40) DEFAULT NULL,
    p_id_estado      INT DEFAULT NULL,
    p_id_municipio   INT DEFAULT NULL
)
RETURNS TABLE (
    id_ruta                 INT,
    nombre_ruta             VARCHAR(120),
    tipo_ruta               VARCHAR(20),
    nivel_dificultad        INT,
    dificultad_etiqueta     TEXT,
    duracion_estimada       INT,
    mejor_horario_inicio    TIME,
    modalidad_preferida     VARCHAR(30),
    es_accesible            BOOLEAN,
    nombre_estado           VARCHAR(80),
    nombre_municipio_origen VARCHAR(80),
    categorias              TEXT,
    total_hitos             INT,
    rating_promedio         NUMERIC,
    seguridad_promedio      NUMERIC,
    incidencias_activas     INT
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        v.id_ruta,
        v.nombre_ruta,
        v.tipo_ruta,
        v.nivel_dificultad,
        v.dificultad_etiqueta,
        v.duracion_estimada,
        v.mejor_horario_inicio,
        v.modalidad_preferida,
        v.es_accesible,
        v.nombre_estado,
        v.nombre_municipio_origen,
        v.categorias,
        v.total_hitos,
        v.rating_promedio,
        v.seguridad_promedio,
        v.incidencias_activas
    FROM vw_rutas_detalle v
    WHERE (p_tiempo_max_min IS NULL OR v.duracion_estimada <= p_tiempo_max_min)
      AND (NOT COALESCE(p_solo_accesible, FALSE) OR v.es_accesible = TRUE)
      AND (p_id_estado IS NULL OR v.id_estado = p_id_estado)
      AND (p_id_municipio IS NULL OR v.id_municipio_origen = p_id_municipio)
      AND (
          p_categoria IS NULL
          OR EXISTS (
              SELECT 1 FROM ruta_categoria rc
              WHERE rc.id_ruta = v.id_ruta AND rc.categoria = p_categoria
          )
      )
      AND NOT EXISTS (
          SELECT 1
          FROM detalle_ruta_hito drh
          JOIN incidencia inc ON inc.id_hito = drh.id_hito
          WHERE drh.id_ruta = v.id_ruta
            AND inc.estado_operativo = 'activo'
            AND inc.nivel_severidad = 'crítico'
      )
    ORDER BY v.rating_promedio DESC, v.seguridad_promedio DESC, v.duracion_estimada ASC;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION fn_pasaporte_patrimonial(p_id_visitante INT)
RETURNS TABLE (
    id_visitante             INT,
    nombre_visitante         TEXT,
    recorridos_verificados   INT,
    resenas_verificadas      INT,
    puntos_patrimoniales     INT,
    nivel_explorador         TEXT,
    descuento_desbloqueado   NUMERIC,
    codigos_disponibles      TEXT
) AS $$
DECLARE
    v_visitas  INT := 0;
    v_resenas  INT := 0;
    v_puntos   INT := 0;
    v_nivel    TEXT;
    v_desc     NUMERIC;
BEGIN
    SELECT COUNT(*)::INT INTO v_visitas
    FROM credencial_digital cd
    WHERE cd.id_visitante = p_id_visitante
      AND cd.estado = 'canjeado';

    SELECT COUNT(*)::INT INTO v_resenas
    FROM evaluacion ev
    WHERE ev.id_visitante = p_id_visitante
      AND ev.verificacion_recorrido = TRUE;

    v_puntos := (v_visitas * 100) + (v_resenas * 50);

    IF v_puntos >= 300 THEN
        v_nivel := 'Embajador Patrimonial';
        v_desc  := 25.00;
    ELSIF v_puntos >= 150 THEN
        v_nivel := 'Explorador Cultural';
        v_desc  := 15.00;
    ELSIF v_puntos >= 50 THEN
        v_nivel := 'Viajero Verificado';
        v_desc  := 10.00;
    ELSE
        v_nivel := 'Turista Inicial';
        v_desc  := 5.00;
    END IF;

    RETURN QUERY
    SELECT
        v.id_usuario,
        (v.nombres || ' ' || v.apellidos)::TEXT,
        v_visitas,
        v_resenas,
        v_puntos,
        v_nivel,
        v_desc,
        COALESCE((
            SELECT string_agg(ep.codigo_promocional, ', ' ORDER BY ep.porcentaje_descuento DESC)
            FROM experiencia_promocional ep
            WHERE ep.estado = 'vigente'
              AND ep.f_vencimiento >= CURRENT_DATE
              AND ep.codigo_promocional IS NOT NULL
              AND ep.porcentaje_descuento <= v_desc
        ), 'Sin códigos activos para tu nivel')
    FROM visitante v
    WHERE v.id_usuario = p_id_visitante;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION fn_despacho_sos_ruta(
    p_id_visitante INT,
    p_id_ruta      INT
)
RETURNS TABLE (
    id_visitante                INT,
    nombre_visitante            TEXT,
    grupo_sanguineo             VARCHAR(10),
    telf_emergencia             VARCHAR(25),
    especificaciones_accesibilidad TEXT,
    nombre_ruta                 VARCHAR(120),
    ultimo_hito                 VARCHAR(120),
    latitud                     NUMERIC(10, 7),
    longitud                    NUMERIC(10, 7),
    altitud                     NUMERIC(8, 2),
    guia_contacto               TEXT,
    institucion_responsable     VARCHAR(150),
    funcionario_enlace          VARCHAR(120)
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        v.id_usuario,
        (v.nombres || ' ' || v.apellidos)::TEXT,
        v.grupo_sanguineo,
        v.telf_emergencia,
        v.especificaciones_accesibilidad,
        r.nombre_ruta,
        ht.nombre_hito,
        ht.latitud,
        ht.longitud,
        ht.altitud,
        COALESCE((
            SELECT g.acreditacion_oficial || ' (' || g.nro_rtn || ')'
            FROM ruta_guia rg
            JOIN guia g ON g.id_usuario = rg.id_guia
            WHERE rg.id_ruta = r.id_ruta
            LIMIT 1
        ), 'Sin guía adscrito'),
        inst.denominacion_oficial,
        inst.funcionario_enlace
    FROM visitante v
    JOIN ruta r ON r.id_ruta = p_id_ruta
    LEFT JOIN LATERAL (
        SELECT h.nombre_hito, h.latitud, h.longitud, h.altitud
        FROM detalle_ruta_hito drh
        JOIN hito_turistico h ON h.id_hito = drh.id_hito
        WHERE drh.id_ruta = r.id_ruta
        ORDER BY drh.orden_recorrido DESC
        LIMIT 1
    ) ht ON TRUE
    LEFT JOIN LATERAL (
        SELECT i.denominacion_oficial, i.funcionario_enlace
        FROM institucion i
        ORDER BY CASE i.nivel_territorial WHEN 'municipal' THEN 1 WHEN 'estatal' THEN 2 ELSE 3 END
        LIMIT 1
    ) inst ON TRUE
    WHERE v.id_usuario = p_id_visitante;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION fn_reporte_promociones(
    p_id_estado    INT DEFAULT NULL,
    p_id_municipio INT DEFAULT NULL,
    p_vigencia     VARCHAR(20) DEFAULT NULL
)
RETURNS TABLE (
    id_experiencia        INT,
    titulo                VARCHAR(140),
    codigo_promocional    VARCHAR(40),
    id_ruta               INT,
    nombre_ruta           VARCHAR(120),
    id_estado             INT,
    nombre_estado         VARCHAR(80),
    id_municipio          INT,
    nombre_municipio      VARCHAR(80),
    responsable_principal VARCHAR(150),
    f_activacion          DATE,
    f_vencimiento         DATE,
    estado_vigencia       TEXT,
    precio_total          NUMERIC(10, 2),
    porcentaje_descuento  NUMERIC(5, 2),
    cupo_max              INT,
    cupos_ocupados        INT,
    cupos_disponibles     INT,
    porcentaje_ocupacion  NUMERIC,
    rating_promedio       NUMERIC,
    seguridad_promedio    NUMERIC,
    total_resenas         INT,
    hitos_incluidos       TEXT
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        v.id_experiencia,
        v.titulo,
        v.codigo_promocional,
        v.id_ruta,
        v.nombre_ruta,
        v.id_estado,
        v.nombre_estado,
        v.id_municipio,
        v.nombre_municipio,
        v.responsable_principal::VARCHAR(150),
        v.f_activacion,
        v.f_vencimiento,
        v.estado_vigencia,
        v.precio_total,
        v.porcentaje_descuento,
        v.cupo_max,
        v.cupos_ocupados,
        v.cupos_disponibles,
        v.porcentaje_ocupacion,
        v.rating_promedio,
        v.seguridad_promedio,
        v.total_resenas,
        v.hitos_incluidos
    FROM vw_reporte_consolidado_promociones v
    WHERE (p_id_estado IS NULL OR v.id_estado = p_id_estado)
      AND (p_id_municipio IS NULL OR v.id_municipio = p_id_municipio)
      AND (
          p_vigencia IS NULL
          OR lower(p_vigencia) IN ('todas', 'todos')
          OR (lower(p_vigencia) IN ('vigente', 'vigentes') AND v.estado_vigencia = 'vigente')
          OR (lower(p_vigencia) IN ('vencida', 'vencidas') AND v.estado_vigencia = 'vencida')
          OR (lower(p_vigencia) IN ('cancelada', 'canceladas') AND v.estado_vigencia = 'cancelada')
      )
    ORDER BY v.nombre_estado, v.nombre_municipio, v.f_activacion DESC;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION fn_cursor_reporte_promociones(
    p_id_estado    INT DEFAULT NULL,
    p_id_municipio INT DEFAULT NULL,
    p_vigencia     VARCHAR(20) DEFAULT NULL,
    p_cursor       REFCURSOR DEFAULT 'cur_rep_promociones'
)
RETURNS REFCURSOR AS $$
BEGIN
    OPEN p_cursor FOR
        SELECT *
        FROM fn_reporte_promociones(p_id_estado, p_id_municipio, p_vigencia);
    RETURN p_cursor;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION fn_reporte_rutas_incidencias(
    p_id_estado    INT DEFAULT NULL,
    p_id_municipio INT DEFAULT NULL,
    p_severidad    VARCHAR(20) DEFAULT NULL,
    p_tipo_ruta    VARCHAR(20) DEFAULT NULL
)
RETURNS TABLE (
    id_ruta                INT,
    nombre_ruta            VARCHAR(120),
    tipo_ruta              VARCHAR(20),
    nivel_dificultad       INT,
    dificultad_etiqueta    TEXT,
    duracion_estimada      INT,
    mejor_horario_inicio   TIME,
    id_estado              INT,
    nombre_estado          VARCHAR(80),
    id_municipio           INT,
    nombre_municipio       VARCHAR(80),
    total_hitos            INT,
    guia_adscrito          TEXT,
    rating_promedio        NUMERIC,
    seguridad_promedio     NUMERIC,
    nro_reporte            VARCHAR(40),
    elemento_afectado      TEXT,
    nivel_severidad        VARCHAR(20),
    estado_oficial         VARCHAR(20),
    institucion_validadora VARCHAR(150),
    f_deteccion            TIMESTAMP,
    f_resolucion           TIMESTAMP
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        v.id_ruta,
        v.nombre_ruta,
        v.tipo_ruta,
        v.nivel_dificultad,
        v.dificultad_etiqueta,
        v.duracion_estimada,
        v.mejor_horario_inicio,
        v.id_estado,
        v.nombre_estado,
        v.id_municipio,
        v.nombre_municipio,
        v.total_hitos,
        v.guia_adscrito,
        v.rating_promedio,
        v.seguridad_promedio,
        v.nro_reporte,
        v.elemento_afectado,
        v.nivel_severidad,
        v.estado_oficial,
        v.institucion_validadora,
        v.f_deteccion,
        v.f_resolucion
    FROM vw_reporte_rutas_incidencias v
    WHERE (p_id_estado IS NULL OR v.id_estado = p_id_estado)
      AND (p_id_municipio IS NULL OR v.id_municipio = p_id_municipio)
      AND (p_tipo_ruta IS NULL OR lower(p_tipo_ruta) IN ('todas', 'todos') OR v.tipo_ruta = p_tipo_ruta)
      AND (
          p_severidad IS NULL
          OR lower(p_severidad) IN ('todos', 'todas')
          OR lower(v.nivel_severidad) = lower(p_severidad)
      )
    ORDER BY v.nombre_estado, v.nombre_municipio, v.nombre_ruta;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION fn_cursor_reporte_rutas_incidencias(
    p_id_estado    INT DEFAULT NULL,
    p_id_municipio INT DEFAULT NULL,
    p_severidad    VARCHAR(20) DEFAULT NULL,
    p_tipo_ruta    VARCHAR(20) DEFAULT NULL,
    p_cursor       REFCURSOR DEFAULT 'cur_rep_rutas_incidencias'
)
RETURNS REFCURSOR AS $$
BEGIN
    OPEN p_cursor FOR
        SELECT *
        FROM fn_reporte_rutas_incidencias(p_id_estado, p_id_municipio, p_severidad, p_tipo_ruta);
    RETURN p_cursor;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- SECCION 5: SEGURIDAD LOGICA (PRIVILEGIOS MINIMOS POR ROL)
-- ============================================================================

REVOKE ALL ON
    ruta, ruta_categoria, detalle_ruta_hito, ruta_guia,
    experiencia_promocional, experiencia_hito, evaluacion,
    incidencia, auditoria_rutas_promociones
FROM PUBLIC;

GRANT SELECT ON
    ruta, ruta_categoria, detalle_ruta_hito, ruta_guia,
    experiencia_promocional, experiencia_hito, evaluacion, incidencia,
    vw_rutas_detalle, vw_detalle_ruta_hitos, vw_experiencias_detalle,
    vw_incidencias_detalle, vw_evaluaciones_detalle,
    vw_reporte_consolidado_promociones, vw_reporte_rutas_incidencias
TO rol_visitante;

GRANT INSERT, UPDATE, DELETE ON ruta, ruta_categoria, detalle_ruta_hito, ruta_guia TO rol_visitante;
GRANT INSERT ON evaluacion, incidencia TO rol_visitante;
GRANT UPDATE (cupos_ocupados) ON experiencia_promocional TO rol_visitante;
GRANT USAGE, SELECT ON SEQUENCE seq_ruta_id, seq_evaluacion_cod, seq_incidencia_cod TO rol_visitante;
GRANT EXECUTE ON PROCEDURE sp_crear_ruta_completa(INT, INT, VARCHAR, VARCHAR, INT, INT, TIME, VARCHAR, BOOLEAN, VARCHAR[], INT[], INT[], INT) TO rol_visitante;
GRANT EXECUTE ON PROCEDURE sp_actualizar_secuencia_ruta(INT, INT[]) TO rol_visitante;
GRANT EXECUTE ON PROCEDURE sp_canjear_promocion(INT, INT, VARCHAR) TO rol_visitante;
GRANT EXECUTE ON PROCEDURE sp_reportar_incidencia(INT, INT, VARCHAR, VARCHAR, TIMESTAMP, TEXT, VARCHAR, VARCHAR) TO rol_visitante;
GRANT EXECUTE ON PROCEDURE sp_emitir_evaluacion(INT, INT, INT, INT, INT, TEXT, VARCHAR) TO rol_visitante;
GRANT EXECUTE ON FUNCTION fn_recomendar_rutas(INT, BOOLEAN, VARCHAR, INT, INT) TO rol_visitante;
GRANT EXECUTE ON FUNCTION fn_pasaporte_patrimonial(INT) TO rol_visitante;
GRANT EXECUTE ON FUNCTION fn_despacho_sos_ruta(INT, INT) TO rol_visitante;

GRANT SELECT ON
    ruta, ruta_categoria, detalle_ruta_hito, ruta_guia,
    experiencia_promocional, experiencia_hito, evaluacion, incidencia,
    vw_rutas_detalle, vw_detalle_ruta_hitos, vw_experiencias_detalle,
    vw_incidencias_detalle, vw_evaluaciones_detalle,
    vw_reporte_consolidado_promociones, vw_reporte_rutas_incidencias
TO rol_guia;

GRANT INSERT, UPDATE, DELETE ON ruta, ruta_categoria, detalle_ruta_hito, ruta_guia, experiencia_promocional, experiencia_hito TO rol_guia;
GRANT INSERT ON incidencia TO rol_guia;
GRANT USAGE, SELECT ON SEQUENCE seq_ruta_id, seq_experiencia_id, seq_incidencia_cod TO rol_guia;
GRANT EXECUTE ON PROCEDURE sp_crear_ruta_completa(INT, INT, VARCHAR, VARCHAR, INT, INT, TIME, VARCHAR, BOOLEAN, VARCHAR[], INT[], INT[], INT) TO rol_guia;
GRANT EXECUTE ON PROCEDURE sp_actualizar_secuencia_ruta(INT, INT[]) TO rol_guia;
GRANT EXECUTE ON PROCEDURE sp_crear_experiencia_promocional(VARCHAR, DATE, DATE, TEXT, NUMERIC, INT, INT, NUMERIC, VARCHAR, INT, INT, INT, INT[], INT) TO rol_guia;
GRANT EXECUTE ON PROCEDURE sp_reportar_incidencia(INT, INT, VARCHAR, VARCHAR, TIMESTAMP, TEXT, VARCHAR, VARCHAR) TO rol_guia;
GRANT EXECUTE ON FUNCTION fn_reporte_promociones(INT, INT, VARCHAR) TO rol_guia;
GRANT EXECUTE ON FUNCTION fn_cursor_reporte_promociones(INT, INT, VARCHAR, REFCURSOR) TO rol_guia;
GRANT EXECUTE ON FUNCTION fn_reporte_rutas_incidencias(INT, INT, VARCHAR, VARCHAR) TO rol_guia;
GRANT EXECUTE ON FUNCTION fn_cursor_reporte_rutas_incidencias(INT, INT, VARCHAR, VARCHAR, REFCURSOR) TO rol_guia;

GRANT SELECT ON
    ruta, ruta_categoria, detalle_ruta_hito, ruta_guia,
    experiencia_promocional, experiencia_hito, evaluacion, incidencia,
    vw_rutas_detalle, vw_detalle_ruta_hitos, vw_experiencias_detalle,
    vw_incidencias_detalle, vw_evaluaciones_detalle,
    vw_reporte_consolidado_promociones
TO rol_comercio;

GRANT INSERT, UPDATE, DELETE ON experiencia_promocional, experiencia_hito TO rol_comercio;
GRANT INSERT ON incidencia TO rol_comercio;
GRANT USAGE, SELECT ON SEQUENCE seq_experiencia_id, seq_incidencia_cod TO rol_comercio;
GRANT EXECUTE ON PROCEDURE sp_crear_experiencia_promocional(VARCHAR, DATE, DATE, TEXT, NUMERIC, INT, INT, NUMERIC, VARCHAR, INT, INT, INT, INT[], INT) TO rol_comercio;
GRANT EXECUTE ON PROCEDURE sp_reportar_incidencia(INT, INT, VARCHAR, VARCHAR, TIMESTAMP, TEXT, VARCHAR, VARCHAR) TO rol_comercio;
GRANT EXECUTE ON FUNCTION fn_reporte_promociones(INT, INT, VARCHAR) TO rol_comercio;
GRANT EXECUTE ON FUNCTION fn_cursor_reporte_promociones(INT, INT, VARCHAR, REFCURSOR) TO rol_comercio;

GRANT SELECT ON
    ruta, ruta_categoria, detalle_ruta_hito, ruta_guia,
    experiencia_promocional, experiencia_hito, evaluacion, incidencia,
    auditoria_rutas_promociones,
    vw_rutas_detalle, vw_detalle_ruta_hitos, vw_experiencias_detalle,
    vw_incidencias_detalle, vw_evaluaciones_detalle,
    vw_reporte_consolidado_promociones, vw_reporte_rutas_incidencias,
    vw_auditoria_rutas_promociones
TO rol_institucion;

GRANT INSERT, UPDATE, DELETE ON ruta, ruta_categoria, detalle_ruta_hito, ruta_guia TO rol_institucion;
GRANT INSERT, UPDATE ON incidencia TO rol_institucion;
GRANT UPDATE (estado) ON experiencia_promocional TO rol_institucion;
GRANT USAGE, SELECT ON SEQUENCE seq_ruta_id, seq_incidencia_cod TO rol_institucion;
GRANT EXECUTE ON PROCEDURE sp_crear_ruta_completa(INT, INT, VARCHAR, VARCHAR, INT, INT, TIME, VARCHAR, BOOLEAN, VARCHAR[], INT[], INT[], INT) TO rol_institucion;
GRANT EXECUTE ON PROCEDURE sp_reportar_incidencia(INT, INT, VARCHAR, VARCHAR, TIMESTAMP, TEXT, VARCHAR, VARCHAR) TO rol_institucion;
GRANT EXECUTE ON PROCEDURE sp_validar_incidencia(VARCHAR, INT, VARCHAR, VARCHAR, TIMESTAMP, TEXT) TO rol_institucion;
GRANT EXECUTE ON PROCEDURE sp_vencer_promociones_con_cursor(INT) TO rol_institucion;
GRANT EXECUTE ON FUNCTION fn_reporte_promociones(INT, INT, VARCHAR) TO rol_institucion;
GRANT EXECUTE ON FUNCTION fn_cursor_reporte_promociones(INT, INT, VARCHAR, REFCURSOR) TO rol_institucion;
GRANT EXECUTE ON FUNCTION fn_reporte_rutas_incidencias(INT, INT, VARCHAR, VARCHAR) TO rol_institucion;
GRANT EXECUTE ON FUNCTION fn_cursor_reporte_rutas_incidencias(INT, INT, VARCHAR, VARCHAR, REFCURSOR) TO rol_institucion;

GRANT SELECT, INSERT, UPDATE, DELETE ON
    ruta, ruta_categoria, detalle_ruta_hito, ruta_guia,
    experiencia_promocional, experiencia_hito, evaluacion, incidencia
TO rol_admin_territorio;

GRANT SELECT ON
    auditoria_rutas_promociones,
    vw_rutas_detalle, vw_detalle_ruta_hitos, vw_experiencias_detalle,
    vw_incidencias_detalle, vw_evaluaciones_detalle,
    vw_reporte_consolidado_promociones, vw_reporte_rutas_incidencias,
    vw_auditoria_rutas_promociones
TO rol_admin_territorio;

GRANT USAGE, SELECT, UPDATE ON SEQUENCE
    seq_ruta_id, seq_experiencia_id, seq_evaluacion_cod, seq_incidencia_cod
TO rol_admin_territorio;

GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO rol_admin_territorio;
GRANT EXECUTE ON ALL PROCEDURES IN SCHEMA public TO rol_admin_territorio;
