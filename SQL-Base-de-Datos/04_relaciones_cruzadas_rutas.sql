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

GRANT SELECT ON ruta_via, ruta_parada TO rol_visitante, rol_guia, rol_comercio, rol_institucion, rol_admin_territorio;
GRANT INSERT, UPDATE, DELETE ON ruta_via, ruta_parada TO rol_visitante, rol_guia, rol_institucion, rol_admin_territorio;
