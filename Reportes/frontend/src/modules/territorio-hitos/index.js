import ReporteHitosPage from './pages/ReporteHitosPage.jsx';
import ReporteUsuariosPage from './pages/ReporteUsuariosPage.jsx';

export const territorioHitosReportScreens = [
  {
    id: 'rep-01',
    title: 'REP-01: Usuarios por Parroquia',
    icon: 'users',
    component: ReporteUsuariosPage,
  },
  {
    id: 'rep-02',
    title: 'REP-02: Hitos Turísticos',
    icon: 'landmark',
    component: ReporteHitosPage,
  },
];
