# Reportes Estratégicos — RutasVenezuela (Equipo 7 - UCAB)

Aplicación web independiente de reportes conectada en tiempo real a PostgreSQL (`rutas_venezuela`) usando React 19 (Vite) + Node.js (`express` + `pg`).

## Reportes del Módulo Territorio, Usuarios e Hitos (Mariana Cabrera)

- **REP-01: Reporte de Usuarios por Parroquia**
  - Filtros dependientes por `Estado`, `Municipio` y `Parroquia` + búsqueda avanzada, ordenamiento dinámico por columnas y paginado.
  - Consulta directa a `fn_reporte_usuarios_por_parroquia` y al cursor explícito `REFCURSOR` `fn_cursor_usuarios_por_parroquia`.
  - Muestra también los totales globales reales desde `vw_resumen_global_actores`.
  - Exportación a **CSV** e impresión / exportación a **PDF**.

- **REP-02: Reporte de Hitos Turísticos (Estado Operativo por Municipio)**
  - Filtros por `Estado`, `Municipio`, `Estado Operativo` y `Categoría` + búsqueda avanzada, ordenamiento dinámico por columnas y paginado.
  - Consulta directa a `fn_reporte_estado_hitos` y al cursor explícito `REFCURSOR` `fn_cursor_hitos_por_municipio`.
  - Ficha técnica rápida al hacer clic en cualquier hito (`vw_ficha_tecnica_hitos`).
  - Exportación a **CSV** e impresión / exportación a **PDF**.

## Cómo ejecutar en local

1. Asegúrate de tener ejecutado `SQL-Base-de-Datos/01_territorio_usuarios_hitos.sql` y los datos de prueba en PostgreSQL (`rutas_venezuela`).
2. Copia `Reportes/backend/.env.example` a `Reportes/backend/.env` (por defecto usa `PORT=4100` y `DB_USER=usr_app_rutas`).
3. Desde la carpeta `Reportes/`:

```bash
npm install
npm run setup
npm run dev
```

- API de Reportes: `http://localhost:4100/api/health`
- Web de Reportes: `http://localhost:5174`

## Integración con otros integrantes (José y Kevin)

- Backend: crear módulo propio en `Reportes/backend/src/modules/<modulo>/` y registrarlo en `Reportes/backend/src/modules/index.js`.
- Frontend: crear pantallas en `Reportes/frontend/src/modules/<modulo>/` y registrarlas en `Reportes/frontend/src/modules/registry.js`.
