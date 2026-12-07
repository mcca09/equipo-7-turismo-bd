-- ============================================================================
-- INTEGRACION CRUZADA: RUTAS / INCIDENCIAS CON VIAS, PARADAS E ITINERARIOS
-- AUTOR: Kevin Eduardo Monasterio Tovar (Grupo 7 - RutasVenezuela)
-- EJECUTAR SOLO DESPUES DE: 01, 02 y 03
-- ============================================================================

CREATE TABLE IF NOT EXISTS ruta_via (
    id_ruta    INT          NOT NULL,
    nombre_via VARCHAR(120) NOT NULL,
    CONSTRAINT PK_ruta_via PRIMARY KEY (id_ruta, nombre_via),
    CONSTRAINT FK_ruta_via_ruta FOREIGN KEY (id_ruta) REFERENCES ruta(id_ruta),
    CONSTRAINT FK_ruta_via_via FOREIGN KEY (nombre_via) REFERENCES via(nombre_via)
);

CREATE TABLE IF NOT EXISTS ruta_parada (
    id_ruta      INT         NOT NULL,
    cod_terminal VARCHAR(40) NOT NULL,
    CONSTRAINT PK_ruta_parada PRIMARY KEY (id_ruta, cod_terminal),
    CONSTRAINT FK_ruta_parada_ruta FOREIGN KEY (id_ruta) REFERENCES ruta(id_ruta),
    CONSTRAINT FK_ruta_parada_parada FOREIGN KEY (cod_terminal) REFERENCES parada_transporte(cod_terminal)
);

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'fk_incidencia_via'
    ) THEN
        ALTER TABLE incidencia
            ADD CONSTRAINT FK_incidencia_via
            FOREIGN KEY (nombre_via_afectada) REFERENCES via(nombre_via);
    END IF;

    IF to_regclass('public.itinerario') IS NOT NULL
       AND NOT EXISTS (
           SELECT 1 FROM information_schema.columns
           WHERE table_schema = 'public' AND table_name = 'itinerario' AND column_name = 'id_ruta'
       ) THEN
        ALTER TABLE itinerario ADD COLUMN id_ruta INT;
        ALTER TABLE itinerario
            ADD CONSTRAINT FK_itinerario_ruta
            FOREIGN KEY (id_ruta) REFERENCES ruta(id_ruta);
    END IF;
END $$;

CREATE OR REPLACE FUNCTION fn_bloquear_paradas_por_incidencia_via()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    IF NEW.nombre_via_afectada IS NOT NULL
       AND NEW.estado_operativo = 'activo'
       AND (
           NEW.nivel_severidad = 'crítico'
           OR lower(NEW.narrativa) LIKE '%cierre%'
           OR lower(NEW.narrativa) LIKE '%mantenimiento%'
       ) THEN
        UPDATE parada_transporte
        SET estado_operativo = 'Fuera de servicio'
        WHERE nombre_via = NEW.nombre_via_afectada
          AND estado_operativo = 'Activa';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_incidencia_bloquear_parada ON incidencia;
CREATE TRIGGER trg_incidencia_bloquear_parada
AFTER INSERT OR UPDATE ON incidencia
FOR EACH ROW
EXECUTE FUNCTION fn_bloquear_paradas_por_incidencia_via();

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
    SELECT drh.id_ruta, i.nro_reporte
    FROM detalle_ruta_hito drh
    JOIN incidencia i ON i.id_hito = drh.id_hito
    UNION
    SELECT rv.id_ruta, i.nro_reporte
    FROM ruta_via rv
    JOIN incidencia i ON i.nombre_via_afectada = rv.nombre_via
) ri ON ri.id_ruta = r.id_ruta
LEFT JOIN incidencia inc      ON inc.nro_reporte = ri.nro_reporte
LEFT JOIN hito_turistico ht   ON ht.id_hito = inc.id_hito
LEFT JOIN institucion iv      ON iv.id_usuario = inc.id_institucion_valida;

GRANT SELECT ON ruta_via, ruta_parada, vw_reporte_rutas_incidencias TO rol_visitante, rol_guia, rol_comercio, rol_institucion, rol_admin_territorio;
GRANT INSERT, UPDATE, DELETE ON ruta_via, ruta_parada TO rol_visitante, rol_guia, rol_institucion, rol_admin_territorio;
