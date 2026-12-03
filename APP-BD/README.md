# RutasVenezuela — Aplicación Web Móvil (Equipo 7)

Arquitectura modular en **React (Vite) + Node.js (Express + pg) + PostgreSQL 19**.

## Estructura de carpetas

```text
APP-BD/
├── database/
│   └── seed_datos_prueba.sql          # Datos de prueba realistas (módulo Mariana Cabrera)
├── backend/                           # API REST (puerto 4000)
│   └── src/
│       ├── config/db.js               # Conexión PostgreSQL (rutas_venezuela)
│       ├── utils/                     # Manejo de errores PostgreSQL y paginado/ordenamiento
│       └── modules/
│           ├── index.js               # Registro central de módulos por integrante
│           └── territorio-hitos/      # Módulo de Mariana Cabrera (territorio, usuarios, hitos, credenciales)
└── frontend/                          # App Web Móvil en React + Vite (puerto 5173)
    └── src/
        ├── styles/                    # Estilos mobile-first
        ├── shared/                    # Cliente HTTP, AuthContext, DataTable paginada, modales
        └── modules/
            ├── registry.js            # Registro modular de pantallas
            └── territorio-hitos/      # Pantallas de Mariana Cabrera
```

## Requisitos previos
1. **PostgreSQL 19** con la base de datos `rutas_venezuela` creada usando `SQL-Base-de-Datos/01_territorio_usuarios_hitos.sql`.
2. **Node.js LTS** (`v20+` o `v26`).

## Instalación y ejecución rápida

```bash
# 1. Instalar dependencias (raíz, backend y frontend)
npm install
npm run setup

# 2. (Opcional) Cargar datos de prueba en PostgreSQL
npm run seed

# 3. Levantar Backend + Frontend juntos
npm run dev
```

- **App móvil (navegador):** http://localhost:5173
- **API Backend:** http://localhost:4000/api/health
- **Desde el teléfono (misma red Wi-Fi):** usar la IP local que imprime Vite en consola (ej. `http://192.168.x.x:5173`).

> Para instrucciones detalladas de cómo José y Kevin deben agregar sus módulos sin conflictos, ver `CONTEXTO_COMPANEROS_EQUIPO_7.txt`.
