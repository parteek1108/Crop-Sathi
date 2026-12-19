import { useEffect } from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Link,
  NavLink,
  useLocation,
} from 'react-router-dom';
import { Languages, CircleUserRound, House, Store, CloudSun, Tractor } from 'lucide-react';
import { AuthProvider } from './context/AuthContext';
import { useAuth } from './context/useAuth';
import Home from './pages/Home';
import Login from './pages/Login';
import FarmerProfile from './pages/FarmerProfile';
import CropAdvisory from './pages/CropAdvisory';
import FertilizerAdvisory from './pages/FertilizerAdvisory';
import WeatherAlerts from './pages/WeatherAlerts';
import MarketPrices from './pages/MarketPrices';
import Contact from './pages/Contact';
import Messages from './pages/Messages';
import './index.css';
import './App.css';

function Shell() {
  const { farmer, loading, hi, t, toggle, offline, restore, defaultPlace, sessionStatus } =
    useAuth();
  const { pathname, search } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname, search]);
  const items = [
    ['/', House, t('Home', 'होम')],
    ['/market-prices', Store, t('Mandi prices', 'मंडी भाव')],
    ['/weather-alerts', CloudSun, t('Weather', 'मौसम')],
    ['/farmer-profile', Tractor, t('My farm', 'मेरा खेत')],
  ];
  const protect = (element) =>
    farmer ? (
      element
    ) : offline ? null : (
      <Navigate to="/login" state={{ from: pathname + search }} replace />
    );
  return (
    <>
      <header className="top">
        <div className="wrap bar">
          <Link to="/" className="brand">
            <img width="40" height="40" src="/logo.svg" alt="" />
            Crop Sathi
          </Link>
          <nav>
            {items.map(([path, Icon, title]) => (
              <NavLink key={path} to={path}>
                <Icon size={19} />
                {title}
              </NavLink>
            ))}
          </nav>
          <div className="account">
            <button className="text" onClick={toggle}>
              <Languages size={19} />
              {hi ? 'English' : 'हिंदी'}
            </button>
            {!farmer && (offline || loading) ? null : (
              <Link className="btn" to={farmer ? '/farmer-profile' : '/login'}>
                <CircleUserRound size={19} />
                <span>{farmer ? farmer.name.split(' ')[0] : t('Log in', 'लॉग इन')}</span>
              </Link>
            )}
          </div>
        </div>
      </header>
      <main className="wrap">
        {farmer && defaultPlace && !['/farmer-profile', '/diary'].includes(pathname) && (
          <div className="note row">
            {t(
              'Your town was not found. Showing Jind until you choose another town.',
              'आपकी जगह नहीं मिली। दूसरी जगह चुनने तक जींद की जानकारी दिखेगी।',
            )}
            <Link to="/farmer-profile">{t('Change farm location', 'खेत की जगह बदलें')}</Link>
          </div>
        )}
        {offline && (
          <div className="note row" role="status">
            {sessionStatus === 503
              ? t(
                  'Account database unavailable. Retrying automatically.',
                  'खाते से संपर्क नहीं हुआ। फिर से कोशिश जारी है।',
                )
              : sessionStatus === 429
                ? t('Too many requests. Retrying in a minute.', 'एक मिनट में फिर से कोशिश होगी।')
                : t(
                    'Cannot reach the server. Reconnecting automatically.',
                    'सर्वर से संपर्क नहीं हुआ। फिर से कोशिश जारी है।',
                  )}
            <button onClick={() => restore()}>{t('Retry', 'फिर कोशिश करें')}</button>
          </div>
        )}
        {loading ? (
          <p role="status">{t('Opening Crop Sathi…', 'खोल रहे हैं…')}</p>
        ) : (
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/farmer-profile" element={protect(<FarmerProfile key={farmer?.id} />)} />
            <Route
              path="/diary"
              element={protect(<FarmerProfile diary key={'diary' + farmer?.id} />)}
            />
            <Route path="/dashboard" element={<Navigate to="/farmer-profile" replace />} />
            <Route path="/crop-advisory" element={<CropAdvisory />} />
            <Route path="/fertilizer-advisory" element={<FertilizerAdvisory />} />
            <Route path="/weather-alerts" element={<WeatherAlerts />} />
            <Route path="/market-prices" element={<MarketPrices />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/messages" element={<Messages />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        )}
      </main>
      <footer className="wrap row">
        <span>
          Crop Sathi &nbsp; · &nbsp; {t('Weather by', 'मौसम')}{' '}
          <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">
            Open-Meteo
          </a>{' '}
          &nbsp; · &nbsp;{' '}
          <a href="https://www.geonames.org/" target="_blank" rel="noreferrer">
            GeoNames
          </a>
        </span>
        <Link to="/contact">{t('Help & feedback', 'मदद और सुझाव')}</Link>
      </footer>
    </>
  );
}
export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Shell />
      </BrowserRouter>
    </AuthProvider>
  );
}
