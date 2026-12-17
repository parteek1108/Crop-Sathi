import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Home from './pages/Home';
import Login from './pages/Login';
import FarmerProfile from './pages/FarmerProfile';
import CropAdvisory from './pages/CropAdvisory';
import FertilizerAdvisory from './pages/FertilizerAdvisory';
import WeatherAlerts from './pages/WeatherAlerts';
import MarketPrices from './pages/MarketPrices';
import Contact from './pages/Contact';
import Messages from './pages/Messages';
import './App.css';

function RequireAuth({ children }) {
  const { isLoggedIn, loading } = useAuth();
  if (loading) return null;
  return isLoggedIn ? children : <Navigate to="/login" replace />;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route
        path="/farmer-profile"
        element={
          <RequireAuth>
            <FarmerProfile />
          </RequireAuth>
        }
      />
      <Route path="/dashboard" element={<Navigate to="/farmer-profile" replace />} />
      <Route path="/crop-advisory" element={<RequireAuth><CropAdvisory /></RequireAuth>} />
      <Route path="/fertilizer-advisory" element={<RequireAuth><FertilizerAdvisory /></RequireAuth>} />
      <Route path="/weather-alerts" element={<RequireAuth><WeatherAlerts /></RequireAuth>} />
      <Route path="/market-prices" element={<RequireAuth><MarketPrices /></RequireAuth>} />
      <Route path="/contact" element={<Contact />} />
      <Route path="/messages" element={<Messages />} />
    </Routes>
  );
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="App">
          <Navbar />
          <main className="main-content">
            <AppRoutes />
          </main>
          <Footer />
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;
