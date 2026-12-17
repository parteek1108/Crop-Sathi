import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';
import './FarmerProfile.css';
import './Dashboard.css';

const EMPTY_FORM = { name: '', variety: '', area: '', areaUnit: 'acre', plantedDate: '' };
const isoDate = (d) => d.toISOString().slice(0, 10);
const fmt = (s) => new Date(`${s}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

const FarmerProfile = () => {
  const { farmer, logout, updateFarmer } = useAuth();
  const [profile, setProfile] = useState(null);
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [form, setForm] = useState(EMPTY_FORM);
  const [adding, setAdding] = useState(false);
  const [formError, setFormError] = useState('');

  const [editLoc, setEditLoc] = useState(false);
  const [locValue, setLocValue] = useState('');
  const [locBusy, setLocBusy] = useState(false);
  const [locError, setLocError] = useState('');

  const [guideCrop, setGuideCrop] = useState(null);
  const [guide, setGuide] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');

  const load = useCallback(async () => {
    try {
      const [p, w] = await Promise.all([
        api.getFarmerProfile(),
        api.getWeatherForecast({
          lat: farmer.latitude, lon: farmer.longitude, location: farmer.resolvedLocation || farmer.location,
        }),
      ]);
      setProfile(p.data);
      setWeather(w);
      setError('');
    } catch (err) {
      if (err.status !== 401) setError('Could not reach the backend server. Please make sure it is running.');
    } finally {
      setLoading(false);
    }
  }, [farmer]);

  useEffect(() => { load(); }, [load]);

  const addCrop = async (e) => {
    e.preventDefault();
    setAdding(true);
    setFormError('');
    try {
      await api.addCrop({ ...form, area: Number(form.area) });
      setForm(EMPTY_FORM);
      await load();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setAdding(false);
    }
  };

  const removeCrop = async (crop) => {
    if (!window.confirm(`Remove ${crop.name} from your farm?`)) return;
    try {
      await api.deleteCrop(crop.id);
      if (guideCrop === crop.name) setGuideCrop(null);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const saveLocation = async (e) => {
    e.preventDefault();
    setLocBusy(true);
    setLocError('');
    try {
      const res = await api.updateLocation(locValue);
      updateFarmer(res.data);
      setEditLoc(false);
    } catch (err) {
      setLocError(err.message);
    } finally {
      setLocBusy(false);
    }
  };

  const openGuide = async (name) => {
    if (guideCrop === name) { setGuideCrop(null); return; }
    setGuideCrop(name);
    setActiveTab('overview');
    setGuide(null);
    try {
      const res = await api.getCropDetails(name);
      setGuide(res.data);
    } catch {
      setGuide({ stages: [], irrigation: [], fertilizer: [], pests: [] });
    }
  };

  if (loading) {
    return (
      <div className="farmer-profile"><div className="container"><p style={{ padding: '2rem 0' }}>Loading your farm data...</p></div></div>
    );
  }

  const todayWx = weather?.data?.[0];
  const urgentAlerts = weather?.data?.slice(0, 2).filter((d) => d.alert) || [];
  const minDate = isoDate(new Date(Date.now() - 730 * 86400000));

  return (
    <div className="farmer-profile">
      <div className="container">
        <div className="profile-header">
          <div>
            <h1>👤 {farmer.name}'s Farm</h1>
            <p className="profile-meta">
              📍 {farmer.resolvedLocation || farmer.location} &nbsp;•&nbsp; 📞 +91 {farmer.phone}
              {' '}<button className="link-small" onClick={() => { setEditLoc(!editLoc); setLocValue(farmer.location); setLocError(''); }}>
                {editLoc ? 'cancel' : 'change location'}
              </button>
            </p>
            {farmer.geocoded
              ? <span className="live-badge">🌍 Location verified via live geocoding</span>
              : <span className="live-badge warn">⚠️ Location could not be verified - weather may be for Delhi. Try "change location".</span>}
            {editLoc && (
              <form className="loc-form" onSubmit={saveLocation}>
                <input value={locValue} onChange={(e) => setLocValue(e.target.value)} placeholder="e.g. Jind, Haryana" required />
                <button className="btn-mini" disabled={locBusy}>{locBusy ? 'Saving...' : 'Save'}</button>
                {locError && <span className="form-error-inline">{locError}</span>}
              </form>
            )}
          </div>
          <button className="logout-btn" onClick={logout}>Logout</button>
        </div>

        {error && <p className="profile-error">{error}</p>}

        {urgentAlerts.length > 0 && weather.source === 'live' && (
          <div className="urgent-banner">
            {urgentAlerts.map((day) => (
              <div key={day.id} className="urgent-alert-row">
                <span className="urgent-icon">⚠️</span>
                <div><strong>{day.alert} — {day.day}</strong><p>{day.recommendation}</p></div>
              </div>
            ))}
          </div>
        )}

        {todayWx && (
          <div className="weather-snapshot">
            <div className="weather-snapshot-icon">{todayWx.icon}</div>
            <div>
              <h3>Today in {todayWx.location}: {todayWx.temperature.max}° / {todayWx.temperature.min}°C</h3>
              <p>{todayWx.condition} — {todayWx.recommendation}</p>
              <span className={`source-tag ${weather.source}`}>
                {weather.source === 'live' ? '🟢 Live data from Open-Meteo API' : '🟡 Showing sample data (live API unreachable)'}
              </span>
            </div>
          </div>
        )}

        {profile && (
          <>
            <div className="stats-row">
              <div className="stat-card"><span className="stat-number">{profile.totalPlanted}</span><span className="stat-label">Crops Planted</span></div>
              <div className="stat-card"><span className="stat-number">{profile.notPlantedCrops.length}</span><span className="stat-label">Not Planted Yet</span></div>
              <div className="stat-card"><span className="stat-number">{profile.totalKnownCrops}</span><span className="stat-label">Crops Tracked</span></div>
            </div>

            <div className="crops-section">
              <h2>🌾 My Crops</h2>
              {profile.plantedCrops.length === 0 ? (
                <p className="section-hint">You haven't added any crop yet. Add what you have planted below and we'll track its stage, harvest date and the fertilizer it needs.</p>
              ) : (
                <div className="my-crop-grid">
                  {profile.plantedCrops.map((c) => (
                    <div key={c.id} className="my-crop-card">
                      <div className="my-crop-top">
                        <span className="my-crop-icon">{c.icon}</span>
                        <div className="my-crop-title">
                          <h3>{c.name}{c.variety && <small> · {c.variety}</small>}</h3>
                          <p>{c.area} {c.areaUnit}{c.area === 1 ? '' : 's'} · planted {fmt(c.plantedDate)} ({c.daysSincePlanting} days ago)</p>
                        </div>
                        <button className="crop-delete" title="Remove crop" onClick={() => removeCrop(c)}>✕</button>
                      </div>
                      <div className="progress-bar"><div className="progress-fill" style={{ width: `${c.progress}%` }} /></div>
                      <p className="my-crop-stage"><strong>{c.stageLabel}</strong> · {c.progress}% · harvest ≈ {fmt(c.expectedHarvest)} ({c.daysToHarvest} days)</p>

                      <div className="fert-now">
                        {c.fertilizerNow.length > 0 ? (
                          <>
                            <strong>🧪 Apply at this stage:</strong>
                            <ul>{c.fertilizerNow.map((f) => <li key={f.name}>{f.name} — {f.quantity} <em>({f.timing})</em></li>)}</ul>
                          </>
                        ) : c.stageKey === 'harvest' ? (
                          <span>✅ No fertilizer needed now — get ready for harvest.</span>
                        ) : (
                          <span>No fertilizer step is due at this stage.</span>
                        )}
                      </div>

                      <div className="my-crop-actions">
                        {c.fertilizerStage && (
                          <Link to={`/fertilizer-advisory?crop=${encodeURIComponent(c.name)}&stage=${c.fertilizerStage}`}>
                            Full fertilizer advice (with weather check) →
                          </Link>
                        )}
                        {c.hasGuide && (
                          <button className="link-small" onClick={() => openGuide(c.name)}>
                            {guideCrop === c.name ? 'Hide crop guide' : '📖 Crop guide'}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <p className="fine-print">Stage and harvest date are estimates from the planting date and the crop's typical duration — they vary by variety and weather.</p>

              {guideCrop && (
                <div className="dashboard-tabs">
                  <h3 style={{ margin: '0 0 1rem' }}>📖 {guideCrop} guide</h3>
                  <div className="tab-buttons">
                    {[['overview', '📊 Growth Stages'], ['irrigation', '💧 Irrigation'], ['fertilizer', '🧪 Fertilizers'], ['pest', '🐛 Pest Control']].map(([k, label]) => (
                      <button key={k} className={`tab-button ${activeTab === k ? 'active' : ''}`} onClick={() => setActiveTab(k)}>{label}</button>
                    ))}
                  </div>
                  <div className="tab-content">
                    {!guide && <p>Loading guide...</p>}
                    {guide && activeTab === 'overview' && (
                      <div className="timeline">
                        {guide.stages.map((s, i) => (
                          <div key={i} className="timeline-item">
                            <div className="timeline-marker">⏳</div>
                            <div className="timeline-content">
                              <h4>{s.stage}</h4>
                              <p className="stage-duration">Duration: {s.duration}</p>
                              <p className="stage-description">{s.description}</p>
                              <div className="stage-tasks"><h5>Key Tasks:</h5><ul>{s.tasks.map((t, j) => <li key={j}>{t}</li>)}</ul></div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    {guide && activeTab === 'irrigation' && (
                      <div className="schedule-grid">
                        {guide.irrigation.map((x, i) => (
                          <div key={i} className="schedule-card">
                            <div className="schedule-header"><span className="schedule-icon">💧</span><h4>{x.stage}</h4></div>
                            <div className="schedule-details"><p><strong>Day:</strong> {x.days} after planting</p><p><strong>Purpose:</strong> {x.description}</p></div>
                          </div>
                        ))}
                      </div>
                    )}
                    {guide && activeTab === 'fertilizer' && (
                      <div className="schedule-grid">
                        {guide.fertilizer.map((x, i) => (
                          <div key={i} className="schedule-card">
                            <div className="schedule-header"><span className="schedule-icon">🧪</span><h4>{x.stage}</h4></div>
                            <div className="schedule-details">
                              <p><strong>Day:</strong> {x.days} after planting</p><p><strong>Fertilizer:</strong> {x.fertilizer}</p>
                              <p><strong>Quantity:</strong> {x.quantity}</p><p><strong>Note:</strong> {x.description}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    {guide && activeTab === 'pest' && (
                      <div className="pest-grid">
                        {guide.pests.map((x, i) => (
                          <div key={i} className="pest-card">
                            <div className="pest-header"><span className="pest-icon">🐛</span><h4>{x.pest}</h4></div>
                            <div className="pest-details">
                              <p><strong>Critical Stage:</strong> {x.stage}</p><p><strong>Symptoms:</strong> {x.symptoms}</p>
                              <p><strong>Treatment:</strong> {x.treatment}</p><p><strong>Prevention:</strong> {x.prevention}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="crops-section">
              <h2>➕ Add a Crop You Planted</h2>
              <form className="add-crop-form" onSubmit={addCrop}>
                <label>Crop
                  <select value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required>
                    <option value="">Select crop...</option>
                    {profile.cropOptions.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </label>
                <label>Variety (optional)
                  <input value={form.variety} maxLength={60} onChange={(e) => setForm({ ...form, variety: e.target.value })} placeholder="e.g. HD-2967" />
                </label>
                <label>Land area
                  <div className="area-row">
                    <input type="number" min="0.1" step="0.1" value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} placeholder="e.g. 2" required />
                    <select value={form.areaUnit} onChange={(e) => setForm({ ...form, areaUnit: e.target.value })}>
                      <option value="acre">acre</option><option value="hectare">hectare</option>
                    </select>
                  </div>
                </label>
                <label>Planting date
                  <input type="date" min={minDate} max={isoDate(new Date())} value={form.plantedDate} onChange={(e) => setForm({ ...form, plantedDate: e.target.value })} required />
                </label>
                <button className="btn-add" disabled={adding}>{adding ? 'Adding...' : 'Add crop'}</button>
              </form>
              {formError && <p className="profile-error" style={{ marginTop: '0.75rem' }}>{formError}</p>}
            </div>

            <div className="crops-section">
              <h2>🌱 Not Planted Yet</h2>
              <p className="section-hint">These crops aren't on your farm yet. Check Crop Advisory to see which suit your soil, weather and month.</p>
              <div className="not-planted-list">
                {profile.notPlantedCrops.map((crop) => <span key={crop} className="not-planted-chip">{crop}</span>)}
              </div>
              <Link to="/crop-advisory" className="advisory-link">Get Crop Recommendations →</Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default FarmerProfile;
