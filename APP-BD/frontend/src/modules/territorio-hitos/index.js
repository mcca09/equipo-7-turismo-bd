import CredencialQrPage from './pages/CredencialQrPage.jsx';
import CredencialesPage from './pages/CredencialesPage.jsx';
import HitoDetallePage from './pages/HitoDetallePage.jsx';
import HitosCatalogoPage from './pages/HitosCatalogoPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import TerritorioPage from './pages/TerritorioPage.jsx';

export const territorioHitosScreens = [
  { id: 'hitos', title: 'Catálogo de Hitos Turísticos', component: HitosCatalogoPage },
  { id: 'hito-detalle', title: 'Ficha del Hito Turístico', component: HitoDetallePage },
  { id: 'territorio', title: 'Territorio Nacional', component: TerritorioPage },
  { id: 'credenciales', title: 'Credenciales y Pases QR', component: CredencialesPage },
  { id: 'credencial-qr', title: 'Pase QR Digital', component: CredencialQrPage },
  { id: 'profile', title: 'Mi Perfil y Directorio', component: ProfilePage },
  { id: 'login', title: 'Iniciar Sesión', component: LoginPage },
  { id: 'register', title: 'Crear Cuenta', component: RegisterPage },
];

export const territorioHitosBottomTabs = [
  { id: 'hitos', icon: 'landmark', label: 'Hitos' },
  { id: 'territorio', icon: 'map', label: 'Territorio' },
  { id: 'credenciales', icon: 'ticket', label: 'Boletos' },
  { id: 'profile', icon: 'user', label: 'Perfil' },
];
