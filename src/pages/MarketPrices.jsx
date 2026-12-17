import { useState, useEffect } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import './MarketPrices.css';

const STATE_ALIASES = { Uttarakhand: 'Uttrakhand', 'NCT of Delhi': 'Delhi', Orissa: 'Odisha' };

const MarketPrices = () => {
  const { farmer } = useAuth();
  const [selectedState, setSelectedState] = useState(farmer?.state ? STATE_ALIASES[farmer.state] || farmer.state : 'All');
  const [meta, setMeta] = useState(null);
  const [selectedCrop, setSelectedCrop] = useState('All');
  const [sortBy, setSortBy] = useState('crop');
  const [filteredPrices, setFilteredPrices] = useState([]);
  const [states, setStates] = useState(['All']);
  const [crops, setCrops] = useState(['All']);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    api
      .getMarketPrices({ state: selectedState, crop: selectedCrop, sortBy })
      .then((res) => {
        setFilteredPrices(res.data);
        setStates(res.filters.states);
        setCrops(res.filters.crops);
        setMeta({ source: res.source, reason: res.reason, stale: res.stale, provider: res.provider, lastUpdated: res.lastUpdated });
        setError('');
        if (selectedState !== 'All' && !res.filters.states.includes(selectedState)) setSelectedState('All');
      })
      .catch(() => setError('Could not reach the backend server. Please make sure it is running.'))
      .finally(() => setLoading(false));
  }, [selectedState, selectedCrop, sortBy]);

  const getTrendIcon = (trend) => {
    switch (trend) {
      case 'up':
        return '📈';
      case 'down':
        return '📉';
      case 'stable':
        return '➡️';
      default:
        return '➡️';
    }
  };

  const getTrendClass = (trend) => {
    switch (trend) {
      case 'up':
        return 'trend-up';
      case 'down':
        return 'trend-down';
      case 'stable':
        return 'trend-stable';
      default:
        return 'trend-stable';
    }
  };

  const getCropIcon = (crop) => {
    const icons = {
      'Wheat': '🌾',
      'Rice': '🌾',
      'Maize': '🌽',
      'Cotton': '🤍',
      'Sugarcane': '🎋',
      'Soybean': '🫘',
      'Groundnut': '🥜',
      'Onion': '🧅',
      'Potato': '🥔',
      'Tomato': '🍅',
      'Turmeric': '🟡',
      'Chilli': '🌶️'
    };
    return icons[crop] || '🌱';
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('en-IN').format(price);
  };

  return (
    <div className="market-prices">
      <div className="container">
        <div className="page-header">
          <h1 className="page-title">📊 Market Prices Dashboard</h1>
          <p className="page-description">
            Stay updated with real-time crop prices from major mandis across India.
            Make informed selling decisions based on current market trends and historical data.
          </p>
        </div>

        {meta && (
          <div className={`source-badge ${meta.source}`}>
            {meta.source === 'live'
              ? `🟢 Live mandi prices from ${meta.provider}${meta.stale ? ' — showing the last successful update because the live API is not responding right now' : ''}`
              : `🟡 Sample prices (simulated) — ${meta.reason === 'no-key' ? 'no data.gov.in API key is set on the server' : 'data.gov.in did not respond, so sample data is shown'}`}
            {' · '}checked {new Date(meta.lastUpdated).toLocaleTimeString('en-IN')}
          </div>
        )}

        <div className="filters-section">
          <div className="filters-container">
            <div className="filter-group">
              <label htmlFor="state-filter" className="filter-label">
                📍 Filter by State
              </label>
              <select
                id="state-filter"
                className="filter-select"
                value={selectedState}
                onChange={(e) => setSelectedState(e.target.value)}
              >
                {states.map(state => (
                  <option key={state} value={state}>{state}</option>
                ))}
              </select>
            </div>

            <div className="filter-group">
              <label htmlFor="crop-filter" className="filter-label">
                🌾 Filter by Crop
              </label>
              <select
                id="crop-filter"
                className="filter-select"
                value={selectedCrop}
                onChange={(e) => setSelectedCrop(e.target.value)}
              >
                {crops.map(crop => (
                  <option key={crop} value={crop}>{crop}</option>
                ))}
              </select>
            </div>

            <div className="filter-group">
              <label htmlFor="sort-filter" className="filter-label">
                📊 Sort by
              </label>
              <select
                id="sort-filter"
                className="filter-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="crop">Crop Name</option>
                <option value="price-high">Price (High to Low)</option>
                <option value="price-low">Price (Low to High)</option>
                <option value="market">Market</option>
              </select>
            </div>
          </div>

          <div className="results-count">
            {loading ? 'Loading...' : `Showing ${filteredPrices.length} results`}
          </div>
        </div>

        {error && (
          <p style={{ color: '#c0392b', fontWeight: 600, marginBottom: '1rem' }}>{error}</p>
        )}

        <div className="prices-section">
          {filteredPrices.length > 0 ? (
            <div className="prices-grid">
              {filteredPrices.map((price) => (
                <div key={price.id} className="price-card">
                  <div className="price-header">
                    <div className="crop-info">
                      <div className="crop-icon">{getCropIcon(price.crop)}</div>
                      <div className="crop-details">
                        <h3 className="crop-name">{price.crop}</h3>
                        <p className="crop-variety">{price.variety}</p>
                      </div>
                    </div>
                    {price.change && (
                      <div className={`trend-indicator ${getTrendClass(price.trend)}`}>
                        <span className="trend-icon">{getTrendIcon(price.trend)}</span>
                        <span className="trend-change">{price.change}</span>
                      </div>
                    )}
                  </div>

                  <div className="price-main">
                    <div className="modal-price">
                      <span className="price-label">Modal Price</span>
                      <span className="price-value">₹{formatPrice(price.modalPrice)}</span>
                      <span className="price-unit">{price.unit}</span>
                    </div>
                  </div>

                  <div className="price-range">
                    <div className="price-range-item">
                      <span className="range-label">Min:</span>
                      <span className="range-value">₹{formatPrice(price.minPrice)}</span>
                    </div>
                    <div className="price-range-item">
                      <span className="range-label">Max:</span>
                      <span className="range-value">₹{formatPrice(price.maxPrice)}</span>
                    </div>
                  </div>

                  <div className="price-details">
                    <div className="detail-row">
                      <span className="detail-icon">🏪</span>
                      <span className="detail-text">{price.market}</span>
                    </div>
                    <div className="detail-row">
                      <span className="detail-icon">📅</span>
                      <span className="detail-text">Updated: {price.date}</span>
                    </div>
                    <div className="detail-row">
                      <span className="detail-icon">⭐</span>
                      <span className="detail-text">Quality: {price.quality}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="no-results">
              <div className="no-results-icon">📊</div>
              <h3>No prices found</h3>
              <p>No market prices match your current filter selection. Try adjusting your filters.</p>
            </div>
          )}
        </div>

        <div className="insights-section">
          <h2 className="section-title">💡 Market Insights</h2>
          <div className="insights-grid">
            <div className="insight-card">
              <div className="insight-icon">📈</div>
              <h3>Trending Up</h3>
              <p>
                Potato and Chilli prices are showing strong upward trends due to increased demand
                and reduced supply in key producing regions.
              </p>
            </div>
            <div className="insight-card">
              <div className="insight-icon">📉</div>
              <h3>Price Drops</h3>
              <p>
                Onion prices have declined significantly due to improved supply conditions
                and good weather in major growing areas.
              </p>
            </div>
            <div className="insight-card">
              <div className="insight-icon">🎯</div>
              <h3>Best Markets</h3>
              <p>
                Northern markets are offering better prices for wheat and rice, while
                southern markets are favorable for spices and vegetables.
              </p>
            </div>
            <div className="insight-card">
              <div className="insight-icon">📊</div>
              <h3>Quality Premium</h3>
              <p>
                Super and FAQ quality crops are commanding premium prices. Focus on
                quality to get better returns from your produce.
              </p>
            </div>
          </div>
        </div>

        <div className="tips-section">
          <div className="tips-card">
            <h3>💰 Smart Selling Tips</h3>
            <div className="tips-list">
              <div className="tip-item">
                <span className="tip-icon">🕒</span>
                <div>
                  <strong>Timing Matters:</strong>
                  <p>Monitor price trends and sell when prices are favorable. Avoid panic selling during temporary dips.</p>
                </div>
              </div>
              <div className="tip-item">
                <span className="tip-icon">📍</span>
                <div>
                  <strong>Compare Markets:</strong>
                  <p>Different mandis offer different prices. Compare multiple markets before deciding where to sell.</p>
                </div>
              </div>
              <div className="tip-item">
                <span className="tip-icon">⭐</span>
                <div>
                  <strong>Focus on Quality:</strong>
                  <p>Higher quality produce commands premium prices. Invest in proper post-harvest handling.</p>
                </div>
              </div>
              <div className="tip-item">
                <span className="tip-icon">📱</span>
                <div>
                  <strong>Stay Informed:</strong>
                  <p>Regular price monitoring helps you make informed decisions and maximize your profits.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MarketPrices;