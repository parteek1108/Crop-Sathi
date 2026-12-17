import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';
import './Login.css';

const Login = () => {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  const isSignup = mode === 'signup';

  const switchMode = (m) => {
    setMode(m);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = isSignup
        ? await api.signup({ name, phone, location, password })
        : await api.login({ phone, password });
      login(res.token, res.user);
      navigate('/farmer-profile');
    } catch (err) {
      setError(err.status ? err.message : 'Could not reach the server. Is the backend running?');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-header">
          <span className="login-icon">🌾</span>
          <h1>{isSignup ? 'Farmer Sign Up' : 'Farmer Login'}</h1>
          <p>
            {isSignup
              ? 'New farmer? Create your account and set a password'
              : 'Login with your mobile number and password'}
          </p>
        </div>

        <div className="login-tabs">
          <button type="button" className={`login-tab ${!isSignup ? 'active' : ''}`} onClick={() => switchMode('login')}>
            Login
          </button>
          <button type="button" className={`login-tab ${isSignup ? 'active' : ''}`} onClick={() => switchMode('signup')}>
            Sign Up
          </button>
        </div>

        {error && <p className="login-error">{error}</p>}

        <form onSubmit={handleSubmit} className="login-form">
          {isSignup && (
            <div className="form-group">
              <label htmlFor="name">Full Name</label>
              <input id="name" type="text" value={name} onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Ramesh Kumar" required autoFocus autoComplete="name" />
            </div>
          )}

          <div className="form-group">
            <label htmlFor="phone">Mobile Number</label>
            <div className="phone-row">
              <span className="phone-prefix">+91</span>
              <input id="phone" type="tel" inputMode="numeric" value={phone}
                onChange={(e) => setPhone(e.target.value)} placeholder="10-digit mobile number"
                required autoComplete="tel" autoFocus={!isSignup} />
            </div>
          </div>

          {isSignup && (
            <div className="form-group">
              <label htmlFor="location">Village / City</label>
              <input id="location" type="text" value={location} onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Jind, Haryana" required />
            </div>
          )}

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <div className="phone-row">
              <input id="password" type={showPassword ? 'text' : 'password'} value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isSignup ? 'Set a password (min 6 characters)' : 'Enter your password'}
                minLength={6} required autoComplete={isSignup ? 'new-password' : 'current-password'}
                style={{ borderRadius: '8px 0 0 8px' }} />
              <button type="button" className="phone-prefix" onClick={() => setShowPassword((v) => !v)}
                style={{ cursor: 'pointer', borderRadius: '0 8px 8px 0' }}>
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          <button type="submit" className="login-btn" disabled={submitting}>
            {submitting ? 'Please wait...' : isSignup ? 'Create Account' : 'Login'}
          </button>
        </form>

        <p className="login-switch">
          {isSignup ? 'Already registered?' : 'New farmer?'}{' '}
          <button type="button" onClick={() => switchMode(isSignup ? 'login' : 'signup')}>
            {isSignup ? 'Login' : 'Sign Up'}
          </button>
        </p>
      </div>
    </div>
  );
};

export default Login;
