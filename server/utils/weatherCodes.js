const WMO_MAP = {
  0: { condition: 'Clear Sky', icon: '☀️' },
  1: { condition: 'Mainly Clear', icon: '🌤️' },
  2: { condition: 'Partly Cloudy', icon: '⛅' },
  3: { condition: 'Overcast', icon: '☁️' },
  45: { condition: 'Fog', icon: '🌫️' },
  48: { condition: 'Depositing Rime Fog', icon: '🌫️' },
  51: { condition: 'Light Drizzle', icon: '🌦️' },
  53: { condition: 'Moderate Drizzle', icon: '🌦️' },
  55: { condition: 'Dense Drizzle', icon: '🌧️' },
  56: { condition: 'Light Freezing Drizzle', icon: '🌧️' },
  57: { condition: 'Dense Freezing Drizzle', icon: '🌧️' },
  61: { condition: 'Slight Rain', icon: '🌦️' },
  63: { condition: 'Moderate Rain', icon: '🌧️' },
  65: { condition: 'Heavy Rain', icon: '🌧️' },
  66: { condition: 'Light Freezing Rain', icon: '🌧️' },
  67: { condition: 'Heavy Freezing Rain', icon: '🌧️' },
  71: { condition: 'Slight Snowfall', icon: '🌨️' },
  73: { condition: 'Moderate Snowfall', icon: '🌨️' },
  75: { condition: 'Heavy Snowfall', icon: '❄️' },
  77: { condition: 'Snow Grains', icon: '❄️' },
  80: { condition: 'Slight Rain Showers', icon: '🌦️' },
  81: { condition: 'Moderate Rain Showers', icon: '🌧️' },
  82: { condition: 'Violent Rain Showers', icon: '⛈️' },
  85: { condition: 'Slight Snow Showers', icon: '🌨️' },
  86: { condition: 'Heavy Snow Showers', icon: '❄️' },
  95: { condition: 'Thunderstorm', icon: '⛈️' },
  96: { condition: 'Thunderstorm with Hail', icon: '⛈️' },
  99: { condition: 'Thunderstorm with Heavy Hail', icon: '⛈️' },
};

export function describeWeatherCode(code) {
  return WMO_MAP[code] || { condition: 'Unknown', icon: '🌡️' };
}

export function buildFarmAdvice({ code, maxTemp, minTemp, precipitationProbability, windSpeed }) {
  if (precipitationProbability >= 70 || [65, 67, 82, 95, 96, 99].includes(code)) {
    return {
      alert: 'Rain likely',
      recommendation:
        'Avoid field operations, protect crops from waterlogging, and secure stored grain.',
    };
  }
  if (precipitationProbability >= 40 || [51, 53, 55, 61, 63, 80, 81].includes(code)) {
    return {
      alert: 'Possible rain',
      recommendation: 'Prepare drainage systems and delay pesticide/fertilizer spraying.',
    };
  }
  if (maxTemp >= 40) {
    return {
      alert: 'High daytime temperature',
      recommendation:
        'Irrigate during early morning or evening; protect young crops from heat stress.',
    };
  }
  if (minTemp <= 5) {
    return {
      alert: 'Low overnight temperature',
      recommendation:
        'Protect sensitive crops from frost using covers or light irrigation at night.',
    };
  }
  if (windSpeed >= 40) {
    return {
      alert: 'High Wind Advisory',
      recommendation: 'Avoid spraying operations and secure lightweight farm structures.',
    };
  }
  if (code <= 3) {
    return {
      alert: null,
      recommendation: 'Check local conditions before scheduling fieldwork.',
    };
  }
  return {
    alert: null,
    recommendation: 'Monitor conditions through the day and plan irrigation accordingly.',
  };
}
