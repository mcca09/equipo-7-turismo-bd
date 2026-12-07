import ReportePromocionesPage from './pages/ReportePromocionesPage.jsx';
import ReporteRutasIncidenciasPage from './pages/ReporteRutasIncidenciasPage.jsx';

export const rutasPromocionesReportScreens = [
  {
    id: 'rep-03',
    title: 'REP-03: Promociones',
    icon: 'pin',
    component: ReportePromocionesPage,
  },
  {
    id: 'rep-04',
    title: 'REP-04: Rutas e Incidencias',
    icon: 'landmark',
    component: ReporteRutasIncidenciasPage,
  },
];
