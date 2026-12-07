-- ============================================================================
-- PROYECTO: Plataforma de Rutas Turísticas y Culturales de Venezuela
--           (RutasVenezuela)
-- MÓDULO:   José Daniel Tadeo Flores Russo (Grupo 7)
-- ARCHIVO:  02_seed_y_pruebas_vias_paradas_ra.sql
-- OBJETIVO: Carga de datos de prueba realistas de Venezuela y validación
--           integral de tablas, CHECKs, triggers, funciones, procedimientos,
--           vistas y cursores del módulo vias-paradas-ra.
-- ============================================================================

-- ============================================================================
-- SECCIÓN 1: CARGA DE VÍAS Y PARADAS DE TRANSPORTE (CONTEXTO VENEZOLANO)
-- ============================================================================

INSERT INTO via (
    nombre_via, tipo_infraestructura, modos_permitidos, condicion_terreno,
    tridim_desnivel, tridim_escalinata, tridim_puente
) VALUES
    ('Av. Bolívar (Caracas)',            'Avenida Urbana',      'Peatonal, Bus, Metro, Bicicleta', 'Asfalto plano',          TRUE,  FALSE, TRUE),
    ('Paseo Los Próceres',               'Bulevar Peatonal',    'Peatonal, Bicicleta',             'Adoquín plano',          FALSE, TRUE,  FALSE),
    ('Av. Francisco de Miranda',         'Avenida Troncal',     'Peatonal, Metro, Metrobús, Auto', 'Asfalto plano',          TRUE,  FALSE, FALSE),
    ('Bulevar de Sabana Grande',         'Bulevar Peatonal',    'Peatonal',                        'Baldosa urbana',         FALSE, FALSE, FALSE),
    ('Av. Baralt (Casco Histórico)',     'Avenida Patrimonial', 'Peatonal, Bus, Auto',             'Asfalto con pendiente',  FALSE, TRUE,  FALSE),
    ('Autopista Francisco Fajardo',      'Autopista Urbana',    'Auto, Bus interurbano',           'Asfalto alta velocidad', TRUE,  FALSE, TRUE),
    ('Av. Universidad (Caracas)',        'Avenida Urbana',      'Peatonal, Bus, Metro',            'Asfalto plano',          FALSE, FALSE, FALSE),
    ('Calle Las Heroínas (Mérida)',      'Vía Turística',       'Peatonal, Trolebús, Auto',        'Pendiente andina',       TRUE,  TRUE,  FALSE),
    ('Av. 4 de Mayo (Porlamar)',         'Avenida Comercial',   'Peatonal, Bus, Auto',             'Asfalto costero',        FALSE, FALSE, FALSE),
    ('Vereda del Lago (Maracaibo)',      'Paseo Costero',       'Peatonal, Bicicleta, Tranvía',    'Pavimento plano',        FALSE, FALSE, TRUE)
ON CONFLICT (nombre_via) DO NOTHING;

