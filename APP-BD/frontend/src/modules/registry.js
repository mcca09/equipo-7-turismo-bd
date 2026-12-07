import {
  territorioHitosBottomTabs,
  territorioHitosScreens,
} from './territorio-hitos/index.js';
import {
  viasParadasRaBottomTabs,
  viasParadasRaScreens,
} from './vias-paradas-ra/index.js';
import {
  rutasPromocionesBottomTabs,
  rutasPromocionesScreens,
} from './rutas-promociones/index.js';

// ============================================================================
// REGISTRO CENTRAL DE PANTALLAS POR INTEGRANTE (EQUIPO 7)
// Para evitar conflictos en GitHub, José y Kevin solo crean su carpeta dentro
// de `src/modules/` e importan aquí sus pantallas y pestañas.
// ============================================================================
export const ALL_SCREENS = [
  ...territorioHitosScreens,
  ...viasParadasRaScreens,    // <-- Módulo de José Flores
  ...rutasPromocionesScreens, // <-- Módulo de Kevin Monasterio
];

export const BOTTOM_TABS = [
  ...territorioHitosBottomTabs,
  ...viasParadasRaBottomTabs,
  ...rutasPromocionesBottomTabs,
];