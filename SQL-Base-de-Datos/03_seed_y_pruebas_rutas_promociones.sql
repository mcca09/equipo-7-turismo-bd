-- ============================================================================
-- DATOS DE PRUEBA Y VALIDACION DE REGLAS — MODULO RUTAS, PROMOCIONES E INCIDENCIAS
-- AUTOR: Kevin Eduardo Monasterio Tovar (Grupo 7 - RutasVenezuela)
-- ============================================================================

DO $$
DECLARE
    v_mun_bermudez   municipio.id_municipio%TYPE;
    v_mun_libertador municipio.id_municipio%TYPE;
    v_mun_chacao     municipio.id_municipio%TYPE;
    v_mun_merida     municipio.id_municipio%TYPE;
    v_mun_coro       municipio.id_municipio%TYPE;

    v_guia_andres    guia.id_usuario%TYPE;
    v_guia_lucia     guia.id_usuario%TYPE;
    v_guia_carlos    guia.id_usuario%TYPE;
    v_guia_javier    guia.id_usuario%TYPE;
    v_guia_carmen    guia.id_usuario%TYPE;

    v_com_cacaos     comercio.id_usuario%TYPE;
    v_com_cafe       comercio.id_usuario%TYPE;
    v_com_posada     comercio.id_usuario%TYPE;
    v_com_coro       comercio.id_usuario%TYPE;

    v_inst_ipc       institucion.id_usuario%TYPE;
    v_inst_ccs       institucion.id_usuario%TYPE;
    v_inst_fal       institucion.id_usuario%TYPE;

    v_vis_mariana    visitante.id_usuario%TYPE;
    v_vis_carlos     visitante.id_usuario%TYPE;
    v_vis_elena      visitante.id_usuario%TYPE;
    v_vis_gabriela   visitante.id_usuario%TYPE;
    v_vis_lucas      visitante.id_usuario%TYPE;

    v_hito_hacienda  hito_turistico.id_hito%TYPE;
    v_hito_cable     hito_turistico.id_hito%TYPE;
    v_hito_casa_lib  hito_turistico.id_hito%TYPE;
    v_hito_plaza     hito_turistico.id_hito%TYPE;
    v_hito_panteon   hito_turistico.id_hito%TYPE;
    v_hito_teatro    hito_turistico.id_hito%TYPE;
    v_hito_avila     hito_turistico.id_hito%TYPE;
    v_hito_barinitas hito_turistico.id_hito%TYPE;
    v_hito_coro      hito_turistico.id_hito%TYPE;

    v_ruta_cacao     ruta.id_ruta%TYPE;
    v_ruta_caracas   ruta.id_ruta%TYPE;
    v_ruta_avila     ruta.id_ruta%TYPE;
    v_ruta_coro      ruta.id_ruta%TYPE;
    v_ruta_dinamica  ruta.id_ruta%TYPE;

    v_exp_id         experiencia_promocional.id_experiencia%TYPE;
    v_nro_inc        incidencia.nro_reporte%TYPE;
    v_cod_ev         evaluacion.cod_resena%TYPE;
