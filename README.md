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
│   ├── 02_vias_paradas_ra_itinerario.sql        # Vías, paradas, RA 3D, itinerarios, cursores y DCL
│   ├── 02_seed_y_pruebas_vias_paradas_ra.sql    # Datos de prueba + 7 pruebas automáticas del módulo 02
│   ├── 03_rutas_promociones_incidencias.sql     # Rutas, promos, evaluaciones, incidencias, auditoría, REP-03, REP-04
│   ├── 03_seed_y_pruebas_rutas_promociones.sql  # Datos de prueba + pruebas automáticas del módulo 03
│   └── 04_relaciones_cruzadas_rutas.sql         # Tablas puente ruta_via / ruta_parada, FKs cruzadas 04 y vista unificada REP-04
├── APP-BD/
│   ├── README.md
│   ├── CONTEXTO_COMPANEROS_EQUIPO_7.txt         # Guía de integración modular por integrante
│   ├── package.json                             # Orquestador concurrently (API :4000 + Vite :5173)
│   ├── database/
│   │   └── seed_datos_prueba.sql                # Seed idempotente )
│   ├── backend/
│   │   ├── .env.example
│   │   └── src/modules/                         # territorio-hitos/, vias-paradas-ra/, rutas-promociones/
│   └── frontend/
│       └── src/                                 # App React 19 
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

En comparación con el Modelo Entidad-Relación inicial, se aplicaron los siguientes ajustes organizados por integrante y módulo:

### Módulo de Mariana Alejandra Cabrera Cisneros (`01_territorio_usuarios_hitos.sql`)

| Cambio aplicado | En el ER Inicial | Implementación en PostgreSQL | Motivo del ajuste |
|---|---|---|---|
| **Corrección de cédula y pasaporte en `visitante`** | Dos atributos separados opcionales (`cedula` y `pasaporte`). | Par obligatorio `doc_tipo` (`'cedula' \| 'pasaporte'`) + `doc_numero` numérico, con `AK_visitante UNIQUE (doc_tipo, doc_numero)` y validación `EXP_visitante_R_1`. | Evita valores nulos mutuamente excluyentes y valida el formato exacto según el tipo de documento. |
| **`credencial_digital` como entidad fuerte** | Modelada como entidad débil. | Entidad fuerte con clave primaria propia `cod_verificacion VARCHAR(40)` autogenerada mediante `seq_credencial_cod` (`RV-000001`), referenciando a `visitante`, `hito_turistico` y validadores opcionales (`comercio` / `guia`). | Dota a cada credencial de identidad propia única e independiente para su emisión, ciclo de vida y validación QR. |
| **`hito_turistico` como entidad débil** | Entidad dependiente dentro de la jerarquía territorial. | Entidad dependiente de `parroquia` (`id_parroquia` obligatorio en `FK_hito_turistico_parroquia`), con unicidad por parroquia `AK_hito_turistico UNIQUE (id_parroquia, nombre_hito)` y clave subrogada `id_hito` (`seq_hito_id`) para sus FKs. | Refleja que su existencia e identidad territorial dependen directamente de la parroquia a la que pertenece. |

### Módulo de José Daniel Tadeo Flores Russo (`02_vias_paradas_ra_itinerario.sql`)