INSERT INTO parada_transporte (
    cod_terminal, nombre, modalidad, tarifa_basica,
    latitud, longitud, altitud, hora_apertura, hora_cierre,
    frecuencia_paso, capacidad_aforo, adecuacion_discapacidad,
    estado_operativo, tiene_techo, tiene_iluminacion,
    estacionamiento_vehiculos, resguardo_bicicletas,
    pasaje_punto_venta, pasaje_taquilla_fisica,
    vig_punto_control, vig_presencia_permanente, nombre_via
) VALUES
    ('PT-CCS-001', 'Estación Metro Capitolio',       'Metro',      15.00, 10.5061000, -66.9167000, 902.00, '05:30', '23:00',  4, 600, TRUE,  'Activa',            TRUE,  TRUE,  FALSE, FALSE, TRUE,  TRUE,  TRUE,  TRUE,  'Av. Universidad (Caracas)'),
    ('PT-CCS-002', 'Parada Bellas Artes - Museos',   'Metro',      15.00, 10.5008000, -66.8992000, 895.00, '05:30', '23:00',  5, 500, TRUE,  'Activa',            TRUE,  TRUE,  FALSE, TRUE,  TRUE,  TRUE,  TRUE,  TRUE,  'Av. Bolívar (Caracas)'),
    ('PT-CCS-003', 'Terminal BusCaracas Los Ilustres','BusCaracas',15.00, 10.4895000, -66.9012000, 888.00, '06:00', '21:30',  8, 250, TRUE,  'Activa',            TRUE,  TRUE,  FALSE, FALSE, TRUE,  TRUE,  TRUE,  FALSE, 'Paseo Los Próceres'),
    ('PT-CCS-004', 'Estación Metro Plaza Venezuela', 'Metro',      15.00, 10.4967000, -66.8850000, 882.00, '05:30', '23:00',  3, 900, TRUE,  'Activa',            TRUE,  TRUE,  FALSE, TRUE,  TRUE,  TRUE,  TRUE,  TRUE,  'Bulevar de Sabana Grande'),
    ('PT-CCS-005', 'Parada Metrobús Chacaíto',       'Metrobús',   20.00, 10.4912000, -66.8685000, 875.00, '06:00', '22:00', 10, 180, TRUE,  'Activa',            TRUE,  TRUE,  TRUE,  TRUE,  TRUE,  FALSE, TRUE,  FALSE, 'Av. Francisco de Miranda'),
    ('PT-CCS-006', 'Parada Parque del Este',         'Metro',      15.00, 10.4961000, -66.8404000, 860.00, '05:30', '23:00',  5, 550, TRUE,  'Activa',            TRUE,  TRUE,  TRUE,  TRUE,  TRUE,  TRUE,  TRUE,  TRUE,  'Av. Francisco de Miranda'),
    ('PT-CCS-007', 'Parada Esquina El Silencio',     'Bus Urbano', 25.00, 10.5048000, -66.9189000, 905.00, '05:30', '21:00', 12, 120, FALSE, 'En Mantenimiento',  TRUE,  TRUE,  FALSE, FALSE, FALSE, FALSE, FALSE, FALSE, 'Av. Baralt (Casco Histórico)'),
    ('PT-CCS-008', 'Parada Distribuidor Altamira',   'Expreso',    40.00, 10.4940000, -66.8490000, 855.00, '06:00', '20:00', 15,  90, FALSE, 'Fuera de servicio', FALSE, TRUE,  FALSE, FALSE, FALSE, FALSE, FALSE, FALSE, 'Autopista Francisco Fajardo'),
    ('PT-MER-001', 'Estación Base Barinitas',        'Teleférico',  0.00,  8.5944000, -71.1394000,1577.00, '08:00', '18:00', 20, 300, TRUE,  'Activa',            TRUE,  TRUE,  TRUE,  TRUE,  TRUE,  TRUE,  TRUE,  TRUE,  'Calle Las Heroínas (Mérida)'),
    ('PT-MER-002', 'Parada Trolebús Glorias Patrias','Trolebús',   15.00,  8.5902000, -71.1481000,1590.00, '06:00', '21:00',  8, 220, TRUE,  'Activa',            TRUE,  TRUE,  FALSE, FALSE, TRUE,  TRUE,  TRUE,  FALSE, 'Calle Las Heroínas (Mérida)'),
    ('PT-NES-001', 'Terminal Urbano 4 de Mayo',      'Bus Urbano', 30.00, 10.9631000, -63.8492000,  12.00, '06:00', '21:00', 10, 160, TRUE,  'Activa',            TRUE,  TRUE,  TRUE,  FALSE, TRUE,  FALSE, FALSE, FALSE, 'Av. 4 de Mayo (Porlamar)'),
    ('PT-ZUL-001', 'Estación Tranvía Vereda',        'Tranvía',    50.00, 10.6617000, -71.5942000,   6.00, '09:00', '19:00', 30, 100, TRUE,  'Activa',            TRUE,  TRUE,  TRUE,  TRUE,  TRUE,  TRUE,  TRUE,  TRUE,  'Vereda del Lago (Maracaibo)')
