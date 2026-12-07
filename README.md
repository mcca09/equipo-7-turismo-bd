# RutasVenezuela — Equipo 7 (UCAB)

Plataforma turística, territorial y cultural desarrollada en **PostgreSQL 19 + Node.js (Express + `pg`) + React 19 (Vite)**.  
Integra el esquema relacional completo (**29 tablas**), la aplicación web móvil/escritorio (**APP-BD**) y el módulo independiente de reportes estratégicos (**Reportes**) de los tres integrantes del Equipo 7.

---

## Tabla de contenidos

1. [Integrantes y módulos](#integrantes-y-módulos)
2. [Estructura del repositorio](#estructura-del-repositorio)
3. [Requisitos previos](#requisitos-previos)
4. [Instalación y puesta en marcha desde cero](#instalación-y-puesta-en-marcha-desde-cero)
5. [Credenciales de prueba incluidas en el seed](#credenciales-de-prueba-incluidas-en-el-seed)
6. [Arquitectura de aplicaciones y reportes](#arquitectura-de-aplicaciones-y-reportes)
7. [Modificaciones respecto al Modelo ER Inicial](#modificaciones-respecto-al-modelo-er-inicial)
8. [Seguridad (DCL), auditoría e integridad referencial](#seguridad-dcl-auditoría-e-integridad-referencial)
9. [Checklist de Pull Request (`develop` → `main`)](#checklist-de-pull-request-develop--main)

---

## Integrantes y módulos

| Integrante | Responsabilidad | Scripts SQL | Módulos App / Reportes |
|---|---|---|---|
| **Mariana Alejandra Cabrera Cisneros** | Delimitación territorial (`estado`, `municipio`, `parroquia`), especialización de `usuario` (`visitante`, `guia`, `comercio`, `institucion`), `hito_turistico`, `hito_categoria`, `credencial_digital` y `auditoria_territorio_hitos`. | `SQL-Base-de-Datos/01_territorio_usuarios_hitos.sql`<br>`APP-BD/database/seed_datos_prueba.sql` | `territorio-hitos` (`Hitos`, `Territorio`, `Boletos`, `Perfil`), `REP-01`, `REP-02` |
| **José Daniel Tadeo Flores Russo** | Infraestructura vial (`via`), `parada_transporte`, proximidad `hito_cercana_parada`, Realidad Aumentada 3D (`anclaje_geoespacial`), `itinerario` e `itinerario_visita_hito`. | `SQL-Base-de-Datos/02_vias_paradas_ra_itinerario.sql`<br>`SQL-Base-de-Datos/02_seed_y_pruebas_vias_paradas_ra.sql` | `vias-paradas-ra` (`Paradas`, `RA 3D`, `Itinerarios`) |
| **Kevin Eduardo Monasterio Tovar** | `ruta`, `ruta_categoria`, `detalle_ruta_hito`, `ruta_guia`, `experiencia_promocional`, `experiencia_hito`, `evaluacion`, `incidencia`, `auditoria_rutas_promociones` y relaciones cruzadas (`ruta_via`, `ruta_parada`, FKs cruzadas y bloqueo de paradas). | `SQL-Base-de-Datos/03_rutas_promociones_incidencias.sql`<br>`SQL-Base-de-Datos/03_seed_y_pruebas_rutas_promociones.sql`<br>`SQL-Base-de-Datos/04_relaciones_cruzadas_rutas.sql` | `rutas-promociones` (`Rutas`, `Promos`, `Alertas`), `REP-03`, `REP-04` |

---

## Estructura del repositorio

```text
equipo-7-turismo-bd/
├── README.md
├── SQL-Base-de-Datos/
│   ├── 01_territorio_usuarios_hitos.sql         # Tablas base (11), roles DCL, triggers, SPs, vistas y cursores (REP-01, REP-02)
│   ├── 02_vias_paradas_ra_itinerario.sql        # Vías, paradas, RA 3D, itinerarios (6 tablas), cursores y DCL
│   ├── 02_seed_y_pruebas_vias_paradas_ra.sql    # Datos de prueba + 7 pruebas automáticas del módulo 02
│   ├── 03_rutas_promociones_incidencias.sql     # Rutas, promos, evaluaciones, incidencias, auditoría (9 tablas), REP-03, REP-04
│   ├── 03_seed_y_pruebas_rutas_promociones.sql  # Datos de prueba + 5 pruebas automáticas del módulo 03
│   └── 04_relaciones_cruzadas_rutas.sql         # Tablas puente ruta_via / ruta_parada, FKs cruzadas 04 y vista unificada REP-04
├── APP-BD/
│   ├── README.md
│   ├── CONTEXTO_COMPANEROS_EQUIPO_7.txt         # Guía de integración modular por integrante
│   ├── package.json                             # Orquestador concurrently (API :4000 + Vite :5173)
│   ├── database/
│   │   └── seed_datos_prueba.sql                # Seed idempotente (6 estados, 12 municipios, 18 parroquias, 20 usuarios, 16 hitos, 15 credenciales)
│   ├── backend/
│   │   ├── .env.example
│   │   └── src/modules/                         # territorio-hitos/, vias-paradas-ra/, rutas-promociones/
│   └── frontend/
│       └── src/                                 # App React 19 (10 pestañas móviles en grilla 5x2 y cabecera de 2 niveles en escritorio)
└── Reportes/
    ├── README.md
    ├── package.json                             # Orquestador concurrently (API :4100 + Vite :5174)
    ├── backend/
    │   ├── .env.example
    │   └── src/modules/                         # territorio-hitos/ (REP-01, REP-02) + rutas-promociones/ (REP-03, REP-04)
    └── frontend/
        └── src/                                 # Tableros estratégicos con filtros dinámicos, paginado, CSV y PDF
```

---

## Requisitos previos

1. **PostgreSQL 19** (con `psql` o pgAdmin 4 y acceso de superusuario `postgres`).
2. **Node.js LTS** (`v20+`, probado con `v26.14.0`) y `npm`.

---

## Instalación y puesta en marcha desde cero

### Paso 1 — Crear la base de datos y ejecutar los scripts SQL en orden estricto

Desde PostgreSQL (`psql` o Query Tool de pgAdmin 4), crear la base de datos `rutas_venezuela`:

```sql
CREATE DATABASE rutas_venezuela;
```

Luego ejecutar los **7 archivos SQL en el orden exacto** (los scripts `02_`, `03_` y `04_` dependen de `01_` y del seed territorial/usuarios; el usuario `usr_app_rutas` se crea automáticamente al ejecutar `01_`):

```bash
psql -U postgres -d rutas_venezuela -v ON_ERROR_STOP=1 -f SQL-Base-de-Datos/01_territorio_usuarios_hitos.sql
psql -U postgres -d rutas_venezuela -v ON_ERROR_STOP=1 -f APP-BD/database/seed_datos_prueba.sql
psql -U postgres -d rutas_venezuela -v ON_ERROR_STOP=1 -f SQL-Base-de-Datos/02_vias_paradas_ra_itinerario.sql
psql -U postgres -d rutas_venezuela -v ON_ERROR_STOP=1 -f SQL-Base-de-Datos/02_seed_y_pruebas_vias_paradas_ra.sql
psql -U postgres -d rutas_venezuela -v ON_ERROR_STOP=1 -f SQL-Base-de-Datos/03_rutas_promociones_incidencias.sql
psql -U postgres -d rutas_venezuela -v ON_ERROR_STOP=1 -f SQL-Base-de-Datos/03_seed_y_pruebas_rutas_promociones.sql
psql -U postgres -d rutas_venezuela -v ON_ERROR_STOP=1 -f SQL-Base-de-Datos/04_relaciones_cruzadas_rutas.sql
```

*(En PowerShell en Windows, definir primero `$env:PGPASSWORD="TU_CLAVE_POSTGRES"` si `psql` solicita contraseña).*

Al terminar correctamente tendrás **29 tablas** cargadas con el dataset base:
- `6` estados, `12` municipios, `18` parroquias, `20` usuarios (`8` visitantes, `5` guías, `4` comercios, `3` instituciones), `16` hitos turísticos, `15` credenciales digitales.
- `10` vías, `12` paradas de transporte, `11` anclajes RA 3D, `4` itinerarios.
- `5` rutas, `4` experiencias promocionales, `4` incidencias, `5` evaluaciones.

### Paso 2 — Configurar variables de entorno (`.env`)

1. **Backend de APP-BD:** copiar `APP-BD/backend/.env.example` a `APP-BD/backend/.env`:
   ```env
   PORT=4000
   DB_HOST=localhost
   DB_PORT=5432
   DB_NAME=rutas_venezuela
   DB_USER=usr_app_rutas
   DB_PASSWORD=RutasApp2026*
   AUTH_SECRET=cambia_este_secreto_hmac_para_entorno_local
   ```
2. **Backend de Reportes:** copiar `Reportes/backend/.env.example` a `Reportes/backend/.env`:
   ```env
   PORT=4100
   DB_HOST=localhost
   DB_PORT=5432
   DB_NAME=rutas_venezuela
   DB_USER=usr_app_rutas
   DB_PASSWORD=RutasApp2026*
   ```

*(Nota: la clave por defecto creada por `01_territorio_usuarios_hitos.sql` para la cuenta de aplicación `usr_app_rutas` es `RutasApp2026*`).*

### Paso 3 — Instalar dependencias y ejecutar **APP-BD**

En una terminal dentro de `APP-BD/`:

```bash
cd APP-BD
npm install
npm run setup
npm run dev
```

- **Frontend App Web/Móvil:** http://localhost:5173 (con proxy `/api` hacia `:4000`)
- **API Backend (`health`):** http://localhost:4000/api/health

### Paso 4 — Instalar dependencias y ejecutar **Reportes**

En otra terminal dentro de `Reportes/`:

```bash
cd Reportes
npm install
npm run setup
npm run dev
```

- **Frontend Reportes Estratégicos:** http://localhost:5174 (con proxy `/api` hacia `:4100`)
- **API Reportes (`health`):** http://localhost:4100/api/health

---

## Credenciales de prueba incluidas en el seed

Todas las cuentas de prueba creadas por `APP-BD/database/seed_datos_prueba.sql` usan la contraseña **`Clave2026*`**:

| Rol | Usuario ejemplo | Identificador para iniciar sesión | Contraseña |
|---|---|---|---|
| **Visitante (Cédula)** | Mariana Alejandra Rodríguez Pérez | `cedula: 18450921` (o `18450921`) | `Clave2026*` |
| **Visitante (Pasaporte)** | Elena Moretti Rossi | `pasaporte: 994021801` | `Clave2026*` |
| **Guía Turístico** | Prof. Lucía Hernández | `RTN-3105` (también `RTN-4892`) | `Clave2026*` |
| **Comercio Aliado** | Cacaos Paria C.A. | `J-30112233-4` | `Clave2026*` |
| **Institución Pública** | Instituto de Patrimonio Cultural (IPC) | `G-20001122-3` | `Clave2026*` |

*(También se crean en PostgreSQL cuentas de demostración por rol: `usr_visitante_demo` / `Visitante2026*`, `usr_guia_demo` / `Guia2026*`, `usr_comercio_demo` / `Comercio2026*` y `usr_institucion_demo` / `Institucion2026*`).*

---

## Arquitectura de aplicaciones y reportes

- **APP-BD (`http://localhost:5173`):**
  - Autenticación con token HMAC (`Authorization: Bearer ...`) y control de acceso por rol (**RBAC**).
  - Modo **Celular** (marco móvil con barra inferior de 10 accesos en grilla `5×2`) y modo **Ampliar** (cabecera de 2 niveles con los 10 botones agrupados y visibles sin recortes).
  - Módulos integrados:
    - *Territorio y Pases:* `Hitos`, `Territorio`, `Boletos` (emisión y canje QR), `Perfil` (y directorio por rol).
    - *Vías, Paradas y RA:* `Paradas` (vías, paradas y cercanía a hitos), `RA 3D` (anclajes con ID automático o manual + motor euclidiano `VA-01`), `Itinerarios` (creación, hitos visitados y cursor `FOR UPDATE` para vencidos).
    - *Rutas y Comunidad:* `Rutas` (creación fija/dinámica, recomendador `VA-03`), `Promos` (paquetes, canje de códigos, evaluaciones y Pasaporte Patrimonial), `Alertas` (incidencias preliminares/activas/resueltas, botón rápido SOS y bloqueo cruzado de paradas).
- **Reportes (`http://localhost:5174`):**
  - **REP-01 (`fn_reporte_usuarios_por_parroquia` / `fn_cursor_usuarios_por_parroquia` + `vw_resumen_global_actores`):** consolidado demográfico de actores por parroquia y resumen global en vivo.
  - **REP-02 (`fn_reporte_estado_hitos` / `fn_cursor_hitos_por_municipio`):** observatorio operativo de hitos por municipio, categorías, horarios y canjes de credenciales.
  - **REP-03 (`fn_reporte_promociones` / `fn_cursor_reporte_promociones`):** consolidado comercial de promociones, cupos, vigencia y ratings (soporta alternar consulta SQL / cursor `REFCURSOR`).
  - **REP-04 (`fn_reporte_rutas_incidencias` / `fn_cursor_reporte_rutas_incidencias`):** rutas e incidencias activas o históricas tanto sobre hitos (`detalle_ruta_hito`) como sobre vías (`ruta_via`).
  - Todos los reportes exportan a **CSV** e imprimen/exportan a **PDF**.

---

## Modificaciones respecto al Modelo ER Inicial

Para llevar el diagrama conceptual inicial (**ER - Turismo Grupo 7**) al esquema físico normalizado en PostgreSQL 19 (sin `CASCADE`, con secuencias explícitas y cumplimiento del modelo relacional Navathe), se aplicaron los siguientes cambios documentados:

### 1. Módulo Territorio, Usuarios, Hitos y Credenciales (`01_territorio_usuarios_hitos.sql`)

| Elemento | En el ER Inicial | Implementación final en PostgreSQL | Justificación técnica |
|---|---|---|---|
| **Jerarquía territorial (`estado`, `municipio`, `parroquia`) y `hito_turistico`** | Claves primarias naturales compuestas de hasta 4 atributos texto (`nombre_estado`, `nombre_municipio`, `nombre_parroquia`, `nombre_hito`). | Claves primarias subrogadas `INT` con secuencias (`seq_estado_id`, `seq_municipio_id`, `seq_parroquia_id`, `seq_hito_id`) + claves alternativas `UNIQUE` por nivel (`AK_municipio`, `AK_parroquia`, `AK_hito_turistico`). | Permite homónimos válidos entre jurisdicciones distintas (ej. Municipio Libertador en Distrito Capital y Mérida; Parroquia Catedral en DC y Bolívar) y simplifica todas las FKs del sistema. |
| **Herencia `usuario` → subclases** | `visitante` (`cedula`, `pasaporte`), `guia` (`nro_rtn`, `cod_licencia`), `comercio` (`rif`) e `institucion` (`rif`) con claves naturales heterogéneas. | Especialización total y disjunta unificada con `id_usuario INT PRIMARY KEY REFERENCES usuario(id_usuario)` en las 4 subclases, conservando los identificadores de negocio como claves `UNIQUE` (`AK_*`). | Mantiene consistencia física de la herencia y simplifica auditoría, sesiones e integridad referencial. |
| **Documento de `visitante`** | Dos atributos separados opcionales (`cedula` y `pasaporte`). | Par obligatorio `doc_tipo` (`'cedula' \| 'pasaporte'`) + `doc_numero` numérico, con `AK_visitante UNIQUE(doc_tipo, doc_numero)` y check `EXP_visitante_R_1`. | Elimina nulos mutuamente excluyentes y valida formato exacto según tipo de documento. |
| **Relación `Opera_En` (`Guia`–`Municipio`)** | Relación N:M o atributo textual `zona_asignada`. | FK directa `guia.id_municipio_zona INT NOT NULL REFERENCES municipio(id_municipio)`. | Garantiza integridad referencial contra el catálogo oficial de municipios y evita texto libre inconsistente. |
| **Atributo multivaluado `categoria` en `hito_turistico`** | Atributo multivaluado dentro de la entidad `Hito_turistico`. | Tabla normalizada `hito_categoria(id_hito, categoria)` + `CONSTRAINT TRIGGER DEFERRABLE` (`fn_verificar_categorias_hito()`). | Garantiza 1FN y exige entre 1 y 3 categorías válidas (`hito_turistico`, `hito_cultural`, `hito_natural`) en toda transacción. |
| **Existencia mínima territorial (Regla 4.2.2)** | Cardinalidad `(1,N)` conceptual en el ER. | `CONSTRAINT TRIGGER DEFERRABLE` en `estado` (mínimo 1 municipio) y en `municipio` (mínimo 1 parroquia). | Bloquea inserciones incompletas o eliminaciones que dejen un estado sin municipio o un municipio sin parroquia. |
| **Horario y acceso de `hito_turistico`** | Atributos simples `es_libre_acceso` y `horario_visita`. | Trigger `fn_validar_horario_hito()`: si `es_libre_acceso = TRUE` prohíbe definir horario; si es `FALSE` exige rango válido con apertura < cierre. | Impide configuraciones contradictorias en disponibilidad y emisión de credenciales. |
| **`credencial_digital`** | Entidad débil con atributos básicos de acceso y validación. | Secuencia `seq_credencial_cod` (`RV-000001`), exclusividad mutua al canjear entre `id_comercio` e `id_guia` (Regla 4.2.28), verificación de hito `'Disponible'` y dentro de horario (Regla 4.2.27), inmutabilidad tras canje/cancelación, cursor de vencimiento y bloqueo de borrado de hitos con credenciales en estado `'emitido'`. | Cumple el ciclo de vida transaccional completo en la BD sin depender de validaciones solo en frontend. |

### 2. Módulo Vías, Paradas, RA 3D e Itinerarios (`02_vias_paradas_ra_itinerario.sql`)

| Elemento | En el ER Inicial | Implementación final en PostgreSQL | Justificación técnica |
|---|---|---|---|
| **Atributo `tridimensionalidad` en `via`** | Atributo compuesto/genérico en `Via`. | Desagregado en 3 booleanos atómicos: `tridim_desnivel`, `tridim_escalinata`, `tridim_puente`. | Cumple 1FN y permite filtrar accesibilidad real de las vías. |
| **Atributos compuestos `Compra Pasaje` y `Vigilancia` en `parada_transporte`** | Grupos `Compra Pasaje` y `Vigilancia` sin descomponer en columnas. | Columnas booleanas explícitas (`pasaje_punto_venta`, `pasaje_taquilla_fisica`, `vig_punto_control`, `vig_presencia_permanente`), además de infraestructura (`tiene_techo`, `tiene_iluminacion`, `estacionamiento_vehiculos`, `resguardo_bicicletas`) y secuencia `seq_parada_cod` (`PT-000001`). | Permite consultas granulares y actualización controlada vía `sp_actualizar_parada`. |
| **Referencias a `hito_turistico` en `hito_cercana_parada`, `anclaje_geoespacial` e `itinerario_visita_hito`** | Apuntaban a clave compuesta de 4 columnas territoriales/nombre. | Alineadas por FK directa hacia `hito_turistico(id_hito)` al unificar el esquema con `01_`. | Mantiene 100% compatibilidad entre módulos e impide desincronización si cambia el nombre de un hito. |
| **`anclaje_geoespacial`** | Entidad débil ligada a `Hito_turistico`. | `PRIMARY KEY (id_recurso_3d, id_hito)` + `UNIQUE (id_recurso_3d)`, autogeneración `AR-000001` (`seq_anclaje_id`), validaciones de orientación/radio/escala (Regla 4.4.5) y motor de proximidad 3D (`fn_obtener_anclajes_ra` / `fn_cursor_anclajes_ra`). | Soporta tanto IDs manuales como autogenerados y búsquedas rápidas por código 3D o proximidad. |
| **`itinerario` e `itinerario_visita_hito`** | Entidad débil con rango horario y estado. | `PRIMARY KEY (cod_itinerario, id_visitante)` (`IT-000001`), check `f_hora_fin > f_hora_inicio` (Regla 4.4.4), bloqueo de reapertura de itinerarios `'Cancelado'` y procedimiento `CURSOR ... FOR UPDATE` para cancelar itinerarios vencidos. | Garantiza trazabilidad del recorrido del visitante y cierre automático de sesiones expiradas. |

### 3. Módulo Rutas, Promociones, Incidencias y Relaciones Cruzadas (`03_` y `04_`)

| Elemento | En el ER Inicial | Implementación final en PostgreSQL | Justificación técnica |
|---|---|---|---|
| **`ruta` y atributo multivaluado `categoria`** | `nombre_ruta` como identificador y atributo `categoria`. | `id_ruta INT PRIMARY KEY` (`seq_ruta_id`), `AK_ruta UNIQUE(id_municipio_origen, nombre_ruta)`, tabla `ruta_categoria(id_ruta, categoria)`, `detalle_ruta_hito` con continuidad `1..N` verificada por trigger (Regla 4.3.11) y `ruta_guia`. | Permite rutas con mismo nombre en municipios distintos, normaliza categorías (1FN) y valida continuidad de paradas. |
| **`experiencia_promocional` y `experiencia_hito`** | Entidad ligada a `Ruta`, `Comercio`/`Guia` y `Hito_turistico` (`Desarrollada_en`). | PK `id_experiencia` (`seq_experiencia_id`) + `AK_experiencia_promocional UNIQUE(titulo, f_activacion)`, columna nueva `estado` (`'vigente'`, `'vencida'`, `'cancelada'`), XOR/cobertura de creador (`id_comercio IS NOT NULL OR id_guia IS NOT NULL`) y tabla `experiencia_hito` obligatoria por `CONSTRAINT TRIGGER`. | Habilita expiración automática vía cursor `sp_vencer_promociones_con_cursor`, control estricto de cupos y cobertura exacta de hitos. |
| **`evaluacion` e `incidencia` (relaciones exclusivas XOR)** | Múltiples aristas opcionales (`Evalua_hito`/`Evalua_ruta` y `Afecta_Hito`/`Afecta_Via`). | Checks exclusivos `EXP_evaluacion_R_1` (solo hito **o** solo ruta) + exigencia de recorrido verificado (Regla 4.3.4); y `EXP_incidencia_R_2` (solo hito **o** solo vía) + máquina de estados `preliminar -> activo -> resuelto` (`EXP_incidencia_R_3`). | Evita registros huérfanos o ambiguos que apunten a ambos objetivos a la vez. |
| **Relaciones cruzadas `Transcurre`, `Afecta_Via` y `Corresponde_Ruta` (`04_relaciones_cruzadas_rutas.sql`)** | Modeladas directamente entre entidades en el ER único. | Implementadas en script puente `04_` tras cargar `02_` y `03_`: tablas `ruta_via` y `ruta_parada`, `FK_incidencia_via` (`incidencia.nombre_via_afectada -> via`), columna/FK `itinerario.id_ruta -> ruta` (Regla 4.4.2), trigger `trg_incidencia_bloquear_parada` (Regla 4.4.1) y `vw_reporte_rutas_incidencias` unificada con `ruta_via`. | Respeta la independencia modular en `01_`–`03_` y activa la integración cruzada completa al correr `04_`. |

### 4. Adiciones transversales no presentes en el ER conceptual
- **Auditoría en `JSONB`:** Se incorporaron `auditoria_territorio_hitos` (en `01_`, auditando sus 11 tablas) y `auditoria_rutas_promociones` (en `03_`, auditando rutas, promociones, evaluaciones e incidencias) usando `BIGINT` y excluyendo explícitamente `contrasena` en los registros de `usuario`.
- **Seguridad lógica (DCL):** Roles de negocio (`rol_visitante`, `rol_guia`, `rol_comercio`, `rol_institucion`, `rol_admin_territorio`) bajo principio de menor privilegio (`REVOKE ALL ... FROM PUBLIC`, prohibiendo `UPDATE`/`DELETE` sobre bitácoras de auditoría).
- **Índices y cursores explícitos:** Índices sobre columnas de filtro/geolocalización/búsqueda y uso combinado de consultas SQL optimizadas (`JOIN` / `EXISTS`) y cursores explícitos (`REFCURSOR` y `CURSOR FOR UPDATE`).

---

## Seguridad (DCL), auditoría e integridad referencial

- **Cero `ON DELETE CASCADE` / `ON UPDATE CASCADE`:** todas las eliminaciones validan dependencias activas por FK o triggers de negocio.
- **Sin subconsultas anidadas en `SELECT` o `FROM` en el módulo base (`01_`):** consultas construidas con `JOIN`s directos y filtros en `WHERE`.
- **Contraseñas protegidas:** longitud mínima de 8 caracteres validada por `DOM_usuario__contrasena` en BD y excluida de vistas públicas (`vw_perfil_usuarios`) y logs de auditoría.

---

## Checklist de Pull Request (`develop` → `main`)

- [x] Esquema unificado en `SQL-Base-de-Datos/` (`01_` a `04_`) libre de colisiones de tablas, secuencias, vistas o triggers entre módulos.
- [x] Todos los scripts ejecutados desde cero en PostgreSQL 19 (`rutas_venezuela`, 29 tablas, datos semilla completos).
- [x] `APP-BD` (`http://localhost:5173` / `:4000`) con los 3 módulos integrados, cabecera responsiva sin cortes de botones y validación RBAC verificada.
- [x] `Reportes` (`http://localhost:5174` / `:4100`) con `REP-01` a `REP-04` operativos, filtros por ID, exportación CSV y PDF.
- [x] Pruebas integrales E2E de BD, API y navegador aprobadas al 100% y base de datos limpia en estado semilla.