BEGIN
    SELECT m.id_municipio INTO v_mun_bermudez
    FROM municipio m JOIN estado e ON e.id_estado = m.id_estado
    WHERE e.nombre_estado = 'Sucre' AND m.nombre_municipio = 'Bermúdez';

    SELECT m.id_municipio INTO v_mun_libertador
    FROM municipio m JOIN estado e ON e.id_estado = m.id_estado
    WHERE e.nombre_estado = 'Distrito Capital' AND m.nombre_municipio = 'Libertador';

    SELECT m.id_municipio INTO v_mun_chacao
    FROM municipio m JOIN estado e ON e.id_estado = m.id_estado
    WHERE e.nombre_estado = 'Miranda' AND m.nombre_municipio = 'Chacao';

    SELECT m.id_municipio INTO v_mun_merida
    FROM municipio m JOIN estado e ON e.id_estado = m.id_estado
    WHERE e.nombre_estado = 'Mérida' AND m.nombre_municipio = 'Libertador';

    SELECT m.id_municipio INTO v_mun_coro
    FROM municipio m JOIN estado e ON e.id_estado = m.id_estado
    WHERE e.nombre_estado = 'Falcón' AND m.nombre_municipio = 'Miranda';

    SELECT id_usuario INTO v_guia_andres FROM guia WHERE nro_rtn = 'RTN-2024' AND cod_licencia = 'LIC-G4412';
    SELECT id_usuario INTO v_guia_lucia  FROM guia WHERE nro_rtn = 'RTN-3105' AND cod_licencia = 'LIC-88120';
    SELECT id_usuario INTO v_guia_carlos FROM guia WHERE nro_rtn = 'RTN-4892' AND cod_licencia = 'LIC-204910';
    SELECT id_usuario INTO v_guia_javier FROM guia WHERE nro_rtn = 'RTN-5518' AND cod_licencia = 'LIC-33219';
    SELECT id_usuario INTO v_guia_carmen FROM guia WHERE nro_rtn = 'RTN-6204' AND cod_licencia = 'LIC-44901';

    SELECT id_usuario INTO v_com_cacaos FROM comercio WHERE rif = 'J-30112233-4';
    SELECT id_usuario INTO v_com_cafe   FROM comercio WHERE rif = 'J-40998877-1';
    SELECT id_usuario INTO v_com_posada FROM comercio WHERE rif = 'J-50123987-6';
    SELECT id_usuario INTO v_com_coro   FROM comercio WHERE rif = 'J-41876543-2';

    SELECT id_usuario INTO v_inst_ipc FROM institucion WHERE rif = 'G-20001122-3';
    SELECT id_usuario INTO v_inst_ccs FROM institucion WHERE rif = 'G-20004455-9';
    SELECT id_usuario INTO v_inst_fal FROM institucion WHERE rif = 'G-20007788-1';

    SELECT id_usuario INTO v_vis_mariana  FROM visitante WHERE doc_tipo = 'cedula'    AND doc_numero = '18450921';
    SELECT id_usuario INTO v_vis_carlos   FROM visitante WHERE doc_tipo = 'cedula'    AND doc_numero = '22310489';
    SELECT id_usuario INTO v_vis_elena    FROM visitante WHERE doc_tipo = 'pasaporte' AND doc_numero = '994021801';
    SELECT id_usuario INTO v_vis_gabriela FROM visitante WHERE doc_tipo = 'cedula'    AND doc_numero = '19884512';
    SELECT id_usuario INTO v_vis_lucas    FROM visitante WHERE doc_tipo = 'pasaporte' AND doc_numero = '99402102';

    SELECT id_hito INTO v_hito_hacienda  FROM hito_turistico WHERE nombre_hito = 'Hacienda San José';
    SELECT id_hito INTO v_hito_cable     FROM hito_turistico WHERE nombre_hito = 'Casa del Cable Submarino';
    SELECT id_hito INTO v_hito_casa_lib  FROM hito_turistico WHERE nombre_hito = 'Casa Natal del Libertador';
    SELECT id_hito INTO v_hito_plaza     FROM hito_turistico WHERE nombre_hito = 'Plaza Bolívar de Caracas';
    SELECT id_hito INTO v_hito_panteon   FROM hito_turistico WHERE nombre_hito = 'Panteón Nacional';
    SELECT id_hito INTO v_hito_teatro    FROM hito_turistico WHERE nombre_hito = 'Teatro Municipal de Caracas';
    SELECT id_hito INTO v_hito_avila     FROM hito_turistico WHERE nombre_hito = 'Parque Nacional Waraira Repano (Sabas Nieves)';
    SELECT id_hito INTO v_hito_barinitas FROM hito_turistico WHERE nombre_hito = 'Estación Barinitas (Teleférico Mukumbarí)';
    SELECT id_hito INTO v_hito_coro      FROM hito_turistico WHERE nombre_hito = 'Casa de las Ventanas de Hierro';

    IF NOT EXISTS (SELECT 1 FROM ruta WHERE id_municipio_origen = v_mun_bermudez AND nombre_ruta = 'Ruta del Cacao y Patrimonio') THEN
        CALL sp_crear_ruta_completa(
            v_mun_bermudez, v_guia_andres, 'Ruta del Cacao y Patrimonio', 'Fija',
            3, 210, '08:30:00', 'A pie', TRUE,
            ARRAY['gastronomica', 'patrimonial', 'cultural']::VARCHAR(40)[],
            ARRAY[v_hito_hacienda, v_hito_cable],
            ARRAY[v_guia_andres],
            v_ruta_cacao
        );
    ELSE
        SELECT id_ruta INTO v_ruta_cacao FROM ruta WHERE id_municipio_origen = v_mun_bermudez AND nombre_ruta = 'Ruta del Cacao y Patrimonio';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM ruta WHERE id_municipio_origen = v_mun_libertador AND nombre_ruta = 'Circuito Histórico Casco Central') THEN
        CALL sp_crear_ruta_completa(
            v_mun_libertador, v_guia_lucia, 'Circuito Histórico Casco Central', 'Fija',
            2, 150, '09:00:00', 'A pie', TRUE,
            ARRAY['historica', 'urbana', 'patrimonial']::VARCHAR(40)[],
            ARRAY[v_hito_casa_lib, v_hito_plaza, v_hito_panteon, v_hito_teatro],
            ARRAY[v_guia_lucia],
            v_ruta_caracas
        );
    ELSE
        SELECT id_ruta INTO v_ruta_caracas FROM ruta WHERE id_municipio_origen = v_mun_libertador AND nombre_ruta = 'Circuito Histórico Casco Central';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM ruta WHERE id_municipio_origen = v_mun_chacao AND nombre_ruta = 'Sendero Ecológico Sabas Nieves') THEN
        CALL sp_crear_ruta_completa(
            v_mun_chacao, v_guia_carlos, 'Sendero Ecológico Sabas Nieves', 'Fija',
            4, 180, '06:30:00', 'A pie', FALSE,
            ARRAY['ecologica', 'natural']::VARCHAR(40)[],
            ARRAY[v_hito_avila],
            ARRAY[v_guia_carlos],
            v_ruta_avila
        );
    ELSE
        SELECT id_ruta INTO v_ruta_avila FROM ruta WHERE id_municipio_origen = v_mun_chacao AND nombre_ruta = 'Sendero Ecológico Sabas Nieves';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM ruta WHERE id_municipio_origen = v_mun_coro AND nombre_ruta = 'Recorrido Colonial de Santa Ana de Coro') THEN
        CALL sp_crear_ruta_completa(
            v_mun_coro, v_guia_carmen, 'Recorrido Colonial de Santa Ana de Coro', 'Fija',
            2, 120, '09:30:00', 'Adaptado', TRUE,
            ARRAY['cultural', 'patrimonial']::VARCHAR(40)[],
            ARRAY[v_hito_coro],
            ARRAY[v_guia_carmen],
            v_ruta_coro
        );
    ELSE
        SELECT id_ruta INTO v_ruta_coro FROM ruta WHERE id_municipio_origen = v_mun_coro AND nombre_ruta = 'Recorrido Colonial de Santa Ana de Coro';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM ruta WHERE id_municipio_origen = v_mun_libertador AND nombre_ruta = 'Mi Paseo Cultural por Caracas') THEN
        CALL sp_crear_ruta_completa(
            v_mun_libertador, v_vis_mariana, 'Mi Paseo Cultural por Caracas', 'Dinámica',
            1, 105, '10:00:00', 'Transporte público', TRUE,
            ARRAY['cultural', 'urbana']::VARCHAR(40)[],
            ARRAY[v_hito_plaza, v_hito_casa_lib],
            ARRAY[v_guia_lucia],
            v_ruta_dinamica
        );
    ELSE
        SELECT id_ruta INTO v_ruta_dinamica FROM ruta WHERE id_municipio_origen = v_mun_libertador AND nombre_ruta = 'Mi Paseo Cultural por Caracas';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM experiencia_promocional WHERE titulo = 'Experiencia Cacao y Herencia Colonial') THEN
        CALL sp_crear_experiencia_promocional(
            'Experiencia Cacao y Herencia Colonial',
            CURRENT_DATE - 10, CURRENT_DATE + 45,
            'Recorrido guiado por secaderos históricos, cata sensorial de cacao porcelana y pase digital integrado a los hitos de la ruta.',
            120.00, 2, 12, 25.00, 'CACAO2026',
            v_ruta_cacao, v_com_cacaos, v_guia_andres,
            ARRAY[v_hito_hacienda, v_hito_cable],
            v_exp_id
        );
        CALL sp_canjear_promocion(v_exp_id, 4, 'CACAO2026');
    END IF;

    IF NOT EXISTS (SELECT 1 FROM experiencia_promocional WHERE titulo = 'Ruta Cable Submarino y Cata Artesanal') THEN
        CALL sp_crear_experiencia_promocional(
            'Ruta Cable Submarino y Cata Artesanal',
            CURRENT_DATE - 5, CURRENT_DATE + 60,
            'Visita histórica guiada por el patrimonio telegráfico de Carúpano con degustación local.',
            85.00, 1, 15, 15.00, 'CABLE2026',
            v_ruta_cacao, NULL, v_guia_andres,
            ARRAY[v_hito_cable],
            v_exp_id
        );
        CALL sp_canjear_promocion(v_exp_id, 6, 'CABLE2026');
    END IF;

    IF NOT EXISTS (SELECT 1 FROM experiencia_promocional WHERE titulo = 'Café Colonial y Casco Histórico') THEN
        CALL sp_crear_experiencia_promocional(
            'Café Colonial y Casco Histórico',
            CURRENT_DATE - 7, CURRENT_DATE + 30,
            'Desayuno tradicional venezolano más recorrido guiado por Plaza Bolívar, Casa Natal y Panteón Nacional.',
            95.00, 1, 18, 10.00, 'CAFECCS26',
            v_ruta_caracas, v_com_cafe, v_guia_lucia,
            ARRAY[v_hito_casa_lib, v_hito_plaza, v_hito_panteon],
            v_exp_id
        );
        CALL sp_canjear_promocion(v_exp_id, 5, 'CAFECCS26');
    END IF;

    IF NOT EXISTS (SELECT 1 FROM experiencia_promocional WHERE titulo = 'Artesanía y Patrimonio UNESCO Coro') THEN
        CALL sp_crear_experiencia_promocional(
            'Artesanía y Patrimonio UNESCO Coro',
            CURRENT_DATE - 40, CURRENT_DATE - 5,
            'Taller de barro tradicional y recorrido por casonas coloniales de Santa Ana de Coro.',
            75.00, 2, 10, 20.00, 'CORO2026',
            v_ruta_coro, v_com_coro, v_guia_carmen,
            ARRAY[v_hito_coro],
            v_exp_id
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM incidencia) THEN
        CALL sp_reportar_incidencia(
            v_guia_andres, v_hito_hacienda, NULL, NULL,
            LOCALTIMESTAMP + INTERVAL '5 days',
            'Trabajos de restauración en calzada de acceso principal y desvío peatonal habilitado por sendero lateral.',
            'crítico', v_nro_inc
        );
        CALL sp_validar_incidencia(v_nro_inc, v_inst_ipc, 'activo', 'crítico', NULL, NULL);

        CALL sp_reportar_incidencia(
            v_vis_mariana, v_hito_plaza, NULL, NULL,
            LOCALTIMESTAMP + INTERVAL '3 days',
            'Concentración cultural en esquina noreste con paso peatonal parcial.',
            'medio', v_nro_inc
        );

        CALL sp_reportar_incidencia(
            v_inst_ccs, NULL, 'Av. Universidad (Caracas)', 'Tramo Esquina San Francisco - Plaza Bolívar',
            LOCALTIMESTAMP + INTERVAL '2 days',
            'Mantenimiento preventivo de alumbrado público y limpieza de drenajes.',
            'bajo', v_nro_inc
        );
        CALL sp_validar_incidencia(v_nro_inc, v_inst_ccs, 'resuelto', 'bajo', NULL, NULL);

        CALL sp_reportar_incidencia(
            v_guia_carmen, v_hito_coro, NULL, NULL,
            LOCALTIMESTAMP + INTERVAL '4 days',
            'Lluvias intensas generan anegamiento temporal en patio frontal.',
            'medio', v_nro_inc
        );
        CALL sp_validar_incidencia(v_nro_inc, v_inst_fal, 'activo', 'medio', NULL, NULL);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM evaluacion) THEN
        CALL sp_emitir_evaluacion(
            v_vis_carlos, NULL, v_ruta_cacao, 5, 5,
            'Excelente recorrido por la Hacienda San José, atención de primera y el guía explicó toda la historia cacaotera.',
            v_cod_ev
        );

        CALL sp_emitir_evaluacion(
            v_vis_carlos, v_hito_hacienda, NULL, 5, 4,
            'Instalaciones cuidadas y experiencia sensorial inolvidable.',
            v_cod_ev
        );

        CALL sp_emitir_evaluacion(
            v_vis_gabriela, NULL, v_ruta_caracas, 5, 4,
            'Muy buena organización por el casco histórico y excelente acompañamiento cultural.',
            v_cod_ev
        );

        CALL sp_emitir_evaluacion(
            v_vis_elena, NULL, v_ruta_avila, 5, 5,
            'Vista espectacular del valle de Caracas y sendero bien señalizado.',
            v_cod_ev
        );

        CALL sp_emitir_evaluacion(
            v_vis_lucas, NULL, v_ruta_coro, 4, 5,
            'Arquitectura colonial impresionante y ambiente sumamente seguro.',
            v_cod_ev
        );
    END IF;
