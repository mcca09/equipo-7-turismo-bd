-- ============================================================================
-- DATOS DE PRUEBA REALISTAS (CONTEXTO VENEZOLANO) — ESQUEMA CON FKs POR ID
-- Autora: Mariana Alejandra Cabrera Cisneros (Grupo 7 - RutasVenezuela)
-- Cumple todas las reglas del modelo relacional, triggers, secuencias y
-- auditoría definidas en SQL-Base-de-Datos/01_territorio_usuarios_hitos.sql
-- Script 100% idempotente (seguro para re-ejecución).
-- ============================================================================

DO $$
DECLARE
    v_id     INT;
    v_id_par INT;
    v_id_mun INT;
    v_cod    VARCHAR(40);
BEGIN
    -- ========================================================================
    -- 1. DELIMITACIÓN TERRITORIAL (6 ESTADOS -> 12 MUNICIPIOS -> 18 PARROQUIAS)
    -- ========================================================================
    INSERT INTO estado (nombre_estado) VALUES
        ('Distrito Capital'),
        ('Miranda'),
        ('Sucre'),
        ('Mérida'),
        ('Falcón'),
        ('Bolívar')
    ON CONFLICT (nombre_estado) DO NOTHING;

    -- Municipios (incluye homónimos válidos: Libertador y Sucre en distintos estados)
    INSERT INTO municipio (id_estado, nombre_municipio)
    SELECT e.id_estado, v.nombre_municipio
    FROM (VALUES
        ('Distrito Capital', 'Libertador'),
        ('Miranda', 'Chacao'),
        ('Miranda', 'Sucre'),
        ('Miranda', 'Baruta'),
        ('Sucre', 'Bermúdez'),
        ('Sucre', 'Sucre'),
        ('Mérida', 'Libertador'),
        ('Mérida', 'Rangel'),
        ('Falcón', 'Miranda'),
        ('Falcón', 'Silva'),
        ('Bolívar', 'Angostura del Orinoco'),
        ('Bolívar', 'Caroní')
    ) AS v(nombre_estado, nombre_municipio)
    JOIN estado e ON e.nombre_estado = v.nombre_estado
    ON CONFLICT (id_estado, nombre_municipio) DO NOTHING;

    -- Parroquias (incluye homónimo Catedral en Distrito Capital y Bolívar)
    INSERT INTO parroquia (id_municipio, nombre_parroquia)
    SELECT m.id_municipio, v.nombre_parroquia
    FROM (VALUES
        ('Distrito Capital', 'Libertador', 'Catedral'),
        ('Distrito Capital', 'Libertador', 'Altagracia'),
        ('Distrito Capital', 'Libertador', 'Santa Teresa'),
        ('Distrito Capital', 'Libertador', 'Candelaria'),
        ('Miranda', 'Chacao', 'Chacao'),
        ('Miranda', 'Sucre', 'Petare'),
        ('Miranda', 'Baruta', 'El Cafetal'),
        ('Miranda', 'Baruta', 'Las Minas'),
        ('Sucre', 'Bermúdez', 'Santa Catalina'),
        ('Sucre', 'Bermúdez', 'Santa Rosa'),
        ('Sucre', 'Sucre', 'Ayacucho'),
        ('Mérida', 'Libertador', 'Arias'),
        ('Mérida', 'Rangel', 'Mucuchíes'),
        ('Falcón', 'Miranda', 'Santa Ana'),
        ('Falcón', 'Miranda', 'San Antonio'),
        ('Falcón', 'Silva', 'Tucacas'),
        ('Bolívar', 'Angostura del Orinoco', 'Catedral'),
        ('Bolívar', 'Caroní', 'Cachamay')
    ) AS v(nombre_estado, nombre_municipio, nombre_parroquia)
    JOIN estado e    ON e.nombre_estado = v.nombre_estado
    JOIN municipio m ON m.id_estado = e.id_estado AND m.nombre_municipio = v.nombre_municipio
    ON CONFLICT (id_municipio, nombre_parroquia) DO NOTHING;

    -- ========================================================================
    -- 2. USUARIOS Y ESPECIALIZACIÓN TOTAL/DISJUNTA (20 USUARIOS: 8V, 5G, 4C, 3I)
    -- ========================================================================
    -- 2.1 Visitantes (6 con 'cedula' y 2 con 'pasaporte')
    IF NOT EXISTS (SELECT 1 FROM visitante WHERE doc_tipo = 'cedula' AND doc_numero = '18450921') THEN
        CALL sp_registrar_visitante(
            'Clave2026*', 'cedula', '18450921',
            'Mariana Alejandra', 'Rodríguez Pérez',
            'Venezuela', 'Español', '+58 414 210 4455',
            'O+', 'Ninguna', v_id
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM visitante WHERE doc_tipo = 'cedula' AND doc_numero = '22310489') THEN
        CALL sp_registrar_visitante(
            'Clave2026*', 'cedula', '22310489',
            'Carlos Eduardo', 'Méndez Silva',
            'Venezuela', 'Español', '+58 412 555 8899',
            'A+', 'Requiere rampas de acceso para silla de ruedas', v_id
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM visitante WHERE doc_tipo = 'cedula' AND doc_numero = '26901234') THEN
        CALL sp_registrar_visitante(
            'Clave2026*', 'cedula', '26901234',
            'Valeria Sofía', 'Gómez Briceño',
            'Venezuela', 'Español', '+58 424 333 1122',
            'B+', 'Audio-guía descriptiva', v_id
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM visitante WHERE doc_tipo = 'cedula' AND doc_numero = '15778899') THEN
        CALL sp_registrar_visitante(
            'Clave2026*', 'cedula', '15778899',
            'Luis Alberto', 'Salazar Toro',
            'Venezuela', 'Español', '+58 416 777 0099',
            'O-', NULL, v_id
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM visitante WHERE doc_tipo = 'cedula' AND doc_numero = '19884512') THEN
        CALL sp_registrar_visitante(
            'Clave2026*', 'cedula', '19884512',
            'Gabriela Valentina', 'Pacheco Díaz',
            'Venezuela', 'Español', '+58 414 998 2211',
            'AB+', 'Ninguna', v_id
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM visitante WHERE doc_tipo = 'cedula' AND doc_numero = '82345120') THEN
        CALL sp_registrar_visitante(
            'Clave2026*', 'cedula', '82345120',
            'Alejandro José', 'Navarro Márquez',
            'Colombia', 'Español', '+58 424 812 7734',
            'A-', 'Intérprete de lengua de señas en visitas guiadas', v_id
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM visitante WHERE doc_tipo = 'pasaporte' AND doc_numero = '994021801') THEN
        CALL sp_registrar_visitante(
            'Clave2026*', 'pasaporte', '994021801',
            'Elena', 'Moretti Rossi',
            'Italia', 'Italiano', '+39 347 555 0190',
            'A-', 'Guía bilingüe en inglés o italiano', v_id
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM visitante WHERE doc_tipo = 'pasaporte' AND doc_numero = '99402102') THEN
        CALL sp_registrar_visitante(
            'Clave2026*', 'pasaporte', '99402102',
            'Lucas', 'Fernandes Costa',
            'Brasil', 'Portugués', '+55 11 98412 3300',
            'O+', 'Material informativo en portugués o español', v_id
        );
    END IF;

    -- 2.2 Guías turísticos certificados (5, zona asignada por FK a id_municipio)
    IF NOT EXISTS (SELECT 1 FROM guia WHERE nro_rtn = 'RTN-4892' AND cod_licencia = 'LIC-204910') THEN
        SELECT m.id_municipio INTO v_id_mun
        FROM municipio m JOIN estado e ON e.id_estado = m.id_estado
        WHERE e.nombre_estado = 'Miranda' AND m.nombre_municipio = 'Chacao';

        CALL sp_registrar_guia(
            'Clave2026*', 'RTN-4892', 'LIC-204910',
            'Guía Patrimonial Certificado MINTUR - Carlos Mendoza',
            8, 'Patrimonio cultural, Senderismo ecológico, Casco histórico',
            'Español, Inglés', 45.00, v_id_mun, v_id
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM guia WHERE nro_rtn = 'RTN-2024' AND cod_licencia = 'LIC-G4412') THEN
        SELECT m.id_municipio INTO v_id_mun
        FROM municipio m JOIN estado e ON e.id_estado = m.id_estado
        WHERE e.nombre_estado = 'Sucre' AND m.nombre_municipio = 'Bermúdez';

        CALL sp_registrar_guia(
            'Clave2026*', 'RTN-2024', 'LIC-G4412',
            'Lic. Andrés Marcano - Ruta del Cacao',
            12, 'Agroturismo, Historia colonial, Gastronomía de Paria',
            'Español, Inglés, Francés', 50.00, v_id_mun, v_id
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM guia WHERE nro_rtn = 'RTN-3105' AND cod_licencia = 'LIC-88120') THEN
        SELECT m.id_municipio INTO v_id_mun
        FROM municipio m JOIN estado e ON e.id_estado = m.id_estado
        WHERE e.nombre_estado = 'Distrito Capital' AND m.nombre_municipio = 'Libertador';

        CALL sp_registrar_guia(
            'Clave2026*', 'RTN-3105', 'LIC-88120',
            'Prof. Lucía Hernández - Centro Histórico de Caracas',
            10, 'Arquitectura republicana, Museos, Teatros',
            'Español, Inglés', 40.00, v_id_mun, v_id
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM guia WHERE nro_rtn = 'RTN-5518' AND cod_licencia = 'LIC-33219') THEN
        SELECT m.id_municipio INTO v_id_mun
        FROM municipio m JOIN estado e ON e.id_estado = m.id_estado
        WHERE e.nombre_estado = 'Mérida' AND m.nombre_municipio = 'Libertador';

        CALL sp_registrar_guia(
            'Clave2026*', 'RTN-5518', 'LIC-33219',
            'MSc. Javier Quintero - Alta Montaña Andina',
            15, 'Páramos andinos, Teleférico Mukumbarí, Observación de aves',
            'Español, Inglés, Alemán', 60.00, v_id_mun, v_id
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM guia WHERE nro_rtn = 'RTN-6204' AND cod_licencia = 'LIC-44901') THEN
        SELECT m.id_municipio INTO v_id_mun
        FROM municipio m JOIN estado e ON e.id_estado = m.id_estado
        WHERE e.nombre_estado = 'Falcón' AND m.nombre_municipio = 'Miranda';

        CALL sp_registrar_guia(
            'Clave2026*', 'RTN-6204', 'LIC-44901',
            'Lcda. Carmen Chirinos - Patrimonio Colonial de Coro',
            9, 'Casco colonial UNESCO, Médanos, Turismo costero',
            'Español, Inglés', 38.00, v_id_mun, v_id
        );
    END IF;

    -- 2.3 Comercios aliados (4)
    IF NOT EXISTS (SELECT 1 FROM comercio WHERE rif = 'J-30112233-4') THEN
        CALL sp_registrar_comercio(
            'Clave2026*', 'J-30112233-4', 'Cacaos Paria C.A.',
            'Gastronomía y Experiencias', 40, 'PS-SUC-2026-019',
            'Mar-Dom 08:30 - 18:00', '0102-0115-00-0012345678', v_id
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM comercio WHERE rif = 'J-40998877-1') THEN
        CALL sp_registrar_comercio(
            'Clave2026*', 'J-40998877-1', 'Café Colonial Catedral C.A.',
            'Gastronomía y Recorridos', 65, 'PS-CCS-2026-842',
            'Lun-Dom 08:00 - 19:00', '0134-0301-22-0098765432', v_id
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM comercio WHERE rif = 'J-50123987-6') THEN
        CALL sp_registrar_comercio(
            'Clave2026*', 'J-50123987-6', 'Posada y Heladería Mucuchíes S.R.L.',
            'Hospedaje y Gastronomía', 50, 'PS-MER-2026-305',
            'Lun-Dom 07:30 - 20:00', '0105-0044-11-0055443322', v_id
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM comercio WHERE rif = 'J-41876543-2') THEN
        CALL sp_registrar_comercio(
            'Clave2026*', 'J-41876543-2', 'Artesanías Casco Histórico de Coro C.A.',
            'Artesanía y Servicios Turísticos', 30, 'PS-FAL-2026-114',
            'Mar-Dom 09:00 - 17:30', '0114-0178-99-0011223344', v_id
        );
    END IF;

    -- 2.4 Instituciones públicas patrimoniales (3: nacional, estatal, municipal)
    IF NOT EXISTS (SELECT 1 FROM institucion WHERE rif = 'G-20001122-3') THEN
        CALL sp_registrar_institucion(
            'Clave2026*', 'G-20001122-3', 'Instituto de Patrimonio Cultural (IPC)',
            'nacional', 'Dra. Sofía Bolívar', 'Decreto-IPC-1993-01', v_id
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM institucion WHERE rif = 'G-20004455-9') THEN
        CALL sp_registrar_institucion(
            'Clave2026*', 'G-20004455-9', 'Fundación Turismo Municipio Libertador',
            'municipal', 'Ing. Rafael Urdaneta', 'Ord-Turismo-CCS-2024', v_id
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM institucion WHERE rif = 'G-20007788-1') THEN
        CALL sp_registrar_institucion(
            'Clave2026*', 'G-20007788-1', 'Corporación de Turismo del Estado Falcón (CORPOTULIPA)',
            'estatal', 'Lcdo. Ernesto Lugo', 'Decreto-Est-FAL-2025-09', v_id
        );
    END IF;

    -- ========================================================================
    -- 3. HITOS TURÍSTICOS (16 HITOS EN LOS 4 ESTADOS OPERATIVOS, FK id_parroquia)
    -- ========================================================================
    -- Sucre / Bermúdez / Santa Catalina
    SELECT p.id_parroquia INTO v_id_par
    FROM parroquia p
    JOIN municipio m ON m.id_municipio = p.id_municipio
    JOIN estado e    ON e.id_estado = m.id_estado
    WHERE e.nombre_estado = 'Sucre' AND m.nombre_municipio = 'Bermúdez' AND p.nombre_parroquia = 'Santa Catalina';

    IF NOT EXISTS (SELECT 1 FROM hito_turistico WHERE id_parroquia = v_id_par AND nombre_hito = 'Hacienda San José') THEN
        CALL sp_registrar_hito(
            v_id_par, 'Hacienda San José',
            'Disponible', '09:00 - 17:00', FALSE,
            'Hacienda cacaotera histórica de Paria con secaderos tradicionales, cata artesanal y sendero ecológico.',
            10.6600000, -63.2500000, 120.00,
            ARRAY['hito_turistico', 'hito_cultural', 'hito_natural']::VARCHAR(30)[], v_id
        );
    END IF;

    -- Sucre / Bermúdez / Santa Rosa
    SELECT p.id_parroquia INTO v_id_par
    FROM parroquia p JOIN municipio m ON m.id_municipio = p.id_municipio JOIN estado e ON e.id_estado = m.id_estado
    WHERE e.nombre_estado = 'Sucre' AND m.nombre_municipio = 'Bermúdez' AND p.nombre_parroquia = 'Santa Rosa';

    IF NOT EXISTS (SELECT 1 FROM hito_turistico WHERE id_parroquia = v_id_par AND nombre_hito = 'Casa del Cable Submarino') THEN
        CALL sp_registrar_hito(
            v_id_par, 'Casa del Cable Submarino',
            'Disponible', '09:00 - 16:30', FALSE,
            'Edificación histórica de Carúpano donde llegó el primer cable telegráfico submarino entre Venezuela y Europa.',
            10.6725000, -63.2468000, 15.00,
            ARRAY['hito_cultural', 'hito_turistico']::VARCHAR(30)[], v_id
        );
    END IF;

    -- Sucre / Sucre / Ayacucho
    SELECT p.id_parroquia INTO v_id_par
    FROM parroquia p JOIN municipio m ON m.id_municipio = p.id_municipio JOIN estado e ON e.id_estado = m.id_estado
    WHERE e.nombre_estado = 'Sucre' AND m.nombre_municipio = 'Sucre' AND p.nombre_parroquia = 'Ayacucho';

    IF NOT EXISTS (SELECT 1 FROM hito_turistico WHERE id_parroquia = v_id_par AND nombre_hito = 'Castillo San Antonio de la Eminencia') THEN
        CALL sp_registrar_hito(
            v_id_par, 'Castillo San Antonio de la Eminencia',
            'Disponible', '08:30 - 17:00', FALSE,
            'Fortaleza colonial del siglo XVII que domina la ciudad de Cumaná y el golfo de Cariaco.',
            10.4619000, -64.1753000, 48.00,
            ARRAY['hito_cultural', 'hito_turistico']::VARCHAR(30)[], v_id
        );
    END IF;

    -- Distrito Capital / Libertador / Catedral
    SELECT p.id_parroquia INTO v_id_par
    FROM parroquia p JOIN municipio m ON m.id_municipio = p.id_municipio JOIN estado e ON e.id_estado = m.id_estado
    WHERE e.nombre_estado = 'Distrito Capital' AND m.nombre_municipio = 'Libertador' AND p.nombre_parroquia = 'Catedral';

    IF NOT EXISTS (SELECT 1 FROM hito_turistico WHERE id_parroquia = v_id_par AND nombre_hito = 'Casa Natal del Libertador') THEN
        CALL sp_registrar_hito(
            v_id_par, 'Casa Natal del Libertador',
            'Disponible', '09:00 - 16:00', FALSE,
            'Casona colonial del siglo XVII donde nació Simón Bolívar; conserva murales de Tito Salas y piezas de época.',
            10.5031000, -66.9136000, 900.00,
            ARRAY['hito_cultural', 'hito_turistico']::VARCHAR(30)[], v_id
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM hito_turistico WHERE id_parroquia = v_id_par AND nombre_hito = 'Museo Bolivariano') THEN
        CALL sp_registrar_hito(
            v_id_par, 'Museo Bolivariano',
            'En restauración', '09:00 - 16:00', FALSE,
            'Museo contiguo a la Casa Natal con documentos originales de la época independentista y objetos históricos.',
            10.5028000, -66.9138000, 902.00,
            ARRAY['hito_cultural']::VARCHAR(30)[], v_id
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM hito_turistico WHERE id_parroquia = v_id_par AND nombre_hito = 'Plaza Bolívar de Caracas') THEN
        CALL sp_registrar_hito(
            v_id_par, 'Plaza Bolívar de Caracas',
            'Disponible', NULL, TRUE,
            'Plaza mayor fundacional rodeada por la Catedral, Casa Amarilla y Palacio de Gobierno del Distrito Capital.',
            10.5061000, -66.9146000, 905.00,
            ARRAY['hito_turistico', 'hito_cultural']::VARCHAR(30)[], v_id
        );
    END IF;

    -- Mismo punto geográfico 3D en distinto nivel/espacio para demostrar Regla 4.2.23
    IF NOT EXISTS (SELECT 1 FROM hito_turistico WHERE id_parroquia = v_id_par AND nombre_hito = 'Mirador Histórico Plaza Bolívar') THEN
        CALL sp_registrar_hito(
            v_id_par, 'Mirador Histórico Plaza Bolívar',
            'Disponible', NULL, TRUE,
            'Punto panorámico elevado ubicado en la misma coordenada central de Plaza Bolívar con vista 360 del casco.',
            10.5061000, -66.9146000, 905.00,
            ARRAY['hito_turistico']::VARCHAR(30)[], v_id
        );
    END IF;

    -- Distrito Capital / Libertador / Altagracia
    SELECT p.id_parroquia INTO v_id_par
    FROM parroquia p JOIN municipio m ON m.id_municipio = p.id_municipio JOIN estado e ON e.id_estado = m.id_estado
    WHERE e.nombre_estado = 'Distrito Capital' AND m.nombre_municipio = 'Libertador' AND p.nombre_parroquia = 'Altagracia';

    IF NOT EXISTS (SELECT 1 FROM hito_turistico WHERE id_parroquia = v_id_par AND nombre_hito = 'Panteón Nacional') THEN
        CALL sp_registrar_hito(
            v_id_par, 'Panteón Nacional',
            'Disponible', '09:00 - 16:00', FALSE,
            'Monumento neoclásico que resguarda los restos de los próceres de la independencia venezolana.',
            10.5122000, -66.9152000, 935.00,
            ARRAY['hito_cultural', 'hito_turistico']::VARCHAR(30)[], v_id
        );
    END IF;

    -- Distrito Capital / Libertador / Santa Teresa
    SELECT p.id_parroquia INTO v_id_par
    FROM parroquia p JOIN municipio m ON m.id_municipio = p.id_municipio JOIN estado e ON e.id_estado = m.id_estado
    WHERE e.nombre_estado = 'Distrito Capital' AND m.nombre_municipio = 'Libertador' AND p.nombre_parroquia = 'Santa Teresa';

    IF NOT EXISTS (SELECT 1 FROM hito_turistico WHERE id_parroquia = v_id_par AND nombre_hito = 'Teatro Municipal de Caracas') THEN
        CALL sp_registrar_hito(
            v_id_par, 'Teatro Municipal de Caracas',
            'Disponible', '10:00 - 17:00', FALSE,
            'Inaugurado en 1881, joya arquitectónica neobarroca para ópera, sinfónica y visitas guiadas.',
            10.5015000, -66.9178000, 892.00,
            ARRAY['hito_cultural']::VARCHAR(30)[], v_id
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM hito_turistico WHERE id_parroquia = v_id_par AND nombre_hito = 'Teatro Nacional') THEN
        CALL sp_registrar_hito(
            v_id_par, 'Teatro Nacional',
            'Clausurado temporalmente', '10:00 - 17:00', FALSE,
            'Edificio cultural de 1905 diseñado por Alejandro Chataing con esculturas de Lorenzo González.',
            10.5019000, -66.9132000, 895.00,
            ARRAY['hito_cultural', 'hito_turistico']::VARCHAR(30)[], v_id
        );
    END IF;

    -- Distrito Capital / Libertador / Candelaria
    SELECT p.id_parroquia INTO v_id_par
    FROM parroquia p JOIN municipio m ON m.id_municipio = p.id_municipio JOIN estado e ON e.id_estado = m.id_estado
    WHERE e.nombre_estado = 'Distrito Capital' AND m.nombre_municipio = 'Libertador' AND p.nombre_parroquia = 'Candelaria';

    IF NOT EXISTS (SELECT 1 FROM hito_turistico WHERE id_parroquia = v_id_par AND nombre_hito = 'Antiguo Tranvía de La Candelaria') THEN
        CALL sp_registrar_hito(
            v_id_par, 'Antiguo Tranvía de La Candelaria',
            'Cerrado permanentemente', NULL, TRUE,
            'Vestigio patrimonial urbano de la antigua estación de tranvías del este caraqueño.',
            10.5049000, -66.9041000, 908.00,
            ARRAY['hito_cultural']::VARCHAR(30)[], v_id
        );
    END IF;

    -- Miranda / Chacao / Chacao
    SELECT p.id_parroquia INTO v_id_par
    FROM parroquia p JOIN municipio m ON m.id_municipio = p.id_municipio JOIN estado e ON e.id_estado = m.id_estado
    WHERE e.nombre_estado = 'Miranda' AND m.nombre_municipio = 'Chacao' AND p.nombre_parroquia = 'Chacao';

    IF NOT EXISTS (SELECT 1 FROM hito_turistico WHERE id_parroquia = v_id_par AND nombre_hito = 'Parque Nacional Waraira Repano (Sabas Nieves)') THEN
        CALL sp_registrar_hito(
            v_id_par, 'Parque Nacional Waraira Repano (Sabas Nieves)',
            'Disponible', '06:00 - 18:00', FALSE,
            'Acceso principal de senderismo en la vertiente sur del cerro El Ávila con miradores naturales hacia el valle.',
            10.5174000, -66.8511000, 1340.00,
            ARRAY['hito_natural', 'hito_turistico']::VARCHAR(30)[], v_id
        );
    END IF;

    -- Mérida / Libertador / Arias
    SELECT p.id_parroquia INTO v_id_par
    FROM parroquia p JOIN municipio m ON m.id_municipio = p.id_municipio JOIN estado e ON e.id_estado = m.id_estado
    WHERE e.nombre_estado = 'Mérida' AND m.nombre_municipio = 'Libertador' AND p.nombre_parroquia = 'Arias';

    IF NOT EXISTS (SELECT 1 FROM hito_turistico WHERE id_parroquia = v_id_par AND nombre_hito = 'Estación Barinitas (Teleférico Mukumbarí)') THEN
        CALL sp_registrar_hito(
            v_id_par, 'Estación Barinitas (Teleférico Mukumbarí)',
            'Disponible', '08:00 - 16:00', FALSE,
            'Estación base del sistema teleférico más alto y largo del mundo hacia el Pico Espejo.',
            8.5912000, -71.1394000, 1577.00,
            ARRAY['hito_turistico', 'hito_natural']::VARCHAR(30)[], v_id
        );
    END IF;

    -- Falcón / Miranda / Santa Ana
    SELECT p.id_parroquia INTO v_id_par
    FROM parroquia p JOIN municipio m ON m.id_municipio = p.id_municipio JOIN estado e ON e.id_estado = m.id_estado
    WHERE e.nombre_estado = 'Falcón' AND m.nombre_municipio = 'Miranda' AND p.nombre_parroquia = 'Santa Ana';

    IF NOT EXISTS (SELECT 1 FROM hito_turistico WHERE id_parroquia = v_id_par AND nombre_hito = 'Casa de las Ventanas de Hierro') THEN
        CALL sp_registrar_hito(
            v_id_par, 'Casa de las Ventanas de Hierro',
            'Disponible', '09:00 - 17:00', FALSE,
            'Emblemática casona colonial de Santa Ana de Coro, Patrimonio Cultural de la Humanidad UNESCO.',
            11.4095000, -69.6791000, 17.00,
            ARRAY['hito_cultural', 'hito_turistico']::VARCHAR(30)[], v_id
        );
    END IF;

    -- Falcón / Silva / Tucacas
    SELECT p.id_parroquia INTO v_id_par
    FROM parroquia p JOIN municipio m ON m.id_municipio = p.id_municipio JOIN estado e ON e.id_estado = m.id_estado
    WHERE e.nombre_estado = 'Falcón' AND m.nombre_municipio = 'Silva' AND p.nombre_parroquia = 'Tucacas';

    IF NOT EXISTS (SELECT 1 FROM hito_turistico WHERE id_parroquia = v_id_par AND nombre_hito = 'Cayo Sombrero (Parque Nacional Morrocoy)') THEN
        CALL sp_registrar_hito(
            v_id_par, 'Cayo Sombrero (Parque Nacional Morrocoy)',
            'Disponible', '07:00 - 17:00', FALSE,
            'Isla coralina de aguas cristalinas, palmeras y arrecifes en el Parque Nacional Morrocoy.',
            10.8819000, -68.2116000, 2.00,
            ARRAY['hito_natural', 'hito_turistico']::VARCHAR(30)[], v_id
        );
    END IF;

    -- Bolívar / Angostura del Orinoco / Catedral
    SELECT p.id_parroquia INTO v_id_par
    FROM parroquia p JOIN municipio m ON m.id_municipio = p.id_municipio JOIN estado e ON e.id_estado = m.id_estado
    WHERE e.nombre_estado = 'Bolívar' AND m.nombre_municipio = 'Angostura del Orinoco' AND p.nombre_parroquia = 'Catedral';

    IF NOT EXISTS (SELECT 1 FROM hito_turistico WHERE id_parroquia = v_id_par AND nombre_hito = 'Casa del Congreso de Angostura') THEN
        CALL sp_registrar_hito(
            v_id_par, 'Casa del Congreso de Angostura',
            'Disponible', '08:30 - 16:30', FALSE,
            'Sede histórica donde el Libertador pronunció el Discurso de Angostura en febrero de 1819.',
            8.1449000, -63.5494000, 54.00,
            ARRAY['hito_cultural', 'hito_turistico']::VARCHAR(30)[], v_id
        );
    END IF;

    -- ========================================================================
    -- 4. CREDENCIALES DIGITALES (15 REGISTROS POR id_hito, id_comercio, id_guia)
    --    5 emitidas futuras, 3 emitidas expiradas, 4 canjeadas, 2 canceladas, 1 vencida
    -- ========================================================================
    IF NOT EXISTS (SELECT 1 FROM credencial_digital) THEN
        -- 1. Emitida futura (Hacienda San José)
        INSERT INTO credencial_digital (id_visitante, id_hito, fecha_hora_visita, monto_abonado, cant_beneficiarios, estado)
        VALUES (
            (SELECT id_usuario FROM visitante WHERE doc_tipo = 'cedula' AND doc_numero = '18450921'),
            (SELECT id_hito FROM hito_turistico WHERE nombre_hito = 'Hacienda San José'),
            '2026-12-15 10:00:00', 120.00, 2, 'emitido'
        );

        -- 2. Canjeada por Comercio J-30112233-4 dentro de horario (09:00-17:00)
        INSERT INTO credencial_digital (id_visitante, id_hito, fecha_hora_visita, monto_abonado, cant_beneficiarios, estado)
        VALUES (
            (SELECT id_usuario FROM visitante WHERE doc_tipo = 'cedula' AND doc_numero = '22310489'),
            (SELECT id_hito FROM hito_turistico WHERE nombre_hito = 'Hacienda San José'),
            '2026-12-10 11:30:00', 60.00, 1, 'emitido'
        ) RETURNING cod_verificacion INTO v_cod;
        SELECT id_usuario INTO v_id FROM comercio WHERE rif = 'J-30112233-4';
        CALL sp_canjear_credencial(v_cod, v_id, NULL);

        -- 3. Canjeada por Guía RTN-4892 / LIC-204910
        INSERT INTO credencial_digital (id_visitante, id_hito, fecha_hora_visita, monto_abonado, cant_beneficiarios, estado)
        VALUES (
            (SELECT id_usuario FROM visitante WHERE doc_tipo = 'pasaporte' AND doc_numero = '994021801'),
            (SELECT id_hito FROM hito_turistico WHERE nombre_hito = 'Parque Nacional Waraira Repano (Sabas Nieves)'),
            '2026-12-12 09:30:00', 90.00, 2, 'emitido'
        ) RETURNING cod_verificacion INTO v_cod;
        SELECT id_usuario INTO v_id FROM guia WHERE nro_rtn = 'RTN-4892' AND cod_licencia = 'LIC-204910';
        CALL sp_canjear_credencial(v_cod, NULL, v_id);

        -- 4. Emitida futura (Teatro Municipal)
        INSERT INTO credencial_digital (id_visitante, id_hito, fecha_hora_visita, monto_abonado, cant_beneficiarios, estado)
        VALUES (
            (SELECT id_usuario FROM visitante WHERE doc_tipo = 'cedula' AND doc_numero = '26901234'),
            (SELECT id_hito FROM hito_turistico WHERE nombre_hito = 'Teatro Municipal de Caracas'),
            '2026-12-20 14:00:00', 100.00, 2, 'emitido'
        );

        -- 5. Emitida expirada #1 (lista para sp_vencer_credenciales_con_cursor)
        INSERT INTO credencial_digital (id_visitante, id_hito, fecha_hora_visita, monto_abonado, cant_beneficiarios, estado)
        VALUES (
            (SELECT id_usuario FROM visitante WHERE doc_tipo = 'cedula' AND doc_numero = '15778899'),
            (SELECT id_hito FROM hito_turistico WHERE nombre_hito = 'Casa Natal del Libertador'),
            '2026-11-10 10:00:00', 50.00, 1, 'emitido'
        );

        -- 6. Cancelada #1
        INSERT INTO credencial_digital (id_visitante, id_hito, fecha_hora_visita, monto_abonado, cant_beneficiarios, estado)
        VALUES (
            (SELECT id_usuario FROM visitante WHERE doc_tipo = 'cedula' AND doc_numero = '18450921'),
            (SELECT id_hito FROM hito_turistico WHERE nombre_hito = 'Panteón Nacional'),
            '2026-12-18 11:00:00', 0.00, 3, 'emitido'
        ) RETURNING cod_verificacion INTO v_cod;
        UPDATE credencial_digital SET estado = 'cancelado' WHERE cod_verificacion = v_cod;

        -- 7. Emitida futura (Estación Barinitas)
        INSERT INTO credencial_digital (id_visitante, id_hito, fecha_hora_visita, monto_abonado, cant_beneficiarios, estado)
        VALUES (
            (SELECT id_usuario FROM visitante WHERE doc_tipo = 'cedula' AND doc_numero = '19884512'),
            (SELECT id_hito FROM hito_turistico WHERE nombre_hito = 'Estación Barinitas (Teleférico Mukumbarí)'),
            '2026-12-22 09:00:00', 240.00, 4, 'emitido'
        );

        -- 8. Emitida futura (Cayo Sombrero)
        INSERT INTO credencial_digital (id_visitante, id_hito, fecha_hora_visita, monto_abonado, cant_beneficiarios, estado)
        VALUES (
            (SELECT id_usuario FROM visitante WHERE doc_tipo = 'pasaporte' AND doc_numero = '99402102'),
            (SELECT id_hito FROM hito_turistico WHERE nombre_hito = 'Cayo Sombrero (Parque Nacional Morrocoy)'),
            '2026-12-27 10:30:00', 180.00, 3, 'emitido'
        );

        -- 9. Emitida futura (Casa del Congreso de Angostura)
        INSERT INTO credencial_digital (id_visitante, id_hito, fecha_hora_visita, monto_abonado, cant_beneficiarios, estado)
        VALUES (
            (SELECT id_usuario FROM visitante WHERE doc_tipo = 'cedula' AND doc_numero = '82345120'),
            (SELECT id_hito FROM hito_turistico WHERE nombre_hito = 'Casa del Congreso de Angostura'),
            '2026-12-29 10:00:00', 40.00, 2, 'emitido'
        );

        -- 10. Canjeada por Comercio J-40998877-1 (Casa Natal del Libertador)
        INSERT INTO credencial_digital (id_visitante, id_hito, fecha_hora_visita, monto_abonado, cant_beneficiarios, estado)
        VALUES (
            (SELECT id_usuario FROM visitante WHERE doc_tipo = 'cedula' AND doc_numero = '19884512'),
            (SELECT id_hito FROM hito_turistico WHERE nombre_hito = 'Casa Natal del Libertador'),
            '2026-12-11 10:30:00', 80.00, 2, 'emitido'
        ) RETURNING cod_verificacion INTO v_cod;
        SELECT id_usuario INTO v_id FROM comercio WHERE rif = 'J-40998877-1';
        CALL sp_canjear_credencial(v_cod, v_id, NULL);

        -- 11. Canjeada por Guía RTN-6204 / LIC-44901 (Casa de las Ventanas de Hierro)
        INSERT INTO credencial_digital (id_visitante, id_hito, fecha_hora_visita, monto_abonado, cant_beneficiarios, estado)
        VALUES (
            (SELECT id_usuario FROM visitante WHERE doc_tipo = 'pasaporte' AND doc_numero = '99402102'),
            (SELECT id_hito FROM hito_turistico WHERE nombre_hito = 'Casa de las Ventanas de Hierro'),
            '2026-12-14 14:30:00', 75.00, 2, 'emitido'
        ) RETURNING cod_verificacion INTO v_cod;
        SELECT id_usuario INTO v_id FROM guia WHERE nro_rtn = 'RTN-6204' AND cod_licencia = 'LIC-44901';
        CALL sp_canjear_credencial(v_cod, NULL, v_id);

        -- 12. Emitida expirada #2 (lista para sp_vencer_credenciales_con_cursor)
        INSERT INTO credencial_digital (id_visitante, id_hito, fecha_hora_visita, monto_abonado, cant_beneficiarios, estado)
        VALUES (
            (SELECT id_usuario FROM visitante WHERE doc_tipo = 'cedula' AND doc_numero = '22310489'),
            (SELECT id_hito FROM hito_turistico WHERE nombre_hito = 'Castillo San Antonio de la Eminencia'),
            '2026-11-05 11:00:00', 45.00, 1, 'emitido'
        );

        -- 13. Emitida expirada #3 (lista para sp_vencer_credenciales_con_cursor)
        INSERT INTO credencial_digital (id_visitante, id_hito, fecha_hora_visita, monto_abonado, cant_beneficiarios, estado)
        VALUES (
            (SELECT id_usuario FROM visitante WHERE doc_tipo = 'pasaporte' AND doc_numero = '994021801'),
            (SELECT id_hito FROM hito_turistico WHERE nombre_hito = 'Casa del Cable Submarino'),
            '2026-11-15 15:00:00', 60.00, 2, 'emitido'
        );

        -- 14. Cancelada #2
        INSERT INTO credencial_digital (id_visitante, id_hito, fecha_hora_visita, monto_abonado, cant_beneficiarios, estado)
        VALUES (
            (SELECT id_usuario FROM visitante WHERE doc_tipo = 'cedula' AND doc_numero = '82345120'),
            (SELECT id_hito FROM hito_turistico WHERE nombre_hito = 'Estación Barinitas (Teleférico Mukumbarí)'),
            '2026-12-28 12:00:00', 110.00, 2, 'emitido'
        ) RETURNING cod_verificacion INTO v_cod;
        UPDATE credencial_digital SET estado = 'cancelado' WHERE cod_verificacion = v_cod;

        -- 15. Vencida #1
        INSERT INTO credencial_digital (id_visitante, id_hito, fecha_hora_visita, monto_abonado, cant_beneficiarios, estado)
        VALUES (
            (SELECT id_usuario FROM visitante WHERE doc_tipo = 'cedula' AND doc_numero = '26901234'),
            (SELECT id_hito FROM hito_turistico WHERE nombre_hito = 'Plaza Bolívar de Caracas'),
            '2026-10-20 10:00:00', 30.00, 1, 'emitido'
        ) RETURNING cod_verificacion INTO v_cod;
        UPDATE credencial_digital SET estado = 'vencido' WHERE cod_verificacion = v_cod;
    END IF;
END $$;
