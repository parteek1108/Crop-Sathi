import { useState, useEffect } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import './WeatherAlerts.css';

const WeatherAlerts = () => {
  const [weatherData, setWeatherData] = useState([]);
  const [source, setSource] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { farmer, isLoggedIn } = useAuth();

  useEffect(() => {
    const forecastParams = isLoggedIn
      ? { lat: farmer.latitude, lon: farmer.longitude, location: farmer.resolvedLocation || farmer.location }
      : {};

    api
      .getWeatherForecast(forecastParams)
      .then((res) => {
        setWeatherData(res.data);
        setSource(res.source);
      })
      .catch(() => setError('Could not reach the backend server. Please make sure it is running.'))
      .finally(() => setLoading(false));
  }, [isLoggedIn, farmer]);

  const urgentAlerts = weatherData.slice(0, 2).filter((d) => d.alert);
  const locationLabel = isLoggedIn ? farmer.resolvedLocation || farmer.location : 'Delhi (default)';

  return (
    <div className="weather-alerts">
      <div className="container">
        <div className="page-header">
          <h1 className="page-title">🌤️ Weather Forecast</h1>
          <p className="page-description">
            Live weather for {locationLabel}, with farming recommendations for each day.
          </p>
          {!isLoggedIn && (
            <p style={{ fontSize: '0.9rem', color: '#E65100', fontWeight: 600 }}>
              Login to see the forecast for your own village/city instead of the default location.
            </p>
          )}
        </div>

        {error && (
          <p style={{ color: '#c0392b', fontWeight: 600, marginBottom: '1rem' }}>{error}</p>
        )}
        {loading && <p style={{ marginBottom: '1rem' }}>Loading weather data...</p>}
        {source && (
          <p style={{ marginBottom: '1rem', fontSize: '0.9rem', fontWeight: 600 }}>
            {source === 'live'
              ? `🟢 Live data from Open-Meteo API for ${locationLabel}`
              : '🟡 Showing sample data (live weather API unreachable right now)'}
          </p>
        )}

        {urgentAlerts.length > 0 && (
          <div className="urgent-banner">
            {urgentAlerts.map((day) => (
              <div key={day.id} className="urgent-alert-row">
                <span className="urgent-icon">⚠️</span>
                <div>
                  <strong>{day.alert} — {day.day}</strong>
                  <p>{day.recommendation}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        <section className="forecast-section">
          <h2 className="section-title">📅 7-Day Weather Forecast</h2>
          <div className="forecast-grid">
            {weatherData.map((weather) => (
              <div key={weather.id} className="weather-card">
                <div className="weather-header">
                  <div className="weather-day">
                    <h3 className="day-name">{weather.day}</h3>
                    <p className="day-date">{weather.date}</p>
                  </div>
                  <div className="weather-icon">{weather.icon}</div>
                </div>

                <div className="weather-temp">
                  <span className="temp-max">{weather.temperature.max}°</span>
                  <span className="temp-divider">/</span>
                  <span className="temp-min">{weather.temperature.min}°</span>
                </div>

                <div className="weather-condition">
                  <span className="condition-text">{weather.condition}</span>
                  {weather.alert && (
                    <div className="condition-alert">
                      ⚠️ {weather.alert}
                    </div>
                  )}
                </div>

                <div className="weather-details">
                  <div className="detail-row">
                    <span className="detail-icon">💧</span>
                    <span className="detail-text">Humidity: {weather.humidity}%</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-icon">💨</span>
                    <span className="detail-text">Wind: {weather.windSpeed} km/h</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-icon">🌧️</span>
                    <span className="detail-text">Rain: {weather.precipitation}%</span>
                  </div>
                </div>

                <div className="farming-recommendation">
                  <h4 className="recommendation-title">🌱 Farm Advice:</h4>
                  <p className="recommendation-text">{weather.recommendation}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};

export default WeatherAlerts;
