import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Navbar.css';

const Navbar = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { farmer, isLoggedIn, logout } = useAuth();

  const navItems = [
    { name: 'Home', path: '/' },
    { name: 'Crop Advisory', path: '/crop-advisory' },
    { name: 'Fertilizer Advisory', path: '/fertilizer-advisory' },
    { name: 'Weather Alerts', path: '/weather-alerts' },
    { name: 'Market Prices', path: '/market-prices' },
    { name: 'Contact', path: '/contact' },
  ];

  const handleLogout = () => {
    logout();
    setIsMenuOpen(false);
    navigate('/');
  };

  return (
    <nav className="navbar">
      <div className="nav-container">
        <div className="nav-brand">
          <Link to="/">
            <span className="brand-icon">🌾</span>
            <span className="brand-text">Crop-Sathi</span>
          </Link>
        </div>

        <div className={`nav-menu ${isMenuOpen ? 'active' : ''}`}>
          {navItems.map((item) => (
            <Link
              key={item.name}
              to={item.path}
              className={`nav-link ${location.pathname === item.path ? 'active' : ''}`}
              onClick={() => setIsMenuOpen(false)}
            >
              {item.name}
            </Link>
          ))}

          {isLoggedIn ? (
            <>
              <Link
                to="/farmer-profile"
                className={`nav-link ${location.pathname === '/farmer-profile' ? 'active' : ''}`}
                onClick={() => setIsMenuOpen(false)}
              >
                👤 {farmer.name.split(' ')[0]}
              </Link>
              <button className="nav-link nav-logout-btn" onClick={handleLogout}>
                Logout
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className={`nav-link ${location.pathname === '/login' ? 'active' : ''}`}
              onClick={() => setIsMenuOpen(false)}
            >
              Login
            </Link>
          )}
        </div>

        <div className="nav-toggle" onClick={() => setIsMenuOpen(!isMenuOpen)}>
          <span className="bar"></span>
          <span className="bar"></span>
          <span className="bar"></span>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