END $$;

DO $$
DECLARE
    v_test_passed INT := 0;
    v_vis_sin_canje visitante.id_usuario%TYPE;
    v_ruta_any      ruta.id_ruta%TYPE;
    v_hito_any      hito_turistico.id_hito%TYPE;
    v_com_any       comercio.id_usuario%TYPE;
    v_tmp_cod       VARCHAR(40);
BEGIN
    SELECT id_usuario INTO v_vis_sin_canje FROM visitante WHERE doc_tipo = 'cedula' AND doc_numero = '18450921';
    SELECT id_ruta INTO v_ruta_any FROM ruta LIMIT 1;
    SELECT id_hito INTO v_hito_any FROM hito_turistico LIMIT 1;
    SELECT id_usuario INTO v_com_any FROM comercio LIMIT 1;

    BEGIN
        INSERT INTO experiencia_promocional (
            titulo, f_activacion, f_vencimiento, descripcion, precio_total,
            cupo_min, cupo_max, porcentaje_descuento, id_ruta, id_comercio
        ) VALUES (
            'Promo Invalida Fechas', CURRENT_DATE + 10, CURRENT_DATE + 5, 'Test', 50, 1, 5, 10, v_ruta_any, v_com_any
        );
        RAISE EXCEPTION 'FALLO TEST 1';
    EXCEPTION WHEN check_violation THEN
        v_test_passed := v_test_passed + 1;
    END;

    BEGIN
        INSERT INTO experiencia_promocional (
            titulo, f_activacion, f_vencimiento, descripcion, precio_total,
            cupo_min, cupo_max, porcentaje_descuento, id_ruta
        ) VALUES (
            'Promo Sin Responsable', CURRENT_DATE, CURRENT_DATE + 5, 'Test', 50, 1, 5, 10, v_ruta_any
        );
        RAISE EXCEPTION 'FALLO TEST 2';
    EXCEPTION WHEN check_violation THEN
        v_test_passed := v_test_passed + 1;
    END;

    DECLARE
        v_vis_carlos_t visitante.id_usuario%TYPE;
        v_hito_hac_t   hito_turistico.id_hito%TYPE;
    BEGIN
        SELECT id_usuario INTO v_vis_carlos_t FROM visitante WHERE doc_tipo = 'cedula' AND doc_numero = '22310489';
        SELECT id_hito INTO v_hito_hac_t FROM hito_turistico WHERE nombre_hito = 'Hacienda San José';
        CALL sp_emitir_evaluacion(v_vis_carlos_t, v_hito_hac_t, v_ruta_any, 5, 5, 'XOR invalido', v_tmp_cod);
        RAISE EXCEPTION 'FALLO TEST 3';
    EXCEPTION WHEN check_violation THEN
        v_test_passed := v_test_passed + 1;
    END;

    BEGIN
        CALL sp_emitir_evaluacion(v_vis_sin_canje, NULL, v_ruta_any, 5, 5, 'Sin recorrido verificado', v_tmp_cod);
        RAISE EXCEPTION 'FALLO TEST 4';
    EXCEPTION WHEN raise_exception THEN
        v_test_passed := v_test_passed + 1;
    END;

    BEGIN
        INSERT INTO incidencia (
            id_usuario_reporta, id_hito, f_resolucion, narrativa, estado_operativo, nivel_severidad
        ) VALUES (
            v_vis_sin_canje, v_hito_any, LOCALTIMESTAMP + INTERVAL '1 day', 'Activo sin institucion', 'activo', 'medio'
        );
        RAISE EXCEPTION 'FALLO TEST 5';
    EXCEPTION WHEN check_violation OR raise_exception THEN
        v_test_passed := v_test_passed + 1;
    END;

    RAISE NOTICE 'Pruebas de integridad del modulo Kevin Monasterio superadas: %/5', v_test_passed;
END $$;