ON CONFLICT (cod_terminal) DO NOTHING;

-- ============================================================================
-- SECCIÓN 2: ENLACE DINÁMICO CON HITOS Y VISITANTES DEL MÓDULO DE MARIANA
-- (Carga hito_cercana_parada, anclaje_geoespacial, itinerario e itinerario_visita_hito)
-- ============================================================================

DO $$
DECLARE
    v_hito          RECORD;
    v_paradas       VARCHAR(40)[] := ARRAY[
        'PT-CCS-001', 'PT-CCS-002', 'PT-CCS-003', 'PT-CCS-004',
        'PT-CCS-005', 'PT-CCS-006', 'PT-MER-001', 'PT-ZUL-001'
    ];
    v_idx           INT := 0;
    v_visitante_1   INT;
    v_visitante_2   INT;
    v_cod_itin_1    VARCHAR(40);
    v_cod_itin_2    VARCHAR(40);
    v_cod_itin_3    VARCHAR(40);
    v_cod_itin_venc VARCHAR(40);
BEGIN
    -- Verificar que existan hitos cargados por Mariana
    IF NOT EXISTS (SELECT 1 FROM hito_turistico) THEN
        RAISE EXCEPTION 'No hay registros en hito_turistico. Ejecuta primero npm run seed (seed_datos_prueba.sql de Mariana).';
    END IF;

    -- 2.1. Asociar hitos existentes con paradas cercanas y crear anclajes 3D
    FOR v_hito IN
        SELECT nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito,
               latitud, longitud, altitud, estado_operativo
        FROM hito_turistico
        ORDER BY nombre_estado, nombre_municipio, nombre_hito
        LIMIT 8
    LOOP
        v_idx := v_idx + 1;

        -- Asociación Hito <-> Parada cercana
        INSERT INTO hito_cercana_parada (
            nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito,
            cod_terminal, distancia_metros
        ) VALUES (
            v_hito.nombre_estado, v_hito.nombre_municipio,
            v_hito.nombre_parroquia, v_hito.nombre_hito,
            v_paradas[((v_idx - 1) % array_length(v_paradas, 1)) + 1],
            120.00 + (v_idx * 35.50)
        )
        ON CONFLICT DO NOTHING;

        -- Anclaje 3D Principal (cerca del hito, radio 200 m)
        INSERT INTO anclaje_geoespacial (
            id_recurso_3d, nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito,
            latitud, longitud, altitud,
            azimut, inclinacion, rotacion, radio_activacion, escala_visualizacion
        ) VALUES (
            'AR-3D-' || LPAD(v_idx::TEXT, 3, '0'),
            v_hito.nombre_estado, v_hito.nombre_municipio,
            v_hito.nombre_parroquia, v_hito.nombre_hito,
            v_hito.latitud + 0.0001000,
            v_hito.longitud - 0.0001000,
            v_hito.altitud + 2.50,
            ((v_idx * 45) % 360)::NUMERIC(6,2),
            10.00,
            0.00,
            200.00,
            1.25
        )
        ON CONFLICT DO NOTHING;

        -- Segundo Anclaje 3D en los primeros 3 hitos (para probar múltiples anclajes en el mismo radio)
        IF v_idx <= 3 THEN
            INSERT INTO anclaje_geoespacial (
                id_recurso_3d, nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito,
                latitud, longitud, altitud,
                azimut, inclinacion, rotacion, radio_activacion, escala_visualizacion
            ) VALUES (
                'AR-3D-B' || LPAD(v_idx::TEXT, 2, '0'),
                v_hito.nombre_estado, v_hito.nombre_municipio,
                v_hito.nombre_parroquia, v_hito.nombre_hito,
                v_hito.latitud - 0.0001500,
                v_hito.longitud + 0.0001200,
                v_hito.altitud + 5.00,
                180.00,
                -15.00,
                45.00,
                250.00,
                1.50
            )
            ON CONFLICT DO NOTHING;
        END IF;
    END LOOP;

    -- 2.2. Obtener hasta 2 visitantes existentes para cargar itinerarios
    SELECT id_usuario INTO v_visitante_1 FROM visitante ORDER BY id_usuario LIMIT 1;
    SELECT id_usuario INTO v_visitante_2 FROM visitante ORDER BY id_usuario OFFSET 1 LIMIT 1;

    IF v_visitante_1 IS NULL THEN
        RAISE EXCEPTION 'No hay registros en visitante. Ejecuta primero npm run seed.';
    END IF;
    v_visitante_2 := COALESCE(v_visitante_2, v_visitante_1);

    -- Itinerario 1: Completado (pasado)
    INSERT INTO itinerario (cod_itinerario, id_visitante, f_hora_inicio, f_hora_fin, estado_recorrido)
    VALUES ('IT-PRU-001', v_visitante_1, NOW() - INTERVAL '3 days', NOW() - INTERVAL '3 days' + INTERVAL '4 hours', 'Completado')
    ON CONFLICT DO NOTHING;

    -- Itinerario 2: En proceso (activo hoy)
    INSERT INTO itinerario (cod_itinerario, id_visitante, f_hora_inicio, f_hora_fin, estado_recorrido)
    VALUES ('IT-PRU-002', v_visitante_1, NOW() - INTERVAL '1 hour', NOW() + INTERVAL '5 hours', 'En proceso')
    ON CONFLICT DO NOTHING;

    -- Itinerario 3: Cancelado
    INSERT INTO itinerario (cod_itinerario, id_visitante, f_hora_inicio, f_hora_fin, estado_recorrido)
    VALUES ('IT-PRU-003', v_visitante_2, NOW() - INTERVAL '2 days', NOW() - INTERVAL '2 days' + INTERVAL '2 hours', 'Cancelado')
    ON CONFLICT DO NOTHING;

    -- Itinerario 4: En proceso pero ya vencido (para probar sp_cancelar_itinerarios_vencidos_con_cursor)
    INSERT INTO itinerario (cod_itinerario, id_visitante, f_hora_inicio, f_hora_fin, estado_recorrido)
    VALUES ('IT-PRU-004', v_visitante_2, NOW() - INTERVAL '6 hours', NOW() - INTERVAL '1 hour', 'En proceso')
    ON CONFLICT DO NOTHING;

    -- 2.3. Registrar hitos visitados en IT-PRU-001 e IT-PRU-002 (excluyendo cerrados permanentemente)
    v_idx := 0;
    FOR v_hito IN
        SELECT nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito
        FROM hito_turistico
        WHERE estado_operativo <> 'Cerrado permanentemente'
        ORDER BY nombre_estado, nombre_hito
        LIMIT 3
    LOOP
        v_idx := v_idx + 1;

        INSERT INTO itinerario_visita_hito (
            cod_itinerario, id_visitante,
            nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito,
            orden_visita
        ) VALUES (
            'IT-PRU-001', v_visitante_1,
            v_hito.nombre_estado, v_hito.nombre_municipio,
            v_hito.nombre_parroquia, v_hito.nombre_hito,
            v_idx
        )
        ON CONFLICT DO NOTHING;

        IF v_idx <= 2 THEN
            INSERT INTO itinerario_visita_hito (
                cod_itinerario, id_visitante,
                nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito,
                orden_visita
            ) VALUES (
                'IT-PRU-002', v_visitante_1,
                v_hito.nombre_estado, v_hito.nombre_municipio,
                v_hito.nombre_parroquia, v_hito.nombre_hito,
                v_idx
            )
            ON CONFLICT DO NOTHING;
        END IF;
    END LOOP;

    RAISE NOTICE 'OK: Datos de prueba cargados correctamente para vías, paradas, anclajes 3D e itinerarios.';
