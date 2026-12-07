import './styles/rutasPromociones.css';
import IncidenciasPage from './pages/IncidenciasPage.jsx';
import PromocionesPage from './pages/PromocionesPage.jsx';
import RutasPage from './pages/RutasPage.jsx';

export const rutasPromocionesScreens = [
  { id: 'rutas', title: 'Creador de Rutas Dinámicas', component: RutasPage },
  { id: 'promociones', title: 'Promociones y Evaluaciones', component: PromocionesPage },
  { id: 'incidencias', title: 'Reporte de Incidencias en Ruta', component: IncidenciasPage },
];

export const rutasPromocionesBottomTabs = [
  { id: 'rutas', icon: 'route', label: 'Rutas' },
  { id: 'promociones', icon: 'store', label: 'Promos' },
  { id: 'incidencias', icon: 'alert', label: 'Alertas' },
];
