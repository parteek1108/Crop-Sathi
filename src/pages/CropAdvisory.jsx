import { useState, useEffect } from 'react';
import { api } from '../api/client';
import Chatbot from '../components/Chatbot';
import './CropAdvisory.css';

const CropAdvisory = () => {
  const [soilTypes, setSoilTypes] = useState([]);
  const [weatherConditions, setWeatherConditions] = useState([]);
  const [months, setMonths] = useState([]);
  const [selectedSoil, setSelectedSoil] = useState('');
  const [selectedWeather, setSelectedWeather] = useState('');
  const [selectedMonth, setSelectedMonth] = useState('');
  const [recommendations, setRecommendations] = useState([]);
  const [season, setSeason] = useState('');
  const [showResults, setShowResults] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadOptions = async () => {
      try {
        const [soilRes, weatherRes, monthsRes] = await Promise.all([
          api.getSoilTypes(),
          api.getWeatherConditions(),
          api.getMonths(),
        ]);
        setSoilTypes(soilRes.data);
        setWeatherConditions(weatherRes.data);
        setMonths(monthsRes.data);
      } catch {
        setError('Could not reach the backend server. Please make sure it is running.');
      } finally {
        setLoading(false);
      }
    };
    loadOptions();
  }, []);

  const handleGetRecommendations = async () => {
    if (selectedSoil && selectedWeather && selectedMonth) {
      setSubmitting(true);
      setError('');
      try {
        const res = await api.getCropRecommendations(selectedSoil, selectedWeather, selectedMonth);
        setRecommendations(res.data);
        setSeason(res.season);
        setShowResults(true);
      } catch {
        setError('Failed to fetch recommendations from the server.');
      } finally {
        setSubmitting(false);
      }
    }
  };

  const handleReset = () => {
    setSelectedSoil('');
    setSelectedWeather('');
    setSelectedMonth('');
    setRecommendations([]);
    setSeason('');
    setShowResults(false);
    setError('');
  };

  return (
    <div className="crop-advisory">
      <div className="container">
        <div className="page-header">
          <h1 className="page-title">🌱 Crop Recommendation System</h1>
          <p className="page-description">
            Get personalized crop recommendations based on your soil type and weather conditions.
            Our smart advisory system helps you choose the best crops for maximum yield and profitability.
          </p>
        </div>

        <div className="advisory-form">
          <div className="form-section">
            <h2 className="section-title">Select Your Farming Conditions</h2>

            {error && (
              <p style={{ color: '#c0392b', fontWeight: 600, marginBottom: '1rem' }}>{error}</p>
            )}

            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="soil-type" className="form-label">
                  🌍 Soil Type
                </label>
                <select
                  id="soil-type"
                  className="form-select"
                  value={selectedSoil}
                  onChange={(e) => setSelectedSoil(e.target.value)}
                  disabled={loading}
                >
                  <option value="">
                    {loading ? 'Loading soil types...' : 'Select soil type...'}
                  </option>
                  {soilTypes.map((soil) => (
                    <option key={soil} value={soil}>
                      {soil}
                    </option>
                  ))}
                </select>
                <p className="form-help">Choose the primary soil type in your farming area</p>
              </div>

              <div className="form-group">
                <label htmlFor="weather-condition" className="form-label">
                  ⛅ Weather Condition
                </label>
                <select
                  id="weather-condition"
                  className="form-select"
                  value={selectedWeather}
                  onChange={(e) => setSelectedWeather(e.target.value)}
                  disabled={loading}
                >
                  <option value="">
                    {loading ? 'Loading weather conditions...' : 'Select weather condition...'}
                  </option>
                  {weatherConditions.map((weather) => (
                    <option key={weather} value={weather}>
                      {weather}
                    </option>
                  ))}
                </select>
                <p className="form-help">Select the typical weather pattern in your region</p>
              </div>

              <div className="form-group">
                <label htmlFor="planting-month" className="form-label">
                  📅 Planting Month
                </label>
                <select
                  id="planting-month"
                  className="form-select"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  disabled={loading}
                >
                  <option value="">
                    {loading ? 'Loading months...' : 'Select planting month...'}
                  </option>
                  {months.map((month) => (
                    <option key={month} value={month}>
                      {month}
                    </option>
                  ))}
                </select>
                <p className="form-help">When do you plan to sow the crop?</p>
              </div>
            </div>

            <div className="form-actions">
              <button
                onClick={handleGetRecommendations}
                disabled={!selectedSoil || !selectedWeather || !selectedMonth || submitting}
                className="btn btn-primary"
              >
                {submitting ? 'Fetching...' : 'Get Crop Recommendations'}
              </button>
              <button onClick={handleReset} className="btn btn-secondary">
                Reset Selection
              </button>
            </div>
          </div>
        </div>

        {showResults && (
          <div className="results-section">
            <h2 className="section-title">Recommended Crops for You</h2>
            <div className="conditions-summary">
              <div className="condition-tag">
                <span className="tag-label">Soil:</span>
                <span className="tag-value">{selectedSoil}</span>
              </div>
              <div className="condition-tag">
                <span className="tag-label">Weather:</span>
                <span className="tag-value">{selectedWeather}</span>
              </div>
              <div className="condition-tag">
                <span className="tag-label">Month:</span>
                <span className="tag-value">{selectedMonth}</span>
              </div>
              {season && (
                <div className="condition-tag">
                  <span className="tag-label">Season:</span>
                  <span className="tag-value">{season}</span>
                </div>
              )}
            </div>

            {recommendations.length > 0 ? (
              <div className="recommendations-grid">
                {recommendations.map((crop) => (
                  <div key={crop.id} className="crop-card">
                    <img 
                      src={crop.image} 
                      alt={crop.name} 
                      className="crop-image"
                      onError={(e) => {
                        e.target.src = 'https://images.pexels.com/photos/1459505/pexels-photo-1459505.jpeg?auto=compress&cs=tinysrgb&w=400';
                      }}
                    />
                    <div className="crop-header">
                      <h3 className="crop-name">{crop.name}</h3>
                      <span className="crop-season">{crop.season}</span>
                    </div>
                    <p className="crop-description">{crop.description}</p>
                    <div className="crop-details">
                      <div className="detail-item">
                        <span className="detail-label">Duration:</span>
                        <span className="detail-value">{crop.duration}</span>
                      </div>
                      <div className="detail-item">
                        <span className="detail-label">Expected Yield:</span>
                        <span className="detail-value">{crop.expectedYield}</span>
                      </div>
                    </div>
                    <div className="crop-actions">
                      <button className="btn btn-outline">
                        Learn More
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="no-results">
                <div className="no-results-icon">🌾</div>
                <h3>No specific recommendations found</h3>
                <p>
                  We don't have specific crop recommendations for this combination yet.
                  Please try different soil and weather combinations or contact our experts.
                </p>
              </div>
            )}
          </div>
        )}
      </div>
      
      <Chatbot />
    </div>
  );
};

export default CropAdvisory;