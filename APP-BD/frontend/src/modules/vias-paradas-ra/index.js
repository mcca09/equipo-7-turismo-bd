import ItinerarioPage from './pages/ItinerarioPage.jsx';
import ParadasPage from './pages/ParadasPage.jsx';
import VisorRaPage from './pages/VisorRaPage.jsx';

export const viasParadasRaScreens = [
  { id: 'paradas', title: 'Vías y Paradas de Transporte', component: ParadasPage },
  { id: 'visor-ra', title: 'Visor de Realidad Aumentada 3D', component: VisorRaPage },
  { id: 'itinerarios', title: 'Itinerarios de Visitantes', component: ItinerarioPage },
];

export const viasParadasRaBottomTabs = [
  { id: 'paradas', icon: 'map', label: 'Paradas' },
  { id: 'visor-ra', icon: 'search', label: 'RA 3D' },
  { id: 'itinerarios', icon: 'ticket', label: 'Itinerarios' },
];