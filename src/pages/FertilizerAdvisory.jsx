import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import './FertilizerAdvisory.css';

const FertilizerAdvisory = () => {
  const [params] = useSearchParams();
  const { farmer, isLoggedIn } = useAuth();
  const [area, setArea] = useState('');
  const [unit, setUnit] = useState('acre');
  const [timing, setTiming] = useState(null);
  const [cropsList, setCropsList] = useState([]);
  const [stages, setStages] = useState([]);
  const [selectedCrop, setSelectedCrop] = useState(params.get('crop') || '');
  const [selectedStage, setSelectedStage] = useState(params.get('stage') || '');
  const [fertilizers, setFertilizers] = useState([]);
  const [showResults, setShowResults] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api.getFertilizerCrops(), api.getFertilizerStages()])
      .then(([cropsRes, stagesRes]) => {
        setCropsList(cropsRes.data);
        setStages(stagesRes.data);
        if (params.get('crop') && params.get('stage')) fetchAdvice(params.get('crop'), params.get('stage'));
      })
      .catch(() => setError('Could not reach the backend server. Please make sure it is running.'))
      .finally(() => setLoading(false));
  }, []);

  const fetchAdvice = async (crop, stage) => {
    setSubmitting(true);
    setError('');
    try {
      const opts = {};
      if (area && Number(area) > 0) Object.assign(opts, { area, unit });
      if (isLoggedIn) {
        Object.assign(opts, { lat: farmer.latitude, lon: farmer.longitude, location: farmer.resolvedLocation || farmer.location });
      }
      const res = await api.getFertilizerRecommendations(crop, stage, opts);
      setFertilizers(res.data);
      setTiming(res.timing);
      setShowResults(true);
    } catch {
      setError('Failed to fetch fertilizer recommendations from the server.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGetFertilizers = () => {
    if (!cropsList.includes(selectedCrop)) {
      setError('Crop not found. Please pick a crop from the list.');
      return;
    }
    if (selectedStage) fetchAdvice(selectedCrop, selectedStage);
  };

  const handleReset = () => {
    setSelectedCrop('');
    setSelectedStage('');
    setFertilizers([]);
    setShowResults(false);
    setTiming(null);
    setArea('');
    setError('');
  };

  const getFertilizerIcon = (type) => {
    switch (type.toLowerCase()) {
      case 'balanced fertilizer':
      case 'complex fertilizer':
        return '⚖️';
      case 'nitrogen fertilizer':
        return '🧪';
      case 'phosphorus fertilizer':
        return '🔬';
      case 'potassium fertilizer':
        return '💊';
      case 'micronutrient':
        return '🌿';
      case 'bio-fertilizer':
        return '🦠';
      case 'organic fertilizer':
        return '🌱';
      case 'calcium fertilizer':
        return '🦴';
      case 'water soluble fertilizer':
        return '💧';
      case 'starter fertilizer':
        return '🌱';
      default:
        return '🧪';
    }
  };

  return (
    <div className="fertilizer-advisory">
      <div className="container">
        <div className="page-header">
          <h1 className="page-title">🧪 Fertilizer Recommendation System</h1>
          <p className="page-description">
            Get expert fertilizer recommendations for your crops. Our comprehensive advisory system
            provides detailed guidance on fertilizer types, quantities, timing, and application methods
            to maximize your crop yield and soil health.
          </p>
        </div>

        <div className="advisory-form">
          <div className="form-section">
            <h2 className="section-title">Select Your Crop</h2>
            
            {error && (
              <p style={{ color: '#c0392b', fontWeight: 600, marginBottom: '1rem' }}>{error}</p>
            )}

            <div className="form-group-center">
              <label htmlFor="crop-selection" className="form-label">
                🌾 Choose Your Crop
              </label>
              <input
                id="crop-selection"
                className="form-select"
                list="crop-options"
                value={selectedCrop}
                onChange={(e) => {
                  const typed = e.target.value;
                  const match = cropsList.find((c) => c.toLowerCase() === typed.trim().toLowerCase());
                  setSelectedCrop(match || typed);
                }}
                placeholder={loading ? 'Loading crops...' : 'Search or select a crop...'}
                disabled={loading}
                autoComplete="off"
              />
              <datalist id="crop-options">
                {cropsList.map((crop) => (
                  <option key={crop} value={crop} />
                ))}
              </datalist>
              <p className="form-help">Type to search, or pick from the list</p>
            </div>

            <div className="form-group-center">
              <label htmlFor="stage-selection" className="form-label">
                🌱 Current Crop Stage
              </label>
              <select
                id="stage-selection"
                className="form-select"
                value={selectedStage}
                onChange={(e) => setSelectedStage(e.target.value)}
                disabled={loading}
              >
                <option value="">{loading ? 'Loading stages...' : 'Select current stage...'}</option>
                {stages.map((stage) => (
                  <option key={stage.value} value={stage.value}>
                    {stage.label}
                  </option>
                ))}
              </select>
              <p className="form-help">Is it just planted, growing, flowering, or being maintained?</p>
            </div>

            <div className="form-group-center">
              <label htmlFor="area-input" className="form-label">📏 Your Land Area (optional)</label>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <input id="area-input" type="number" min="0.1" step="0.1" className="form-select" style={{ flex: 1 }}
                  value={area} onChange={(e) => setArea(e.target.value)} placeholder="e.g. 2" />
                <select className="form-select" style={{ width: '8rem' }} value={unit} onChange={(e) => setUnit(e.target.value)}>
                  <option value="acre">acre</option>
                  <option value="hectare">hectare</option>
                </select>
              </div>
              <p className="form-help">
                {isLoggedIn
                  ? `Enter your area to get the total quantity. We also check the live weather for ${farmer.resolvedLocation || farmer.location}.`
                  : 'Enter your area to get the total quantity. Login to also get a live weather check for your location.'}
              </p>
            </div>

            <div className="form-actions">
              <button
                onClick={handleGetFertilizers}
                disabled={!selectedCrop || !selectedStage || submitting}
                className="btn btn-primary"
              >
                {submitting ? 'Fetching...' : 'Get Fertilizer Recommendations'}
              </button>
              <button onClick={handleReset} className="btn btn-secondary">
                Reset Selection
              </button>
            </div>
          </div>
        </div>

        {showResults && (
          <div className="results-section">
            {fertilizers.length === 0 && (
              <p style={{ padding: '1rem 0' }}>
                No fertilizer step is specifically tagged for this stage — check another stage,
                or the crop may not need an application right now.
              </p>
            )}
            {timing && (
              <div className={`timing-banner ${timing.status}`}>
                <strong>
                  {timing.status === 'wait' ? '⛔ Better to wait' : timing.status === 'caution' ? '⚠️ Apply with care' : timing.status === 'ok' ? '✅ Good time to apply' : 'ℹ️ Weather check'}
                </strong>
                <p>{timing.message}</p>
                {timing.outlook?.length > 0 && (
                  <div className="timing-outlook">
                    {timing.outlook.map((d) => (
                      <span key={d.day}>{d.icon} {d.day}: {d.precipitation}% rain, {d.windSpeed} km/h</span>
                    ))}
                  </div>
                )}
              </div>
            )}
            <h2 className="section-title">Fertilizer Recommendations for {selectedCrop}</h2>
            
            {fertilizers.length > 0 ? (
              <div className="fertilizers-grid">
                {fertilizers.map((fertilizer) => (
                  <div key={fertilizer.id} className="fertilizer-card">
                    <div className="fertilizer-header">
                      <div className="fertilizer-icon">
                        {getFertilizerIcon(fertilizer.type)}
                      </div>
                      <div className="fertilizer-title">
                        <h3 className="fertilizer-name">{fertilizer.name}</h3>
                        <span className="fertilizer-type">{fertilizer.type}</span>
                      </div>
                    </div>
                    
                    <div className="fertilizer-details">
                      <div className="detail-row">
                        <div className="detail-item">
                          <span className="detail-icon">📋</span>
                          <div>
                            <span className="detail-label">Application Method:</span>
                            <span className="detail-value">{fertilizer.application}</span>
                          </div>
                        </div>
                      </div>
                      
                      <div className="detail-row">
                        <div className="detail-item">
                          <span className="detail-icon">⚖️</span>
                          <div>
                            <span className="detail-label">Quantity:</span>
                            <span className="detail-value">
                              {fertilizer.quantity}
                              {fertilizer.totalKg != null && <strong> → about {fertilizer.totalKg} kg for your field</strong>}
                            </span>
                          </div>
                        </div>
                      </div>
                      
                      <div className="detail-row">
                        <div className="detail-item">
                          <span className="detail-icon">📅</span>
                          <div>
                            <span className="detail-label">Timing:</span>
                            <span className="detail-value">{fertilizer.timing}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="fertilizer-benefits">
                      <h4 className="benefits-title">💪 Key Benefits:</h4>
                      <p className="benefits-text">{fertilizer.benefits}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="no-results">
                <div className="no-results-icon">🧪</div>
                <h3>No fertilizer recommendations found</h3>
                <p>
                  We don't have specific fertilizer recommendations for this crop yet.
                  Please try selecting a different crop or contact our agricultural experts for personalized advice.
                </p>
              </div>
            )}
          </div>
        )}

        <div className="info-section">
          <div className="info-card">
            <h3>🌱 Important Notes</h3>
            <ul>
              <li>Always test your soil before applying fertilizers</li>
              <li>Follow recommended dosages to avoid over-fertilization</li>
              <li>Consider weather conditions before application</li>
              <li>Doses here are general reference values - confirm with a soil test or your local Krishi Vigyan Kendra (KVK)</li>
              <li>Maintain proper storage conditions for fertilizers</li>
              <li>Apply fertilizers at the right growth stage of crops</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FertilizerAdvisory;