| Cambio aplicado | En el ER Inicial | Implementación en PostgreSQL | Motivo del ajuste |
|---|---|---|---|
| **Aplanamiento del atributo compuesto `tridimensionalidad` en `via`** | Entidad fuerte `Via` con el atributo compuesto `tridimensionalidad` (desnivel, escalinata, puente). | Tabla `via` (`PK` en `nombre_via`) con tres columnas booleanas atómicas: `tridim_desnivel`, `tridim_escalinata` y `tridim_puente`. | Garantiza la Primera Forma Normal (1FN) eliminando atributos compuestos y permite filtrar rutas o accesibilidad por estructura vial. |
| **Descomposición de atributos compuestos y código autogenerado en `parada_transporte`** | Entidad `Parada_transporte` asociada `(1,1)-(0,N)` a `Via`, con atributos compuestos de pasaje y vigilancia y sin autogeneración de código. | Tabla `parada_transporte` con `cod_terminal VARCHAR(40)` autogenerado (`'PT-000001'`) vía `sp_registrar_via_y_parada`, `FK` `nombre_via`, columnas atómicas (`pasaje_punto_venta`, `pasaje_taquilla_fisica`, `vig_punto_control`, `vig_presencia_permanente`) y restricciones `CHECK` (`chk_parada_tarifa_basica`, horarios y aforo). | Asegura atomicidad (1FN), estandariza el identificador único de terminal y valida en base de datos tarifas no negativas, aforo y horarios operativos. |
| **Materialización de la relación `N:M` `Cercana_A` en `hito_cercana_parada`** | Asociación muchos a muchos `Cercana_A` entre `Hito_turistico` y `Parada_transporte` con el atributo `distancia_metros`. | Tabla puente `hito_cercana_parada` con clave primaria compuesta por la referencia a `hito_turistico` y `cod_terminal`, más el atributo `distancia_metros > 0`. | Traduce la relación `N:M` al modelo relacional y permite registrar y consultar la distancia exacta entre cada parada y sus hitos cercanos. |
| **Geolocalización 3D y rangos angulares en `anclaje_geoespacial`** | Entidad débil `Anclaje_geoespacial` vinculada `(1,1)` a `Hito_turistico` mediante `Posee_anclaje`. | Tabla `anclaje_geoespacial` (`PK` en `id_recurso_3d`) con `FK` hacia `hito_turistico`, coordenadas 3D (`latitud`, `longitud`, `altitud`), orientación (`azimut`, `inclinacion`, `rotacion`), `CHECK` de rangos (`chk_anclaje_azimut`) y función `fn_obtener_anclajes_ra`. | Mantiene la integridad referencial con el hito turístico, restringe ángulos válidos (`azimut` en `[0, 360)`) y calcula proximidad euclidiana 3D (`REQ-VA-01`). |
| **Control temporal, inmutabilidad de estado y cursor en `itinerario`** | Entidad `Itinerario` asociada a `Visitante` con fechas de inicio/fin y estado del recorrido. | Tabla `itinerario` (`PK` en `cod_itinerario`, `FK` `id_visitante` → `visitante`), restricción `uk_itinerario_visitante_inicio UNIQUE (id_visitante, f_hora_inicio)`, `chk_itinerario_intervalo_temporal` (`f_hora_fin > f_hora_inicio`), trigger `trg_preparar_y_validar_itinerario` y cursor `sp_cancelar_itinerarios_vencidos_con_cursor`. | Evita itinerarios duplicados en un mismo inicio, bloquea intervalos inválidos, impide reabrir recorridos en estado `'Completado'` y cancela vencidos mediante `CURSOR FOR UPDATE`. |
| **Tabla puente secuencial `itinerario_visita_hito`** | Relación `N:M` `Visita_hito` entre `Itinerario` y `Hito_turistico`. | Tabla asociativa `itinerario_visita_hito` con `FK` hacia `itinerario` y `hito_turistico`, incorporando el atributo `orden_visita` y restricción de orden único por itinerario. | Resuelve la relación `N:M` en el modelo relacional y preserva la secuencia ordenada en la que el visitante recorre cada hito. |
| **Integridad referencial estricta sin `CASCADE`** | Asociaciones estructurales entre entidades fuertes, débiles y relaciones `N:M`. | Definición de todas las `FOREIGN KEY` sin cláusulas `ON UPDATE CASCADE` ni `ON DELETE CASCADE` (`NO ACTION`), complementadas con borrado controlado en `sp_eliminar_parada`. | Protege la trazabilidad histórica y evita eliminaciones o actualizaciones accidentales en cadena sobre vías, paradas, hitos e itinerarios. |

### Módulo de Kevin Eduardo Monasterio Tovar (`03_rutas_promociones_incidencias.sql` y `04_relaciones_cruzadas_rutas.sql`)

| Cambio aplicado | En el ER Inicial | Implementación en PostgreSQL | Motivo del ajuste |
|---|---|---|---|
| **Paso de `evaluacion`, `incidencia` y `experiencia_promocional` de débiles a fuertes** | Modeladas como entidades débiles dependientes de clave compuesta (ej. `evaluacion` dependía de `visitante`). | Cada una pasó a entidad fuerte con PK única propia por secuencia: `evaluacion.cod_resena` (`EV-000001`, con `id_visitante` como FK `NOT NULL`), `incidencia.nro_reporte` (`INC-000001`) y `experiencia_promocional.id_experiencia` (`seq_experiencia_id`). | Simplifica las referencias en reportes, auditoría y consultas directas sin arrastrar claves compuestas. |
| **Nueva tabla `ruta_categoria` y triggers diferidos** | Solo `Hito_turistico` poseía atributo multivaluado de categorías. | Se incorporó el atributo multivaluado `categoria` a `Ruta`, normalizado en `ruta_categoria(id_ruta, categoria)` con triggers `DEFERRABLE` (`trg_ruta_validar_completitud`, `trg_ruta_categoria_minimo` → `fn_verificar_ruta_completa()`). | Garantiza 1FN y exige al menos una categoría asociada por cada ruta en toda transacción. |
| **Nueva tabla `experiencia_hito` y triggers diferidos** | Faltaba conectar explícitamente promociones con los hitos incluidos. | Tabla asociativa `experiencia_hito(id_experiencia, id_hito)` (`PK_experiencia_hito`) con triggers `DEFERRABLE` (`trg_experiencia_min_hitos`, `trg_experiencia_hito_minimo` → `fn_verificar_experiencia_tiene_hitos()`). | Asegura participación obligatoria exigiendo mínimo 1 hito turístico asociado a cada experiencia promocional. |
| **`codigo_promocional` opcional y control operativo en `experiencia_promocional`** | Paquete promocional sin máquina de estados ni control de ocupación. | `codigo_promocional` pasó a ser anulable (`NULL` permitido, `UNIQUE` si se ingresa) y se añadieron `cupos_ocupados` y `estado` (`'vigente'`, `'vencida'`, `'cancelada'`). | Permite promociones sin código promocional obligatorio, control de canjes y vencimiento automático por cursor. |
| **XOR de 2 elementos y `tramo_via` en `incidencia`** | Línea directa de `Incidencia` con `Parada_transporte` (XOR de 3: Hito, Vía o Parada) y `Afecta_Via` sin detalle de tramo. | XOR de 2 en `EXP_incidencia_R_2` (solo Hito o Vía), añadiendo `tramo_via` junto a `nombre_via_afectada`; las paradas se bloquean indirectamente vía `trg_incidencia_bloquear_parada` en `04_relaciones_cruzadas_rutas.sql`. | Elimina redundancia directa con paradas, precisa el sector vial afectado y automatiza el bloqueo operativo de paradas en la vía. |