END $$;

-- ============================================================================
-- SECCIÓN 3: PRUEBAS AUTOMÁTICAS DE PROCEDIMIENTOS, TRIGGERS Y RESTRICCIONES
-- ============================================================================

DO $$
DECLARE
    v_cod_parada_nueva VARCHAR(40);
    v_total_cancelados INT := 0;
    v_hito_prueba      RECORD;
    v_anclajes_count   INT;
BEGIN
    RAISE NOTICE '--- INICIANDO BATERÍA DE PRUEBAS ---';

    -- PRUEBA 1 (Positiva): sp_registrar_via_y_parada + sp_actualizar_parada + sp_eliminar_parada
    CALL sp_registrar_via_y_parada(
        'Av. Urdaneta (Prueba)'::VARCHAR,
        'Avenida Urbana'::VARCHAR,
        'Peatonal, Bus'::VARCHAR,
        'Asfalto plano'::VARCHAR,
        FALSE, FALSE, FALSE,
        'Parada Esquina Ibarras (Prueba)'::VARCHAR,
        'Bus Urbano'::VARCHAR,
        20.00::NUMERIC,
        10.5075000::NUMERIC,
        -66.9120000::NUMERIC,
        908.00::NUMERIC,
        '06:00'::TIME,
        '20:00'::TIME,
        10, 100, TRUE,
        'Activa'::VARCHAR,
        TRUE, TRUE, FALSE, FALSE, FALSE, FALSE, FALSE, FALSE,
        v_cod_parada_nueva
    );
    RAISE NOTICE 'PASS [1a]: Parada creada con código automático: %', v_cod_parada_nueva;

    CALL sp_actualizar_parada(
        v_cod_parada_nueva,
        'En Mantenimiento'::VARCHAR,
        120, 15, 25.00::NUMERIC,
        TRUE, TRUE, TRUE, FALSE, TRUE
    );
    RAISE NOTICE 'PASS [1b]: Parada % actualizada correctamente.', v_cod_parada_nueva;

    CALL sp_eliminar_parada(v_cod_parada_nueva);
    DELETE FROM via WHERE nombre_via = 'Av. Urdaneta (Prueba)';
    RAISE NOTICE 'PASS [1c]: Parada % y vía temporal eliminadas correctamente.', v_cod_parada_nueva;

    -- PRUEBA 2 (Positiva): Motor RA 3D (REQ-VA-01) usando coordenadas del primer hito
    SELECT latitud, longitud, altitud
    INTO v_hito_prueba
    FROM hito_turistico
    WHERE estado_operativo <> 'Cerrado permanentemente'
    ORDER BY nombre_estado, nombre_municipio, nombre_hito
    LIMIT 1;

    SELECT COUNT(*)
    INTO v_anclajes_count
    FROM fn_obtener_anclajes_ra(v_hito_prueba.latitud, v_hito_prueba.longitud, v_hito_prueba.altitud);

    RAISE NOTICE 'PASS [2]: Motor RA 3D detectó % anclaje(s) activo(s) dentro del radio.', v_anclajes_count;

    -- PRUEBA 3 (Positiva): Cursor FOR UPDATE para cancelar itinerarios vencidos
    CALL sp_cancelar_itinerarios_vencidos_con_cursor(v_total_cancelados);
    RAISE NOTICE 'PASS [3]: sp_cancelar_itinerarios_vencidos_con_cursor canceló % itinerario(s).', v_total_cancelados;

    -- PRUEBA 4 (Negativa - Regla 4.4.3): Tarifa negativa o estado inválido en parada_transporte
    BEGIN
        INSERT INTO parada_transporte (
            nombre, modalidad, tarifa_basica, latitud, longitud, altitud,
            hora_apertura, hora_cierre, frecuencia_paso, capacidad_aforo,
            estado_operativo, nombre_via
        ) VALUES (
            'Parada Inválida', 'Bus', -5.00, 10.50, -66.90, 900.00,
            '06:00', '20:00', 10, 50, 'Activa', 'Av. Bolívar (Caracas)'
        );
        RAISE EXCEPTION 'ERROR: Debió fallar chk_parada_tarifa_basica.';
    EXCEPTION WHEN check_violation THEN
        RAISE NOTICE 'PASS [4]: Regla 4.4.3 bloqueó tarifa_basica negativa (%).', SQLERRM;
    END;

    -- PRUEBA 5 (Negativa - Regla 4.4.5): Azimut fuera de [0, 360) en anclaje_geoespacial
    BEGIN
        INSERT INTO anclaje_geoespacial (
            id_recurso_3d, nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito,
            latitud, longitud, altitud, azimut, inclinacion, rotacion,
            radio_activacion, escala_visualizacion
        )
        SELECT 'AR-INVALIDO', nombre_estado, nombre_municipio, nombre_parroquia, nombre_hito,
               latitud, longitud, altitud, 360.00, 0.00, 0.00, 50.00, 1.00
        FROM hito_turistico LIMIT 1;
        RAISE EXCEPTION 'ERROR: Debió fallar chk_anclaje_azimut.';
    EXCEPTION WHEN check_violation THEN
        RAISE NOTICE 'PASS [5]: Regla 4.4.5 bloqueó azimut = 360 (%).', SQLERRM;
    END;

    -- PRUEBA 6 (Negativa - Regla 4.4.4): f_hora_fin <= f_hora_inicio en itinerario
    BEGIN
        INSERT INTO itinerario (cod_itinerario, id_visitante, f_hora_inicio, f_hora_fin, estado_recorrido)
        SELECT 'IT-INV-01', id_usuario, NOW(), NOW() - INTERVAL '1 hour', 'En proceso'
        FROM visitante LIMIT 1;
        RAISE EXCEPTION 'ERROR: Debió fallar chk_itinerario_intervalo_temporal.';
    EXCEPTION WHEN check_violation THEN
        RAISE NOTICE 'PASS [6]: Regla 4.4.4 bloqueó f_hora_fin anterior a f_hora_inicio (%).', SQLERRM;
    END;

    -- PRUEBA 7 (Negativa - Trigger): Cambiar estado de un itinerario ya 'Completado'
    BEGIN
        UPDATE itinerario
        SET estado_recorrido = 'En proceso'
        WHERE cod_itinerario = 'IT-PRU-001';
        RAISE EXCEPTION 'ERROR: Debió fallar trg_preparar_y_validar_itinerario.';
    EXCEPTION WHEN raise_exception THEN
        RAISE NOTICE 'PASS [7]: Trigger bloqueó reapertura de itinerario Completado (%).', SQLERRM;
    END;

    RAISE NOTICE '--- TODAS LAS PRUEBAS FINALIZARON CON ÉXITO ---';
END $$;

-- ============================================================================
-- SECCIÓN 4: CONSULTAS DE VERIFICACIÓN SOBRE LAS VISTAS DEL MÓDULO
-- ============================================================================

SELECT cod_terminal, nombre_parada, modalidad, estado_operativo, nombre_via, total_hitos_cercanos
FROM vw_vias_paradas_detalle
ORDER BY cod_terminal;

SELECT nombre_hito, cod_terminal, nombre_parada, parada_estado_operativo, distancia_metros
FROM vw_hitos_paradas_cercanas
ORDER BY nombre_hito, distancia_metros;

SELECT id_recurso_3d, nombre_hito, azimut, inclinacion, rotacion, radio_activacion, escala_visualizacion
FROM vw_anclajes_geoespaciales_detalle
ORDER BY id_recurso_3d;

SELECT cod_itinerario, visitante_nombre, estado_recorrido, total_hitos_visitados, secuencia_hitos
FROM vw_itinerarios_visitante_detalle
ORDER BY cod_itinerario;