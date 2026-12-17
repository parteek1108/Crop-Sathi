import { describeWeatherCode, buildFarmAdvice } from './weatherCodes.js';

export const DEFAULT_LOCATION = { name: 'Delhi', latitude: 28.6139, longitude: 77.209 };

function dayLabel(dateStr, index) {
  if (index === 0) return 'Today';
  if (index === 1) return 'Tomorrow';
  return new Date(dateStr).toLocaleDateString('en-US', { weekday: 'long' });
}

export async function fetchForecast(lat, lon, locationName) {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max,relative_humidity_2m_mean` +
    `&timezone=auto&forecast_days=7`;

  const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error(`Open-Meteo responded with ${response.status}`);
  const json = await response.json();

  return json.daily.time.map((date, i) => {
    const code = json.daily.weather_code[i];
    const maxTemp = Math.round(json.daily.temperature_2m_max[i]);
    const minTemp = Math.round(json.daily.temperature_2m_min[i]);
    const precipitation = Math.round(json.daily.precipitation_probability_max?.[i] ?? 0);
    const windSpeed = Math.round(json.daily.wind_speed_10m_max?.[i] ?? 0);
    const humidity = Math.round(json.daily.relative_humidity_2m_mean?.[i] ?? 0);
    const { condition, icon } = describeWeatherCode(code);
    const { alert, recommendation } = buildFarmAdvice({
      code, maxTemp, minTemp, precipitationProbability: precipitation, windSpeed,
    });
    return {
      id: i + 1, date, day: dayLabel(date, i), location: locationName || DEFAULT_LOCATION.name,
      temperature: { max: maxTemp, min: minTemp }, condition, humidity, windSpeed, precipitation,
      alert, icon, recommendation,
    };
  });
}
